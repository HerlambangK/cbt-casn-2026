"use client";

import { Eye } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { AdminBulkTable, type BulkColumn } from "@/components/shared/admin-bulk-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DIFFICULTY_LABELS, type QuestionDifficulty } from "@/constants/enums";
import { QuestionStatusSelect } from "./question-status-select";

export interface AdminQuestionRow {
  id: string;
  stem: string;
  questionType: string;
  difficulty: string;
  status: string;
  estimatedSeconds: number;
  isOftenTested: boolean;
  topicName: string;
  categoryName: string;
  subtestType: string | null;
}

export function AdminQuestionsTable({ rows }: { rows: AdminQuestionRow[] }) {
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);
  const [previewRow, setPreviewRow] = useState<AdminQuestionRow | null>(null);
  const previewDialogRef = useRef<HTMLDialogElement>(null);
  const previewTitleId = useId();

  useEffect(() => {
    const dlg = previewDialogRef.current;
    if (!dlg) return;
    if (previewRow && !dlg.open) dlg.showModal();
    else if (!previewRow && dlg.open) dlg.close();
  }, [previewRow]);

  async function handlePublishAllDrafts() {
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/publish-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "questions" }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPublishing(false);
    }
  }

  const columns: BulkColumn<AdminQuestionRow>[] = [
    {
      key: "stem",
      header: "Pertanyaan",
      render: (r) => (
        <div className="max-w-md">
          <p className="line-clamp-2 font-medium text-slate-900">{r.stem}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {r.subtestType ?? "-"} · {r.topicName}
          </p>
        </div>
      ),
    },
    {
      key: "difficulty",
      header: "Kesulitan",
      render: (r) => (
        <Badge variant="outline">
          {DIFFICULTY_LABELS[r.difficulty as QuestionDifficulty] ?? r.difficulty}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Workflow Status",
      render: (r) => (
        <QuestionStatusSelect questionId={r.id} currentStatus={r.status} />
      ),
    },
    {
      key: "preview",
      header: "Preview",
      render: (r) => (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => setPreviewRow(r)}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          Lihat
        </Button>
      ),
    },
  ];

  return (
    <>
      <AdminBulkTable
        entity="questions"
        caption="Daftar soal pada bank soal"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        emptyTitle="Bank soal masih kosong"
        emptyDescription="Tambahkan soal pertama melalui formulir di atas."
        extraBulkActions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={publishing}
            onClick={() => void handlePublishAllDrafts()}
          >
            {publishing ? "Memublikasikan..." : "Publikasikan Semua Draft"}
          </Button>
        }
      />

      <dialog
        ref={previewDialogRef}
        aria-labelledby={previewTitleId}
        onCancel={(e) => {
          e.preventDefault();
          setPreviewRow(null);
        }}
        className="m-auto w-[min(92vw,36rem)] rounded-lg border border-slate-200 bg-white p-6 text-slate-900 shadow-xl"
      >
        <h1 id={previewTitleId} className="text-base font-bold text-slate-900">
          Pratinjau Soal ({previewRow?.subtestType ?? "CASN"} · {previewRow?.topicName})
        </h1>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-800">
          {previewRow?.stem}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <Badge variant="outline">
            {previewRow
              ? (DIFFICULTY_LABELS[previewRow.difficulty as QuestionDifficulty] ??
                  previewRow.difficulty)
              : ""}
          </Badge>
          <Button type="button" size="sm" onClick={() => setPreviewRow(null)}>
            Tutup
          </Button>
        </div>
      </dialog>
    </>
  );
}
