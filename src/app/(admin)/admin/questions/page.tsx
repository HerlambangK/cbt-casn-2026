import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
import { AdminBulkImportCard } from "@/features/question-bank/components/admin-bulk-import-card";
import { AdminQuestionForm } from "@/features/question-bank/components/admin-question-form";
import { AdminQuestionsTable } from "@/features/question-bank/components/admin-questions-table";
import { listAdminQuestions } from "@/features/question-bank/repositories/question-bank-repository";

export default async function AdminQuestionsPage() {
  const [rows, taxonomy] = await Promise.all([
    listAdminQuestions(),
    listCategoriesAndTopics(),
  ]);

  return (
    <PageContainer>
      <PageHeader
        title="Bank Soal CASN"
        description="Kelola soal, tingkat kesulitan, kunci jawaban, pembahasan, import/export massal, publikasi, dan bulk delete."
      />
      <AdminQuestionForm topics={taxonomy.topics} />
      <AdminBulkImportCard />
      <AdminQuestionsTable rows={rows} />
    </PageContainer>
  );
}
