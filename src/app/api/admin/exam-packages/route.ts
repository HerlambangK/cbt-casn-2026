import { and, eq, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DEFAULT_CASN_SCORING_CONFIG } from "@/config/scoring";
import { REGULATION_STATUSES, USER_ROLES } from "@/constants/enums";
import { recordAuditLog } from "@/features/question-bank/repositories/question-bank-repository";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  categories,
  examPackages,
  examQuestions,
  questions,
  topics,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { ValidationError } from "@/lib/utils/errors";
import { createId, slugify } from "@/lib/utils/id";
import { DEFAULT_CASN_2026_PASSING_GRADE } from "@/lib/validations/question-content";

const createPkgSchema = z.object({
  title: z.string().trim().min(5).max(160),
  description: z.string().trim().optional(),
  durationMinutes: z.number().int().min(5).max(180).default(100),
  twkCount: z.number().int().min(0).max(100).default(30),
  tiuCount: z.number().int().min(0).max(100).default(35),
  tkpCount: z.number().int().min(0).max(100).default(45),
  shuffleQuestions: z.boolean().default(true),
  regulationStatus: z.enum(REGULATION_STATUSES).default("official_2026"),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const actor = await requireRoleApi(USER_ROLES.SUPER_ADMIN);
    const body: unknown = await request.json();
    const parsed = createPkgSchema.parse(body);

    const pickBySubtest = async (subtest: "TWK" | "TIU" | "TKP", limitCount: number) => {
      if (limitCount <= 0) return [];
      return db
        .select({ id: questions.id })
        .from(questions)
        .innerJoin(topics, eq(questions.topicId, topics.id))
        .innerJoin(categories, eq(topics.categoryId, categories.id))
        .where(
          and(
            eq(questions.status, "published"),
            isNull(questions.deletedAt),
            eq(categories.subtestType, subtest),
          ),
        )
        .orderBy(sql`RANDOM()`)
        .limit(limitCount);
    };

    const [twk, tiu, tkp] = await Promise.all([
      pickBySubtest("TWK", parsed.twkCount),
      pickBySubtest("TIU", parsed.tiuCount),
      pickBySubtest("TKP", parsed.tkpCount),
    ]);

    const items = [
      ...twk.map((q) => ({ id: q.id, subtest: "TWK" as const })),
      ...tiu.map((q) => ({ id: q.id, subtest: "TIU" as const })),
      ...tkp.map((q) => ({ id: q.id, subtest: "TKP" as const })),
    ];

    if (items.length === 0) {
      throw new ValidationError(
        "Tidak ada soal berstatus published yang tersedia untuk disusun ke paket.",
      );
    }

    const pkgId = createId();
    const now = Date.now();
    const slug = `${slugify(parsed.title)}-${pkgId.slice(0, 6)}`;

    await db.transaction(async (tx) => {
      await tx.insert(examPackages).values({
        id: pkgId,
        title: parsed.title,
        slug,
        description: parsed.description ?? null,
        durationSeconds: parsed.durationMinutes * 60,
        scoringConfigJson: JSON.stringify(DEFAULT_CASN_SCORING_CONFIG),
        passingGradeConfigJson: JSON.stringify(DEFAULT_CASN_2026_PASSING_GRADE),
        regulationStatus: parsed.regulationStatus,
        shuffleQuestions: parsed.shuffleQuestions,
        status: "published",
        isDefaultCasn: true,
        createdBy: actor.id,
        createdAt: now,
        updatedAt: now,
      });

      await tx.insert(examQuestions).values(
        items.map((item, idx) => ({
          id: createId(),
          examPackageId: pkgId,
          questionId: item.id,
          subtest: item.subtest,
          orderIndex: idx + 1,
        })),
      );
    });

    await recordAuditLog({
      actorId: actor.id,
      entityType: "exam_package",
      entityId: pkgId,
      action: "create",
      toStatus: "published",
      metadata: { totalQuestions: items.length },
    });

    return NextResponse.json(
      { data: { id: pkgId, slug, totalQuestions: items.length } },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
