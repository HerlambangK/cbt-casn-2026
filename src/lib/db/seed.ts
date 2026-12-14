import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { DEFAULT_CASN_SCORING_CONFIG } from "@/config/scoring";
import { USER_ROLES } from "@/constants/enums";
import { db } from "@/lib/db/client";
import {
  categories,
  examPackages,
  examQuestions,
  materials,
  materialSections,
  questionExplanations,
  questionOptions,
  questions,
  roles,
  topics,
  userRoles,
  users,
} from "@/lib/db/schema";
import { createId } from "@/lib/utils/id";

export async function ensureAdminUser(params: {
  email: string;
  name: string;
  password: string;
}): Promise<void> {
  const email = params.email.toLowerCase().trim();
  const now = Date.now();

  let [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, USER_ROLES.SUPER_ADMIN))
    .limit(1);

  if (!role) {
    const roleId = createId();
    await db.insert(roles).values({
      id: roleId,
      name: USER_ROLES.SUPER_ADMIN,
      description: "Super Administrator Platform CBT CASN",
      createdAt: now,
    });
    role = { id: roleId };
  }

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  const passwordHash = await bcrypt.hash(params.password, 10);

  if (existing) {
    await db
      .update(users)
      .set({ passwordHash, isActive: true, deletedAt: null, updatedAt: now })
      .where(eq(users.id, existing.id));

    await db
      .insert(userRoles)
      .values({ userId: existing.id, roleId: role.id })
      .onConflictDoNothing();
    return;
  }

  const userId = createId();
  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      name: params.name,
      email,
      passwordHash,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(userRoles).values({ userId, roleId: role.id });
  });
}

