"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { CONTENT_STATUSES } from "@/constants/enums";

export function ConvertPdfToMaterialForm({
  docId,
  defaultTitle,
  topics,
}: {
  docId: string;
  defaultTitle: string;
  topics: Array<{ id: string; name: string }>;
}) {
  const [title, setTitle] = useState(defaultTitle);
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [status, setStatus] = useState("published");
  const [converting, setConverting] = useState(false);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleConvert(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setConverting(true);
    try {
      const res = await fetch(`/api/admin/pdf-import/${docId}/to-material`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, topicId, status }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal mengonversi PDF ke materi.");
        return;
      }
      const json = (await res.json()) as { data: { slug: string } };
      setCreatedSlug(json.data.slug);
    } finally {
      setConverting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Jadikan PDF sebagai Materi Pembelajaran</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleConvert(e)} className="space-y-4">
          {errorMsg ? (
            <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          {createdSlug ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
              <span>PDF berhasil dijadikan materi pembelajaran!</span>
              <Link href={`/materials/${createdSlug}`}>
                <Button size="sm">Lihat Materi Sekarang</Button>
              </Link>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="conv-title" className="text-xs font-medium text-slate-700">
                Judul Materi
              </label>
              <Input
                id="conv-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="conv-topic" className="text-xs font-medium text-slate-700">
                Topik
              </label>
              <Select
                id="conv-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label htmlFor="conv-status" className="text-xs font-medium text-slate-700">
                Status Publikasi
              </label>
              <Select
                id="conv-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                {CONTENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Button type="submit" disabled={converting}>
            {converting ? "Mengonversi..." : "Jadikan Materi Sekarang"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
