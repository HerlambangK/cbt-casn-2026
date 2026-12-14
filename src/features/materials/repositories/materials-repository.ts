import { and, asc, desc, eq, isNull, like, ne, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  bookmarks,
  categories,
  materials,
  materialSections,
  topics,
} from "@/lib/db/schema";

export async function listPublishedMaterials(params: {
  userId: string;
  query?: string;
  categoryId?: string;
}) {
  const conditions = [
    eq(materials.status, "published"),
    isNull(materials.deletedAt),
  ];

  if (params.categoryId) {
    conditions.push(eq(topics.categoryId, params.categoryId));
  }

  if (params.query?.trim()) {
    const pattern = `%${params.query.trim()}%`;
    const searchCond = or(
      like(materials.title, pattern),
      like(materials.summary, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  return db
    .select({
      id: materials.id,
      topicId: materials.topicId,
      title: materials.title,
      slug: materials.slug,
      summary: materials.summary,
      regulationStatus: materials.regulationStatus,
      sourceCitation: materials.sourceCitation,
      estimatedReadMinutes: materials.estimatedReadMinutes,
      topicName: topics.name,
      categoryName: categories.name,
      subtestType: categories.subtestType,
      bookmarkId: bookmarks.id,
      readProgress: bookmarks.lastReadProgressPercent,
    })
    .from(materials)
    .innerJoin(topics, eq(materials.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .leftJoin(
      bookmarks,
      and(
        eq(bookmarks.materialId, materials.id),
        eq(bookmarks.userId, params.userId),
      ),
    )
    .where(and(...conditions))
    .orderBy(asc(categories.orderIndex), asc(materials.orderIndex), desc(materials.publishedAt));
}

export async function getPublishedMaterialBySlug(slug: string, userId: string) {
  const [material] = await db
    .select({
      id: materials.id,
      topicId: materials.topicId,
      title: materials.title,
      slug: materials.slug,
      summary: materials.summary,
      content: materials.content,
      regulationStatus: materials.regulationStatus,
      sourceCitation: materials.sourceCitation,
      estimatedReadMinutes: materials.estimatedReadMinutes,
      publishedAt: materials.publishedAt,
      topicName: topics.name,
      categoryName: categories.name,
      subtestType: categories.subtestType,
    })
    .from(materials)
    .innerJoin(topics, eq(materials.topicId, topics.id))
    .innerJoin(categories, eq(topics.categoryId, categories.id))
    .where(
      and(
        eq(materials.slug, slug),
        eq(materials.status, "published"),
        isNull(materials.deletedAt),
      ),
    )
    .limit(1);

  if (!material) return null;

  const [sections, [bookmark], [nextMaterial]] = await Promise.all([
    db
      .select({
        id: materialSections.id,
        heading: materialSections.heading,
        anchorId: materialSections.anchorId,
        content: materialSections.content,
        orderIndex: materialSections.orderIndex,
      })
      .from(materialSections)
      .where(eq(materialSections.materialId, material.id))
      .orderBy(asc(materialSections.orderIndex)),
    db
      .select({
        id: bookmarks.id,
        lastReadProgressPercent: bookmarks.lastReadProgressPercent,
      })
      .from(bookmarks)
      .where(
        and(eq(bookmarks.materialId, material.id), eq(bookmarks.userId, userId)),
      )
      .limit(1),
    db
      .select({
        slug: materials.slug,
        title: materials.title,
      })
      .from(materials)
      .where(
        and(
          eq(materials.status, "published"),
          isNull(materials.deletedAt),
          ne(materials.id, material.id),
        ),
      )
      .orderBy(asc(materials.orderIndex), desc(materials.publishedAt))
      .limit(1),
  ]);

  return {
    material,
    sections,
    isBookmarked: Boolean(bookmark),
    readProgress: bookmark?.lastReadProgressPercent ?? 0,
    nextMaterial: nextMaterial ?? null,
  };
}

export async function listCategoriesAndTopics() {
  const [cats, topicList] = await Promise.all([
    db
      .select({
        id: categories.id,
        name: categories.name,
        slug: categories.slug,
        subtestType: categories.subtestType,
      })
      .from(categories)
      .where(isNull(categories.deletedAt))
      .orderBy(asc(categories.orderIndex)),
    db
      .select({
        id: topics.id,
        categoryId: topics.categoryId,
        name: topics.name,
        slug: topics.slug,
      })
      .from(topics)
      .where(isNull(topics.deletedAt))
      .orderBy(asc(topics.orderIndex)),
  ]);

  return { categories: cats, topics: topicList };
}
