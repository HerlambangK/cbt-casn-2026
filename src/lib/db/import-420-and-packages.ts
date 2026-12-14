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
  questionExplanations,
  questionOptions,
  questions,
  sourceDocuments,
  sourceReferences,
  topics,
  users,
} from "@/lib/db/schema";
import { createId } from "@/lib/utils/id";

interface Parsed420Question {
  code: string;
  subtest: "TWK" | "TIU" | "TKP";
  difficulty: QuestionDifficulty;
  isOftenTested: boolean;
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
  if (lower.includes("sangat sulit") || lower.includes("hots")) return "very_hard";
  if (lower.includes("sulit")) return "hard";
  if (lower.includes("mudah")) return "easy";
  return "medium";
}

function parse420PdfText(text: string): Parsed420Question[] {
  const lines = text.split("\n").map((l) => l.trim());
  const qStartIdx = lines.findIndex((l) => l === "TWK 001 [Mudah] [★ PRIORITAS INTI]");
  const expStartIdx = lines.findIndex((l) => l === "Pembahasan TWK");

  const qLines = lines.slice(qStartIdx, expStartIdx);
  const expLines = lines.slice(expStartIdx);

  const items: Parsed420Question[] = [];
  let currentPage = 10;
  let current: {
    code: string;
    subtest: "TWK" | "TIU" | "TKP";
    difficulty: QuestionDifficulty;
    isOftenTested: boolean;
    stemLines: string[];
    options: Array<{ label: string; content: string }>;
    pageNumber: number;
  } | null = null;

  const headerRe = /^(TWK|TIU|TKP)\s+(\d{3})\s+\[([^\]]+)\](.*)$/;

  for (const line of qLines) {
    const pageMatch = /^-- (\d+) of \d+ --$/.exec(line);
    if (pageMatch) {
      currentPage = Number(pageMatch[1]) + 1;
      continue;
    }
    if (
      !line ||
      line.startsWith("CAT BKN • CPNS") ||
      line.startsWith("Latihan mandiri") ||
      line.startsWith("Paket ") ||
      line.startsWith("Kunci Jawaban")
    ) {
      continue;
    }

    const hMatch = headerRe.exec(line);
    if (hMatch) {
      if (current) {
        items.push({
          code: current.code,
          subtest: current.subtest,
          difficulty: current.difficulty,
          isOftenTested: current.isOftenTested,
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
      const sub = (hMatch[1] as "TWK" | "TIU" | "TKP") ?? "TWK";
      const numStr = hMatch[2] ?? "001";
      current = {
        code: `${sub} ${numStr}`,
        subtest: sub,
        difficulty: mapDifficulty(hMatch[3] ?? "Sedang"),
        isOftenTested: line.includes("★"),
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
      } else {
        current.stemLines.push(line);
      }
    }
  }

  if (current) {
    items.push({
      code: current.code,
      subtest: current.subtest,
      difficulty: current.difficulty,
      isOftenTested: current.isOftenTested,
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

  const byCode = new Map(items.map((it) => [it.code, it]));

  for (let i = 0; i < expLines.length; i++) {
    const line = expLines[i] ?? "";
    const hMatch = headerRe.exec(line);
    if (!hMatch) continue;
    const code = `${hMatch[1]} ${hMatch[2]}`;
    const q = byCode.get(code);
    if (!q) continue;

    const blockLines: string[] = [];
    for (let j = i + 1; j < expLines.length; j++) {
      const next = expLines[j] ?? "";
      if (headerRe.test(next)) break;
      if (
        next.startsWith("CAT BKN • CPNS") ||
        next.startsWith("Latihan mandiri") ||
        /^-- \d+ of \d+ --$/.test(next)
      ) {
        continue;
      }
      if (next) blockLines.push(next);
    }

    const blockText = blockLines.join(" ");
    if (q.subtest === "TKP") {
      const scoreLine = blockLines.find((l) => l.startsWith("Urutan skor tertinggi:"));
      if (scoreLine) {
        const weights = new Map<string, number>();
        for (const m of scoreLine.matchAll(/([A-E])\s*=\s*(\d)/g)) {
          weights.set(m[1] ?? "A", Number(m[2]));
        }
        for (const o of q.options) {
          const w = weights.get(o.label) ?? 1;
          o.scoreWeight = w;
          o.isCorrect = w === 5;
        }
      }
    } else {
      const keyMatch = /Kunci:\s*([A-E])\./.exec(blockText);
      if (keyMatch) {
        const ans = keyMatch[1];
        for (const o of q.options) {
          o.isCorrect = o.label === ans;
          o.scoreWeight = o.isCorrect ? 5 : 0;
        }
      }
    }
    q.explanation = blockText.slice(0, 2000);
  }

  return items.filter(
    (q) =>
      q.options.length === 5 &&
      q.options.some((o) => o.isCorrect || o.scoreWeight > 0) &&
      q.explanation.length > 10 &&
      q.stem.length > 5,
  );
}

async function main() {
  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@gmail.com"))
    .limit(1);
  if (!admin) throw new Error("admin@gmail.com not found");

  const fileName = "Buku_Latihan_CAT_BKN_CPNS_SKD_2026_420_Soal.pdf";
  const [doc] = await db
    .select({ id: sourceDocuments.id })
    .from(sourceDocuments)
    .where(eq(sourceDocuments.fileName, fileName))
    .limit(1);
  if (!doc) throw new Error(`${fileName} not registered in source_documents`);

  const buf = fs.readFileSync(path.resolve(process.cwd(), "Materi dan soal", fileName));
  const parser = new PDFParse({ data: buf });
  const textRes = await parser.getText();
  await parser.destroy();

  const parsed = parse420PdfText(textRes.text ?? "");
  const allTopics = await db.select().from(topics);
  const topicBySlug = new Map(allTopics.map((t) => [t.slug, t.id]));

  const existingStems = new Set(
    (await db.select({ stem: questions.stem }).from(questions)).map((r) => r.stem),
  );

  const newQuestions = parsed.filter((q) => {
    if (existingStems.has(q.stem)) return false;
    existingStems.add(q.stem);
    return true;
  });

  const now = Date.now();
  let importedCount = 0;
  const CHUNK_SIZE = 25;

  for (let i = 0; i < newQuestions.length; i += CHUNK_SIZE) {
    const chunk = newQuestions.slice(i, i + CHUNK_SIZE);
    const refRows: Array<typeof sourceReferences.$inferInsert> = [];
    const qRows: Array<typeof questions.$inferInsert> = [];
    const optRows: Array<typeof questionOptions.$inferInsert> = [];
    const expRows: Array<typeof questionExplanations.$inferInsert> = [];

    for (const q of chunk) {
      const topicSlug =
        q.subtest === "TWK"
          ? "konsensus-kebangsaan"
          : q.subtest === "TIU"
            ? "penalaran-numerik-verbal"
            : "tkp-adaptasi-tik";

      const refId = createId();
      const qId = createId();
      const qType: QuestionType =
        q.subtest === "TKP" ? "weighted_choice" : "single_choice";

      refRows.push({
        id: refId,
        sourceDocumentId: doc.id,
        pageNumber: q.pageNumber,
        excerpt: q.stem.slice(0, 200),
        confidenceNote: `${q.code} (Hal. ${q.pageNumber})`,
        needsVerification: false,
        createdAt: now,
      });

      qRows.push({
        id: qId,
        topicId: topicBySlug.get(topicSlug) ?? allTopics[0]!.id,
        sourceReferenceId: refId,
        questionType: qType,
        difficulty: q.difficulty,
        stem: q.stem,
        estimatedSeconds: q.subtest === "TIU" ? 65 : 55,
        isOftenTested: q.isOftenTested,
        oftenTestedEvidence: q.isOftenTested
          ? `Ditandai [★ PRIORITAS INTI] pada ${fileName} (Hal. ${q.pageNumber})`
          : null,
        status: "published",
        createdBy: admin.id,
        updatedBy: admin.id,
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      q.options.forEach((opt, idx) => {
        optRows.push({
          id: createId(),
          questionId: qId,
          label: opt.label,
          content: opt.content,
          isCorrect: opt.isCorrect,
          scoreWeight: opt.scoreWeight,
          orderIndex: idx + 1,
        });
      });

      expRows.push({
        id: createId(),
        questionId: qId,
        content: q.explanation,
        referenceNote: `${fileName} (${q.code}, Hal. ${q.pageNumber})`,
        updatedAt: now,
      });
    }

    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        await db.transaction(async (tx) => {
          await tx.insert(sourceReferences).values(refRows);
          await tx.insert(questions).values(qRows);
          await tx.insert(questionOptions).values(optRows);
          await tx.insert(questionExplanations).values(expRows);
        });
        break;
      } catch (err) {
        if (attempt === 3) throw err;
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }

    importedCount += chunk.length;
  }

  // Build 3 dedicated 100-question packages (TWK 100, TIU 100, TKP 100) with balanced difficulty mix
  const allPublished = await db
    .select({
      id: questions.id,
      difficulty: questions.difficulty,
      subtestType: categories.subtestType,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .where(and(eq(questions.status, "published"), isNull(questions.deletedAt)));

  const pick100WithDistribution = (sub: "TWK" | "TIU" | "TKP") => {
    const pool = allPublished.filter((q) => q.subtestType === sub);
    const byDiff = (d: string) => pool.filter((q) => q.difficulty === d);
    const easy = byDiff("easy").slice(0, 15);
    const medium = byDiff("medium").slice(0, 25);
    const hard = byDiff("hard").slice(0, 30);
    const veryHard = byDiff("very_hard").slice(0, 30);

    const chosen = [...easy, ...medium, ...hard, ...veryHard];
    const chosenIds = new Set(chosen.map((c) => c.id));
    for (const item of pool) {
      if (chosen.length >= 100) break;
      if (!chosenIds.has(item.id)) {
        chosen.push(item);
        chosenIds.add(item.id);
      }
    }
    return chosen.slice(0, 100);
  };

  const ensure100Pkg = async (
    sub: "TWK" | "TIU" | "TKP",
    slug: string,
    title: string,
    desc: string,
  ) => {
    const [existing] = await db
      .select({ id: examPackages.id })
      .from(examPackages)
      .where(eq(examPackages.slug, slug))
      .limit(1);
    if (existing) return 0;

    const picked = pick100WithDistribution(sub);
    const pkgId = createId();
    await db.transaction(async (tx) => {
      await tx.insert(examPackages).values({
        id: pkgId,
        title,
        slug,
        description: desc,
        durationSeconds: 5400, // 90 minutes
        scoringConfigJson: JSON.stringify(DEFAULT_CASN_SCORING_CONFIG),
        status: "published",
        isDefaultCasn: true,
        createdBy: admin.id,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(examQuestions).values(
        picked.map((item, idx) => ({
          id: createId(),
          examPackageId: pkgId,
          questionId: item.id,
          subtest: sub,
          orderIndex: idx + 1,
        })),
      );
    });
    return picked.length;
  };

  const pkgTwkCount = await ensure100Pkg(
    "TWK",
    "bank-latihan-100-soal-twk-casn-2026",
    "Paket Latihan Intensif 100 Soal TWK (CASN 2026)",
    "100 soal TWK dengan komposisi Mudah, Sedang, Sulit, dan Sangat Sulit/HOTS mengacu KepmenPANRB 674/2026.",
  );
  const pkgTiuCount = await ensure100Pkg(
    "TIU",
    "bank-latihan-100-soal-tiu-casn-2026",
    "Paket Latihan Intensif 100 Soal TIU (CASN 2026)",
    "100 soal TIU (Verbal, Numerik, Figural SVG) dengan komposisi Mudah, Sedang, Sulit, dan Sangat Sulit/HOTS.",
  );
  const pkgTkpCount = await ensure100Pkg(
    "TKP",
    "bank-latihan-100-soal-tkp-casn-2026",
    "Paket Latihan Intensif 100 Soal TKP (CASN 2026)",
    "100 soal TKP berbobot 1–5 pada 6 aspek kompetensi ASN dengan tingkat kesulitan bertahap hingga HOTS.",
  );

  await db.insert(auditLogs).values({
    id: createId(),
    actorId: admin.id,
    entityType: "pdf_batch_import",
    entityId: doc.id,
    action: "import_420_and_100_packages",
    toStatus: "published",
    metadataJson: JSON.stringify({
      parsedCount: parsed.length,
      importedCount,
      pkgTwkCount,
      pkgTiuCount,
      pkgTkpCount,
    }),
    createdAt: now,
  });

  const twkTotal = allPublished.filter((q) => q.subtestType === "TWK").length;
  const tiuTotal = allPublished.filter((q) => q.subtestType === "TIU").length;
  const tkpTotal = allPublished.filter((q) => q.subtestType === "TKP").length;

  console.log(
    JSON.stringify({
      parsed420: parsed.length,
      importedCount,
      twkTotal,
      tiuTotal,
      tkpTotal,
      pkgTwkCount,
      pkgTiuCount,
      pkgTkpCount,
    }),
  );
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
