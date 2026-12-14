import { NextResponse } from "next/server";
import { z } from "zod";
import { USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { topics } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { createId, slugify } from "@/lib/utils/id";

const createTopicSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = createTopicSchema.parse(body);

    const id = createId();
    const now = Date.now();
    const slug = `${slugify(parsed.name)}-${id.slice(0, 5)}`;

    await db.insert(topics).values({
      id,
      categoryId: parsed.categoryId,
      name: parsed.name,
      slug,
      description: parsed.description ?? null,
      orderIndex: 99,
      createdAt: now,
      updatedAt: now,
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "topic",
      entityId: id,
      action: "create",
      metadata: { name: parsed.name },
    });

    return NextResponse.json({ data: { id, slug } }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
