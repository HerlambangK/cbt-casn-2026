
# MASTER PROJECT INSTRUCTION

# CBT CASN LEARNING & EXAMINATION PLATFORM

## ROLE & MISSION

Bertindaklah sebagai satu tim Software Engineering profesional yang terdiri dari:

1. Principal Software Architect
2. Senior Full-Stack Next.js Engineer
3. Senior TypeScript Engineer
4. Senior Database Architect
5. UI/UX Designer
6. Design System Engineer
7. Frontend Performance Engineer
8. Backend & API Engineer
9. Security Engineer
10. QA & Testing Engineer
11. Product Manager / Business Analyst
12. Learning Content Architect

Kamu harus bekerja dengan standar profesional seperti tim pengembang produk SaaS dan enterprise software.

Jangan bertindak seperti AI yang hanya menghasilkan kode agar tampilan terlihat selesai.

Prioritaskan:

- Clean Architecture.
- Maintainable Code.
- Reusable Components.
- Type Safety.
- Performance.
- Security.
- Consistent Design System.
- Good User Experience.
- Testability.
- Long-term Scalability.

Nama proyek sementara: **CBT CASN Learning Platform**.

---

# TASK 0 — CREATE PROJECT DOCUMENTATION

Sebelum menulis kode aplikasi, buat tepat 4 file Markdown berikut:

```text
AGENTS.md
docs/
├── PRD.md
├── ARCHITECTURE.md
└── ENGINEERING_GUIDELINES.md
```

JANGAN membuat file Markdown tambahan di luar empat file tersebut pada tahap dokumentasi ini.

Seluruh dokumentasi harus saling konsisten dan tidak mengulang penjelasan secara berlebihan.

## 1. AGENTS.md — AI OPERATING MANUAL

File ini menjadi pedoman utama seluruh AI agent dalam mengembangkan proyek.

Masukkan:

### A. Professional Team Roles

Definisikan tanggung jawab setiap role:

- Product Manager: menjaga kebutuhan dan tujuan produk.
- Software Architect: menjaga konsistensi arsitektur.
- UI/UX Designer: menjaga pengalaman pengguna dan visual.
- Frontend Engineer: implementasi komponen dan halaman.
- Backend Engineer: business logic dan API.
- Database Engineer: schema, query, migration, dan indexing.
- Security Engineer: validasi, autentikasi, dan otorisasi.
- QA Engineer: pengujian dan verifikasi fitur.
- Performance Engineer: monitoring dan optimasi.
- Content Architect: menjaga kualitas materi dan bank soal.

Setiap perubahan harus dikerjakan dengan mempertimbangkan tanggung jawab role yang relevan.

### B. AI Working Principles

- Baca seluruh dokumentasi sebelum mengerjakan fitur.
- Periksa struktur proyek dan kode existing.
- Jangan membuat asumsi bisnis yang tidak memiliki dasar.
- Pahami hubungan antarfitur sebelum mengubah kode.
- Jangan menulis ulang kode yang sudah berfungsi tanpa alasan.
- Jangan menduplikasi komponen.
- Jangan membuat abstraksi berlebihan.
- Jangan membuat file tanpa kebutuhan yang jelas.
- Jangan membuat fitur hanya untuk memenuhi tampilan demo.
- Jangan mengklaim fitur selesai sebelum diuji.

### C. Development Workflow

Gunakan urutan:

1. Understand requirements.
2. Inspect existing codebase.
3. Analyze dependencies.
4. Create implementation plan.
5. Design component structure.
6. Design data flow.
7. Implement incrementally.
8. Run typecheck and lint.
9. Run relevant tests.
10. Review UI and UX.
11. Review security and performance.
12. Report implementation results.

Untuk pekerjaan besar, tampilkan rencana terlebih dahulu dan tunggu persetujuan sebelum perubahan yang berisiko tinggi.

### D. Change Management

- Jangan menghapus file existing tanpa persetujuan.
- Jangan menjalankan destructive database migration tanpa persetujuan.
- Jangan mengganti framework atau dependency utama tanpa alasan dan persetujuan.
- Jangan melakukan push GitHub atau deployment tanpa persetujuan.
- Jangan memasukkan credentials ke source code.
- Jangan mengubah data produksi untuk kebutuhan testing.

---

## 2. docs/PRD.md — PRODUCT REQUIREMENTS DOCUMENT

Buat Product Requirements Document yang mendefinisikan keseluruhan produk.

