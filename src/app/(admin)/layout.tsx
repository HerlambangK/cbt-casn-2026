import type { ReactNode } from "react";
import { AppShell } from "@/components/layouts/app-shell";
import { USER_ROLES } from "@/constants/enums";
import { requirePageSession } from "@/lib/auth/guards";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const actor = await requirePageSession(USER_ROLES.SUPER_ADMIN);
  return (
    <AppShell userName={actor.name} userRoles={actor.roles}>
      {children}
    </AppShell>
  );
}
