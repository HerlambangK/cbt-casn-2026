import bcrypt from "bcryptjs";
import { and, eq, isNull } from "drizzle-orm";
import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { getServerEnv } from "@/config/env";
import { USER_ROLES, type UserRoleName } from "@/constants/enums";
import { db } from "@/lib/db/client";
import { roles, userRoles, users } from "@/lib/db/schema";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      roles: UserRoleName[];
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    roles: UserRoleName[];
  }
}

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function parseRoleNames(rawRoles: string[]): UserRoleName[] {
  const valid = new Set<string>(Object.values(USER_ROLES));
  return rawRoles.filter((r): r is UserRoleName => valid.has(r));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: getServerEnv().AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;

        const email = parsed.data.email.toLowerCase().trim();
        const [user] = await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            passwordHash: users.passwordHash,
            isActive: users.isActive,
          })
          .from(users)
          .where(and(eq(users.email, email), isNull(users.deletedAt)))
          .limit(1);

        if (!user || !user.isActive) return null;

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!isValid) return null;

        const assignedRoles = await db
          .select({ name: roles.name })
          .from(userRoles)
          .innerJoin(roles, eq(userRoles.roleId, roles.id))
          .where(eq(userRoles.userId, user.id));

        const roleNames = parseRoleNames(assignedRoles.map((r) => r.name));
        if (roleNames.length === 0) {
          roleNames.push(USER_ROLES.STUDENT);
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          roles: roleNames,
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.roles = user.roles;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
        const tokenRoles = Array.isArray(token.roles)
          ? parseRoleNames(
              token.roles.filter((r): r is string => typeof r === "string"),
            )
          : [];
        session.user.roles =
          tokenRoles.length > 0 ? tokenRoles : [USER_ROLES.STUDENT];
      }
      return session;
    },
  },
});
