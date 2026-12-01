import { NextResponse } from "next/server";
import { extractPdfText, MAX_PDF_BYTES } from "@/lib/extractors/pdf";
import {
  extractTextFromDocumentContent,
  getSupportedFileExtension,
} from "@/lib/extractors/subtitles";
import {
  ExtractorError,
  extractYoutubeTranscript,
} from "@/lib/extractors/youtube";
import { resolveOutputLanguageOption } from "@/lib/groq-pack";
import { countWords } from "@/lib/text-utils";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");

      if (!(file instanceof File)) {
        return NextResponse.json(
          {
            error: "يرجى إرفاق ملف صالح (.pdf أو .srt أو .vtt أو .txt أو .md).",
            code: "INVALID_FILE",
          },
          { status: 400 }
        );
      }

      const fileName = file.name || "document.pdf";
      const ext = getSupportedFileExtension(fileName);
      if (!ext) {
        return NextResponse.json(
          {
            error:
              "نوع الملف غير مدعوم. الصيغ المدعومة هي: PDF, SRT, VTT, TXT, MD.",
            code: "INVALID_FILE",
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          {
            error: "حجم الملف يتجاوز الحد الأقصى المسموح به (10MB).",
            code: "FILE_TOO_LARGE",
          },
          { status: 400 }
        );
      }

      if (ext === "pdf") {
        const buffer = await file.arrayBuffer();
        const extracted = await extractPdfText(buffer, fileName);
        return NextResponse.json(extracted);
      }

      const rawText = await file.text();
      const cleanedText = extractTextFromDocumentContent(rawText, fileName);
      if (cleanedText.replace(/\s+/g, "").length < 40) {
        return NextResponse.json(
          {
            error: "الملف المرفوع فارغ أو لا يحتوي على نص كافٍ بعد التنظيف.",
            code: "EMPTY_FILE_TEXT",
          },
          { status: 422 }
        );
      }

      return NextResponse.json({
        text: cleanedText,
        title: fileName.replace(/\.(srt|vtt|txt|md)$/i, "").trim() || fileName,
        sourceLabel: fileName,
        wordCount: countWords(cleanedText),
      });
    }

    const body = (await request.json().catch(() => null)) as {
      sourceType?: string;
      youtubeUrl?: string;
      outputLanguage?: string;
    } | null;

    if (!body || body.sourceType !== "youtube" || !body.youtubeUrl) {
      return NextResponse.json(
        {
          error: "طلب استخراج غير مكتمل. يرجى إدخال رابط YouTube أو رفع ملف.",
          code: "INVALID_REQUEST",
        },
        { status: 400 }
      );
    }

    const extracted = await extractYoutubeTranscript(
      body.youtubeUrl,
      resolveOutputLanguageOption(body.outputLanguage)
    );

    return NextResponse.json(extracted);
  } catch (err) {
    if (err instanceof ExtractorError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          ...(err.videoMeta
            ? {
                videoId: err.videoMeta.videoId,
                title: err.videoMeta.title,
                authorName: err.videoMeta.authorName,
                thumbnailUrl: err.videoMeta.thumbnailUrl,
              }
            : {}),
        },
        { status: err.status }
      );
    }

    const message =
      err instanceof Error ? err.message : "حدث خطأ غير متوقع أثناء استخراج المحتوى.";
    return NextResponse.json(
      { error: message, code: "EXTRACTION_FAILED" },
      { status: 500 }
    );
  }
}
