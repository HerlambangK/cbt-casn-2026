import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireSessionActor } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { questionMedia } from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireSessionActor();
    const { id } = await context.params;

    const [media] = await db
      .select()
      .from(questionMedia)
      .where(eq(questionMedia.id, id))
      .limit(1);

    if (!media) {
      throw new NotFoundError("Media tidak ditemukan.");
    }

    const storage = getStorageProvider();
    const buffer = await storage.getObject(media.storageKey);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
