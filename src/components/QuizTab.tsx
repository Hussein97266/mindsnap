"use client";

import React, { useState } from "react";
import {
  Award,
  CheckCircle2,
  Info,
  RotateCcw,
  Sparkles,
  Target,
  XCircle,
} from "lucide-react";
import type { CopyBundle } from "@/lib/i18n";
import {
  buildInteractiveQuiz,
  shuffleQuestionOptions,
} from "@/lib/quiz-utils";
import type { QuizQuestion, StudyPackRecord } from "@/types/mindsnap";

interface QuizTabProps {
  pack: StudyPackRecord;
  copy: CopyBundle;
  onSaveScore: (score: { correct: number; total: number }) => void;
}

export function QuizTab({ pack, copy, onSaveScore }: QuizTabProps) {
  const [initialBundle] = useState(() => buildInteractiveQuiz(pack));
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>(
    () => initialBundle.questions
  );
  const [isMistakesRound, setIsMistakesRound] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, number>
  >({});

  const quizDir = pack.detectedLanguage === "ar" ? "rtl" : "ltr";
  const totalQuestions = activeQuestions.length;
  const answeredCount = Object.keys(selectedAnswers).length;

  const correctCount = activeQuestions.reduce(
    (acc, q) => (selectedAnswers[q.id] === q.correctIndex ? acc + 1 : acc),
    0
  );
  const wrongQuestions = activeQuestions.filter(
    (q) =>
      q.id in selectedAnswers && selectedAnswers[q.id] !== q.correctIndex
  );
  const wrongCount = wrongQuestions.length;

  const isCompleted = answeredCount === totalQuestions && totalQuestions > 0;
  const percentage =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const correctPct =
    totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;
  const wrongPct =
    totalQuestions > 0 ? (wrongCount / totalQuestions) * 100 : 0;

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (questionId in selectedAnswers) return;

    const next = { ...selectedAnswers, [questionId]: optionIdx };
    setSelectedAnswers(next);

    if (Object.keys(next).length === totalQuestions) {
      const finalCorrect = activeQuestions.reduce(
        (acc, q) => (next[q.id] === q.correctIndex ? acc + 1 : acc),
        0
      );
      if (!isMistakesRound) {
        onSaveScore({ correct: finalCorrect, total: totalQuestions });
      } else if (finalCorrect === totalQuestions) {
        onSaveScore({
          correct: initialBundle.questions.length,
          total: initialBundle.questions.length,
        });
      }
    }
  };

  const handleRetryMistakesOnly = () => {
    if (wrongQuestions.length === 0) return;
    setActiveQuestions(shuffleQuestionOptions(wrongQuestions));
    setSelectedAnswers({});
    setIsMistakesRound(true);
  };

  const handleRetakeFullQuiz = () => {
    const regenerated =
      initialBundle.source === "flashcards"
        ? buildInteractiveQuiz(pack).questions
        : shuffleQuestionOptions(initialBundle.questions);
    setActiveQuestions(regenerated);
    setSelectedAnswers({});
    setIsMistakesRound(false);
  };

  if (totalQuestions === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
        {copy.quizEmptyNotice}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header + Live Score Status */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                {copy.quizTitle}
              </h3>
              {isMistakesRound && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                  <Target className="h-3 w-3" />
                  <span>{copy.quizMistakesRoundBadge}</span>
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 sm:text-sm">
              {copy.quizSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
              {copy.quizAnsweredOf} {answeredCount} / {totalQuestions}
            </span>
            {(answeredCount > 0 || isMistakesRound) && (
              <button
                type="button"
                onClick={handleRetakeFullQuiz}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{copy.quizRetakeFull}</span>
              </button>
            )}
          </div>
        </div>

        {/* Segmented Progress Bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="flex h-full w-full">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${correctPct}%` }}
            />
            <div
              className="h-full bg-rose-400 transition-all duration-300"
              style={{ width: `${wrongPct}%` }}
            />
          </div>
        </div>

        {initialBundle.source === "flashcards" && (
          <div className="flex items-start gap-2 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span>{copy.quizAutoFromCardsNotice}</span>
          </div>
        )}
      </div>

      {/* Final Score Banner + Retry Mistakes / Retake Full */}
      {isCompleted && (
        <div className="space-y-4 rounded-3xl border border-emerald-200 bg-linear-to-r from-indigo-50 via-white to-emerald-50 p-5 shadow-xs">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 to-emerald-500 text-white shadow-sm">
                {wrongCount === 0 ? (
                  <Sparkles className="h-6 w-6" />
                ) : (
                  <Award className="h-6 w-6" />
                )}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-indigo-600">
                  {copy.quizScoreTitle}
                </p>
                <p className="text-2xl font-extrabold text-slate-900">
                  {correctCount} / {totalQuestions}{" "}
                  <span
                    className={`text-base font-bold ${
                      percentage >= 70 ? "text-emerald-600" : "text-amber-600"
                    }`}
                  >
                    ({percentage}%)
                  </span>
                </p>
                {wrongCount === 0 && (
                  <p className="mt-0.5 text-xs font-semibold text-emerald-700">
                    {copy.quizAllMasteredBanner}
                  </p>
                )}
              </div>
            </div>

            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              {wrongCount > 0 && (
                <button
                  type="button"
                  onClick={handleRetryMistakesOnly}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-amber-600 sm:text-sm"
                >
                  <Target className="h-4 w-4 shrink-0" />
                  <span>
                    {copy.quizRetryMistakesBtn} ({wrongCount})
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleRetakeFullQuiz}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4 shrink-0" />
                <span>{copy.quizRetakeFull}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div dir={quizDir} className="space-y-4">
        {activeQuestions.map((q, qIdx) => {
          const chosenIdx = selectedAnswers[q.id];
          const isAnswered = chosenIdx !== undefined;
          const isCorrect = chosenIdx === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5"
            >
              <div className="mb-3.5 flex items-start justify-between gap-3">
                <p className="text-sm font-bold leading-relaxed text-slate-900 sm:text-base">
                  <span className="me-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-100 text-xs font-extrabold text-indigo-700">
                    {qIdx + 1}
                  </span>
                  {q.question}
                </p>

                {isAnswered && (
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      isCorrect
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{copy.quizCorrectBadge}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-3.5 w-3.5" />
                        <span>{copy.quizIncorrectBadge}</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, optIdx) => {
                  const isThisCorrect = optIdx === q.correctIndex;
                  const isThisSelected = optIdx === chosenIdx;

                  let styleClass =
                    "border-slate-200 bg-white text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40";
                  if (isAnswered) {
                    if (isThisCorrect) {
                      styleClass =
                        "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold";
                    } else if (isThisSelected) {
                      styleClass =
                        "border-rose-300 bg-rose-50 text-rose-900";
                    } else {
                      styleClass =
                        "border-slate-200/70 bg-white/60 text-slate-400";
                    }
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelectOption(q.id, optIdx)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-start text-xs leading-relaxed transition sm:text-sm ${styleClass} disabled:cursor-default`}
                    >
                      <span>{opt}</span>
                      {isAnswered && isThisCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      {isAnswered && isThisSelected && !isThisCorrect && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="mt-3 rounded-xl border border-indigo-100 bg-white p-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
                  <span className="font-bold text-indigo-700">
                    {copy.quizExplanation}{" "}
                  </span>
                  <span>{q.explanation}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
