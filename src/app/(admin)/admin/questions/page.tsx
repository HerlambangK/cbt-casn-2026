import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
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
        description="Kelola soal, tingkat kesulitan, kunci jawaban, pembahasan, publikasi massal, dan bulk delete."
      />
      <AdminQuestionForm topics={taxonomy.topics} />
      <AdminQuestionsTable rows={rows} />
    </PageContainer>
  );
}
