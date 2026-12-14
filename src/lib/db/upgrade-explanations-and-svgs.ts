import { asc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  categories,
  questionExplanations,
  questionMedia,
  questionOptions,
  questions,
  topics,
  users,
} from "@/lib/db/schema";
import { getStorageProvider } from "@/lib/storage/local";
import { createId } from "@/lib/utils/id";
import { sanitizeSvgContent } from "@/lib/utils/svg-sanitizer";
import type { StructuredExplanation } from "@/lib/validations/question-content";

function svgWrap(inner: string, w = 110, h = 110, bg = "#ffffff"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${bg}" stroke="#cbd5e1" stroke-width="2" rx="8"/>${inner}</svg>`;
}

function buildSyllogismVennSvg(
  setA: string,
  setB: string,
  setC: string,
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 210" width="440" height="210" role="img" aria-label="Diagram Venn Silogisme">
  <rect width="440" height="210" fill="#f8fafc" stroke="#cbd5e1" rx="8"/>
  <text x="220" y="24" text-anchor="middle" font-size="13" font-weight="bold" fill="#0f172a">Ilustrasi Diagram Lingkaran (Agar Mudah Dibayangkan)</text>
  <!-- Outer circle B -->
  <ellipse cx="275" cy="115" rx="135" ry="72" fill="#e0e7ff" stroke="#1e3a8a" stroke-width="2"/>
  <text x="335" y="68" text-anchor="middle" font-size="12" font-weight="bold" fill="#1e3a8a">${setB}</text>
  <!-- Inner circle A inside B -->
  <circle cx="245" cy="120" r="46" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>
  <text x="245" y="124" text-anchor="middle" font-size="12" font-weight="bold" fill="#1e3a8a">${setA}</text>
  <!-- Overlapping circle C -->
  <circle cx="135" cy="120" r="72" fill="#fef3c7" fill-opacity="0.7" stroke="#d97706" stroke-width="2"/>
  <text x="112" y="124" text-anchor="middle" font-size="12" font-weight="bold" fill="#92400e">${setC}</text>
  <text x="220" y="198" text-anchor="middle" font-size="11" fill="#334155">Bagian yang beririsan (masuk lingkaran ${setA}) otomatis berada di dalam lingkaran ${setB}.</text>
</svg>`;
}

function buildFiguralOptionAndAnswerSvgs(): Record<
  string,
  {
    options?: Record<string, string>;
    answerSvg: string;
    answerTitle: string;
    answerAlt: string;
  }
> {
  // Helper shapes in 110x110 box (center 55,55)
  const arrow = (deg: number) =>
    `<g transform="rotate(${deg} 55 55)"><path d="M55 82 L55 26 M40 41 L55 26 L70 41" fill="none" stroke="#1e3a8a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const dotsLeft = (n: number) =>
    Array.from({ length: n }, (_, i) => `<circle cx="18" cy="${26 + i * 18}" r="5" fill="#0f172a"/>`).join("");
  const dotsRight = (n: number) =>
    Array.from({ length: n }, (_, i) => `<circle cx="92" cy="${26 + i * 18}" r="5" fill="#0f172a"/>`).join("");
  const dotsCenter = (n: number) =>
    Array.from({ length: n }, (_, i) => {
      const cx = n <= 3 ? 28 + i * 27 : 30 + (i % 3) * 25;
      const cy = n <= 3 ? 55 : 40 + Math.floor(i / 3) * 28;
      return `<circle cx="${cx}" cy="${cy}" r="5" fill="#0f172a"/>`;
    }).join("");

  const gridCell = (x: number, y: number, inner: string, highlight = false) =>
    `<g transform="translate(${x},${y})"><rect width="90" height="90" fill="${highlight ? "#dcfce7" : "#ffffff"}" stroke="${highlight ? "#15803d" : "#1e293b"}" stroke-width="${highlight ? 3 : 2}" rx="6"/>${inner}</g>`;

  return {
    // Modul 2 No 18 (B: Panah kiri + 4 titik kiri)
    "af7ffd3c-f18e-4d3d-8197-713dbde27e96": {
      options: {
        A: svgWrap(arrow(0) + dotsLeft(4)),
        B: svgWrap(arrow(270) + dotsLeft(4)),
        C: svgWrap(arrow(90) + dotsLeft(4)),
        D: svgWrap(arrow(270) + dotsRight(3)),
        E: svgWrap(arrow(180) + dotsLeft(4)),
      },
      answerTitle: "Jawaban Visual No. 18: Panah Kiri + 4 Titik Hitam di Sisi Kiri",
      answerAlt: "Ilustrasi jawaban: panah berputar 90 derajat ke kiri dengan 4 titik di kiri",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" width="420" height="150"><rect width="420" height="150" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Pola Jadi: Putar 90° Searah Jarum Jam + Tambah 1 Titik di Kiri</text><g transform="translate(155,34)">${svgWrap(arrow(270) + dotsLeft(4), 100, 100, "#dcfce7").replace(/<\/?svg[^>]*>/g, "")}</g><text x="205" y="144" text-anchor="middle" font-size="11" font-weight="bold" fill="#15803d">Opsi B: Panah ke Kiri + 4 Titik Kiri</text></svg>`,
    },
    // Modul 2 No 19 (A: Lingkaran besar putih luar, segitiga kecil hitam dalam)
    "671e65eb-b919-44ea-8005-0ad5589370fd": {
      options: {
        A: svgWrap(`<circle cx="55" cy="55" r="38" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><polygon points="55,36 72,68 38,68" fill="#0f172a"/>`),
        B: svgWrap(`<circle cx="55" cy="55" r="38" fill="#0f172a"/><polygon points="55,36 72,68 38,68" fill="#ffffff"/>`),
        C: svgWrap(`<polygon points="55,14 96,90 14,90" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><circle cx="55" cy="64" r="16" fill="#0f172a"/>`),
        D: svgWrap(`<rect x="17" y="17" width="76" height="76" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><polygon points="55,36 72,68 38,68" fill="#0f172a"/>`),
        E: svgWrap(`<circle cx="55" cy="55" r="38" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><polygon points="55,36 72,68 38,68" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>`),
      },
      answerTitle: "Jawaban Visual No. 19: Tukar Posisi Luar-Dalam, Warna Tetap",
      answerAlt: "Ilustrasi jawaban: lingkaran besar putih di luar dan segitiga kecil hitam di dalam",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" width="420" height="150"><rect width="420" height="150" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Aturan: Bentuk Luar &amp; Dalam Bertukar Tempat, Warnanya Tetap Melekat</text><g transform="translate(155,34)"><rect width="100" height="100" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><circle cx="50" cy="50" r="34" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><polygon points="50,32 66,62 34,62" fill="#0f172a"/></g><text x="205" y="144" text-anchor="middle" font-size="11" font-weight="bold" fill="#15803d">Opsi A: Lingkaran Putih (Luar) + Segitiga Hitam (Dalam)</text></svg>`,
    },
    // Modul 2 No 20 (C: Persegi putih + 1 titik hitam di tengah)
    "5842f2a8-3597-4e96-a135-2780baa6fcb2": {
      options: {
        A: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#0f172a"/>`),
        B: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>`),
        C: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><circle cx="55" cy="55" r="6" fill="#0f172a"/>`),
        D: svgWrap(`<circle cx="55" cy="55" r="32" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><circle cx="55" cy="55" r="6" fill="#0f172a"/>`),
        E: svgWrap(`<polygon points="55,20 88,84 22,84" fill="#0f172a"/>`),
      },
      answerTitle: "Jawaban Visual No. 20: Persegi Putih + 1 Titik Tengah",
      answerAlt: "Ilustrasi jawaban: persegi putih bertitik hitam di tengah",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" width="420" height="150"><rect width="420" height="150" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Baris 3 butuh Persegi + Gaya Baris 3 (Putih Bertitik Tengah)</text><g transform="translate(155,34)"><rect width="100" height="100" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><rect x="22" y="22" width="56" height="56" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><circle cx="50" cy="50" r="6" fill="#0f172a"/></g><text x="205" y="144" text-anchor="middle" font-size="11" font-weight="bold" fill="#15803d">Opsi C: Persegi Putih + Titik Tengah</text></svg>`,
    },
    // KisiKisi No 62 (A: Panah atas)
    "636b75a4-1002-4e84-9b63-35c90ea7003d": {
      options: {
        A: svgWrap(arrow(0)),
        B: svgWrap(arrow(90)),
        C: svgWrap(arrow(180)),
        D: svgWrap(arrow(270)),
        E: svgWrap(arrow(45)),
      },
      answerTitle: "Jawaban Visual No. 62: Panah Kembali Menghadap Atas (0°)",
      answerAlt: "Panah menunjuk ke atas",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 145" width="420" height="145"><rect width="420" height="145" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Urutan Putaran +90°: Atas → Kanan → Bawah → Kiri → Atas (Opsi A)</text><g transform="translate(160,32)"><rect width="95" height="95" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><path d="M47 75 L47 22 M33 36 L47 22 L61 36" fill="none" stroke="#15803d" stroke-width="5" stroke-linecap="round"/></g></svg>`,
    },
    // KisiKisi No 63 (B: Lingkaran 5 titik)
    "102ff824-5452-4c9d-bc75-a7079e0e48c6": {
      options: {
        A: svgWrap(`<rect x="18" y="18" width="74" height="74" fill="none" stroke="#0f172a" stroke-width="2.5"/>` + dotsCenter(5)),
        B: svgWrap(`<circle cx="55" cy="55" r="38" fill="none" stroke="#0f172a" stroke-width="2.5"/>` + dotsCenter(5)),
        C: svgWrap(`<circle cx="55" cy="55" r="38" fill="none" stroke="#0f172a" stroke-width="2.5"/>` + dotsCenter(4)),
        D: svgWrap(`<rect x="18" y="18" width="74" height="74" fill="none" stroke="#0f172a" stroke-width="2.5"/>` + dotsCenter(6)),
        E: svgWrap(`<polygon points="55,15 95,88 15,88" fill="none" stroke="#0f172a" stroke-width="2.5"/>` + dotsCenter(5)),
      },
      answerTitle: "Jawaban Visual No. 63: Lingkaran dengan 5 Titik (Opsi B)",
      answerAlt: "Lingkaran berisi 5 titik",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 145" width="420" height="145"><rect width="420" height="145" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Bergantian Lingkaran-Persegi (ke-5: Lingkaran) + Titik 1,2,3,4 → 5</text><g transform="translate(160,32)"><rect width="95" height="95" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><circle cx="47" cy="47" r="34" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/><circle cx="32" cy="38" r="4" fill="#0f172a"/><circle cx="47" cy="38" r="4" fill="#0f172a"/><circle cx="62" cy="38" r="4" fill="#0f172a"/><circle cx="38" cy="58" r="4" fill="#0f172a"/><circle cx="56" cy="58" r="4" fill="#0f172a"/></g></svg>`,
    },
    // KisiKisi No 69 (Screenshot #1 user!! B: Persegi kosong)
    "b6c9b41b-b9a9-4889-b93b-2ae427cd6b18": {
      options: {
        A: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#0f172a"/>`),
        B: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>`),
        C: svgWrap(`<rect x="23" y="23" width="64" height="64" fill="#94a3b8" stroke="#0f172a" stroke-width="2.5"/>`),
        D: svgWrap(`<circle cx="55" cy="55" r="32" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>`),
        E: svgWrap(`<polygon points="55,20 88,84 22,84" fill="#0f172a"/>`),
      },
      answerTitle: "Solusi Lengkap Matriks 3×3 (No. 69): Persegi Kosong (Opsi B)",
      answerAlt: "Matriks 3x3 lengkap dengan sel kanan bawah terisi persegi kosong berwarna hijau penanda jawaban benar",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 365" width="360" height="365">
        <rect width="360" height="365" fill="#f8fafc" stroke="#cbd5e1" rx="8"/>
        <text x="180" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Matriks Lengkap: Baris 3 Butuh Persegi + Putih Kosong</text>
        <g transform="translate(15,15)">
          ${gridCell(15, 20, `<circle cx="45" cy="45" r="24" fill="none" stroke="#0f172a" stroke-width="2.5"/>`)}
          ${gridCell(115, 20, `<rect x="21" y="21" width="48" height="48" fill="#0f172a"/>`)}
          ${gridCell(215, 20, `<polygon points="45,18 70,68 20,68" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`)}
          ${gridCell(15, 120, `<rect x="21" y="21" width="48" height="48" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`)}
          ${gridCell(115, 120, `<polygon points="45,18 70,68 20,68" fill="none" stroke="#0f172a" stroke-width="2.5"/>`)}
          ${gridCell(215, 120, `<circle cx="45" cy="45" r="24" fill="#0f172a"/>`)}
          ${gridCell(15, 220, `<polygon points="45,18 70,68 20,68" fill="#0f172a"/>`)}
          ${gridCell(115, 220, `<circle cx="45" cy="45" r="24" fill="#94a3b8" stroke="#0f172a" stroke-width="2"/>`)}
          ${gridCell(215, 220, `<rect x="21" y="21" width="48" height="48" fill="#ffffff" stroke="#15803d" stroke-width="3"/>`, true)}
        </g>
        <text x="180" y="352" text-anchor="middle" font-size="11" font-weight="bold" fill="#15803d">Kotak Hijau = Opsi B (Persegi Kosong)</text>
      </svg>`,
    },
    // KisiKisi No 70 (C: 4 titik)
    "5df92fa8-896f-443c-8c36-aa692b9b6fe1": {
      options: {
        A: svgWrap(dotsCenter(2)),
        B: svgWrap(dotsCenter(3)),
        C: svgWrap(dotsCenter(4)),
        D: svgWrap(dotsCenter(5)),
        E: svgWrap(dotsCenter(6)),
      },
      answerTitle: "Jawaban Visual No. 70: 3 Titik + 1 Titik = 4 Titik (Opsi C)",
      answerAlt: "Kotak berisi 4 titik",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 145" width="420" height="145"><rect width="420" height="145" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Aturan Baris: Kolom 1 + Kolom 2 = Kolom 3 (3 + 1 = 4 Titik)</text><g transform="translate(160,32)"><rect width="95" height="95" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><circle cx="32" cy="34" r="6" fill="#0f172a"/><circle cx="62" cy="34" r="6" fill="#0f172a"/><circle cx="32" cy="62" r="6" fill="#0f172a"/><circle cx="62" cy="62" r="6" fill="#0f172a"/></g></svg>`,
    },
    // KisiKisi No 71 (B: Huruf U - Kiri, Bawah, Kanan)
    "63b393c0-ab5e-43db-86f8-889c633e46f4": {
      options: {
        A: svgWrap(`<polyline points="25,80 25,25 85,25 85,80" fill="none" stroke="#1e3a8a" stroke-width="5"/>`),
        B: svgWrap(`<polyline points="25,25 25,85 85,85 85,25" fill="none" stroke="#1e3a8a" stroke-width="5"/>`),
        C: svgWrap(`<line x1="25" y1="25" x2="85" y2="25" stroke="#1e3a8a" stroke-width="5"/><line x1="25" y1="85" x2="85" y2="85" stroke="#1e3a8a" stroke-width="5"/>`),
        D: svgWrap(`<rect x="25" y="25" width="60" height="60" fill="none" stroke="#1e3a8a" stroke-width="5"/>`),
        E: svgWrap(`<line x1="25" y1="25" x2="25" y2="85" stroke="#1e3a8a" stroke-width="5"/><line x1="85" y1="25" x2="85" y2="85" stroke="#1e3a8a" stroke-width="5"/>`),
      },
      answerTitle: "Jawaban Visual No. 71: Garis Kiri, Bawah, Kanan / Huruf U (Opsi B)",
      answerAlt: "Gambar huruf U hasil XOR baris 3",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 145" width="420" height="145"><rect width="420" height="145" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Garis Atas Kembar → Dihapus! Tersisa Kiri + Bawah + Kanan (Huruf U)</text><g transform="translate(160,32)"><rect width="95" height="95" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><polyline points="22,22 22,73 73,73 73,22" fill="none" stroke="#15803d" stroke-width="5"/></g></svg>`,
    },
    // KisiKisi No 72 (A: Belah ketupat luar + panah atas)
    "7ca5841c-94dc-46d0-ae6b-4c74ff7982ed": {
      options: {
        A: svgWrap(`<polygon points="55,12 98,55 55,98 12,55" fill="none" stroke="#0f172a" stroke-width="2"/>` + arrow(0)),
        B: svgWrap(`<polygon points="55,12 98,55 55,98 12,55" fill="none" stroke="#0f172a" stroke-width="2"/>` + arrow(90)),
        C: svgWrap(`<circle cx="55" cy="55" r="40" fill="none" stroke="#0f172a" stroke-width="2"/>` + arrow(0)),
        D: svgWrap(`<rect x="16" y="16" width="78" height="78" fill="none" stroke="#0f172a" stroke-width="2"/>` + arrow(180)),
        E: svgWrap(`<polygon points="55,12 98,55 55,98 12,55" fill="none" stroke="#0f172a" stroke-width="2"/>` + arrow(270)),
      },
      answerTitle: "Jawaban Visual No. 72: Belah Ketupat + Panah Atas (Opsi A)",
      answerAlt: "Belah ketupat dengan panah mengarah ke atas",
      answerSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 145" width="420" height="145"><rect width="420" height="145" fill="#f8fafc" stroke="#cbd5e1" rx="8"/><text x="210" y="22" text-anchor="middle" font-size="12" font-weight="bold" fill="#0f172a">Kolom 3 = Belah Ketupat; Panah Berputar +90° (Kiri → Atas)</text><g transform="translate(160,32)"><rect width="95" height="95" fill="#dcfce7" stroke="#15803d" stroke-width="2.5" rx="6"/><polygon points="47,10 85,47 47,85 10,47" fill="#ffffff" stroke="#0f172a" stroke-width="2"/><path d="M47 68 L47 26 M36 37 L47 26 L58 37" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/></g></svg>`,
    },
  };
}

