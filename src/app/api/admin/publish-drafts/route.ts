import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { materials, questions } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";

const publishSchema = z.object({
  target: z.enum(["materials", "questions"]),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = publishSchema.parse(body);
    const now = Date.now();

    if (parsed.target === "materials") {
      await db
        .update(materials)
        .set({
          status: "published",
          publishedAt: now,
          updatedBy: actor.id,
          updatedAt: now,
        })
        .where(and(eq(materials.status, "draft"), isNull(materials.deletedAt)));
    } else {
      await db
        .update(questions)
        .set({
          status: "published",
          publishedAt: now,
          updatedBy: actor.id,
          updatedAt: now,
        })
        .where(and(eq(questions.status, "draft"), isNull(questions.deletedAt)));
    }

    await recordAuditLog({
      actorId: actor.id,
      entityType: parsed.target,
      entityId: "batch_drafts",
      action: "publish_all_drafts",
      fromStatus: "draft",
      toStatus: "published",
    });

    return NextResponse.json({ data: { published: parsed.target } });
  } catch (error) {
    return handleApiError(error);
  }
}
