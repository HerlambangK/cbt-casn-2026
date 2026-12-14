import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireSessionActor } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  practiceSessions,
  questionExplanations,
  questionOptions,
  questionTimeTracking,
  userAnswers,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";

export async function POST(
  _request: Request,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const { sessionId } = await context.params;

    const [session] = await db
      .select()
      .from(practiceSessions)
      .where(
        and(
          eq(practiceSessions.id, sessionId),
          eq(practiceSessions.userId, actor.id),
        ),
      )
      .limit(1);

    if (!session) {
      throw new NotFoundError("Sesi latihan tidak ditemukan.");
    }

    const questionIds = JSON.parse(session.questionIdsJson) as string[];
    const [answers, options, explanations, timings] = await Promise.all([
      db
        .select()
        .from(userAnswers)
        .where(
          and(
            eq(userAnswers.sessionType, "practice"),
            eq(userAnswers.sessionId, sessionId),
            eq(userAnswers.userId, actor.id),
          ),
        ),
      db
        .select()
        .from(questionOptions)
        .where(inArray(questionOptions.questionId, questionIds)),
      db
        .select()
        .from(questionExplanations)
        .where(inArray(questionExplanations.questionId, questionIds)),
      db
        .select()
        .from(questionTimeTracking)
        .where(
          and(
            eq(questionTimeTracking.sessionType, "practice"),
            eq(questionTimeTracking.sessionId, sessionId),
            eq(questionTimeTracking.userId, actor.id),
          ),
        ),
    ]);

    let correctCount = 0;
    let totalScore = 0;

    for (const ans of answers) {
      const opt = options.find((o) => o.id === ans.selectedOptionId);
      if (opt) {
        if (opt.isCorrect) correctCount += 1;
        totalScore += opt.scoreWeight;
      }
    }

    await db
      .update(practiceSessions)
      .set({
        status: "completed",
        completedAt: Date.now(),
        correctCount,
        totalScore,
      })
      .where(eq(practiceSessions.id, sessionId));

    const accuracyPercent =
      questionIds.length > 0
        ? Math.round((correctCount / questionIds.length) * 1000) / 10
        : 0;

    return NextResponse.json({
      data: {
        correctCount,
        totalQuestions: questionIds.length,
        totalScore,
        accuracyPercent,
        timings,
        explanations,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
