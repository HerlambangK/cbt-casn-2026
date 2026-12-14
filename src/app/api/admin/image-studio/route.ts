import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { isImageGenerationConfigured } from "@/config/env";
import { MEDIA_TYPES, USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { questionMedia } from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";
import { ValidationError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";
import { sanitizeSvgContent } from "@/lib/utils/svg-sanitizer";

const ALLOWED_IMAGE_MIMES = new Set([
  "image/svg+xml",
  "image/png",
  "image/webp",
]);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

export async function GET(): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const items = await db
      .select()
      .from(questionMedia)
      .orderBy(desc(questionMedia.createdAt))
      .limit(50);

    return NextResponse.json({
      data: {
        items,
        aiGenerationConfigured: isImageGenerationConfigured(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const formData = await request.formData();

    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const altText = String(formData.get("altText") ?? "").trim();
    const mediaType = String(formData.get("mediaType") ?? "illustration");
    const questionIdRaw = String(formData.get("questionId") ?? "").trim();

    if (!(file instanceof File)) {
      throw new ValidationError("File gambar wajib diunggah.");
    }
    if (!title || !altText) {
      throw new ValidationError("Judul dan Alt Text gambar wajib diisi.");
    }
    if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
      throw new ValidationError(
        "Format gambar harus SVG (wajib untuk TIU), PNG, atau WebP.",
      );
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new ValidationError("Ukuran gambar maksimal 2 MB.");
    }

    const validMediaType = (MEDIA_TYPES as readonly string[]).includes(mediaType)
      ? mediaType
      : "illustration";

    let buffer: Buffer = Buffer.from(await file.arrayBuffer());
    if (file.type === "image/svg+xml") {
      const sanitized = sanitizeSvgContent(buffer.toString("utf-8"));
      buffer = Buffer.from(sanitized, "utf-8");
    }

    const storage = getStorageProvider();
    const stored = await storage.putObject({
      folder: "question-media",
      fileName: file.name,
      buffer,
    });

    const mediaId = createId();
    const now = Date.now();

    await db.insert(questionMedia).values({
      id: mediaId,
      questionId: questionIdRaw || null,
      mediaType: validMediaType,
      title,
      storageKey: stored.storageKey,
      mimeType: file.type,
      altText,
      isAiGenerated: false,
      isApproved: true,
      uploadedBy: actor.id,
      createdAt: now,
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "question_media",
      entityId: mediaId,
      action: "upload",
      metadata: { mimeType: file.type, mediaType: validMediaType },
    });

    return NextResponse.json(
      { data: { id: mediaId, storageKey: stored.storageKey } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
