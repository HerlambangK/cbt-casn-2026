import { AlertTriangle, BookOpenCheck, Compass, Lightbulb } from "lucide-react";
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

  const markers = [
    "Inti Konsep:",
    "Prinsip yang diuji:",
    "Cara Berpikir:",
    "Pembahasan:",
    "Logika Sederhana:",
    "Langkah Pengerjaan:",
    "Langkah Penyelesaian:",
    "Analisis Kasus:",
    "Analisis Data:",
    "Jebakan pilihan lain:",
    "Jebakan Opsi Lain:",
    "Jebakan Soal:",
    "Trik Cepat HOTS:",
    "Trik Cepat:",
  ];

  let normalized = text;
  for (const m of markers) {
    const escaped = m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    normalized = normalized.replace(new RegExp(`\\s*(${escaped})`, "g"), "\n$1");
  }
  normalized = normalized.replace(
    /\s+([A-E]\s*[—-]\s*skor\s*\d+:)/gi,
    "\n$1",
  );

  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let coreConcept: string | null = null;
  let thinkingWay: string | null = null;
  let quickTip: string | null = null;
  let trap: string | null = null;
  const mainBody: string[] = [];
  const distractors: string[] = [];

  for (const line of lines) {
    if (/^(Inti Konsep|Prinsip yang diuji):/i.test(line)) {
      coreConcept = line.replace(/^(Inti Konsep|Prinsip yang diuji):\s*/i, "");
    } else if (/^Cara Berpikir:/i.test(line)) {
      thinkingWay = line.replace(/^Cara Berpikir:\s*/i, "");
    } else if (/^(Trik Cepat HOTS|Trik Cepat):/i.test(line)) {
      quickTip = line.replace(/^(Trik Cepat HOTS|Trik Cepat):\s*/i, "");
    } else if (/^Jebakan Soal:/i.test(line)) {
      trap = line.replace(/^Jebakan Soal:\s*/i, "");
    } else if (/^(Jebakan pilihan lain|Jebakan Opsi Lain):/i.test(line)) {
      const rest = line.replace(
        /^(Jebakan pilihan lain|Jebakan Opsi Lain):\s*/i,
        "",
      );
      const parts = rest
        .split(/\s*;\s*(?=[A-E]\.)/)
        .map((p) => p.trim())
        .filter(Boolean);
      distractors.push(...parts);
    } else if (/^[A-E]\s*[—-]\s*skor\s*\d+:/i.test(line)) {
      distractors.push(line);
    } else {
      const cleaned = line.replace(
        /^(Pembahasan|Logika Sederhana|Langkah Pengerjaan|Langkah Penyelesaian|Analisis Kasus|Analisis Data):\s*/i,
        "",
      );
      if (cleaned) {
        const stepped = cleaned
          .split(/\s+(?=\d+\.\s+[A-Z(])/)
          .map((s) => s.trim())
          .filter(Boolean);
        mainBody.push(...stepped);
      }
    }
  }

  return {
    keySummary,
    coreConcept,
    thinkingWay,
    mainBody,
    distractors,
    trap,
    quickTip,
    tkpRubricNotice: null,
  };
}

export function ExplanationCard({
  content,
  structuredJson,
  referenceNote,
}: {
  content: string;
  structuredJson?: string | null;
  referenceNote?: string | null;
}) {
  const structured = parseStructuredExplanation(structuredJson);
  const parsed: ParsedExplanation = structured
    ? {
        keySummary: `Jawaban: ${structured.answer}`,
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
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/80 p-4 text-sm text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <span className="flex items-center gap-1.5 font-semibold text-slate-900">
          <BookOpenCheck className="h-4 w-4 text-blue-900" aria-hidden="true" />
          Pembahasan 7-Komponen
        </span>
        {parsed.keySummary ? (
          <span className="rounded-md bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
            {parsed.keySummary}
          </span>
        ) : null}
      </div>

      {parsed.coreConcept ? (
        <div className="rounded-md border border-blue-200 bg-blue-50/70 p-3 text-blue-950">
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
            Konsep yang Diuji
          </p>
          <p className="mt-1 leading-relaxed">{parsed.coreConcept}</p>
        </div>
      ) : null}

      {parsed.thinkingWay ? (
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <Compass className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
            Cara Berpikir
          </p>
          <p className="mt-1 leading-relaxed text-slate-700">
            {parsed.thinkingWay}
          </p>
        </div>
      ) : null}

      {parsed.mainBody.length > 0 ? (
        <div className="space-y-1.5 leading-relaxed">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Langkah Penyelesaian
          </p>
          {parsed.mainBody.map((step, idx) => (
            <p key={idx} className="text-slate-800">
              {step}
            </p>
          ))}
        </div>
      ) : null}

      {parsed.trap ? (
        <div className="rounded-md border border-red-200 bg-red-50/60 p-3 text-red-950">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
            Jebakan Soal
          </p>
          <p className="mt-1 leading-relaxed">{parsed.trap}</p>
        </div>
      ) : null}

      {parsed.distractors.length > 0 ? (
        <div className="rounded-md border border-slate-200 bg-white p-3">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            Analisis Opsi (A–E)
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
            {parsed.distractors.map((d, idx) => (
              <li
                key={idx}
                className="border-b border-slate-100 pb-1 last:border-0 last:pb-0"
              >
                {d}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {parsed.quickTip ? (
        <div className="rounded-md border border-amber-200 bg-amber-50/80 p-3 text-amber-950">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-800">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            Trik Cepat
          </p>
          <p className="mt-1 leading-relaxed">{parsed.quickTip}</p>
        </div>
      ) : null}

      {parsed.tkpRubricNotice ? (
        <p className="text-xs italic text-slate-600">
          Catatan Rubrik: {parsed.tkpRubricNotice}
        </p>
      ) : null}

      {referenceNote ? (
        <p className="text-xs text-slate-500">Sumber: {referenceNote}</p>
      ) : null}
    </div>
  );
}
