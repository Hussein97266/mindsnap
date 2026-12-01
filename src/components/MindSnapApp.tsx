"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { History, Languages, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { HistoryDrawer } from "@/components/HistoryDrawer";
import {
  InputWorkspace,
  type GenerateSubmission,
  type YouTubeFallbackInfo,
} from "@/components/InputWorkspace";
import { PwaInstallButton } from "@/components/PwaInstallButton";
import { StudyPackViewer } from "@/components/StudyPackViewer";
import {
  extractTextFromDocumentContent,
  getSupportedFileExtension,
} from "@/lib/extractors/subtitles";
import { COPY } from "@/lib/i18n";
import {
  clearLocalPacks,
  deleteLocalPack,
  getServerPacksSnapshot,
  getServerUiLangSnapshot,
  loadLocalPacks,
  loadUiLanguage,
  saveLocalPack,
  saveUiLanguage,
  subscribeLocalStore,
  updateLocalPackProgress,
} from "@/lib/storage/local-packs";
import {
  deleteCloudStudyPack,
  syncCloudStudyPack,
} from "@/lib/supabase/packs";
import type {
  ApiErrorResponse,
  ExtractResponse,
  SourceType,
  StudyPackContent,
  StudyPackRecord,
} from "@/types/mindsnap";

