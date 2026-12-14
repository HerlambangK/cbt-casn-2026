import { and, asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExplanationCard } from "@/components/shared/explanation-card";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DIFFICULTY_LABELS, type QuestionDifficulty } from "@/constants/enums";
import type { BreakdownEntry } from "@/features/cbt/services/scoring";
import { requirePageSession } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  examPackages,
  examQuestions,
  examResults,
  examSessions,
  questionExplanations,
  questionMedia,
  questionOptions,
  questions,
  questionTimeTracking,
  userAnswers,
} from "@/lib/db/schema";

function safeParseBreakdown(json: string): BreakdownEntry[] {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) ? (parsed as BreakdownEntry[]) : [];
  } catch {
    return [];
  }
}

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const actor = await requirePageSession();
  const { sessionId } = await params;

  const [session] = await db
    .select()
    .from(examSessions)
    .where(and(eq(examSessions.id, sessionId), eq(examSessions.userId, actor.id)))
    .limit(1);

  if (!session || session.status === "in_progress") {
    notFound();
  }

  const [[result], [pkg]] = await Promise.all([
    db
      .select()
      .from(examResults)
      .where(eq(examResults.examSessionId, session.id))
      .limit(1),
    db
      .select({ title: examPackages.title })
      .from(examPackages)
      .where(eq(examPackages.id, session.examPackageId))
      .limit(1),
  ]);

  if (!result) {
    notFound();
  }

  const [qRows, optRows, expRows, mediaRows, ansRows, timeRows] = await Promise.all([
    db
      .select({
        questionId: questions.id,
        stem: questions.stem,
        difficulty: questions.difficulty,
        estimatedSeconds: questions.estimatedSeconds,
        subtest: examQuestions.subtest,
        orderIndex: examQuestions.orderIndex,
      })
      .from(examQuestions)
      .innerJoin(questions, eq(examQuestions.questionId, questions.id))
      .where(eq(examQuestions.examPackageId, session.examPackageId))
      .orderBy(asc(examQuestions.orderIndex)),
    db
      .select()
      .from(questionOptions)
      .innerJoin(examQuestions, eq(questionOptions.questionId, examQuestions.questionId))
      .where(eq(examQuestions.examPackageId, session.examPackageId))
      .orderBy(asc(questionOptions.orderIndex)),
    db
      .select()
      .from(questionExplanations)
      .innerJoin(examQuestions, eq(questionExplanations.questionId, examQuestions.questionId))
      .where(eq(examQuestions.examPackageId, session.examPackageId)),
    db
      .select({
        id: questionMedia.id,
        questionId: questionMedia.questionId,
        altText: questionMedia.altText,
      })
      .from(questionMedia)
      .innerJoin(examQuestions, eq(questionMedia.questionId, examQuestions.questionId))
      .where(eq(examQuestions.examPackageId, session.examPackageId)),
    db
      .select()
      .from(userAnswers)
      .where(
        and(
          eq(userAnswers.sessionType, "exam"),
          eq(userAnswers.sessionId, session.id),
          eq(userAnswers.userId, actor.id),
        ),
      ),
    db
      .select()
      .from(questionTimeTracking)
      .where(
        and(
          eq(questionTimeTracking.sessionType, "exam"),
          eq(questionTimeTracking.sessionId, session.id),
          eq(questionTimeTracking.userId, actor.id),
        ),
      ),
  ]);

  const ansMap = new Map(ansRows.map((a) => [a.questionId, a.selectedOptionId]));
  const timeMap = new Map(timeRows.map((t) => [t.questionId, t.durationSeconds]));
  const expMap = new Map(
    expRows.map((e) => [e.question_explanations.questionId, e.question_explanations]),
  );

  const categoryBreakdown = safeParseBreakdown(result.categoryBreakdownJson);
  const difficultyBreakdown = safeParseBreakdown(result.difficultyBreakdownJson);

  return (
    <PageContainer>
      <PageHeader
        title={`Hasil: ${pkg?.title ?? "Simulasi CBT"}`}
        description="Ringkasan nilai akhir, analisis kategori & kesulitan, waktu pengerjaan, dan pembahasan lengkap."
        actions={
          <Link href="/results">
            <Button variant="outline" size="sm">
              Semua Riwayat
            </Button>
          </Link>
        }
      />

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Nilai Akhir</CardTitle>
            <p className="text-2xl font-bold text-blue-900">
              {result.totalScore} / {result.maxPossibleScore}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Akurasi</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {result.accuracyPercent}%
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Benar</CardTitle>
            <p className="text-2xl font-bold text-emerald-700">
              {result.correctCount}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Salah / Kosong</CardTitle>
            <p className="text-2xl font-bold text-red-700">
              {result.wrongCount} / {result.unansweredCount}
            </p>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-xs text-slate-500">Total Waktu</CardTitle>
            <p className="text-2xl font-bold text-slate-900">
              {result.totalDurationSeconds} dtk
            </p>
          </CardHeader>
        </Card>
      </div>

      {/* Breakdowns */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Analisis per Kategori</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {categoryBreakdown.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <span className="font-medium text-slate-800">{item.label}</span>
                <span className="text-slate-600">
                  Skor {item.score}/{item.maxScore} · Akurasi {item.accuracyPercent}%
                </span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Analisis per Tingkat Kesulitan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {difficultyBreakdown.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0"
              >
                <span className="font-medium text-slate-800">{item.label}</span>
                <span className="text-slate-600">
                  {item.correct}/{item.total} benar ({item.accuracyPercent}%)
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Discussion per Question */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Pembahasan &amp; Analisis Waktu per Soal
        </h2>
        {qRows.map((q, idx) => {
          const selectedId = ansMap.get(q.questionId) ?? null;
          const timeSpent = timeMap.get(q.questionId) ?? 0;
          const opts = optRows
            .filter((o) => o.question_options.questionId === q.questionId)
            .map((o) => o.question_options);
          const selectedOpt = opts.find((o) => o.id === selectedId);
          const isCorrect = Boolean(selectedOpt?.isCorrect);
          const exp = expMap.get(q.questionId);
          const qMedia = mediaRows.filter((m) => m.questionId === q.questionId);

          return (
            <Card key={q.questionId}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{q.subtest}</Badge>
                    <Badge variant="outline">
                      {DIFFICULTY_LABELS[q.difficulty as QuestionDifficulty] ?? q.difficulty}
                    </Badge>
                    <span className="text-sm font-semibold text-slate-900">
                      Soal #{idx + 1}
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
                          ? "Benar"
                          : "Perlu Dipelajari Ulang"}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-500">
                    Waktu aktual: {timeSpent} dtk (estimasi {q.estimatedSeconds} dtk)
                  </span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {qMedia.length > 0 ? (
                  <div className="space-y-2">
                    {qMedia.map((m) => (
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
                <p className="text-sm leading-relaxed text-slate-900">{q.stem}</p>
                <div className="space-y-1.5 text-sm">
                  {opts.map((o) => (
                    <div
                      key={o.id}
                      className={`rounded-md border px-3 py-2 ${
                        o.isCorrect
                          ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                          : o.id === selectedId
                            ? "border-red-300 bg-red-50 text-red-900"
                            : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <span className="font-semibold">{o.label}.</span> {o.content}{" "}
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
    </PageContainer>
  );
}
