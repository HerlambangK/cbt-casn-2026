# System Architecture — CBT CASN Learning Platform

## 1. Tech Stack

| Kategori | Teknologi Wajib | Catatan Operasional |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) & React | Utamakan React Server Components (RSC); Client Components hanya untuk interaktivitas. |
| **Language** | TypeScript (`strict: true`) | Wajib patuh pada aturan type safety di `ENGINEERING_GUIDELINES.md`. |
| **UI & Styling** | Tailwind CSS, `shadcn/ui`, Lucide Icons | Gunakan blok `shadcn/ui` sebagai starting point yang diadaptasi ke design system. |
| **Data Visualization** | Recharts (kompatibel `shadcn/ui`) | Hanya render data agregasi aktual dari database. |
| **Form & Validation** | React Hook Form + Zod | Validasi di client untuk UX dan **wajib divalidasi ulang di server** dengan skema Zod yang sama. |
| **Database** | Turso (libSQL), `@libsql/client`, Drizzle ORM, Drizzle Kit | **Wajib dialect SQLite** (`sqlite-core`). Dilarang menggunakan dialect PostgreSQL. |
| **Testing** | Vitest & Playwright | Vitest untuk unit/integration; Playwright untuk alur E2E kritis (CBT, Auth, PDF). |

---

## 2. Database Configuration (Turso libSQL)

### 2.1 Environment Variables
```env
TURSO_CONNECTION_URL=libsql://sistemcbt-coba.aws-ap-northeast-1.turso.io
TURSO_AUTH_TOKEN=
```

Aturan konfigurasi:
- `TURSO_CONNECTION_URL` dan `TURSO_AUTH_TOKEN` **wajib** dibaca dari environment variables (`.env.local` di lokal, secret manager di production).
- **Dilarang** melakukan hardcode token, mengekspos token ke browser (`NEXT_PUBLIC_*`), atau melakukan commit `.env*` ke Git.
- Gunakan driver `drizzle-orm/libsql` bersama `@libsql/client`.
- Aktifkan foreign key constraint pada koneksi SQLite/libSQL (`PRAGMA foreign_keys = ON;`).
- Seluruh perubahan skema wajib melalui Drizzle Kit migrations (`drizzle-kit generate` dan `drizzle-kit migrate`).

### 2.2 Strategi Backup & Restore
- **Scheduled Snapshot:** Manfaatkan point-in-time recovery / dump berkala Turso (`turso db shell <db> .dump > backup_YYYYMMDD.sql`) sebelum menjalankan migrasi mayor.
- **Pre-Migration Check:** Sebelum migrasi pada database target, wajib ekspor skema dan verifikasi di database lokal/staging (`file:local.db` libSQL) terlebih dahulu.
- **Restore Drill:** File dump SQL dapat dipulihkan ke instance Turso baru atau SQLite lokal secara deterministik karena seluruh skema menggunakan SQLite-compatible DDL.

---

## 3. Data Domains & Entity Relationship

Skema database dirancang menggunakan pendekatan relasional SQLite-compatible untuk 22 domain inti tanpa tabel redundan.

### 3.1 Konvensi Skema Wajib
- **Primary Keys:** `text` (UUIDv7 / CUID2) agar aman untuk distributed generation dan mudah dimigrasi.
- **Foreign Keys:** Eksplisit dengan `references(() => ...)` serta kebijakan `onDelete` yang tepat (`cascade` untuk child murni seperti `question_options`, `restrict` untuk referensi historis seperti soal pada sesi ujian).
- **Timestamps:** `createdAt` dan `updatedAt` (integer Unix epoch ms atau ISO-8601 text konsisten di seluruh tabel).
- **Soft Delete:** `deletedAt` nullable pada entitas master (`users`, `categories`, `topics`, `materials`, `questions`, `exam_packages`) agar riwayat sesi ujian historis tetap utuh.
- **Status Lifecycle:** Enum text tervalidasi (`draft`, `review`, `revision`, `approved`, `published`, `archived`).

