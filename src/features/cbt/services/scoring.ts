import { getSubtestRule, type ExamScoringConfig } from "@/config/scoring";
import type { CasnSubtest, QuestionDifficulty, QuestionType } from "@/constants/enums";

export interface ScorableQuestion {
  questionId: string;
  subtest: CasnSubtest;
  categoryName: string;
  difficulty: QuestionDifficulty;
  questionType: QuestionType;
  selectedOptionId: string | null;
  options: Array<{
    id: string;
    isCorrect: boolean;
    scoreWeight: number;
  }>;
  timeSpentSeconds: number;
}

export interface BreakdownEntry {
  label: string;
  total: number;
  correct: number;
  score: number;
  maxScore: number;
  accuracyPercent: number;
}

export interface ComputedExamScore {
  totalScore: number;
  maxPossibleScore: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number;
  totalDurationSeconds: number;
  categoryBreakdown: BreakdownEntry[];
  difficultyBreakdown: BreakdownEntry[];
  subtestBreakdown: BreakdownEntry[];
}

export function computeExamScore(
  items: ScorableQuestion[],
  config: ExamScoringConfig,
): ComputedExamScore {
  let totalScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let unansweredCount = 0;
  let totalDurationSeconds = 0;

  const catMap = new Map<string, BreakdownEntry>();
  const diffMap = new Map<string, BreakdownEntry>();
  const subMap = new Map<string, BreakdownEntry>();

  const updateMap = (
    map: Map<string, BreakdownEntry>,
    key: string,
    isCorrect: boolean,
    score: number,
    maxScore: number,
  ) => {
    const entry = map.get(key) ?? {
      label: key,
      total: 0,
      correct: 0,
      score: 0,
      maxScore: 0,
      accuracyPercent: 0,
    };
    entry.total += 1;
    if (isCorrect) entry.correct += 1;
    entry.score += score;
    entry.maxScore += maxScore;
    entry.accuracyPercent =
      entry.total > 0 ? Math.round((entry.correct / entry.total) * 1000) / 10 : 0;
    map.set(key, entry);
  };

  for (const item of items) {
    totalDurationSeconds += item.timeSpentSeconds;
    const rule = getSubtestRule(config, item.subtest);
    const questionMax =
      item.questionType === "weighted_choice" || rule.mode === "weighted"
        ? Math.max(...item.options.map((o) => o.scoreWeight), rule.maxOptionPoints)
        : rule.correctPoints;

    maxPossibleScore += questionMax;

    const selected = item.selectedOptionId
      ? item.options.find((o) => o.id === item.selectedOptionId)
      : undefined;

    let earned = 0;
    let isCorrect = false;

    if (!selected) {
      unansweredCount += 1;
      earned = rule.unansweredPoints;
    } else if (item.questionType === "weighted_choice" || rule.mode === "weighted") {
      earned = selected.scoreWeight;
      isCorrect = selected.scoreWeight === questionMax || selected.isCorrect;
      if (isCorrect) correctCount += 1;
      else wrongCount += 1;
    } else {
      isCorrect = selected.isCorrect;
      if (isCorrect) {
        correctCount += 1;
        earned = rule.correctPoints;
      } else {
        wrongCount += 1;
        earned = rule.wrongPoints;
      }
    }

    totalScore += earned;

    updateMap(catMap, item.categoryName, isCorrect, earned, questionMax);
    updateMap(diffMap, item.difficulty, isCorrect, earned, questionMax);
    updateMap(subMap, item.subtest, isCorrect, earned, questionMax);
  }

  const totalQuestions = items.length;
  const accuracyPercent =
    totalQuestions > 0
      ? Math.round((correctCount / totalQuestions) * 1000) / 10
      : 0;

  return {
    totalScore,
    maxPossibleScore,
    correctCount,
    wrongCount,
    unansweredCount,
    accuracyPercent,
    totalDurationSeconds,
    categoryBreakdown: Array.from(catMap.values()),
    difficultyBreakdown: Array.from(diffMap.values()),
    subtestBreakdown: Array.from(subMap.values()),
  };
}
