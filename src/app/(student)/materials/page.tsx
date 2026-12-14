import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import {
  REGULATION_STATUS_LABELS,
  type RegulationStatus,
} from "@/constants/enums";
import {
  listCategoriesAndTopics,
  listPublishedMaterials,
} from "@/features/materials/repositories/materials-repository";
import { requirePageSession } from "@/lib/auth/guards";

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; categoryId?: string }>;
}) {
  const actor = await requirePageSession();
  const params = await searchParams;

  const [materialList, taxonomy] = await Promise.all([
    listPublishedMaterials({
      userId: actor.id,
      query: params.q,
      categoryId: params.categoryId,
    }),
    listCategoriesAndTopics(),
  ]);

  return (
    <PageContainer>
      <PageHeader
        title="Materi Belajar CASN"
        description="Pelajari konsep TWK, TIU, dan TKP secara sistematis lengkap dengan daftar isi dan pelacakan progress."
      />

      <form method="GET" className="flex flex-col gap-3 sm:flex-row">
        <Input
          name="q"
          defaultValue={params.q ?? ""}
          placeholder="Cari judul atau ringkasan materi..."
          aria-label="Cari materi"
          className="sm:max-w-xs"
        />
        <Select
          name="categoryId"
          defaultValue={params.categoryId ?? ""}
          aria-label="Filter kategori"
          className="sm:max-w-xs"
        >
          <option value="">Semua Kategori</option>
          {taxonomy.categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {materialList.length === 0 ? (
        <EmptyState
          title="Belum ada materi ditemukan"
          description="Coba ubah kata kunci pencarian atau pilih kategori lain."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {materialList.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  {item.subtestType ? (
                    <Badge>{item.subtestType}</Badge>
                  ) : null}
                  <Badge variant="outline">{item.topicName}</Badge>
                  <Badge variant="secondary">
                    {REGULATION_STATUS_LABELS[
                      item.regulationStatus as RegulationStatus
                    ] ?? item.regulationStatus}
                  </Badge>
                  {item.readProgress === 100 ? (
                    <Badge variant="success">Selesai</Badge>
                  ) : null}
                </div>
                <CardTitle className="mt-2 text-lg">{item.title}</CardTitle>
                <CardDescription>
                  {item.summary ?? "Materi pembelajaran terstruktur."}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between pt-2">
                <span className="text-xs text-slate-500">
                  Estimasi baca: {item.estimatedReadMinutes} menit
                </span>
                <Link href={`/materials/${item.slug}`}>
                  <Button size="sm">Baca Materi</Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
