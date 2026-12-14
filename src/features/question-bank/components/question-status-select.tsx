"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Select } from "@/components/ui/input";
import { CONTENT_STATUSES } from "@/constants/enums";

export function QuestionStatusSelect({
  questionId,
  currentStatus,
}: {
  questionId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [pending, setPending] = useState(false);

  async function handleChange(nextStatus: string) {
    setStatus(nextStatus);
    setPending(true);
    try {
      const res = await fetch(`/api/admin/questions/${questionId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        setStatus(currentStatus);
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Select
      aria-label={`Status soal ${questionId}`}
      value={status}
      disabled={pending}
      onChange={(e) => void handleChange(e.target.value)}
      className="h-8 w-32 text-xs"
    >
      {CONTENT_STATUSES.map((s) => (
        <option key={s} value={s}>
          {s}
        </option>
      ))}
    </Select>
  );
}
