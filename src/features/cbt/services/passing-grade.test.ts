import { describe, expect, it } from "vitest";
import { DEFAULT_CASN_2026_PASSING_GRADE } from "@/lib/validations/question-content";
import { evaluatePassingGrade } from "./passing-grade";

describe("evaluatePassingGrade (KepmenPANRB No. 674/2026)", () => {
  it("marks passed when all three subtests and cumulative score meet general thresholds", () => {
    const res = evaluatePassingGrade(
      [
        { label: "TWK", total: 30, correct: 15, score: 75, maxScore: 150, accuracyPercent: 50 },
        { label: "TIU", total: 35, correct: 20, score: 100, maxScore: 175, accuracyPercent: 57.1 },
        { label: "TKP", total: 45, correct: 30, score: 180, maxScore: 225, accuracyPercent: 66.7 },
      ],
      355,
      DEFAULT_CASN_2026_PASSING_GRADE,
    );

    expect(res.passedAll).toBe(true);
    expect(res.subtests.every((s) => s.passed)).toBe(true);
  });

  it("marks failed when one subtest is below threshold even if cumulative >= 311", () => {
    const res = evaluatePassingGrade(
      [
        { label: "TWK", total: 30, correct: 12, score: 60, maxScore: 150, accuracyPercent: 40 },
        { label: "TIU", total: 35, correct: 25, score: 125, maxScore: 175, accuracyPercent: 71.4 },
        { label: "TKP", total: 45, correct: 35, score: 190, maxScore: 225, accuracyPercent: 77.8 },
      ],
      375,
      DEFAULT_CASN_2026_PASSING_GRADE,
    );

    expect(res.passedAll).toBe(false);
    expect(res.subtests.find((s) => s.subtest === "TWK")?.passed).toBe(false);
  });
});
