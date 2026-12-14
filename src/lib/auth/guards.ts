import { redirect } from "next/navigation";
import { USER_ROLES, type UserRoleName } from "@/constants/enums";
import { auth } from "@/lib/auth/config";
import { ForbiddenError, UnauthorizedError } from "@/lib/utils/errors";

export interface SessionActor {
  id: string;
  name: string;
  email: string;
  roles: UserRoleName[];
}

export async function getOptionalSessionActor(): Promise<SessionActor | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name ?? "Pengguna",
    email: session.user.email,
    roles: session.user.roles ?? [USER_ROLES.STUDENT],
  };
}

export async function requireSessionActor(): Promise<SessionActor> {
  const actor = await getOptionalSessionActor();
  if (!actor) {
    throw new UnauthorizedError();
  }
  return actor;
}

export async function requireRoleApi(
  requiredRole: UserRoleName,
): Promise<SessionActor> {
  const actor = await requireSessionActor();
  if (!actor.roles.includes(requiredRole)) {
    throw new ForbiddenError();
  }
  return actor;
}

export async function requirePageSession(
  requiredRole?: UserRoleName,
): Promise<SessionActor> {
  const actor = await getOptionalSessionActor();
  if (!actor) {
    redirect("/login");
  }
  if (requiredRole && !actor.roles.includes(requiredRole)) {
    redirect("/dashboard");
  }
  return actor;
}

export function isSuperAdmin(actor: SessionActor): boolean {
  return actor.roles.includes(USER_ROLES.SUPER_ADMIN);
}
