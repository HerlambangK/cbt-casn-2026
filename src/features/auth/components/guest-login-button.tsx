"use client";

import { UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function GuestLoginButton({
  variant = "outline",
  size = "default",
  className,
}: {
  variant?: "default" | "secondary" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleGuestSignIn() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/guest", { method: "POST" });
      if (!res.ok) {
        setErrorMsg("Gagal menyiapkan sesi tamu.");
        return;
      }
      const json = (await res.json()) as {
        data: { email: string; password: string };
      };

      const result = await signIn("credentials", {
        email: json.data.email,
        password: json.data.password,
        redirect: false,
      });

      if (result?.error) {
        setErrorMsg("Gagal masuk sebagai tamu.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <Button
        type="button"
        variant={variant}
        size={size}
        disabled={loading}
        onClick={() => void handleGuestSignIn()}
        className={className}
      >
        <UserCheck className="h-4 w-4" aria-hidden="true" />
        {loading ? "Menyiapkan Sesi Tamu..." : "Masuk sebagai Tamu (Guest)"}
      </Button>
      {errorMsg ? (
        <p role="alert" className="text-xs text-red-600">
          {errorMsg}
        </p>
      ) : null}
    </div>
  );
}
