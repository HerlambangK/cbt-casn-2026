import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  auditLogs,
  categories,
  questionExplanations,
  questionMedia,
  questionOptions,
  questions,
  topics,
} from "@/lib/db/schema";

export async function listAdminQuestions(filters?: {
  status?: string;
  difficulty?: string;
}) {
  const conditions = [isNull(questions.deletedAt)];
  if (filters?.status) {
    conditions.push(eq(questions.status, filters.status));
  }
  if (filters?.difficulty) {
    conditions.push(eq(questions.difficulty, filters.difficulty));
  }

  return db
    .select({
      id: questions.id,
      stem: questions.stem,
      questionType: questions.questionType,
      difficulty: questions.difficulty,
      status: questions.status,
      estimatedSeconds: questions.estimatedSeconds,
      isOftenTested: questions.isOftenTested,
      topicName: topics.name,
      categoryName: categories.name,
      subtestType: categories.subtestType,
      createdAt: questions.createdAt,
    })
    .from(questions)
    .innerJoin(topics, eq(questions.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(questions.createdAt))
    .limit(100);
}

export async function getQuestionFullForAdmin(questionId: string) {
  const [question] = await db
    .select()
    .from(questions)
    .where(and(eq(questions.id, questionId), isNull(questions.deletedAt)))
    .limit(1);

  if (!question) return null;

  const [options, [explanation], media] = await Promise.all([
    db
      .select()
      .from(questionOptions)
      .where(eq(questionOptions.questionId, question.id)),
    db
      .select()
      .from(questionExplanations)
      .where(eq(questionExplanations.questionId, question.id))
      .limit(1),
    db
      .select()
      .from(questionMedia)
      .where(eq(questionMedia.questionId, question.id)),
  ]);

  return { question, options, explanation: explanation ?? null, media };
}

export async function recordAuditLog(params: {
  actorId: string;
  entityType: string;
  entityId: string;
  action: string;
  fromStatus?: string | null;
  toStatus?: string | null;
  metadata?: Record<string, unknown>;
}) {
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorId: params.actorId,
    entityType: params.entityType,
    entityId: params.entityId,
    action: params.action,
    fromStatus: params.fromStatus ?? null,
    toStatus: params.toStatus ?? null,
    metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
    createdAt: Date.now(),
  });
}
