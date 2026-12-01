"use client";

import React from "react";
import {
  Cloud,
  FileText,
  HardDrive,
  History,
  RefreshCw,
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
  isSignedIn: boolean;
  userEmail?: string;
  autoSyncEnabled: boolean;
  isSyncing: boolean;
  onToggleAutoSync: (enabled: boolean) => void;
  onSyncLocalPacks: () => void;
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
  isSignedIn,
  userEmail,
  autoSyncEnabled,
  isSyncing,
  onToggleAutoSync,
  onSyncLocalPacks,
  onSelectPack,
  onDeletePack,
  onClearAll,
}: HistoryDrawerProps) {
  if (!isOpen) return null;

  const unsyncedCount = packs.filter((p) => !p.syncedToCloud).length;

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
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {copy.historyTitle}
              </h2>
              <p className="text-[11px] font-medium text-slate-500">
                {isSignedIn
                  ? `${copy.historyCloudActive}${userEmail ? ` (${userEmail})` : ""}`
                  : copy.historyLocalOnly}
              </p>
            </div>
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

        {/* Cloud Sync Controls (when signed in) */}
        {isSignedIn && (
          <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 px-4 py-3">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-slate-700">
              <span>{copy.historyAutoSyncLabel}</span>
              <input
                type="checkbox"
                checked={autoSyncEnabled}
                onChange={(e) => onToggleAutoSync(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
            </label>

            {unsyncedCount > 0 && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={onSyncLocalPacks}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>
                  {isSyncing
                    ? copy.historySyncing
                    : `${copy.historySyncNowBtn} (${unsyncedCount})`}
                </span>
              </button>
            )}
          </div>
        )}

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
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                            <span>{formatDate(pack.createdAt)}</span>
                            <span>•</span>
                            <span>
                              {pack.flashcards.length} {copy.historyCardsLabel}
                            </span>
                            <span>•</span>
                            <span>
                              {pack.quiz.length} {copy.historyQuizLabel}
                            </span>
                            {pack.lastQuizScore && (
                              <span>
                                • {pack.lastQuizScore.correct}/
                                {pack.lastQuizScore.total}
                              </span>
                            )}
                            {isSignedIn && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  pack.syncedToCloud
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-amber-50 text-amber-700"
                                }`}
                              >
                                {pack.syncedToCloud ? (
                                  <>
                                    <Cloud className="h-2.5 w-2.5" />
                                    <span>{copy.historyCloudBadge}</span>
                                  </>
                                ) : (
                                  <>
                                    <HardDrive className="h-2.5 w-2.5" />
                                    <span>{copy.historyLocalBadge}</span>
                                  </>
                                )}
                              </span>
                            )}
                          </div>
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
