"use client";

import React, { useState } from "react";
import {
  FileText,
  GitFork,
  HelpCircle,
  Info,
  Layers,
  ListChecks,
  Plus,
  Type,
} from "lucide-react";
import { YouTubeIcon } from "@/components/BrandLogo";
import { FlashcardsTab } from "@/components/FlashcardsTab";
import { MindMapTab } from "@/components/MindMapTab";
import { QuizTab } from "@/components/QuizTab";
import { SummaryTab } from "@/components/SummaryTab";
import type { CopyBundle } from "@/lib/i18n";
import type { StudyPackRecord, UILanguage } from "@/types/mindsnap";

type ResultTab = "summary" | "flashcards" | "mindMap" | "quiz";

interface StudyPackViewerProps {
  pack: StudyPackRecord;
  uiLang: UILanguage;
  copy: CopyBundle;
  onUpdateCardProgress: (masteredIds: string[], reviewIds: string[]) => void;
  onSaveQuizScore: (score: { correct: number; total: number }) => void;
  onCreateNew: () => void;
}

export function StudyPackViewer({
  pack,
  uiLang,
  copy,
  onUpdateCardProgress,
  onSaveQuizScore,
  onCreateNew,
}: StudyPackViewerProps) {
  const [activeTab, setActiveTab] = useState<ResultTab>("summary");

  const SourceIcon =
    pack.sourceType === "youtube"
      ? YouTubeIcon
      : pack.sourceType === "pdf"
        ? FileText
        : Type;

  const packDir = pack.detectedLanguage === "ar" ? "rtl" : "ltr";

  return (
    <section
      id="mindsnap-viewer"
      className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6"
    >
      {/* Pack Header */}
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
              <SourceIcon className="h-3.5 w-3.5" />
              <span>{copy.sourceLabels[pack.sourceType]}</span>
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
              {pack.detectedLanguage === "ar" ? "العربية" : "English"}
            </span>
            <span className="text-slate-400">
              {pack.sourceWordCount.toLocaleString()} {copy.wordsLabel}
            </span>
          </div>

          <h2
            dir={packDir}
            className="text-lg font-extrabold leading-snug text-slate-900 sm:text-2xl"
          >
            {pack.title}
          </h2>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
        >
          <Plus className="h-3.5 w-3.5 text-indigo-600" />
          <span>{copy.newPackBtn}</span>
        </button>
      </div>

      {/* Truncation Notice */}
      {pack.wasTruncated && (
        <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/70 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{copy.truncatedNotice}</span>
        </div>
      )}

      {/* 4 Review Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Study Pack Sections"
        className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto rounded-2xl bg-slate-100 p-1.5"
      >
        {(
          [
            {
              id: "summary",
              label: copy.resultTabs.summary,
              count: pack.summary.length,
              Icon: ListChecks,
            },
            {
              id: "flashcards",
              label: copy.resultTabs.flashcards,
              count: pack.flashcards.length,
              Icon: Layers,
            },
            {
              id: "mindMap",
              label: copy.resultTabs.mindMap,
              count: pack.mindMap.branches.length,
              Icon: GitFork,
            },
            {
              id: "quiz",
              label: copy.resultTabs.quiz,
              count: pack.quiz.length,
              Icon: HelpCircle,
            },
          ] as const
        ).map(({ id, label, count, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(id)}
              className={`flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold whitespace-nowrap transition sm:text-sm ${
                isActive
                  ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? "text-emerald-600" : "text-slate-400"
                }`}
              />
              <span>{label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700"
                    : "bg-slate-200/70 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-5">
        {activeTab === "summary" && <SummaryTab pack={pack} copy={copy} />}
        {activeTab === "flashcards" && (
          <FlashcardsTab
            key={pack.id}
            pack={pack}
            copy={copy}
            uiLang={uiLang}
            onUpdateProgress={onUpdateCardProgress}
          />
        )}
        {activeTab === "mindMap" && (
          <MindMapTab key={pack.id} pack={pack} copy={copy} />
        )}
        {activeTab === "quiz" && (
          <QuizTab
            key={pack.id}
            pack={pack}
            copy={copy}
            onSaveScore={onSaveQuizScore}
          />
        )}
      </div>
    </section>
  );
}
