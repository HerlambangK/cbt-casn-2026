"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

export interface BulkColumn<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
}

export function AdminBulkTable<T>({
  entity,
  caption,
  columns,
  rows,
  getRowId,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data akan muncul di sini setelah tersedia.",
  extraBulkActions,
}: {
  entity:
    | "questions"
    | "materials"
    | "exam_packages"
    | "source_documents"
    | "question_media";
  caption: string;
  columns: BulkColumn<T>[];
  rows: T[];
  getRowId: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
  extraBulkActions?: ReactNode;
}) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const allIds = rows.map(getRowId);
  const allSelected =
    allIds.length > 0 && allIds.every((id) => selectedIds.includes(id));

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(allIds);
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleBulkDelete() {
    if (selectedIds.length === 0) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity, ids: selectedIds }),
      });

      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as
          | { error?: { message?: string } }
          | null;
        setErrorMsg(json?.error?.message ?? "Gagal melakukan bulk delete.");
        return;
      }

      setSelectedIds([]);
      setConfirmOpen(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5">
        <span className="text-sm text-slate-700">
          {selectedIds.length > 0 ? (
            <>
              <strong>{selectedIds.length}</strong> item dipilih
            </>
          ) : (
            `Total ${rows.length} item`
          )}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {extraBulkActions}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={selectedIds.length === 0 || deleting}
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Bulk Delete ({selectedIds.length})
          </Button>
        </div>
      </div>

      {errorMsg ? (
        <div role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
          {errorMsg}
        </div>
      ) : null}

      <div
        tabIndex={0}
        role="region"
        aria-label={caption}
        className="overflow-x-auto rounded-lg border border-slate-200 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
      >
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th scope="col" className="w-10 border-b border-slate-200 px-3 py-3">
                <input
                  type="checkbox"
                  aria-label="Pilih semua baris"
                  checked={allSelected}
                  onChange={toggleAll}
                  className="h-4 w-4 accent-blue-900"
                />
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`border-b border-slate-200 px-4 py-3 ${col.className ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((row) => {
              const id = getRowId(row);
              const checked = selectedIds.includes(id);
              return (
                <tr
                  key={id}
                  className={checked ? "bg-blue-50/50" : "hover:bg-slate-50/70"}
                >
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      aria-label={`Pilih baris ${id}`}
                      checked={checked}
                      onChange={() => toggleOne(id)}
                      className="h-4 w-4 accent-blue-900"
                    />
                  </td>
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-slate-800 ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Konfirmasi Bulk Delete"
        description={`Anda yakin ingin menghapus ${selectedIds.length} item yang dipilih? Riwayat ujian yang sudah tersimpan tetap aman.`}
        confirmLabel={`Hapus ${selectedIds.length} Item`}
        cancelLabel="Batal"
        destructive
        isPending={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleBulkDelete()}
      />
    </div>
  );
}