### 3.2 Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ user_roles : "has"
    roles ||--o{ user_roles : "assigned"
    roles ||--o{ role_permissions : "grants"
    permissions ||--o{ role_permissions : "mapped"

    categories ||--o{ categories : "parent_of"
    categories ||--o{ topics : "contains"
    topics ||--o{ topics : "parent_of"
    topics ||--o{ materials : "has"
    materials ||--o{ material_sections : "structured_into"
    users ||--o{ bookmarks : "saves"
    materials ||--o{ bookmarks : "bookmarked_in"

    source_documents ||--o{ source_references : "cited_in"
    source_references ||--o{ materials : "backs"
    source_references ||--o{ questions : "backs"

    topics ||--o{ questions : "categorizes"
    questions ||--o{ question_options : "has"
    questions ||--o| question_explanations : "explained_by"
    questions ||--o{ question_media : "uses"

    exam_packages ||--o{ exam_questions : "includes"
    questions ||--o{ exam_questions : "placed_in"

    users ||--o{ practice_sessions : "takes"
    users ||--o{ exam_sessions : "attempts"
    exam_packages ||--o{ exam_sessions : "instantiates"

    exam_sessions ||--o{ user_answers : "records"
    practice_sessions ||--o{ user_answers : "records"
    questions ||--o{ user_answers : "answered_for"

    exam_sessions ||--o{ question_time_tracking : "measures"
    practice_sessions ||--o{ question_time_tracking : "measures"
    exam_sessions ||--o| exam_results : "produces"

    users ||--o{ audit_logs : "performs"
```

### 3.3 Ringkasan Domain & Indexing Kunci

| Kelompok Domain | Tabel | Unique Constraints & Indexing Penting |
| :--- | :--- | :--- |
| **Auth & RBAC** | `users`, `roles` (`user_roles`), `permissions` (`role_permissions`) | Unique `users.email`, `roles.name`, `permissions.code`; Composite PK pada `user_roles(userId, roleId)` dan `role_permissions(roleId, permissionId)`. |
| **Kurikulum & Materi** | `categories`, `topics`, `materials` (`regulationStatus`, `sourceCitation`), `material_sections`, `bookmarks` | Unique `slug` per parent; Index `(status, topicId)` pada `materials`; Composite unique `(userId, materialId)` pada `bookmarks`. |
| **Sumber PDF** | `source_documents`, `source_references` | Index `source_documents(uploadedBy, createdAt)`; Index `source_references(sourceDocumentId, pageNumber)` untuk pelacakan halaman. |
| **Bank Soal & Media** | `questions` (`renderMode`, `renderPayloadJson`, `caseGroupCode`), `question_options` (`mediaId`), `question_explanations` (`structuredJson`), `question_media` | Index `(status, topicId, difficulty)` pada `questions`; Index `question_options(questionId, orderIndex)`; Index `question_media(questionId, mediaType)`. |
| **Paket Ujian** | `exam_packages` (`shuffleQuestions`, `passingGradeConfigJson`), `exam_questions` | Unique `exam_packages.slug`; Composite unique `(examPackageId, questionId)` dan index `(examPackageId, orderIndex)` pada `exam_questions`. |
| **Sesi Belajar & CBT** | `practice_sessions`, `exam_sessions`, `user_answers`, `question_time_tracking`, `exam_results` | Index `exam_sessions(userId, status, serverDeadlineAt)`; Composite unique `(sessionType, sessionId, questionId)` pada `user_answers` (menjamin autosave idempoten); Unique `exam_results.examSessionId` (mencegah double scoring). |
| **Governance** | `audit_logs` | Index `(entityType, entityId, createdAt)` dan `actorId` untuk penelusuran perubahan konten & aksi sensitif. |

---

## 4. Modular Monolith & Feature-Based Architecture

Aplikasi menggunakan pola **Modular Monolith** (tanpa microservices pada tahap ini) dengan pemisahan 4 layer yang tegas:

1. **Presentation Layer (`src/app/`, `src/components/`, `src/features/*/components/`):** Rendering UI, form state, interaksi pengguna, pemanggilan Server Actions / Route Handlers.
2. **Business Logic Layer (`src/features/*/services/`):** Aturan bisnis (kalkulasi skor, validasi deadline CBT, transisi workflow konten, orkestrasi import PDF).
3. **Data Access Layer (`src/features/*/repositories/`):** Seluruh query Drizzle ORM terenkapsulasi per domain.
4. **Infrastructure Layer (`src/lib/`):** Koneksi DB Turso, session/auth provider, object storage abstraction, PDF parser, AI provider adapter, logger.

### Struktur Direktori Acuan
```text
src/
├── app/
│   ├── (auth)/                 # Login, register, callback
│   ├── (student)/              # Dashboard student, materials, practice, cbt, results
│   ├── (admin)/                # Dashboard admin, question-bank, pdf-import, image-studio
│   └── api/                    # Route handlers (autosave, upload, file serving, cron/cleanup)
├── components/
│   ├── ui/                     # Primitif shadcn/ui
│   ├── shared/                 # PageHeader, DataTable, EmptyState, ErrorState, ConfirmDialog
│   └── layouts/                # Sidebar, AppHeader, CBTFullscreenShell
├── features/
│   ├── dashboard/
│   ├── materials/
│   ├── question-bank/
│   ├── practice/
│   ├── cbt/
│   ├── results/
│   ├── pdf-import/
│   └── question-image-studio/
├── lib/
│   ├── db/                     # client.ts, schema/, migrations/
│   ├── auth/                   # session, RBAC guards
│   ├── storage/                # StorageProvider interface + local/S3-compatible adapter
│   ├── validations/            # Shared Zod schemas & helpers
│   └── utils/                  # Formatters, error classes, constants
├── config/                     # Env validation (Zod), navigation, exam scoring defaults
├── hooks/                      # Reusable client hooks (misal useAutosave, useServerTimer)
├── types/                      # Global shared TypeScript types
└── constants/                  # Enums & status constants
```

---

## 5. Repository & Service Pattern

- **Isolasi Query:** UI (`app/` dan `components/`) **dilarang** mengimpor `db` atau menjalankan query Drizzle secara langsung.
- **Aliran Dependensi:** `Page / Route Handler` → `Service` → `Repository` → `Drizzle/Turso`.
- **Single-Purpose Queries:** Setiap fungsi repository memilih hanya kolom yang dibutuhkan (`select({ ... })`) untuk mencegah overfetching dan kebocoran kunci jawaban.
- **Anti-Abstraction Berlebihan:** Tidak perlu membuat generic `BaseRepository<T>` jika justru menyulitkan type inference Drizzle.

---

## 6. Security Architecture

1. **Authentication & Server-Side RBAC:**
   - Setiap Server Component terproteksi, Server Action, dan API Route **wajib** memverifikasi sesi dan role/permission di server (tidak boleh hanya mengandalkan `middleware.ts`).
2. **Proteksi IDOR (Insecure Direct Object Reference):**
   - Query ke `exam_sessions`, `practice_sessions`, `user_answers`, `exam_results`, dan `bookmarks` **wajib** menyertakan klausa `eq(table.userId, currentUser.id)` kecuali aktor adalah Super Admin yang terotorisasi.
3. **Proteksi Kunci Jawaban CBT Aktif:**
   - Repository khusus CBT (`getActiveExamQuestions`) hanya melakukan projection kolom soal, opsi (`id`, `label`, `content`, `orderIndex`), dan media. Kolom `isCorrect`, `scoreWeight`, dan `explanation` tidak pernah di-query atau diserialisasi selama `exam_sessions.status === 'in_progress'`.
4. **Validasi Input & Rate Limiting:**
   - Seluruh body request divalidasi dengan Zod. Endpoint sensitif (login, submit CBT, upload file) dilindungi rate limiter.
5. **Keamanan File Upload (PDF & Gambar):**
   - Validasi magic bytes / MIME type (`application/pdf`, `image/png`, `image/webp`, `image/svg+xml`) dan batas ukuran file di server.
   - File **SVG TIU wajib disanitasi** (menghapus `<script>`, event handler `on*`, dan external `<use>`/`foreignObject`) sebelum disimpan atau dirender.
   - Dokumen PDF sumber disimpan secara privat dan hanya dapat diakses melalui endpoint terotorisasi oleh Admin (bukan URL publik statis).
6. **Audit Trail:**
   - Setiap perubahan status konten, penghapusan soal/materi, dan aksi administratif dicatat ke `audit_logs`.

---

## 7. Future Scalability & Migration Path

Desain Modular Monolith memastikan fleksibilitas di masa depan tanpa rewrite besar:
- **Database:** Penggunaan Drizzle ORM + SQLite-compatible schema memungkinkan migrasi mulus dari Turso Cloud ke **self-hosted libSQL (`sqld`)** atau SQLite lokal di VPS hanya dengan mengganti `TURSO_CONNECTION_URL`.
- **Hosting:** Next.js App Router dapat di-deploy ke **VPS (Docker + Node.js)** maupun platform serverless tanpa vendor lock-in.
- **Object Storage:** Operasi upload/read file melalui interface `StorageProvider` (`putObject`, `getSignedOrAuthorizedStream`, `deleteObject`) sehingga mudah berpindah dari local disk VPS ke S3 / Cloudflare R2.
- **AI Provider:** Fitur PDF extraction/drafting dan Image Studio menggunakan interface adapter (`AIProvider`) yang terisolasi di `src/lib/ai/`, sehingga penambahan atau pergantian provider AI tidak menyentuh business logic inti.
