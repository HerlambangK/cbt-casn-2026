import type { ReactNode } from "react";
import { AppShell } from "@/components/layouts/app-shell";
import { requirePageSession } from "@/lib/auth/guards";

export default async function StudentLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await requirePageSession();
  return (
    <AppShell userName={actor.name} userRoles={actor.roles}>
      {children}
    </AppShell>
  );
}
