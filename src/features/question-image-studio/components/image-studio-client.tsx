"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { MEDIA_TYPES } from "@/constants/enums";

interface MediaItem {
  id: string;
  title: string;
  mediaType: string;
  mimeType: string;
  altText: string;
  isApproved: boolean;
  createdAt: number;
}

export function ImageStudioClient({
  initialItems,
  aiConfigured,
}: {
  initialItems: MediaItem[];
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [altText, setAltText] = useState("");
  const [mediaType, setMediaType] = useState<string>("pattern");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) {
      setErrorMsg("Pilih file SVG, PNG, atau WebP terlebih dahulu.");
      return;
    }
    setErrorMsg(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("altText", altText);
      fd.append("mediaType", mediaType);

      const res = await fetch("/api/admin/image-studio", {
        method: "POST",
        body: fd,
      });

      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal mengunggah gambar.");
        return;
      }

      setTitle("");
      setAltText("");
      setFile(null);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Status AI Image Generation</CardTitle>
            <Badge variant={aiConfigured ? "success" : "warning"}>
              {aiConfigured ? "Provider Aktif" : "Belum Dikonfigurasi"}
            </Badge>
          </div>
          <CardDescription>
            {aiConfigured
              ? "Provider image generation siap digunakan. Setiap gambar AI wajib ditinjau sebelum dipakai pada soal Published."
              : "Variabel IMAGE_GEN_PROVIDER dan IMAGE_GEN_API_KEY belum dikonfigurasi. Gunakan upload manual (SVG direkomendasikan & wajib untuk visual TIU)."}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Upload Aset Gambar Soal</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleUpload(e)} className="space-y-4">
            {errorMsg ? (
              <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label htmlFor="img-title" className="text-xs font-medium text-slate-700">
                  Judul Aset
                </label>
                <Input
                  id="img-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="img-type" className="text-xs font-medium text-slate-700">
                  Jenis Visual
                </label>
                <Select
                  id="img-type"
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value)}
                >
                  {MEDIA_TYPES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <label htmlFor="img-alt" className="text-xs font-medium text-slate-700">
                  Alt Text (Aksesibilitas)
                </label>
                <Input
                  id="img-alt"
                  value={altText}
                  onChange={(e) => setAltText(e.target.value)}
                  placeholder="Deskripsi singkat gambar"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="img-file" className="text-xs font-medium text-slate-700">
                File Gambar (SVG / PNG / WebP, maks 2 MB)
              </label>
              <Input
                id="img-file"
                type="file"
                accept=".svg,image/svg+xml,image/png,image/webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                required
              />
            </div>

            <Button type="submit" disabled={uploading}>
              {uploading ? "Mengunggah..." : "Upload Aset"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {initialItems.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="truncate">{item.title}</CardTitle>
                <Badge variant="outline">{item.mimeType}</Badge>
              </div>
              <CardDescription>{item.mediaType}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex h-40 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/media/${item.id}`}
                  alt={item.altText}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <p className="text-xs text-slate-500">Alt: {item.altText}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