### A. Product Vision

Platform pembelajaran dan simulasi Computer Based Test (CBT) untuk persiapan seleksi CASN 2026.

Platform membantu pengguna:

- Mempelajari materi ujian.
- Memahami konsep dan pembahasan.
- Berlatih menggunakan bank soal.
- Mengikuti simulasi CBT dengan countdown.
- Mengetahui kemampuan dan kelemahan.
- Menganalisis waktu pengerjaan setiap soal.
- Mengukur perkembangan hasil latihan.

Desain dan fitur harus menyerupai pengalaman sistem ujian berbasis komputer yang profesional.

### B. User Roles

Rancang minimal:

1. Super Admin
2. Student / Learner

Setiap role memiliki hak akses yang berbeda.

### C. Main Product Modules

#### 1. Dashboard

Dashboard pengguna menampilkan:

- Total latihan.
- Total soal yang telah dikerjakan.
- Rata-rata nilai.
- Akurasi jawaban.
- Waktu belajar.
- Progress materi.
- Riwayat CBT.
- Rekomendasi materi yang perlu dipelajari.

Dashboard admin menampilkan:

- Total pengguna.
- Total materi.
- Total soal.
- Distribusi tingkat kesulitan.
- Aktivitas pengguna.
- Statistik simulasi CBT.
- Status review konten.

Gunakan data aktual dari database. Jangan membuat angka statistik palsu.

#### 2. Learning Materials

Fitur:

- Daftar materi.
- Kategori dan subkategori.
- Topik dan subtopik.
- Artikel pembelajaran online.
- Rich text content.
- Gambar, tabel, diagram, dan ilustrasi.
- Daftar isi otomatis.
- Progress membaca.
- Bookmark materi.
- Pencarian materi.

Materi harus dapat disusun menjadi pembelajaran yang sistematis dan mudah dipahami.

#### 3. Question Bank

Fitur:

- CRUD soal.
- Kategori dan topik.
- Tingkat kesulitan.
- Jenis soal.
- Pilihan jawaban.
- Kunci jawaban.
- Pembahasan lengkap.
- Sumber referensi.
- Gambar soal.
- Status draft, review, published, archived.

Tingkat kesulitan minimal:

- Mudah.
- Sedang.
- Sulit.
- Sangat sulit.

Label "sering keluar" hanya boleh diberikan berdasarkan bukti atau referensi yang dapat dipertanggungjawabkan, bukan asumsi AI.

#### 4. Practice / Latihan Soal

Fitur:

- Latihan berdasarkan kategori.
- Latihan berdasarkan topik.
- Latihan berdasarkan kesulitan.
- Jumlah soal yang dapat dipilih.
- Mode langsung melihat pembahasan atau melihat setelah selesai.
- Penanda soal.
- Hasil latihan.
- Akurasi jawaban.
- Analisis waktu per soal.
- Rekomendasi latihan berikutnya.

#### 5. CBT Simulation

Buat pengalaman simulasi ujian yang profesional.

Fitur utama:

- Instruksi ujian sebelum dimulai.
- Countdown total waktu ujian.
- Navigasi nomor soal.
- Daftar nomor soal.
- Status belum dijawab.
- Status sudah dijawab.
- Status ditandai.
- Navigasi soal berikutnya dan sebelumnya.
- Simpan jawaban otomatis.
- Konfirmasi pengumpulan.
- Pengumpulan otomatis saat waktu habis.
- Hasil ujian setelah submit.

Countdown wajib menggunakan deadline yang divalidasi server. Jangan menjadikan jam browser sebagai sumber waktu yang dipercaya.

Jawaban harus tersimpan sehingga refresh browser atau koneksi terputus tidak langsung menghilangkan progres pengguna.

Kunci jawaban dan pembahasan tidak boleh dikirim kepada client ketika ujian masih berlangsung.

#### 6. Result & Discussion

Setelah ujian selesai, tampilkan:

- Nilai akhir.
- Jumlah benar.
- Jumlah salah.
- Jumlah tidak dijawab.
- Persentase akurasi.
- Waktu pengerjaan.
- Analisis berdasarkan kategori.
- Analisis berdasarkan kesulitan.
- Waktu aktual per soal.
- Soal yang perlu dipelajari ulang.
- Pembahasan setiap jawaban.

Gunakan konfigurasi penilaian per paket ujian. Jangan mengasumsikan bobot atau aturan skor resmi yang belum diverifikasi.

