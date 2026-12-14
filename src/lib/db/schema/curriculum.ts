import {
  AnySQLiteColumn,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { users } from "./auth";

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    parentId: text("parent_id").references((): AnySQLiteColumn => categories.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    subtestType: text("subtest_type"), // TWK | TIU | TKP | null
    description: text("description"),
    orderIndex: integer("order_index").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    deletedAt: integer("deleted_at"),
  },
  (table) => [
    uniqueIndex("categories_slug_unique").on(table.slug),
    index("categories_parent_idx").on(table.parentId),
  ],
);

export const topics = sqliteTable(
  "topics",
  {
    id: text("id").primaryKey(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    parentId: text("parent_id").references((): AnySQLiteColumn => topics.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    description: text("description"),
    orderIndex: integer("order_index").notNull().default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    deletedAt: integer("deleted_at"),
  },
  (table) => [
    uniqueIndex("topics_slug_unique").on(table.slug),
    index("topics_category_idx").on(table.categoryId),
  ],
);

export const sourceDocuments = sqliteTable(
  "source_documents",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    fileName: text("file_name").notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    fileSize: integer("file_size").notNull(),
    versionLabel: text("version_label").notNull().default("1.0"),
    pageCount: integer("page_count").notNull().default(0),
    needsOcr: integer("needs_ocr", { mode: "boolean" }).notNull().default(false),
    extractedTextJson: text("extracted_text_json"),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [index("source_documents_uploader_idx").on(table.uploadedBy, table.createdAt)],
);

export const sourceReferences = sqliteTable(
  "source_references",
  {
    id: text("id").primaryKey(),
    sourceDocumentId: text("source_document_id")
      .notNull()
      .references(() => sourceDocuments.id, { onDelete: "cascade" }),
    pageNumber: integer("page_number").notNull(),
    excerpt: text("excerpt").notNull(),
    confidenceNote: text("confidence_note"),
    needsVerification: integer("needs_verification", { mode: "boolean" })
      .notNull()
      .default(true),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [
    index("source_references_doc_page_idx").on(
      table.sourceDocumentId,
      table.pageNumber,
    ),
  ],
);

export const materials = sqliteTable(
  "materials",
  {
    id: text("id").primaryKey(),
    topicId: text("topic_id")
      .notNull()
      .references(() => topics.id, { onDelete: "restrict" }),
    sourceReferenceId: text("source_reference_id").references(
      () => sourceReferences.id,
      { onDelete: "set null" },
    ),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    summary: text("summary"),
    content: text("content").notNull(),
    status: text("status").notNull().default("draft"),
    regulationStatus: text("regulation_status")
      .notNull()
      .default("official_2026"),
    sourceCitation: text("source_citation"),
    orderIndex: integer("order_index").notNull().default(0),
    estimatedReadMinutes: integer("estimated_read_minutes").notNull().default(5),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    updatedBy: text("updated_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    publishedAt: integer("published_at"),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
    deletedAt: integer("deleted_at"),
  },
  (table) => [
    uniqueIndex("materials_slug_unique").on(table.slug),
    index("materials_status_topic_idx").on(table.status, table.topicId),
  ],
);

export const materialSections = sqliteTable(
  "material_sections",
  {
    id: text("id").primaryKey(),
    materialId: text("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    heading: text("heading").notNull(),
    anchorId: text("anchor_id").notNull(),
    content: text("content").notNull(),
    orderIndex: integer("order_index").notNull().default(0),
  },
  (table) => [index("material_sections_material_idx").on(table.materialId, table.orderIndex)],
);

export const bookmarks = sqliteTable(
  "bookmarks",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    materialId: text("material_id")
      .notNull()
      .references(() => materials.id, { onDelete: "cascade" }),
    lastReadProgressPercent: integer("last_read_progress_percent")
      .notNull()
      .default(0),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("bookmarks_user_material_unique").on(
      table.userId,
      table.materialId,
    ),
  ],
);
