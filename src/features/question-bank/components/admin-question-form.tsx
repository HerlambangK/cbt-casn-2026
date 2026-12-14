"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import {
  CONTENT_STATUSES,
  DIFFICULTY_LABELS,
  QUESTION_DIFFICULTIES,
} from "@/constants/enums";

interface TopicOption {
  id: string;
  name: string;
}

export function AdminQuestionForm({ topics }: { topics: TopicOption[] }) {
  const router = useRouter();
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [questionType, setQuestionType] = useState<"single_choice" | "weighted_choice">("single_choice");
  const [difficulty, setDifficulty] = useState("medium");
  const [status, setStatus] = useState("draft");
  const [stem, setStem] = useState("");
  const [explanation, setExplanation] = useState("");
  const [optionA, setOptionA] = useState("");
  const [optionB, setOptionB] = useState("");
  const [optionC, setOptionC] = useState("");
  const [optionD, setOptionD] = useState("");
  const [optionE, setOptionE] = useState("");
  const [correctIndex, setCorrectIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    const rawOptions = [
      { label: "A", content: optionA },
      { label: "B", content: optionB },
      { label: "C", content: optionC },
      { label: "D", content: optionD },
      { label: "E", content: optionE },
    ].filter((o) => o.content.trim().length > 0);

    const options = rawOptions.map((o, idx) => ({
      label: o.label,
      content: o.content.trim(),
      isCorrect: idx === correctIndex,
      scoreWeight:
        questionType === "weighted_choice"
          ? Math.max(1, 5 - idx)
          : idx === correctIndex
            ? 5
            : 0,
    }));

    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topicId,
          questionType,
          difficulty,
          status,
          stem,
          explanation,
          options,
        }),
      });

      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal menyimpan soal.");
        return;
      }

      setStem("");
      setExplanation("");
      setOptionA("");
      setOptionB("");
      setOptionC("");
      setOptionD("");
      setOptionE("");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tambah Soal Baru</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {errorMsg ? (
            <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
              {errorMsg}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1">
              <label htmlFor="q-topic" className="text-xs font-medium text-slate-700">
                Topik
              </label>
              <Select
                id="q-topic"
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
              <label htmlFor="q-type" className="text-xs font-medium text-slate-700">
                Jenis Soal
              </label>
              <Select
                id="q-type"
                value={questionType}
                onChange={(e) =>
                  setQuestionType(
                    e.target.value === "weighted_choice"
                      ? "weighted_choice"
                      : "single_choice",
                  )
                }
              >
                <option value="single_choice">Pilihan Ganda (TWK/TIU)</option>
                <option value="weighted_choice">Berbobot 1–5 (TKP)</option>
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="q-diff" className="text-xs font-medium text-slate-700">
                Kesulitan
              </label>
              <Select
                id="q-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
              >
                {QUESTION_DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {DIFFICULTY_LABELS[d]}
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1">
              <label htmlFor="q-status" className="text-xs font-medium text-slate-700">
                Status Awal
              </label>
              <Select
                id="q-status"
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

          <div className="space-y-1">
            <label htmlFor="q-stem" className="text-xs font-medium text-slate-700">
              Pertanyaan / Stem
            </label>
            <Textarea
              id="q-stem"
              value={stem}
              onChange={(e) => setStem(e.target.value)}
              placeholder="Tuliskan teks soal..."
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { label: "Opsi A", value: optionA, set: setOptionA },
              { label: "Opsi B", value: optionB, set: setOptionB },
              { label: "Opsi C", value: optionC, set: setOptionC },
              { label: "Opsi D", value: optionD, set: setOptionD },
              { label: "Opsi E", value: optionE, set: setOptionE },
            ].map((opt, idx) => (
              <div key={opt.label} className="space-y-1">
                <label className="flex items-center justify-between text-xs font-medium text-slate-700">
                  <span>{opt.label}</span>
                  <span className="flex items-center gap-1 font-normal">
                    <input
                      type="radio"
                      name="correctOption"
                      checked={correctIndex === idx}
                      onChange={() => setCorrectIndex(idx)}
                    />
                    Kunci / Skor Tertinggi
                  </span>
                </label>
                <Input
                  value={opt.value}
                  onChange={(e) => opt.set(e.target.value)}
                  placeholder={`Isi ${opt.label}`}
                  required={idx < 2}
                />
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <label htmlFor="q-exp" className="text-xs font-medium text-slate-700">
              Pembahasan
            </label>
            <Textarea
              id="q-exp"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Tuliskan pembahasan lengkap..."
              required
            />
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? "Menyimpan..." : "Simpan Soal"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
