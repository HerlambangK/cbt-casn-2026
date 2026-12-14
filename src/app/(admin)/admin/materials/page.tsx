import { desc, eq, isNull } from "drizzle-orm";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { AdminMaterialForm } from "@/features/materials/components/admin-material-form";
import { AdminMaterialsTable } from "@/features/materials/components/admin-materials-table";
import { AdminTopicForm } from "@/features/materials/components/admin-topic-form";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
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
      .limit(200),
    listCategoriesAndTopics(),
  ]);

  return (
    <PageContainer>
      <PageHeader
        title="Manajemen Materi Belajar"
        description="Buat, kelola, publikasikan, atau hapus massal artikel pembelajaran terstruktur."
      />
      <AdminTopicForm categories={taxonomy.categories} />
      <AdminMaterialForm topics={taxonomy.topics} />
      <AdminMaterialsTable rows={rows} />
    </PageContainer>
  );
}
