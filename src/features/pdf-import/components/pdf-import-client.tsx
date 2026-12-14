"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminBulkTable, type BulkColumn } from "@/components/shared/admin-bulk-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface SourceDocRow {
  id: string;
  title: string;
  fileName: string;
  versionLabel: string;
  pageCount: number;
  needsOcr: boolean;
  createdAt: number;
}

export function PdfImportClient({
  initialDocs,
}: {
  initialDocs: SourceDocRow[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [versionLabel, setVersionLabel] = useState("1.0");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setErrorMsg("Pilih file PDF terlebih dahulu.");
      return;
    }
    setErrorMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("versionLabel", versionLabel);

      const res = await fetch("/api/admin/pdf-import", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal mengunggah PDF.");
        return;
      }

      setTitle("");
      setFile(null);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  const columns: BulkColumn<SourceDocRow>[] = [
    {
      key: "title",
      header: "Dokumen Sumber",
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
          <p className="text-xs text-slate-500">
            {r.fileName} · v{r.versionLabel}
          </p>
        </div>
      ),
    },
    {
      key: "pages",
      header: "Halaman",
      render: (r) => <span>{r.pageCount} hal</span>,
    },
    {
      key: "ocr",
      header: "Status Ekstraksi",
      render: (r) => (
        <Badge variant={r.needsOcr ? "warning" : "success"}>
          {r.needsOcr ? "Perlu OCR / Verifikasi" : "Teks Terekstrak"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      render: (r) => (
        <Link href={`/admin/pdf-import/${r.id}`}>
          <Button size="sm" variant="outline">
            Lihat / Jadikan Materi
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Upload Dokumen PDF Sumber</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleUpload(e)} className="space-y-4">
            {errorMsg ? (
              <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1 sm:col-span-2">
                <label htmlFor="pdf-title" className="text-xs font-medium text-slate-700">
                  Judul Dokumen Sumber
                </label>
                <Input
                  id="pdf-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Modul Resmi TWK 2026"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pdf-ver" className="text-xs font-medium text-slate-700">
                  Versi Sumber
                </label>
                <Input
                  id="pdf-ver"
                  value={versionLabel}
                  onChange={(e) => setVersionLabel(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="pdf-file" className="text-xs font-medium text-slate-700">
                File PDF (maks 15 MB)
              </label>
              <Input
                id="pdf-file"
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
            </div>

            <Button type="submit" disabled={uploading}>
              {uploading ? "Memproses PDF..." : "Upload & Ekstrak"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <AdminBulkTable
        entity="source_documents"
        caption="Daftar dokumen sumber PDF"
        columns={columns}
        rows={initialDocs}
        getRowId={(r) => r.id}
        emptyTitle="Belum ada dokumen PDF"
        emptyDescription="Unggah dokumen PDF sumber untuk mulai menyusun draft materi atau soal."
      />
    </div>
  );
}
