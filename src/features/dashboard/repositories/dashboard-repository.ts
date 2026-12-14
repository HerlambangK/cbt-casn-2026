import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bookmarks,
  categories,
  examResults,
  examSessions,
  materials,
  practiceSessions,
  questionOptions,
  questions,
  questionTimeTracking,
  topics,
  userAnswers,
  users,
} from "@/lib/db/schema";

export async function getStudentDashboardStats(userId: string) {
  const [
    [practiceAgg],
    [answerAgg],
    [examAgg],
    [timeAgg],
    [materialTotal],
    [materialCompleted],
    recentExams,
    recommendedMaterials,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(practiceSessions)
      .where(
        and(
          eq(practiceSessions.userId, userId),
          eq(practiceSessions.status, "completed"),
        ),
      ),
    db
      .select({ total: count() })
      .from(userAnswers)
      .where(eq(userAnswers.userId, userId)),
    db
      .select({
        avgScore: sql<number>`COALESCE(AVG(${examResults.totalScore}), 0)`,
        avgAccuracy: sql<number>`COALESCE(AVG(${examResults.accuracyPercent}), 0)`,
      })
      .from(examResults)
      .where(eq(examResults.userId, userId)),
    db
      .select({
        totalSeconds: sql<number>`COALESCE(SUM(${questionTimeTracking.durationSeconds}), 0)`,
      })
      .from(questionTimeTracking)
      .where(eq(questionTimeTracking.userId, userId)),
    db
      .select({ total: count() })
      .from(materials)
      .where(and(eq(materials.status, "published"), isNull(materials.deletedAt))),
    db
      .select({ total: count() })
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, userId),
          eq(bookmarks.lastReadProgressPercent, 100),
        ),
      ),
    db
      .select({
        sessionId: examResults.examSessionId,
        totalScore: examResults.totalScore,
        maxPossibleScore: examResults.maxPossibleScore,
        accuracyPercent: examResults.accuracyPercent,
        createdAt: examResults.createdAt,
      })
      .from(examResults)
      .where(eq(examResults.userId, userId))
      .orderBy(desc(examResults.createdAt))
      .limit(5),
    db
      .select({
        id: materials.id,
        title: materials.title,
        slug: materials.slug,
      })
      .from(materials)
      .where(and(eq(materials.status, "published"), isNull(materials.deletedAt)))
      .orderBy(desc(materials.publishedAt))
      .limit(3),
  ]);

  // Real competency accuracy per topic from actual userAnswers
  const answeredByTopic = await db
    .select({
      topicId: topics.id,
      topicName: topics.name,
      subtest: categories.subtestType,
      isCorrect: questionOptions.isCorrect,
    })
    .from(userAnswers)
    .innerJoin(questions, eq(userAnswers.questionId, questions.id))
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .leftJoin(questionOptions, eq(userAnswers.selectedOptionId, questionOptions.id))
    .where(eq(userAnswers.userId, userId));

  const topicStatsMap = new Map<
    string,
    { topicId: string; topicName: string; subtest: string; total: number; correct: number }
  >();
  for (const row of answeredByTopic) {
    const entry = topicStatsMap.get(row.topicId) ?? {
      topicId: row.topicId,
      topicName: row.topicName,
      subtest: row.subtest ?? "CASN",
      total: 0,
      correct: 0,
    };
    entry.total += 1;
    if (row.isCorrect) entry.correct += 1;
    topicStatsMap.set(row.topicId, entry);
  }

  const competencyBreakdown = Array.from(topicStatsMap.values())
    .map((entry) => ({
      ...entry,
      accuracyPercent:
        entry.total > 0 ? Math.round((entry.correct / entry.total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  return {
    totalPracticeSessions: practiceAgg?.total ?? 0,
    totalAnsweredQuestions: answerAgg?.total ?? 0,
    averageExamScore: Math.round((examAgg?.avgScore ?? 0) * 10) / 10,
    averageAccuracyPercent: Math.round((examAgg?.avgAccuracy ?? 0) * 10) / 10,
    totalStudyMinutes: Math.round((timeAgg?.totalSeconds ?? 0) / 60),
    materialsTotal: materialTotal?.total ?? 0,
    materialsCompleted: materialCompleted?.total ?? 0,
    recentExams,
    recommendedMaterials,
    competencyBreakdown,
  };
}

export async function getAdminDashboardStats() {
  const [
    [usersAgg],
    [materialsAgg],
    [questionsAgg],
    [examsAgg],
    difficultyDistribution,
    contentReviewStatus,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(users)
      .where(isNull(users.deletedAt)),
    db
      .select({ total: count() })
      .from(materials)
      .where(isNull(materials.deletedAt)),
    db
      .select({ total: count() })
      .from(questions)
      .where(isNull(questions.deletedAt)),
    db.select({ total: count() }).from(examSessions),
    db
      .select({
        difficulty: questions.difficulty,
        total: count(),
      })
      .from(questions)
      .where(isNull(questions.deletedAt))
      .groupBy(questions.difficulty),
    db
      .select({
        status: questions.status,
        total: count(),
      })
      .from(questions)
      .where(isNull(questions.deletedAt))
      .groupBy(questions.status),
  ]);

  return {
    totalUsers: usersAgg?.total ?? 0,
    totalMaterials: materialsAgg?.total ?? 0,
    totalQuestions: questionsAgg?.total ?? 0,
    totalExamSessions: examsAgg?.total ?? 0,
    difficultyDistribution,
    contentReviewStatus,
  };
}
