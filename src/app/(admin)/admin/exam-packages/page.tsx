import { desc, isNull } from "drizzle-orm";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { AdminExamPackageForm } from "@/features/cbt/components/admin-exam-package-form";
import { AdminExamPackagesTable } from "@/features/cbt/components/admin-exam-packages-table";
import { db } from "@/lib/db/client";
import { examPackages } from "@/lib/db/schema";

export default async function AdminExamPackagesPage() {
  const rows = await db
    .select({
      id: examPackages.id,
      title: examPackages.title,
      slug: examPackages.slug,
      durationSeconds: examPackages.durationSeconds,
      status: examPackages.status,
      isDefaultCasn: examPackages.isDefaultCasn,
    })
    .from(examPackages)
    .where(isNull(examPackages.deletedAt))
    .orderBy(desc(examPackages.createdAt));

  return (
    <PageContainer>
      <PageHeader
        title="Paket Ujian CBT"
        description="Daftar paket simulasi CBT dan konfigurasi penilaian CASN."
      />
      <AdminExamPackageForm />
      <AdminExamPackagesTable rows={rows} />
    </PageContainer>
  );
}
