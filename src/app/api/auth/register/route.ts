import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { USER_ROLES } from "@/constants/enums";
import { db } from "@/lib/db/client";
import { roles, userRoles, users } from "@/lib/db/schema";
import { handleApiError } from "@/lib/utils/api-response";
import { ConflictError } from "@/lib/utils/errors";
import { createId } from "@/lib/utils/id";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  email: z.string().trim().email("Format email tidak valid.").toLowerCase(),
  password: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter.")
    .max(100, "Kata sandi maksimal 100 karakter."),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: unknown = await request.json();
    const parsed = registerSchema.parse(body);

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, parsed.email))
      .limit(1);

    if (existing) {
      throw new ConflictError("Email sudah terdaftar.");
    }

    const now = Date.now();
    const userId = createId();
    const passwordHash = await bcrypt.hash(parsed.password, 10);

    await db.transaction(async (tx) => {
      await tx.insert(users).values({
        id: userId,
        name: parsed.name,
        email: parsed.email,
        passwordHash,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });

      const [studentRole] = await tx
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.name, USER_ROLES.STUDENT))
        .limit(1);

      let roleId = studentRole?.id;
      if (!roleId) {
        roleId = createId();
        await tx.insert(roles).values({
          id: roleId,
          name: USER_ROLES.STUDENT,
          description: "Peserta persiapan seleksi CASN",
          createdAt: now,
        });
      }

      await tx.insert(userRoles).values({
        userId,
        roleId,
      });
    });

    return NextResponse.json(
      {
        data: {
          id: userId,
          name: parsed.name,
          email: parsed.email,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