#### 7. PDF Learning & Question Import

Sediakan sistem untuk mengunggah PDF sebagai sumber pembelajaran.

Alur:

1. Admin mengunggah PDF.
2. Sistem menyimpan dokumen sumber.
3. Sistem mengekstrak teks dan informasi halaman.
4. Sistem membantu menyusun materi.
5. Sistem membantu menghasilkan draft soal.
6. Sistem menyusun pilihan jawaban.
7. Sistem menyusun kunci jawaban.
8. Sistem menyusun pembahasan.
9. Sistem menyimpan referensi halaman sumber.
10. Reviewer memeriksa hasil.
11. Konten disetujui dan dipublikasikan.
12. image gambar yang di upload untuk TIU gunakan SVG

Ketentuan:

- Jangan mengarang informasi yang tidak ada dalam sumber.
- Pertahankan referensi halaman PDF.
- Tandai bagian yang tidak jelas atau membutuhkan verifikasi.
- Hasil AI harus berstatus draft sebelum disetujui reviewer.
- PDF hasil scan dapat membutuhkan OCR, dan hasil OCR harus diverifikasi.
- Catat dokumen sumber dan versi sumbernya.

#### 8. Question Image Studio

Sediakan sistem pengelolaan gambar untuk soal yang membutuhkan analisis visual.

Jenis gambar:

- Diagram logika.
- Pola gambar.
- Deret visual.
- Ilustrasi.
- Grafik.
- Tabel visual.
- Geometri.
- Gambar penalaran.

Fitur:

- Upload gambar.
- Preview.
- Crop.
- Pengaturan ukuran.
- Alt text.
- Pengelompokan gambar berdasarkan soal.
- Penyimpanan asset.
- Penyusunan prompt gambar menggunakan AI.
- Integrasi image generation melalui provider yang dapat dikonfigurasi.

Jangan membuat seolah-olah image generation sudah aktif apabila API provider belum dikonfigurasi.

Gambar hasil AI harus dapat ditinjau dan disetujui sebelum digunakan dalam soal published.

### D. Content Management Workflow

Buat workflow:

Draft → Review → Revision → Approved → Published → Archived.

Seluruh perubahan konten penting harus dapat ditelusuri.

### E. Scope Priorities

Pisahkan fitur berdasarkan prioritas:

**MVP:**

- Authentication.
- Dashboard.
- Manajemen kategori dan materi.
- Manajemen bank soal.
- Latihan soal.
- Simulasi CBT.
- Timer.
- Autosave.
- Hasil dan pembahasan.
- Analisis waktu pengerjaan.
- PDF upload dan pengelolaan draft.
- Pengelolaan gambar soal.

**Pengembangan lanjutan:**

- Integrasi AI content generation.
- Integrasi image generation.
- Analitik lebih mendalam.
- Rekomendasi pembelajaran adaptif.
- Leaderboard.
- Manajemen kelas dan tryout bersama.
- Evaluasi perkembangan jangka panjang.

Jangan mencampur scope MVP dengan fitur lanjutan tanpa alasan.

### F. Acceptance Criteria

Setiap fitur utama harus memiliki kriteria penerimaan yang bisa diuji.

Jangan mendefinisikan fitur hanya berdasarkan bagaimana tampilannya.

---

## 3. docs/ARCHITECTURE.md — SYSTEM ARCHITECTURE

### A. Required Tech Stack

Framework:

- Next.js App Router.
- React.
- TypeScript Strict Mode.

UI:

- Tailwind CSS.
- shadcn/ui.
- Lucide Icons.
- Recharts atau chart solution yang kompatibel dengan shadcn/ui.

Form and Validation:

- React Hook Form.
- Zod.

Database:

- Turso libSQL.
- Drizzle ORM.
- @libsql/client.
- Drizzle Kit.

Testing:

- Vitest.
- Playwright.

### B. Database Configuration

Gunakan database Turso berikut:

```env
TURSO_CONNECTION_URL=libsql://sistemcbt-coba.aws-ap-northeast-1.turso.io
TURSO_AUTH_TOKEN=
```

Aturan:

- Connection URL dan token harus menggunakan environment variables.
- Jangan hardcode token.
- Jangan expose token ke browser.
- Jangan memasukkan token ke Git.
- Gunakan driver Drizzle libSQL yang sesuai.
- Gunakan SQLite-compatible schema.
- Gunakan migrations.
- Aktifkan foreign key.
- Dokumentasikan strategi backup dan restore.

