import { normalizeWhitespace } from "@/lib/text-utils";

const SRT_TIMECODE_REGEX =
  /^\d{1,2}:\d{2}:\d{2}[,.]\d{3}\s*-->\s*\d{1,2}:\d{2}:\d{2}[,.]\d{3}(?:.*)?$/;
const VTT_TIMECODE_REGEX =
  /^(?:\d{1,2}:)?\d{2}:\d{2}\.\d{3}\s*-->\s*(?:\d{1,2}:)?\d{2}:\d{2}\.\d{3}(?:.*)?$/;

function stripSubtitleMarkup(line: string): string {
  return line
    .replace(/<[^>]+>/g, " ")
    .replace(/\{\\[^}]+\}/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function appendUniqueLines(lines: string[]): string {
  const deduped: string[] = [];
  for (const line of lines) {
    if (!line) continue;
    if (deduped.length > 0 && deduped[deduped.length - 1] === line) {
      continue;
    }
    deduped.push(line);
  }
  return normalizeWhitespace(deduped.join(" "));
}

export function cleanSrtContent(raw: string): string {
  const withoutBom = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = withoutBom.split("\n");
  const textLines: string[] = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    if (/^\d+$/.test(trimmed)) continue;
    if (SRT_TIMECODE_REGEX.test(trimmed)) continue;

    const cleaned = stripSubtitleMarkup(trimmed);
    if (cleaned) textLines.push(cleaned);
  }

  return appendUniqueLines(textLines);
}

export function cleanVttContent(raw: string): string {
  const withoutBom = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const blocks = withoutBom.split(/\n{2,}/);
  const textLines: string[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const first = lines[0];
    if (
      first.startsWith("WEBVTT") ||
      first.startsWith("NOTE") ||
      first.startsWith("STYLE") ||
      first.startsWith("REGION")
    ) {
      continue;
    }

    // Skip WEBVTT header metadata lines like Kind: captions / Language: en
    const hasTimecode = lines.some((l) => VTT_TIMECODE_REGEX.test(l));
    if (!hasTimecode && lines.every((l) => /^[A-Za-z-]+:\s/.test(l))) {
      continue;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (VTT_TIMECODE_REGEX.test(line)) continue;
      // Optional cue identifier right before a timestamp line
      if (
        i + 1 < lines.length &&
        VTT_TIMECODE_REGEX.test(lines[i + 1])
      ) {
        continue;
      }
      const cleaned = stripSubtitleMarkup(line);
      if (cleaned) textLines.push(cleaned);
    }
  }

  return appendUniqueLines(textLines);
}

export type SupportedDocumentExtension = "pdf" | "srt" | "vtt" | "txt" | "md";

export function getSupportedFileExtension(
  fileName: string
): SupportedDocumentExtension | null {
  const lower = fileName.trim().toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".srt")) return "srt";
  if (lower.endsWith(".vtt")) return "vtt";
  if (lower.endsWith(".txt")) return "txt";
  if (lower.endsWith(".md")) return "md";
  return null;
}

export function extractTextFromDocumentContent(
  rawContent: string,
  fileName: string
): string {
  const ext = getSupportedFileExtension(fileName);
  if (ext === "srt") {
    return cleanSrtContent(rawContent);
  }
  if (ext === "vtt") {
    return cleanVttContent(rawContent);
  }
  return normalizeWhitespace(rawContent.replace(/^\uFEFF/, ""));
}
