import { desc } from "drizzle-orm";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { PdfImportClient } from "@/features/pdf-import/components/pdf-import-client";
import { db } from "@/lib/db/client";
import { sourceDocuments } from "@/lib/db/schema";

export default async function AdminPdfImportPage() {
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

  return (
    <PageContainer>
      <PageHeader
        title="PDF Learning & Question Import"
        description="Unggah dokumen PDF sumber secara privat. Sistem mengekstrak teks, mencatat halaman referensi, dan menandai dokumen yang membutuhkan OCR/verifikasi manual."
      />
      <PdfImportClient initialDocs={docs} />
    </PageContainer>
  );
}
