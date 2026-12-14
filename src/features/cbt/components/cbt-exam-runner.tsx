"use client";

import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Send,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { DynamicQuestionVisual } from "@/components/shared/dynamic-question-visual";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export interface ActiveCbtQuestion {
  questionId: string;
  stem: string;
  questionType: string;
  renderMode?: string;
  renderPayloadJson?: string | null;
  difficulty: string;
  subtest: string;
  orderIndex: number;
  options: Array<{
    id: string;
    label: string;
    content: string;
    mediaId?: string | null;
    orderIndex: number;
  }>;
  media: Array<{
    id: string;
    altText: string;
    title: string;
  }>;
}

interface AnswerState {
  selectedOptionId: string | null;
  isFlagged: boolean;
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, "0")).join(":");
}

export function CbtExamRunner({
  sessionId,
  packageTitle,
  serverNow,
  serverDeadlineAt,
  initialQuestionIndex,
  questions,
  initialAnswers,
}: {
  sessionId: string;
  packageTitle: string;
  serverNow: number;
  serverDeadlineAt: number;
  initialQuestionIndex: number;
  questions: ActiveCbtQuestion[];
  initialAnswers: Array<{
    questionId: string;
    selectedOptionId: string | null;
    isFlagged: boolean;
  }>;
}) {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(initialQuestionIndex, Math.max(0, questions.length - 1)),
  );
  const [answersMap, setAnswersMap] = useState<Record<string, AnswerState>>(
    () => {
      const map: Record<string, AnswerState> = {};
      for (const a of initialAnswers) {
        map[a.questionId] = {
          selectedOptionId: a.selectedOptionId,
          isFlagged: a.isFlagged,
        };
      }
      return map;
    },
  );
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Server-anchored clock offset so client clock drift does not skew display
  const clockOffsetRef = useRef<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    Math.max(0, Math.floor((serverDeadlineAt - serverNow) / 1000)),
  );

  const questionEnteredAtRef = useRef<number>(0);
  const submittedOnceRef = useRef<boolean>(false);

  useEffect(() => {
    clockOffsetRef.current = serverNow - Date.now();
    questionEnteredAtRef.current = Date.now();
  }, [serverNow]);

  const handleFinalSubmit = useCallback(
    async (reason: "manual" | "timeout") => {
      if (submittedOnceRef.current) return;
      submittedOnceRef.current = true;
      setSubmitting(true);
      try {
        await fetch(`/api/cbt/sessions/${sessionId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason }),
        });
        router.push(`/results/${sessionId}`);
        router.refresh();
      } catch {
        submittedOnceRef.current = false;
        setSubmitting(false);
      }
    },
    [router, sessionId],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const adjustedNow = Date.now() + clockOffsetRef.current;
      const secsLeft = Math.max(
        0,
        Math.floor((serverDeadlineAt - adjustedNow) / 1000),
      );
      setRemainingSeconds(secsLeft);
      if (secsLeft <= 0) {
        clearInterval(timer);
        void handleFinalSubmit("timeout");
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [handleFinalSubmit, serverDeadlineAt]);

  const persistAnswer = useCallback(
    async (
      questionId: string,
      nextState: AnswerState,
      targetIndex: number,
    ) => {
      const elapsedSeconds = Math.max(
        0,
        Math.round((Date.now() - questionEnteredAtRef.current) / 1000),
      );
      questionEnteredAtRef.current = Date.now();
      setSaveStatus("saving");

      try {
        const res = await fetch(`/api/cbt/sessions/${sessionId}/autosave`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId,
            selectedOptionId: nextState.selectedOptionId,
            isFlagged: nextState.isFlagged,
            deltaSeconds: elapsedSeconds,
            lastQuestionIndex: targetIndex,
          }),
        });
        if (!res.ok) {
          setSaveStatus("error");
          return;
        }
        const json = (await res.json()) as {
          data: { autoSubmitted: boolean; serverNow: number };
        };
        clockOffsetRef.current = json.data.serverNow - Date.now();
        if (json.data.autoSubmitted) {
          router.push(`/results/${sessionId}`);
          return;
        }
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [router, sessionId],
  );

  const currentQuestion = questions[currentIndex];
  if (!currentQuestion) {
    return null;
  }

  const currentAnswer = answersMap[currentQuestion.questionId] ?? {
    selectedOptionId: null,
    isFlagged: false,
  };

  function handleSelectOption(optionId: string) {
    if (!currentQuestion) return;
    const next: AnswerState = {
      selectedOptionId: optionId,
      isFlagged: currentAnswer.isFlagged,
    };
    setAnswersMap((prev) => ({
      ...prev,
      [currentQuestion.questionId]: next,
    }));
    void persistAnswer(currentQuestion.questionId, next, currentIndex);
  }

  function handleToggleFlag() {
    if (!currentQuestion) return;
    const next: AnswerState = {
      selectedOptionId: currentAnswer.selectedOptionId,
      isFlagged: !currentAnswer.isFlagged,
    };
    setAnswersMap((prev) => ({
      ...prev,
      [currentQuestion.questionId]: next,
    }));
    void persistAnswer(currentQuestion.questionId, next, currentIndex);
  }

  function navigateTo(nextIndex: number) {
    if (!currentQuestion) return;
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    void persistAnswer(currentQuestion.questionId, currentAnswer, nextIndex);
    setCurrentIndex(nextIndex);
  }

  const answeredCount = questions.filter(
    (q) => Boolean(answersMap[q.questionId]?.selectedOptionId),
  ).length;
  const flaggedCount = questions.filter(
    (q) => Boolean(answersMap[q.questionId]?.isFlagged),
  ).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="space-y-4">
      {/* Top Bar: Title, Autosave Status, Server Countdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div>
          <h1 className="text-base font-bold text-slate-900">
            {packageTitle}
          </h1>
          <p className="text-xs text-slate-500">
            Soal {currentIndex + 1} dari {questions.length} · Subtes{" "}
            {currentQuestion.subtest}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            role="status"
            aria-live="polite"
            className="text-xs font-medium text-slate-600"
          >
            {saveStatus === "saving"
              ? "Menyimpan..."
              : saveStatus === "saved"
                ? "Tersimpan otomatis"
                : saveStatus === "error"
                  ? "Gagal menyimpan, coba pilih ulang"
                  : ""}
          </span>

          <div
            aria-label="Sisa waktu ujian"
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-sm font-bold",
              remainingSeconds <= 300
                ? "bg-red-100 text-red-800"
                : "bg-blue-50 text-blue-900",
            )}
          >
            <Clock className="h-4 w-4" aria-hidden="true" />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Selesai Ujian
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        {/* Question Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Badge>{currentQuestion.subtest}</Badge>
              <Badge variant="outline">Nomor {currentIndex + 1}</Badge>
            </div>
            <Button
              type="button"
              size="sm"
              variant={currentAnswer.isFlagged ? "secondary" : "outline"}
              onClick={handleToggleFlag}
              className={
                currentAnswer.isFlagged
                  ? "border-amber-300 bg-amber-100 text-amber-900"
                  : ""
              }
            >
              <Flag className="h-4 w-4" aria-hidden="true" />
              {currentAnswer.isFlagged ? "Ditandai Ragu" : "Tandai Ragu"}
            </Button>
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            <DynamicQuestionVisual
              renderPayloadJson={currentQuestion.renderPayloadJson}
              media={currentQuestion.media}
            />

            <p className="whitespace-pre-line text-base leading-relaxed text-slate-900">
              {currentQuestion.stem}
            </p>

            <fieldset
              className={cn(
                currentQuestion.options.some((o) => Boolean(o.mediaId))
                  ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
                  : "space-y-2.5",
              )}
            >
              <legend className="sr-only">
                Pilihan jawaban soal nomor {currentIndex + 1}
              </legend>
              {currentQuestion.options.map((opt) => {
                const selected = currentAnswer.selectedOptionId === opt.id;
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
                      name={`question-${currentQuestion.questionId}`}
                      value={opt.id}
                      checked={selected}
                      onChange={() => handleSelectOption(opt.id)}
                      className="mt-1 h-4 w-4 accent-blue-900"
                    />
                    <span className="font-semibold text-slate-900">
                      {opt.label}.
                    </span>
                    <div className="space-y-2 text-sm leading-relaxed text-slate-800">
                      <span>{opt.content}</span>
                      {opt.mediaId ? (
                        <div>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/api/media/${opt.mediaId}`}
                            alt={`Gambar opsi ${opt.label}`}
                            className="max-h-28 rounded border border-slate-200 bg-white p-1 object-contain"
                          />
                        </div>
                      ) : null}
                    </div>
                  </label>
                );
              })}
            </fieldset>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                variant="outline"
                disabled={currentIndex === 0}
                onClick={() => navigateTo(currentIndex - 1)}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Sebelumnya
              </Button>
              <Button
                disabled={currentIndex === questions.length - 1}
                onClick={() => navigateTo(currentIndex + 1)}
              >
                Berikutnya
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Question Navigator */}
        <aside aria-label="Navigasi Nomor Soal">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Nomor Soal</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const st = answersMap[q.questionId];
                  const isAnswered = Boolean(st?.selectedOptionId);
                  const isFlagged = Boolean(st?.isFlagged);
                  const isCurrent = idx === currentIndex;

                  return (
                    <button
                      key={q.questionId}
                      type="button"
                      onClick={() => navigateTo(idx)}
                      aria-label={`Soal ${idx + 1}${isAnswered ? ", sudah dijawab" : ", belum dijawab"}${isFlagged ? ", ditandai" : ""}`}
                      className={cn(
                        "flex h-10 items-center justify-center rounded-md border text-xs font-semibold transition-colors",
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
                    Sudah dijawab
                  </span>
                  <span className="font-semibold">{answeredCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Flag className="h-3.5 w-3.5 text-amber-600" />
                    Ditandai ragu
                  </span>
                  <span className="font-semibold">{flaggedCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Belum dijawab</span>
                  <span className="font-semibold">{unansweredCount}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Pengumpulan Ujian"
        description={`Anda telah menjawab ${answeredCount} dari ${questions.length} soal (${unansweredCount} belum dijawab, ${flaggedCount} ditandai ragu). Setelah dikumpulkan, jawaban tidak dapat diubah lagi.`}
        confirmLabel="Ya, Kumpulkan Ujian"
        cancelLabel="Kembali Mengerjakan"
        destructive
        isPending={submitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleFinalSubmit("manual")}
      />
    </div>
  );
}