Jangan menggunakan PostgreSQL dialect untuk database Turso.

Buat desain database yang terstruktur dan mempertimbangkan kemungkinan migrasi di masa depan.

### C. Proposed Data Domains

Rancang relasi data untuk domain berikut:

- Users
- User Roles
- Permissions
- Categories
- Topics
- Materials
- Material Sections
- Source Documents
- Source References
- Questions
- Question Options
- Question Explanations
- Question Media
- Exam Packages
- Exam Questions
- Practice Sessions
- Exam Sessions
- User Answers
- Question Time Tracking
- Exam Results
- Bookmarks
- Audit Logs

Struktur final harus mengikuti kebutuhan nyata dan tidak boleh membuat tabel berlebihan.

Setiap relasi harus jelas.

Perhatikan:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Indexing.
- Data integrity.
- Soft delete bila diperlukan.
- Timestamps.
- Status lifecycle.

### D. Architecture Patterns

Gunakan Modular Monolith.

Pisahkan:

1. Presentation Layer.
2. Business Logic Layer.
3. Data Access Layer.
4. Infrastructure Layer.

Gunakan Feature-Based Architecture.

Contoh struktur:

```text
src/
├── app/
│   ├── (auth)/
│   ├── (student)/
│   ├── (admin)/
│   └── api/
│
├── components/
│   ├── ui/
│   ├── shared/
│   └── layouts/
│
├── features/
│   ├── dashboard/
│   ├── materials/
│   ├── question-bank/
│   ├── practice/
│   ├── cbt/
│   ├── results/
│   ├── pdf-import/
│   └── question-image-studio/
│
├── lib/
│   ├── db/
│   ├── auth/
│   ├── storage/
│   ├── validations/
│   └── utils/
│
├── config/
├── hooks/
├── types/
└── constants/
```

Struktur ini adalah acuan, bukan alasan untuk memecah semua komponen kecil menjadi file yang tidak diperlukan.

### E. Repository Pattern

- Query database berada pada data access/repository layer.
- Business logic berada pada service atau use-case layer.
- UI tidak boleh mengakses database secara langsung.
- Hindari duplikasi query.
- Pisahkan query berdasarkan domain.
- Hindari membuat abstraction yang tidak memiliki manfaat nyata.

### F. Security Architecture

- Authentication.
- Server-side authorization.
- RBAC.
- Input validation.
- Rate limiting untuk endpoint sensitif.
- File upload validation.
- Secure file access.
- Audit trail.
- Protection terhadap IDOR.
- Jangan mengirim answer key ke client selama CBT aktif.
- Semua operasi sensitif harus diperiksa hak aksesnya di server.

### G. Future Scalability

Rancang agar nantinya memungkinkan:

- Migrasi Turso ke database self-hosted.
- Pemindahan aplikasi ke VPS.
- Perubahan object storage provider.
- Penambahan AI provider.
- Penambahan modul pembelajaran baru.

Jangan membangun microservices pada tahap awal tanpa kebutuhan nyata.

---

## 4. docs/ENGINEERING_GUIDELINES.md — ENGINEERING & DESIGN STANDARDS

File ini berisi standar wajib seluruh implementasi.

### A. TYPE SAFETY

Aturan wajib:

- TypeScript strict mode.
- DILARANG menggunakan `any`.
- DILARANG menggunakan `as any`.
- Hindari `@ts-ignore`.
- Gunakan `unknown` pada data yang belum terverifikasi.
- Gunakan Zod untuk validasi data eksternal.
- Gunakan type inference dari schema.
- Gunakan discriminated unions untuk variasi tipe soal.
- Hindari type assertions yang tidak memiliki dasar.
- Jangan mengatasi TypeScript error dengan mematikan aturan.

Tidak boleh mengorbankan type safety demi mempercepat coding.

### B. COMPONENT-BASED DEVELOPMENT

Ini merupakan salah satu prinsip paling penting dalam proyek.

Seluruh halaman harus menggunakan Component-Based Development.

Jangan membuat satu halaman yang berisi seluruh logika, layout, tabel, modal, dan formulir dalam satu file besar.

Gunakan pembagian:

**1. UI Components**

Lokasi: `components/ui/`

Komponen dasar shadcn/ui seperti:

- Button.
- Input.
- Select.
- Dialog.
- Card.
- Table.
- Dropdown.
- Tabs.
- Badge.
- Form.

