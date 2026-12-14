import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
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
import { createId } from "@/lib/utils/id";

const answerSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().min(1),
  isFlagged: z.boolean().default(false),
  deltaSeconds: z.number().int().min(0).max(600).default(0),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const { sessionId } = await context.params;
    const body: unknown = await request.json();
    const parsed = answerSchema.parse(body);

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

    const now = Date.now();
    await db.transaction(async (tx) => {
      await tx
        .insert(userAnswers)
        .values({
          id: createId(),
          sessionType: "practice",
          sessionId,
          userId: actor.id,
          questionId: parsed.questionId,
          selectedOptionId: parsed.selectedOptionId,
          isFlagged: parsed.isFlagged,
          answeredAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            userAnswers.sessionType,
            userAnswers.sessionId,
            userAnswers.questionId,
          ],
          set: {
            selectedOptionId: parsed.selectedOptionId,
            isFlagged: parsed.isFlagged,
            answeredAt: now,
            updatedAt: now,
          },
        });

      await tx
        .insert(questionTimeTracking)
        .values({
          id: createId(),
          sessionType: "practice",
          sessionId,
          userId: actor.id,
          questionId: parsed.questionId,
          durationSeconds: parsed.deltaSeconds,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            questionTimeTracking.sessionType,
            questionTimeTracking.sessionId,
            questionTimeTracking.questionId,
          ],
          set: {
            durationSeconds: parsed.deltaSeconds,
            updatedAt: now,
          },
        });
    });

    // Only expose explanation immediately if feedbackMode === 'instant'
    if (session.feedbackMode === "instant") {
      const [[selectedOpt], [explanation]] = await Promise.all([
        db
          .select({ isCorrect: questionOptions.isCorrect })
          .from(questionOptions)
          .where(eq(questionOptions.id, parsed.selectedOptionId))
          .limit(1),
        db
          .select({ content: questionExplanations.content })
          .from(questionExplanations)
          .where(eq(questionExplanations.questionId, parsed.questionId))
          .limit(1),
      ]);

      return NextResponse.json({
        data: {
          saved: true,
          feedback: {
            isCorrect: Boolean(selectedOpt?.isCorrect),
            explanation: explanation?.content ?? "",
          },
        },
      });
    }

    return NextResponse.json({ data: { saved: true, feedback: null } });
  } catch (error) {
    return handleApiError(error);
  }
}
