"use client";

import React from "react";
import {
  FileText,
  History,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { YouTubeIcon } from "@/components/BrandLogo";
import type { CopyBundle } from "@/lib/i18n";
import type { StudyPackRecord, UILanguage } from "@/types/mindsnap";

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  packs: StudyPackRecord[];
  activePackId: string | null;
  uiLang: UILanguage;
  copy: CopyBundle;
  onSelectPack: (pack: StudyPackRecord) => void;
  onDeletePack: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  isOpen,
  onClose,
  packs,
  activePackId,
  uiLang,
  copy,
  onSelectPack,
  onDeletePack,
  onClearAll,
}: HistoryDrawerProps) {
  if (!isOpen) return null;

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(uiLang === "ar" ? "ar" : "en", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={copy.historyTitle}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-s border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <History className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              {copy.historyTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={copy.close}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {packs.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <History className="h-6 w-6" />
              </div>
              <p className="text-sm leading-relaxed text-slate-500">
                {copy.historyEmpty}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {packs.map((pack) => {
                const isSelected = pack.id === activePackId;
                const Icon =
                  pack.sourceType === "youtube"
                    ? YouTubeIcon
                    : pack.sourceType === "pdf"
                      ? FileText
                      : Type;

                return (
                  <div
                    key={pack.id}
                    className={`group rounded-2xl border p-3.5 transition ${
                      isSelected
                        ? "border-indigo-300 bg-indigo-50/70"
                        : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectPack(pack);
                          onClose();
                        }}
                        className="flex min-w-0 flex-1 items-start gap-3 text-start"
                      >
                        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-indigo-600">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            className="line-clamp-2 text-sm font-bold text-slate-900"
                            dir="auto"
                          >
                            {pack.title}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-slate-500">
                            {formatDate(pack.createdAt)} •{" "}
                            {pack.flashcards.length} {copy.historyCardsLabel} •{" "}
                            {pack.quiz.length} {copy.historyQuizLabel}
                            {pack.lastQuizScore
                              ? ` • ${pack.lastQuizScore.correct}/${pack.lastQuizScore.total}`
                              : ""}
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeletePack(pack.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        aria-label={copy.historyDelete}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {packs.length > 0 && (
          <div className="border-t border-slate-100 p-4">
            <button
              type="button"
              onClick={onClearAll}
              className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
            >
              {copy.historyClearAll}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