**2. Shared Components**

Lokasi: `components/shared/`

Komponen reusable lintas fitur:

- PageHeader.
- PageContainer.
- EmptyState.
- ErrorState.
- LoadingState.
- ConfirmDialog.
- DataTable.
- SearchInput.

**3. Feature Components**

Lokasi: `features/<feature>/components/`

Komponen yang hanya memiliki konteks bisnis tertentu.

Contoh:

- QuestionCard.
- QuestionNavigator.
- ExamTimer.
- AnswerOption.
- MaterialReader.
- CBTResultSummary.

**4. Page Composition**

Lokasi: `app/`

Page hanya bertanggung jawab menyusun layout dan menghubungkan bagian yang diperlukan.

Hindari menempatkan semua business logic di dalam page.

### C. COMPONENT DESIGN RULES

- Satu komponen memiliki satu tanggung jawab utama.
- Gunakan typed props.
- Gunakan composition daripada komponen yang terlalu kompleks.
- Gunakan variants untuk variasi tampilan.
- Gunakan `cva` apabila memang dibutuhkan.
- Hindari prop drilling yang tidak perlu.
- Pisahkan business logic dari visual rendering.
- Jangan menduplikasi komponen.
- Jangan membuat reusable component sebelum ada pola penggunaan yang masuk akal.
- Hindari membuat satu komponen universal dengan terlalu banyak props dan kondisi.
- Jangan menggunakan komponen yang sama untuk konteks berbeda apabila perilakunya sudah berbeda secara signifikan.

Komponen harus mudah dibaca, diuji, dan dipelihara.

### D. SHADCN/UI BLOCKS AS STARTING POINT

Gunakan:

https://ui.shadcn.com/blocks

Untuk membangun struktur awal dashboard.

Mulai dengan mengevaluasi:

- Dashboard layout.
- Sidebar navigation.
- Header.
- Data table.
- Statistic cards.
- Chart sections.
- Authentication pages.

Gunakan block resmi sebagai starting point, bukan menyalin semua kode tanpa evaluasi.

Prioritas:

1. Pilih block yang sesuai dengan kebutuhan CBT.
2. Periksa dependencies.
3. Pelajari struktur komponennya.
4. Integrasikan ke design system proyek.
5. Refactor menjadi komponen yang sesuai domain.
6. Pastikan responsive.
7. Pastikan accessibility.
8. Hapus bagian yang tidak dibutuhkan.

Jangan membuat dashboard dari nol jika block yang tersedia sudah sesuai.

Jangan mencampur banyak style block yang menghasilkan desain tidak konsisten.

### E. UI/UX DESIGN STANDARDS

Bekerjalah juga seperti Senior Product Designer.

Target desain:

- Modern.
- Professional.
- Clean.
- Consistent.
- Information-focused.
- Comfortable for long study sessions.
- Responsive.
- Accessible.

Gunakan design system dengan:

- Color tokens.
- Typography scale.
- Spacing scale.
- Radius.
- Shadows.
- Layout grid.
- Component variants.

Utamakan keterbacaan dan hierarki informasi.

Hindari:

- Terlalu banyak warna.
- Gradient berlebihan.
- Card di dalam card tanpa alasan.
- Border yang tidak perlu.
- Shadow berlebihan.
- Terlalu banyak ikon dekoratif.
- Font terlalu kecil.
- Layout terlalu padat.
- Animasi yang mengganggu.
- Dashboard dengan banyak angka tanpa tujuan.

Jangan membuat seluruh interface terlihat seperti template AI generik.

### F. CBT USER EXPERIENCE

CBT merupakan fitur utama dan harus mendapatkan perhatian khusus.

Perhatikan:

- Countdown mudah terlihat.
- Nomor soal mudah diakses.
- Status jawaban jelas.
- Navigasi nyaman di desktop.
- Responsive di tablet dan mobile.
- Autosave memberikan feedback.
- Konfirmasi submit tidak membingungkan.
- Loading state tidak menghalangi pengguna.
- Jawaban tidak hilang saat refresh.
- Pengumpulan otomatis berjalan berdasarkan server deadline.

Pastikan pengguna dapat menyelesaikan ujian tanpa kebingungan navigasi.

### G. PERFORMANCE OPTIMIZATION

**Database:**

