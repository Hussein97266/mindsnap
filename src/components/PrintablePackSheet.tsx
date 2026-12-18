"use client";

import React from "react";
import { BrandLogo } from "@/components/BrandLogo";
import type { CopyBundle } from "@/lib/i18n";
import type { StudyPackRecord, UILanguage } from "@/types/mindsnap";

interface PrintablePackSheetProps {
  pack: StudyPackRecord;
  uiLang: UILanguage;
  copy: CopyBundle;
}

export function PrintablePackSheet({
  pack,
  uiLang,
  copy,
}: PrintablePackSheetProps) {
  const packDir = pack.detectedLanguage === "ar" ? "rtl" : "ltr";
  const cleanSubject = (pack.subject ?? "").trim();

  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat(
        pack.detectedLanguage === "ar" ? "ar" : uiLang === "ar" ? "ar" : "en",
        {
          year: "numeric",
          month: "long",
          day: "numeric",
        }
      ).format(new Date(pack.createdAt));
    } catch {
      return pack.createdAt.slice(0, 10);
    }
  })();

  return (
    <article
      dir={packDir}
      className="hidden print:block bg-white text-slate-900"
      aria-label="Printable Study Pack"
    >
      {/* Document Header */}
      <header className="print-avoid-break border-b-2 border-indigo-600 pb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <div>
              <p className="text-lg font-extrabold tracking-tight text-indigo-700">
                MindSnap
              </p>
              <p className="text-[11px] text-slate-500">{copy.tagline}</p>
            </div>
          </div>

          <div className="text-end text-xs text-slate-600">
            <p>
              <span className="font-bold text-slate-800">
                {copy.printDateLabel}{" "}
              </span>
              {formattedDate}
            </p>
            {cleanSubject && (
              <p className="mt-0.5">
                <span className="font-bold text-slate-800">
                  {copy.printSubjectLabel}{" "}
                </span>
                <span className="font-semibold text-indigo-700">
                  {cleanSubject}
                </span>
              </p>
            )}
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold leading-snug text-slate-950">
          {pack.title}
        </h1>

        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="rounded-md border border-slate-300 px-2 py-0.5 font-semibold">
            {copy.sourceLabels[pack.sourceType]}
          </span>
          {cleanSubject && (
            <span className="rounded-md border border-indigo-300 bg-indigo-50 px-2 py-0.5 font-bold text-indigo-800">
              {cleanSubject}
            </span>
          )}
          <span>
            {pack.sourceWordCount.toLocaleString()} {copy.wordsLabel}
          </span>
        </div>
      </header>

      {/* 1. Executive Summary */}
      <section className="mt-6">
        <h2 className="print-section-heading mb-3 border-b border-slate-200 pb-1.5 text-base font-extrabold text-indigo-800">
          {copy.summaryTitle}
        </h2>
        <ol className="space-y-2.5">
          {pack.summary.map((point, idx) => (
            <li
              key={idx}
              className="print-avoid-break flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm leading-relaxed text-slate-900"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                {idx + 1}
              </span>
              <span>{point}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* 2. Structured Mind Map Outline */}
      {pack.mindMap?.branches?.length > 0 && (
        <section className="mt-6">
          <h2 className="print-section-heading mb-3 border-b border-slate-200 pb-1.5 text-base font-extrabold text-indigo-800">
            {copy.printMindMapOutlineTitle}: {pack.mindMap.root}
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {pack.mindMap.branches.map((branch) => (
              <div
                key={branch.id}
                className="print-avoid-break rounded-xl border border-slate-200 p-3"
              >
                <p className="text-sm font-bold text-slate-950">
                  {branch.label}
                </p>
                {branch.children.length > 0 && (
                  <ul className="mt-1.5 list-disc space-y-1 ps-4 text-xs leading-relaxed text-slate-700">
                    {branch.children.map((child) => (
                      <li key={child.id}>
                        <span className="font-semibold text-slate-900">
                          {child.label}
                        </span>
                        {child.note ? ` — ${child.note}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. Flashcards (Q&A Cards) */}
      {pack.flashcards.length > 0 && (
        <section className="mt-6">
          <h2 className="print-section-heading mb-3 border-b border-slate-200 pb-1.5 text-base font-extrabold text-indigo-800">
            {copy.printCardsTitle} ({pack.flashcards.length})
          </h2>
          <div className="space-y-3">
            {pack.flashcards.map((card, idx) => (
              <div
                key={card.id}
                className="print-avoid-break rounded-xl border border-slate-300 bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-bold leading-snug text-slate-950">
                    <span className="me-1.5 text-indigo-700">{idx + 1}.</span>
                    {card.question}
                  </p>
                  {card.tag && (
                    <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {card.tag}
                    </span>
                  )}
                </div>
                <p className="mt-2 border-t border-slate-100 pt-2 text-xs leading-relaxed text-slate-800">
                  {card.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Quiz Answer Key */}
      {pack.quiz.length > 0 && (
        <section className="mt-6">
          <h2 className="print-section-heading mb-3 border-b border-slate-200 pb-1.5 text-base font-extrabold text-indigo-800">
            {copy.printQuizKeyTitle} ({pack.quiz.length})
          </h2>
          <div className="space-y-2.5">
            {pack.quiz.map((q, idx) => (
              <div
                key={q.id}
                className="print-avoid-break rounded-xl border border-slate-200 p-3 text-xs leading-relaxed"
              >
                <p className="text-sm font-bold text-slate-950">
                  {idx + 1}. {q.question}
                </p>
                <p className="mt-1.5 font-semibold text-emerald-800">
                  ✓ {q.options[q.correctIndex]}
                </p>
                {q.explanation && (
                  <p className="mt-1 text-slate-600">{q.explanation}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-200 pt-3 text-center text-[11px] text-slate-500">
        {copy.printFooterNote}
      </footer>
    </article>
  );
}
