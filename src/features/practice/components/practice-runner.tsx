"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { DIFFICULTY_LABELS, QUESTION_DIFFICULTIES } from "@/constants/enums";

interface PracticeQuestion {
  id: string;
  stem: string;
  difficulty: string;
  options: Array<{ id: string; label: string; content: string }>;
}

interface PracticeSummary {
  correctCount: number;
  totalQuestions: number;
  totalScore: number;
  accuracyPercent: number;
  explanations: Array<{ questionId: string; content: string }>;
}

export function PracticeRunner({
  categories,
  topics,
}: {
  categories: Array<{ id: string; name: string }>;
  topics: Array<{ id: string; categoryId: string; name: string }>;
}) {
  const [categoryId, setCategoryId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [feedbackMode, setFeedbackMode] = useState<"instant" | "end">("instant");
  const [count, setCount] = useState(5);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});
  const [instantFeedback, setInstantFeedback] = useState<
    Record<string, { isCorrect: boolean; explanation: string }>
  >({});
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const enteredAtRef = useRef<number>(0);

  useEffect(() => {
    enteredAtRef.current = Date.now();
  }, []);

  const filteredTopics = categoryId
    ? topics.filter((t) => t.categoryId === categoryId)
    : topics;

  async function startPractice(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    setSummary(null);
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: categoryId || undefined,
          topicId: topicId || undefined,
          difficulty: difficulty || undefined,
          feedbackMode,
          count,
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal memulai latihan.");
        return;
      }
      const json = (await res.json()) as {
        data: { sessionId: string; questions: PracticeQuestion[] };
      };
      setSessionId(json.data.sessionId);
      setQuestions(json.data.questions);
      setCurrentIndex(0);
      setSelectedMap({});
      setInstantFeedback({});
      enteredAtRef.current = Date.now();
    } finally {
      setLoading(false);
    }
  }

  const handleSelectOption = useCallback(
    async (questionId: string, optionId: string) => {
      if (!sessionId) return;
      setSelectedMap((prev) => ({ ...prev, [questionId]: optionId }));
      const now = Date.now();
      const deltaSeconds = Math.max(
        1,
        Math.round((now - (enteredAtRef.current || now)) / 1000),
      );
      enteredAtRef.current = now;

      const res = await fetch(`/api/practice/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedOptionId: optionId,
          deltaSeconds,
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          data: {
            feedback: { isCorrect: boolean; explanation: string } | null;
          };
        };
        if (json.data.feedback) {
          const fb = json.data.feedback;
          setInstantFeedback((prev) => ({ ...prev, [questionId]: fb }));
        }
      }
    },
    [sessionId],
  );

  async function finishPractice() {
    if (!sessionId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/practice/${sessionId}/complete`, {
        method: "POST",
      });
      if (res.ok) {
        const json = (await res.json()) as { data: PracticeSummary };
        setSummary(json.data);
      }
    } finally {
      setLoading(false);
    }
  }

  if (summary) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Hasil Latihan Soal</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Benar</p>
              <p className="text-2xl font-bold text-emerald-700">
                {summary.correctCount} / {summary.totalQuestions}
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Akurasi</p>
              <p className="text-2xl font-bold text-blue-900">
                {summary.accuracyPercent}%
              </p>
            </div>
            <div className="rounded-md border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Poin</p>
              <p className="text-2xl font-bold text-slate-900">
                {summary.totalScore}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const exp = summary.explanations.find((e) => e.questionId === q.id);
              return (
                <div key={q.id} className="rounded-md border border-slate-200 p-4">
                  <p className="font-medium text-slate-900">
                    {idx + 1}. {q.stem}
                  </p>
                  {exp ? (
                    <p className="mt-2 text-sm text-slate-700">
                      <span className="font-semibold">Pembahasan:</span>{" "}
                      {exp.content}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>

          <Button onClick={() => setSessionId(null)}>Latihan Lagi</Button>
        </CardContent>
      </Card>
    );
  }

  if (!sessionId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Konfigurasi Sesi Latihan</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void startPractice(e)} className="space-y-4">
            {errorMsg ? (
              <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1">
                <label htmlFor="p-cat" className="text-xs font-medium text-slate-700">
                  Kategori
                </label>
                <Select
                  id="p-cat"
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setTopicId("");
                  }}
                >
                  <option value="">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label htmlFor="p-topic" className="text-xs font-medium text-slate-700">
                  Topik
                </label>
                <Select
                  id="p-topic"
                  value={topicId}
                  onChange={(e) => setTopicId(e.target.value)}
                >
                  <option value="">Semua Topik</option>
                  {filteredTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label htmlFor="p-diff" className="text-xs font-medium text-slate-700">
                  Kesulitan
                </label>
                <Select
                  id="p-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option value="">Semua Tingkat</option>
                  {QUESTION_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABELS[d]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label htmlFor="p-count" className="text-xs font-medium text-slate-700">
                  Jumlah Soal
                </label>
                <Input
                  id="p-count"
                  type="number"
                  min={1}
                  max={50}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value) || 5)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="p-mode" className="text-xs font-medium text-slate-700">
                Mode Pembahasan
              </label>
              <Select
                id="p-mode"
                value={feedbackMode}
                onChange={(e) =>
                  setFeedbackMode(
                    e.target.value === "end" ? "end" : "instant",
                  )
                }
                className="sm:max-w-xs"
              >
                <option value="instant">Langsung lihat pembahasan</option>
                <option value="end">Lihat setelah selesai</option>
              </Select>
            </div>

            <Button type="submit" disabled={loading}>
              {loading ? "Menyiapkan Soal..." : "Mulai Latihan"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  const current = questions[currentIndex];
  if (!current) return null;
  const fb = instantFeedback[current.id];

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge>
            Soal {currentIndex + 1} / {questions.length}
          </Badge>
          <Badge variant="outline">{current.difficulty}</Badge>
        </div>
        <Button
          size="sm"
          variant="destructive"
          disabled={loading}
          onClick={() => void finishPractice()}
        >
          Selesaikan Latihan
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-base text-slate-900">{current.stem}</p>

        <div className="space-y-2">
          {current.options.map((opt) => (
            <label
              key={opt.id}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 ${
                selectedMap[current.id] === opt.id
                  ? "border-blue-700 bg-blue-50"
                  : "border-slate-200 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name={`practice-${current.id}`}
                checked={selectedMap[current.id] === opt.id}
                onChange={() => void handleSelectOption(current.id, opt.id)}
                className="mt-1"
              />
              <span className="font-semibold">{opt.label}.</span>
              <span className="text-sm">{opt.content}</span>
            </label>
          ))}
        </div>

        {fb ? (
          <div
            className={`rounded-md border p-3 text-sm ${
              fb.isCorrect
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            }`}
          >
            <p className="font-semibold">
              {fb.isCorrect ? "Jawaban Tepat!" : "Belum Tepat"}
            </p>
            <p className="mt-1">{fb.explanation}</p>
          </div>
        ) : null}

        <div className="flex justify-between pt-2">
          <Button
            variant="outline"
            disabled={currentIndex === 0}
            onClick={() => {
              enteredAtRef.current = Date.now();
              setCurrentIndex((i) => i - 1);
            }}
          >
            Sebelumnya
          </Button>
          <Button
            disabled={currentIndex === questions.length - 1}
            onClick={() => {
              enteredAtRef.current = Date.now();
              setCurrentIndex((i) => i + 1);
            }}
          >
            Berikutnya
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
