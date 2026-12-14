import { ArrowRight, Target } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { RichContentRenderer } from "@/components/shared/rich-content-renderer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  REGULATION_STATUS_LABELS,
  type RegulationStatus,
} from "@/constants/enums";
import { MaterialActions } from "@/features/materials/components/material-actions";
import { getPublishedMaterialBySlug } from "@/features/materials/repositories/materials-repository";
import { requirePageSession } from "@/lib/auth/guards";

export default async function MaterialDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const actor = await requirePageSession();
  const { slug } = await params;

  const detail = await getPublishedMaterialBySlug(slug, actor.id);
  if (!detail) {
    notFound();
  }

  return (
    <PageContainer>
      <PageHeader
        title={detail.material.title}
        description={`${detail.material.categoryName} · ${detail.material.topicName} · Estimasi ${detail.material.estimatedReadMinutes} menit`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <MaterialActions
              materialId={detail.material.id}
              initialBookmarked={detail.isBookmarked}
              initialProgress={detail.readProgress}
            />
            <Link href="/materials">
              <Button variant="outline" size="sm">
                Kembali
              </Button>
            </Link>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Daftar Isi Otomatis */}
        <aside aria-label="Daftar Isi Materi" className="lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Isi</CardTitle>
            </CardHeader>
            <CardContent>
              {detail.sections.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Artikel tunggal tanpa subbagian.
                </p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {detail.sections.map((sec) => (
                    <li key={sec.id}>
                      <a
                        href={`#${sec.anchorId}`}
                        className="text-slate-700 hover:text-blue-900 hover:underline"
                      >
                        {sec.heading}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>

        {/* Konten Bacaan */}
        <article className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 leading-relaxed text-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            {detail.material.subtestType ? (
              <Badge>{detail.material.subtestType}</Badge>
            ) : null}
            <Badge variant="outline">
              {REGULATION_STATUS_LABELS[
                detail.material.regulationStatus as RegulationStatus
              ] ?? detail.material.regulationStatus}
            </Badge>
            <Badge variant="secondary">Progress: {detail.readProgress}%</Badge>
          </div>

          <RichContentRenderer content={detail.material.content} />

          {detail.sections.map((sec) => (
            <section key={sec.id} id={sec.anchorId} className="scroll-mt-6 space-y-3 border-t border-slate-100 pt-5">
              <h2 className="text-lg font-semibold text-slate-900">
                {sec.heading}
              </h2>
              <RichContentRenderer content={sec.content} />
            </section>
          ))}

          {detail.material.sourceCitation ? (
            <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Referensi Sumber:</span>{" "}
              {detail.material.sourceCitation}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
            <Link href={`/practice?topicId=${detail.material.topicId}`}>
              <Button variant="secondary">
                <Target className="h-4 w-4" aria-hidden="true" />
                Latihan Soal Topik Ini
              </Button>
            </Link>
            {detail.nextMaterial ? (
              <Link href={`/materials/${detail.nextMaterial.slug}`}>
                <Button>
                  Materi Berikutnya
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : null}
          </div>
        </article>
      </div>
    </PageContainer>
  );
}
