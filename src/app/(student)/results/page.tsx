import Link from "next/link";
import { DataTable, type TableColumn } from "@/components/shared/data-table";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listUserExamResults } from "@/features/cbt/repositories/cbt-repository";
import { requirePageSession } from "@/lib/auth/guards";

export default async function ResultsHistoryPage() {
  const actor = await requirePageSession();
  const rows = await listUserExamResults(actor.id);

  type Row = (typeof rows)[number];

  const columns: TableColumn<Row>[] = [
    {
      key: "packageTitle",
      header: "Paket Ujian",
      render: (r) => <span className="font-medium text-slate-900">{r.packageTitle}</span>,
    },
    {
      key: "score",
      header: "Nilai",
      render: (r) => (
        <span className="font-semibold text-blue-900">
          {r.totalScore} / {r.maxPossibleScore}
        </span>
      ),
    },
    {
      key: "accuracy",
      header: "Akurasi",
      render: (r) => <Badge variant="secondary">{r.accuracyPercent}%</Badge>,
    },
    {
      key: "duration",
      header: "Durasi",
      render: (r) => <span>{Math.round(r.totalDurationSeconds / 60)} mnt</span>,
    },
    {
      key: "action",
      header: "Aksi",
      render: (r) => (
        <Link href={`/results/${r.examSessionId}`}>
          <Button size="sm" variant="outline">
            Lihat Pembahasan
          </Button>
        </Link>
      ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Riwayat & Hasil Simulasi CBT"
        description="Analisis nilai akhir, akurasi, dan pembahasan setiap simulasi yang telah diselesaikan."
      />
      <DataTable
        caption="Riwayat hasil simulasi CBT"
        columns={columns}
        rows={rows}
        getRowKey={(r) => r.id}
        emptyTitle="Belum ada riwayat CBT"
        emptyDescription="Ikuti simulasi CBT terlebih dahulu untuk melihat hasil dan pembahasan."
      />
    </PageContainer>
  );
}
