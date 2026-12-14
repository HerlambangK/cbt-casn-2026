import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { PDFParse } from "pdf-parse";
import type { QuestionDifficulty, QuestionType } from "@/constants/enums";
import { db } from "@/lib/db/client";
import {
  auditLogs,
  categories,
  materials,
  materialSections,
  questionExplanations,
  questionMedia,
  questionOptions,
  questions,
  sourceDocuments,
  sourceReferences,
  topics,
  users,
} from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { createId, slugify } from "@/lib/utils/id";
import { sanitizeSvgContent } from "@/lib/utils/svg-sanitizer";

interface ParsedQuestion {
  number: number;
  subtest: "TWK" | "TIU" | "TKP";
  topicSlug: string;
  questionType: QuestionType;
  difficulty: QuestionDifficulty;
  stem: string;
  options: Array<{
    label: string;
    content: string;
    isCorrect: boolean;
    scoreWeight: number;
  }>;
  explanation: string;
  pageNumber: number;
  isOftenTested: boolean;
  oftenTestedEvidence: string | null;
  svgSpec?: {
    title: string;
    altText: string;
    mediaType: "visual_series" | "pattern" | "logic_diagram";
    svgContent: string;
  };
}

function buildModul2Q18Svg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 170" width="680" height="170" role="img" aria-label="Deret gambar 4 kotak: Kotak 1 panah atas 1 titik kiri, Kotak 2 panah kanan 2 titik kiri, Kotak 3 panah bawah 3 titik kiri, Kotak 4 tanda tanya">
  <rect width="680" height="170" fill="#f8fafc" rx="8"/>
  <!-- Box 1 -->
  <g transform="translate(20,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#1e293b" stroke-width="2" rx="6"/>
    <circle cx="18" cy="30" r="5" fill="#0f172a"/>
    <path d="M68 90 L68 35 M52 50 L68 35 L84 50" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="60" y="140" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#334155">Kotak 1</text>
  </g>
  <text x="158" y="85" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#475569">→</text>
  <!-- Box 2 -->
  <g transform="translate(180,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#1e293b" stroke-width="2" rx="6"/>
    <circle cx="18" cy="30" r="5" fill="#0f172a"/>
    <circle cx="18" cy="52" r="5" fill="#0f172a"/>
    <path d="M40 60 L95 60 M80 44 L95 60 L80 76" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="60" y="140" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#334155">Kotak 2</text>
  </g>
  <text x="318" y="85" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#475569">→</text>
  <!-- Box 3 -->
  <g transform="translate(340,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#1e293b" stroke-width="2" rx="6"/>
    <circle cx="18" cy="30" r="5" fill="#0f172a"/>
    <circle cx="18" cy="52" r="5" fill="#0f172a"/>
    <circle cx="18" cy="74" r="5" fill="#0f172a"/>
    <path d="M68 30 L68 85 M52 70 L68 85 L84 70" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="60" y="140" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#334155">Kotak 3</text>
  </g>
  <text x="478" y="85" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#475569">→</text>
  <!-- Box 4 (?) -->
  <g transform="translate(500,20)">
    <rect width="120" height="120" fill="#e0e7ff" stroke="#1e3a8a" stroke-width="2.5" stroke-dasharray="6 4" rx="6"/>
    <text x="60" y="72" text-anchor="middle" font-size="40" font-weight="bold" font-family="sans-serif" fill="#1e3a8a">?</text>
    <text x="60" y="140" text-anchor="middle" font-size="13" font-family="sans-serif" fill="#334155">Kotak 4</text>
  </g>
