import type {
  FlashcardItem,
  MindMapBranch,
  MindMapData,
  OutputLanguage,
  QuizQuestion,
  StudyPackContent,
} from "@/types/mindsnap";

export const DEFAULT_GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "meta-llama/llama-4-scout-17b-16e-instruct",
  "llama-3.1-8b-instant",
] as const;

export function resolveGroqModelCandidates(envModel?: string): string[] {
  const configured = (envModel ?? "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const ordered: string[] = [];

  for (const model of [...configured, ...DEFAULT_GROQ_MODELS]) {
    if (!seen.has(model)) {
      seen.add(model);
      ordered.push(model);
    }
  }

  return ordered;
}

export function isGroqModelFallbackError(
  status: number,
  errorCode?: string,
  errorType?: string,
  errorMessage?: string
): boolean {
  if (status === 404 || status === 403) {
    return true;
  }

  const normalizedCode = (errorCode ?? "").toLowerCase();
  if (
    [
      "model_not_found",
      "model_decommissioned",
      "model_not_available",
      "model_permission_blocked_org",
      "model_permission_blocked_project",
      "permission_denied",
      "access_denied",
      "json_validate_failed",
    ].includes(normalizedCode)
  ) {
    return true;
  }

  const normalizedType = (errorType ?? "").toLowerCase();
  if (
    normalizedType === "not_found_error" ||
    normalizedType === "permission_error"
  ) {
    return true;
  }

  const msg = errorMessage ?? "";
  return (
    /model.*(not found|does not exist|decommissioned|deprecated|not available|no longer supported|access|permission|blocked|restricted|unsupported)/i.test(
      msg
    ) ||
    /do not have access/i.test(msg) ||
    /not allowed to use/i.test(msg)
  );
}

export function buildGroqRequestBody(
  model: string,
  messages: Array<{ role: "system" | "user"; content: string }>
): Record<string, unknown> {
  const isReasoningGptOss = model.toLowerCase().includes("gpt-oss");

  return {
    model,
    response_format: { type: "json_object" },
    temperature: 0.3,
    max_completion_tokens: isReasoningGptOss ? 6000 : 3500,
    ...(isReasoningGptOss
      ? { reasoning_effort: "low", include_reasoning: false }
      : {}),
    messages,
  };
}

export function parseGroqJsonContent(rawContent: string): unknown {
  try {
    return JSON.parse(rawContent);
  } catch {
    const unfenced = rawContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
    try {
      return JSON.parse(unfenced);
    } catch {
      const firstBrace = unfenced.indexOf("{");
      const lastBrace = unfenced.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        return JSON.parse(unfenced.slice(firstBrace, lastBrace + 1));
      }
      throw new Error("AI response could not be parsed as a valid JSON object.");
    }
  }
}

export function buildGroqMessages(
  sourceText: string,
  targetLanguage: "ar" | "en",
  titleHint?: string
): Array<{ role: "system" | "user"; content: string }> {
  const languageDirective =
    targetLanguage === "ar"
      ? "Write ALL output strings (title, summary, flashcards, mindMap, quiz questions, options, and explanations) in clear, natural, modern professional Arabic (العربية الفصحى الواضحة). Set \"detectedLanguage\" to \"ar\"."
      : "Write ALL output strings (title, summary, flashcards, mindMap, quiz questions, options, and explanations) in clear, natural, modern professional English. Set \"detectedLanguage\" to \"en\".";

  const systemPrompt = `You are MindSnap AI, an expert knowledge architect for professionals, researchers, and students.
Transform the provided source content into a structured, high-retention study & comprehension pack returned as a single valid JSON object.

${languageDirective}

Strict JSON schema requirements:
{
  "title": "Concise, informative title (max 80 chars)",
  "detectedLanguage": "${targetLanguage}",
  "summary": [
    "5 distinct, high-signal executive takeaways (each 1-2 crisp sentences covering core facts, insights, or decisions)"
  ],
  "flashcards": [
    {
      "id": "fc-1",
      "question": "Focused active-recall prompt or concept question",
      "answer": "Concise, accurate, memorable answer",
      "tag": "Short 1-2 word category tag"
    }
  ],
  "mindMap": {
    "root": "Core theme (max 45 chars)",
    "branches": [
      {
        "id": "b-1",
        "label": "Primary branch heading (max 45 chars)",
        "children": [
          {
            "id": "n-1-1",
            "label": "Sub-point label (max 55 chars)",
            "note": "Optional brief detail (max 90 chars)"
          }
        ]
      }
    ]
  },
  "quiz": [
    {
      "id": "q-1",
      "question": "Scenario or conceptual multiple-choice question",
      "options": ["Choice 1", "Choice 2", "Choice 3", "Choice 4"],
      "correctIndex": 0,
      "explanation": "Brief 1-2 sentence explanation of why the correct choice is right"
    }
  ]
}

Strict constraints:
- "summary" MUST contain exactly 5 bullet strings.
- "flashcards" MUST contain between 8 and 12 cards (aim for 10 when content permits).
- "mindMap.branches" MUST contain 4 to 6 branches, and each branch MUST have 2 to 4 children sub-nodes. Keep labels concise so they render cleanly in a visual tree.
- "quiz" MUST contain between 5 and 8 questions (aim for 6). Each question MUST have 4 distinct options, a valid 0-based "correctIndex" (0, 1, 2, or 3 — distribute correct answers across indices rather than always 0), and a brief "explanation".
- Ground every fact strictly in the provided content. Do not invent unsupported claims.
- Output ONLY a valid JSON object with no markdown fences or commentary.`;

  const userPrompt = titleHint
    ? `Return a valid JSON object matching the schema.\nSource Title Hint: ${titleHint}\n\nSource Content:\n${sourceText}`
    : `Return a valid JSON object matching the schema.\nSource Content:\n${sourceText}`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}

