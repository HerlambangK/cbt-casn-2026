import { NextResponse } from "next/server";
import { z } from "zod";
import { startOrResumeExamSession } from "@/features/cbt/services/cbt-service";
import { requireSessionActor } from "@/lib/auth/guards";
import { handleApiError } from "@/lib/utils/api-response";

const startSchema = z.object({
  examPackageId: z.string().min(1),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const body: unknown = await request.json();
    const parsed = startSchema.parse(body);

    const session = await startOrResumeExamSession(
      actor.id,
      parsed.examPackageId,
    );
    return NextResponse.json({ data: { sessionId: session.id } }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
