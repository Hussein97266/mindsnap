import { NextResponse } from "next/server";
import { extractPdfText } from "@/lib/extractors/pdf";
import {
  ExtractorError,
  extractYoutubeTranscript,
} from "@/lib/extractors/youtube";
import {
  buildGroqMessages,
  buildGroqRequestBody,
  isGroqModelFallbackError,
  normalizeStudyPackJson,
  parseGroqJsonContent,
  resolveGroqModelCandidates,
  resolveOutputLanguageOption,
} from "@/lib/groq-pack";
import {
  attachGuestUsageCookies,
  checkDailyUsage,
  recordDailyUsage,
} from "@/lib/supabase/usage";
import {
  normalizeWhitespace,
  resolveTargetLanguage,
  truncateForGroq,
} from "@/lib/text-utils";
import type { OutputLanguage, SourceType, StudyPackContent } from "@/types/mindsnap";

export const runtime = "nodejs";
export const maxDuration = 60;

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";

interface GroqApiResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
    type?: string;
  };
}

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "مفتاح GROQ_API_KEY غير مهيأ على السيرفر. يرجى إضافته في ملف .env.local أو إعدادات الاستضافة.",
        code: "MISSING_API_KEY",
      },
      { status: 500 }
    );
  }

  try {
    // 1. Check daily free quota before extracting/calling Groq AI
    const usageCheck = await checkDailyUsage(request);
    if (!usageCheck.allowed) {
      const limitMsg = usageCheck.identity.isAuthenticated
        ? `لقد استهلكت حصتك اليومية المجانية (${usageCheck.status.limit} حزم). يمكنك العودة غداً لتوليد المزيد من الحزم.`
        : `لقد استهلكت الحصة اليومية المجانية للزوار (${usageCheck.status.limit} حزم). سجّل الدخول لرفع حدك اليومي أو عُد غداً.`;

      const limitRes = NextResponse.json(
        {
          error: limitMsg,
          code: "DAILY_LIMIT_REACHED",
          usage: usageCheck.status,
        },
        { status: 429 }
      );
      attachGuestUsageCookies(
        limitRes,
        usageCheck.identity,
        usageCheck.status.used
      );
      return limitRes;
    }

    const contentType = request.headers.get("content-type") || "";
    let rawText = "";
    let sourceType: SourceType = "text";
    let sourceLabel = "Pasted Text";
    let titleHint: string | undefined;
    let outputLanguage: OutputLanguage = "auto";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      outputLanguage = resolveOutputLanguageOption(formData.get("outputLanguage"));

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "يرجى إرفاق ملف PDF صالح.", code: "INVALID_PDF" },
          { status: 400 }
        );
      }

      const extracted = await extractPdfText(
        await file.arrayBuffer(),
        file.name || "document.pdf"
      );
      rawText = extracted.text;
      sourceType = "pdf";
      sourceLabel = extracted.sourceLabel;
      titleHint = extracted.title;
    } else {
      const body = (await request.json().catch(() => null)) as {
        text?: string;
        youtubeUrl?: string;
        sourceType?: SourceType;
        sourceLabel?: string;
        title?: string;
        outputLanguage?: string;
      } | null;

      if (!body) {
        return NextResponse.json(
          { error: "بيانات الطلب غير صالحة.", code: "INVALID_REQUEST" },
          { status: 400 }
        );
      }

      outputLanguage = resolveOutputLanguageOption(body.outputLanguage);

      if (body.text && typeof body.text === "string" && body.text.trim()) {
        rawText = body.text;
        sourceType =
          body.sourceType === "youtube" || body.sourceType === "pdf"
            ? body.sourceType
            : "text";
        sourceLabel = body.sourceLabel?.trim() || "Pasted Text";
        titleHint = body.title?.trim() || undefined;
      } else if (body.youtubeUrl && typeof body.youtubeUrl === "string") {
        const extracted = await extractYoutubeTranscript(
          body.youtubeUrl,
          outputLanguage
        );
        rawText = extracted.text;
        sourceType = "youtube";
        sourceLabel = extracted.sourceLabel;
        titleHint = extracted.title;
      }
    }

    const normalizedInput = normalizeWhitespace(rawText);
    if (normalizedInput.length < 40) {
      return NextResponse.json(
        {
          error:
            "النص المدخل قصير جداً لتوليد حزمة مراجعة مفيدة. يرجى إدخال نص أطول (40 حرفاً على الأقل).",
          code: "TEXT_TOO_SHORT",
        },
        { status: 400 }
      );
    }

    const { text: safeText, wasTruncated, originalWordCount } =
      truncateForGroq(normalizedInput);
    const targetLanguage = resolveTargetLanguage(outputLanguage, safeText);
    const messages = buildGroqMessages(safeText, targetLanguage, titleHint);

    const modelCandidates = resolveGroqModelCandidates(process.env.GROQ_MODEL);
    const deadlineMs = Date.now() + 52_000;

    let normalizedPack: StudyPackContent | null = null;
    let usedModel = modelCandidates[0];
    let lastErrorStatus = 502;
    let lastErrorCode = "GROQ_API_ERROR";
    let lastErrorMessage =
      "لم يُرجع نموذج الذكاء الاصطناعي أي محتوى. يرجى المحاولة مرة أخرى.";

    for (let i = 0; i < modelCandidates.length; i++) {
      const model = modelCandidates[i];
      const hasMoreCandidates = i < modelCandidates.length - 1;
      const remainingMs = Math.max(8_000, deadlineMs - Date.now());

      const groqRes = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildGroqRequestBody(model, messages)),
        signal: AbortSignal.timeout(remainingMs),
      });

      const groqData = (await groqRes
        .json()
        .catch(() => null)) as GroqApiResponse | null;

      if (!groqRes.ok) {
        const apiError = groqData?.error;
        const apiMsg =
          apiError?.message || `Groq API HTTP ${groqRes.status}`;

        if (groqRes.status === 401) {
          return NextResponse.json(
            {
              error: "مفتاح GROQ_API_KEY غير صحيح أو منتهي الصلاحية.",
              code: "INVALID_API_KEY",
            },
            { status: 401 }
          );
        }

        if (
          isGroqModelFallbackError(
            groqRes.status,
            apiError?.code,
            apiError?.type,
            apiError?.message
          )
        ) {
          console.warn(
            `[MindSnap] Groq model "${model}" unavailable (${apiError?.code ?? groqRes.status}): ${apiMsg}`
          );
          lastErrorStatus = groqRes.status;
          lastErrorCode = apiError?.code || "MODEL_UNAVAILABLE";
          lastErrorMessage = apiMsg;
          if (hasMoreCandidates) continue;
          break;
        }

        if (groqRes.status === 429) {
          console.warn(`[MindSnap] Groq model "${model}" hit rate limit (429).`);
          lastErrorStatus = 429;
          lastErrorCode = "RATE_LIMIT";
          lastErrorMessage =
            "تم الوصول مؤقتاً إلى حد الطلبات في Groq API. يرجى الانتظار بضع ثوانٍ والمحاولة مجدداً.";
          if (hasMoreCandidates) continue;
          break;
        }

        return NextResponse.json(
          { error: apiMsg, code: apiError?.code || "GROQ_API_ERROR" },
          { status: groqRes.status >= 400 ? groqRes.status : 502 }
        );
      }

      const rawContent = groqData?.choices?.[0]?.message?.content;
      if (!rawContent) {
        lastErrorStatus = 502;
        lastErrorCode = "EMPTY_AI_RESPONSE";
        lastErrorMessage =
          "لم يُرجع نموذج الذكاء الاصطناعي أي محتوى. يرجى المحاولة مرة أخرى.";
        if (hasMoreCandidates) continue;
        break;
      }

      try {
        const parsedJson = parseGroqJsonContent(rawContent);
        normalizedPack = normalizeStudyPackJson(
          parsedJson,
          targetLanguage,
          titleHint
        );
        usedModel = model;
        break;
      } catch (parseErr) {
        lastErrorStatus = 502;
        lastErrorCode = "INVALID_AI_JSON";
        lastErrorMessage =
          parseErr instanceof Error
            ? parseErr.message
            : "تعذّر تحليل مخرجات النموذج بصيغة JSON.";
        if (hasMoreCandidates) continue;
      }
    }

    if (!normalizedPack) {
      return NextResponse.json(
        { error: lastErrorMessage, code: lastErrorCode },
        { status: lastErrorStatus >= 400 ? lastErrorStatus : 502 }
      );
    }

    // 2. Record daily consumption ONLY after successful AI pack generation
    const updatedUsage = await recordDailyUsage(usageCheck.identity);

    const successRes = NextResponse.json({
      pack: normalizedPack,
      meta: {
        sourceType,
        sourceLabel,
        outputLanguage,
        sourceWordCount: originalWordCount,
        wasTruncated,
        model: usedModel,
        usage: updatedUsage,
      },
    });
    attachGuestUsageCookies(successRes, usageCheck.identity, updatedUsage.used);
    return successRes;
  } catch (err) {
    if (err instanceof ExtractorError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.status }
      );
    }

    const message =
      err instanceof Error
        ? err.message
        : "حدث خطأ غير متوقع أثناء توليد حزمة المراجعة.";
    return NextResponse.json(
      { error: message, code: "GENERATE_FAILED" },
      { status: 500 }
    );
  }
}
