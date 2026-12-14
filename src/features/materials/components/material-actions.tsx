"use client";

import { Bookmark, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function MaterialActions({
  materialId,
  initialBookmarked,
  initialProgress,
}: {
  materialId: string;
  initialBookmarked: boolean;
  initialProgress: number;
}) {
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [progress, setProgress] = useState(initialProgress);
  const [saving, setSaving] = useState(false);

  async function handleToggleBookmark() {
    setSaving(true);
    try {
      const res = await fetch("/api/materials/bookmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId, toggleBookmark: true }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          data: { isBookmarked: boolean; progressPercent: number };
        };
        setBookmarked(json.data.isBookmarked);
        setProgress(json.data.progressPercent);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleMarkComplete() {
    setSaving(true);
    try {
      const res = await fetch("/api/materials/bookmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId, progressPercent: 100 }),
      });
      if (res.ok) {
        setBookmarked(true);
        setProgress(100);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant={bookmarked ? "secondary" : "outline"}
        size="sm"
        disabled={saving}
        onClick={() => void handleToggleBookmark()}
      >
        <Bookmark className="h-4 w-4" aria-hidden="true" />
        {bookmarked ? "Tersimpan" : "Bookmark"}
      </Button>
      <Button
        variant={progress === 100 ? "secondary" : "default"}
        size="sm"
        disabled={saving || progress === 100}
        onClick={() => void handleMarkComplete()}
      >
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        {progress === 100 ? "Selesai Dibaca" : "Tandai Selesai"}
      </Button>
    </div>
  );
}
