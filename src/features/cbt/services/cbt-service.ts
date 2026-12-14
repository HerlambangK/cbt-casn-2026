import { and, asc, eq, isNull } from "drizzle-orm";
import { parseScoringConfig } from "@/config/scoring";
import type { CasnSubtest, QuestionDifficulty, QuestionType } from "@/constants/enums";
import { db } from "@/lib/db/client";
import {
  examPackages,
  examQuestions,
  examResults,
  examSessions,
  questionTimeTracking,
  userAnswers,
} from "@/lib/db/schema";
import { NotFoundError, ValidationError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";
import {
  findActiveExamSession,
  getActiveExamQuestionsWithoutKeys,
  getExamQuestionsWithKeysForScoring,
  getExamSessionForUser,
  getSessionAnswersAndTiming,
} from "../repositories/cbt-repository";
import { computeExamScore } from "./scoring";

export async function startOrResumeExamSession(
  userId: string,
  examPackageId: string,
) {
  const [pkg] = await db
    .select()
    .from(examPackages)
    .where(
      and(
        eq(examPackages.id, examPackageId),
        eq(examPackages.status, "published"),
        isNull(examPackages.deletedAt),
      ),
    )
    .limit(1);

  if (!pkg) {
    throw new NotFoundError("Paket ujian tidak ditemukan atau belum dipublikasikan.");
  }

  const existing = await findActiveExamSession(userId, examPackageId);
  const now = Date.now();

  if (existing) {
    if (now >= existing.serverDeadlineAt) {
      await submitExamSession(existing.id, userId, "timeout");
    } else {
      return existing;
    }
  }

  const sessionId = createId();
  const serverDeadlineAt = now + pkg.durationSeconds * 1000;

  let questionOrderJson: string | null = null;
  if (pkg.shuffleQuestions) {
    const qIds = await db
      .select({ questionId: examQuestions.questionId })
      .from(examQuestions)
      .where(eq(examQuestions.examPackageId, pkg.id))
      .orderBy(asc(examQuestions.orderIndex));

    const arr = qIds.map((q) => q.questionId);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i]!;
      arr[i] = arr[j]!;
      arr[j] = tmp;
    }
    questionOrderJson = JSON.stringify(arr);
  }

  await db.insert(examSessions).values({
    id: sessionId,
    userId,
    examPackageId: pkg.id,
    status: "in_progress",
    startedAt: now,
    serverDeadlineAt,
    lastQuestionIndex: 0,
    questionOrderJson,
    createdAt: now,
    updatedAt: now,
  });

  const [created] = await db
    .select()
    .from(examSessions)
    .where(eq(examSessions.id, sessionId))
    .limit(1);

  return created!;
}

export async function getActiveExamSessionPayload(
  sessionId: string,
  userId: string,
) {
  const session = await getExamSessionForUser(sessionId, userId);
  if (!session) {
    throw new NotFoundError("Sesi ujian tidak ditemukan.");
  }

  const now = Date.now();
  if (session.status === "in_progress" && now >= session.serverDeadlineAt) {
    await submitExamSession(session.id, userId, "timeout");
    return {
      status: "expired" as const,
      sessionId: session.id,
    };
  }

  if (session.status !== "in_progress") {
    return {
      status: session.status as "submitted" | "expired",
      sessionId: session.id,
    };
  }

  const [pkg] = await db
    .select({ id: examPackages.id, title: examPackages.title })
    .from(examPackages)
    .where(eq(examPackages.id, session.examPackageId))
    .limit(1);

  let orderedIds: string[] | null = null;
  if (session.questionOrderJson) {
    try {
      const parsed: unknown = JSON.parse(session.questionOrderJson);
      if (Array.isArray(parsed)) {
        orderedIds = parsed.filter((x): x is string => typeof x === "string");
      }
    } catch {
      orderedIds = null;
    }
  }

  const [questionsList, { answers }] = await Promise.all([
    getActiveExamQuestionsWithoutKeys(session.examPackageId, orderedIds),
    getSessionAnswersAndTiming("exam", session.id, userId),
  ]);

  return {
    status: "in_progress" as const,
    sessionId: session.id,
    packageTitle: pkg?.title ?? "Simulasi CBT",
    serverNow: now,
    serverDeadlineAt: session.serverDeadlineAt,
    lastQuestionIndex: session.lastQuestionIndex,
    questions: questionsList,
    answers,
  };
}

