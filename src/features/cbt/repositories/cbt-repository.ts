import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  categories,
  examPackages,
  examQuestions,
  examResults,
  examSessions,
  questionMedia,
  questionOptions,
  questions,
  questionTimeTracking,
  topics,
  userAnswers,
} from "@/lib/db/schema";

export async function listPublishedExamPackages() {
  return db
    .select({
      id: examPackages.id,
      title: examPackages.title,
      slug: examPackages.slug,
      description: examPackages.description,
      durationSeconds: examPackages.durationSeconds,
      isDefaultCasn: examPackages.isDefaultCasn,
      regulationStatus: examPackages.regulationStatus,
      shuffleQuestions: examPackages.shuffleQuestions,
    })
    .from(examPackages)
    .where(and(eq(examPackages.status, "published"), isNull(examPackages.deletedAt)))
    .orderBy(desc(examPackages.createdAt));
}

export async function findActiveExamSession(userId: string, examPackageId: string) {
  const [session] = await db
    .select()
    .from(examSessions)
    .where(
      and(
        eq(examSessions.userId, userId),
        eq(examSessions.examPackageId, examPackageId),
        eq(examSessions.status, "in_progress"),
      ),
    )
    .orderBy(desc(examSessions.createdAt))
    .limit(1);

  return session ?? null;
}

export async function getExamSessionForUser(sessionId: string, userId: string) {
  const [session] = await db
    .select()
    .from(examSessions)
    .where(and(eq(examSessions.id, sessionId), eq(examSessions.userId, userId)))
    .limit(1);

  return session ?? null;
}

/**
 * Queries questions and options for an ACTIVE CBT session.
 * SECURITY: Intentionally omits `isCorrect`, `scoreWeight`, and `questionExplanations`.
 */
export async function getActiveExamQuestionsWithoutKeys(
  examPackageId: string,
  orderedIds?: string[] | null,
) {
  const rows = await db
    .select({
      questionId: questions.id,
      stem: questions.stem,
      questionType: questions.questionType,
      renderMode: questions.renderMode,
      renderPayloadJson: questions.renderPayloadJson,
      difficulty: questions.difficulty,
      subtest: examQuestions.subtest,
      orderIndex: examQuestions.orderIndex,
    })
    .from(examQuestions)
    .innerJoin(questions, eq(examQuestions.questionId, questions.id))
    .where(eq(examQuestions.examPackageId, examPackageId))
    .orderBy(asc(examQuestions.orderIndex));

  if (rows.length === 0) return [];

  const allOptions = await db
    .select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      label: questionOptions.label,
      content: questionOptions.content,
      mediaId: questionOptions.mediaId,
      orderIndex: questionOptions.orderIndex,
    })
    .from(questionOptions)
    .innerJoin(examQuestions, eq(questionOptions.questionId, examQuestions.questionId))
    .where(eq(examQuestions.examPackageId, examPackageId))
    .orderBy(asc(questionOptions.orderIndex));

  const allMedia = await db
    .select({
      id: questionMedia.id,
      questionId: questionMedia.questionId,
      altText: questionMedia.altText,
      title: questionMedia.title,
    })
    .from(questionMedia)
    .innerJoin(examQuestions, eq(questionMedia.questionId, examQuestions.questionId))
    .where(
      and(
        eq(examQuestions.examPackageId, examPackageId),
        eq(questionMedia.isApproved, true),
      ),
    );

  const enriched = rows.map((q) => ({
    ...q,
    options: allOptions.filter((o) => o.questionId === q.questionId),
    media: allMedia.filter((m) => m.questionId === q.questionId),
  }));

  if (orderedIds && orderedIds.length > 0) {
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    enriched.sort(
      (a, b) =>
        (orderMap.get(a.questionId) ?? a.orderIndex) -
        (orderMap.get(b.questionId) ?? b.orderIndex),
    );
  }

  return enriched;
}

export async function getSessionAnswersAndTiming(
  sessionType: "exam" | "practice",
  sessionId: string,
  userId: string,
) {
  const [answers, timings] = await Promise.all([
    db
      .select({
        questionId: userAnswers.questionId,
        selectedOptionId: userAnswers.selectedOptionId,
        isFlagged: userAnswers.isFlagged,
      })
      .from(userAnswers)
      .where(
        and(
          eq(userAnswers.sessionType, sessionType),
          eq(userAnswers.sessionId, sessionId),
          eq(userAnswers.userId, userId),
        ),
      ),
    db
      .select({
        questionId: questionTimeTracking.questionId,
        durationSeconds: questionTimeTracking.durationSeconds,
      })
      .from(questionTimeTracking)
      .where(
        and(
          eq(questionTimeTracking.sessionType, sessionType),
          eq(questionTimeTracking.sessionId, sessionId),
          eq(questionTimeTracking.userId, userId),
        ),
      ),
  ]);

  return { answers, timings };
}

export async function getExamQuestionsWithKeysForScoring(examPackageId: string) {
  const rows = await db
    .select({
      questionId: questions.id,
      questionType: questions.questionType,
      difficulty: questions.difficulty,
      subtest: examQuestions.subtest,
      categoryName: categories.name,
      orderIndex: examQuestions.orderIndex,
    })
    .from(examQuestions)
    .innerJoin(questions, eq(examQuestions.questionId, questions.id))
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .where(eq(examQuestions.examPackageId, examPackageId))
    .orderBy(asc(examQuestions.orderIndex));

  const allOptions = await db
    .select({
      id: questionOptions.id,
      questionId: questionOptions.questionId,
      isCorrect: questionOptions.isCorrect,
      scoreWeight: questionOptions.scoreWeight,
    })
    .from(questionOptions)
    .innerJoin(examQuestions, eq(questionOptions.questionId, examQuestions.questionId))
    .where(eq(examQuestions.examPackageId, examPackageId));

  return rows.map((q) => ({
    ...q,
    options: allOptions.filter((o) => o.questionId === q.questionId),
  }));
}

export async function listUserExamResults(userId: string) {
  return db
    .select({
      id: examResults.id,
      examSessionId: examResults.examSessionId,
      packageTitle: examPackages.title,
      totalScore: examResults.totalScore,
      maxPossibleScore: examResults.maxPossibleScore,
      correctCount: examResults.correctCount,
      wrongCount: examResults.wrongCount,
      unansweredCount: examResults.unansweredCount,
      accuracyPercent: examResults.accuracyPercent,
      totalDurationSeconds: examResults.totalDurationSeconds,
      createdAt: examResults.createdAt,
    })
    .from(examResults)
    .innerJoin(examPackages, eq(examResults.examPackageId, examPackages.id))
    .where(eq(examResults.userId, userId))
    .orderBy(desc(examResults.createdAt));
}
