import { desc } from "drizzle-orm";
import { PageContainer, PageHeader } from "@/components/shared/page-header";
import { isImageGenerationConfigured } from "@/config/env";
import { ImageStudioClient } from "@/features/question-image-studio/components/image-studio-client";
import { db } from "@/lib/db/client";
import { questionMedia } from "@/lib/db/schema";

export default async function AdminImageStudioPage() {
  const items = await db
    .select({
      id: questionMedia.id,
      title: questionMedia.title,
      mediaType: questionMedia.mediaType,
      mimeType: questionMedia.mimeType,
      altText: questionMedia.altText,
      isApproved: questionMedia.isApproved,
      createdAt: questionMedia.createdAt,
    })
    .from(questionMedia)
    .orderBy(desc(questionMedia.createdAt))
    .limit(50);

  return (
    <PageContainer>
      <PageHeader
        title="Question Image Studio"
        description="Kelola aset visual soal (diagram logika, pola gambar, deret visual, geometri). Gunakan SVG untuk gambar soal TIU."
      />
      <ImageStudioClient
        initialItems={items}
        aiConfigured={isImageGenerationConfigured()}
      />
    </PageContainer>
  );
}