</svg>`;
}

function buildModul2Q19Svg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 175" width="680" height="175" role="img" aria-label="Analogi gambar: Gambar 1 lingkaran putih luar persegi hitam dalam menjadi Gambar 2 persegi hitam luar lingkaran putih dalam; Gambar 3 segitiga hitam luar lingkaran putih dalam menjadi Gambar 4 tanda tanya">
  <rect width="680" height="175" fill="#f8fafc" rx="8"/>
  <!-- Gambar 1 -->
  <g transform="translate(20,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" rx="6"/>
    <circle cx="60" cy="60" r="42" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
    <rect x="44" y="44" width="32" height="32" fill="#0f172a"/>
    <text x="60" y="142" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#334155">Gambar 1</text>
  </g>
  <text x="155" y="86" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#475569">:</text>
  <!-- Gambar 2 -->
  <g transform="translate(170,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" rx="6"/>
    <rect x="20" y="20" width="80" height="80" fill="#0f172a"/>
    <circle cx="60" cy="60" r="18" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
    <text x="60" y="142" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#334155">Gambar 2</text>
  </g>
  <text x="325" y="86" text-anchor="middle" font-size="22" font-weight="bold" font-family="sans-serif" fill="#1e3a8a">=</text>
  <!-- Gambar 3 -->
  <g transform="translate(360,20)">
    <rect width="120" height="120" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5" rx="6"/>
    <polygon points="60,16 104,98 16,98" fill="#0f172a"/>
    <circle cx="60" cy="68" r="16" fill="#ffffff"/>
    <text x="60" y="142" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#334155">Gambar 3</text>
  </g>
  <text x="495" y="86" text-anchor="middle" font-size="22" font-family="sans-serif" fill="#475569">:</text>
  <!-- Gambar 4 (?) -->
  <g transform="translate(510,20)">
    <rect width="120" height="120" fill="#e0e7ff" stroke="#1e3a8a" stroke-width="2.5" stroke-dasharray="6 4" rx="6"/>
    <text x="60" y="72" text-anchor="middle" font-size="40" font-weight="bold" font-family="sans-serif" fill="#1e3a8a">?</text>
    <text x="60" y="142" text-anchor="middle" font-size="12" font-family="sans-serif" fill="#334155">Gambar 4</text>
  </g>
</svg>`;
}

function buildModul2Q20Svg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" width="360" height="360" role="img" aria-label="Matriks gambar 3 kali 3: Baris 1 lingkaran putih, persegi putih, segitiga putih; Baris 2 persegi hitam, segitiga hitam, lingkaran hitam; Baris 3 segitiga putih bertitik, lingkaran putih bertitik, kotak tanda tanya">
  <rect width="360" height="360" fill="#f8fafc" rx="8"/>
  <g stroke="#1e293b" stroke-width="2" fill="#ffffff">
    <rect x="20" y="20" width="100" height="100"/>
    <rect x="130" y="20" width="100" height="100"/>
    <rect x="240" y="20" width="100" height="100"/>
    <rect x="20" y="130" width="100" height="100"/>
    <rect x="130" y="130" width="100" height="100"/>
    <rect x="240" y="130" width="100" height="100"/>
    <rect x="20" y="240" width="100" height="100"/>
    <rect x="130" y="240" width="100" height="100"/>
    <rect x="240" y="240" width="100" height="100" fill="#e0e7ff" stroke="#1e3a8a" stroke-dasharray="5 4"/>
  </g>
  <!-- Row 1: white outline -->
  <circle cx="70" cy="70" r="28" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
  <rect x="152" y="42" width="56" height="56" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
  <polygon points="290,40 318,96 262,96" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
  <!-- Row 2: solid black -->
  <rect x="42" y="152" width="56" height="56" fill="#0f172a"/>
  <polygon points="180,150 208,206 152,206" fill="#0f172a"/>
  <circle cx="290" cy="180" r="28" fill="#0f172a"/>
  <!-- Row 3: white + center dot -->
  <polygon points="70,260 98,316 42,316" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
  <circle cx="70" cy="296" r="5" fill="#0f172a"/>
  <circle cx="180" cy="290" r="28" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
  <circle cx="180" cy="290" r="5" fill="#0f172a"/>
  <!-- ? -->
  <text x="290" y="302" text-anchor="middle" font-size="36" font-weight="bold" font-family="sans-serif" fill="#1e3a8a">?</text>
