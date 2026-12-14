import { z } from "zod";

export const chartVisualPayloadSchema = z.object({
  kind: z.literal("chart"),
  chartType: z.enum(["bar", "line", "pie"]),
  title: z.string().min(1),
  xKey: z.string().min(1),
  series: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(1),
        color: z.string().optional(),
      }),
    )
    .min(1),
  data: z.array(z.record(z.string(), z.union([z.string(), z.number()]))).min(1),
});

export const tableVisualPayloadSchema = z.object({
  kind: z.literal("table"),
  caption: z.string().min(1),
  headers: z.array(z.string().min(1)).min(1),
  rows: z.array(z.array(z.union([z.string(), z.number()]))).min(1),
});

export const formulaVisualPayloadSchema = z.object({
  kind: z.literal("formula"),
  expression: z.string().min(1),
  caption: z.string().optional(),
});

export const caseVisualPayloadSchema = z.object({
  kind: z.literal("case"),
  caseTitle: z.string().min(1),
  caseBody: z.string().min(1),
});

export const questionVisualPayloadSchema = z.discriminatedUnion("kind", [
  chartVisualPayloadSchema,
  tableVisualPayloadSchema,
  formulaVisualPayloadSchema,
  caseVisualPayloadSchema,
]);

export type QuestionVisualPayload = z.infer<typeof questionVisualPayloadSchema>;

export const structuredExplanationSchema = z.object({
  answer: z.string().min(1),
  concept: z.string().min(1),
  thinkingWay: z.string().optional(),
  steps: z.array(z.string()).default([]),
  shortcut: z.string().optional(),
  trap: z.string().optional(),
  optionAnalysis: z.record(z.string(), z.string()).default({}),
  tkpRubricNotice: z.string().optional(),
});

export type StructuredExplanation = z.infer<typeof structuredExplanationSchema>;

export const passingGradeConfigSchema = z.object({
  trackLabel: z.string().default("Kebutuhan Umum (KepmenPANRB 674/2026)"),
  twkMin: z.number().int().min(0).default(65),
  tiuMin: z.number().int().min(0).default(80),
  tkpMin: z.number().int().min(0).default(166),
  cumulativeMin: z.number().int().min(0).default(311),
  regulationReference: z
    .string()
    .default("KepmenPANRB Nomor 674 Tahun 2026 (Kebutuhan Umum)"),
});

export type PassingGradeConfig = z.infer<typeof passingGradeConfigSchema>;

export const DEFAULT_CASN_2026_PASSING_GRADE: PassingGradeConfig = {
  trackLabel: "Kebutuhan Umum (KepmenPANRB 674/2026)",
  twkMin: 65,
  tiuMin: 80,
  tkpMin: 166,
  cumulativeMin: 311,
  regulationReference: "KepmenPANRB Nomor 674 Tahun 2026",
};

export function parseVisualPayload(
  json: string | null | undefined,
): QuestionVisualPayload | null {
  if (!json) return null;
  try {
    const parsed = questionVisualPayloadSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function parseStructuredExplanation(
  json: string | null | undefined,
): StructuredExplanation | null {
  if (!json) return null;
  try {
    const parsed = structuredExplanationSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function parsePassingGradeConfig(
  json: string | null | undefined,
): PassingGradeConfig {
  if (!json) return DEFAULT_CASN_2026_PASSING_GRADE;
  try {
    const parsed = passingGradeConfigSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : DEFAULT_CASN_2026_PASSING_GRADE;
  } catch {
    return DEFAULT_CASN_2026_PASSING_GRADE;
  }
}
