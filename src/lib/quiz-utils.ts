import type {
  FlashcardItem,
  QuizQuestion,
  StudyPackRecord,
} from "@/types/mindsnap";

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateQuizFromFlashcards(
  flashcards: FlashcardItem[],
  language: "ar" | "en"
): QuizQuestion[] {
  if (!Array.isArray(flashcards) || flashcards.length < 2) {
    return [];
  }

  const validCards = flashcards.filter(
    (card) => card.question?.trim() && card.answer?.trim()
  );
  if (validCards.length < 2) return [];

  const uniqueAnswers = Array.from(
    new Set(validCards.map((c) => c.answer.trim()))
  );
  if (uniqueAnswers.length < 2) return [];

  return validCards.map((card, index) => {
    const correctAnswer = card.answer.trim();
    const distractorPool = shuffleArray(
      uniqueAnswers.filter((ans) => ans !== correctAnswer)
    );
    const distractors = distractorPool.slice(0, 3);
    const options = shuffleArray([correctAnswer, ...distractors]);
    const correctIndex = options.indexOf(correctAnswer);

    return {
      id: `fc-quiz-${card.id || index + 1}`,
      question: card.question.trim(),
      options,
      correctIndex: correctIndex >= 0 ? correctIndex : 0,
      explanation:
        language === "ar"
          ? `الإجابة الصحيحة من البطاقة: ${correctAnswer}`
          : `Correct answer from flashcard: ${correctAnswer}`,
    };
  });
}

export function shuffleQuestionOptions(
  questions: QuizQuestion[]
): QuizQuestion[] {
  return questions.map((q) => {
    const correctOption = q.options[q.correctIndex];
    const shuffled = shuffleArray(q.options);
    const nextCorrectIndex = shuffled.indexOf(correctOption);
    return {
      ...q,
      options: shuffled,
      correctIndex: nextCorrectIndex >= 0 ? nextCorrectIndex : 0,
    };
  });
}

export function buildInteractiveQuiz(pack: StudyPackRecord): {
  questions: QuizQuestion[];
  source: "pack" | "flashcards" | "none";
} {
  const readyQuiz = Array.isArray(pack.quiz)
    ? pack.quiz.filter(
        (q) =>
          Boolean(q?.question?.trim()) &&
          Array.isArray(q.options) &&
          q.options.length >= 2
      )
    : [];

  if (readyQuiz.length > 0) {
    return { questions: readyQuiz, source: "pack" };
  }

  const fromCards = generateQuizFromFlashcards(
    pack.flashcards,
    pack.detectedLanguage
  );
  if (fromCards.length > 0) {
    return { questions: fromCards, source: "flashcards" };
  }

  return { questions: [], source: "none" };
}
