# Engineering & Design Guidelines — CBT CASN Learning Platform

Dokumen ini menetapkan standar teknis, desain komponen, performa, integritas data, dan kualitas kode yang **wajib** dipatuhi pada setiap implementasi.

---

## 1. Type Safety

- Aktifkan `"strict": true`, `"noUncheckedIndexedAccess": true`, dan `"noImplicitOverride": true` di `tsconfig.json`.
- **DILARANG** menggunakan `any`, `as any`, atau `@ts-ignore` / `@ts-expect-error` untuk membungkam error.
- Gunakan `unknown` untuk payload eksternal/untrusted, lalu parsing menggunakan skema **Zod** dan turunkan tipe dengan `z.infer<typeof Schema>`.
- Gunakan **Discriminated Unions** untuk variasi domain (contoh: tipe soal `single_choice` vs `weighted_choice`, status sesi ujian, dan tipe error aplikasi).
- Hindari type assertion (`as Type`) kecuali telah didahului type guard atau validasi skema.

---

## 2. Component-Based Development & Design Rules

Dilarang menulis satu file halaman (`page.tsx`) raksasa yang mencampur layout, fetch data, tabel, modal, dan form sekaligus. Pisahkan komponen ke dalam 4 tingkat:

| Tingkat | Lokasi | Tanggung Jawab |
| :--- | :--- | :--- |
| **1. UI Primitives** | `src/components/ui/` | Komponen dasar `shadcn/ui` (`Button`, `Input`, `Select`, `Dialog`, `Card`, `Table`, `Tabs`, `Badge`, `Form`). |
| **2. Shared Components** | `src/components/shared/` | Komponen reusable lintas fitur (`PageHeader`, `PageContainer`, `EmptyState`, `ErrorState`, `LoadingState`, `ConfirmDialog`, `DataTable`, `SearchInput`). |
| **3. Feature Components** | `src/features/<feature>/components/` | Komponen spesifik domain (`QuestionCard`, `QuestionNavigator`, `ExamTimer`, `AnswerOption`, `MaterialReader`, `CBTResultSummary`). |
| **4. Page Composition** | `src/app/**/page.tsx` | Mengambil data awal di server, menyusun layout, dan merangkai Feature/Shared Components. |

### Aturan Desain Komponen
- **Single Responsibility:** Satu komponen memiliki satu tanggung jawab utama dan ukuran file yang ringkas.
- **Typed Props & Composition:** Gunakan props bertipe eksplisit dan komposisi (`children` / slots) daripada satu komponen universal dengan puluhan boolean props.
- **Variants:** Gunakan `cva` (*Class Variance Authority*) untuk variasi visual yang terstruktur.
- **Pisahkan Logic & View:** Ekstrak logic non-trivial ke custom hooks (`src/hooks/` atau `features/*/hooks/`) atau pure utility functions.
- **Jangan Duplikasi / Premature Reuse:** Gunakan komponen existing; buat komponen shared baru hanya jika pola pemakaiannya sudah jelas berulang.

---

## 3. shadcn/ui Blocks sebagai Starting Point

