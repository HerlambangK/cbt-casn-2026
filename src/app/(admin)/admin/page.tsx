import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIFFICULTY_LABELS, type QuestionDifficulty } from "@/constants/enums";
import { getAdminDashboardStats } from "@/features/dashboard/repositories/dashboard-repository";

export default async function AdminDashboardPage() {
  const stats = await getAdminDashboardStats();

  return (
    <PageContainer>
      <PageHeader
        title="Admin Dashboard"
        description="Statistik aktual pengguna, materi, bank soal, dan aktivitas simulasi CBT."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Pengguna</CardTitle>
            <p className="text-2xl font-bold text-slate-900">{stats.totalUsers}</p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Materi</CardTitle>
            <p className="text-2xl font-bold text-slate-900">{stats.totalMaterials}</p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Soal</CardTitle>
            <p className="text-2xl font-bold text-slate-900">{stats.totalQuestions}</p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Sesi CBT</CardTitle>
            <p className="text-2xl font-bold text-blue-900">{stats.totalExamSessions}</p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Distribusi Tingkat Kesulitan Soal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {stats.difficultyDistribution.map((row) => (
              <div
                key={row.difficulty}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <span>
                  {DIFFICULTY_LABELS[row.difficulty as QuestionDifficulty] ??
                    row.difficulty}
                </span>
                <Badge variant="secondary">{row.total} soal</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Status Review Konten Soal</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {stats.contentReviewStatus.map((row) => (
              <div
                key={row.status}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <span className="capitalize">{row.status}</span>
                <Badge variant="outline">{row.total} soal</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
