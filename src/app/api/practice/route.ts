import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  PRACTICE_FEEDBACK_MODES,
  QUESTION_DIFFICULTIES,
} from "@/constants/enums";
import { requireSessionActor } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  practiceSessions,
  questionOptions,
  questions,
  topics,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";

const createPracticeSchema = z.object({
  categoryId: z.string().optional(),
  topicId: z.string().optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).optional(),
  feedbackMode: z.enum(PRACTICE_FEEDBACK_MODES).default("instant"),
  count: z.number().int().min(1).max(50).default(10),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const body: unknown = await request.json();
    const parsed = createPracticeSchema.parse(body);

    const conditions = [
      eq(questions.status, "published"),
      isNull(questions.deletedAt),
    ];
    if (parsed.topicId) {
      conditions.push(eq(questions.topicId, parsed.topicId));
    }
    if (parsed.categoryId) {
      conditions.push(eq(topics.categoryId, parsed.categoryId));
    }
    if (parsed.difficulty) {
      conditions.push(eq(questions.difficulty, parsed.difficulty));
    }

    const picked = await db
      .select({
        id: questions.id,
        stem: questions.stem,
        difficulty: questions.difficulty,
        questionType: questions.questionType,
      })
      .from(questions)
      .innerJoin(topics, eq(questions.topicId, topics.id))
      .where(and(...conditions))
      .orderBy(sql`RANDOM()`)
      .limit(parsed.count);

    if (picked.length === 0) {
      throw new NotFoundError(
        "Belum ada soal terpublikasi yang sesuai dengan filter tersebut.",
      );
    }

    const questionIds = picked.map((q) => q.id);
    const options = await db
      .select({
        id: questionOptions.id,
        questionId: questionOptions.questionId,
        label: questionOptions.label,
        content: questionOptions.content,
        orderIndex: questionOptions.orderIndex,
      })
      .from(questionOptions)
      .where(inArray(questionOptions.questionId, questionIds))
      .orderBy(asc(questionOptions.orderIndex));

    const sessionId = createId();
    await db.insert(practiceSessions).values({
      id: sessionId,
      userId: actor.id,
      categoryId: parsed.categoryId || null,
      topicId: parsed.topicId || null,
      difficulty: parsed.difficulty || null,
      feedbackMode: parsed.feedbackMode,
      totalQuestions: picked.length,
      questionIdsJson: JSON.stringify(questionIds),
      status: "in_progress",
      startedAt: Date.now(),
    });

    return NextResponse.json(
      {
        data: {
          sessionId,
          feedbackMode: parsed.feedbackMode,
          questions: picked.map((q) => ({
            ...q,
            options: options.filter((o) => o.questionId === q.id),
          })),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
