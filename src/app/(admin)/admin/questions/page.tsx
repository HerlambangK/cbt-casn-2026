import { DataTable, type TableColumn } from "@/components/shared/data-table";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { DIFFICULTY_LABELS, type QuestionDifficulty } from "@/constants/enums";
import { listCategoriesAndTopics } from "@/features/materials/repositories/materials-repository";
import { AdminQuestionForm } from "@/features/question-bank/components/admin-question-form";
import { QuestionStatusSelect } from "@/features/question-bank/components/question-status-select";
import { listAdminQuestions } from "@/features/question-bank/repositories/question-bank-repository";

export default async function AdminQuestionsPage() {
  const [rows, taxonomy] = await Promise.all([
    listAdminQuestions(),
    listCategoriesAndTopics(),
  ]);

  type Row = (typeof rows)[number];

  const columns: TableColumn<Row>[] = [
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
    <PageContainer>
      <PageHeader
        title="Bank Soal CASN"
        description="Kelola soal, tingkat kesulitan, kunci jawaban, pembahasan, dan workflow status publikasi."
      />

      <AdminQuestionForm topics={taxonomy.topics} />

      <DataTable
        caption="Daftar soal pada bank soal"
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        emptyTitle="Bank soal masih kosong"
        emptyDescription="Tambahkan soal pertama melalui formulir di atas."
      />
    </PageContainer>
  );
}
