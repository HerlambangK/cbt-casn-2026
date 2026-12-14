import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStudentDashboardStats } from "@/features/dashboard/repositories/dashboard-repository";
import { requirePageSession } from "@/lib/auth/guards";

export default async function StudentDashboardPage() {
  const actor = await requirePageSession();
  const stats = await getStudentDashboardStats(actor.id);

  return (
    <PageContainer>
      <PageHeader
        title={`Selamat Belajar, ${actor.name}`}
        description="Ringkasan progres pembelajaran, akurasi jawaban, dan riwayat simulasi CBT Anda."
        actions={
          <div className="flex gap-2">
            <Link href="/practice">
              <Button variant="outline">Latihan Soal</Button>
            </Link>
            <Link href="/cbt">
              <Button>Mulai Simulasi CBT</Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Latihan Selesai</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {stats.totalPracticeSessions}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Soal Dikerjakan</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {stats.totalAnsweredQuestions}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Rata-rata Nilai CBT</CardTitle>
            <p className="text-2xl font-bold text-blue-900">
              {stats.averageExamScore}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Akurasi Jawaban</CardTitle>
            <p className="text-2xl font-bold text-emerald-700">
              {stats.averageAccuracyPercent}%
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Waktu Belajar</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {stats.totalStudyMinutes} menit
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Progress Materi</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {stats.materialsCompleted} / {stats.materialsTotal}
            </p>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Riwayat CBT Terbaru</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentExams.length === 0 ? (
              <p className="text-sm text-slate-600">
                Belum ada simulasi CBT yang diselesaikan.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.recentExams.map((exam) => (
                  <div
                    key={exam.sessionId}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        Skor {exam.totalScore} / {exam.maxPossibleScore}
                      </p>
                      <p className="text-xs text-slate-500">
                        Akurasi {exam.accuracyPercent}%
                      </p>
                    </div>
                    <Link href={`/results/${exam.sessionId}`}>
                      <Button size="sm" variant="outline">
                        Pembahasan
                      </Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Rekomendasi Materi Dipelajari</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recommendedMaterials.length === 0 ? (
              <p className="text-sm text-slate-600">
                Belum ada materi yang dipublikasikan.
              </p>
            ) : (
              <div className="space-y-3">
                {stats.recommendedMaterials.map((mat) => (
                  <div
                    key={mat.id}
                    className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
                  >
                    <span className="text-sm font-medium text-slate-800">
                      {mat.title}
                    </span>
                    <Link href={`/materials/${mat.slug}`}>
                      <Badge>Baca</Badge>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </PageContainer>
  );
}
