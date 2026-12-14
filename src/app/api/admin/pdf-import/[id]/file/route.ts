import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { USER_ROLES } from "@/constants/enums";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { sourceDocuments } from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const { id } = await context.params;

    const [doc] = await db
      .select()
      .from(sourceDocuments)
      .where(eq(sourceDocuments.id, id))
      .limit(1);

    if (!doc) {
      throw new NotFoundError("Dokumen PDF tidak ditemukan.");
    }

    const storage = getStorageProvider();
    const buffer = await storage.getObject(doc.storageKey);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${encodeURIComponent(doc.fileName)}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
