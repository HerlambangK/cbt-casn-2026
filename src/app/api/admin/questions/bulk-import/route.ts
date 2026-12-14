import { isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  QUESTION_DIFFICULTIES,
  QUESTION_RENDER_MODES,
  QUESTION_TYPES,
  USER_ROLES,
} from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  questionExplanations,
  questionOptions,
  questions,
  topics,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { createId } from "@/lib/utils/id";
import {
  questionVisualPayloadSchema,
  structuredExplanationSchema,
} from "@/lib/validations/question-content";

const importItemSchema = z.object({
  topicSlug: z.string().min(1),
  questionType: z.enum(QUESTION_TYPES).default("single_choice"),
  renderMode: z.enum(QUESTION_RENDER_MODES).default("text"),
  renderPayload: questionVisualPayloadSchema.optional(),
  difficulty: z.enum(QUESTION_DIFFICULTIES).default("medium"),
  stem: z.string().trim().min(10),
  estimatedSeconds: z.number().int().min(10).max(600).default(60),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(3),
        content: z.string().trim().min(1),
        isCorrect: z.boolean(),
        scoreWeight: z.number().int().min(0).max(10).default(0),
      }),
    )
    .min(2)
    .max(5),
  explanation: z.string().trim().min(5),
  structuredExplanation: structuredExplanationSchema.optional(),
});

const bulkImportSchema = z.object({
  dryRun: z.boolean().default(true),
  items: z.array(z.unknown()).min(1).max(200),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsedReq = bulkImportSchema.parse(body);

    const [allTopics, existingStemsRows] = await Promise.all([
      db.select({ id: topics.id, slug: topics.slug }).from(topics).where(isNull(topics.deletedAt)),
      db.select({ stem: questions.stem }).from(questions).where(isNull(questions.deletedAt)),
    ]);

    const topicMap = new Map(allTopics.map((t) => [t.slug, t.id]));
    const existingStems = new Set(existingStemsRows.map((r) => r.stem.trim()));

    const validItems: Array<z.infer<typeof importItemSchema>> = [];
    const errors: Array<{ index: number; reason: string }> = [];
    let duplicateCount = 0;

    parsedReq.items.forEach((rawItem, idx) => {
      const checked = importItemSchema.safeParse(rawItem);
      if (!checked.success) {
        errors.push({
          index: idx + 1,
          reason: checked.error.issues[0]?.message ?? "Format item tidak valid.",
        });
        return;
      }

      if (!topicMap.has(checked.data.topicSlug)) {
        errors.push({
          index: idx + 1,
          reason: `Topik '${checked.data.topicSlug}' tidak ditemukan.`,
        });
        return;
      }

      if (existingStems.has(checked.data.stem.trim())) {
        duplicateCount += 1;
        errors.push({
          index: idx + 1,
          reason: "Terdeteksi duplikat teks soal di database.",
        });
        return;
      }

      if (!checked.data.options.some((o) => o.isCorrect || o.scoreWeight > 0)) {
        errors.push({
          index: idx + 1,
          reason: "Soal tidak memiliki kunci jawaban atau bobot skor.",
        });
        return;
      }

      existingStems.add(checked.data.stem.trim());
      validItems.push(checked.data);
    });

    if (parsedReq.dryRun) {
      return NextResponse.json({
        data: {
          dryRun: true,
          validCount: validItems.length,
          duplicateCount,
          errorCount: errors.length,
          errors: errors.slice(0, 20),
          preview: validItems.slice(0, 5).map((v) => ({
            topicSlug: v.topicSlug,
            difficulty: v.difficulty,
            stem: v.stem.slice(0, 120),
          })),
        },
      });
    }

    const now = Date.now();
    for (const item of validItems) {
      const qId = createId();
      await db.transaction(async (tx) => {
        await tx.insert(questions).values({
          id: qId,
          topicId: topicMap.get(item.topicSlug)!,
          questionType: item.questionType,
          renderMode: item.renderMode,
          renderPayloadJson: item.renderPayload
            ? JSON.stringify(item.renderPayload)
            : null,
          difficulty: item.difficulty,
          stem: item.stem,
          estimatedSeconds: item.estimatedSeconds,
          status: "draft",
          createdBy: actor.id,
          updatedBy: actor.id,
          createdAt: now,
          updatedAt: now,
        });

        await tx.insert(questionOptions).values(
          item.options.map((opt, idx) => ({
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
          content: item.explanation,
          structuredJson: item.structuredExplanation
            ? JSON.stringify(item.structuredExplanation)
            : null,
          updatedAt: now,
        });
      });
    }

    await recordAuditLog({
      actorId: actor.id,
      entityType: "question",
      entityId: "bulk_import_json",
      action: "bulk_import",
      toStatus: "draft",
      metadata: {
        importedCount: validItems.length,
        duplicateCount,
        errorCount: errors.length,
      },
    });

    return NextResponse.json(
      {
        data: {
          dryRun: false,
          importedCount: validItems.length,
          duplicateCount,
          errorCount: errors.length,
          errors: errors.slice(0, 20),
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
