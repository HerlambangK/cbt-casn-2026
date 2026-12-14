import { and, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CONTENT_STATUSES, USER_ROLES } from "@/constants/enums";
import {
  getQuestionFullForAdmin,
  recordAuditLog,
} from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { questions } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError, ValidationError } from "@/lib/utils/errors";

const statusSchema = z.object({
  status: z.enum(CONTENT_STATUSES),
  note: z.string().trim().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = statusSchema.parse(body);

    const existing = await getQuestionFullForAdmin(id);
    if (!existing) {
      throw new NotFoundError("Soal tidak ditemukan.");
    }

    if (parsed.status === "published") {
      if (existing.options.length < 2 || !existing.explanation) {
        throw new ValidationError(
          "Soal harus memiliki minimal 2 opsi dan pembahasan sebelum dipublikasikan.",
        );
      }
    }

    const now = Date.now();
    await db
      .update(questions)
      .set({
        status: parsed.status,
        updatedBy: actor.id,
        publishedAt:
          parsed.status === "published" ? now : existing.question.publishedAt,
        updatedAt: now,
      })
      .where(and(eq(questions.id, id), isNull(questions.deletedAt)));

    await recordAuditLog({
      actorId: actor.id,
      entityType: "question",
      entityId: id,
      action: "status_transition",
      fromStatus: existing.question.status,
      toStatus: parsed.status,
      metadata: parsed.note ? { note: parsed.note } : undefined,
    });

    return NextResponse.json({
      data: { id, status: parsed.status },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
