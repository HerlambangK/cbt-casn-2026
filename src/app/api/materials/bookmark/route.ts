import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSessionActor } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { bookmarks } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { createId } from "@/lib/utils/id";

const bookmarkSchema = z.object({
  materialId: z.string().min(1),
  progressPercent: z.number().int().min(0).max(100).optional(),
  toggleBookmark: z.boolean().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireSessionActor();
    const body: unknown = await request.json();
    const parsed = bookmarkSchema.parse(body);

    const [existing] = await db
      .select()
      .from(bookmarks)
      .where(
        and(
          eq(bookmarks.userId, actor.id),
          eq(bookmarks.materialId, parsed.materialId),
        ),
      )
      .limit(1);

    const now = Date.now();

    if (parsed.toggleBookmark && existing) {
      await db.delete(bookmarks).where(eq(bookmarks.id, existing.id));
      return NextResponse.json({
        data: { isBookmarked: false, progressPercent: 0 },
      });
    }

    if (existing) {
      const nextProgress =
        parsed.progressPercent ?? existing.lastReadProgressPercent;
      await db
        .update(bookmarks)
        .set({ lastReadProgressPercent: nextProgress, updatedAt: now })
        .where(eq(bookmarks.id, existing.id));
      return NextResponse.json({
        data: { isBookmarked: true, progressPercent: nextProgress },
      });
    }

    const nextProgress = parsed.progressPercent ?? 0;
    await db.insert(bookmarks).values({
      id: createId(),
      userId: actor.id,
      materialId: parsed.materialId,
      lastReadProgressPercent: nextProgress,
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({
      data: { isBookmarked: true, progressPercent: nextProgress },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
