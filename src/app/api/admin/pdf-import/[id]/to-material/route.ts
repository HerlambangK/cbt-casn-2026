import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CONTENT_STATUSES, USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  materials,
  materialSections,
  sourceDocuments,
  sourceReferences,
} from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";
import { NotFoundError } from "@/lib/utils/errors";
import { createId, slugify } from "@/lib/utils/id";

const convertSchema = z.object({
  topicId: z.string().min(1),
  title: z.string().trim().min(3).max(180).optional(),
  status: z.enum(CONTENT_STATUSES).default("published"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = convertSchema.parse(body);

    const [doc] = await db
      .select()
      .from(sourceDocuments)
      .where(eq(sourceDocuments.id, id))
      .limit(1);

    if (!doc) {
      throw new NotFoundError("Dokumen PDF tidak ditemukan.");
    }

    let fullText = "";
    try {
      const storage = getStorageProvider();
      const buffer = await storage.getObject(doc.storageKey);
      const { PDFParse } = await import("pdf-parse");
      const parser = new PDFParse({ data: buffer });
      const textRes = await parser.getText();
      await parser.destroy();
      fullText = (textRes.text ?? "").trim();
    } catch {
      fullText = "";
    }

    if (!fullText && doc.extractedTextJson) {
      try {
        const meta = JSON.parse(doc.extractedTextJson) as { preview?: string };
        fullText = meta.preview ?? "";
      } catch {
        fullText = "";
      }
    }

    const now = Date.now();
    const refId = createId();
    const materialId = createId();
    const title = parsed.title || doc.title;
    const slug = `${slugify(title)}-${materialId.slice(0, 6)}`;

    // Split extracted text into readable page/chunk sections
    const pageChunks = fullText
      .split(/--\s*\d+\s+of\s+\d+\s*--/g)
      .map((s) => s.trim())
      .filter((s) => s.length > 30)
      .slice(0, 20);

    const summary =
      fullText.slice(0, 240).replace(/\s+/g, " ") ||
      `Materi pembelajaran yang diekstrak dari ${doc.fileName}.`;

    await db.transaction(async (tx) => {
      await tx.insert(sourceReferences).values({
        id: refId,
        sourceDocumentId: doc.id,
        pageNumber: 1,
        excerpt: summary,
        confidenceNote: `Dikonversi dari ${doc.fileName} (${doc.pageCount} halaman).`,
        needsVerification: doc.needsOcr,
        createdAt: now,
      });

      await tx.insert(materials).values({
        id: materialId,
        topicId: parsed.topicId,
        sourceReferenceId: refId,
        title,
        slug,
        summary,
        content: `Sumber dokumen: ${doc.fileName} (versi ${doc.versionLabel}, ${doc.pageCount} halaman).`,
        status: parsed.status,
        estimatedReadMinutes: Math.max(5, Math.min(60, doc.pageCount * 2)),
        createdBy: actor.id,
        updatedBy: actor.id,
        publishedAt: parsed.status === "published" ? now : null,
        createdAt: now,
        updatedAt: now,
      });

      if (pageChunks.length > 0) {
        await tx.insert(materialSections).values(
          pageChunks.map((chunk, idx) => ({
            id: createId(),
            materialId,
            heading: `Bagian ${idx + 1}`,
            anchorId: `bagian-${idx + 1}`,
            content: chunk.slice(0, 8000),
            orderIndex: idx + 1,
          })),
        );
      }
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "material",
      entityId: materialId,
      action: "convert_pdf_to_material",
      toStatus: parsed.status,
      metadata: { sourceDocumentId: doc.id },
    });

    return NextResponse.json(
      { data: { materialId, slug } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
