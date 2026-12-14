import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/lib/utils/errors";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.statusCode },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: error.issues[0]?.message ?? "Data masukan tidak valid.",
        },
      },
      { status: 400 },
    );
  }

  console.error("[API_SYSTEM_ERROR]", error);
  return NextResponse.json(
    {
      error: {
        code: "SYSTEM_ERROR",
        message: "Terjadi kesalahan sistem. Silakan coba beberapa saat lagi.",
      },
    },
    { status: 500 },
  );
}
