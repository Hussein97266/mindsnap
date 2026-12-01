"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  Sparkles,
} from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";
import type { FlashcardItem, StudyPackRecord, UILanguage } from "@/types/mindsnap";

interface FlashcardsTabProps {
  pack: StudyPackRecord;
  copy: CopyBundle;
  uiLang: UILanguage;
  onUpdateProgress: (masteredIds: string[], reviewIds: string[]) => void;
}

export function FlashcardsTab({
  pack,
  copy,
  uiLang,
  onUpdateProgress,
}: FlashcardsTabProps) {
  const [cardsOrder, setCardsOrder] = useState<FlashcardItem[]>(pack.flashcards);
  const [filterMode, setFilterMode] = useState<"all" | "review">("all");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const masteredSet = useMemo(
    () => new Set(pack.masteredCardIds),
    [pack.masteredCardIds]
  );
  const reviewSet = useMemo(
    () => new Set(pack.reviewCardIds),
    [pack.reviewCardIds]
  );

  const visibleCards = useMemo(() => {
    if (filterMode === "review") {
      return cardsOrder.filter((card) => reviewSet.has(card.id));
    }
    return cardsOrder;
  }, [cardsOrder, filterMode, reviewSet]);

  const safeIndex =
    visibleCards.length > 0
      ? Math.min(currentIndex, visibleCards.length - 1)
      : 0;
  const activeCard = visibleCards[safeIndex] ?? null;

  const totalCount = pack.flashcards.length;
  const masteredCount = pack.masteredCardIds.length;
  const reviewCount = pack.reviewCardIds.length;
  const masteredPct = totalCount > 0 ? (masteredCount / totalCount) * 100 : 0;
  const reviewPct = totalCount > 0 ? (reviewCount / totalCount) * 100 : 0;

  const cardDir = pack.detectedLanguage === "ar" ? "rtl" : "ltr";

  const goNext = () => {
    if (visibleCards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % visibleCards.length);
  };

  const goPrev = () => {
    if (visibleCards.length <= 1) return;
    setIsFlipped(false);
    setCurrentIndex(
      (prev) => (prev - 1 + visibleCards.length) % visibleCards.length
    );
  };

  const markCard = (status: "mastered" | "review") => {
    if (!activeCard) return;
    const nextMastered = pack.masteredCardIds.filter(
      (id) => id !== activeCard.id
    );
    const nextReview = pack.reviewCardIds.filter((id) => id !== activeCard.id);

    if (status === "mastered") {
      nextMastered.push(activeCard.id);
    } else {
      nextReview.push(activeCard.id);
    }

    onUpdateProgress(nextMastered, nextReview);

    if (visibleCards.length > 1) {
      setIsFlipped(false);
      setCurrentIndex((prev) =>
        filterMode === "review" && status === "mastered"
          ? Math.min(prev, Math.max(0, visibleCards.length - 2))
          : (prev + 1) % visibleCards.length
      );
    } else {
      setIsFlipped(false);
    }
  };

  const handleShuffle = () => {
    const copyList = [...cardsOrder];
    for (let i = copyList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copyList[i], copyList[j]] = [copyList[j], copyList[i]];
    }
    setCardsOrder(copyList);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleReset = () => {
    onUpdateProgress([], []);
    setFilterMode("all");
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const PrevIcon = uiLang === "ar" ? ChevronRight : ChevronLeft;
  const NextIcon = uiLang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <div className="space-y-5">
      {/* Header + Progress Bar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              {copy.flashcardsTitle}
            </h3>
            <p className="text-xs text-slate-500">{copy.tapToFlip}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200/80">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {copy.masteredCountLabel}: {masteredCount}/{totalCount}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-amber-700 ring-1 ring-amber-200/80">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              {copy.reviewCountLabel}: {reviewCount}
            </span>
          </div>
        </div>

        {/* Segmented Progress Track */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="flex h-full w-full">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${masteredPct}%` }}
            />
            <div
              className="h-full bg-amber-400 transition-all duration-300"
              style={{ width: `${reviewPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Filter & Shuffle Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setFilterMode("all");
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === "all"
                ? "bg-white text-indigo-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {copy.filterAll} ({cardsOrder.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterMode("review");
              setCurrentIndex(0);
              setIsFlipped(false);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              filterMode === "review"
                ? "bg-white text-amber-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {copy.filterReview} ({reviewCount})
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Shuffle className="h-3.5 w-3.5 text-indigo-600" />
            <span>{copy.shuffleCards}</span>
          </button>

          {(masteredCount > 0 || reviewCount > 0) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{copy.resetCardProgress}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive 3D Card */}
      {!activeCard ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-emerald-200 bg-emerald-50/60 px-6 py-12 text-center">
          <Sparkles className="mb-3 h-8 w-8 text-emerald-600" />
          <p className="text-sm font-semibold text-emerald-900">
            {copy.noReviewCardsLeft}
          </p>
          <button
            type="button"
            onClick={() => setFilterMode("all")}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-700"
          >
            {copy.filterAll}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="perspective-1200">
            <div
              role="button"
              tabIndex={0}
              aria-pressed={isFlipped}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  setIsFlipped((prev) => !prev);
                }
              }}
              className={`transform-style-3d relative min-h-[260px] w-full cursor-pointer select-none transition-transform duration-500 sm:min-h-[290px] ${
                isFlipped ? "rotate-y-180" : ""
              }`}
            >
              {/* Front: Question */}
              <div
                dir={cardDir}
                className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-indigo-200/80 bg-linear-to-br from-white via-white to-indigo-50/60 p-5 shadow-sm sm:p-7"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100/80 px-3 py-1 text-[11px] font-bold text-indigo-700">
                    {activeCard.tag || copy.questionSide}
                  </span>
                  <div className="flex items-center gap-2">
                    {masteredSet.has(activeCard.id) && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        {copy.masteredBtn}
                      </span>
                    )}
                    {reviewSet.has(activeCard.id) && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                        {copy.reviewBtn}
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-400">
                      {safeIndex + 1} / {visibleCards.length}
                    </span>
                  </div>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
                    {activeCard.question}
                  </p>
                </div>

                <p className="text-center text-xs font-medium text-indigo-500">
                  {copy.tapToFlip}
                </p>
              </div>

              {/* Back: Answer */}
              <div
                dir={cardDir}
                className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-emerald-300/80 bg-linear-to-br from-emerald-50/90 via-white to-indigo-50/50 p-5 shadow-sm sm:p-7"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800">
                    {copy.answerSide}
                  </span>
                  <span className="text-xs font-bold text-slate-400">
                    {safeIndex + 1} / {visibleCards.length}
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-base font-semibold leading-relaxed text-slate-800 sm:text-lg">
                    {activeCard.answer}
                  </p>
                </div>

                <p className="text-center text-xs font-medium text-emerald-600">
                  {copy.tapToFlip}
                </p>
              </div>
            </div>
          </div>

          {/* Card Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-2.5 sm:flex">
              <button
                type="button"
                onClick={() => markCard("review")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 transition hover:bg-amber-100 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{copy.reviewBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => markCard("mastered")}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{copy.masteredBtn}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                onClick={goPrev}
                disabled={visibleCards.length <= 1}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 sm:flex-none"
              >
                <PrevIcon className="h-4 w-4" />
                <span>{copy.prevCard}</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={visibleCards.length <= 1}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 sm:flex-none"
              >
                <span>{copy.nextCard}</span>
                <NextIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