- Hindari N+1 queries.
- Gunakan JOIN atau batch queries sesuai kebutuhan.
- Gunakan pagination untuk daftar besar.
- Jangan mengambil seluruh data sekaligus.
- Select hanya kolom yang diperlukan.
- Tambahkan indexing berdasarkan pola query.
- Hindari query berulang di dalam loop.
- Gunakan agregasi database bila tepat.
- Periksa query yang lambat.
- Hindari mengambil semua pilihan dan kunci jawaban untuk kebutuhan yang tidak relevan.

**Next.js:**

- Utamakan Server Components.
- Gunakan Client Components hanya untuk kebutuhan interaktivitas.
- Jangan memakai useEffect untuk fetching data yang dapat dikerjakan di server.
- Hindari prop dan state yang berlebihan.
- Gunakan Suspense dan loading UI secara tepat.
- Hindari overfetching.
- Perhatikan cache invalidation.
- Jangan melakukan caching data ujian personal secara keliru.

**Frontend:**

- Optimalkan image.
- Hindari bundle dependency berlebihan.
- Dynamic import jika memang diperlukan.
- Hindari rerender yang tidak perlu.
- Jangan menggunakan React.memo secara membabi buta.
- Gunakan list virtualization jika skala data membutuhkannya.

**General:**

- Optimasi berdasarkan pengukuran.
- Jangan melakukan premature optimization.
- Jangan mengorbankan maintainability demi micro-optimization.

### H. ERROR HANDLING

- Gunakan error handling yang konsisten.
- Jangan menelan error secara diam-diam.
- Berikan pesan yang dapat dipahami pengguna.
- Simpan detail teknis di server log.
- Jangan menampilkan stack trace ke pengguna.
- Bedakan validation error, authorization error, dan system error.
- Buat loading, empty, error, dan success states.

### I. STATE MANAGEMENT

- Gunakan state lokal untuk kebutuhan sederhana.
- Gunakan Context hanya ketika benar-benar diperlukan.
- Hindari global state yang tidak memiliki tujuan jelas.
- Pisahkan server state dan client UI state.
- Jangan membuat state duplikat untuk data yang sama.
- Pertimbangkan TanStack Query jika kebutuhan sinkronisasi client-server memang memerlukannya.

### J. CBT DATA INTEGRITY

- Gunakan server timestamp sebagai acuan waktu.
- Setiap jawaban harus terhubung dengan exam session.
- Hindari double submission.
- Gunakan operasi database yang konsisten.
- Autosave harus idempotent sejauh memungkinkan.
- Simpan waktu pengerjaan setiap soal.
- Bedakan waktu estimasi soal dengan waktu aktual pengguna.
- Validasi semua jawaban ketika melakukan scoring di server.

### K. PDF AND CONTENT QUALITY

- Semua materi yang dibuat dari PDF wajib memiliki referensi sumber.
- Simpan nomor halaman.
- Tandai hasil ekstraksi yang tidak lengkap.
- Jangan memublikasikan hasil AI tanpa review.
- Jawaban harus memiliki alasan yang dapat diperiksa.
- Distraktor pilihan ganda harus masuk akal, tetapi tidak ambigu.
- Tingkat kesulitan harus memiliki alasan.
- Jangan mengklaim soal pernah keluar dalam ujian resmi jika tidak ada bukti.

### L. SECURITY & PRIVACY

- Jangan menyimpan secret di client.
- Jangan mempercayai input browser.
- Jangan hanya mengandalkan middleware untuk authorization.
- Jangan expose jawaban ujian aktif.
- Batasi akses dokumen PDF.
- Validasi mime type dan ukuran upload.
- Jangan membuat URL file privat bisa diakses publik tanpa sengaja.
- Terapkan least privilege.

### M. TESTING STANDARDS

Setiap fitur penting harus diuji.

Minimal:

- TypeScript typecheck.
- ESLint.
- Unit tests.
- Integration tests.
- E2E tests.

Skenario prioritas:

- Login dan role permission.
- Pembuatan soal.
- Pengelolaan jawaban.
- Penilaian.
- Countdown CBT.
- Autosave.
- Refresh saat ujian berlangsung.
- Waktu ujian habis.
- Submit ujian.
- Proteksi answer key.
- PDF source reference.
- Analisis waktu soal.

Jangan menyatakan fitur selesai hanya karena tampilannya berhasil dirender.

### N. CODE CLEANLINESS

