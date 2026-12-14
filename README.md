# cbt-casn-2026

**CBT CASN Learning Platform** — Platform pembelajaran terstruktur dan simulasi *Computer Based Test* (CBT) untuk persiapan seleksi CASN 2026.

## Tech Stack
- Next.js App Router, React, TypeScript (`strict: true`)
- Tailwind CSS, `shadcn/ui` primitives, Lucide Icons
- Auth.js (Credentials + JWT Session & Server-side RBAC)
- Turso libSQL + Drizzle ORM + Drizzle Kit
- Vitest & Playwright

## Dokumentasi Proyek
- `AGENTS.md` — Pedoman operasional AI & peran tim
- `docs/PRD.md` — Product Requirements Document
- `docs/ARCHITECTURE.md` — System Architecture & ERD
- `docs/ENGINEERING_GUIDELINES.md` — Engineering & Design Standards

## Menjalankan Lokal
```bash
cp .env.example .env.local
npm install
npx drizzle-kit migrate
npm run dev
```
