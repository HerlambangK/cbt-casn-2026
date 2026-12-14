import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  questionExplanations,
  questionOptions,
  questions,
  topics,
  users,
} from "@/lib/db/schema";
import { createId } from "@/lib/utils/id";
import type {
  QuestionVisualPayload,
  StructuredExplanation,
} from "@/lib/validations/question-content";

async function main() {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@gmail.com"))
    .limit(1);
  if (!admin) throw new Error("admin@gmail.com not found");

  const allTopics = await db.select().from(topics);
  const tiuTopic =
    allTopics.find((t) => t.slug === "penalaran-numerik-verbal") ?? allTopics[0]!;
  const twkTopic =
    allTopics.find((t) => t.slug === "konsensus-kebangsaan") ?? allTopics[0]!;

  const dynamicItems: Array<{
    topicId: string;
    renderMode: "chart" | "table" | "case";
    payload: QuestionVisualPayload;
    stem: string;
    options: [string, string, string, string, string];
    correctIdx: number;
    structured: StructuredExplanation;
  }> = [
    {
      topicId: tiuTopic.id,
      renderMode: "chart",
      payload: {
        kind: "chart",
        chartType: "bar",
        title: "Realisasi Anggaran Digitalisasi Layanan (Miliar Rp) 2024–2026",
        xKey: "instansi",
        series: [
          { key: "target", label: "Target", color: "#94a3b8" },
          { key: "realisasi", label: "Realisasi", color: "#1e3a8a" },
        ],
        data: [
          { instansi: "Dinas A", target: 40, realisasi: 36 },
          { instansi: "Dinas B", target: 50, realisasi: 48 },
          { instansi: "Dinas C", target: 25, realisasi: 24 },
          { instansi: "Dinas D", target: 80, realisasi: 64 },
        ],
      },
      stem: "Berdasarkan grafik batang dinamis di atas, instansi manakah yang memiliki persentase capaian realisasi anggaran terhadap target paling tinggi, dan berapa besarnya?",
      options: [
        "Dinas A sebesar 90%",
        "Dinas B sebesar 96% dan Dinas C sebesar 96% (sama tinggi)",
        "Dinas D sebesar 80%",
        "Dinas B sebesar 92%",
        "Dinas C sebesar 98%",
      ],
      correctIdx: 1,
      structured: {
        answer: "B (Dinas B = 96% dan Dinas C = 96%)",
        concept: "Interpretasi grafik batang & perbandingan rasio persentase realisasi terhadap target.",
        thinkingWay: "Jangan tertipu angka nominal terbesar (Dinas D = 64 M); hitung rasio (Realisasi ÷ Target) × 100% untuk setiap instansi.",
        steps: [
          "1. Dinas A = 36 / 40 = 90%.",
          "2. Dinas B = 48 / 50 = 96%.",
          "3. Dinas C = 24 / 25 = 96%.",
          "4. Dinas D = 64 / 80 = 80%.",
        ],
        shortcut: "Ubah penyebut ke 100: 48/50 = 96/100 (96%) dan 24/25 = 96/100 (96%).",
        trap: "Memilih Dinas D hanya karena batang realisasinya paling tinggi (64 M), padahal targetnya 80 M.",
        optionAnalysis: {
          A: "90% lebih rendah dari 96%.",
          C: "80% merupakan capaian terendah.",
          D: "Salah hitung 48/50 (seharusnya ×2 = 96%).",
          E: "24/25 = 96%, bukan 98%.",
        },
      },
    },
    {
      topicId: tiuTopic.id,
      renderMode: "table",
      payload: {
        kind: "table",
        caption: "Perbandingan Data Waktu Tempuh & Jarak Kurir Dokumen Negara",
        headers: ["Kurir", "Jarak (km)", "Waktu (menit)", "Keterangan"],
        rows: [
          ["P", 18, 24, "Lancar"],
          ["Q", 27, 30, "Lancar"],
          ["R", 15, 20, "Padat"],
        ],
      },
      stem: "Berdasarkan tabel di atas, jika kecepatan rata-rata masing-masing kurir dinyatakan sebagai VP, VQ, dan VR, urutan kecepatan dari yang paling lambat hingga paling cepat adalah...",
      options: [
        "VP = VR < VQ",
        "VP < VR < VQ",
        "VQ < VP = VR",
        "VR < VP < VQ",
        "VP = VQ = VR",
      ],
      correctIdx: 0,
      structured: {
        answer: "A (VP = VR < VQ)",
        concept: "Perbandingan Kuantitatif 3 Variabel (KepmenPANRB No. 674/2026) dari tabel data kecepatan.",
        thinkingWay: "Samakan satuan waktu (km/jam) atau langsung bandingkan rasio Jarak ÷ Waktu dalam menit.",
        steps: [
          "1. VP = 18 / 24 = 3/4 = 0,75 km/menit (= 45 km/jam).",
          "2. VQ = 27 / 30 = 9/10 = 0,90 km/menit (= 54 km/jam).",
          "3. VR = 15 / 20 = 3/4 = 0,75 km/menit (= 45 km/jam).",
          "4. Maka VP = VR < VQ.",
        ],
        shortcut: "Sederhanakan pecahan: 18/24 = 3/4 dan 15/20 = 3/4 — langsung terlihat VP = VR!",
        trap: "Mengira kurir R paling lambat hanya karena kolom keterangan bertuliskan 'Padat'.",
        optionAnalysis: {
          B: "VP dan VR sama besar (0,75 km/menit).",
          C: "VQ justru yang paling cepat (0,90 km/menit).",
          D: "Salah membandingkan 15/20 dengan 18/24.",
          E: "VQ lebih besar daripada VP dan VR.",
        },
      },
    },
    {
      topicId: twkTopic.id,
      renderMode: "case",
      payload: {
        kind: "case",
        caseTitle: "Digitalisasi Arsip Layanan Kependudukan Daerah 3T",
        caseBody:
          "Pemerintah Kabupaten X berencana mendigitalisasi seluruh arsip akta sipil warga melalui aplikasi cloud pihak ketiga agar pengurusan dokumen di kecamatan terpencil lebih cepat. Namun, rancangan kontrak awal belum mencantumkan lokasi pusat data di wilayah hukum Indonesia serta belum mengatur hak audit keamanan siber oleh BSSN/pemda.",
      },
      stem: "Berdasarkan studi kasus di atas, apabila pejabat pembuat keputusan tetap menandatangani kontrak tanpa klausul lokalisasi/keamanan data dan audit BSSN, prinsip konstitusional dan nilai bela negara yang berpotensi dilanggar adalah...",
      options: [
        "Asas efisiensi belanja barang karena kontrak cloud seharusnya selalu lebih murah",
        "Kewajiban negara melindungi data pribadi warga (Pasal 28G ayat 1 UUD 1945) serta kesiapsiagaan pertahanan siber nasional terhadap ancaman kebocoran data strategis",
        "Kewenangan penuh pemerintah pusat untuk melarang seluruh inovasi digital di daerah",
        "Kewajiban seluruh warga daerah 3T untuk memiliki komputer pribadi sebelum dilayani",
        "Larangan kerja sama dengan penyedia teknologi informasi dalam negeri",
      ],
      correctIdx: 1,
      structured: {
        answer: "B",
        concept: "Bela Negara Nirmiliter (Keamanan Siber) dan Perlindungan Data Pribadi (Pasal 28G ayat 1 UUD 1945).",
        thinkingWay: "Identifikasi risiko strategis pada studi kasus: data kependudukan adalah aset vital negara dan hak privasi warga.",
        steps: [
          "1. Kontrak cloud tanpa yurisdiksi hukum Indonesia & hak audit membuka celah kebocoran data sipil.",
          "2. Pasal 28G(1) UUD 1945 menjamin perlindungan diri pribadi dan rasa aman.",
          "3. Pengamanan data publik merupakan bagian dari ketahanan siber nasional (Bela Negara nirmiliter).",
        ],
        shortcut: "Pada studi kasus TIK/data publik, utamakan opsi yang menegakkan perlindungan data warga + audit keamanan resmi.",
        trap: "Opsi A mengorbankan keamanan nasional demi efisiensi biaya semata.",
        optionAnalysis: {
          A: "Efisiensi biaya tidak boleh mengabaikan kedaulatan dan keamanan data warga.",
          C: "Inovasi digital daerah tetap didorong selama memenuhi standar keamanan.",
          D: "Melanggar asas pelayanan publik yang inklusif.",
          E: "Justru penyedia dalam negeri yang patuh regulasi perlu diutamakan.",
        },
      },
    },
  ];

  const now = Date.now();
  let inserted = 0;

  for (const item of dynamicItems) {
    const [existing] = await db
      .select({ id: questions.id })
      .from(questions)
      .where(eq(questions.stem, item.stem))
      .limit(1);
    if (existing) continue;

    const qId = createId();
    const labels = ["A", "B", "C", "D", "E"] as const;
    await db.transaction(async (tx) => {
      await tx.insert(questions).values({
        id: qId,
        topicId: item.topicId,
        questionType: "single_choice",
        renderMode: item.renderMode,
        renderPayloadJson: JSON.stringify(item.payload),
        difficulty: "very_hard",
        stem: item.stem,
        estimatedSeconds: 75,
        isOftenTested: true,
        oftenTestedEvidence: "Simulasi soal visual terstruktur sesuai KepmenPANRB 674/2026",
        status: "published",
        createdBy: admin.id,
        updatedBy: admin.id,
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(questionOptions).values(
        item.options.map((content, idx) => ({
          id: createId(),
          questionId: qId,
          label: labels[idx]!,
          content,
          isCorrect: idx === item.correctIdx,
          scoreWeight: idx === item.correctIdx ? 5 : 0,
          orderIndex: idx + 1,
        })),
      );

      await tx.insert(questionExplanations).values({
        id: createId(),
        questionId: qId,
        content: item.structured.concept,
        structuredJson: JSON.stringify(item.structured),
        referenceNote: "Dynamic Question Showcase (KepmenPANRB 674/2026)",
        updatedAt: now,
      });
    });
    inserted += 1;
  }

  console.log(JSON.stringify({ dynamicShowcaseInserted: inserted }));
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
