"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  History,
  Languages,
  LogIn,
  LogOut,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { AuthModal } from "@/components/AuthModal";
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
  getServerAutoSyncSnapshot,
  getServerPacksSnapshot,
  getServerUiLangSnapshot,
  loadAutoSyncPreference,
  loadLocalPacks,
  loadUiLanguage,
  saveAllLocalPacks,
  saveAutoSyncPreference,
  saveLocalPack,
  saveUiLanguage,
  subscribeLocalStore,
  updateLocalPackProgress,
} from "@/lib/storage/local-packs";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  clearCloudStudyPacks,
  deleteCloudStudyPack,
  fetchCloudStudyPacks,
  generatePackUuid,
  mergeCloudAndLocalPacks,
  syncCloudStudyPack,
  syncMultipleCloudPacks,
} from "@/lib/supabase/packs";
import type {
  ApiErrorResponse,
  DailyUsageStatus,
  ExtractResponse,
  SourceType,
  StudyPackContent,
  StudyPackRecord,
} from "@/types/mindsnap";

interface AuthUserState {
  id: string;
  email?: string;
  accessToken: string;
}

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
  const autoSyncEnabled = useSyncExternalStore(
    subscribeLocalStore,
    loadAutoSyncPreference,
    getServerAutoSyncSnapshot
  );

  const [selectedPackId, setSelectedPackId] = useState<string | null | undefined>(
    undefined
  );
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserState | null>(null);
  const [dailyUsage, setDailyUsage] = useState<DailyUsageStatus | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);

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

  const refreshUsageQuota = useCallback(async (accessToken?: string) => {
    try {
      const res = await fetch("/api/usage", {
        headers: accessToken
          ? { Authorization: `Bearer ${accessToken}` }
          : undefined,
      });
      if (!res.ok) return;
      const data = (await res.json()) as DailyUsageStatus;
      setDailyUsage(data);
    } catch {
      // Ignore usage fetch failures
    }
  }, []);

  const syncAccountLibrary = useCallback(
    async (shouldAutoUploadLocal: boolean) => {
      setIsSyncingCloud(true);
      try {
        const cloudPacks = await fetchCloudStudyPacks();
        const localPacks = loadLocalPacks();
        let merged = mergeCloudAndLocalPacks(cloudPacks, localPacks);
        saveAllLocalPacks(merged);

        if (shouldAutoUploadLocal) {
          const unsynced = merged.filter((p) => !p.syncedToCloud);
          if (unsynced.length > 0) {
            const uploaded = await syncMultipleCloudPacks(unsynced);
            if (uploaded.length > 0) {
              const cloudAfter = await fetchCloudStudyPacks();
              merged = mergeCloudAndLocalPacks(cloudAfter, loadLocalPacks());
              saveAllLocalPacks(merged);
            }
          }
        }
      } finally {
        setIsSyncingCloud(false);
      }
    },
    []
  );

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;

    async function initAuthAndUsage() {
      if (!supabase) {
        await refreshUsageQuota();
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!active) return;

      const session = data.session;
      if (session?.user && session.access_token) {
        setAuthUser({
          id: session.user.id,
          email: session.user.email ?? undefined,
          accessToken: session.access_token,
        });
        await Promise.all([
          refreshUsageQuota(session.access_token),
          syncAccountLibrary(loadAutoSyncPreference()),
        ]);
      } else {
        setAuthUser(null);
        await refreshUsageQuota();
      }
    }

    void initAuthAndUsage();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        if (session?.user && session.access_token) {
          setAuthUser({
            id: session.user.id,
            email: session.user.email ?? undefined,
            accessToken: session.access_token,
          });
          void refreshUsageQuota(session.access_token);
          void syncAccountLibrary(loadAutoSyncPreference());
        } else {
          setAuthUser(null);
          void refreshUsageQuota();
        }
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [refreshUsageQuota, syncAccountLibrary]);

  const existingSubjects = useMemo(() => {
    const counts = new Map<string, number>();
    for (const pack of savedPacks) {
      const clean = (pack.subject ?? "").trim();
      if (clean) {
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => (b[1] !== a[1] ? b[1] - a[1] : a[0].localeCompare(b[0])))
      .map(([name]) => name);
  }, [savedPacks]);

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
    if (payload?.code === "DAILY_LIMIT_REACHED") {
      return authUser ? copy.dailyLimitUserError : copy.dailyLimitGuestError;
    }
    if (payload?.code && copy.errors[payload.code]) {
      return copy.errors[payload.code];
    }
    return payload?.error || fallback;
  };

  const handleToggleLanguage = () => {
    saveUiLanguage(uiLang === "ar" ? "en" : "ar");
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAuthUser(null);
    await refreshUsageQuota();
  };

  const handleManualSyncLocalPacks = async () => {
    if (!authUser) return;
    await syncAccountLibrary(true);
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

      // Obtain fresh session token if signed in
      let activeAccessToken = authUser?.accessToken;
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData.session?.access_token) {
          activeAccessToken = sessionData.session.access_token;
        }
      }

      const genRes = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(activeAccessToken
            ? { Authorization: `Bearer ${activeAccessToken}` }
            : {}),
        },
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
              usage?: DailyUsageStatus;
            };
          } & ApiErrorResponse)
        | null;

      if (!genRes.ok || !genPayload?.pack || !genPayload?.meta) {
        if (genPayload?.usage) {
          setDailyUsage(genPayload.usage);
        }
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

      if (genPayload.meta.usage) {
        setDailyUsage(genPayload.meta.usage);
      }

      if (submission.sourceType === "youtube") {
        setYoutubeFallback(null);
      }

      const newRecord: StudyPackRecord = {
        ...genPayload.pack,
        id: generatePackUuid(),
        createdAt: new Date().toISOString(),
        subject: (submission.subject ?? "").trim(),
        sourceType: genPayload.meta.sourceType,
        sourceLabel: genPayload.meta.sourceLabel,
        outputLanguage: genPayload.meta.outputLanguage,
        sourceWordCount: genPayload.meta.sourceWordCount,
        wasTruncated: genPayload.meta.wasTruncated,
        masteredCardIds: [],
        reviewCardIds: [],
        syncedToCloud: false,
      };

      saveLocalPack(newRecord);
      setSelectedPackId(newRecord.id);

      if (authUser) {
        void syncCloudStudyPack(newRecord).then((ok) => {
          if (ok) {
            updateLocalPackProgress(newRecord.id, { syncedToCloud: true });
          }
        });
      }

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
    if (authUser) {
      void syncCloudStudyPack(updated);
    }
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
    if (authUser) {
      void syncCloudStudyPack(updated);
    }
  };

  const handleUpdatePackSubject = (id: string, subject: string) => {
    const cleanSubject = subject.trim();
    const target = savedPacks.find((p) => p.id === id);
    updateLocalPackProgress(id, { subject: cleanSubject });
    if (authUser && target) {
      void syncCloudStudyPack({ ...target, subject: cleanSubject }).then(
        (ok) => {
          if (ok) {
            updateLocalPackProgress(id, { syncedToCloud: true });
          }
        }
      );
    }
  };

  const handleDeletePack = (id: string) => {
    const nextList = deleteLocalPack(id);
    if (activePack?.id === id) {
      setSelectedPackId(nextList[0]?.id ?? null);
    }
    if (authUser) {
      void deleteCloudStudyPack(id);
    }
  };

  const handleClearAll = () => {
    clearLocalPacks();
    setSelectedPackId(null);
    if (authUser) {
      void clearCloudStudyPacks();
    }
  };

  const scrollToInput = () => {
    document
      .getElementById("mindsnap-input")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-indigo-50/60 via-slate-50 to-emerald-50/30 print:min-h-0 print:bg-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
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

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <PwaInstallButton copy={copy} />

            {/* User Account / Quota / Sign In */}
            {authUser ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-indigo-200/80 bg-indigo-50/60 px-2.5 py-1.5 text-xs">
                <UserCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span
                  className="hidden max-w-[140px] truncate font-semibold text-slate-800 md:inline"
                  dir="ltr"
                  title={authUser.email}
                >
                  {authUser.email}
                </span>
                {dailyUsage && (
                  <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-bold text-indigo-700 shadow-2xs">
                    {dailyUsage.remaining}/{dailyUsage.limit}{" "}
                    <span className="hidden sm:inline">
                      {copy.remainingTodayLabel}
                    </span>
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-white hover:text-rose-600"
                  title={copy.signOutBtn}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy.signOutBtn}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5">
                {dailyUsage && (
                  <span className="hidden rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-bold text-slate-600 sm:inline-flex">
                    {dailyUsage.remaining}/{dailyUsage.limit}{" "}
                    {copy.remainingTodayLabel}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setIsAuthOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50 sm:text-sm"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{copy.signInBtn}</span>
                </button>
              </div>
            )}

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
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 print:max-w-none print:gap-0 print:p-0">
        {/* Hero Banner */}
        <section className="space-y-3 text-center sm:space-y-4 print:hidden">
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
        <div id="mindsnap-input" className="print:hidden">
          <InputWorkspace
            uiLang={uiLang}
            copy={copy}
            existingSubjects={existingSubjects}
            loadingStage={loadingStage}
            loadingSourceType={loadingSourceType}
            errorState={errorState}
            youtubeFallback={youtubeFallback}
            isSignedIn={Boolean(authUser)}
            onOpenAuth={() => setIsAuthOpen(true)}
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
            existingSubjects={existingSubjects}
            onUpdateCardProgress={handleUpdateCardProgress}
            onSaveQuizScore={handleSaveQuizScore}
            onUpdateSubject={(subject) =>
              handleUpdatePackSubject(activePack.id, subject)
            }
            onCreateNew={scrollToInput}
          />
        )}
      </main>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        copy={copy}
        onAuthSuccess={() => {
          setErrorState(null);
        }}
      />

      {/* Saved Packs Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        packs={savedPacks}
        activePackId={activePack?.id ?? null}
        uiLang={uiLang}
        copy={copy}
        isSignedIn={Boolean(authUser)}
        userEmail={authUser?.email}
        autoSyncEnabled={autoSyncEnabled}
        isSyncing={isSyncingCloud}
        onToggleAutoSync={(enabled) => {
          saveAutoSyncPreference(enabled);
        }}
        onSyncLocalPacks={handleManualSyncLocalPacks}
        onUpdatePackSubject={handleUpdatePackSubject}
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
