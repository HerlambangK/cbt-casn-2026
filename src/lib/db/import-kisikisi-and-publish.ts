import fs from "node:fs";
import path from "node:path";
import { and, eq, isNull } from "drizzle-orm";
import { PDFParse } from "pdf-parse";
import { DEFAULT_CASN_SCORING_CONFIG } from "@/config/scoring";
import type { QuestionDifficulty, QuestionType } from "@/constants/enums";
import { db } from "@/lib/db/client";
import {
  auditLogs,
  categories,
  examPackages,
  examQuestions,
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

interface KisiQuestion {
  number: number;
  subtest: "TWK" | "TIU" | "TKP";
  topicLabel: string;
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
}

function mapDifficulty(raw: string): QuestionDifficulty {
  const lower = raw.toLowerCase();
  if (lower.includes("paling sulit") || lower.includes("hots")) return "very_hard";
  if (lower.includes("sulit")) return "hard";
  if (lower.includes("mudah")) return "easy";
  return "medium";
}

function buildKisiFiguralSvg(num: number): {
  title: string;
  altText: string;
  mediaType: "visual_series" | "pattern" | "logic_diagram";
  svg: string;
} | null {
  const box = (x: number, y: number, w: number, h: number, inner: string, dashed = false) =>
    `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${dashed ? "#e0e7ff" : "#ffffff"}" stroke="${dashed ? "#1e3a8a" : "#1e293b"}" stroke-width="2" ${dashed ? 'stroke-dasharray="5 4"' : ""} rx="5"/>${inner}</g>`;

  switch (num) {
    case 62: {
      const arrows = [
        `<path d="M50 80 L50 22 M36 36 L50 22 L64 36" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="M20 50 L78 50 M64 36 L78 50 L64 64" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="M50 20 L50 78 M36 64 L50 78 L64 64" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
        `<path d="M80 50 L22 50 M36 36 L22 50 L36 64" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
      ];
      return {
        title: "TIU Figural Serial Rotasi Panah (No. 62)",
        altText: "Serial 5 kotak panah berputar 90 derajat searah jarum jam: atas, kanan, bawah, kiri, tanda tanya",
        mediaType: "visual_series",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 130" width="640" height="130"><rect width="640" height="130" fill="#f8fafc" rx="8"/>${arrows.map((a, i) => box(15 + i * 124, 15, 100, 100, a)).join("")}${box(15 + 4 * 124, 15, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 63: {
      const items = [
        `<circle cx="50" cy="50" r="34" fill="none" stroke="#0f172a" stroke-width="2.5"/><circle cx="50" cy="50" r="4" fill="#0f172a"/>`,
        `<rect x="16" y="16" width="68" height="68" fill="none" stroke="#0f172a" stroke-width="2.5"/><circle cx="38" cy="50" r="4" fill="#0f172a"/><circle cx="62" cy="50" r="4" fill="#0f172a"/>`,
        `<circle cx="50" cy="50" r="34" fill="none" stroke="#0f172a" stroke-width="2.5"/><circle cx="35" cy="42" r="4" fill="#0f172a"/><circle cx="65" cy="42" r="4" fill="#0f172a"/><circle cx="50" cy="64" r="4" fill="#0f172a"/>`,
        `<rect x="16" y="16" width="68" height="68" fill="none" stroke="#0f172a" stroke-width="2.5"/><circle cx="36" cy="36" r="4" fill="#0f172a"/><circle cx="64" cy="36" r="4" fill="#0f172a"/><circle cx="36" cy="64" r="4" fill="#0f172a"/><circle cx="64" cy="64" r="4" fill="#0f172a"/>`,
      ];
      return {
        title: "TIU Figural Serial Bangun & Titik (No. 63)",
        altText: "Serial 5 kotak: lingkaran 1 titik, persegi 2 titik, lingkaran 3 titik, persegi 4 titik, tanda tanya",
        mediaType: "visual_series",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 130" width="640" height="130"><rect width="640" height="130" fill="#f8fafc" rx="8"/>${items.map((a, i) => box(15 + i * 124, 15, 100, 100, a)).join("")}${box(15 + 4 * 124, 15, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 64: {
      const items = [
        `<circle cx="16" cy="16" r="6" fill="#d97706"/><polygon points="50,24 76,74 24,74" fill="#0f172a"/>`,
        `<circle cx="84" cy="16" r="6" fill="#d97706"/><polygon points="76,50 26,24 26,76" fill="none" stroke="#0f172a" stroke-width="2.5"/>`,
        `<circle cx="84" cy="84" r="6" fill="#d97706"/><polygon points="50,76 24,26 76,26" fill="#0f172a"/>`,
        `<circle cx="16" cy="84" r="6" fill="#d97706"/><polygon points="24,50 74,24 74,76" fill="none" stroke="#0f172a" stroke-width="2.5"/>`,
      ];
      return {
        title: "TIU Figural Serial Titik Sudut & Segitiga (No. 64)",
        altText: "Serial 5 kotak dengan pergerakan titik searah jarum jam dan segitiga terisi/kosong berputar 90 derajat",
        mediaType: "visual_series",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 130" width="640" height="130"><rect width="640" height="130" fill="#f8fafc" rx="8"/>${items.map((a, i) => box(15 + i * 124, 15, 100, 100, a)).join("")}${box(15 + 4 * 124, 15, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 65: {
      const items = [
        `<rect x="20" y="20" width="60" height="60" fill="none" stroke="#0f172a" stroke-width="2.5"/><line x1="28" y1="50" x2="72" y2="50" stroke="#1e3a8a" stroke-width="3"/><circle cx="14" cy="14" r="5" fill="#d97706"/>`,
        `<circle cx="50" cy="50" r="30" fill="none" stroke="#0f172a" stroke-width="2.5"/><line x1="34" y1="34" x2="66" y2="66" stroke="#1e3a8a" stroke-width="3"/><circle cx="14" cy="86" r="5" fill="#d97706"/>`,
        `<polygon points="50,18 82,78 18,78" fill="none" stroke="#0f172a" stroke-width="2.5"/><line x1="50" y1="34" x2="50" y2="72" stroke="#1e3a8a" stroke-width="3"/><circle cx="86" cy="86" r="5" fill="#d97706"/>`,
        `<rect x="20" y="20" width="60" height="60" fill="none" stroke="#0f172a" stroke-width="2.5"/><line x1="66" y1="34" x2="34" y2="66" stroke="#1e3a8a" stroke-width="3"/><circle cx="86" cy="14" r="5" fill="#d97706"/>`,
      ];
      return {
        title: "TIU Figural Serial Multi-Elemen HOTS (No. 65)",
        altText: "Serial 5 kotak dengan siklus persegi-lingkaran-segitiga, rotasi garis 45 derajat, dan titik sudut berlawanan jarum jam",
        mediaType: "visual_series",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 130" width="640" height="130"><rect width="640" height="130" fill="#f8fafc" rx="8"/>${items.map((a, i) => box(15 + i * 124, 15, 100, 100, a)).join("")}${box(15 + 4 * 124, 15, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 66: {
      return {
        title: "TIU Figural Analogi Bangun Luar-Dalam (No. 66)",
        altText: "Analogi A ke B dan C ke D dengan pertukaran bangun luar kosong dan bangun dalam gelap",
        mediaType: "pattern",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 140" width="580" height="140"><rect width="580" height="140" fill="#f8fafc" rx="8"/>${box(15, 20, 100, 100, `<circle cx="50" cy="50" r="36" fill="none" stroke="#0f172a" stroke-width="2.5"/><rect x="36" y="36" width="28" height="28" fill="#0f172a"/>`)}${box(145, 20, 100, 100, `<rect x="16" y="16" width="68" height="68" fill="#0f172a"/><circle cx="50" cy="50" r="16" fill="#ffffff"/>`)}${box(315, 20, 100, 100, `<polygon points="50,14 88,84 12,84" fill="none" stroke="#0f172a" stroke-width="2.5"/><polygon points="50,42 66,58 50,74 34,58" fill="#0f172a"/>`)}${box(445, 20, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}<text x="130" y="75" font-size="20" fill="#475569">→</text><text x="275" y="75" font-size="20" font-weight="bold" fill="#1e3a8a">::</text><text x="430" y="75" font-size="20" fill="#475569">→</text></svg>`,
      };
    }
    case 67: {
      return {
        title: "TIU Figural Analogi Duplikasi & Rotasi 45° (No. 67)",
        altText: "Analogi A persegi ke B dua belah ketupat sejajar; C panah ke atas ke D tanda tanya",
        mediaType: "pattern",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 140" width="580" height="140"><rect width="580" height="140" fill="#f8fafc" rx="8"/>${box(15, 20, 100, 100, `<rect x="26" y="26" width="48" height="48" fill="none" stroke="#0f172a" stroke-width="2.5"/>`)}${box(145, 20, 100, 100, `<polygon points="32,32 48,48 32,64 16,48" fill="none" stroke="#0f172a" stroke-width="2"/><polygon points="68,32 84,48 68,64 52,48" fill="none" stroke="#0f172a" stroke-width="2"/>`)}${box(315, 20, 100, 100, `<path d="M50 78 L50 22 M36 36 L50 22 L64 36" fill="none" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/>`)}${box(445, 20, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}<text x="130" y="75" font-size="20" fill="#475569">→</text><text x="275" y="75" font-size="20" font-weight="bold" fill="#1e3a8a">::</text><text x="430" y="75" font-size="20" fill="#475569">→</text></svg>`,
      };
    }
    case 68: {
      return {
        title: "TIU Figural Analogi Pencerminan (No. 68)",
        altText: "Analogi pencerminan pembagian vertikal kiri-kanan ke pembagian horizontal atas-bawah",
        mediaType: "pattern",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 140" width="580" height="140"><rect width="580" height="140" fill="#f8fafc" rx="8"/>${box(15, 20, 100, 100, `<rect x="18" y="20" width="32" height="60" fill="#0f172a"/><rect x="50" y="20" width="32" height="60" fill="none" stroke="#0f172a" stroke-width="2"/><circle cx="34" cy="35" r="4" fill="#ffffff"/>`)}${box(145, 20, 100, 100, `<rect x="18" y="20" width="32" height="60" fill="none" stroke="#0f172a" stroke-width="2"/><rect x="50" y="20" width="32" height="60" fill="#0f172a"/><circle cx="66" cy="35" r="4" fill="#ffffff"/>`)}${box(315, 20, 100, 100, `<rect x="20" y="18" width="60" height="32" fill="#0f172a"/><rect x="20" y="50" width="60" height="32" fill="none" stroke="#0f172a" stroke-width="2"/><circle cx="34" cy="34" r="4" fill="#ffffff"/>`)}${box(445, 20, 100, 100, `<text x="50" y="64" text-anchor="middle" font-size="34" font-weight="bold" fill="#1e3a8a">?</text>`, true)}<text x="130" y="75" font-size="20" fill="#475569">→</text><text x="275" y="75" font-size="20" font-weight="bold" fill="#1e3a8a">::</text><text x="430" y="75" font-size="20" fill="#475569">→</text></svg>`,
      };
    }
    case 69: {
      const cells = [
        `<circle cx="45" cy="45" r="24" fill="none" stroke="#0f172a" stroke-width="2.5"/>`,
        `<rect x="21" y="21" width="48" height="48" fill="#0f172a"/>`,
        `<polygon points="45,18 70,68 20,68" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`,
        `<rect x="21" y="21" width="48" height="48" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`,
        `<polygon points="45,18 70,68 20,68" fill="none" stroke="#0f172a" stroke-width="2.5"/>`,
        `<circle cx="45" cy="45" r="24" fill="#0f172a"/>`,
        `<polygon points="45,18 70,68 20,68" fill="#0f172a"/>`,
        `<circle cx="45" cy="45" r="24" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`,
      ];
      return {
        title: "TIU Figural Matriks 3x3 Latin Square (No. 69)",
        altText: "Matriks 3x3 bentuk lingkaran, persegi, segitiga dengan isian kosong, gelap, dan abu-abu",
        mediaType: "logic_diagram",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 330" width="330" height="330"><rect width="330" height="330" fill="#f8fafc" rx="8"/>${cells.map((c, idx) => box(15 + (idx % 3) * 100, 15 + Math.floor(idx / 3) * 100, 90, 90, c)).join("")}${box(215, 215, 90, 90, `<text x="45" y="57" text-anchor="middle" font-size="32" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 70: {
      const dotCounts = [1, 2, 3, 2, 3, 5, 3, 1];
      const drawDots = (n: number) =>
        Array.from({ length: n }, (_, i) => {
          const cx = 25 + (i % 3) * 20;
          const cy = n <= 3 ? 45 : 32 + Math.floor(i / 3) * 24;
          return `<circle cx="${cx}" cy="${cy}" r="5.5" fill="#0f172a"/>`;
        }).join("");
      return {
        title: "TIU Figural Matriks 3x3 Penjumlahan Titik (No. 70)",
        altText: "Matriks 3x3 penjumlahan titik: baris 1 (1,2,3), baris 2 (2,3,5), baris 3 (3,1,?)",
        mediaType: "logic_diagram",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 330" width="330" height="330"><rect width="330" height="330" fill="#f8fafc" rx="8"/>${dotCounts.map((n, idx) => box(15 + (idx % 3) * 100, 15 + Math.floor(idx / 3) * 100, 90, 90, drawDots(n))).join("")}${box(215, 215, 90, 90, `<text x="45" y="57" text-anchor="middle" font-size="32" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 71: {
      const segs = (edges: Array<"T" | "R" | "B" | "L">) =>
        [
          edges.includes("T") ? `<line x1="20" y1="20" x2="70" y2="20" stroke="#1e3a8a" stroke-width="4"/>` : "",
          edges.includes("R") ? `<line x1="70" y1="20" x2="70" y2="70" stroke="#1e3a8a" stroke-width="4"/>` : "",
          edges.includes("B") ? `<line x1="20" y1="70" x2="70" y2="70" stroke="#1e3a8a" stroke-width="4"/>` : "",
          edges.includes("L") ? `<line x1="20" y1="20" x2="20" y2="70" stroke="#1e3a8a" stroke-width="4"/>` : "",
        ].join("");
      const cells = [
        segs(["T", "L"]),
        segs(["L", "B"]),
        segs(["T", "B"]),
        segs(["T", "R", "B"]),
        segs(["R", "B", "L"]),
        segs(["T", "L"]),
        segs(["T", "R", "L"]),
        segs(["T", "B"]),
      ];
      return {
        title: "TIU Figural Matriks 3x3 Superposisi XOR (No. 71)",
        altText: "Matriks 3x3 superposisi XOR garis tepi persegi",
        mediaType: "logic_diagram",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 330" width="330" height="330"><rect width="330" height="330" fill="#f8fafc" rx="8"/>${cells.map((c, idx) => box(15 + (idx % 3) * 100, 15 + Math.floor(idx / 3) * 100, 90, 90, c)).join("")}${box(215, 215, 90, 90, `<text x="45" y="57" text-anchor="middle" font-size="32" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    case 72: {
      const frame = (col: number) =>
        col === 0
          ? `<circle cx="45" cy="45" r="34" fill="none" stroke="#0f172a" stroke-width="2"/>`
          : col === 1
            ? `<rect x="12" y="12" width="66" height="66" fill="none" stroke="#0f172a" stroke-width="2"/>`
            : `<polygon points="45,8 82,45 45,82 8,45" fill="none" stroke="#0f172a" stroke-width="2"/>`;
      const arrowDeg = (deg: number) =>
        `<g transform="rotate(${deg} 45 45)"><path d="M45 64 L45 26 M35 36 L45 26 L55 36" fill="none" stroke="#1e3a8a" stroke-width="4" stroke-linecap="round"/></g>`;
      const rots = [0, 90, 180, 90, 180, 270, 180, 270];
      return {
        title: "TIU Figural Matriks 3x3 2-Perspektif HOTS (No. 72)",
        altText: "Matriks 3x3 bingkai lingkaran, persegi, belah ketupat dengan panah berputar 90 derajat",
        mediaType: "logic_diagram",
        svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 330" width="330" height="330"><rect width="330" height="330" fill="#f8fafc" rx="8"/>${rots.map((deg, idx) => box(15 + (idx % 3) * 100, 15 + Math.floor(idx / 3) * 100, 90, 90, frame(idx % 3) + arrowDeg(deg))).join("")}${box(215, 215, 90, 90, `<text x="45" y="57" text-anchor="middle" font-size="32" font-weight="bold" fill="#1e3a8a">?</text>`, true)}</svg>`,
      };
    }
    default:
      return null;
  }
}

function parseKisiKisi120(text: string): KisiQuestion[] {
  const lines = text.split("\n").map((l) => l.trim());
  const qStartIdx = lines.findIndex((l) => l.startsWith("BAGIAN II.A"));
  const expStartIdx = lines.findIndex((l) => l.startsWith("BAGIAN III.A"));

  const qLines = lines.slice(qStartIdx, expStartIdx);
  const items: KisiQuestion[] = [];

  let currentPage = 4;
  let current: {
    number: number;
    subtest: "TWK" | "TIU" | "TKP";
    topicLabel: string;
    difficulty: QuestionDifficulty;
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
      line.startsWith("Halaman ") ||
      line.startsWith("BAGIAN II.") ||
      line.startsWith("Tes Wawasan") ||
      line.startsWith("Tes Intelegensia") ||
      line.startsWith("Tes Karakteristik") ||
      line.startsWith("Modul Kisi-Kisi")
    ) {
      continue;
    }

    const qHeader = /^Soal\s+(\d+)\s+(TWK|TIU|TKP)\s+·\s+(.+?)\s+(Mudah|Sedang|Sulit|Paling Sulit \(HOTS\))$/.exec(line);
    if (qHeader) {
      if (current) {
        items.push({
          number: current.number,
          subtest: current.subtest,
          topicLabel: current.topicLabel,
          difficulty: current.difficulty,
          stem: current.stemLines.join(" ").trim(),
          options: current.options.map((o) => ({
            ...o,
            isCorrect: false,
            scoreWeight: 0,
          })),
          explanation: "",
          pageNumber: current.pageNumber,
        });
      }
      current = {
        number: Number(qHeader[1]),
        subtest: (qHeader[2] as "TWK" | "TIU" | "TKP") ?? "TWK",
        topicLabel: qHeader[3] ?? "",
        difficulty: mapDifficulty(qHeader[4] ?? "Sedang"),
        stemLines: [],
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
      } else if (!["(1)", "(2)", "(3)", "(4)", "(5)", "?", "A", "B", "C", "D", "→", "::"].includes(line)) {
        current.stemLines.push(line);
      }
    }
  }

  if (current) {
    items.push({
      number: current.number,
      subtest: current.subtest,
      topicLabel: current.topicLabel,
      difficulty: current.difficulty,
      stem: current.stemLines.join(" ").trim(),
      options: current.options.map((o) => ({
        ...o,
        isCorrect: false,
        scoreWeight: 0,
      })),
      explanation: "",
      pageNumber: current.pageNumber,
    });
  }

  // Parse BAGIAN III explanations
  const expLines = lines.slice(expStartIdx);
  for (let i = 0; i < expLines.length; i++) {
    const line = expLines[i] ?? "";
    const twkTiuMatch = /^No\.\s+(\d+)\s+(TWK|TIU)\s+–[\s\S]*?Kunci:\s*([A-E])\b/.exec(
      line + " " + (expLines[i + 1] ?? ""),
    );
    const tkpMatch = /^No\.\s+(\d+)\s+TKP\s+–[\s\S]*?Skor TKP:\s*(.+)$/.exec(
      line.includes("Skor TKP:") ? line : line + " " + (expLines[i + 1] ?? ""),
    );

    if (/^No\.\s+\d+\s+(TWK|TIU)\s+–/.test(line) && twkTiuMatch) {
      const num = Number(twkTiuMatch[1]);
      const key = twkTiuMatch[3];
      const q = items.find((item) => item.number === num);
      if (q) {
        for (const o of q.options) {
          o.isCorrect = o.label === key;
          o.scoreWeight = o.isCorrect ? 5 : 0;
        }
        const parts: string[] = [];
        for (let j = i + 1; j < expLines.length; j++) {
          const next = expLines[j] ?? "";
          if (/^No\.\s+\d+\s+(TWK|TIU|TKP)\s+–/.test(next)) break;
          if (next.startsWith("BAGIAN III") || next.startsWith("Halaman ") || /^-- \d+ of \d+ --$/.test(next)) continue;
          if (next.includes("Kunci:") && j === i + 1) continue;
          if (next) parts.push(next);
        }
        q.explanation = parts.join(" ").trim();
      }
    } else if (/^No\.\s+\d+\s+TKP\s+–/.test(line) && tkpMatch) {
      const num = Number(tkpMatch[1]);
      const rest = tkpMatch[2] ?? "";
      const q = items.find((item) => item.number === num);
      if (q) {
        const weights = new Map<string, number>();
        for (const m of rest.matchAll(/([A-E])=(\d)/g)) {
          weights.set(m[1] ?? "A", Number(m[2]));
        }
        for (const o of q.options) {
          const w = weights.get(o.label) ?? 1;
          o.scoreWeight = w;
          o.isCorrect = w === 5;
        }
        const parts: string[] = [];
        for (let j = i + 1; j < expLines.length; j++) {
          const next = expLines[j] ?? "";
          if (/^No\.\s+\d+\s+(TWK|TIU|TKP)\s+–/.test(next)) break;
          if (next.startsWith("BAGIAN III") || next.startsWith("Halaman ") || /^-- \d+ of \d+ --$/.test(next)) continue;
          if (next.includes("Skor TKP:") && j === i + 1) continue;
          if (next) parts.push(next);
        }
        q.explanation = parts.join(" ").trim();
      }
    }
  }

  return items.filter((q) => q.options.length === 5 && q.explanation.length > 0 && q.stem.length > 5);
}

async function main() {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@gmail.com"))
    .limit(1);

  if (!admin) throw new Error("admin@gmail.com not found");

  const now = Date.now();
  const storage = getStorageProvider();

  const kisiFile = "KisiKisi120SoalPembahasanCATBKNCASN2026.pdf";
  const kisiPath = path.resolve(process.cwd(), "Materi dan soal", kisiFile);
  const kisiBuf = fs.readFileSync(kisiPath);
  const parser = new PDFParse({ data: kisiBuf });
  const textRes = await parser.getText();
  await parser.destroy();

  const [kisiDoc] = await db
    .select({ id: sourceDocuments.id })
    .from(sourceDocuments)
    .where(eq(sourceDocuments.fileName, kisiFile))
    .limit(1);

  if (!kisiDoc) throw new Error("KisiKisi source document not registered");

  // Ensure topic map
  const allTopics = await db.select().from(topics);
  const topicBySlug = new Map(allTopics.map((t) => [t.slug, t.id]));

  // Add extra curated Learning Materials from KisiKisi & Buku Master
  const extraMaterials = [
    {
      slug: "twk-empat-konsensus-dan-pasal-uud-1945",
      topicSlug: "konsensus-kebangsaan",
      page: 3,
      title: "TWK Inti: Empat Konsensus Kebangsaan, Pasal Kunci UUD 1945 & 9 Nilai Integritas",
      summary: "Rangkuman pasal langganan UUD 1945, Bela Negara, dan 9 Nilai Integritas KPK sesuai kisi-kisi SKD 2026.",
      content: "Subtes TWK menguji pemahaman aplikatif terhadap Nasionalisme, Integritas, Bela Negara, Empat Konsensus Kebangsaan (Pancasila, UUD 1945, NKRI, Bhinneka Tunggal Ika), dan Bahasa Indonesia.",
      sections: [
        {
          heading: "1. Pasal-Pasal Kunci UUD NRI Tahun 1945",
          content: "Pasal 1(3) Negara Hukum; Pasal 27(3) & Pasal 30(1) Bela Negara dan Hankam; Pasal 28A–28J HAM; Pasal 31 Pendidikan; Pasal 33 Perekonomian Nasional; Pasal 36 Bahasa Indonesia sebagai Bahasa Negara.",
        },
        {
          heading: "2. 9 Nilai Integritas KPK & Gratifikasi",
          content: "Jujur, Peduli, Mandiri, Disiplin, Tanggung Jawab, Kerja Keras, Sederhana, Berani, dan Adil. ASN wajib menolak gratifikasi yang berhubungan dengan jabatan atau melaporkannya ke KPK/UPG maksimal 30 hari kerja.",
        },
      ],
    },
    {
      slug: "tiu-verbal-silogisme-dan-penalaran-induktif",
      topicSlug: "penalaran-numerik-verbal",
      page: 3,
      title: "TIU Verbal: Silogisme, Modus Tollens, dan Penalaran Induktif 2026",
      summary: "Aturan penarikan kesimpulan logis tanpa asumsi berlebihan serta cara menghindari jebakan kata mutlak.",
      content: "Mulai seleksi 2026, Analogi Kata digantikan oleh Penalaran Induktif yang menguji kemampuan menarik kesimpulan umum paling kuat dari data/fakta empiris.",
      sections: [
        {
          heading: "1. Hukum Silogisme & Negasi",
          content: "Jika (p → q) dan (q → r), maka (p → r). Modus Tollens: jika (p → q) dan (~q), maka (~p). Ingkaran dari 'Semua A adalah B' adalah 'Ada A yang bukan B'.",
        },
        {
          heading: "2. Waspadai Kata Ekstrem pada Penalaran Induktif",
          content: "Hindari opsi yang memakai kata mutlak tanpa dukungan data seperti 'semua', 'pasti', 'tidak mungkin', atau 'dihapus sepenuhnya'.",
        },
      ],
    },
    {
      slug: "tiu-numerik-pecahan-istimewa-dan-perbandingan-3-data",
      topicSlug: "penalaran-numerik-verbal",
      page: 3,
      title: "TIU Numerik: Pecahan Istimewa & Perbandingan Kuantitatif 3 Variabel (P, Q, R)",
      summary: "Konversi cepat pecahan/persen dan teknik menyelesaikan soal perbandingan 3 data dalam hitungan detik.",
      content: "Perbandingan Kuantitatif 2026 kini membandingkan hingga tiga variabel sekaligus (P, Q, dan R) menggunakan sifat aljabar dan estimasi cepat.",
      sections: [
        {
          heading: "1. Tabel Pecahan Istimewa Wajib Hafal",
          content: "1/8 = 12,5% | 1/6 = 16,67% | 1/4 = 25% | 1/3 = 33,33% | 3/8 = 37,5% | 5/8 = 62,5% | 2/3 = 66,67% | 7/8 = 87,5%.",
        },
        {
          heading: "2. Perbandingan Senilai, Berbalik Nilai & Kecepatan",
          content: "Senilai: a1/b1 = a2/b2. Berbalik nilai (pekerja vs hari): a1 × b1 = a2 × b2. Jarak = Kecepatan × Waktu; Waktu berpapasan = Jarak / (K1 + K2).",
        },
      ],
    },
    {
      slug: "tkp-6-aspek-berakhlak-dan-anti-radikalisme",
      topicSlug: "tkp-adaptasi-tik",
      page: 3,
      title: "TKP: Panduan Skor 5 pada 6 Aspek Kompetensi ASN BerAKHLAK",
      summary: "Pola memilih opsi bernilai 5 untuk Pelayanan Publik, Jejaring Kerja, Sosial Budaya, Adaptasi TIK, Profesionalisme, dan Anti Radikalisme.",
      content: "Setiap soal TKP memiliki bobot 1 hingga 5 (kosong = 0) dengan nilai ambang batas umum 166 dari maksimal 225.",
      sections: [
        {
          heading: "1. Ciri Utama Opsi Skor 5",
          content: "Selalu proaktif mencari solusi jangka panjang, kolaboratif lintas unit, inklusif/toleran terhadap keberagaman, menjaga kerahasiaan data/TIK, serta menolak tegas radikalisme melalui prosedur resmi.",
        },
        {
          heading: "2. Strategi Manajemen Waktu CAT BKN (100 Menit)",
          content: "Rata-rata waktu ideal adalah 54 detik per soal. Alokasikan ±25 menit untuk TWK (30 soal), ±35 menit untuk TIU (35 soal), dan ±35 menit untuk TKP (45 soal), sisakan 5 menit untuk meninjau soal ragu-ragu.",
        },
      ],
    },
  ];

  let extraMaterialsCount = 0;
  for (const mat of extraMaterials) {
    const [existing] = await db
      .select({ id: materials.id })
      .from(materials)
      .where(eq(materials.slug, mat.slug))
      .limit(1);
    if (existing) continue;

    const refId = createId();
    await db.insert(sourceReferences).values({
      id: refId,
      sourceDocumentId: kisiDoc.id,
      pageNumber: mat.page,
      excerpt: mat.summary,
      confidenceNote: "Diekstrak dari KisiKisi120SoalPembahasanCATBKNCASN2026.pdf",
      needsVerification: false,
      createdAt: now,
    });

    const matId = createId();
    await db.insert(materials).values({
      id: matId,
      topicId: topicBySlug.get(mat.topicSlug) ?? allTopics[0]!.id,
      sourceReferenceId: refId,
      title: mat.title,
      slug: mat.slug,
      summary: mat.summary,
      content: mat.content,
      status: "published",
      estimatedReadMinutes: 5,
      createdBy: admin.id,
      updatedBy: admin.id,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(materialSections).values(
      mat.sections.map((s, idx) => ({
        id: createId(),
        materialId: matId,
        heading: s.heading,
        anchorId: slugify(s.heading) || `sec-${idx + 1}`,
        content: s.content,
        orderIndex: idx + 1,
      })),
    );
    extraMaterialsCount += 1;
  }

  // Import 120 questions from KisiKisi PDF
  const kisiQuestions = parseKisiKisi120(textRes.text ?? "");
  let kisiImported = 0;
  let kisiSvgs = 0;

  for (const q of kisiQuestions) {
    const existing = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.stem, q.stem))
      .limit(1);
    if (existing.length > 0) continue;

    const topicSlug =
      q.subtest === "TWK"
        ? "konsensus-kebangsaan"
        : q.topicLabel.includes("Figural")
          ? "tiu-figural-matriks"
          : q.subtest === "TIU"
            ? "penalaran-numerik-verbal"
            : "tkp-adaptasi-tik";

    const refId = createId();
    await db.insert(sourceReferences).values({
      id: refId,
      sourceDocumentId: kisiDoc.id,
      pageNumber: q.pageNumber,
      excerpt: q.stem.slice(0, 220),
      confidenceNote: `KisiKisi 120 Soal No. ${q.number} (Hal. ${q.pageNumber})`,
      needsVerification: false,
      createdAt: now,
    });

    const qId = createId();
    const qType: QuestionType =
      q.subtest === "TKP" ? "weighted_choice" : "single_choice";

    await db.transaction(async (tx) => {
      await tx.insert(questions).values({
        id: qId,
        topicId: topicBySlug.get(topicSlug) ?? allTopics[0]!.id,
        sourceReferenceId: refId,
        questionType: qType,
        difficulty: q.difficulty,
        stem: q.stem,
        estimatedSeconds: q.subtest === "TIU" ? 70 : 55,
        isOftenTested: false,
        status: "published",
        createdBy: admin.id,
        updatedBy: admin.id,
        publishedAt: now,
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
        referenceNote: `KisiKisi120SoalPembahasanCATBKNCASN2026.pdf (No. ${q.number}, Hal. ${q.pageNumber})`,
        updatedAt: now,
      });
    });

    const svgSpec = buildKisiFiguralSvg(q.number);
    if (svgSpec) {
      const cleanSvg = sanitizeSvgContent(svgSpec.svg);
      const storedSvg = await storage.putObject({
        folder: "question-media",
        fileName: `tiu-kisikisi-no-${q.number}.svg`,
        buffer: Buffer.from(cleanSvg, "utf-8"),
      });

      await db.insert(questionMedia).values({
        id: createId(),
        questionId: qId,
        mediaType: svgSpec.mediaType,
        title: svgSpec.title,
        storageKey: storedSvg.storageKey,
        mimeType: "image/svg+xml",
        altText: svgSpec.altText,
        isAiGenerated: false,
        isApproved: true,
        uploadedBy: admin.id,
        createdAt: now,
      });
      kisiSvgs += 1;
    }

    kisiImported += 1;
  }

  // Publish all previously imported draft materials and questions per user approval
  await db
    .update(materials)
    .set({ status: "published", publishedAt: now, updatedAt: now })
    .where(and(eq(materials.status, "draft"), isNull(materials.deletedAt)));

  await db
    .update(questions)
    .set({ status: "published", publishedAt: now, updatedAt: now })
    .where(and(eq(questions.status, "draft"), isNull(questions.deletedAt)));

  // Build Official SKD CASN 2026 Exam Package (110 Soal · 100 Menit) & Paket HOTS Figural (30 Soal · 30 Menit)
  const allPublishedQuestions = await db
    .select({
      id: questions.id,
      questionType: questions.questionType,
      subtestType: categories.subtestType,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .where(and(eq(questions.status, "published"), isNull(questions.deletedAt)));

  const twkQs = allPublishedQuestions.filter((q) => q.subtestType === "TWK");
  const tiuQs = allPublishedQuestions.filter((q) => q.subtestType === "TIU");
  const tkpQs = allPublishedQuestions.filter((q) => q.subtestType === "TKP");

  const ensurePackage = async (params: {
    slug: string;
    title: string;
    description: string;
    durationSeconds: number;
    items: Array<{ id: string; subtest: "TWK" | "TIU" | "TKP" }>;
  }) => {
    const [existing] = await db
      .select({ id: examPackages.id })
      .from(examPackages)
      .where(eq(examPackages.slug, params.slug))
      .limit(1);
    if (existing) return false;

    const pkgId = createId();
    await db.transaction(async (tx) => {
      await tx.insert(examPackages).values({
        id: pkgId,
        title: params.title,
        slug: params.slug,
        description: params.description,
        durationSeconds: params.durationSeconds,
        scoringConfigJson: JSON.stringify(DEFAULT_CASN_SCORING_CONFIG),
        status: "published",
        isDefaultCasn: true,
        createdBy: admin.id,
        createdAt: now,
        updatedAt: now,
      });

      if (params.items.length > 0) {
        await tx.insert(examQuestions).values(
          params.items.map((item, idx) => ({
            id: createId(),
            examPackageId: pkgId,
            questionId: item.id,
            subtest: item.subtest,
            orderIndex: idx + 1,
          })),
        );
      }
    });
    return true;
  };

  const full110Items = [
    ...twkQs.slice(0, 30).map((q) => ({ id: q.id, subtest: "TWK" as const })),
    ...tiuQs.slice(0, 35).map((q) => ({ id: q.id, subtest: "TIU" as const })),
    ...tkpQs.slice(0, 45).map((q) => ({ id: q.id, subtest: "TKP" as const })),
  ];

  const createdFullPkg = await ensurePackage({
    slug: "simulasi-skd-casn-2026-resmi-110-soal",
    title: "Simulasi Resmi SKD CASN 2026 (110 Soal · 100 Menit)",
    description:
      "Simulasi CAT BKN penuh mengacu KepmenPANRB No. 674/2026: 30 TWK (+5/0), 35 TIU (+5/0 termasuk Figural SVG), dan 45 TKP (bobot 1–5).",
    durationSeconds: 6000,
    items: full110Items,
  });

  const figuralHotsItems = [
    ...twkQs.slice(-10).map((q) => ({ id: q.id, subtest: "TWK" as const })),
    ...tiuQs.slice(-10).map((q) => ({ id: q.id, subtest: "TIU" as const })),
    ...tkpQs.slice(-10).map((q) => ({ id: q.id, subtest: "TKP" as const })),
  ];

  const createdHotsPkg = await ensurePackage({
    slug: "paket-tantangan-hots-figural-svg-30-soal",
    title: "Paket Tantangan HOTS & Figural SVG (30 Soal · 30 Menit)",
    description:
      "Latihan intensif soal tingkat Sulit/HOTS mencakup Penalaran Induktif, Perbandingan 3 Data, Figural Matriks 3×3 (SVG), dan Adaptasi TIK.",
    durationSeconds: 1800,
    items: figuralHotsItems,
  });

  await db.insert(auditLogs).values({
    id: createId(),
    actorId: admin.id,
    entityType: "pdf_batch_import",
    entityId: kisiDoc.id,
    action: "import_kisikisi_and_publish",
    toStatus: "published",
    metadataJson: JSON.stringify({
      extraMaterialsCount,
      kisiImported,
      kisiSvgs,
      createdFullPkg,
      createdHotsPkg,
    }),
    createdAt: now,
  });

  console.log(
    JSON.stringify({
      extraMaterialsCount,
      kisiParsed: kisiQuestions.length,
      kisiImported,
      kisiSvgs,
      totalPublishedQuestions: allPublishedQuestions.length,
      createdFullPkg,
      createdHotsPkg,
    }),
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
