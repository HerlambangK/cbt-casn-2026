# Product Requirements Document (PRD) — CBT CASN Learning Platform

## 1. Product Vision

**CBT CASN Learning Platform** adalah platform pembelajaran terstruktur dan simulasi *Computer Based Test* (CBT) untuk persiapan seleksi **CASN 2026**.

Platform ini dirancang untuk menghadirkan pengalaman belajar dan simulasi ujian berbasis komputer yang profesional, terukur, dan nyaman untuk sesi belajar jangka panjang, dengan kemampuan inti membantu peserta:

- Mempelajari materi ujian secara sistematis per kategori dan topik.
- Memahami konsep melalui pembahasan terstruktur dan terverifikasi.
- Berlatih menggunakan bank soal dengan kontrol tingkat kesulitan.
- Mengikuti simulasi CBT dengan *countdown* yang divalidasi server.
- Mengidentifikasi kekuatan dan kelemahan per kategori serta tingkat kesulitan.
- Menganalisis waktu pengerjaan aktual pada setiap soal.
- Mengukur perkembangan hasil latihan dan simulasi dari waktu ke waktu.

---

## 2. User Roles & Hak Akses

| Role | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Super Admin** | Pengelola platform, kurikulum, bank soal, paket ujian, dan kualitas konten. | Akses penuh dashboard analitik sistem, manajemen user/role, CRUD kategori/topik/materi/soal, manajemen paket ujian, PDF import & review workflow, Question Image Studio, serta audit log. |
| **Student / Learner** | Peserta persiapan seleksi CASN 2026. | Akses dashboard personal, membaca materi & bookmark, latihan soal, simulasi CBT, melihat hasil & pembahasan (setelah submit/sesuai mode), serta analisis performa & waktu pengerjaan. |

> **Catatan Ekstensibilitas:** Model RBAC di database mendukung penambahan role di masa depan (misalnya *Content Reviewer* atau *Instructor*) tanpa merombak alur autentikasi.

---

## 3. Main Product Modules

### 3.1 Dashboard
Seluruh metrik wajib dihitung dari data aktual database (dilarang menampilkan angka statistik fiktif/hardcoded).

- **Student Dashboard:**
  - Total sesi latihan selesai.
  - Total soal yang telah dikerjakan.
  - Rata-rata nilai simulasi CBT.
  - Persentase akurasi jawaban keseluruhan.
  - Total waktu belajar / pengerjaan.
  - Progress membaca materi.
  - Riwayat simulasi CBT terbaru.
  - Rekomendasi materi/topik yang perlu dipelajari berdasarkan performa terlemah.
- **Admin Dashboard:**
  - Total pengguna aktif.
  - Total materi (berdasarkan status).
  - Total soal (berdasarkan status).
  - Distribusi tingkat kesulitan soal (`Mudah`, `Sedang`, `Sulit`, `Sangat Sulit`).
  - Ringkasan aktivitas pengguna.
  - Statistik pelaksanaan simulasi CBT.
  - Antrean status review konten (`Draft`, `Review`, `Revision`).

### 3.2 Learning Materials
- Hierarki terstruktur: **Kategori → Subkategori → Topik → Subtopik → Materi → Bagian Materi (Sections)**.
- Klasifikasi status acuan materi: `Ketentuan Resmi 2026 (KepmenPANRB No. 674/2026)`, `Acuan Regulasi Sebelumnya (KepmenPANRB No. 321/2024)`, `Materi Pengayaan`, dan `Prediksi & Pola Latihan`.
- Artikel pembelajaran online berbasis *rich text content* yang mendukung gambar, tabel, diagram, rumus, dan ilustrasi.
- Daftar isi otomatis (*table of contents*), navigasi **Materi Berikutnya**, serta tombol **Latihan Soal Topik Ini** langsung dari halaman materi.
- Pelacakan progress membaca, *bookmark*, dan pencarian materi.

### 3.3 Question Bank
- CRUD soal lengkap dengan **Dynamic Question Renderer**: teks, numerik/rumus, gambar/SVG (termasuk opsi bergambar), figural, grafik Recharts (`chart`), tabel terstruktur (`table`), dan studi kasus multi-soal (`case`).
- Klasifikasi: Kategori, Topik, Tingkat Kesulitan (`Mudah`, `Sedang`, `Sulit`, `Sangat Sulit`), dan Jenis Soal (`single_choice`, `weighted_choice` TKP 1–5).
- Pembahasan terstruktur 7 komponen (`Jawaban`, `Konsep`, `Cara Berpikir`, `Langkah Penyelesaian`, `Trik Cepat`, `Jebakan`, `Analisis Opsi`) + metadata sumber referensi.
- Import/Export massal JSON dengan preview, deteksi duplikat, dan laporan error.
- Siklus status konten: `Draft`, `Review`, `Revision`, `Approved`, `Published`, `Archived`.
- **Aturan Integritas Konten:** Label seperti *"sering keluar"* (`often_tested`) hanya boleh diberikan apabila terdapat bukti atau referensi sumber yang tercatat dan dapat dipertanggungjawabkan, bukan asumsi AI.

