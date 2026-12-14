import { NextResponse } from "next/server";
import { z } from "zod";
import { autosaveExamAnswer } from "@/features/cbt/services/cbt-service";
import { requireSessionActor } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/utils/api-response";

const autosaveSchema = z.object({
  questionId: z.string().min(1),
  selectedOptionId: z.string().nullable(),
  isFlagged: z.boolean(),
  deltaSeconds: z.number().int().min(0).max(600).default(0),
  lastQuestionIndex: z.number().int().min(0).default(0),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const { sessionId } = await context.params;
    const body: unknown = await request.json();
    const parsed = autosaveSchema.parse(body);

    const result = await autosaveExamAnswer({
      sessionId,
      userId: actor.id,
      questionId: parsed.questionId,
      selectedOptionId: parsed.selectedOptionId,
      isFlagged: parsed.isFlagged,
      deltaSeconds: parsed.deltaSeconds,
      lastQuestionIndex: parsed.lastQuestionIndex,
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
