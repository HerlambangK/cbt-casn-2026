"use client";

import { AdminBulkTable, type BulkColumn } from "@/components/shared/admin-bulk-table";
import { Badge } from "@/components/ui/badge";

export interface AdminExamPackageRow {
  id: string;
  title: string;
  slug: string;
  durationSeconds: number;
  status: string;
  isDefaultCasn: boolean;
}

export function AdminExamPackagesTable({
  rows,
}: {
  rows: AdminExamPackageRow[];
}) {
  const columns: BulkColumn<AdminExamPackageRow>[] = [
    {
      key: "title",
      header: "Nama Paket",
      render: (r) => <span className="font-medium text-slate-900">{r.title}</span>,
    },
    {
      key: "duration",
      header: "Durasi",
      render: (r) => <span>{Math.round(r.durationSeconds / 60)} menit</span>,
    },
    {
      key: "scoring",
      header: "Skema Nilai",
      render: (r) => (
        <Badge variant="outline">
          {r.isDefaultCasn ? "Default CASN (TWK/TIU +5, TKP 1–5)" : "Custom"}
        </Badge>
      ),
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
      entity="exam_packages"
      caption="Daftar paket ujian CBT"
      columns={columns}
      rows={rows}
      getRowId={(r) => r.id}
    />
  );
}
