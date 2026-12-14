import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import { sourceDocuments, sourceReferences } from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { handleApiError } from "@/lib/utils/api-response";
import { ValidationError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";

const MAX_PDF_BYTES = 15 * 1024 * 1024; // 15 MB

export async function GET(): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const docs = await db
      .select({
        id: sourceDocuments.id,
        title: sourceDocuments.title,
        fileName: sourceDocuments.fileName,
        versionLabel: sourceDocuments.versionLabel,
        pageCount: sourceDocuments.pageCount,
        needsOcr: sourceDocuments.needsOcr,
        createdAt: sourceDocuments.createdAt,
      })
      .from(sourceDocuments)
      .orderBy(desc(sourceDocuments.createdAt))
      .limit(50);

    return NextResponse.json({ data: docs });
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
    const versionLabel = String(formData.get("versionLabel") ?? "1.0").trim();

    if (!(file instanceof File)) {
      throw new ValidationError("File PDF wajib diunggah.");
    }
    if (file.type !== "application/pdf") {
      throw new ValidationError("Hanya berkas application/pdf yang diizinkan.");
    }
    if (file.size > MAX_PDF_BYTES) {
      throw new ValidationError("Ukuran PDF maksimal 15 MB.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Verify PDF magic header %PDF-
    if (!buffer.subarray(0, 5).toString("ascii").startsWith("%PDF-")) {
      throw new ValidationError("Berkas bukan dokumen PDF yang valid.");
    }

    let pageCount = 1;
    let extractedText = "";
    try {
      const pdfParseModule = await import("pdf-parse");
      const pdfParse = (
        pdfParseModule as unknown as {
          default?: (buf: Buffer) => Promise<{ numpages?: number; text?: string }>;
        }
      ).default;
      if (typeof pdfParse === "function") {
        const parsedPdf = await pdfParse(buffer);
        pageCount = parsedPdf.numpages ?? 1;
        extractedText = (parsedPdf.text ?? "").trim();
      }
    } catch {
      // Fallback if PDF requires OCR or has non-standard encoding
      extractedText = "";
    }

    const needsOcr = extractedText.length < 40;
    const storage = getStorageProvider();
    const stored = await storage.putObject({
      folder: "source-pdfs",
      fileName: file.name,
      buffer,
    });

    const docId = createId();
    const refId = createId();
    const now = Date.now();

    await db.transaction(async (tx) => {
      await tx.insert(sourceDocuments).values({
        id: docId,
        title: title || file.name,
        fileName: file.name,
        storageKey: stored.storageKey,
        mimeType: file.type,
        fileSize: stored.sizeBytes,
        versionLabel: versionLabel || "1.0",
        pageCount,
        needsOcr,
        extractedTextJson: JSON.stringify({
          preview: extractedText.slice(0, 5000),
          needsOcr,
        }),
        uploadedBy: actor.id,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(sourceReferences).values({
        id: refId,
        sourceDocumentId: docId,
        pageNumber: 1,
        excerpt:
          extractedText.slice(0, 400) ||
          "Dokumen memerlukan OCR/verifikasi manual.",
        confidenceNote: needsOcr
          ? "Teks terekstrak minimal; tandai untuk verifikasi OCR manual."
          : "Ekstraksi teks otomatis berhasil.",
        needsVerification: true,
        createdAt: now,
      });
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "source_document",
      entityId: docId,
      action: "upload_pdf",
      metadata: { pageCount, needsOcr },
    });

    return NextResponse.json(
      { data: { id: docId, refId, pageCount, needsOcr } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