Gunakan referensi resmi [shadcn/ui blocks](https://ui.shadcn.com/blocks) untuk membangun kerangka awal dashboard, sidebar navigation, header, data table, statistic cards, chart sections, dan halaman autentikasi.

Alur adopsi wajib:
1. Pilih block yang relevan dengan kebutuhan CBT/Admin.
2. Periksa dependency dan struktur komponennya.
3. Integrasikan dengan token warna/tipografi proyek dan refactor ke nama domain CBT.
4. Pastikan responsive, accessible (keyboard & ARIA), serta hapus bagian dekoratif yang tidak diperlukan.

---

## 4. UI/UX Design Standards & CBT Experience

### 4.1 Prinsip Visual
- Target: **Modern, profesional, bersih, fokus informasi, dan nyaman untuk sesi belajar panjang**.
- Gunakan design system konsisten (color tokens, typography scale, spacing scale, radius, border subtle).
- **Hindari:** Warna berlebihan, gradient mencolok, *card* bersarang tanpa alasan, *shadow* tebal, ikon dekoratif berlebihan, font terlalu kecil (< 14px untuk teks baca/soal), serta layout padat yang melelahkan mata.

### 4.2 Standar Khusus UX Simulasi CBT
- **Countdown Selalu Terlihat:** Timer tetap terlihat jelas di desktop maupun mobile tanpa menutupi teks soal.
- **Navigasi Nomor Soal Jelas:** Status **Belum Dijawab**, **Sudah Dijawab**, dan **Ditandai** dibedakan dengan warna + bentuk/ikon (accessible untuk buta warna).
- **Autosave Feedback:** Tampilkan indikator status simpan yang tenang (`Menyimpan...`, `Tersimpan`, atau `Gagal menyimpan — mencoba ulang`) tanpa memblokir input pengguna.
- **Resilience:** Refresh halaman atau koneksi terputus sementara tidak menghilangkan jawaban yang sudah tersimpan; state soal terakhir dipulihkan dari server.
- **Konfirmasi Submit & Auto-Submit:** Modal konfirmasi menampilkan ringkasan jumlah terjawab/kosong/ditandai; saat deadline server habis, auto-submit berjalan otomatis dan mengarahkan ke halaman hasil.

---

## 5. Performance Optimization

- **Database:** Hindari N+1 queries; gunakan `JOIN` atau batch query; terapkan pagination pada daftar besar; pilih hanya kolom yang dibutuhkan; gunakan agregasi SQL untuk statistik dashboard; tambahkan index sesuai pola query.
- **Next.js:** Utamakan Server Components; gunakan `'use client'` hanya pada daun pohon komponen yang membutuhkan interaktivitas; **dilarang** melakukan `useEffect` fetch untuk data yang bisa diambil di Server Component; gunakan `Suspense` + `loading.tsx`; jaga agar data ujian personal tidak ter-cache lintas user.
- **Frontend:** Optimalkan gambar (`next/image` atau SVG ter-sanitasi untuk TIU); gunakan `dynamic()` import untuk editor rich-text atau PDF viewer berat; jangan memakai `React.memo` tanpa pengukuran; gunakan virtualisasi daftar jika item > 200 baris.

---

## 6. Error Handling & State Management

### 6.1 Error Handling
- Bedakan secara eksplisit: `ValidationError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404), dan `SystemError` (500).
- **Dilarang** menelan error secara diam-diam (`catch {}` kosong) atau menampilkan stack trace / detail database ke pengguna.
- Simpan detail teknis error di server log; tampilkan pesan yang jelas dan actionable di UI.
- Setiap halaman/tabel data wajib memiliki **Loading, Empty, Error, dan Success states**.

### 6.2 State Management
- Gunakan state lokal (`useState` / `useReducer`) untuk UI state sederhana.
- Gunakan Context hanya jika benar-benar dibutuhkan lintas subtree (misalnya `CBTExamContext` pada sesi ujian aktif).
- Pisahkan server state dari client UI state; jangan menduplikasi data server ke state global tanpa alasan.

---

## 7. CBT Data Integrity & Content Quality

### 7.1 Integritas Data CBT
- Gunakan **server timestamp** sebagai sumber kebenaran waktu ujian.
- Setiap jawaban terikat ke `exam_session_id` (atau `practice_session_id`) dan divalidasi kepemilikannya di server.
- Operasi **autosave** dan **submit** wajib **idempoten** (menggunakan upsert/unique constraint dan transaksi database untuk mencegah double submission).
- Rekam waktu pengerjaan aktual per soal (`question_time_tracking`) secara terpisah dari estimasi waktu soal.
- Kalkulasi skor hanya terjadi di server berdasarkan jawaban tersimpan dan konfigurasi paket ujian.

### 7.2 Kualitas Konten & PDF Import
- Materi dan soal hasil import PDF wajib menyimpan `sourceDocumentId` dan nomor halaman.
- Hasil ekstraksi OCR yang tidak lengkap atau meragukan wajib ditandai untuk verifikasi manual.
- Konten hasil AI berstatus `Draft` dan tidak boleh dipublikasikan tanpa review manusia.
- Distraktor pilihan ganda harus masuk akal dan tidak ambigu; pembahasan wajib menyertakan alasan yang dapat diverifikasi.

---

## 8. Testing Standards

Minimal verifikasi sebelum fitur dinyatakan selesai:
1. **Typecheck:** `tsc --noEmit` (0 error).
2. **Lint:** ESLint lolos tanpa warning kritis atau rule bypass.
3. **Unit & Integration Tests (Vitest):** Service logic, kalkulasi skor, validasi Zod, RBAC guards, sanitasi SVG.
4. **E2E Tests (Playwright):** Alur end-to-end utama.

### Skenario Pengujian Prioritas
1. Login dan penegakan role permission (Student vs Super Admin, proteksi IDOR).
2. Pembuatan, editing, dan transisi status soal (`Draft → Published`).
3. Pengelolaan jawaban dan validasi opsi soal.
4. Perhitungan penilaian CBT di server.
5. Countdown CBT berbasis deadline server.
6. Autosave jawaban dan indikator statusnya.
7. Refresh browser di tengah sesi CBT berlangsung.
8. Auto-submit saat waktu ujian habis.
9. Submit manual ujian dan pencegahan double submission.
10. Proteksi answer key & pembahasan selama sesi CBT aktif.
11. Keterlacakan referensi halaman sumber PDF.
12. Akurasi pencatatan & analisis waktu pengerjaan per soal.

---

## 9. Code Cleanliness & Anti-Vibecoding Rules

### 9.1 Kebersihan Kode
- Penamaan variabel/fungsi deskriptif; fungsi ringkas dengan *early return* untuk menghindari nesting dalam.
- Tidak ada *magic numbers* (simpan di `src/constants/`), tidak ada *unused imports* atau *dead code*, dan tidak ada *circular dependencies*.

### 9.2 Aturan Anti-Vibecoding (DILARANG KERAS)
- Membuat UI bagus dengan tombol/modal yang tidak memiliki aksi nyata.
- Menggunakan data palsu (*hardcoded mock*) untuk dashboard, tabel, atau chart yang seharusnya berasal dari database.
- Membuat form tanpa validasi server-side.
- Membuat tabel tanpa loading, empty, dan error state.
- Membuat komponen duplikat karena tidak memeriksa komponen existing.
- Menumpuk seluruh logika halaman dalam satu file besar.

---

## 10. Definition of Done (DoD)

Sebuah fitur dinyatakan **SELESAI** hanya jika seluruh 15 poin berikut terpenuhi:

1. Business requirement di `PRD.md` terpenuhi.
2. Implementasi mematuhi layer & batas modul di `ARCHITECTURE.md`.
3. `tsc --noEmit` lulus dengan 0 error.
4. Tidak ada `any`, `as any`, atau `@ts-ignore`.
5. Validasi Zod berjalan di client dan server.
6. Authorization & proteksi IDOR berjalan di server.
7. Loading state tersedia.
8. Error state tersedia.
9. Empty state tersedia.
10. UI responsive (desktop, tablet, mobile) dan accessible.
11. Tidak ada N+1 query pada alur terkait.
12. Unit/integration/E2E test relevan dijalankan dan lulus.
13. Tidak ada tombol, modal, atau statistik palsu.
14. Tidak membocorkan secret, stack trace, atau answer key CBT aktif.
15. Perubahan dapat dijelaskan dan terdokumentasi dengan jelas.