function simplifyJargon(text: string): string {
  return text
    .replace(/Modus Barbara parsial/gi, "aturan penggabungan dua kelompok (sebagian ikut ke kelompok besar)")
    .replace(/Modus Barbara/gi, "aturan rantai 'Semua A adalah B'")
    .replace(/Modus Tollens/gi, "aturan kebalikan: kalau hasilnya tidak terjadi, berarti syarat awalnya juga tidak terjadi")
    .replace(/Latin Square/gi, "aturan baris & kolom tidak boleh kembar (seperti Sudoku)")
    .replace(/XOR/gi, "aturan saling hapus (yang kembar di kotak 1 & 2 hilang, sisanya digabung)");
}

function buildBeginnerFriendlyStructuredExplanation(params: {
  subtest: string;
  questionType: string;
  topicName: string;
  stem: string;
  rawContent: string;
  options: Array<{
    label: string;
    content: string;
    isCorrect: boolean;
    scoreWeight: number;
  }>;
}): StructuredExplanation {
  const { subtest, questionType, topicName, rawContent, options } = params;
  const cleanRaw = simplifyJargon(rawContent.replace(/\s+/g, " ").trim());

  const isTkp = questionType === "weighted_choice" || subtest === "TKP";

  if (isTkp) {
    const sorted = [...options].sort((a, b) => b.scoreWeight - a.scoreWeight);
    const best = sorted[0];
    const rankingStr = sorted
      .map((o) => `${o.label}=${o.scoreWeight}`)
      .join(" → ");

    const optionAnalysis: Record<string, string> = {};
    for (const o of sorted) {
      const tag =
        o.scoreWeight === 5
          ? "Skor 5 (Paling Tepat)"
          : o.scoreWeight === 4
            ? "Skor 4 (Baik, tapi belum tuntas)"
            : o.scoreWeight === 3
              ? "Skor 3 (Biasa / pasif)"
              : o.scoreWeight === 2
                ? "Skor 2 (Kurang tepat)"
                : "Skor 1 (Harus dihindari)";
      optionAnalysis[o.label] = `${tag}: ${o.content}`;
    }

    const sentences = cleanRaw
      .replace(/Urutan skor tertinggi:[^.]+/i, "")
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 8);

    return {
      answer: best
        ? `${best.label} (Skor 5) · Urutan lengkap: ${rankingStr}`
        : rankingStr,
      concept: `Kompetensi ${topicName}: mencari tindakan yang paling ramah, proaktif menyelesaikan masalah sampai tuntas, dan taat aturan.`,
      thinkingWay:
        "Bayangkan kamu adalah petugas teladan: mana tindakan yang langsung membantu orang lain tanpa melanggar aturan kantor?",
      steps:
        sentences.length > 0
          ? sentences.slice(0, 4).map((s, i) => `Langkah ${i + 1}: ${s}`)
          : [
              `Langkah 1: Cari pilihan yang langsung memberi solusi nyata (${best?.label ?? "A"}).`,
              "Langkah 2: Hindari pilihan yang marah-marah, pasif, atau melanggar aturan.",
            ],
      shortcut:
        "Pilih tindakan yang paling sopan, cepat memberi solusi, dan bertanggung jawab — hindari menyalahkan orang lain atau menunda.",
      trap: "Pilihan bernilai 4 biasanya sudah sopan atau taat aturan, tetapi belum menyelesaikan masalah utama secara tuntas.",
      optionAnalysis,
      tkpRubricNotice:
        "Pembobotan simulasi 5–4–3–2–1 sesuai ketentuan standar TKP (kosong = 0).",
    };
  }

  // TWK or TIU
  const correctOpt = options.find((o) => o.isCorrect) ?? options[0];
  const optionAnalysis: Record<string, string> = {};

  // Try to extract per-option notes from "Jebakan pilihan lain:" if present
  const jebakanMatch = /Jebakan(?:\s+pilihan|\s+Opsi)?\s+lain:\s*(.+)$/i.exec(
    cleanRaw,
  );
  const perOptReason = new Map<string, string>();
  if (jebakanMatch?.[1]) {
    for (const part of jebakanMatch[1].split(/\s*;\s*/)) {
      const m = /^([A-E])\.\s*(.+)$/.exec(part.trim());
      if (m?.[1] && m[2]) {
        perOptReason.set(m[1], m[2]);
      }
    }
  }

  for (const o of options) {
    if (o.isCorrect) {
      optionAnalysis[o.label] = `BENAR (+5 poin): "${o.content}" — Paling sesuai dengan konsep dan syarat pada soal.`;
    } else {
      const extracted = perOptReason.get(o.label);
      optionAnalysis[o.label] = extracted
        ? `Kurang tepat: ${extracted}`
        : `Kurang tepat: "${o.content}" tidak memenuhi syarat utama atau melenceng dari inti pertanyaan.`;
    }
  }

  const bodyOnly = cleanRaw
    .replace(/^(Kunci(?:\s+Jawaban)?:\s*[A-E](?:\.[^.]+)?)/i, "")
    .replace(/Jebakan(?:\s+pilihan|\s+Opsi)?\s+lain:.*$/i, "")
    .trim();

  const steps = bodyOnly
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/^(Pembahasan|Logika Sederhana|Langkah Pengerjaan):\s*/i, "").trim())
    .filter((s) => s.length > 5)
    .slice(0, 5)
    .map((s, idx) => `Langkah ${idx + 1}: ${s}`);

  const isFigural = topicName.toLowerCase().includes("figural");
  const isVerbal =
    params.stem.toLowerCase().includes("premis") ||
    params.stem.toLowerCase().includes("semua ") ||
    params.stem.toLowerCase().includes("sebagian ");

  return {
    answer: correctOpt ? `${correctOpt.label}. ${correctOpt.content}` : "-",
    concept: isFigural
      ? "Pola Gambar (Figural): mencocokkan bentuk, warna/isian, dan arah putaran secara terpisah."
      : isVerbal
        ? "Penalaran Logika Sederhana: menggabungkan dua atau tiga kalimat syarat tanpa menebak di luar fakta."
        : `Materi ${topicName} (${subtest}): memahami aturan inti soal dan membuang pilihan yang tidak cocok.`,
    thinkingWay: isFigural
      ? "Jangan tebak seluruh gambar sekaligus! Cek satu per satu: (1) bentuknya apa, (2) warnanya apa, (3) putarannya ke mana."
      : isVerbal
        ? "Bayangkan setiap kelompok sebagai lingkaran (lihat diagram di bawah jika tersedia). Jangan menyimpulkan kata 'semua' jika syaratnya hanya menyebut 'sebagian'."
        : "Baca kalimat pertanyaan terakhir terlebih dahulu, lalu cari kata kunci utama sebelum memilih jawaban.",
    steps:
      steps.length > 0
        ? steps
        : [
            `Langkah 1: Perhatikan kata kunci utama pada soal.`,
            `Langkah 2: Pilihan yang paling tepat adalah ${correctOpt?.label ?? "A"}.`,
          ],
    shortcut: isFigural
      ? "Pecah elemen gambar (bentuk luar + warna) lalu coret pilihan yang salah satu unsurnya saja sudah keliru."
      : isVerbal
        ? "Jika ada premis 'Semua' + 'Sebagian', kesimpulannya pasti memakai kata 'Sebagian' (bukan 'Semua')."
        : "Eliminasi opsi yang memakai kata ekstrem ('selalu', 'semua', 'tidak mungkin') atau bertentangan dengan aturan dasar.",
    trap: isVerbal
      ? "Sering terjebak memilih jawaban yang memakai kata 'semua' padahal di soal hanya disebut 'sebagian'."
      : "Terkecoh memilih opsi yang terdengar bagus secara umum tetapi tidak menjawab syarat khusus di soal.",
    optionAnalysis,
  };
}

