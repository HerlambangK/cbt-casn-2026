import { redirect } from "next/navigation";
import { PageContainer } from "@/components/shared/page-header";
import { CbtExamRunner } from "@/features/cbt/components/cbt-exam-runner";
import { getActiveExamSessionPayload } from "@/features/cbt/services/cbt-service";
import { requirePageSession } from "@/lib/auth/guards";

export default async function CbtSessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const actor = await requirePageSession();
  const { sessionId } = await params;

  const payload = await getActiveExamSessionPayload(sessionId, actor.id);
  if (payload.status !== "in_progress") {
    redirect(`/results/${sessionId}`);
  }

  return (
    <PageContainer>
      <CbtExamRunner
        sessionId={payload.sessionId}
        packageTitle={payload.packageTitle}
        serverNow={payload.serverNow}
        serverDeadlineAt={payload.serverDeadlineAt}
        initialQuestionIndex={payload.lastQuestionIndex}
        questions={payload.questions}
        initialAnswers={payload.answers}
      />
    </PageContainer>
  );
}