</svg>`;
}

function parseDifficultyTag(line: string): QuestionDifficulty {
  const lower = line.toLowerCase();
  if (lower.includes("sangat sulit") || lower.includes("hots")) return "very_hard";
  if (lower.includes("sulit")) return "hard";
  if (lower.includes("mudah")) return "easy";
  return "medium";
}

function parseQuestionsFromModul2(text: string): ParsedQuestion[] {
  const lines = text.split("\n").map((l) => l.trim());
  const parsed: ParsedQuestion[] = [];

  // Extract question blocks 1..30 between Bagian 3 and Bagian 6
  const startIdx = lines.findIndex((l) => l.startsWith("Bagian 3:"));
  const endIdx = lines.findIndex((l) => l.startsWith("Bagian 6:"));
  const qLines = lines.slice(startIdx, endIdx);

  let currentPage = 3;
  let current: {
    number: number;
    stemLines: string[];
    options: Array<{ label: string; content: string }>;
    pageNumber: number;
  } | null = null;

  for (const line of qLines) {
    const pageMatch = /^-- (\d+) of \d+ --$/.exec(line);
    if (pageMatch) {
      currentPage = Number(pageMatch[1]) + 1;
      continue;
    }
    if (
      !line ||
      line.startsWith("Modul Master SKD") ||
      line.startsWith("Bagian 3:") ||
      line.startsWith("Bagian 4:") ||
      line.startsWith("Bagian 5:")
    ) {
      continue;
    }

    const qStart = /^(\d+)\.\s+(.+)$/.exec(line);
    if (qStart) {
      if (current) {
        parsed.push({
          number: current.number,
          subtest:
            current.number <= 10
              ? "TWK"
              : current.number <= 20
                ? "TIU"
                : "TKP",
          topicSlug:
            current.number <= 10
              ? "konsensus-kebangsaan"
              : current.number <= 17
                ? "penalaran-numerik-verbal"
                : current.number <= 20
                  ? "tiu-figural-matriks"
                  : "tkp-adaptasi-tik",
          questionType:
            current.number <= 20 ? "single_choice" : "weighted_choice",
          difficulty: "hard",
          stem: current.stemLines.join(" ").trim(),
          options: current.options.map((o) => ({
            ...o,
            isCorrect: false,
            scoreWeight: 0,
          })),
          explanation: "",
          pageNumber: current.pageNumber,
          isOftenTested: false,
          oftenTestedEvidence: null,
        });
      }
      current = {
        number: Number(qStart[1]),
        stemLines: [qStart[2] ?? ""],
        options: [],
        pageNumber: currentPage,
      };
      continue;
    }

    const optMatch = /^([A-E])\.\s+(.+)$/.exec(line);
    if (optMatch && current) {
      current.options.push({
        label: optMatch[1] ?? "A",
        content: optMatch[2] ?? "",
      });
      continue;
    }

    if (current) {
      if (current.options.length > 0) {
        const last = current.options[current.options.length - 1];
        if (last) last.content += " " + line;
      } else if (!["1", "2", "3", "4", "→", "?", ":", "=", "Gambar 1", "Gambar 2", "Gambar 3", "Gambar 4"].includes(line)) {
        current.stemLines.push(line);
      }
    }
  }

  if (current) {
    parsed.push({
      number: current.number,
      subtest:
        current.number <= 10 ? "TWK" : current.number <= 20 ? "TIU" : "TKP",
      topicSlug:
        current.number <= 10
          ? "konsensus-kebangsaan"
          : current.number <= 17
            ? "penalaran-numerik-verbal"
            : current.number <= 20
              ? "tiu-figural-matriks"
              : "tkp-adaptasi-tik",
      questionType: current.number <= 20 ? "single_choice" : "weighted_choice",
      difficulty: "hard",
      stem: current.stemLines.join(" ").trim(),
      options: current.options.map((o) => ({
        ...o,
        isCorrect: false,
        scoreWeight: 0,
      })),
      explanation: "",
      pageNumber: current.pageNumber,
      isOftenTested: false,
      oftenTestedEvidence: null,
    });
  }

  // Parse Bagian 6 keys & explanations
  const expLines = lines.slice(endIdx);
  for (let i = 0; i < expLines.length; i++) {
    const line = expLines[i] ?? "";
    const keyTwkTiu = /^(\d+)\.\s+Kunci Jawaban:\s*([A-E])\b(.*)$/.exec(line);
    const keyTkp = /^(\d+)\.\s+Urutan Skor:\s*(.+)$/.exec(line);

    if (keyTwkTiu) {
      const num = Number(keyTwkTiu[1]);
      const ans = keyTwkTiu[2];
      const q = parsed.find((item) => item.number === num);
      if (q) {
        q.difficulty = parseDifficultyTag(keyTwkTiu[3] ?? "");
        q.isOftenTested = line.includes("★");
        q.oftenTestedEvidence = q.isOftenTested
          ? "Ditandai [★] pada Modul 2 Edisi HOTS & Figural (KepmenPANRB 674/2026)"
          : null;
        for (const o of q.options) {
          o.isCorrect = o.label === ans;
          o.scoreWeight = o.isCorrect ? 5 : 0;
        }
        const expParts: string[] = [];
        for (let j = i + 1; j < expLines.length; j++) {
          const next = expLines[j] ?? "";
          if (/^\d+\.\s+(Kunci Jawaban|Urutan Skor):/.test(next)) break;
          if (next.startsWith("Modul Master SKD") || /^-- \d+ of \d+ --$/.test(next)) continue;
          if (next.startsWith("Pembahasan ")) break;
          if (next) expParts.push(next);
        }
        q.explanation = expParts.join(" ").trim();
      }
    } else if (keyTkp) {
      const num = Number(keyTkp[1]);
      const rest = keyTkp[2] ?? "";
      const q = parsed.find((item) => item.number === num);
      if (q) {
        q.difficulty = parseDifficultyTag(rest);
        q.isOftenTested = line.includes("★");
        q.oftenTestedEvidence = q.isOftenTested
          ? "Ditandai [★] pada Modul 2 Edisi HOTS & Figural (KepmenPANRB 674/2026)"
          : null;
        const weights = new Map<string, number>();
        for (const m of rest.matchAll(/([A-E])\((\d)\)/g)) {
          weights.set(m[1] ?? "A", Number(m[2]));
        }
        for (const o of q.options) {
          const w = weights.get(o.label) ?? 1;
          o.scoreWeight = w;
          o.isCorrect = w === 5;
        }
        const expParts: string[] = [];
        for (let j = i + 1; j < expLines.length; j++) {
          const next = expLines[j] ?? "";
          if (/^\d+\.\s+(Kunci Jawaban|Urutan Skor):/.test(next)) break;
          if (next.startsWith("Modul Master SKD") || /^-- \d+ of \d+ --$/.test(next)) continue;
          if (next) expParts.push(next);
        }
        q.explanation = expParts.join(" ").trim();
      }
    }
  }

  // Attach SVG diagrams to TIU Figural Q18, Q19, Q20
  for (const q of parsed) {
    if (q.number === 18) {
      q.svgSpec = {
        title: "TIU Figural Serial Gambar (Modul 2 No. 18)",
        altText: "Deret 4 kotak: panah berputar searah jarum jam 90 derajat dengan 1, 2, 3 titik hitam di sisi kiri",
        mediaType: "visual_series",
        svgContent: buildModul2Q18Svg(),
      };
    } else if (q.number === 19) {
      q.svgSpec = {
        title: "TIU Figural Analogi Gambar (Modul 2 No. 19)",
        altText: "Analogi bentuk luar-dalam yang bertukar posisi sambil mempertahankan warna",
        mediaType: "pattern",
        svgContent: buildModul2Q19Svg(),
      };
    } else if (q.number === 20) {
      q.svgSpec = {
        title: "TIU Figural Matriks 3x3 (Modul 2 No. 20)",
        altText: "Matriks 3x3 lingkaran, persegi, segitiga dengan variasi putih polos, hitam penuh, dan putih bertitik",
        mediaType: "logic_diagram",
        svgContent: buildModul2Q20Svg(),
      };
    }
  }

  return parsed.filter((q) => q.options.length >= 2 && q.explanation.length > 0);
}

async function runImport(): Promise<void> {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@gmail.com"))
    .limit(1);

  if (!admin) {
    throw new Error("Admin user admin@gmail.com not found. Run seed first.");
  }

  const now = Date.now();
  const storage = getStorageProvider();
  const pdfDir = path.resolve(process.cwd(), "Materi dan soal");
  const pdfFiles = fs
    .readdirSync(pdfDir)
    .filter((f) => f.endsWith(".pdf"))
    .sort();

  const docIdByFile = new Map<string, string>();
  const modul2Texts: { text: string; pages: number } = { text: "", pages: 20 };

  // 1. Register all 7 PDFs in source_documents
  for (const fileName of pdfFiles) {
    const existing = await db
      .select({ id: sourceDocuments.id })
      .from(sourceDocuments)
      .where(eq(sourceDocuments.fileName, fileName))
      .limit(1);

    const buf = fs.readFileSync(path.join(pdfDir, fileName));
    const parser = new PDFParse({ data: buf });
    const info = await parser.getInfo();
    const textRes = await parser.getText();
    await parser.destroy();
    const extracted = textRes.text ?? "";

    if (fileName.includes("Modul 2")) {
      modul2Texts.text = extracted;
      modul2Texts.pages = info.total;
    }

    if (existing[0]) {
      docIdByFile.set(fileName, existing[0].id);
      continue;
    }

    const stored = await storage.putObject({
      folder: "source-pdfs",
      fileName,
      buffer: buf,
    });
    const docId = createId();
    await db.insert(sourceDocuments).values({
      id: docId,
      title: fileName.replace(/\.pdf$/i, ""),
      fileName,
      storageKey: stored.storageKey,
      mimeType: "application/pdf",
      fileSize: stored.sizeBytes,
      versionLabel: "2026.1",
      pageCount: info.total,
      needsOcr: extracted.trim().length < 40,
      extractedTextJson: JSON.stringify({
        preview: extracted.slice(0, 4000),
        needsOcr: false,
      }),
      uploadedBy: admin.id,
      createdAt: now,
      updatedAt: now,
    });
    docIdByFile.set(fileName, docId);
  }

  // 2. Ensure Categories & Topics
  const catMap = new Map<string, string>();
  for (const sub of ["TWK", "TIU", "TKP"] as const) {
    const slug = sub.toLowerCase();
    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, slug))
      .limit(1);
    if (cat) catMap.set(sub, cat.id);
  }

  const topicDefs = [
    { slug: "kisi-kisi-casn-2026", name: "Kisi-Kisi & Strategi SKD 2026", subtest: "TWK" },
    { slug: "konsensus-kebangsaan", name: "Empat Konsensus Kebangsaan & Integritas", subtest: "TWK" },
    { slug: "bahasa-indonesia-evaluatif", name: "Bahasa Indonesia Evaluatif (EYD V)", subtest: "TWK" },
    { slug: "penalaran-numerik-verbal", name: "TIU Verbal (Induktif/Silogisme) & Numerik", subtest: "TIU" },
    { slug: "tiu-figural-matriks", name: "TIU Figural (Serial, Analogi & Matriks 3×3)", subtest: "TIU" },
    { slug: "tkp-adaptasi-tik", name: "TKP HOTS & Adaptasi Perkembangan TIK", subtest: "TKP" },
  ];

  const topicIdBySlug = new Map<string, string>();
  for (const t of topicDefs) {
    const [existing] = await db
      .select({ id: topics.id })
      .from(topics)
      .where(eq(topics.slug, t.slug))
      .limit(1);
    if (existing) {
      topicIdBySlug.set(t.slug, existing.id);
    } else {
      const id = createId();
      await db.insert(topics).values({
        id,
        categoryId: catMap.get(t.subtest)!,
        name: t.name,
        slug: t.slug,
        orderIndex: 10,
        createdAt: now,
        updatedAt: now,
      });
      topicIdBySlug.set(t.slug, id);
    }
  }

  // 3. Import Structured Learning Materials (status: draft per PRD.md rule)
  const kisiDocId =
    docIdByFile.get("KisiKisi120SoalPembahasanCATBKNCASN2026.pdf") ??
    Array.from(docIdByFile.values())[0]!;
  const modul2DocId =
    docIdByFile.get("Buku Latihan Soal CAT BKN CPNS SKD 2026 - Modul 2 (Edisi HOTS & Figural).pdf") ??
    kisiDocId;

  const curatedMaterials = [
    {
      slug: "kisi-kisi-skd-casn-2026-kepmenpanrb-674",
      topicSlug: "kisi-kisi-casn-2026",
      docId: kisiDocId,
      page: 2,
      title: "Peta Kisi-Kisi Resmi SKD CPNS 2026 (KepmenPANRB No. 674/2026)",
      summary: "Struktur 110 soal (100 menit), nilai ambang batas (TWK 65, TIU 80, TKP 166), dan 4 pembaruan kritis 2026.",
      content: "Berdasarkan KepmenPANRB Nomor 674 Tahun 2026, seleksi SKD CPNS 2026 terdiri atas 110 butir soal berdurasi 100 menit (130 menit untuk disabilitas sensorik netra) dengan skor maksimal 550.",
      sections: [
        {
          heading: "1. Struktur Soal & Nilai Ambang Batas Umum",
          content: "TWK: 30 soal (Benar +5, Salah/Kosong 0, NAB 65, Maks 150). TIU: 35 soal (Benar +5, Salah/Kosong 0, NAB 80, Maks 175). TKP: 45 soal (Opsi 1–5, Kosong 0, NAB 166, Maks 225). Total minimal kumulatif 311 dengan syarat lolos seluruh subtes.",
        },
        {
          heading: "2. Empat Pembaruan Kritis Kisi-Kisi 2026",
          content: "(1) TWK menegaskan Empat Konsensus Kebangsaan & literasi evaluatif Bahasa Indonesia; (2) TIU Verbal mengganti Analogi Kata dengan Penalaran Induktif; (3) TIU Numerik memperluas Perbandingan Kuantitatif menjadi 2–3 data (P, Q, R); (4) TIU Figural mengganti Ketidaksamaan Gambar dengan Penalaran Matriks 3×3.",
        },
      ],
    },
    {
      slug: "trik-cepat-tiu-figural-matriks-3x3",
      topicSlug: "tiu-figural-matriks",
      docId: modul2DocId,
      page: 2,
      title: "Strategi & Trik Cepat TIU Figural Matriks 3×3 dan Serial",
      summary: "Metode memecah elemen visual (bentuk luar, isian/arsiran, dan rotasi) untuk menyelesaikan soal figural di bawah 45 detik.",
      content: "Pada kisi-kisi 2026, Ketidaksamaan Gambar dihapus dan digantikan oleh Penalaran Matriks 3×3 bersama Serial serta Analogi Gambar.",
      sections: [
        {
          heading: "1. Teknik Pemecahan Elemen Visual",
          content: "Jangan menebak gambar utuh sekaligus. Pecah gambar menjadi 2–3 komponen independen: bentuk luar, warna/arsiran/titik, dan arah rotasi.",
        },
        {
          heading: "2. Cek Pola Baris dan Kolom",
          content: "Periksa konsistensi perubahan dari kiri ke kanan per baris, lalu konfirmasi dengan pola atas ke bawah per kolom sebelum mengeliminasi opsi.",
        },
      ],
    },
    {
      slug: "saringan-3-lapis-twk-dan-tkp-hots",
      topicSlug: "tkp-adaptasi-tik",
      docId: modul2DocId,
      page: 2,
      title: "Saringan 3 Lapis Soal HOTS TWK & TKP (Termasuk Etika AI/TIK)",
      summary: "Kerangka pengambilan keputusan untuk membedakan opsi pengecoh bernilai 4 vs nilai 5 pada studi kasus ASN 2026.",
      content: "Pada soal HOTS TWK dan TKP, seluruh opsi sering tampak baik. Gunakan saringan 3 lapis untuk memastikan pilihan paling sesuai regulasi ASN.",
      sections: [
        {
          heading: "1. Lapis Kewenangan, Akar Masalah, dan Objektivitas",
          content: "(1) Apakah sesuai kewenangan & hukum/SOP? (2) Apakah menyelesaikan akar masalah jangka panjang? (3) Apakah menjaga objektivitas dan kepentingan publik di atas kepentingan pribadi?",
        },
        {
          heading: "2. Etika Adaptasi TIK & Keamanan Data",
          content: "Penggunaan AI publik dilarang untuk data rahasia negara atau data pribadi warga. Selalu lakukan anonimisasi, gunakan alat resmi instansi, dan verifikasi akurasi output secara mandiri.",
        },
      ],
    },
  ];

  let materialsImported = 0;
  for (const mat of curatedMaterials) {
    const [existing] = await db
      .select({ id: materials.id })
      .from(materials)
      .where(eq(materials.slug, mat.slug))
      .limit(1);
    if (existing) continue;

    const refId = createId();
    await db.insert(sourceReferences).values({
      id: refId,
      sourceDocumentId: mat.docId,
      pageNumber: mat.page,
      excerpt: mat.summary,
      confidenceNote: "Diekstrak langsung dari dokumen PDF sumber.",
      needsVerification: true,
      createdAt: now,
    });

    const matId = createId();
    await db.insert(materials).values({
      id: matId,
      topicId: topicIdBySlug.get(mat.topicSlug)!,
      sourceReferenceId: refId,
      title: mat.title,
      slug: mat.slug,
      summary: mat.summary,
      content: mat.content,
      status: "draft",
      estimatedReadMinutes: 6,
      createdBy: admin.id,
      updatedBy: admin.id,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(materialSections).values(
      mat.sections.map((sec, idx) => ({
        id: createId(),
        materialId: matId,
        heading: sec.heading,
        anchorId: slugify(sec.heading) || `sec-${idx + 1}`,
        content: sec.content,
        orderIndex: idx + 1,
      })),
    );
    materialsImported += 1;
  }

  // 4. Import 30 HOTS & Figural Questions from Modul 2 (with SVG TIU visuals)
  const parsedQuestions = parseQuestionsFromModul2(modul2Texts.text);
  let questionsImported = 0;
  let svgsGenerated = 0;

  for (const q of parsedQuestions) {
    const existing = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.stem, q.stem))
      .limit(1);
    if (existing.length > 0) continue;

    const refId = createId();
    await db.insert(sourceReferences).values({
      id: refId,
      sourceDocumentId: modul2DocId,
      pageNumber: q.pageNumber,
      excerpt: q.stem.slice(0, 250),
      confidenceNote: `Modul 2 HOTS & Figural Halaman ${q.pageNumber}`,
      needsVerification: true,
      createdAt: now,
    });

    const qId = createId();
    await db.transaction(async (tx) => {
      await tx.insert(questions).values({
        id: qId,
        topicId: topicIdBySlug.get(q.topicSlug)!,
        sourceReferenceId: refId,
        questionType: q.questionType,
        difficulty: q.difficulty,
        stem: q.stem,
        estimatedSeconds: q.subtest === "TIU" ? 75 : 60,
        isOftenTested: q.isOftenTested,
        oftenTestedEvidence: q.oftenTestedEvidence,
        status: "draft",
        createdBy: admin.id,
        updatedBy: admin.id,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(questionOptions).values(
        q.options.map((opt, idx) => ({
          id: createId(),
          questionId: qId,
          label: opt.label,
          content: opt.content,
          isCorrect: opt.isCorrect,
          scoreWeight: opt.scoreWeight,
          orderIndex: idx + 1,
        })),
      );

      await tx.insert(questionExplanations).values({
        id: createId(),
        questionId: qId,
        content: q.explanation,
        referenceNote: `Buku Latihan Soal CAT BKN CPNS SKD 2026 - Modul 2 (Hal. ${q.pageNumber})`,
        updatedAt: now,
      });
    });

    if (q.svgSpec) {
      const cleanSvg = sanitizeSvgContent(q.svgSpec.svgContent);
      const storedSvg = await storage.putObject({
        folder: "question-media",
        fileName: `tiu-modul2-no-${q.number}.svg`,
        buffer: Buffer.from(cleanSvg, "utf-8"),
      });

      await db.insert(questionMedia).values({
        id: createId(),
        questionId: qId,
        mediaType: q.svgSpec.mediaType,
        title: q.svgSpec.title,
        storageKey: storedSvg.storageKey,
        mimeType: "image/svg+xml",
        altText: q.svgSpec.altText,
        isAiGenerated: false,
        isApproved: true,
        uploadedBy: admin.id,
        createdAt: now,
      });
      svgsGenerated += 1;
    }

    questionsImported += 1;
  }

  await db.insert(auditLogs).values({
    id: createId(),
    actorId: admin.id,
    entityType: "pdf_batch_import",
    entityId: modul2DocId,
    action: "import_materials_questions_svg",
    toStatus: "draft",
    metadataJson: JSON.stringify({
      sourceDocumentsTotal: pdfFiles.length,
      materialsImported,
      questionsImported,
      svgsGenerated,
    }),
    createdAt: now,
  });

  console.log(
    JSON.stringify({
      sourceDocumentsRegistered: pdfFiles.length,
      materialsImported,
      questionsImported,
      svgsGenerated,
    }),
  );
}

runImport()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