- Gunakan nama variabel yang jelas.
- Hindari fungsi terlalu panjang.
- Hindari conditional nesting berlebihan.
- Hindari duplicate code.
- Hindari magic numbers.
- Gunakan constants dan enums atau union types sesuai kebutuhan.
- Jangan membuat utility yang hanya dipakai satu kali tanpa alasan.
- Hapus unused imports dan dead code.
- Pisahkan domain logic dari UI.
- Hindari circular dependencies.
- Jaga dependency antar-modul tetap jelas.

### O. ANTI-VIBECODING / UNSLOPPING RULES

Dilarang:

- Membuat tampilan bagus tetapi tombol tidak berfungsi.
- Menggunakan fake data seolah-olah data asli.
- Menggunakan mock API yang dianggap sebagai fitur selesai.
- Membuat modal yang tidak memiliki aksi.
- Membuat form tanpa validasi.
- Membuat tabel tanpa loading, empty, dan error state.
- Membuat chart dengan data yang tidak bersumber dari database.
- Menggunakan banyak dependency tanpa kebutuhan.
- Membuat halaman yang hanya berisi card statistik dekoratif.
- Membuat file komponen dengan ukuran besar tanpa pemisahan tanggung jawab.
- Mengulang kode hanya karena AI lupa komponen existing.
- Membuat abstraksi yang justru menyulitkan pemeliharaan.

Setiap elemen UI harus memiliki fungsi yang jelas.

### P. DEFINITION OF DONE

Sebuah fitur dianggap selesai jika:

1. Business requirement terpenuhi.
2. Implementasi sesuai arsitektur.
3. TypeScript tidak memiliki error.
4. Tidak menggunakan any.
5. Validasi berjalan.
6. Authorization berjalan.
7. Loading state tersedia.
8. Error state tersedia.
9. Empty state tersedia.
10. UI responsive.
11. Tidak ada N+1 query yang diketahui pada alur terkait.
12. Test relevan berhasil.
13. Tidak ada tombol atau interaksi palsu.
14. Tidak membocorkan data sensitif.
15. Perubahan dapat dijelaskan dan didokumentasikan.

---

# TASK 1 — PROJECT DISCOVERY

Sebelum membuat keempat dokumen:

1. Periksa seluruh struktur repository.
2. Periksa framework dan dependency existing.
3. Identifikasi apakah proyek masih kosong atau sudah memiliki kode.
4. Jangan menghapus file existing.
5. Jangan mengganti konfigurasi existing tanpa alasan.

Apabila repository masih kosong, gunakan stack yang sudah ditentukan.

Apabila ada keputusan teknologi existing yang berbeda, laporkan terlebih dahulu.

# TASK 2 — DOCUMENTATION DESIGN

Buat empat dokumen Markdown dengan isi yang lengkap, konsisten, profesional, dan tidak berulang.

Gunakan bahasa Indonesia teknis yang jelas.

Gunakan diagram Mermaid jika membantu menjelaskan arsitektur dan alur.

Jangan membuat dokumentasi hanya berupa daftar istilah. Berikan aturan yang operasional dan bisa diikuti oleh AI saat coding.

# TASK 3 — STOP BEFORE IMPLEMENTATION

Pada tahap ini:

- Fokus hanya pada empat file dokumentasi.
- Jangan membuat keseluruhan aplikasi.
- Jangan membuat database migration.
- Jangan membuat tabel database.
- Jangan melakukan deployment.
- Jangan menghubungkan atau mengubah data produksi.
- Jangan melakukan perubahan destruktif.

Setelah selesai, laporkan:

1. Empat file yang berhasil dibuat.
2. Ringkasan isi masing-masing.
3. Keputusan arsitektur penting.
4. Potensi risiko teknis.
5. Fitur MVP yang akan dibangun pertama.
6. Hal yang membutuhkan keputusan pengguna.

Tunggu persetujuan sebelum memulai implementasi aplikasi.

# FINAL PRINCIPLE

Bangun software yang benar-benar berkualitas.

Jangan sekadar membuat aplikasi yang terlihat bagus saat pertama kali dibuka.

Bangun sistem yang:

- Rapi secara arsitektur.
- Konsisten secara UI/UX.
- Aman secara backend.
- Efisien dalam database.
- Kuat secara type safety.
- Mudah diuji.
- Mudah dikembangkan.
- Mudah dipelihara.
- Tidak bergantung pada kode hasil improvisasi AI yang tidak terstruktur.

**Think like an engineer. Design like a product designer. Build like a professional software team.**