### 3.4 Practice / Latihan Soal
- Filter konfigurasi latihan: Kategori, Topik, Tingkat Kesulitan, dan Jumlah Soal.
- Pilihan mode umpan balik:
  - **Mode Instan:** Melihat kunci & pembahasan langsung setelah menjawab satu soal.
  - **Mode Ujian:** Pembahasan baru ditampilkan setelah seluruh sesi latihan selesai.
- Penanda soal (*flag/bookmark* sementara dalam sesi).
- Ringkasan hasil latihan: skor, persentase akurasi, analisis waktu aktual per soal, dan rekomendasi topik latihan berikutnya.

### 3.5 CBT Simulation
Modul inti yang mensimulasikan pengalaman ujian komputer profesional:

- Halaman instruksi ujian sebelum sesi dimulai (durasi, jumlah soal, aturan penilaian paket).
- **Server-Validated Countdown:** Deadline dihitung dan divalidasi di server (`startedAt + durationSeconds`). Jam browser hanya berfungsi untuk tampilan hitung mundur lokal yang disinkronkan dengan server.
- Panel navigasi nomor soal dengan indikator status yang jelas:
  - **Belum dijawab**
  - **Sudah dijawab**
  - **Ditandai (ragu-ragu)**
- Navigasi soal *Berikutnya*, *Sebelumnya*, dan lompat ke nomor tertentu.
- **Autosave:** Jawaban dan waktu pengerjaan per soal tersimpan otomatis ke server secara idempoten. Refresh browser atau gangguan koneksi sementara tidak menghilangkan progres.
- **Konfirmasi Pengumpulan:** Ringkasan jumlah soal terjawab, belum terjawab, dan ditandai sebelum submit final.
- **Auto-submit:** Apabila waktu ujian mencapai deadline server, sistem melakukan pengumpulan otomatis dan mengunci sesi.
- **Proteksi Kunci Jawaban:** Kunci jawaban dan pembahasan **dilarang keras** dikirim ke client dalam payload API maupun RSC selama status `ExamSession` masih aktif (`in_progress`).

### 3.6 Result & Discussion
Ditampilkan setelah sesi CBT berstatus selesai/submitted:

- Nilai akhir berdasarkan konfigurasi penilaian paket ujian (tidak mengasumsikan bobot resmi yang belum dikonfigurasi).
- Rincian: Jumlah benar, jumlah salah, jumlah tidak dijawab, persentase akurasi, dan total waktu pengerjaan.
- Breakdown performa berdasarkan **Kategori** dan **Tingkat Kesulitan**.
- Analisis waktu aktual pengerjaan per soal (dibandingkan dengan estimasi waktu soal jika tersedia).
- Daftar soal yang perlu dipelajari ulang (jawaban salah, tidak dijawab, atau waktu pengerjaan sangat lama).
- Pembahasan lengkap setiap soal beserta referensi materinya.

### 3.7 PDF Learning & Question Import
Alur penyusunan materi dan draft soal berbasis dokumen sumber PDF:

1. Admin mengunggah file PDF sumber.
2. Sistem menyimpan dokumen sumber secara privat beserta metadata versi sumber.
3. Sistem mengekstrak teks dan nomor halaman (menandai dokumen hasil scan yang memerlukan OCR).
4. Sistem membantu menyusun struktur materi dan/atau draft soal (pertanyaan, pilihan jawaban, kunci jawaban, pembahasan) dengan **mempertahankan referensi nomor halaman**.
5. Untuk gambar soal **TIU** (Tes Intelegensia Umum) yang diunggah atau dihasilkan dari alur ini, format visual wajib menggunakan **SVG** agar tajam di berbagai resolusi dan mudah disunting.
6. Bagian yang teksnya tidak jelas, hasil OCR, atau berisiko ambigu wajib ditandai untuk verifikasi manual.
7. Seluruh hasil ekstraksi/generasi AI wajib berstatus `Draft` dan melalui proses review manusia sebelum dipublikasikan.
8. Dilarang mengarang informasi atau klaim yang tidak terdapat pada dokumen sumber.

### 3.8 Question Image Studio
Sistem pengelolaan aset visual untuk soal penalaran dan analisis gambar (diagram logika, pola gambar, deret visual, ilustrasi, grafik, tabel visual, geometri, gambar penalaran):

- Upload gambar (dengan dukungan khusus SVG untuk TIU serta format raster tervalidasi PNG/WebP).
- Preview gambar, crop, pengaturan dimensi/ukuran tampilan, dan pengisian *alt text* wajib untuk aksesibilitas.
- Pengelompokan dan penautan gambar ke soal spesifik.
- Penyimpanan aset terkelola melalui abstraction storage layer.
- Penyusunan prompt gambar berbantuan AI dan integrasi *image generation* melalui provider yang dapat dikonfigurasi.
- **Transparansi Status Provider:** Apabila API provider *image generation* belum dikonfigurasi, UI harus menampilkan status tidak aktif/belum terkonfigurasi secara jujur.
- Gambar hasil AI wajib melalui peninjauan dan persetujuan admin sebelum dapat ditautkan ke soal berstatus `Published`.