export async function autosaveExamAnswer(params: {
  sessionId: string;
  userId: string;
  questionId: string;
  selectedOptionId: string | null;
  isFlagged: boolean;
  deltaSeconds: number;
  lastQuestionIndex: number;
}) {
  const session = await getExamSessionForUser(params.sessionId, params.userId);
  if (!session) {
    throw new NotFoundError("Sesi ujian tidak ditemukan.");
  }
  if (session.status !== "in_progress") {
    throw new ValidationError("Sesi ujian sudah berakhir.");
  }

  const now = Date.now();
  // Allow 3s network grace window before enforcing server timeout
  if (now > session.serverDeadlineAt + 3000) {
    await submitExamSession(session.id, params.userId, "timeout");
    return { autoSubmitted: true, serverNow: now };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(userAnswers)
      .values({
        id: createId(),
        sessionType: "exam",
        sessionId: session.id,
        userId: params.userId,
        questionId: params.questionId,
        selectedOptionId: params.selectedOptionId,
        isFlagged: params.isFlagged,
        answeredAt: params.selectedOptionId ? now : null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          userAnswers.sessionType,
          userAnswers.sessionId,
          userAnswers.questionId,
        ],
        set: {
          selectedOptionId: params.selectedOptionId,
          isFlagged: params.isFlagged,
          answeredAt: params.selectedOptionId ? now : null,
          updatedAt: now,
        },
      });

    if (params.deltaSeconds > 0) {
      const [existingTime] = await tx
        .select()
        .from(questionTimeTracking)
        .where(
          and(
            eq(questionTimeTracking.sessionType, "exam"),
            eq(questionTimeTracking.sessionId, session.id),
            eq(questionTimeTracking.questionId, params.questionId),
          ),
        )
        .limit(1);

      if (existingTime) {
        await tx
          .update(questionTimeTracking)
          .set({
            durationSeconds:
              existingTime.durationSeconds + Math.min(params.deltaSeconds, 600),
            updatedAt: now,
          })
          .where(eq(questionTimeTracking.id, existingTime.id));
      } else {
        await tx.insert(questionTimeTracking).values({
          id: createId(),
          sessionType: "exam",
          sessionId: session.id,
          userId: params.userId,
          questionId: params.questionId,
          durationSeconds: Math.min(params.deltaSeconds, 600),
          updatedAt: now,
        });
      }
    }

    await tx
      .update(examSessions)
      .set({
        lastQuestionIndex: params.lastQuestionIndex,
        updatedAt: now,
      })
      .where(eq(examSessions.id, session.id));
  });

  return { autoSubmitted: false, serverNow: now };
}

export async function submitExamSession(
  sessionId: string,
  userId: string,
  reason: "manual" | "timeout",
) {
  const session = await getExamSessionForUser(sessionId, userId);
  if (!session) {
    throw new NotFoundError("Sesi ujian tidak ditemukan.");
  }

  // Idempotent: return existing result if already scored
  const [existingResult] = await db
    .select()
    .from(examResults)
    .where(eq(examResults.examSessionId, session.id))
    .limit(1);

  if (existingResult) {
    return existingResult;
  }

  const [pkg] = await db
    .select()
    .from(examPackages)
    .where(eq(examPackages.id, session.examPackageId))
    .limit(1);

  if (!pkg) {
    throw new NotFoundError("Paket ujian tidak ditemukan.");
  }

  const [questionRows, { answers, timings }] = await Promise.all([
    getExamQuestionsWithKeysForScoring(pkg.id),
    getSessionAnswersAndTiming("exam", session.id, userId),
  ]);

  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOptionId]));
  const timeMap = new Map(timings.map((t) => [t.questionId, t.durationSeconds]));

  const scorableItems = questionRows.map((q) => ({
    questionId: q.questionId,
    subtest: (q.subtest as CasnSubtest) ?? "TIU",
    categoryName: q.categoryName,
    difficulty: (q.difficulty as QuestionDifficulty) ?? "medium",
    questionType: (q.questionType as QuestionType) ?? "single_choice",
    selectedOptionId: answerMap.get(q.questionId) ?? null,
    options: q.options,
    timeSpentSeconds: timeMap.get(q.questionId) ?? 0,
  }));

  const scoringConfig = parseScoringConfig(pkg.scoringConfigJson);
  const computed = computeExamScore(scorableItems, scoringConfig);
  const now = Date.now();
  const resultId = createId();

  await db.transaction(async (tx) => {
    const [recheck] = await tx
      .select({ id: examResults.id })
      .from(examResults)
      .where(eq(examResults.examSessionId, session.id))
      .limit(1);

    if (recheck) return;

    await tx.insert(examResults).values({
      id: resultId,
      examSessionId: session.id,
      userId,
      examPackageId: pkg.id,
      totalScore: computed.totalScore,
      maxPossibleScore: computed.maxPossibleScore,
      correctCount: computed.correctCount,
      wrongCount: computed.wrongCount,
      unansweredCount: computed.unansweredCount,
      accuracyPercent: computed.accuracyPercent,
      totalDurationSeconds: computed.totalDurationSeconds,
      categoryBreakdownJson: JSON.stringify(computed.categoryBreakdown),
      difficultyBreakdownJson: JSON.stringify(computed.difficultyBreakdown),
      subtestBreakdownJson: JSON.stringify(computed.subtestBreakdown),
      createdAt: now,
    });

    await tx
      .update(examSessions)
      .set({
        status: reason === "timeout" ? "expired" : "submitted",
        submittedAt: now,
        updatedAt: now,
      })
      .where(eq(examSessions.id, session.id));
  });

  const [saved] = await db
    .select()
    .from(examResults)
    .where(eq(examResults.examSessionId, session.id))
    .limit(1);

  return saved!;
}
