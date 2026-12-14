"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
  ];

  return (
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
  );
}