---

## 4. Content Management Workflow

Seluruh materi dan soal mengikuti siklus hidup konten yang dapat ditelusuri melalui `Audit Logs`:

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Review : Ajukan Review
    Review --> Revision : Minta Perbaikan
    Revision --> Review : Ajukan Ulang
    Review --> Approved : Setujui Konten
    Approved --> Published : Publikasikan
    Published --> Archived : Arsipkan
    Archived --> Draft : Duplikasi / Reaktivasi
```

- Setiap transisi status mencatat aktor (`userId`), timestamp server, dan catatan perubahan/review.
- Hanya konten berstatus `Published` yang tampil kepada **Student / Learner**.

---

## 5. Scope Priorities

Pemisahan tegas antara **MVP** dan **Pengembangan Lanjutan** untuk menjaga fokus delivery:

| Fase | Lingkup Fitur |
| :--- | :--- |
| **MVP (Fase 1)** | • Authentication & RBAC (Super Admin, Student)<br>• Dashboard Student & Admin (data aktual)<br>• Manajemen Kategori, Topik, dan Materi + Progress & Bookmark<br>• Manajemen Bank Soal + Workflow Status<br>• Latihan Soal (Mode Instan & Mode Ujian)<br>• Simulasi CBT (Server Timer, Navigasi, Autosave, Auto-submit, Proteksi Kunci)<br>• Hasil, Pembahasan, & Analisis Waktu per Soal<br>• PDF Upload, Ekstraksi Teks/Halaman, & Pengelolaan Draft<br>• Question Image Studio (Upload, Preview, Crop, Alt Text, Penautan Soal, Dukungan SVG TIU) |
| **Pengembangan Lanjutan (Fase 2+)** | • Integrasi AI Content Generation penuh pada PDF Import<br>• Integrasi AI Image Generation aktif (multi-provider)<br>• Analitik pembelajaran mendalam & tren jangka panjang<br>• Rekomendasi pembelajaran adaptif otomatis<br>• Leaderboard & Tryout Bersama / Manajemen Kelas |

---

## 6. Acceptance Criteria (MVP)

Setiap fitur MVP baru dinyatakan memenuhi syarat apabila lolos kriteria teruji berikut:

1. **Authentication & RBAC:**
   - Pengguna tanpa sesi valid dialihkan ke halaman login saat mengakses rute terproteksi.
   - Student yang mencoba mengakses endpoint atau halaman `/admin` menerima respons `403 Forbidden` dari server.
2. **Dashboard:**
   - Seluruh angka pada kartu statistik dan grafik cocok dengan hasil agregasi query database aktual untuk user/sistem terkait.
3. **Learning Materials:**
   - Materi berstatus selain `Published` tidak dapat diakses oleh Student.
   - Daftar isi otomatis merender seluruh heading/section dan bookmark tersimpan persisten di database.
4. **Question Bank & Workflow:**
   - Soal tidak dapat dipublikasikan jika belum memiliki minimal 2 opsi jawaban, kunci/bobot valid, dan pembahasan.
   - Perubahan status tercatat di `audit_logs`.
5. **Practice:**
   - Pada Mode Ujian, pembahasan tidak muncul sebelum pengguna menyelesaikan sesi.
   - Waktu pengerjaan per soal terekam dan ditampilkan pada ringkasan hasil.
6. **CBT Simulation:**
   - Payload API/RSC saat sesi `in_progress` tidak mengandung `isCorrect`, `correctOptionId`, bobot kunci, maupun `explanation`.
   - Mengubah jam sistem/browser tidak memperpanjang batas waktu ujian di server.
   - Refresh halaman di tengah ujian memulihkan nomor soal terakhir, seluruh jawaban tersimpan, status tanda ragu-ragu, dan sisa waktu berdasarkan server deadline.
   - Submit saat waktu habis atau klik tombol selesai bersifat idempoten (tidak menghasilkan skor ganda/duplikat `exam_results`).
7. **Result & Discussion:**
   - Skor akhir dihitung di server sesuai konfigurasi paket ujian dan menampilkan breakdown kategori, kesulitan, serta waktu aktual per soal.
8. **PDF Import & Image Studio:**
   - Upload selain MIME type yang diizinkan atau melebihi batas ukuran ditolak di server.
   - Draft hasil import PDF menyimpan `sourceDocumentId` dan nomor halaman sumber.
   - File gambar TIU mendukung SVG ter-sanitasi; fitur AI Image Generation menampilkan status belum dikonfigurasi bila env provider tidak tersedia.
