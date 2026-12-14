"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { REGULATION_STATUSES, REGULATION_STATUS_LABELS } from "@/constants/enums";

export function AdminExamPackageForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(100);
  const [twkCount, setTwkCount] = useState(30);
  const [tiuCount, setTiuCount] = useState(35);
  const [tkpCount, setTkpCount] = useState(45);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [regulationStatus, setRegulationStatus] = useState("official_2026");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/exam-packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          durationMinutes,
          twkCount,
          tiuCount,
          tkpCount,
          shuffleQuestions,
          regulationStatus,
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal membuat paket ujian.");
        return;
      }
      setTitle("");
      setDescription("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Buat Paket Simulasi CAT Baru</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {errorMsg ? (
            <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="pkg-title" className="text-xs font-medium text-slate-700">
                Nama Paket Ujian
              </label>
              <Input
                id="pkg-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Tryout SKD CASN 2026 Seri 2"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="pkg-reg" className="text-xs font-medium text-slate-700">
                Status Acuan Regulasi
              </label>
              <Select
                id="pkg-reg"
                value={regulationStatus}
                onChange={(e) => setRegulationStatus(e.target.value)}
              >
                {REGULATION_STATUSES.map((r) => (
                  <option key={r} value={r}>
                    {REGULATION_STATUS_LABELS[r]}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="pkg-desc" className="text-xs font-medium text-slate-700">
              Deskripsi
            </label>
            <Input
              id="pkg-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkasan komposisi & tujuan simulasi"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1">
              <label htmlFor="pkg-dur" className="text-xs font-medium text-slate-700">
                Durasi (menit)
              </label>
              <Input
                id="pkg-dur"
                type="number"
                min={5}
                max={180}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 100)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="pkg-twk" className="text-xs font-medium text-slate-700">
                Jumlah TWK
              </label>
              <Input
                id="pkg-twk"
                type="number"
                min={0}
                max={100}
                value={twkCount}
                onChange={(e) => setTwkCount(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="pkg-tiu" className="text-xs font-medium text-slate-700">
                Jumlah TIU
              </label>
              <Input
                id="pkg-tiu"
                type="number"
                min={0}
                max={100}
                value={tiuCount}
                onChange={(e) => setTiuCount(Number(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="pkg-tkp" className="text-xs font-medium text-slate-700">
                Jumlah TKP
              </label>
              <Input
                id="pkg-tkp"
                type="number"
                min={0}
                max={100}
                value={tkpCount}
                onChange={(e) => setTkpCount(Number(e.target.value) || 0)}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={shuffleQuestions}
              onChange={(e) => setShuffleQuestions(e.target.checked)}
              className="h-4 w-4 accent-blue-900"
            />
            Acak urutan soal untuk setiap sesi peserta
          </label>

          <Button type="submit" disabled={submitting}>
            {submitting ? "Menyusun Paket..." : "Buat & Publikasikan Paket"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
