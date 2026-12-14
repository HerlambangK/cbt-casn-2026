import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { GuestLoginButton } from "@/features/auth/components/guest-login-button";
import { getOptionalSessionActor } from "@/lib/auth/guards";

export default async function HomePage() {
  const actor = await getOptionalSessionActor();
  if (actor) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-900">
          Persiapan Seleksi CASN 2026
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
          CBT CASN Learning &amp; Examination Platform
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          Platform pembelajaran terstruktur, bank soal TWK/TIU/TKP, latihan
          adaptif per topik, serta simulasi Computer Based Test (CBT) dengan
          timer tervalidasi server dan analisis waktu per soal.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login">
            <Button size="lg">Masuk ke Platform</Button>
          </Link>
          <GuestLoginButton size="lg" variant="secondary" />
          <Link href="/register">
            <Button variant="outline" size="lg">
              Daftar Akun Peserta
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
