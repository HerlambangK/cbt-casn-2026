import { and, asc, eq, isNull } from "drizzle-orm";
import { NextResponse } from "next/server";
import { USER_ROLES } from "@/constants/enums";
import { requireRoleApi } from "@/lib/auth/guards";
import { db } from "@/lib/db/client";
import {
  categories,
  questionExplanations,
  questionOptions,
  questions,
  topics,
} from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET(): Promise<NextResponse> {
  try {
    await requireRoleApi(USER_ROLES.SUPER_ADMIN);

    const [qRows, optRows, expRows] = await Promise.all([
      db
        .select({
          id: questions.id,
          topicSlug: topics.slug,
          subtest: categories.subtestType,
          questionType: questions.questionType,
          renderMode: questions.renderMode,
          renderPayloadJson: questions.renderPayloadJson,
          difficulty: questions.difficulty,
          stem: questions.stem,
          estimatedSeconds: questions.estimatedSeconds,
          status: questions.status,
        })
        .from(questions)
        .innerJoin(topics, eq(questions.topicId, topics.id))
        .innerJoin(categories, eq(topics.categoryId, categories.id))
        .where(isNull(questions.deletedAt))
        .limit(300),
      db
        .select({
          questionId: questionOptions.questionId,
          label: questionOptions.label,
          content: questionOptions.content,
          isCorrect: questionOptions.isCorrect,
          scoreWeight: questionOptions.scoreWeight,
        })
        .from(questionOptions)
        .orderBy(asc(questionOptions.orderIndex)),
      db.select().from(questionExplanations),
    ]);

    const optMap = new Map<string, typeof optRows>();
    for (const o of optRows) {
      const list = optMap.get(o.questionId) ?? [];
      list.push(o);
      optMap.set(o.questionId, list);
    }
    const expMap = new Map(expRows.map((e) => [e.questionId, e]));

    const exported = qRows.map((q) => ({
      topicSlug: q.topicSlug,
      subtest: q.subtest,
      questionType: q.questionType,
      renderMode: q.renderMode,
      difficulty: q.difficulty,
      stem: q.stem,
      estimatedSeconds: q.estimatedSeconds,
      status: q.status,
      options: (optMap.get(q.id) ?? []).map((o) => ({
        label: o.label,
        content: o.content,
        isCorrect: o.isCorrect,
        scoreWeight: o.scoreWeight,
      })),
      explanation: expMap.get(q.id)?.content ?? "",
    }));

    return new NextResponse(JSON.stringify(exported, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="cbt-casn-questions-export.json"',
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
