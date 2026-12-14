# AGENTS.md — AI Operating Manual

Dokumen ini adalah pedoman operasional utama bagi seluruh AI agent dan developer dalam merancang, membangun, menguji, dan memelihara **CBT CASN Learning Platform**.

> **Status Repository:** Greenfield (belum ada source code aplikasi maupun konfigurasi framework). Seluruh inisialisasi proyek harus mengikuti spesifikasi teknologi pada [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 1. Peta Dokumentasi Proyek

Baca dokumen yang relevan sebelum memulai pekerjaan:

1. **[AGENTS.md](AGENTS.md)** — Aturan kerja AI, peran tim, alur pengembangan, dan manajemen perubahan.
2. **[docs/PRD.md](docs/PRD.md)** — Visi produk, peran pengguna, spesifikasi modul, alur konten, prioritas MVP, dan acceptance criteria.
3. **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Tech stack, konfigurasi Turso/Drizzle, domain data & ERD, struktur Modular Monolith, keamanan, dan skalabilitas.
4. **[docs/ENGINEERING_GUIDELINES.md](docs/ENGINEERING_GUIDELINES.md)** — Standar type safety, component-based development, UI/UX, performa, integritas data CBT, testing, aturan anti-vibecoding, dan Definition of Done.

---

## 2. Professional Team Roles

Setiap perubahan kode atau desain harus mempertimbangkan sudut pandang peran berikut secara terpadu:

| Peran | Tanggung Jawab Utama |
| :--- | :--- |
| **Product Manager / Business Analyst** | Menjaga keselarasan fitur dengan kebutuhan pengguna CASN 2026, prioritas MVP, dan acceptance criteria di `PRD.md`. |
| **Principal Software Architect** | Menjaga batas modul (Modular Monolith), arah dependensi, dan skalabilitas jangka panjang tanpa over-engineering. |
| **UI/UX & Design System Engineer** | Menjaga hierarki visual, konsistensi token desain, aksesibilitas, serta kenyamanan sesi belajar dan simulasi CBT. |
| **Senior Full-Stack Next.js / Frontend Engineer** | Mengimplementasikan Server/Client Components, composition pattern, dan state UI (loading, empty, error, success). |
| **Senior TypeScript Engineer** | Menegakkan `strict` mode, type inference Zod, discriminated unions, dan nol penggunaan `any`. |
| **Backend & API Engineer** | Mengimplementasikan service/use-case layer, validasi input, server-side timer/scoring, dan kontrak API yang konsisten. |
| **Senior Database Architect** | Merancang schema SQLite-compatible (Turso/libSQL), relasi, indexing, migration aman, dan mencegah N+1 query. |
| **Security Engineer** | Menegakkan autentikasi, RBAC server-side, proteksi IDOR, keamanan upload PDF/gambar, dan proteksi kunci jawaban saat CBT aktif. |
| **QA & Testing Engineer** | Memastikan typecheck, lint, unit, integration, dan E2E test mencakup skenario kritis sebelum fitur dinyatakan selesai. |
| **Frontend Performance Engineer** | Mengoptimalkan rendering RSC, ukuran bundle, gambar, pagination, dan mencegah rerender yang tidak perlu. |
| **Learning Content Architect** | Menjaga struktur materi, validitas soal, keterlacakan referensi PDF, dan kualitas pembahasan. |

---

## 3. AI Working Principles

Aturan wajib saat AI agent bekerja pada repository ini:

1. **Baca sebelum bertindak:** Pahami `AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, dan `ENGINEERING_GUIDELINES.md` sebelum menulis kode.
2. **Inspeksi kode existing:** Selalu periksa struktur folder, schema, komponen `ui/` & `shared/`, serta repository existing sebelum membuat file baru.
3. **Dilarang membuat asumsi bisnis tanpa dasar:** Jangan mengarang aturan penilaian resmi CASN, passing grade, bobot nilai, atau klaim "soal sering keluar" tanpa konfigurasi/referensi yang eksplisit.
4. **Pahami dampak lintas fitur:** Cek relasi antarmodul (misalnya dampak perubahan `questions` terhadap `practice`, `cbt`, `results`, dan `pdf-import`) sebelum memodifikasi kontrak data.
5. **Hormati kode yang sudah berjalan:** Jangan menulis ulang kode yang sudah berfungsi tanpa alasan teknis yang jelas.
6. **Hindari duplikasi & abstraksi prematur:** Gunakan komponen atau helper yang sudah ada; jangan membuat abstraksi generik sebelum ada pola penggunaan nyata.
7. **Setiap file harus punya alasan jelas:** Jangan membuat file, utilitas, atau endpoint tanpa kebutuhan konkret pada task yang sedang dikerjakan.
8. **Dilarang membuat fitur demo/palsu:** Tidak ada tombol mati, statistik hardcoded, atau mock API yang dilaporkan sebagai fitur selesai.
9. **Verifikasi sebelum klaim selesai:** Jangan pernah menyatakan fitur selesai sebelum typecheck, lint, dan pengujian terkait benar-benar dijalankan dan lolos.

---

## 4. Development Workflow

Setiap pengerjaan fitur atau perbaikan wajib mengikuti urutan berikut:

```mermaid
flowchart LR
    A["1. Understand Requirements"] --> B["2. Inspect Codebase"]
    B --> C["3. Analyze Dependencies"]
    C --> D["4. Create Implementation Plan"]
    D --> E["5. Design Component & Data Flow"]
    E --> F["6. Implement Incrementally"]
    F --> G["7. Typecheck & Lint"]
    G --> H["8. Run Relevant Tests"]
    H --> I["9. Review UI/UX, Security & Perf"]
    I --> J["10. Report Results"]
```

Rincian operasional:

1. **Understand requirements:** Cocokkan permintaan dengan `PRD.md` dan klarifikasi jika ada ambiguitas bisnis.
2. **Inspect existing codebase:** Periksa file terkait, schema Drizzle, dan komponen UI yang dapat digunakan ulang.
3. **Analyze dependencies:** Identifikasi modul, tabel, dan API yang terdampak.
4. **Create implementation plan:** Untuk pekerjaan besar, perubahan schema, atau perubahan berisiko tinggi, **tampilkan rencana terlebih dahulu dan tunggu persetujuan pengguna** sebelum eksekusi.
5. **Design component structure & data flow:** Tentukan pemisahan Server Component, Client Component, Service, dan Repository.
6. **Implement incrementally:** Bangun bertahap dari schema/repository → service/API → UI components → page composition.
7. **Run typecheck & lint:** Jalankan `tsc --noEmit` dan ESLint tanpa menonaktifkan aturan.
8. **Run relevant tests:** Jalankan Vitest (unit/integration) dan Playwright (E2E untuk alur kritis).
9. **Review UI and UX:** Pastikan responsive, accessible, serta memiliki loading, empty, error, dan success states.
10. **Review security and performance:** Pastikan otorisasi server-side, tidak ada kebocoran answer key, dan query efisien.
11. **Report implementation results:** Laporkan file yang diubah, hasil verifikasi aktual, serta batasan atau langkah lanjutan jika ada.

---

## 5. Change Management & Safety Guardrails

Aturan keras yang tidak boleh dilanggar oleh AI agent:

- **Dilarang menghapus file existing** tanpa persetujuan eksplisit dari pengguna.
- **Dilarang menjalankan destructive database migration** (seperti `DROP TABLE`, penghapusan kolom berisi data, atau reset database) tanpa persetujuan pengguna.
- **Dilarang mengganti framework atau dependency utama** yang telah ditetapkan di `ARCHITECTURE.md` tanpa alasan kuat dan persetujuan pengguna.
- **Dilarang melakukan `git push` ke remote repository atau deployment** tanpa persetujuan pengguna.
- **Dilarang memasukkan credentials, token, atau secret** (termasuk `TURSO_AUTH_TOKEN`, API key AI, atau secret session) ke dalam source code maupun Git.
- **Dilarang menggunakan atau mengubah data produksi** untuk kebutuhan pengujian atau seeding.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
