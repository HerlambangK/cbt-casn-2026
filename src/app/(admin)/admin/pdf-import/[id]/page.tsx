import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
import { ConvertPdfToMaterialForm } from "@/features/pdf-import/components/convert-pdf-form";
import { db } from "@/lib/db/client";
import { sourceDocuments } from "@/lib/db/schema";

export default async function PdfDocumentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [[doc], taxonomy] = await Promise.all([
    db.select().from(sourceDocuments).where(eq(sourceDocuments.id, id)).limit(1),
    listCategoriesAndTopics(),
  ]);

  if (!doc) notFound();

  let previewText = "";
  if (doc.extractedTextJson) {
    try {
      const parsed = JSON.parse(doc.extractedTextJson) as { preview?: string };
      previewText = parsed.preview ?? "";
    } catch {
      previewText = "";
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title={doc.title}
        description={`${doc.fileName} · Versi ${doc.versionLabel} · ${doc.pageCount} halaman`}
        actions={
          <div className="flex gap-2">
            <a
              href={`/api/admin/pdf-import/${doc.id}/file`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="outline" size="sm">
                Buka PDF Asli
              </Button>
            </a>
            <Link href="/admin/pdf-import">
              <Button variant="ghost" size="sm">
                Kembali
              </Button>
            </Link>
          </div>
        }
      />

      <ConvertPdfToMaterialForm
        docId={doc.id}
        defaultTitle={doc.title}
        topics={taxonomy.topics}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Pratinjau Dokumen PDF</CardTitle>
              <Badge variant={doc.needsOcr ? "warning" : "success"}>
                {doc.needsOcr ? "Perlu OCR" : "Teks Tersedia"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <iframe
              title={`Pratinjau ${doc.title}`}
              src={`/api/admin/pdf-import/${doc.id}/file`}
              className="h-[520px] w-full rounded-md border border-slate-200"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hasil Ekstraksi Teks</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
              {previewText || "Belum ada pratinjau teks tersimpan."}
            </pre>
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
