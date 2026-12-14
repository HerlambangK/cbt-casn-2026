import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Lightbulb,
} from "lucide-react";
import { parseStructuredExplanation } from "@/lib/validations/question-content";

interface ParsedExplanation {
  keySummary: string | null;
  coreConcept: string | null;
  thinkingWay: string | null;
  mainBody: string[];
  distractors: string[];
  trap: string | null;
  quickTip: string | null;
  tkpRubricNotice: string | null;
}

function parseTextExplanation(raw: string): ParsedExplanation {
  let text = raw.replace(/\r\n/g, "\n").trim();

  let keySummary: string | null = null;
  const keyMatch =
    /^(Kunci(?:\s+Jawaban)?:\s*[A-E](?:\.[^.\n]+)?|Urutan skor(?: tertinggi)?:\s*[^\n]+)/i.exec(
      text,
    );
  if (keyMatch) {
    keySummary = keyMatch[1]?.trim() ?? null;
    text = text.slice(keyMatch[0].length).trim();
  }

  const lines = text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((l) => l.trim())
    .filter(Boolean);

  return {
    keySummary,
    coreConcept: null,
    thinkingWay: null,
    mainBody: lines,
    distractors: [],
    trap: null,
    quickTip: null,
    tkpRubricNotice: null,
  };
}

export function ExplanationCard({
  content,
  structuredJson,
  mediaId,
  referenceNote,
}: {
  content: string;
  structuredJson?: string | null;
  mediaId?: string | null;
  referenceNote?: string | null;
}) {
  const structured = parseStructuredExplanation(structuredJson);
  const parsed: ParsedExplanation = structured
    ? {
        keySummary: structured.answer,
        coreConcept: structured.concept,
        thinkingWay: structured.thinkingWay ?? null,
        mainBody: structured.steps,
        distractors: Object.entries(structured.optionAnalysis).map(
          ([k, v]) => `${k}. ${v}`,
        ),
        trap: structured.trap ?? null,
        quickTip: structured.shortcut ?? null,
        tkpRubricNotice: structured.tkpRubricNotice ?? null,
      }
    : parseTextExplanation(content);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/90 p-5 text-sm text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <span className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpenCheck className="h-5 w-5 text-blue-900" aria-hidden="true" />
          Pembahasan Mudah Dipahami
        </span>
      </div>

      {parsed.keySummary ? (
        <div className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
              Jawaban Tepat
            </p>
            <p className="mt-0.5 text-sm font-semibold leading-relaxed">
              {parsed.keySummary}
            </p>
          </div>
        </div>
      ) : null}

      {parsed.coreConcept ? (
        <div className="rounded-lg border border-blue-200 bg-blue-50/80 p-3.5 text-blue-950">
          <p className="text-xs font-bold uppercase tracking-wide text-blue-800">
            1. Inti yang Diuji
          </p>
          <p className="mt-1 leading-relaxed">{parsed.coreConcept}</p>
        </div>
      ) : null}

      {parsed.thinkingWay ? (
        <div className="rounded-lg border border-slate-200 bg-white p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-indigo-800">
            <Compass className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            2. Cara Berpikir Gampang
          </p>
          <p className="mt-1 leading-relaxed text-slate-700">
            {parsed.thinkingWay}
          </p>
        </div>
      ) : null}

      {mediaId ? (
        <figure className="rounded-lg border border-emerald-200 bg-white p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-800">
            Ilustrasi Visual Penjelasan
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/media/${mediaId}`}
            alt="Ilustrasi visual penjelasan jawaban"
            className="mx-auto max-h-72 max-w-full object-contain"
          />
        </figure>
      ) : null}

      {parsed.mainBody.length > 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            3. Langkah Demi Langkah
          </p>
          <ol className="space-y-2 text-sm leading-relaxed text-slate-800">
            {parsed.mainBody.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-md bg-slate-50 px-3 py-2"
              >
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-900 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span>{step.replace(/^Langkah\s*\d+\s*:\s*/i, "")}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {parsed.distractors.length > 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
            <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            4. Mengapa Pilihan Lain Kurang Tepat / Urutan Skor
          </p>
          <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
            {parsed.distractors.map((d, idx) => {
              const letter = d.slice(0, 1);
              const body = d.slice(2).trim();
              const isBest =
                d.includes("BENAR") || d.includes("Skor 5");
              return (
                <li
                  key={idx}
                  className={`flex items-start gap-2 rounded-md border px-3 py-2 ${
                    isBest
                      ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                      : "border-slate-100 bg-slate-50/70"
                  }`}
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 text-[11px] font-bold text-white">
                    {letter}
                  </span>
                  <span>{body || d}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {parsed.quickTip ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50/80 p-3.5 text-amber-950">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-800">
              <Lightbulb className="h-4 w-4" aria-hidden="true" />
              Trik Cepat
            </p>
            <p className="mt-1 text-xs leading-relaxed">{parsed.quickTip}</p>
          </div>
        ) : null}

        {parsed.trap ? (
          <div className="rounded-lg border border-red-200 bg-red-50/70 p-3.5 text-red-950">
            <p className="text-xs font-bold uppercase tracking-wide text-red-800">
              Waspadai Jebakan Ini
            </p>
            <p className="mt-1 text-xs leading-relaxed">{parsed.trap}</p>
          </div>
        ) : null}
      </div>

      {parsed.tkpRubricNotice ? (
        <p className="text-xs italic text-slate-600">
          Catatan: {parsed.tkpRubricNotice}
        </p>
      ) : null}

      {referenceNote ? (
        <p className="text-xs text-slate-500">Sumber: {referenceNote}</p>
      ) : null}
    </div>
  );
}
