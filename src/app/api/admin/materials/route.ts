import { desc, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CONTENT_STATUSES, USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { materials, materialSections, topics } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { createId, slugify } from "@/lib/utils/id";

const createMaterialSchema = z.object({
  topicId: z.string().min(1),
  title: z.string().trim().min(5).max(180),
  summary: z.string().trim().optional(),
  content: z.string().trim().min(20),
  estimatedReadMinutes: z.number().int().min(1).max(120).default(5),
  status: z.enum(CONTENT_STATUSES).default("draft"),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(2),
        content: z.string().trim().min(5),
      }),
    )
    .optional(),
});

export async function GET(): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const rows = await db
      .select({
        id: materials.id,
        title: materials.title,
        slug: materials.slug,
        status: materials.status,
        estimatedReadMinutes: materials.estimatedReadMinutes,
        topicName: topics.name,
        updatedAt: materials.updatedAt,
      })
      .from(materials)
      .innerJoin(topics, eq(materials.topicId, topics.id))
      .where(isNull(materials.deletedAt))
      .orderBy(desc(materials.updatedAt))
      .limit(100);

    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = createMaterialSchema.parse(body);

    const now = Date.now();
    const materialId = createId();
    const slug = `${slugify(parsed.title)}-${materialId.slice(0, 6)}`;

    await db.transaction(async (tx) => {
      await tx.insert(materials).values({
        id: materialId,
        topicId: parsed.topicId,
        title: parsed.title,
        slug,
        summary: parsed.summary ?? null,
        content: parsed.content,
        status: parsed.status,
        estimatedReadMinutes: parsed.estimatedReadMinutes,
        createdBy: actor.id,
        updatedBy: actor.id,
        publishedAt: parsed.status === "published" ? now : null,
        createdAt: now,
        updatedAt: now,
      });

      if (parsed.sections && parsed.sections.length > 0) {
        await tx.insert(materialSections).values(
          parsed.sections.map((sec, idx) => ({
            id: createId(),
            materialId,
            heading: sec.heading,
            anchorId: slugify(sec.heading) || `section-${idx + 1}`,
            content: sec.content,
            orderIndex: idx + 1,
          })),
        );
      }
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "material",
      entityId: materialId,
      action: "create",
      toStatus: parsed.status,
    });

    return NextResponse.json({ data: { id: materialId, slug } }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
