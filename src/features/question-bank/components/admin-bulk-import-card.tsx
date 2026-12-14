"use client";

import { Download, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";

interface PreviewReport {
  dryRun: boolean;
  validCount?: number;
  importedCount?: number;
  duplicateCount: number;
  errorCount: number;
  errors: Array<{ index: number; reason: string }>;
  preview?: Array<{ topicSlug: string; difficulty: string; stem: string }>;
}

export function AdminBulkImportCard() {
  const router = useRouter();
  const [jsonText, setJsonText] = useState("");
  const [report, setReport] = useState<PreviewReport | null>(null);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function runBulkImport(dryRun: boolean) {
    setErrorMsg(null);
    let parsedItems: unknown;
    try {
      parsedItems = JSON.parse(jsonText);
    } catch {
      setErrorMsg("JSON tidak valid. Pastikan format berupa array objek soal.");
      return;
    }

    if (!Array.isArray(parsedItems)) {
      setErrorMsg("Data JSON harus berupa array [].");
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/admin/questions/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun, items: parsedItems }),
      });

      const json = (await res.json().catch(() => null)) as
        | { data?: PreviewReport; error?: { message?: string } }
        | null;

      if (!res.ok || !json?.data) {
        setErrorMsg(json?.error?.message ?? "Gagal memproses import.");
        return;
      }

      setReport(json.data);
      if (!dryRun) {
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Import / Export Massal Bank Soal (JSON)</CardTitle>
          <CardDescription>
            Validasi skema, deteksi soal duplikat, dan pratinjau sebelum impor
            sebagai draft.
          </CardDescription>
        </div>
        <a href="/api/admin/questions/export" download>
          <Button type="button" variant="outline" size="sm">
            <Download className="h-4 w-4" aria-hidden="true" />
            Export JSON
          </Button>
        </a>
      </CardHeader>
      <CardContent className="space-y-3">
        {errorMsg ? (
          <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {errorMsg}
          </div>
        ) : null}

        <Textarea
          aria-label="Payload JSON Import Soal"
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='[{"topicSlug":"konsensus-kebangsaan","difficulty":"hard","stem":"...","options":[{"label":"A","content":"...","isCorrect":true,"scoreWeight":5},{"label":"B","content":"...","isCorrect":false,"scoreWeight":0}],"explanation":"..."}]'
          className="font-mono text-xs"
        />

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending || !jsonText.trim()}
            onClick={() => void runBulkImport(true)}
          >
            Preview &amp; Cek Duplikat
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={pending || !jsonText.trim()}
            onClick={() => void runBulkImport(false)}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import Valid sebagai Draft
          </Button>
        </div>

        {report ? (
          <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-900">
              {report.dryRun
                ? `Hasil Preview: ${report.validCount ?? 0} valid`
                : `Berhasil Diimpor: ${report.importedCount ?? 0} soal`}{" "}
              · Duplikat: {report.duplicateCount} · Gagal/Error: {report.errorCount}
            </p>
            {report.errors.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-red-700">
                {report.errors.map((err, i) => (
                  <li key={i}>
                    Baris #{err.index}: {err.reason}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
