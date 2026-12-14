import { desc, eq, isNull } from "drizzle-orm";
import { DataTable, type TableColumn } from "@/components/shared/data-table";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
import { AdminMaterialForm } from "@/features/materials/components/admin-material-form";
import { db } from "@/lib/db/client";
import { materials, topics } from "@/lib/db/schema";

export default async function AdminMaterialsPage() {
  const [rows, taxonomy] = await Promise.all([
    db
      .select({
        id: materials.id,
        title: materials.title,
        slug: materials.slug,
        status: materials.status,
        estimatedReadMinutes: materials.estimatedReadMinutes,
        topicName: topics.name,
      })
      .from(materials)
      .innerJoin(topics, eq(materials.topicId, topics.id))
      .where(isNull(materials.deletedAt))
      .orderBy(desc(materials.updatedAt))
      .limit(100),
    listCategoriesAndTopics(),
  ]);

  type Row = (typeof rows)[number];
  const columns: TableColumn<Row>[] = [
    {
      key: "title",
      header: "Judul Materi",
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.title}</p>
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
    <PageContainer>
      <PageHeader
        title="Manajemen Materi Belajar"
        description="Buat dan kelola artikel pembelajaran terstruktur per topik."
      />
      <AdminMaterialForm topics={taxonomy.topics} />
      <DataTable
        caption="Daftar materi pembelajaran"
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
      />
    </PageContainer>
  );
}
