import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { users } from "./auth";
import { sourceReferences, topics } from "./curriculum";

export const questions = sqliteTable(
  "questions",
  {
    id: text("id").primaryKey(),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "restrict" }),
    sourceReferenceId: text("source_reference_id").references(
      () => sourceReferences.id,
      { onDelete: "set null" },
    ),
    questionType: text("question_type").notNull().default("single_choice"),
    renderMode: text("render_mode").notNull().default("text"),
    renderPayloadJson: text("render_payload_json"),
    caseGroupCode: text("case_group_code"),
    tagsJson: text("tags_json"),
    difficulty: text("difficulty").notNull().default("medium"),
    stem: text("stem").notNull(),
    estimatedSeconds: integer("estimated_seconds").notNull().default(60),
    isOftenTested: integer("is_often_tested", { mode: "boolean" })
      .notNull()
      .default(false),
    oftenTestedEvidence: text("often_tested_evidence"),
    status: text("status").notNull().default("draft"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    publishedAt: integer("published_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    deletedAt: integer("deleted_at"),
  },
  (table) => [
    index("questions_status_topic_diff_idx").on(
      table.status,
      table.topicId,
      table.difficulty,
    ),
  ],
);

export const questionOptions = sqliteTable(
  "question_options",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    content: text("content").notNull(),
    isCorrect: integer("is_correct", { mode: "boolean" })
      .notNull()
      .default(false),
    scoreWeight: integer("score_weight").notNull().default(0),
    mediaId: text("media_id").references(() => questionMedia.id, {
      onDelete: "set null",
    }),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (table) => [
    index("question_options_question_order_idx").on(
      table.questionId,
      table.orderIndex,
    ),
  ],
);

export const questionExplanations = sqliteTable(
  "question_explanations",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    structuredJson: text("structured_json"),
    mediaId: text("media_id").references(() => questionMedia.id, {
      onDelete: "set null",
    }),
    referenceNote: text("reference_note"),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("question_explanations_question_unique").on(table.questionId),
  ],
);

export const questionMedia = sqliteTable(
  "question_media",
  {
    id: text("id").primaryKey(),
    questionId: text("question_id").references(() => questions.id, {
      onDelete: "set null",
    }),
    mediaType: text("media_type").notNull().default("illustration"),
    title: text("title").notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    width: integer("width"),
    height: integer("height"),
    altText: text("alt_text").notNull(),
    isAiGenerated: integer("is_ai_generated", { mode: "boolean" })
      .notNull()
      .default(false),
    isApproved: integer("is_approved", { mode: "boolean" })
      .notNull()
      .default(true),
    aiPrompt: text("ai_prompt"),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [index("question_media_question_type_idx").on(table.questionId, table.mediaType)],
);