export async function ensureSeedData(): Promise<void> {
  await ensureAdminUser({
    email: "admin@gmail.com",
    name: "Admin CASN",
    password: "password123",
  });

  const existingAdmin = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, "admin@cbtcasn.id"))
    .limit(1);

  if (existingAdmin.length > 0) return;

  const now = Date.now();
  const adminRoleId = createId();
  const studentRoleId = createId();
  const adminId = createId();
  const studentId = createId();

  const adminHash = await bcrypt.hash("AdminCasn2026!", 10);
  const studentHash = await bcrypt.hash("StudentCasn2026!", 10);

  await db.transaction(async (tx) => {
    await tx
      .insert(roles)
      .values([
        {
          id: adminRoleId,
          name: USER_ROLES.SUPER_ADMIN,
          description: "Super Administrator Platform CBT CASN",
          createdAt: now,
        },
        {
          id: studentRoleId,
          name: USER_ROLES.STUDENT,
          description: "Peserta Pembelajaran & Simulasi CBT CASN",
          createdAt: now,
        },
      ])
      .onConflictDoNothing();

    const [superAdminRole] = await tx
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, USER_ROLES.SUPER_ADMIN))
      .limit(1);
    const [studentRole] = await tx
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.name, USER_ROLES.STUDENT))
      .limit(1);

    await tx.insert(users).values([
      {
        id: adminId,
        name: "Super Admin CASN",
        email: "admin@cbtcasn.id",
        passwordHash: adminHash,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: studentId,
        name: "Peserta Simulasi",
        email: "peserta@cbtcasn.id",
        passwordHash: studentHash,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await tx.insert(userRoles).values([
      { userId: adminId, roleId: superAdminRole?.id ?? adminRoleId },
      { userId: studentId, roleId: studentRole?.id ?? studentRoleId },
    ]);

    // Categories: TWK, TIU, TKP
    const catTwkId = createId();
    const catTiuId = createId();
    const catTkpId = createId();

    await tx.insert(categories).values([
      {
        id: catTwkId,
        name: "Tes Wawasan Kebangsaan (TWK)",
        slug: "twk",
        subtestType: "TWK",
        description: "Nasionalisme, Integritas, Bela Negara, Pilar Negara, dan Bahasa Indonesia.",
        orderIndex: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: catTiuId,
        name: "Tes Intelegensia Umum (TIU)",
        slug: "tiu",
        subtestType: "TIU",
        description: "Kemampuan Verbal, Numerik, dan Figural.",
        orderIndex: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: catTkpId,
        name: "Tes Karakteristik Pribadi (TKP)",
        slug: "tkp",
        subtestType: "TKP",
        description: "Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, dan Anti Radikalisme.",
        orderIndex: 3,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const topicTwkId = createId();
    const topicTiuId = createId();
    const topicTkpId = createId();

    await tx.insert(topics).values([
      {
        id: topicTwkId,
        categoryId: catTwkId,
        name: "Pilar Negara & Konstitusi UUD 1945",
        slug: "pilar-negara-uud-1945",
        description: "Memahami kedudukan Pancasila, UUD 1945, NKRI, dan Bhinneka Tunggal Ika.",
        orderIndex: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: topicTiuId,
        categoryId: catTiuId,
        name: "Penalaran Analitis & Deret Numerik",
        slug: "penalaran-analitis-deret",
        description: "Analisis logika deduktif, silogisme, dan pola bilangan.",
        orderIndex: 1,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: topicTkpId,
        categoryId: catTkpId,
        name: "Pelayanan Publik & Profesionalisme ASN",
        slug: "pelayanan-publik-asn",
        description: "Pengambilan keputusan berorientasi pelayanan dan integritas.",
        orderIndex: 1,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const matId = createId();
    await tx.insert(materials).values({
      id: matId,
      topicId: topicTwkId,
      title: "Empat Pilar Kebangsaan dan Implementasi UUD 1945",
      slug: "empat-pilar-kebangsaan-uud-1945",
      summary: "Ringkasan konsep dasar Pilar Negara dan pasal-pasal kunci UUD 1945 untuk persiapan TWK.",
      content: "Materi terstruktur mengenai Pancasila sebagai dasar negara, UUD 1945 sebagai konstitusi tertulis, bentuk negara kesatuan, serta semboyan Bhinneka Tunggal Ika.",
      status: "published",
      estimatedReadMinutes: 6,
      createdBy: adminId,
      updatedBy: adminId,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(materialSections).values([
      {
        id: createId(),
        materialId: matId,
        heading: "1. Kedudukan Pancasila sebagai Dasar Negara",
        anchorId: "kedudukan-pancasila",
        content: "Pancasila merupakan sumber dari segala sumber hukum negara sebagaimana ditegaskan dalam Pembukaan UUD 1945 alinea keempat dan UU Pembentukan Peraturan Perundang-undangan.",
        orderIndex: 1,
      },
      {
        id: createId(),
        materialId: matId,
        heading: "2. Sistematika UUD 1945 Pasca-Amandemen",
        anchorId: "sistematika-uud-1945",
        content: "Setelah empat kali amandemen (1999–2002), UUD 1945 terdiri atas Pembukaan dan Pasal-pasal tanpa Penjelasan terpisah.",
        orderIndex: 2,
      },
    ]);

    // Questions
    const q1Id = createId();
    const q2Id = createId();
    const q3Id = createId();

    await tx.insert(questions).values([
      {
        id: q1Id,
        topicId: topicTwkId,
        questionType: "single_choice",
        difficulty: "easy",
        stem: "Berdasarkan Pasal 1 Ayat (3) UUD NRI Tahun 1945 hasil perubahan, Negara Indonesia adalah negara...",
        estimatedSeconds: 50,
        status: "published",
        createdBy: adminId,
        updatedBy: adminId,
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: q2Id,
        topicId: topicTiuId,
        questionType: "single_choice",
        difficulty: "medium",
        stem: "Perhatikan deret angka berikut: 3, 6, 12, 24, 48, ... Angka berikutnya yang tepat adalah...",
        estimatedSeconds: 60,
        status: "published",
        createdBy: adminId,
        updatedBy: adminId,
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: q3Id,
        topicId: topicTkpId,
        questionType: "weighted_choice",
        difficulty: "medium",
        stem: "Saat Anda bertugas di loket pelayanan publik, seorang warga lanjut usia tampak kebingungan mengisi formulir digital karena tidak terbiasa menggunakan gawai. Sikap terbaik Anda adalah...",
        estimatedSeconds: 70,
        status: "published",
        createdBy: adminId,
        updatedBy: adminId,
        publishedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await tx.insert(questionOptions).values([
      // Q1
      { id: createId(), questionId: q1Id, label: "A", content: "Negara hukum", isCorrect: true, scoreWeight: 5, orderIndex: 1 },
      { id: createId(), questionId: q1Id, label: "B", content: "Negara kekuasaan", isCorrect: false, scoreWeight: 0, orderIndex: 2 },
      { id: createId(), questionId: q1Id, label: "C", content: "Negara serikat", isCorrect: false, scoreWeight: 0, orderIndex: 3 },
      { id: createId(), questionId: q1Id, label: "D", content: "Negara monarki konstitusional", isCorrect: false, scoreWeight: 0, orderIndex: 4 },
      { id: createId(), questionId: q1Id, label: "E", content: "Negara konfederasi", isCorrect: false, scoreWeight: 0, orderIndex: 5 },
      // Q2
      { id: createId(), questionId: q2Id, label: "A", content: "72", isCorrect: false, scoreWeight: 0, orderIndex: 1 },
      { id: createId(), questionId: q2Id, label: "B", content: "84", isCorrect: false, scoreWeight: 0, orderIndex: 2 },
      { id: createId(), questionId: q2Id, label: "C", content: "96", isCorrect: true, scoreWeight: 5, orderIndex: 3 },
      { id: createId(), questionId: q2Id, label: "D", content: "108", isCorrect: false, scoreWeight: 0, orderIndex: 4 },
      { id: createId(), questionId: q2Id, label: "E", content: "120", isCorrect: false, scoreWeight: 0, orderIndex: 5 },
      // Q3 (TKP weighted 1..5)
      { id: createId(), questionId: q3Id, label: "A", content: "Membantu secara langsung dengan ramah sambil membimbing langkah pengisian secara singkat agar warga terbantu dan tetap mandiri.", isCorrect: true, scoreWeight: 5, orderIndex: 1 },
      { id: createId(), questionId: q3Id, label: "B", content: "Meminta rekan kerja lain yang sedang senggang untuk membantu warga tersebut.", isCorrect: false, scoreWeight: 4, orderIndex: 2 },
      { id: createId(), questionId: q3Id, label: "C", content: "Memberikan brosur panduan tertulis dan mempersilakan warga membacanya di ruang tunggu.", isCorrect: false, scoreWeight: 3, orderIndex: 3 },
      { id: createId(), questionId: q3Id, label: "D", content: "Menyarankan warga datang kembali bersama anggota keluarganya.", isCorrect: false, scoreWeight: 2, orderIndex: 4 },
      { id: createId(), questionId: q3Id, label: "E", content: "Tetap memanggil antrean berikutnya karena pengisian formulir adalah tanggung jawab pemohon.", isCorrect: false, scoreWeight: 1, orderIndex: 5 },
    ]);

    await tx.insert(questionExplanations).values([
      {
        id: createId(),
        questionId: q1Id,
        content: "Pasal 1 Ayat (3) UUD NRI Tahun 1945 berbunyi: 'Negara Indonesia adalah negara hukum.'",
        referenceNote: "UUD NRI 1945 Pasal 1 Ayat (3)",
        updatedAt: now,
      },
      {
        id: createId(),
        questionId: q2Id,
        content: "Pola deret adalah perkalian 2 pada setiap suku: 3×2=6, 6×2=12, 12×2=24, 24×2=48, sehingga 48×2=96.",
        referenceNote: "Pola Deret Geometri Rasio 2",
        updatedAt: now,
      },
      {
        id: createId(),
        questionId: q3Id,
        content: "Aspek Pelayanan Publik menekankan sikap responsif, ramah, solutif, dan berorientasi pada kemudahan masyarakat tanpa mengabaikan prosedur.",
        referenceNote: "Kompetensi Pelayanan Publik ASN",
        updatedAt: now,
      },
    ]);

    const pkgId = createId();
    await tx.insert(examPackages).values({
      id: pkgId,
      title: "Tryout Mini SKD CASN 2026 (TWK, TIU, TKP)",
      slug: "tryout-mini-skd-casn-2026",
      description: "Paket simulasi standar dengan pembobotan default CASN (TWK & TIU benar +5, TKP bobot 1–5).",
      durationSeconds: 1800,
      scoringConfigJson: JSON.stringify(DEFAULT_CASN_SCORING_CONFIG),
      status: "published",
      isDefaultCasn: true,
      createdBy: adminId,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(examQuestions).values([
      { id: createId(), examPackageId: pkgId, questionId: q1Id, subtest: "TWK", orderIndex: 1 },
      { id: createId(), examPackageId: pkgId, questionId: q2Id, subtest: "TIU", orderIndex: 2 },
      { id: createId(), examPackageId: pkgId, questionId: q3Id, subtest: "TKP", orderIndex: 3 },
    ]);
  });
}
