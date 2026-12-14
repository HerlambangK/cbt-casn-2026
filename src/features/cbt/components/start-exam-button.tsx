"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function StartExamButton({ examPackageId }: { examPackageId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    setLoading(true);
    try {
      const res = await fetch("/api/cbt/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examPackageId }),
      });
      if (res.ok) {
        const json = (await res.json()) as { data: { sessionId: string } };
        router.push(`/cbt/${json.data.sessionId}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={() => void handleStart()} disabled={loading}>
      {loading ? "Menyiapkan Ujian..." : "Mulai Simulasi CBT"}
    </Button>
  );
}
