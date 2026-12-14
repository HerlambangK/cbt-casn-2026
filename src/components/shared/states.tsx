import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <Inbox className="h-10 w-10 text-slate-400" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-slate-900">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title = "Terjadi Kesalahan",
  description,
  action,
}: {
  title?: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <Card className="border-red-200 bg-red-50/40">
      <CardContent className="flex flex-col items-center justify-center py-10 text-center">
        <AlertCircle className="h-9 w-9 text-red-600" aria-hidden="true" />
        <h2 className="mt-3 text-base font-semibold text-red-900">{title}</h2>
        <p className="mt-1 max-w-md text-sm text-red-700">{description}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

export function LoadingState({
  label = "Memuat data...",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white py-12 text-sm text-slate-600"
    >
      <Loader2 className="h-5 w-5 animate-spin text-blue-900" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
