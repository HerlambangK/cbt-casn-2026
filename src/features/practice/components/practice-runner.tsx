"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ExplanationCard } from "@/components/shared/explanation-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  CASN_SUBTESTS,
  DIFFICULTY_LABELS,
  QUESTION_DIFFICULTIES,
  type QuestionDifficulty,
} from "@/constants/enums";
import { cn } from "@/lib/utils/cn";

interface PracticeQuestion {
  id: string;
  stem: string;
  difficulty: string;
  questionType: string;
  estimatedSeconds: number;
  topicName: string;
  categoryName: string;
  subtestType: string | null;
  options: Array<{ id: string; label: string; content: string }>;
  media: Array<{ id: string; altText: string; title: string }>;
}

interface PracticeSummary {
  correctCount: number;
  totalQuestions: number;
  totalScore: number;
  accuracyPercent: number;
  totalDurationSeconds: number;
  answers: Array<{ questionId: string; selectedOptionId: string | null }>;
  options: Array<{
    id: string;
    questionId: string;
    label: string;
    content: string;
    isCorrect: boolean;
    scoreWeight: number;
  }>;
  timings: Array<{ questionId: string; durationSeconds: number }>;
  explanations: Array<{
    questionId: string;
    content: string;
    referenceNote?: string | null;
  }>;
}

