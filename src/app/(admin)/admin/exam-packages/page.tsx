import { desc, isNull } from "drizzle-orm";
import { DataTable, type TableColumn } from "@/components/shared/data-table";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db/client";
import { examPackages } from "@/lib/db/schema";

export default async function AdminExamPackagesPage() {
  const rows = await db
    .select({
      id: examPackages.id,
      title: examPackages.title,
      slug: examPackages.slug,
      durationSeconds: examPackages.durationSeconds,
      status: examPackages.status,
      isDefaultCasn: examPackages.isDefaultCasn,
    })
    .from(examPackages)
    .where(isNull(examPackages.deletedAt))
    .orderBy(desc(examPackages.createdAt));

  type Row = (typeof rows)[number];
  const columns: TableColumn<Row>[] = [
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
    <PageContainer>
      <PageHeader
        title="Paket Ujian CBT"
        description="Daftar paket simulasi CBT dan konfigurasi penilaian CASN."
      />
      <DataTable
        caption="Daftar paket ujian CBT"
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
      />
    </PageContainer>
  );
}
