import { NextResponse } from "next/server";
import { z } from "zod";
import {
  CONTENT_STATUSES,
  QUESTION_DIFFICULTIES,
  QUESTION_TYPES,
  USER_ROLES,
} from "@/constants/enums";
import {
  listAdminQuestions,
  recordAuditLog,
} from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  questionExplanations,
  questionOptions,
  questions,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { ValidationError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";

const createQuestionSchema = z.object({
  topicId: z.string().min(1),
  questionType: z.enum(QUESTION_TYPES),
  difficulty: z.enum(QUESTION_DIFFICULTIES),
  stem: z.string().trim().min(10, "Teks soal minimal 10 karakter."),
  estimatedSeconds: z.number().int().min(10).max(600).default(60),
  status: z.enum(CONTENT_STATUSES).default("draft"),
  isOftenTested: z.boolean().default(false),
  oftenTestedEvidence: z.string().trim().optional(),
  explanation: z.string().trim().min(5, "Pembahasan minimal 5 karakter."),
  referenceNote: z.string().trim().optional(),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(3),
        content: z.string().trim().min(1),
        isCorrect: z.boolean(),
        scoreWeight: z.number().int().min(0).max(10).default(0),
      }),
    )
    .min(2, "Minimal 2 pilihan jawaban.")
    .max(5),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const { searchParams } = new URL(request.url);
    const rows = await listAdminQuestions({
      status: searchParams.get("status") ?? undefined,
      difficulty: searchParams.get("difficulty") ?? undefined,
    });
    return NextResponse.json({ data: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = createQuestionSchema.parse(body);

    if (parsed.isOftenTested && !parsed.oftenTestedEvidence) {
      throw new ValidationError(
        "Label 'sering keluar' wajib menyertakan bukti atau referensi sumber.",
      );
    }

    const hasValidKey = parsed.options.some(
      (opt) => opt.isCorrect || opt.scoreWeight > 0,
    );
    if (!hasValidKey) {
      throw new ValidationError(
        "Soal wajib memiliki minimal satu kunci jawaban atau bobot skor.",
      );
    }

    const now = Date.now();
    const questionId = createId();

    await db.transaction(async (tx) => {
      await tx.insert(questions).values({
        id: questionId,
        topicId: parsed.topicId,
        questionType: parsed.questionType,
        difficulty: parsed.difficulty,
        stem: parsed.stem,
        estimatedSeconds: parsed.estimatedSeconds,
        isOftenTested: parsed.isOftenTested,
        oftenTestedEvidence: parsed.oftenTestedEvidence ?? null,
        status: parsed.status,
        createdBy: actor.id,
        updatedBy: actor.id,
        publishedAt: parsed.status === "published" ? now : null,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(questionOptions).values(
        parsed.options.map((opt, idx) => ({
          id: createId(),
          questionId,
          label: opt.label,
          content: opt.content,
          isCorrect: opt.isCorrect,
          scoreWeight: opt.scoreWeight,
          orderIndex: idx + 1,
        })),
      );

      await tx.insert(questionExplanations).values({
        id: createId(),
        questionId,
        content: parsed.explanation,
        referenceNote: parsed.referenceNote ?? null,
        updatedAt: now,
      });
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "question",
      entityId: questionId,
      action: "create",
      toStatus: parsed.status,
    });

    return NextResponse.json({ data: { id: questionId } }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
