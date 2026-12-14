import type { PassingGradeConfig } from "@/lib/validations/question-content";
import type { BreakdownEntry } from "./scoring";

export interface PassingGradeEvaluation {
  passedAll: boolean;
  trackLabel: string;
  regulationReference: string;
  totalScore: number;
  cumulativeMin: number;
  subtests: Array<{
    subtest: "TWK" | "TIU" | "TKP";
    score: number;
    minRequired: number;
    passed: boolean;
    presentInExam: boolean;
  }>;
}

export function evaluatePassingGrade(
  subtestBreakdown: BreakdownEntry[],
  totalScore: number,
  config: PassingGradeConfig,
): PassingGradeEvaluation {
  const scoreMap = new Map(subtestBreakdown.map((s) => [s.label, s]));

  const twk = scoreMap.get("TWK");
  const tiu = scoreMap.get("TIU");
  const tkp = scoreMap.get("TKP");

  const subtests = [
    {
      subtest: "TWK" as const,
      score: twk?.score ?? 0,
      minRequired: config.twkMin,
      presentInExam: Boolean(twk),
      passed: !twk || twk.score >= config.twkMin,
    },
    {
      subtest: "TIU" as const,
      score: tiu?.score ?? 0,
      minRequired: config.tiuMin,
      presentInExam: Boolean(tiu),
      passed: !tiu || tiu.score >= config.tiuMin,
    },
    {
      subtest: "TKP" as const,
      score: tkp?.score ?? 0,
      minRequired: config.tkpMin,
      presentInExam: Boolean(tkp),
      passed: !tkp || tkp.score >= config.tkpMin,
    },
  ];

  const allPresentSubtests = subtests.filter((s) => s.presentInExam);
  const passedAll =
    allPresentSubtests.length === 3
      ? subtests.every((s) => s.passed) && totalScore >= config.cumulativeMin
      : allPresentSubtests.every((s) => s.passed);

  return {
    passedAll,
    trackLabel: config.trackLabel,
    regulationReference: config.regulationReference,
    totalScore,
    cumulativeMin: config.cumulativeMin,
    subtests,
  };
}
