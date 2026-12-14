import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { users } from "./auth";
import { categories, topics } from "./curriculum";
import { questionOptions, questions } from "./questions";

export const examPackages = sqliteTable(
  "exam_packages",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    durationSeconds: integer("duration_seconds").notNull().default(6000),
    scoringConfigJson: text("scoring_config_json").notNull(),
    passingGradeConfigJson: text("passing_grade_config_json"),
    regulationStatus: text("regulation_status")
      .notNull()
      .default("official_2026"),
    shuffleQuestions: integer("shuffle_questions", { mode: "boolean" })
      .notNull()
      .default(false),
    shuffleOptions: integer("shuffle_options", { mode: "boolean" })
      .notNull()
      .default(false),
    status: text("status").notNull().default("draft"),
    isDefaultCasn: integer("is_default_casn", { mode: "boolean" })
      .notNull()
      .default(true),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    deletedAt: integer("deleted_at"),
  },
  (table) => [uniqueIndex("exam_packages_slug_unique").on(table.slug)],
);

export const examQuestions = sqliteTable(
  "exam_questions",
  {
    id: text("id").primaryKey(),
    examPackageId: text("exam_package_id")
      .notNull()
      .references(() => examPackages.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    subtest: text("subtest").notNull().default("TIU"),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (table) => [
    uniqueIndex("exam_questions_pkg_question_unique").on(
      table.examPackageId,
      table.questionId,
    ),
    index("exam_questions_pkg_order_idx").on(
      table.examPackageId,
      table.orderIndex,
    ),
  ],
);

export const practiceSessions = sqliteTable(
  "practice_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    topicId: text("topic_id").references(() => topics.id, {
      onDelete: "set null",
    }),
    difficulty: text("difficulty"),
    feedbackMode: text("feedback_mode").notNull().default("end"),
    totalQuestions: integer("total_questions").notNull(),
    questionIdsJson: text("question_ids_json").notNull(),
    status: text("status").notNull().default("in_progress"),
    startedAt: integer("started_at").notNull(),
    completedAt: integer("completed_at"),
    correctCount: integer("correct_count").notNull().default(0),
    totalScore: integer("total_score").notNull().default(0),
  },
  (table) => [index("practice_sessions_user_status_idx").on(table.userId, table.status)],
);

export const examSessions = sqliteTable(
  "exam_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    examPackageId: text("exam_package_id")
      .notNull()
      .references(() => examPackages.id, { onDelete: "restrict" }),
    status: text("status").notNull().default("in_progress"),
    startedAt: integer("started_at").notNull(),
    serverDeadlineAt: integer("server_deadline_at").notNull(),
    submittedAt: integer("submitted_at"),
    lastQuestionIndex: integer("last_question_index").notNull().default(0),
    questionOrderJson: text("question_order_json"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    index("exam_sessions_user_status_deadline_idx").on(
      table.userId,
      table.status,
      table.serverDeadlineAt,
    ),
  ],
);

export const userAnswers = sqliteTable(
  "user_answers",
  {
    id: text("id").primaryKey(),
    sessionType: text("session_type").notNull(), // 'exam' | 'practice'
    sessionId: text("session_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    selectedOptionId: text("selected_option_id").references(
      () => questionOptions.id,
      { onDelete: "set null" },
    ),
    isFlagged: integer("is_flagged", { mode: "boolean" })
      .notNull()
      .default(false),
    answeredAt: integer("answered_at"),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("user_answers_session_question_unique").on(
      table.sessionType,
      table.sessionId,
      table.questionId,
    ),
    index("user_answers_user_session_idx").on(table.userId, table.sessionId),
  ],
);

export const questionTimeTracking = sqliteTable(
  "question_time_tracking",
  {
    id: text("id").primaryKey(),
    sessionType: text("session_type").notNull(), // 'exam' | 'practice'
    sessionId: text("session_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "restrict" }),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("question_time_tracking_unique").on(
      table.sessionType,
      table.sessionId,
      table.questionId,
    ),
  ],
);

export const examResults = sqliteTable(
  "exam_results",
  {
    id: text("id").primaryKey(),
    examSessionId: text("exam_session_id")
      .notNull()
      .references(() => examSessions.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    examPackageId: text("exam_package_id")
      .notNull()
      .references(() => examPackages.id, { onDelete: "restrict" }),
    totalScore: integer("total_score").notNull(),
    maxPossibleScore: integer("max_possible_score").notNull(),
    correctCount: integer("correct_count").notNull(),
    wrongCount: integer("wrong_count").notNull(),
    unansweredCount: integer("unanswered_count").notNull(),
    accuracyPercent: real("accuracy_percent").notNull(),
    totalDurationSeconds: integer("total_duration_seconds").notNull(),
    categoryBreakdownJson: text("category_breakdown_json").notNull(),
    difficultyBreakdownJson: text("difficulty_breakdown_json").notNull(),
    subtestBreakdownJson: text("subtest_breakdown_json").notNull(),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("exam_results_session_unique").on(table.examSessionId),
    index("exam_results_user_created_idx").on(table.userId, table.createdAt),
  ],
);
