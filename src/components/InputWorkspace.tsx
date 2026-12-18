"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ArrowRightLeft,
  ClipboardPaste,
  FileText,
  FileUp,
  FolderOpen,
  Globe2,
  Info,
  Loader2,
  LogIn,
  Sparkles,
  Trash2,
  Type,
  User,
} from "lucide-react";
import { YouTubeIcon } from "@/components/BrandLogo";
import { getSupportedFileExtension } from "@/lib/extractors/subtitles";
import type { CopyBundle } from "@/lib/i18n";
import { SAMPLE_DEMO_TEXT } from "@/lib/i18n";
import { countWords } from "@/lib/text-utils";
import type { OutputLanguage, SourceType, UILanguage } from "@/types/mindsnap";

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export interface YouTubeFallbackInfo {
  videoUrl: string;
  title?: string;
  authorName?: string;
  thumbnailUrl?: string;
  code: string;
}

export interface GenerateSubmission {
  sourceType: SourceType;
  youtubeUrl?: string;
  title?: string;
  subject?: string;
  uploadedFile?: File;
  text?: string;
  outputLanguage: OutputLanguage;
}

interface InputWorkspaceProps {
  uiLang: UILanguage;
  copy: CopyBundle;
  existingSubjects: string[];
  loadingStage: "idle" | "extracting" | "generating";
  loadingSourceType: SourceType;
  errorState: { message: string; code?: string } | null;
  youtubeFallback: YouTubeFallbackInfo | null;
  isSignedIn: boolean;
  onOpenAuth: () => void;
  onClearError: () => void;
  onClearYoutubeFallback: () => void;
  onSubmit: (submission: GenerateSubmission) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function InputWorkspace({
  uiLang,
  copy,
  existingSubjects,
  loadingStage,
  loadingSourceType,
  errorState,
  youtubeFallback,
  isSignedIn,
  onOpenAuth,
  onClearError,
  onClearYoutubeFallback,
  onSubmit,
}: InputWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<SourceType>("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [youtubeTranscript, setYoutubeTranscript] = useState("");
  const [clipboardFeedback, setClipboardFeedback] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [localFileError, setLocalFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [subjectInput, setSubjectInput] = useState("");
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>("auto");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isBusy = loadingStage !== "idle";

  const handleSelectFile = (file: File | null | undefined) => {
    setLocalFileError(null);
    onClearError();
    if (!file) return;

    const ext = getSupportedFileExtension(file.name);
    if (!ext) {
      setLocalFileError(copy.errors.INVALID_FILE);
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setLocalFileError(copy.errors.FILE_TOO_LARGE);
      return;
    }

    setUploadedFile(file);
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    handleSelectFile(file);
  };

  const handleTabSwitch = (nextTab: SourceType) => {
    setActiveTab(nextTab);
    setLocalFileError(null);
    setClipboardFeedback(null);
    onClearError();
  };

  const handlePasteFromClipboard = async () => {
    setClipboardFeedback(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        setClipboardFeedback(copy.clipboardEmptyOrBlocked);
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (!clipText || !clipText.trim()) {
        setClipboardFeedback(copy.clipboardEmptyOrBlocked);
        return;
      }
      setYoutubeTranscript(clipText);
      onClearError();
    } catch {
      setClipboardFeedback(copy.clipboardEmptyOrBlocked);
    }
  };

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLocalFileError(null);
    setClipboardFeedback(null);

    const trimmedSubject = subjectInput.trim();

    if (activeTab === "youtube") {
      await onSubmit({
        sourceType: "youtube",
        youtubeUrl: youtubeUrl.trim(),
        ...(trimmedSubject ? { subject: trimmedSubject } : {}),
        ...(youtubeFallback && youtubeTranscript.trim()
          ? {
              text: youtubeTranscript,
              title: youtubeFallback.title,
            }
          : {}),
        outputLanguage,
      });
      return;
    }

    if (activeTab === "pdf") {
      if (!uploadedFile) {
        setLocalFileError(copy.errors.INVALID_FILE);
        return;
      }
      await onSubmit({
        sourceType: "pdf",
        uploadedFile,
        ...(trimmedSubject ? { subject: trimmedSubject } : {}),
        outputLanguage,
      });
      return;
    }

    await onSubmit({
      sourceType: "text",
      text: textInput,
      ...(trimmedSubject ? { subject: trimmedSubject } : {}),
      outputLanguage,
    });
  };

  const isInlineYoutubeReady = Boolean(
    youtubeFallback && youtubeTranscript.trim().length >= 40
  );

  const canSubmit =
    !isBusy &&
    ((activeTab === "youtube" &&
      (youtubeFallback
        ? isInlineYoutubeReady
        : youtubeUrl.trim().length > 0)) ||
      (activeTab === "pdf" && uploadedFile !== null) ||
      (activeTab === "text" && textInput.trim().length >= 40));

  const displayedError = localFileError || errorState?.message || null;
  const showSwitchToTextCta =
    errorState?.code === "SCANNED_PDF" ||
    errorState?.code === "PASSWORD_PROTECTED_PDF";
  const showSignInLimitCta =
    errorState?.code === "DAILY_LIMIT_REACHED" && !isSignedIn;

  const selectedFileExt = uploadedFile
    ? getSupportedFileExtension(uploadedFile.name)
    : null;

  const loadingText =
    loadingStage === "extracting"
      ? loadingSourceType === "youtube"
        ? copy.extractingYoutube
        : selectedFileExt === "pdf"
          ? copy.extractingPdf
          : copy.cleaningFile
      : copy.generatingAi;

  const wordCount = countWords(textInput);
  const ytWordCount = countWords(youtubeTranscript);

  return (
    <section className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-6">
      {/* 3 Source Input Tabs */}
      <div
        role="tablist"
        aria-label="Input Sources"
        className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
      >
        {(
          [
            { id: "youtube", label: copy.tabs.youtube, Icon: YouTubeIcon },
            { id: "pdf", label: copy.tabs.pdf, Icon: FileText },
            { id: "text", label: copy.tabs.text, Icon: Type },
          ] as const
        ).map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabSwitch(id)}
              disabled={isBusy}
              className={`flex items-center justify-center gap-2 rounded-xl px-2.5 py-2.5 text-xs font-bold transition sm:px-4 sm:text-sm ${
                isActive
                  ? "bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:bg-white/60 hover:text-slate-900"
              } disabled:opacity-60`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive
                    ? id === "youtube"
                      ? "text-rose-500"
                      : id === "pdf"
                        ? "text-indigo-600"
                        : "text-emerald-600"
                    : "text-slate-400"
                }`}
              />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleFormSubmit} className="mt-5 space-y-5">
        {/* Tab 1: YouTube URL (+ Inline Preview & Transcript Fallback) */}
        {activeTab === "youtube" && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <label
                htmlFor="youtube-url-input"
                className="block text-sm font-semibold text-slate-800"
              >
                {copy.youtubeLabel}
              </label>
              <div className="relative">
                <input
                  id="youtube-url-input"
                  type="url"
                  dir="ltr"
                  value={youtubeUrl}
                  onChange={(e) => {
                    setYoutubeUrl(e.target.value);
                    setYoutubeTranscript("");
                    setClipboardFeedback(null);
                    onClearYoutubeFallback();
                    if (errorState) onClearError();
                  }}
                  placeholder={copy.youtubePlaceholder}
                  disabled={isBusy}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                />
                {youtubeUrl && !isBusy && (
                  <button
                    type="button"
                    onClick={() => {
                      setYoutubeUrl("");
                      setYoutubeTranscript("");
                      setClipboardFeedback(null);
                      onClearYoutubeFallback();
                      onClearError();
                    }}
                    className="absolute inset-y-0 right-2.5 my-auto flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    aria-label="Clear URL"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              {!youtubeFallback && (
                <p className="text-xs leading-relaxed text-slate-500">
                  {copy.youtubeHint}
                </p>
              )}
            </div>

            {/* Inline YouTube Preview Card + Manual Transcript Box */}
            {youtubeFallback && (
              <div className="space-y-4 rounded-2xl border border-indigo-200/90 bg-linear-to-br from-indigo-50/50 via-white to-emerald-50/40 p-4">
                <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
                  {youtubeFallback.thumbnailUrl && (
                    <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:w-44">
                      <Image
                        src={youtubeFallback.thumbnailUrl}
                        alt={youtubeFallback.title || "YouTube thumbnail"}
                        width={320}
                        height={180}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                      <YouTubeIcon className="h-3 w-3 text-rose-500" />
                      <span>{copy.youtubeTranscriptBadge}</span>
                    </span>
                    <h3
                      dir="auto"
                      className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 sm:text-base"
                    >
                      {youtubeFallback.title || youtubeFallback.videoUrl}
                    </h3>
                    {youtubeFallback.authorName && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {copy.youtubeChannelPrefix}{" "}
                          {youtubeFallback.authorName}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/80 px-3 py-2.5 text-xs leading-relaxed text-amber-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>{copy.youtubeShowTranscriptTip}</span>
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="youtube-inline-transcript"
                      className="text-xs font-bold text-slate-800 sm:text-sm"
                    >
                      {copy.youtubeTranscriptLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handlePasteFromClipboard}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700 active:scale-[0.98]"
                      >
                        <ClipboardPaste className="h-3.5 w-3.5" />
                        <span>{copy.pasteFromClipboard}</span>
                      </button>
                      {youtubeTranscript && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setYoutubeTranscript("")}
                          className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          {copy.clearText}
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    id="youtube-inline-transcript"
                    dir="auto"
                    rows={6}
                    value={youtubeTranscript}
                    onChange={(e) => {
                      setYoutubeTranscript(e.target.value);
                      setClipboardFeedback(null);
                      if (errorState) onClearError();
                    }}
                    placeholder={copy.youtubeTranscriptPlaceholder}
                    disabled={isBusy}
                    className="w-full resize-y rounded-2xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {ytWordCount.toLocaleString()} {copy.wordsLabel} •{" "}
                      {youtubeTranscript.length.toLocaleString()}{" "}
                      {copy.charsLabel}
                    </span>
                    {clipboardFeedback && (
                      <span className="font-medium text-amber-700">
                        {clipboardFeedback}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Document & Subtitle Upload (PDF, SRT, VTT, TXT, MD up to 10MB) */}
        {activeTab === "pdf" && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-slate-800">
                {copy.pdfLabel}
              </span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                {copy.pdfMaxNote}
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.srt,.vtt,.txt,.md,application/pdf,text/plain,text/markdown,text/vtt,application/x-subrip"
              className="hidden"
              onChange={(e) => handleSelectFile(e.target.files?.[0])}
              disabled={isBusy}
            />

            {!uploadedFile ? (
              <div
                onClick={() => !isBusy && fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${
                  isDragging
                    ? "border-indigo-500 bg-indigo-50/70"
                    : "border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30"
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100/80 text-indigo-600">
                  <FileUp className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  {copy.pdfDropTitle}
                </p>
                <p className="mt-1 max-w-md text-xs text-slate-500">
                  {copy.pdfDropSub}
                </p>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-extrabold uppercase text-white">
                    {selectedFileExt || "FILE"}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-semibold text-slate-900"
                      dir="auto"
                    >
                      {uploadedFile.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-indigo-700">
                        {formatBytes(uploadedFile.size)}
                      </span>
                      {(selectedFileExt === "srt" ||
                        selectedFileExt === "vtt") && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          {copy.subtitleCleanedBadge}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setUploadedFile(null);
                    setLocalFileError(null);
                    onClearError();
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{copy.pdfRemove}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Paste Text / Notes */}
        {activeTab === "text" && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="direct-text-input"
                className="text-sm font-semibold text-slate-800"
              >
                {copy.textLabel}
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setTextInput(SAMPLE_DEMO_TEXT[uiLang]);
                    onClearError();
                  }}
                  className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  {copy.loadSample}
                </button>
                {textInput && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setTextInput("");
                      onClearError();
                    }}
                    className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-200"
                  >
                    {copy.clearText}
                  </button>
                )}
              </div>
            </div>

            <textarea
              id="direct-text-input"
              dir="auto"
              rows={7}
              value={textInput}
              onChange={(e) => {
                setTextInput(e.target.value);
                if (errorState) onClearError();
              }}
              placeholder={copy.textPlaceholder}
              disabled={isBusy}
              className="w-full resize-y rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10"
            />

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>
                {wordCount.toLocaleString()} {copy.wordsLabel} •{" "}
                {textInput.length.toLocaleString()} {copy.charsLabel}
              </span>
            </div>
          </div>
        )}

        {/* Error Alert Banner */}
        {displayedError && (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50/90 p-3.5 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div className="flex-1 space-y-2.5">
                <p className="leading-relaxed font-medium">{displayedError}</p>
                {showSwitchToTextCta && activeTab !== "text" && (
                  <button
                    type="button"
                    onClick={() => handleTabSwitch("text")}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" />
                    <span>{copy.switchToTextTab}</span>
                  </button>
                )}
                {showSignInLimitCta && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>{copy.signInToUnlockLimit}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Subject / Folder Selector */}
        <div className="space-y-2 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="pack-subject-input"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <FolderOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>{copy.subjectFieldLabel}</span>
            </label>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
              {copy.subjectOptionalBadge}
            </span>
          </div>

          <input
            id="pack-subject-input"
            type="text"
            dir="auto"
            maxLength={60}
            value={subjectInput}
            onChange={(e) => setSubjectInput(e.target.value)}
            placeholder={copy.subjectFieldPlaceholder}
            disabled={isBusy}
            list="mindsnap-subject-suggestions"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 sm:text-sm"
          />

          {existingSubjects.length > 0 && (
            <>
              <datalist id="mindsnap-subject-suggestions">
                {existingSubjects.map((subj) => (
                  <option key={subj} value={subj} />
                ))}
              </datalist>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pt-0.5">
                {existingSubjects.slice(0, 8).map((subj) => {
                  const isPicked =
                    subjectInput.trim().toLowerCase() === subj.toLowerCase();
                  return (
                    <button
                      key={subj}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setSubjectInput(isPicked ? "" : subj)}
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                        isPicked
                          ? "border-indigo-300 bg-indigo-100 text-indigo-800"
                          : "border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50/50"
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Output Language Selector + Generate Button */}
        <div className="flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <Globe2 className="h-3.5 w-3.5 text-indigo-600" />
              <span>{copy.outputLangLabel}</span>
            </div>
            <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1">
              {(["auto", "ar", "en"] as const).map((langOpt) => {
                const selected = outputLanguage === langOpt;
                return (
                  <button
                    key={langOpt}
                    type="button"
                    disabled={isBusy}
                    onClick={() => setOutputLanguage(langOpt)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? "bg-white text-indigo-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {copy.outputLangs[langOpt]}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-indigo-600 to-emerald-500 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[230px]"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{loadingText}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>{copy.generateBtn}</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
