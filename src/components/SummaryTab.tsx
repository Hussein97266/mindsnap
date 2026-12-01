"use client";

import React, { useState } from "react";
import { Check, Copy, FileDown } from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";
import type { StudyPackRecord } from "@/types/mindsnap";

interface SummaryTabProps {
  pack: StudyPackRecord;
  copy: CopyBundle;
}

export function SummaryTab({ pack, copy }: SummaryTabProps) {
  const [copiedMode, setCopiedMode] = useState<"summary" | "markdown" | null>(
    null
  );
  const contentDir = pack.detectedLanguage === "ar" ? "rtl" : "ltr";

  const handleCopySummary = async () => {
    const text = [
      pack.title,
      "",
      ...pack.summary.map((item, idx) => `${idx + 1}. ${item}`),
    ].join("\n");
    await navigator.clipboard.writeText(text);
    setCopiedMode("summary");
    setTimeout(() => setCopiedMode(null), 2000);
  };

  const handleCopyMarkdown = async () => {
    const md = [
      `# ${pack.title}`,
      "",
      `## ${copy.summaryTitle}`,
      ...pack.summary.map((item) => `- ${item}`),
      "",
      `## ${copy.flashcardsTitle}`,
      ...pack.flashcards.map(
        (fc, i) => `**${i + 1}. ${fc.question}**\n${fc.answer}`
      ),
      "",
      `## ${copy.mindMapTitle}: ${pack.mindMap.root}`,
      ...pack.mindMap.branches.flatMap((b) => [
        `- **${b.label}**`,
        ...b.children.map(
          (c) => `  - ${c.label}${c.note ? ` — ${c.note}` : ""}`
        ),
      ]),
      "",
      `## ${copy.quizTitle}`,
      ...pack.quiz.map(
        (q, i) =>
          `${i + 1}. ${q.question}\n   - ✅ ${q.options[q.correctIndex]}\n   - ${q.explanation}`
      ),
    ].join("\n");
    await navigator.clipboard.writeText(md);
    setCopiedMode("markdown");
    setTimeout(() => setCopiedMode(null), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            {copy.summaryTitle}
          </h3>
          <p className="text-xs text-slate-500 sm:text-sm">
            {copy.summarySubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            {copiedMode === "summary" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">{copy.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>{copy.copySummary}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copiedMode === "markdown" ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">{copy.copied}</span>
              </>
            ) : (
              <>
                <FileDown className="h-3.5 w-3.5" />
                <span>{copy.copyMarkdown}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <ol dir={contentDir} className="space-y-3">
        {pack.summary.map((point, index) => (
          <li
            key={index}
            className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-indigo-200 hover:bg-white hover:shadow-xs"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-emerald-500 text-xs font-bold text-white shadow-xs">
              {index + 1}
            </span>
            <p className="text-sm leading-relaxed text-slate-800 sm:text-[15px]">
              {point}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
