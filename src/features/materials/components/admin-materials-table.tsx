"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminBulkTable, type BulkColumn } from "@/components/shared/admin-bulk-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface AdminMaterialRow {
  id: string;
  title: string;
  slug: string;
  status: string;
  estimatedReadMinutes: number;
  topicName: string;
}

export function AdminMaterialsTable({ rows }: { rows: AdminMaterialRow[] }) {
  const router = useRouter();
  const [publishing, setPublishing] = useState(false);

  async function handlePublishAllDrafts() {
    setPublishing(true);
    try {
      const res = await fetch("/api/admin/publish-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "materials" }),
      });
      if (res.ok) router.refresh();
    } finally {
      setPublishing(false);
    }
  }

  const columns: BulkColumn<AdminMaterialRow>[] = [
    {
      key: "title",
      header: "Judul Materi",
      render: (r) => (
        <div>
          <Link
            href={`/materials/${r.slug}`}
            className="font-medium text-blue-900 hover:underline"
          >
            {r.title}
          </Link>
          <p className="text-xs text-slate-500">{r.topicName}</p>
        </div>
      ),
    },
    {
      key: "duration",
      header: "Estimasi Baca",
      render: (r) => <span>{r.estimatedReadMinutes} menit</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge variant={r.status === "published" ? "success" : "secondary"}>
          {r.status}
        </Badge>
      ),
    },
  ];

  return (
    <AdminBulkTable
      entity="materials"
      caption="Daftar materi pembelajaran"
      columns={columns}
      rows={rows}
      getRowId={(r) => r.id}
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
