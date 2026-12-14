import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
import { PracticeRunner } from "@/features/practice/components/practice-runner";

export default async function PracticePage() {
  const taxonomy = await listCategoriesAndTopics();

  return (
    <PageContainer>
      <PageHeader
        title="Latihan Soal Terarah"
        description="Pilih kategori, topik, tingkat kesulitan, jumlah soal, serta mode pembahasan (langsung atau setelah selesai)."
      />
      <PracticeRunner
        categories={taxonomy.categories}
        topics={taxonomy.topics}
      />
    </PageContainer>
  );
}