function asNonEmptyString(val: unknown, fallback = ""): string {
  return typeof val === "string" ? val.trim() : fallback;
}

export function normalizeStudyPackJson(
  raw: unknown,
  fallbackLanguage: "ar" | "en",
  titleHint?: string
): StudyPackContent {
  if (!raw || typeof raw !== "object") {
    throw new Error("AI response was not a valid JSON object.");
  }

  const obj = raw as Record<string, unknown>;
  const detectedLanguage: "ar" | "en" =
    obj.detectedLanguage === "ar" || obj.detectedLanguage === "en"
      ? obj.detectedLanguage
      : fallbackLanguage;

  const title =
    asNonEmptyString(obj.title) ||
    asNonEmptyString(titleHint) ||
    (detectedLanguage === "ar" ? "حزمة معرفة MindSnap" : "MindSnap Knowledge Pack");

  // Summary: aim for 5 clean bullets
  const rawSummary = Array.isArray(obj.summary) ? obj.summary : [];
  const summary = rawSummary
    .map((item) => asNonEmptyString(item))
    .filter(Boolean)
    .slice(0, 5);

  if (summary.length === 0) {
    throw new Error("Generated pack is missing executive summary points.");
  }

  // Flashcards: 8-12 normalized items
  const rawCards = Array.isArray(obj.flashcards) ? obj.flashcards : [];
  const flashcards: FlashcardItem[] = [];
  rawCards.forEach((item, index) => {
    if (!item || typeof item !== "object") return;
    const card = item as Record<string, unknown>;
    const question = asNonEmptyString(card.question);
    const answer = asNonEmptyString(card.answer);
    if (!question || !answer) return;
    const tag = asNonEmptyString(card.tag);
    flashcards.push({
      id: asNonEmptyString(card.id) || `fc-${index + 1}`,
      question,
      answer,
      ...(tag ? { tag } : {}),
    });
  });

  if (flashcards.length === 0) {
    throw new Error("Generated pack is missing flashcards.");
  }

  // Mind Map normalization
  const rawMap =
    obj.mindMap && typeof obj.mindMap === "object"
      ? (obj.mindMap as Record<string, unknown>)
      : {};
  const rawBranches = Array.isArray(rawMap.branches) ? rawMap.branches : [];
  const branches: MindMapBranch[] = [];

  rawBranches.forEach((branchRaw, bIdx) => {
    if (!branchRaw || typeof branchRaw !== "object") return;
    const b = branchRaw as Record<string, unknown>;
    const label = asNonEmptyString(b.label);
    if (!label) return;
    const rawChildren = Array.isArray(b.children) ? b.children : [];
    const children = rawChildren
      .map((childRaw, cIdx) => {
        if (typeof childRaw === "string") {
          const clean = childRaw.trim();
          return clean ? { id: `n-${bIdx + 1}-${cIdx + 1}`, label: clean } : null;
        }
        if (!childRaw || typeof childRaw !== "object") return null;
        const c = childRaw as Record<string, unknown>;
        const cLabel = asNonEmptyString(c.label);
        if (!cLabel) return null;
        const note = asNonEmptyString(c.note);
        return {
          id: asNonEmptyString(c.id) || `n-${bIdx + 1}-${cIdx + 1}`,
          label: cLabel,
          ...(note ? { note } : {}),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 5);

    branches.push({
      id: asNonEmptyString(b.id) || `b-${bIdx + 1}`,
      label,
      children,
    });
  });

  const mindMap: MindMapData = {
    root: asNonEmptyString(rawMap.root) || title,
    branches:
      branches.length > 0
        ? branches.slice(0, 7)
        : summary.slice(0, 4).map((point, idx) => ({
            id: `b-${idx + 1}`,
            label: point.slice(0, 60),
            children: [],
          })),
  };

  // Quiz normalization
  const rawQuiz = Array.isArray(obj.quiz) ? obj.quiz : [];
  const quiz: QuizQuestion[] = [];
  rawQuiz.forEach((item, qIdx) => {
    if (!item || typeof item !== "object") return;
    const q = item as Record<string, unknown>;
    const question = asNonEmptyString(q.question);
    const options = Array.isArray(q.options)
      ? q.options.map((o) => asNonEmptyString(o)).filter(Boolean).slice(0, 4)
      : [];
    if (!question || options.length < 2) return;

    const rawIdx =
      typeof q.correctIndex === "number" && Number.isInteger(q.correctIndex)
        ? q.correctIndex
        : 0;
    const correctIndex = Math.max(0, Math.min(options.length - 1, rawIdx));
    const explanation =
      asNonEmptyString(q.explanation) ||
      (detectedLanguage === "ar"
        ? `الإجابة الصحيحة هي: ${options[correctIndex]}`
        : `Correct answer: ${options[correctIndex]}`);

    quiz.push({
      id: asNonEmptyString(q.id) || `q-${qIdx + 1}`,
      question,
      options,
      correctIndex,
      explanation,
    });
  });

  if (quiz.length === 0) {
    throw new Error("Generated pack is missing quiz questions.");
  }

  return {
    title,
    detectedLanguage,
    summary,
    flashcards: flashcards.slice(0, 12),
    mindMap,
    quiz: quiz.slice(0, 8),
  };
}

export function resolveOutputLanguageOption(val: unknown): OutputLanguage {
  if (val === "ar" || val === "en" || val === "auto") {
    return val;
  }
  return "auto";
}
