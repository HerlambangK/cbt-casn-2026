import { z } from "zod";
import type { CasnSubtest } from "@/constants/enums";

export const subtestScoringRuleSchema = z.object({
  mode: z.enum(["binary", "weighted"]),
  correctPoints: z.number().int().min(0).default(5),
  wrongPoints: z.number().int().default(0),
  unansweredPoints: z.number().int().default(0),
  maxOptionPoints: z.number().int().min(1).default(5),
});

export const examScoringConfigSchema = z.object({
  TWK: subtestScoringRuleSchema,
  TIU: subtestScoringRuleSchema,
  TKP: subtestScoringRuleSchema,
});

export type SubtestScoringRule = z.infer<typeof subtestScoringRuleSchema>;
export type ExamScoringConfig = z.infer<typeof examScoringConfigSchema>;

export const DEFAULT_CASN_SCORING_CONFIG: ExamScoringConfig = {
  TWK: {
    mode: "binary",
    correctPoints: 5,
    wrongPoints: 0,
    unansweredPoints: 0,
    maxOptionPoints: 5,
  },
  TIU: {
    mode: "binary",
    correctPoints: 5,
    wrongPoints: 0,
    unansweredPoints: 0,
    maxOptionPoints: 5,
  },
  TKP: {
    mode: "weighted",
    correctPoints: 5,
    wrongPoints: 0,
    unansweredPoints: 0,
    maxOptionPoints: 5,
  },
};

export function parseScoringConfig(jsonString: string): ExamScoringConfig {
  try {
    const raw: unknown = JSON.parse(jsonString);
    const parsed = examScoringConfigSchema.safeParse(raw);
    if (parsed.success) return parsed.data;
  } catch {
    // Fall back to default config if stored config is malformed
  }
  return DEFAULT_CASN_SCORING_CONFIG;
}

export function getSubtestRule(
  config: ExamScoringConfig,
  subtest: CasnSubtest,
): SubtestScoringRule {
  return config[subtest];
}
