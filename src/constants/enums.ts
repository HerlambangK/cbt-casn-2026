export const CONTENT_STATUSES = [
  "draft",
  "review",
  "revision",
  "approved",
  "published",
  "archived",
] as const;

export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const REGULATION_STATUSES = [
  "official_2026",
  "previous_reg",
  "enrichment",
  "prediction",
] as const;

export type RegulationStatus = (typeof REGULATION_STATUSES)[number];

export const REGULATION_STATUS_LABELS: Record<RegulationStatus, string> = {
  official_2026: "Ketentuan Resmi 2026 (KepmenPANRB 674/2026)",
  previous_reg: "Acuan Regulasi Sebelumnya",
  enrichment: "Materi Pengayaan",
  prediction: "Prediksi & Pola Latihan",
};

export const QUESTION_DIFFICULTIES = [
  "easy",
  "medium",
  "hard",
  "very_hard",
] as const;

export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export const DIFFICULTY_LABELS: Record<QuestionDifficulty, string> = {
  easy: "Mudah",
  medium: "Sedang",
  hard: "Sulit",
  very_hard: "Sangat Sulit (HOTS)",
};

export const QUESTION_TYPES = [
  "single_choice",
  "weighted_choice",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_RENDER_MODES = [
  "text",
  "numerical",
  "image",
  "figural",
  "chart",
  "table",
  "diagram",
  "case",
] as const;

export type QuestionRenderMode = (typeof QUESTION_RENDER_MODES)[number];

export const QUESTION_TAGS = [
  "often_tested",
  "hots",
  "case_study",
  "visual",
] as const;

export type QuestionTag = (typeof QUESTION_TAGS)[number];

export const CASN_SUBTESTS = ["TWK", "TIU", "TKP"] as const;
export type CasnSubtest = (typeof CASN_SUBTESTS)[number];

export const EXAM_SESSION_STATUSES = [
  "in_progress",
  "submitted",
  "expired",
] as const;

export type ExamSessionStatus = (typeof EXAM_SESSION_STATUSES)[number];

export const PRACTICE_FEEDBACK_MODES = ["instant", "end"] as const;
export type PracticeFeedbackMode = (typeof PRACTICE_FEEDBACK_MODES)[number];

export const USER_ROLES = {
  SUPER_ADMIN: "super_admin",
  STUDENT: "student",
} as const;

export type UserRoleName = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export const MEDIA_TYPES = [
  "logic_diagram",
  "pattern",
  "visual_series",
  "illustration",
  "chart",
  "visual_table",
  "geometry",
  "reasoning_image",
] as const;

export type QuestionMediaType = (typeof MEDIA_TYPES)[number];
