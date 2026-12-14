import { describe, expect, it } from "vitest";
import { DEFAULT_CASN_SCORING_CONFIG } from "@/config/scoring";
import { computeExamScore } from "./scoring";

describe("computeExamScore (Default CASN 2026 Scoring)", () => {
  it("scores TWK/TIU binary (+5/0) and TKP weighted (1..5) accurately", () => {
    const result = computeExamScore(
      [
        {
          questionId: "q-twk",
          subtest: "TWK",
          categoryName: "TWK",
          difficulty: "easy",
          questionType: "single_choice",
          selectedOptionId: "opt-1",
          options: [
            { id: "opt-1", isCorrect: true, scoreWeight: 5 },
            { id: "opt-2", isCorrect: false, scoreWeight: 0 },
          ],
          timeSpentSeconds: 30,
        },
        {
          questionId: "q-tiu",
          subtest: "TIU",
          categoryName: "TIU",
          difficulty: "medium",
          questionType: "single_choice",
          selectedOptionId: "opt-wrong",
          options: [
            { id: "opt-right", isCorrect: true, scoreWeight: 5 },
            { id: "opt-wrong", isCorrect: false, scoreWeight: 0 },
          ],
          timeSpentSeconds: 45,
        },
        {
          questionId: "q-tkp",
          subtest: "TKP",
          categoryName: "TKP",
          difficulty: "medium",
          questionType: "weighted_choice",
          selectedOptionId: "opt-4",
          options: [
            { id: "opt-5", isCorrect: true, scoreWeight: 5 },
            { id: "opt-4", isCorrect: false, scoreWeight: 4 },
            { id: "opt-1", isCorrect: false, scoreWeight: 1 },
          ],
          timeSpentSeconds: 50,
        },
        {
          questionId: "q-unanswered",
          subtest: "TWK",
          categoryName: "TWK",
          difficulty: "hard",
          questionType: "single_choice",
          selectedOptionId: null,
          options: [{ id: "opt-a", isCorrect: true, scoreWeight: 5 }],
          timeSpentSeconds: 10,
        },
      ],
      DEFAULT_CASN_SCORING_CONFIG,
    );

    expect(result.totalScore).toBe(9); // 5 (TWK) + 0 (TIU) + 4 (TKP) + 0 (unanswered)
    expect(result.maxPossibleScore).toBe(20);
    expect(result.correctCount).toBe(1);
    expect(result.wrongCount).toBe(2);
    expect(result.unansweredCount).toBe(1);
    expect(result.accuracyPercent).toBe(25);
    expect(result.totalDurationSeconds).toBe(135);
    expect(result.subtestBreakdown).toHaveLength(3);
  });
});
