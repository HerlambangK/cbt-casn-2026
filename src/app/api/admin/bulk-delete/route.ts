import { inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  examPackages,
  materials,
  questionMedia,
  questions,
  sourceDocuments,
} from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";

const bulkDeleteSchema = z.object({
  entity: z.enum([
    "questions",
    "materials",
    "exam_packages",
    "source_documents",
    "question_media",
  ]),
  ids: z.array(z.string().min(1)).min(1).max(500),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = bulkDeleteSchema.parse(body);
    const now = Date.now();

    if (parsed.entity === "questions") {
      await db
        .update(questions)
        .set({ deletedAt: now, updatedAt: now, updatedBy: actor.id })
        .where(inArray(questions.id, parsed.ids));
    } else if (parsed.entity === "materials") {
      await db
        .update(materials)
        .set({ deletedAt: now, updatedAt: now, updatedBy: actor.id })
        .where(inArray(materials.id, parsed.ids));
    } else if (parsed.entity === "exam_packages") {
      await db
        .update(examPackages)
        .set({ deletedAt: now, updatedAt: now })
        .where(inArray(examPackages.id, parsed.ids));
    } else if (parsed.entity === "source_documents") {
      const docs = await db
        .select({ id: sourceDocuments.id, storageKey: sourceDocuments.storageKey })
        .from(sourceDocuments)
        .where(inArray(sourceDocuments.id, parsed.ids));

      await db
        .delete(sourceDocuments)
        .where(inArray(sourceDocuments.id, parsed.ids));

      const storage = getStorageProvider();
      for (const d of docs) {
        await storage.deleteObject(d.storageKey).catch(() => undefined);
      }
    } else if (parsed.entity === "question_media") {
      const media = await db
        .select({ id: questionMedia.id, storageKey: questionMedia.storageKey })
        .from(questionMedia)
        .where(inArray(questionMedia.id, parsed.ids));

      await db
        .delete(questionMedia)
        .where(inArray(questionMedia.id, parsed.ids));

      const storage = getStorageProvider();
      for (const m of media) {
        await storage.deleteObject(m.storageKey).catch(() => undefined);
      }
    }

    await recordAuditLog({
      actorId: actor.id,
      entityType: parsed.entity,
      entityId: "bulk",
      action: "bulk_delete",
      metadata: { count: parsed.ids.length, ids: parsed.ids },
    });

    return NextResponse.json({
      data: { deletedCount: parsed.ids.length, entity: parsed.entity },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
