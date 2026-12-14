import { Clock, ShieldAlert } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { StartExamButton } from "@/features/cbt/components/start-exam-button";
import { listPublishedExamPackages } from "@/features/cbt/repositories/cbt-repository";

export default async function CbtLobbyPage() {
  const packages = await listPublishedExamPackages();

  return (
    <PageContainer>
      <PageHeader
        title="Simulasi CBT CASN 2026"
        description="Pilih paket simulasi ujian. Timer divalidasi oleh server dan jawaban tersimpan otomatis."
      />

      <Card className="border-blue-200 bg-blue-50/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-950">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            Instruksi Simulasi CBT
          </CardTitle>
          <CardDescription className="text-blue-900">
            1. Waktu berjalan berdasarkan server deadline. Refresh browser
            tidak mereset waktu maupun jawaban Anda. 2. Gunakan tombol Ragu-ragu
            untuk menandai soal yang ingin ditinjau ulang. 3. Ujian akan
            dikumpulkan otomatis apabila waktu habis.
          </CardDescription>
        </CardHeader>
      </Card>

      {packages.length === 0 ? (
        <EmptyState
          title="Belum ada paket ujian tersedia"
          description="Admin belum memublikasikan paket simulasi CBT."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {packages.map((pkg) => (
            <Card key={pkg.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center gap-2">
                  {pkg.isDefaultCasn ? (
                    <Badge>Standar CASN (TWK/TIU +5, TKP 1–5)</Badge>
                  ) : (
                    <Badge variant="outline">Konfigurasi Khusus</Badge>
                  )}
                </div>
                <CardTitle className="mt-2 text-lg">{pkg.title}</CardTitle>
                <CardDescription>
                  {pkg.description ?? "Simulasi ujian berbasis komputer."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-2">
                <span className="flex items-center gap-1.5 text-sm text-slate-600">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  {Math.round(pkg.durationSeconds / 60)} menit
                </span>
                <StartExamButton examPackageId={pkg.id} />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
