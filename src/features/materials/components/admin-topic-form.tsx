"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";

export function AdminTopicForm({
  categories,
}: {
  categories: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId, name }),
      });
      if (res.ok) {
        setName("");
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tambah Topik / Kompetensi Kurikulum</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3 sm:flex-row">
          <Select
            aria-label="Kategori"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="sm:max-w-xs"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            aria-label="Nama topik"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Penalaran Induktif 2026"
            required
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? "Menambah..." : "Tambah Topik"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
