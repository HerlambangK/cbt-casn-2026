import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bookmarks,
  examResults,
  examSessions,
  materials,
  practiceSessions,
  questions,
  questionTimeTracking,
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