export function MindSnapApp() {
  const uiLang = useSyncExternalStore(
    subscribeLocalStore,
    loadUiLanguage,
    getServerUiLangSnapshot
  );
  const savedPacks = useSyncExternalStore(
    subscribeLocalStore,
    loadLocalPacks,
    getServerPacksSnapshot
  );

  const [selectedPackId, setSelectedPackId] = useState<string | null | undefined>(
    undefined
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [loadingStage, setLoadingStage] = useState<
    "idle" | "extracting" | "generating"
  >("idle");
  const [loadingSourceType, setLoadingSourceType] =
    useState<SourceType>("youtube");
  const [errorState, setErrorState] = useState<{
    message: string;
    code?: string;
  } | null>(null);
  const [youtubeFallback, setYoutubeFallback] =
    useState<YouTubeFallbackInfo | null>(null);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === "ar" ? "rtl" : "ltr";
  }, [uiLang]);

  const activePack =
    selectedPackId === undefined
      ? (savedPacks[0] ?? null)
      : selectedPackId === null
        ? null
        : (savedPacks.find((p) => p.id === selectedPackId) ??
          savedPacks[0] ??
          null);

  const copy = COPY[uiLang];

  const resolveErrorText = (
    payload: ApiErrorResponse | null,
    fallback: string
  ) => {
    if (payload?.code && copy.errors[payload.code]) {
      return copy.errors[payload.code];
    }
    return payload?.error || fallback;
  };

  const handleToggleLanguage = () => {
    saveUiLanguage(uiLang === "ar" ? "en" : "ar");
  };

  const handleSubmit = async (submission: GenerateSubmission) => {
    setErrorState(null);
    setLoadingSourceType(submission.sourceType);

    try {
      let preparedText = submission.text ?? "";
      let effectiveSourceType: SourceType = submission.sourceType;
      let sourceLabel = "Pasted Text";
      let titleHint: string | undefined = submission.title;

      if (submission.sourceType === "youtube") {
        if (preparedText.trim().length > 0) {
          sourceLabel = submission.youtubeUrl || "YouTube Video";
        } else {
          setLoadingStage("extracting");
          const extractRes = await fetch("/api/extract", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sourceType: "youtube",
              youtubeUrl: submission.youtubeUrl,
              outputLanguage: submission.outputLanguage,
            }),
          });

          const extractPayload = (await extractRes.json().catch(() => null)) as
            | (ExtractResponse & ApiErrorResponse)
            | null;

          if (!extractRes.ok || !extractPayload?.text) {
            const code = extractPayload?.code;
            if (code === "YOUTUBE_BLOCKED" || code === "NO_TRANSCRIPT") {
              setYoutubeFallback({
                videoUrl: submission.youtubeUrl || "",
                title: extractPayload?.title,
                authorName: extractPayload?.authorName,
                thumbnailUrl: extractPayload?.thumbnailUrl,
                code,
              });
            }
            setErrorState({
              message: resolveErrorText(
                extractPayload,
                copy.errors.NO_TRANSCRIPT
              ),
              code,
            });
            return;
          }

          setYoutubeFallback(null);
          preparedText = extractPayload.text;
          sourceLabel = extractPayload.sourceLabel;
          titleHint = extractPayload.title;
        }
      } else if (submission.sourceType === "pdf" && submission.uploadedFile) {
        const file = submission.uploadedFile;
        const ext = getSupportedFileExtension(file.name);

        if (ext === "pdf") {
          setLoadingStage("extracting");
          const formData = new FormData();
          formData.append("file", file);

          const extractRes = await fetch("/api/extract", {
            method: "POST",
            body: formData,
          });

          const extractPayload = (await extractRes.json().catch(() => null)) as
            | (ExtractResponse & ApiErrorResponse)
            | null;

          if (!extractRes.ok || !extractPayload?.text) {
            setErrorState({
              message: resolveErrorText(
                extractPayload,
                copy.errors.EXTRACTION_FAILED || "Failed to read file."
              ),
              code: extractPayload?.code,
            });
            return;
          }

          preparedText = extractPayload.text;
          sourceLabel = extractPayload.sourceLabel;
          titleHint = extractPayload.title;
        } else if (ext) {
          setLoadingStage("extracting");
          const rawFileText = await file.text();
          const cleaned = extractTextFromDocumentContent(rawFileText, file.name);
          if (cleaned.replace(/\s+/g, "").length < 40) {
            setErrorState({
              message: copy.errors.EMPTY_FILE_TEXT,
              code: "EMPTY_FILE_TEXT",
            });
            return;
          }
          preparedText = cleaned;
          effectiveSourceType = "text";
          sourceLabel = file.name;
          titleHint =
            file.name.replace(/\.(srt|vtt|txt|md)$/i, "").trim() || file.name;
        }
      } else {
        sourceLabel =
          preparedText.trim().slice(0, 60).replace(/\s+/g, " ") +
          (preparedText.trim().length > 60 ? "..." : "");
      }

      setLoadingStage("generating");

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: preparedText,
          sourceType: effectiveSourceType,
          sourceLabel,
          title: titleHint,
          outputLanguage: submission.outputLanguage,
        }),
      });

      const genPayload = (await genRes.json().catch(() => null)) as
        | ({
            pack?: StudyPackContent;
            meta?: {
              sourceType: SourceType;
              sourceLabel: string;
              outputLanguage: "auto" | "ar" | "en";
              sourceWordCount: number;
              wasTruncated: boolean;
            };
          } & ApiErrorResponse)
        | null;

      if (!genRes.ok || !genPayload?.pack || !genPayload?.meta) {
        setErrorState({
          message: resolveErrorText(
            genPayload,
            uiLang === "ar"
              ? "تعذّر توليد حزمة المراجعة حالياً. يرجى المحاولة مجدداً."
              : "Failed to generate study pack. Please try again."
          ),
          code: genPayload?.code,
        });
        return;
      }

      if (submission.sourceType === "youtube") {
        setYoutubeFallback(null);
      }

      const newRecord: StudyPackRecord = {
        ...genPayload.pack,
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `pack-${Date.now()}`,
        createdAt: new Date().toISOString(),
        sourceType: genPayload.meta.sourceType,
        sourceLabel: genPayload.meta.sourceLabel,
        outputLanguage: genPayload.meta.outputLanguage,
        sourceWordCount: genPayload.meta.sourceWordCount,
        wasTruncated: genPayload.meta.wasTruncated,
        masteredCardIds: [],
        reviewCardIds: [],
      };

      saveLocalPack(newRecord);
      setSelectedPackId(newRecord.id);

      void syncCloudStudyPack(newRecord);

      window.requestAnimationFrame(() => {
        document
          .getElementById("mindsnap-viewer")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch {
      setErrorState({
        message:
          uiLang === "ar"
            ? "تعذّر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مرة أخرى."
            : "Network error while contacting server. Please check your connection and try again.",
      });
    } finally {
      setLoadingStage("idle");
    }
  };

  const handleUpdateCardProgress = (
    masteredCardIds: string[],
    reviewCardIds: string[]
  ) => {
    if (!activePack) return;
    const updated: StudyPackRecord = {
      ...activePack,
      masteredCardIds,
      reviewCardIds,
    };
    updateLocalPackProgress(activePack.id, {
      masteredCardIds,
      reviewCardIds,
    });
    void syncCloudStudyPack(updated);
  };

  const handleSaveQuizScore = (lastQuizScore: {
    correct: number;
    total: number;
  }) => {
    if (!activePack) return;
    const updated: StudyPackRecord = {
      ...activePack,
      lastQuizScore,
    };
    updateLocalPackProgress(activePack.id, { lastQuizScore });
    void syncCloudStudyPack(updated);
  };

  const handleDeletePack = (id: string) => {
    const nextList = deleteLocalPack(id);
    if (activePack?.id === id) {
      setSelectedPackId(nextList[0]?.id ?? null);
    }
    void deleteCloudStudyPack(id);
  };

  const handleClearAll = () => {
    clearLocalPacks();
    setSelectedPackId(null);
  };

  const scrollToInput = () => {
    document
      .getElementById("mindsnap-input")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-indigo-50/60 via-slate-50 to-emerald-50/30">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandLogo size={38} className="shrink-0 drop-shadow-xs" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-slate-900">
                  MindSnap
                </span>
                <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 sm:inline-block">
                  AI
                </span>
              </div>
              <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">
                {copy.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <PwaInstallButton copy={copy} />

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
            >
              <History className="h-4 w-4 text-indigo-600" />
              <span className="hidden sm:inline">{copy.savedPacksBtn}</span>
              {savedPacks.length > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[10px] font-bold text-white">
                  {savedPacks.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleToggleLanguage}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 sm:text-sm"
              aria-label="Switch Language"
            >
              <Languages className="h-4 w-4" />
              <span>{uiLang === "ar" ? "EN" : "AR"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Banner */}
        <section className="space-y-3 text-center sm:space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-white px-3.5 py-1 text-xs font-bold text-indigo-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
            <span>{copy.heroBadge}</span>
          </div>

          <h1 className="mx-auto max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {copy.heroTitle}
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {copy.heroSubtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {copy.audienceBadges.map((badge) => (
              <span
                key={badge}
                className="rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-slate-600"
              >
                {badge}
              </span>
            ))}
          </div>
        </section>

        {/* Input Panel */}
        <div id="mindsnap-input">
          <InputWorkspace
            uiLang={uiLang}
            copy={copy}
            loadingStage={loadingStage}
            loadingSourceType={loadingSourceType}
            errorState={errorState}
            youtubeFallback={youtubeFallback}
            onClearError={() => setErrorState(null)}
            onClearYoutubeFallback={() => setYoutubeFallback(null)}
            onSubmit={handleSubmit}
          />
        </div>

        {/* Active Study Pack Viewer */}
        {activePack && (
          <StudyPackViewer
            pack={activePack}
            uiLang={uiLang}
            copy={copy}
            onUpdateCardProgress={handleUpdateCardProgress}
            onSaveQuizScore={handleSaveQuizScore}
            onCreateNew={scrollToInput}
          />
        )}
      </main>

      {/* Saved Packs Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        packs={savedPacks}
        activePackId={activePack?.id ?? null}
        uiLang={uiLang}
        copy={copy}
        onSelectPack={(pack) => {
          setSelectedPackId(pack.id);
          window.requestAnimationFrame(() => {
            document
              .getElementById("mindsnap-viewer")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
        }}
        onDeletePack={handleDeletePack}
        onClearAll={handleClearAll}
      />
    </div>
  );
}
