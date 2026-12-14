import { NextResponse } from "next/server";
import { z } from "zod";
import { submitExamSession } from "@/features/cbt/services/cbt-service";
import { requireSessionActor } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/utils/api-response";

const submitSchema = z.object({
  reason: z.enum(["manual", "timeout"]).default("manual"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ sessionId: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const { sessionId } = await context.params;
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = submitSchema.parse(body);

    const result = await submitExamSession(sessionId, actor.id, parsed.reason);
    return NextResponse.json({ data: { resultId: result.id, sessionId } });
  } catch (error) {
    return handleApiError(error);
  }
}
