"use client";

import {
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState, type ReactNode } from "react";
import { USER_ROLES, type UserRoleName } from "@/constants/enums";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const STUDENT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/materials", label: "Materi Belajar", icon: BookOpen },
  { href: "/practice", label: "Latihan Soal", icon: Target },
  { href: "/cbt", label: "Simulasi CBT", icon: ClipboardCheck },
  { href: "/results", label: "Riwayat & Hasil", icon: GraduationCap },
];

const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Admin Dashboard", icon: ShieldCheck },
  { href: "/admin/materials", label: "Kelola Materi", icon: BookOpen },
  { href: "/admin/questions", label: "Bank Soal", icon: FileText },
  { href: "/admin/exam-packages", label: "Paket Ujian", icon: ClipboardCheck },
  { href: "/admin/pdf-import", label: "PDF Import", icon: FileText },
  { href: "/admin/image-studio", label: "Image Studio", icon: ImageIcon },
];

export function AppShell({
  userName,
  userRoles,
  children,
}: {
  userName: string;
  userRoles: UserRoleName[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = userRoles.includes(USER_ROLES.SUPER_ADMIN);

  const renderLinks = (items: NavItem[], sectionTitle: string) => (
    <div className="space-y-1">
      <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {sectionTitle}
      </p>
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          pathname === item.href ||
          (item.href !== "/dashboard" &&
            item.href !== "/admin" &&
            pathname.startsWith(item.href));
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-blue-50 text-blue-900"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <a href="#content" className="skip-link">
        Lewati ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-900 text-sm font-bold text-white">
            C
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">CBT CASN 2026</p>
            <p className="text-xs text-slate-500">Learning & Exam</p>
          </div>
        </div>

        <nav aria-label="Navigasi Utama" className="flex-1 space-y-6 p-4">
          {renderLinks(STUDENT_NAV, "Pembelajaran")}
          {isAdmin ? renderLinks(ADMIN_NAV, "Administrasi") : null}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-medium text-slate-900">
              {userName}
            </p>
            <p className="text-xs text-slate-500">
              {isAdmin ? "Super Admin" : "Student / Learner"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/login" })}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-bold text-slate-900">
                CBT CASN 2026
              </span>
              <button
                type="button"
                aria-label="Tutup menu"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav aria-label="Navigasi Mobile" className="flex-1 space-y-6 p-4">
              {renderLinks(STUDENT_NAV, "Pembelajaran")}
              {isAdmin ? renderLinks(ADMIN_NAV, "Administrasi") : null}
            </nav>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: "/login" })}
                className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            aria-label="Buka menu navigasi"
            onClick={() => setMobileOpen(true)}
            className="rounded-md p-2 text-slate-700 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-slate-900">
            CBT CASN 2026
          </span>
          <span className="text-xs text-slate-500">{userName}</span>
        </header>

        <main id="content" tabIndex={-1} className="flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
