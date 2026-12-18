"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Cloud,
  FileText,
  FolderOpen,
  HardDrive,
  History,
  Pencil,
  RefreshCw,
  Search,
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
  onUpdatePackSubject: (id: string, subject: string) => void;
  onSelectPack: (pack: StudyPackRecord) => void;
  onDeletePack: (id: string) => void;
  onClearAll: () => void;
}

const FILTER_ALL = "__ALL__";
const FILTER_UNCATEGORIZED = "__UNCATEGORIZED__";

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
  onUpdatePackSubject,
  onSelectPack,
  onDeletePack,
  onClearAll,
}: HistoryDrawerProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] =
    useState<string>(FILTER_ALL);
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [editingSubjectValue, setEditingSubjectValue] = useState("");

  const subjectStats = useMemo(() => {
    const counts = new Map<string, number>();
    let uncategorizedCount = 0;

    for (const pack of packs) {
      const clean = (pack.subject ?? "").trim();
      if (!clean) {
        uncategorizedCount++;
      } else {
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }

    const subjects = Array.from(counts.entries()).sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    });

    return { subjects, uncategorizedCount };
  }, [packs]);

  const effectiveFilter = useMemo(() => {
    if (
      selectedSubjectFilter === FILTER_ALL ||
      selectedSubjectFilter === FILTER_UNCATEGORIZED
    ) {
      return selectedSubjectFilter;
    }
    const stillExists = subjectStats.subjects.some(
      ([name]) => name === selectedSubjectFilter
    );
    return stillExists ? selectedSubjectFilter : FILTER_ALL;
  }, [selectedSubjectFilter, subjectStats.subjects]);

  const filteredPacks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return packs.filter((pack) => {
      const cleanSubject = (pack.subject ?? "").trim();

      if (effectiveFilter === FILTER_UNCATEGORIZED) {
        if (cleanSubject) return false;
      } else if (effectiveFilter !== FILTER_ALL) {
        if (cleanSubject !== effectiveFilter) return false;
      }

      if (!query) return true;

      const haystack = [
        pack.title,
        cleanSubject,
        ...(Array.isArray(pack.summary) ? pack.summary : []),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [packs, effectiveFilter, searchQuery]);

  if (!isOpen) return null;

  const unsyncedCount = packs.filter((p) => !p.syncedToCloud).length;
  const existingSubjectNames = subjectStats.subjects.map(([name]) => name);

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

  const startEditingSubject = (pack: StudyPackRecord) => {
    setEditingPackId(pack.id);
    setEditingSubjectValue((pack.subject ?? "").trim());
  };

  const saveEditingSubject = (packId: string) => {
    onUpdatePackSubject(packId, editingSubjectValue.trim());
    setEditingPackId(null);
    setEditingSubjectValue("");
  };

  const cancelEditingSubject = () => {
    setEditingPackId(null);
    setEditingSubjectValue("");
  };

  const hasActiveFilter =
    searchQuery.trim().length > 0 || effectiveFilter !== FILTER_ALL;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-xs print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={copy.historyTitle}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-s border-slate-200 bg-white shadow-2xl">
        {/* Drawer Header */}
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

        {/* Instant Search & Subject Filter Chips */}
        {packs.length > 0 && (
          <div className="space-y-2.5 border-b border-slate-100 px-4 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-slate-400" />
              <input
                type="search"
                dir="auto"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.historySearchPlaceholder}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pe-8 ps-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-3 focus:ring-indigo-500/10"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 end-2 my-auto flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  aria-label={copy.clearText}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setSelectedSubjectFilter(FILTER_ALL)}
                className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                  effectiveFilter === FILTER_ALL
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/60"
                }`}
              >
                {copy.filterAll} ({packs.length})
              </button>

              {subjectStats.subjects.map(([subjectName, count]) => {
                const isActive = effectiveFilter === subjectName;
                return (
                  <button
                    key={subjectName}
                    type="button"
                    onClick={() => setSelectedSubjectFilter(subjectName)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                      isActive
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-indigo-200/80 bg-indigo-50/60 text-indigo-800 hover:bg-indigo-100/70"
                    }`}
                  >
                    <FolderOpen className="h-3 w-3 shrink-0" />
                    <span>{subjectName}</span>
                    <span
                      className={`rounded-full px-1.5 text-[10px] ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-white text-indigo-700"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              {subjectStats.subjects.length > 0 &&
                subjectStats.uncategorizedCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedSubjectFilter(FILTER_UNCATEGORIZED)
                    }
                    className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                      effectiveFilter === FILTER_UNCATEGORIZED
                        ? "border-slate-700 bg-slate-700 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {copy.subjectUncategorized} (
                    {subjectStats.uncategorizedCount})
                  </button>
                )}
            </div>
          </div>
        )}

        {/* Packs List */}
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
          ) : filteredPacks.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
              <p className="text-sm text-slate-500">{copy.historyNoMatches}</p>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedSubjectFilter(FILTER_ALL);
                  }}
                  className="rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
                >
                  {copy.historyClearFilters}
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPacks.map((pack) => {
                const isSelected = pack.id === activePackId;
                const isEditing = editingPackId === pack.id;
                const cleanSubject = (pack.subject ?? "").trim();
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

                    {/* Subject Tag / Inline Editor */}
                    <div className="mt-2.5 border-t border-slate-100 pt-2">
                      {isEditing ? (
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              dir="auto"
                              maxLength={60}
                              value={editingSubjectValue}
                              onChange={(e) =>
                                setEditingSubjectValue(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  saveEditingSubject(pack.id);
                                } else if (e.key === "Escape") {
                                  cancelEditingSubject();
                                }
                              }}
                              placeholder={copy.subjectFieldPlaceholder}
                              autoFocus
                              className="min-w-0 flex-1 rounded-lg border border-indigo-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                            />
                            <button
                              type="button"
                              onClick={() => saveEditingSubject(pack.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700"
                              aria-label={copy.subjectSaveBtn}
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{copy.subjectSaveBtn}</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditingSubject}
                              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50"
                              aria-label={copy.subjectCancelBtn}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {existingSubjectNames.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {existingSubjectNames.slice(0, 6).map((subj) => (
                                <button
                                  key={subj}
                                  type="button"
                                  onClick={() => setEditingSubjectValue(subj)}
                                  className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                                >
                                  {subj}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          {cleanSubject ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
                              <FolderOpen className="h-3 w-3 shrink-0" />
                              <span dir="auto">{cleanSubject}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              {copy.subjectUncategorized}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => startEditingSubject(pack)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-indigo-600 transition hover:bg-indigo-50"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>
                              {cleanSubject
                                ? copy.subjectEditBtn
                                : copy.subjectAddBtn}
                            </span>
                          </button>
                        </div>
                      )}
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
