import type { OutputLanguage } from "@/types/mindsnap";

/**
 * Conservative limits so `llama-3.3-70b-versatile` on Groq stays well inside
 * both context window and per-minute token budgets (especially for denser Arabic tokens).
 */
const MAX_CHAR_BUDGET = 15000;
const MAX_TOKEN_BUDGET = 5200;

export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function detectTextLanguage(text: string): "ar" | "en" {
  const arabicMatches = text.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g);
  const latinMatches = text.match(/[A-Za-z]/g);
  const arCount = arabicMatches ? arabicMatches.length : 0;
  const enCount = latinMatches ? latinMatches.length : 0;
  return arCount >= enCount * 0.45 && arCount > 10 ? "ar" : "en";
}

export function resolveTargetLanguage(
  outputLanguage: OutputLanguage,
  sourceText: string
): "ar" | "en" {
  if (outputLanguage === "ar" || outputLanguage === "en") {
    return outputLanguage;
  }
  return detectTextLanguage(sourceText);
}

/**
 * Estimates tokens conservatively: Arabic & non-ASCII text typically averages
 * ~1.7 chars/token in BPE tokenizers, while ASCII text averages ~3.8 chars/token.
 */
export function estimateTokenCount(text: string): number {
  let nonAscii = 0;
  for (let i = 0; i < text.length; i++) {
    if (text.charCodeAt(i) > 127) {
      nonAscii++;
    }
  }
  const ascii = text.length - nonAscii;
  return Math.ceil(ascii / 3.8 + nonAscii / 1.7);
}

/**
 * Safely truncates long source content while preserving both the opening context
 * (introduction/thesis) and the closing takeaways (conclusion/summary).
 */
export function truncateForGroq(rawText: string): {
  text: string;
  wasTruncated: boolean;
  originalWordCount: number;
} {
  const cleaned = normalizeWhitespace(rawText);
  const originalWordCount = countWords(cleaned);

  if (
    cleaned.length <= MAX_CHAR_BUDGET &&
    estimateTokenCount(cleaned) <= MAX_TOKEN_BUDGET
  ) {
    return {
      text: cleaned,
      wasTruncated: false,
      originalWordCount,
    };
  }

  // Binary search or proportional shrink to fit both char & token budgets cleanly
  let targetChars = Math.min(cleaned.length, MAX_CHAR_BUDGET);
  const currentTokens = estimateTokenCount(cleaned);
  if (currentTokens > MAX_TOKEN_BUDGET) {
    const ratio = MAX_TOKEN_BUDGET / currentTokens;
    targetChars = Math.min(targetChars, Math.floor(cleaned.length * ratio * 0.94));
  }
  targetChars = Math.max(2500, targetChars);

  // Take 72% from start (core topics & explanations) and 28% from end (conclusions)
  const headSize = Math.floor(targetChars * 0.72);
  const tailSize = Math.floor(targetChars * 0.28);

  let head = cleaned.slice(0, headSize);
  const lastHeadBreak = Math.max(
    head.lastIndexOf("\n"),
    head.lastIndexOf(". "),
    head.lastIndexOf("؟ "),
    head.lastIndexOf("، "),
    head.lastIndexOf(" ")
  );
  if (lastHeadBreak > headSize * 0.75) {
    head = head.slice(0, lastHeadBreak);
  }

  let tail = cleaned.slice(cleaned.length - tailSize);
  const firstTailBreak = tail.indexOf(" ");
  if (firstTailBreak > 0 && firstTailBreak < tailSize * 0.25) {
    tail = tail.slice(firstTailBreak + 1);
  }

  const combined = `${head.trim()}\n\n[... middle section trimmed to fit AI token budget ...]\n\n${tail.trim()}`;

  return {
    text: combined,
    wasTruncated: true,
    originalWordCount,
  };
}