export function PracticeRunner({
  categories,
  topics,
}: {
  categories: Array<{ id: string; name: string }>;
  topics: Array<{ id: string; categoryId: string; name: string }>;
}) {
  const [subtest, setSubtest] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [feedbackMode, setFeedbackMode] = useState<"instant" | "end">("instant");
  const [count, setCount] = useState(10);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [instantFeedback, setInstantFeedback] = useState<
    Record<
      string,
      {
        isCorrect: boolean;
        scoreWeight: number;
        explanation: string;
        referenceNote?: string | null;
      }
    >
  >({});
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const enteredAtRef = useRef<number>(0);

  useEffect(() => {
    enteredAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    if (!sessionId || summary) return;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionId, summary]);

  const filteredTopics = categoryId
    ? topics.filter((t) => t.categoryId === categoryId)
    : topics;

  async function startPractice(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    setSummary(null);
    setElapsedSeconds(0);
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtest: subtest || undefined,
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
      setFlaggedMap({});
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
          isFlagged: Boolean(flaggedMap[questionId]),
          deltaSeconds,
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          data: {
            feedback: {
              isCorrect: boolean;
              scoreWeight: number;
              explanation: string;
              referenceNote?: string | null;
            } | null;
          };
        };
        if (json.data.feedback) {
          const fb = json.data.feedback;
          setInstantFeedback((prev) => ({ ...prev, [questionId]: fb }));
        }
      }
    },
    [flaggedMap, sessionId],
  );

  const handleToggleFlag = useCallback(
    async (questionId: string) => {
      if (!sessionId) return;
      const nextFlag = !flaggedMap[questionId];
      setFlaggedMap((prev) => ({ ...prev, [questionId]: nextFlag }));
      await fetch(`/api/practice/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          selectedOptionId: selectedMap[questionId] ?? null,
          isFlagged: nextFlag,
          deltaSeconds: 0,
        }),
      });
    },
    [flaggedMap, selectedMap, sessionId],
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
    const ansMap = new Map(
      summary.answers.map((a) => [a.questionId, a.selectedOptionId]),
    );
    const timeMap = new Map(
      summary.timings.map((t) => [t.questionId, t.durationSeconds]),
    );

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Ringkasan Hasil Latihan Soal</CardTitle>
              <p className="mt-1 text-sm text-slate-600">
                Tinjau setiap jawaban dan pelajari pembahasan terstruktur di bawah ini.
              </p>
            </div>
            <Button onClick={() => setSessionId(null)}>Buat Latihan Baru</Button>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Jawaban Tepat / Skor 5</p>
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
              <div className="rounded-md border border-slate-200 p-4">
                <p className="text-xs text-slate-500">Total Waktu Tercatat</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary.totalDurationSeconds || elapsedSeconds} dtk
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {questions.map((q, idx) => {
            const selectedId = ansMap.get(q.id) ?? selectedMap[q.id] ?? null;
            const qOpts = summary.options.filter((o) => o.questionId === q.id);
            const selectedOpt = qOpts.find((o) => o.id === selectedId);
            const isCorrect = Boolean(selectedOpt?.isCorrect);
            const exp = summary.explanations.find((e) => e.questionId === q.id);
            const spent = timeMap.get(q.id) ?? 0;

            return (
              <Card key={q.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge>{q.subtestType ?? "CASN"}</Badge>
                      <Badge variant="outline">
                        {DIFFICULTY_LABELS[q.difficulty as QuestionDifficulty] ??
                          q.difficulty}
                      </Badge>
                      <span className="text-sm font-semibold text-slate-900">
                        Soal #{idx + 1} · {q.topicName}
                      </span>
                      <Badge
                        variant={
                          !selectedId
                            ? "secondary"
                            : isCorrect
                              ? "success"
                              : "destructive"
                        }
                      >
                        {!selectedId
                          ? "Tidak Dijawab"
                          : isCorrect
                            ? "Tepat"
                            : "Perlu Dipelajari Ulang"}
                      </Badge>
                    </div>
                    <span className="text-xs text-slate-500">
                      Waktu aktual: {spent} dtk (estimasi {q.estimatedSeconds} dtk)
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {q.media.length > 0 ? (
                    <div className="space-y-2">
                      {q.media.map((m) => (
                        <figure
                          key={m.id}
                          className="rounded-md border border-slate-200 bg-slate-50 p-3"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/media/${m.id}`}
                            alt={m.altText}
                            className="mx-auto max-h-64 object-contain"
                          />
                        </figure>
                      ))}
                    </div>
                  ) : null}

                  <p className="text-base leading-relaxed text-slate-900">
                    {q.stem}
                  </p>

                  <div className="space-y-1.5 text-sm">
                    {qOpts.map((o) => (
                      <div
                        key={o.id}
                        className={cn(
                          "rounded-md border px-3 py-2",
                          o.isCorrect
                            ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                            : o.id === selectedId
                              ? "border-red-300 bg-red-50 text-red-900"
                              : "border-slate-200 bg-white text-slate-700",
                        )}
                      >
                        <span className="font-semibold">{o.label}.</span>{" "}
                        {o.content}{" "}
                        {o.scoreWeight > 0 ? (
                          <span className="ml-2 text-xs font-medium text-slate-500">
                            (Bobot: {o.scoreWeight})
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  {exp ? (
                    <ExplanationCard
                      content={exp.content}
                      referenceNote={exp.referenceNote}
                    />
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Konfigurasi Sesi Latihan</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void startPractice(e)} className="space-y-5">
            {errorMsg ? (
              <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {errorMsg}
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">
                Pilih Subtes Cepat
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={subtest === "" ? "default" : "outline"}
                  onClick={() => setSubtest("")}
                >
                  Semua Subtes
                </Button>
                {CASN_SUBTESTS.map((sub) => (
                  <Button
                    key={sub}
                    type="button"
                    size="sm"
                    variant={subtest === sub ? "default" : "outline"}
                    onClick={() => setSubtest(sub)}
                  >
                    {sub}
                  </Button>
                ))}
              </div>
            </div>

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
                  Tingkat Kesulitan
                </label>
                <Select
                  id="p-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                >
                  <option value="">Campuran (Semua Level)</option>
                  {QUESTION_DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_LABELS[d]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <label htmlFor="p-count" className="text-xs font-medium text-slate-700">
                  Jumlah Soal (1–100)
                </label>
                <Input
                  id="p-count"
                  type="number"
                  min={1}
                  max={100}
                  value={count}
                  onChange={(e) => setCount(Math.min(100, Math.max(1, Number(e.target.value) || 10)))}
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
                className="sm:max-w-sm"
              >
                <option value="instant">
                  Belajar Interaktif (Lihat pembahasan langsung tiap soal)
                </option>
                <option value="end">
                  Mode Ujian (Pembahasan muncul setelah seluruh latihan selesai)
                </option>
              </Select>
            </div>

            <Button type="submit" size="lg" disabled={loading}>
              {loading ? "Menyiapkan Soal..." : "Mulai Latihan Soal"}
            </Button>
          </form>
        </CardContent>
      </Card>
    );
  }

  const current = questions[currentIndex];
  if (!current) return null;
  const fb = instantFeedback[current.id];
  const answeredCount = questions.filter((q) => Boolean(selectedMap[q.id])).length;
  const flaggedCount = questions.filter((q) => Boolean(flaggedMap[q.id])).length;

  return (
    <div className="space-y-4">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div>
          <p className="text-sm font-bold text-slate-900">
            Latihan Soal {current.subtestType ?? "CASN"} · {current.topicName}
          </p>
          <p className="text-xs text-slate-500">
            Soal {currentIndex + 1} dari {questions.length} · Mode{" "}
            {feedbackMode === "instant" ? "Pembahasan Langsung" : "Ujian"}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded-md bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-700">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:
              {String(elapsedSeconds % 60).padStart(2, "0")}
            </span>
          </div>
          <Button
            size="sm"
            variant="destructive"
            disabled={loading}
            onClick={() => void finishPractice()}
          >
            Selesaikan &amp; Lihat Hasil
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{current.subtestType ?? "CASN"}</Badge>
              <Badge variant="outline">Nomor {currentIndex + 1}</Badge>
              {feedbackMode === "instant" ? (
                <Badge variant="secondary">
                  {DIFFICULTY_LABELS[current.difficulty as QuestionDifficulty] ??
                    current.difficulty}
                </Badge>
              ) : null}
            </div>
            <Button
              type="button"
              size="sm"
              variant={flaggedMap[current.id] ? "secondary" : "outline"}
              onClick={() => void handleToggleFlag(current.id)}
              className={
                flaggedMap[current.id]
                  ? "border-amber-300 bg-amber-100 text-amber-900"
                  : ""
              }
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              {flaggedMap[current.id] ? "Ditandai Ragu" : "Tandai Ragu"}
            </Button>
          </CardHeader>

          <CardContent className="space-y-5 pt-5">
            {current.media.length > 0 ? (
              <div className="space-y-3">
                {current.media.map((m) => (
                  <figure
                    key={m.id}
                    className="rounded-md border border-slate-200 bg-slate-50 p-3"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/api/media/${m.id}`}
                      alt={m.altText}
                      className="mx-auto max-h-64 object-contain"
                    />
                  </figure>
                ))}
              </div>
            ) : null}

            <p className="whitespace-pre-line text-base leading-relaxed text-slate-900">
              {current.stem}
            </p>

            <fieldset className="space-y-2.5">
              <legend className="sr-only">
                Pilihan jawaban soal nomor {currentIndex + 1}
              </legend>
              {current.options.map((opt) => {
                const selected = selectedMap[current.id] === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3.5 transition-colors",
                      selected
                        ? "border-blue-700 bg-blue-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50",
                    )}
                  >
                    <input
                      type="radio"
                      name={`practice-${current.id}`}
                      checked={selected}
                      onChange={() => void handleSelectOption(current.id, opt.id)}
                      className="mt-1 h-4 w-4 accent-blue-900"
                    />
                    <span className="font-semibold text-slate-900">
                      {opt.label}.
                    </span>
                    <span className="text-sm leading-relaxed text-slate-800">
                      {opt.content}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            {fb ? (
              <div className="space-y-2 pt-2">
                <Badge variant={fb.isCorrect ? "success" : "warning"}>
                  {fb.isCorrect
                    ? `Jawaban Tepat (+${fb.scoreWeight} poin)`
                    : `Kurang Tepat (+${fb.scoreWeight} poin)`}
                </Badge>
                <ExplanationCard
                  content={fb.explanation}
                  referenceNote={fb.referenceNote}
                />
              </div>
            ) : null}

            <div className="flex justify-between border-t border-slate-100 pt-4">
              <Button
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => {
                  enteredAtRef.current = Date.now();
                  setCurrentIndex((i) => i - 1);
                }}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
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
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Navigator Sidebar */}
        <aside aria-label="Navigasi Nomor Soal Latihan">
          <Card>
            <CardHeader>
              <CardTitle>Nomor Soal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = Boolean(selectedMap[q.id]);
                  const isFlagged = Boolean(flaggedMap[q.id]);
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        enteredAtRef.current = Date.now();
                        setCurrentIndex(idx);
                      }}
                      className={cn(
                        "flex h-9 items-center justify-center rounded-md border text-xs font-semibold",
                        isCurrent && "ring-2 ring-blue-700 ring-offset-1",
                        isFlagged
                          ? "border-amber-400 bg-amber-100 text-amber-900"
                          : isAnswered
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Terjawab
                  </span>
                  <span className="font-semibold">{answeredCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5 text-amber-600" />
                    Ditandai
                  </span>
                  <span className="font-semibold">{flaggedCount}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