async function main() {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@gmail.com"))
    .limit(1);
  if (!admin) throw new Error("admin@gmail.com not found");

  const storage = getStorageProvider();
  const now = Date.now();

  // 1. Attach SVG Options + Answer Visual Diagrams to TIU Figural questions
  const figuralSpecs = buildFiguralOptionAndAnswerSvgs();
  let optionSvgsAttached = 0;
  let explanationSvgsAttached = 0;

  for (const [questionId, spec] of Object.entries(figuralSpecs)) {
    const qOpts = await db
      .select()
      .from(questionOptions)
      .where(eq(questionOptions.questionId, questionId))
      .orderBy(asc(questionOptions.orderIndex));

    if (spec.options) {
      for (const opt of qOpts) {
        if (opt.mediaId) continue;
        const rawSvg = spec.options[opt.label];
        if (!rawSvg) continue;

        const cleanSvg = sanitizeSvgContent(rawSvg);
        const stored = await storage.putObject({
          folder: "question-media",
          fileName: `opt-${questionId.slice(0, 8)}-${opt.label}.svg`,
          buffer: Buffer.from(cleanSvg, "utf-8"),
        });

        const mediaId = createId();
        await db.insert(questionMedia).values({
          id: mediaId,
          questionId: null, // option-level media, don't duplicate on stem
          mediaType: "pattern",
          title: `Opsi ${opt.label}`,
          storageKey: stored.storageKey,
          mimeType: "image/svg+xml",
          altText: `${opt.label}. ${opt.content}`,
          isAiGenerated: false,
          isApproved: true,
          uploadedBy: admin.id,
          createdAt: now,
        });

        await db
          .update(questionOptions)
          .set({ mediaId })
          .where(eq(questionOptions.id, opt.id));
        optionSvgsAttached += 1;
      }
    }

    // Attach Answer Explanation Visual SVG
    const [expRow] = await db
      .select()
      .from(questionExplanations)
      .where(eq(questionExplanations.questionId, questionId))
      .limit(1);

    if (expRow && !expRow.mediaId) {
      const cleanSvg = sanitizeSvgContent(spec.answerSvg);
      const stored = await storage.putObject({
        folder: "question-media",
        fileName: `exp-${questionId.slice(0, 8)}.svg`,
        buffer: Buffer.from(cleanSvg, "utf-8"),
      });

      const expMediaId = createId();
      await db.insert(questionMedia).values({
        id: expMediaId,
        questionId: null,
        mediaType: "logic_diagram",
        title: spec.answerTitle,
        storageKey: stored.storageKey,
        mimeType: "image/svg+xml",
        altText: spec.answerAlt,
        isAiGenerated: false,
        isApproved: true,
        uploadedBy: admin.id,
        createdAt: now,
      });

      await db
        .update(questionExplanations)
        .set({ mediaId: expMediaId, updatedAt: now })
        .where(eq(questionExplanations.id, expRow.id));
      explanationSvgsAttached += 1;
    }
  }

  // 2. Attach Syllogism Venn Diagram SVG to KisiKisi No. 34 (Screenshot #2) and similar syllogisms
  const syllogismRows = await db
    .select({
      qId: questions.id,
      stem: questions.stem,
      expId: questionExplanations.id,
      expMediaId: questionExplanations.mediaId,
    })
    .from(questions)
    .innerJoin(questionExplanations, eq(questions.id, questionExplanations.questionId))
    .where(isNull(questions.deletedAt));

  let vennAttached = 0;
  for (const row of syllogismRows) {
    if (row.expMediaId) continue;
    if (
      row.stem.includes("Desa Makmur") &&
      row.stem.includes("ASN")
    ) {
      const vennSvg = sanitizeSvgContent(
        buildSyllogismVennSvg("ASN (A)", "Wajib Netral (B)", "Warga Desa Makmur (C)"),
      );
      const stored = await storage.putObject({
        folder: "question-media",
        fileName: `venn-${row.qId.slice(0, 8)}.svg`,
        buffer: Buffer.from(vennSvg, "utf-8"),
      });
      const vennId = createId();
      await db.insert(questionMedia).values({
        id: vennId,
        questionId: null,
        mediaType: "logic_diagram",
        title: "Diagram Venn Hubungan ASN, Warga Desa Makmur & Wajib Netral",
        storageKey: stored.storageKey,
        mimeType: "image/svg+xml",
        altText: "Diagram lingkaran ASN berada di dalam Wajib Netral dan beririsan dengan Warga Desa Makmur",
        isAiGenerated: false,
        isApproved: true,
        uploadedBy: admin.id,
        createdAt: now,
      });
      await db
        .update(questionExplanations)
        .set({ mediaId: vennId, updatedAt: now })
        .where(eq(questionExplanations.id, row.expId));
      vennAttached += 1;
    }
  }

  // 3. Backfill structuredJson for ALL questions that lack structuredJson
  const allQs = await db
    .select({
      qId: questions.id,
      stem: questions.stem,
      questionType: questions.questionType,
      topicName: topics.name,
      subtest: categories.subtestType,
      expId: questionExplanations.id,
      expContent: questionExplanations.content,
      structuredJson: questionExplanations.structuredJson,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .innerJoin(questionExplanations, eq(questions.id, questionExplanations.questionId))
    .where(isNull(questions.deletedAt));

  const allOpts = await db
    .select()
    .from(questionOptions)
    .orderBy(asc(questionOptions.orderIndex));

  const optsByQ = new Map<string, typeof allOpts>();
  for (const o of allOpts) {
    const arr = optsByQ.get(o.questionId) ?? [];
    arr.push(o);
    optsByQ.set(o.questionId, arr);
  }

  const toUpdate = allQs.filter((q) => !q.structuredJson);
  let upgradedCount = 0;

  // Batch update in chunks of 30
  for (let i = 0; i < toUpdate.length; i += 30) {
    const chunk = toUpdate.slice(i, i + 30);
    await db.transaction(async (tx) => {
      for (const q of chunk) {
        const qOpts = optsByQ.get(q.qId) ?? [];
        const structured = buildBeginnerFriendlyStructuredExplanation({
          subtest: q.subtest ?? "CASN",
          questionType: q.questionType,
          topicName: q.topicName,
          stem: q.stem,
          rawContent: q.expContent,
          options: qOpts,
        });

        await tx
          .update(questionExplanations)
          .set({
            structuredJson: JSON.stringify(structured),
            updatedAt: now,
          })
          .where(eq(questionExplanations.id, q.expId));
        upgradedCount += 1;
      }
    });
  }

  console.log(
    JSON.stringify({
      optionSvgsAttached,
      explanationSvgsAttached,
      vennAttached,
      upgradedExplanationsCount: upgradedCount,
    }),
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
