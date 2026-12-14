import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { USER_ROLES } from "@/constants/enums";
import { db } from "@/lib/db/client";
import { roles, userRoles, users } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { createId } from "@/lib/utils/id";

export const GUEST_EMAIL = "guest@cbtcasn.id";
export const GUEST_PASSWORD = "GuestCasn2026!";

export async function POST(): Promise<NextResponse> {
  try {
    const now = Date.now();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, GUEST_EMAIL))
      .limit(1);

    if (!existing) {
      const userId = createId();
      const passwordHash = await bcrypt.hash(GUEST_PASSWORD, 10);

      await db.transaction(async (tx) => {
        await tx.insert(users).values({
          id: userId,
          name: "Peserta Tamu (Guest)",
          email: GUEST_EMAIL,
          passwordHash,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        });

        let [studentRole] = await tx
          .select({ id: roles.id })
          .from(roles)
          .where(eq(roles.name, USER_ROLES.STUDENT))
          .limit(1);

        if (!studentRole) {
          const roleId = createId();
          await tx.insert(roles).values({
            id: roleId,
            name: USER_ROLES.STUDENT,
            description: "Peserta Pembelajaran & Simulasi CBT CASN",
            createdAt: now,
          });
          studentRole = { id: roleId };
        }

        await tx
          .insert(userRoles)
          .values({ userId, roleId: studentRole.id })
          .onConflictDoNothing();
      });
    } else {
      const passwordHash = await bcrypt.hash(GUEST_PASSWORD, 10);
      await db
        .update(users)
        .set({ passwordHash, isActive: true, deletedAt: null, updatedAt: now })
        .where(eq(users.id, existing.id));
    }

    return NextResponse.json({
      data: {
        email: GUEST_EMAIL,
        password: GUEST_PASSWORD,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
