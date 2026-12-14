"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Flame,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DynamicQuestionVisual } from "@/components/shared/dynamic-question-visual";
import { ExplanationCard } from "@/components/shared/explanation-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  renderMode?: string;
  renderPayloadJson?: string | null;
  estimatedSeconds: number;
  topicName: string;
  categoryName: string;
  subtestType: string | null;
  options: Array<{
    id: string;
    label: string;
    content: string;
    mediaId?: string | null;
  }>;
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
    mediaId?: string | null;
    isCorrect: boolean;
    scoreWeight: number;
  }>;
  timings: Array<{ questionId: string; durationSeconds: number }>;
  explanations: Array<{
    questionId: string;
    content: string;
    structuredJson?: string | null;
    mediaId?: string | null;
    referenceNote?: string | null;
  }>;
}

export function PracticeRunner({
  categories,
  topics,
  initialTopicId = "",
  initialSubtest = "",
}: {
  categories: Array<{ id: string; name: string; subtestType?: string | null }>;
  topics: Array<{ id: string; categoryId: string; name: string }>;
  initialTopicId?: string;
  initialSubtest?: string;
}) {
  const [subtest, setSubtest] = useState(initialSubtest);
  const [categoryId, setCategoryId] = useState("");
  const [topicId, setTopicId] = useState(initialTopicId);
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
        structuredJson?: string | null;
        mediaId?: string | null;
        referenceNote?: string | null;
      }
    >
  >({});
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [summary, setSummary] = useState<PracticeSummary | null>(null);
  const [reviewFilter, setReviewFilter] = useState<"all" | "wrong" | "correct">(
    "all",
  );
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

  const filteredCategories = subtest
    ? categories.filter((c) => c.subtestType === subtest)
    : categories;

  const allowedCategoryIds = new Set(filteredCategories.map((c) => c.id));
  const filteredTopics = categoryId
    ? topics.filter((t) => t.categoryId === categoryId)
    : subtest
      ? topics.filter((t) => allowedCategoryIds.has(t.categoryId))
      : topics;

  async function launchPractice(override?: {
    subtest?: string;
    difficulty?: string;
    count?: number;
    feedbackMode?: "instant" | "end";
  }) {
    setErrorMsg(null);
    setLoading(true);
    setSummary(null);
    setReviewFilter("all");
    setElapsedSeconds(0);
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subtest: (override?.subtest ?? subtest) || undefined,
          categoryId: override ? undefined : categoryId || undefined,
          topicId: override ? undefined : topicId || undefined,
          difficulty: (override?.difficulty ?? difficulty) || undefined,
          feedbackMode: override?.feedbackMode ?? feedbackMode,
          count: override?.count ?? count,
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

      if (feedbackMode === "instant") {
        setCheckingAnswer(true);
      }

      try {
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
                structuredJson?: string | null;
                mediaId?: string | null;
                referenceNote?: string | null;
              } | null;
            };
          };
          if (json.data.feedback) {
            const fb = json.data.feedback;
            setInstantFeedback((prev) => ({ ...prev, [questionId]: fb }));
          }
        }
      } finally {
        setCheckingAnswer(false);
      }
    },
    [feedbackMode, flaggedMap, sessionId],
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

  // --- SUMMARY & REVIEW SCREEN ---
  if (summary) {
    const ansMap = new Map(
      summary.answers.map((a) => [a.questionId, a.selectedOptionId]),
    );
    const timeMap = new Map(
      summary.timings.map((t) => [t.questionId, t.durationSeconds]),
    );

    const enrichedQuestions = questions.map((q, idx) => {
      const selectedId = ansMap.get(q.id) ?? selectedMap[q.id] ?? null;
      const qOpts = summary.options.filter((o) => o.questionId === q.id);
      const selectedOpt = qOpts.find((o) => o.id === selectedId);
      const isCorrect = Boolean(selectedOpt?.isCorrect);
      return { q, idx, selectedId, qOpts, isCorrect };
    });

    const visibleQuestions = enrichedQuestions.filter((item) => {
      if (reviewFilter === "wrong") return !item.isCorrect;
      if (reviewFilter === "correct") return item.isCorrect;
      return true;
    });

    return (
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Ringkasan Hasil Latihan Soal</CardTitle>
              <CardDescription>
                Fokus pelajari soal yang belum tepat dengan pembahasan lengkap dan
                ilustrasi gambar di bawah ini.
              </CardDescription>
            </div>
            <Button onClick={() => setSessionId(null)}>Buat Latihan Baru</Button>
          </CardHeader>
          <CardContent className="space-y-4">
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
                <p className="text-xs text-slate-500">Total Waktu</p>
                <p className="text-2xl font-bold text-slate-900">
                  {summary.totalDurationSeconds || elapsedSeconds} dtk
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <Button
                size="sm"
                variant={reviewFilter === "all" ? "default" : "outline"}
                onClick={() => setReviewFilter("all")}
              >
                Semua ({enrichedQuestions.length})
              </Button>
              <Button
                size="sm"
                variant={reviewFilter === "wrong" ? "destructive" : "outline"}
                onClick={() => setReviewFilter("wrong")}
              >
                Perlu Dipelajari (
                {enrichedQuestions.filter((i) => !i.isCorrect).length})
              </Button>
              <Button
                size="sm"
                variant={reviewFilter === "correct" ? "secondary" : "outline"}
                onClick={() => setReviewFilter("correct")}
              >
                Benar ({enrichedQuestions.filter((i) => i.isCorrect).length})
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          {visibleQuestions.map(({ q, idx, selectedId, qOpts, isCorrect }) => {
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
                      Waktu: {spent} dtk (estimasi {q.estimatedSeconds} dtk)
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <DynamicQuestionVisual
                    renderPayloadJson={q.renderPayloadJson}
                    media={q.media}
                  />

                  <p className="text-base leading-relaxed text-slate-900">
                    {q.stem}
                  </p>

                  <div className="grid gap-2 text-sm sm:grid-cols-1">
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
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{o.label}.</span>
                          <span>{o.content}</span>
                          {o.scoreWeight > 0 ? (
                            <span className="text-xs font-medium text-slate-500">
                              (Bobot: {o.scoreWeight})
                            </span>
                          ) : null}
                        </div>
                        {o.mediaId ? (
                          <div className="mt-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={`/api/media/${o.mediaId}`}
                              alt={`Gambar opsi ${o.label}`}
                              className="max-h-24 rounded border border-slate-200 bg-white p-1 object-contain"
                            />
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>

                  {exp ? (
                    <ExplanationCard
                      content={exp.content}
                      structuredJson={exp.structuredJson}
                      mediaId={exp.mediaId}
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

  // --- SETUP SCREEN ---
  if (!sessionId) {
    return (
      <div className="space-y-6">
        {/* Quick Start Presets */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="border-blue-200 bg-blue-50/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-blue-900" aria-hidden="true" />
                Latihan Cepat Campuran
              </CardTitle>
              <CardDescription>
                10 soal acak (TWK, TIU, TKP) dengan pembahasan langsung tiap soal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                className="w-full"
                disabled={loading}
                onClick={() =>
                  void launchPractice({
                    subtest: "",
                    difficulty: "",
                    count: 10,
                    feedbackMode: "instant",
                  })
                }
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Mulai 10 Soal Cepat
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
                Tantangan TIU &amp; Figural HOTS
              </CardTitle>
              <CardDescription>
                15 soal TIU level Sulit &amp; Sangat Sulit lengkap dengan gambar SVG &amp; langkah cepat.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="secondary"
                className="w-full"
                disabled={loading}
                onClick={() =>
                  void launchPractice({
                    subtest: "TIU",
                    difficulty: "very_hard",
                    count: 15,
                    feedbackMode: "instant",
                  })
                }
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Mulai TIU HOTS
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Fokus TWK HOTS 2026</CardTitle>
              <CardDescription>
                15 soal TWK penalaran tingkat tinggi (integritas, kebijakan, literasi).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="w-full"
                disabled={loading}
                onClick={() =>
                  void launchPractice({
                    subtest: "TWK",
                    difficulty: "very_hard",
                    count: 15,
                    feedbackMode: "instant",
                  })
                }
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Mulai TWK HOTS
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Custom Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Atur Latihan Sesuai Kebutuhan</CardTitle>
            <CardDescription>
              Pilih subtes, topik spesifik, tingkat kesulitan, dan apakah
              pembahasan tampil langsung atau setelah selesai.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void launchPractice();
              }}
              className="space-y-5"
            >
              {errorMsg ? (
                <div
                  role="alert"
                  className="rounded-md bg-red-50 p-3 text-sm text-red-700"
                >
                  {errorMsg}
                </div>
              ) : null}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  1. Pilih Subtes
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={subtest === "" ? "default" : "outline"}
                    onClick={() => {
                      setSubtest("");
                      setCategoryId("");
                      setTopicId("");
                    }}
                  >
                    Semua Subtes
                  </Button>
                  {CASN_SUBTESTS.map((sub) => (
                    <Button
                      key={sub}
                      type="button"
                      size="sm"
                      variant={subtest === sub ? "default" : "outline"}
                      onClick={() => {
                        setSubtest(sub);
                        setCategoryId("");
                        setTopicId("");
                      }}
                    >
                      {sub}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <label
                    htmlFor="p-cat"
                    className="text-xs font-medium text-slate-700"
                  >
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
                    {filteredCategories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="p-topic"
                    className="text-xs font-medium text-slate-700"
                  >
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
                  <label
                    htmlFor="p-diff"
                    className="text-xs font-medium text-slate-700"
                  >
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
                  <label
                    htmlFor="p-count"
                    className="text-xs font-medium text-slate-700"
                  >
                    Jumlah Soal (1–100)
                  </label>
                  <Input
                    id="p-count"
                    type="number"
                    min={1}
                    max={100}
                    value={count}
                    onChange={(e) =>
                      setCount(
                        Math.min(100, Math.max(1, Number(e.target.value) || 10)),
                      )
                    }
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="p-mode"
                  className="text-xs font-medium text-slate-700"
                >
                  Mode Belajar
                </label>
                <Select
                  id="p-mode"
                  value={feedbackMode}
                  onChange={(e) =>
                    setFeedbackMode(
                      e.target.value === "end" ? "end" : "instant",
                    )
                  }
                  className="sm:max-w-md"
                >
                  <option value="instant">
                    Mode Belajar — Pembahasan muncul langsung setelah menjawab
                  </option>
                  <option value="end">
                    Mode Ujian — Pembahasan baru muncul setelah semua soal selesai
                  </option>
                </Select>
              </div>

              <Button type="submit" size="lg" disabled={loading}>
                {loading ? "Menyiapkan Soal..." : "Mulai Latihan Kustom"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- ACTIVE PRACTICE SCREEN ---
  const current = questions[currentIndex];
  if (!current) return null;
  const fb = instantFeedback[current.id];
  const answeredCount = questions.filter((q) => Boolean(selectedMap[q.id])).length;
  const flaggedCount = questions.filter((q) => Boolean(flaggedMap[q.id])).length;
  const hasOptionImages = current.options.some((o) => Boolean(o.mediaId));
  const progressPercent = Math.round(
    (answeredCount / Math.max(1, questions.length)) * 100,
  );

  return (
    <div className="space-y-4">
      {/* Top Status & Progress Bar */}
      <div className="space-y-2 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {current.subtestType ?? "CASN"} · {current.topicName}
            </p>
            <p className="text-xs text-slate-500">
              Soal {currentIndex + 1} dari {questions.length} · Terjawab{" "}
              {answeredCount}/{questions.length} ({progressPercent}%)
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
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-blue-900 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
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
            <DynamicQuestionVisual
              renderPayloadJson={current.renderPayloadJson}
              media={current.media}
            />

            <p className="whitespace-pre-line text-base leading-relaxed text-slate-900">
              {current.stem}
            </p>

            <fieldset
              className={cn(
                hasOptionImages
                  ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  : "space-y-2.5",
              )}
            >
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
                    <div className="space-y-2 text-sm leading-relaxed text-slate-800">
                      <div>
                        <span className="font-semibold text-slate-900">
                          {opt.label}.
                        </span>{" "}
                        <span>{opt.content}</span>
                      </div>
                      {opt.mediaId ? (
                        <div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/media/${opt.mediaId}`}
                            alt={`Gambar opsi ${opt.label}`}
                            className="h-24 w-24 rounded border border-slate-200 bg-white p-1 object-contain"
                          />
                        </div>
                      ) : null}
                    </div>
                  </label>
                );
              })}
            </fieldset>

            {checkingAnswer && !fb ? (
              <div
                role="status"
                className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600"
              >
                <Loader2 className="h-4 w-4 animate-spin text-blue-900" />
                <span>Memeriksa jawaban dan menyiapkan pembahasan...</span>
              </div>
            ) : null}

            {fb ? (
              <div className="space-y-2 pt-2">
                <Badge variant={fb.isCorrect ? "success" : "warning"}>
                  {fb.isCorrect
                    ? `Jawaban Tepat (+${fb.scoreWeight} poin)`
                    : `Kurang Tepat (+${fb.scoreWeight} poin)`}
                </Badge>
                <ExplanationCard
                  content={fb.explanation}
                  structuredJson={fb.structuredJson}
                  mediaId={fb.mediaId}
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
