
export const instant = false;

import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

import { logout } from "../actions";
import AdminSideMenu from "@/components/AdminSideMenu";
import LogoutButton from "@/components/LogoutButton";
import CartBadge from "@/components/CartBadge";
import ThemeToggle from "@/components/ThemeToggle";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const cookieStore = await cookies();

  if (!verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) {
    redirect("/admin/login");
  }

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
          {/* Brand */}
          <Link
            href="/"
            className="shrink-0 text-base font-bold tracking-[0.14em] text-[var(--foreground)]"
          >
           Barli Gallery
            <span className="mr-2 text-sm font-normal text-[var(--cherry)]">
              مدیریت
            </span>
          </Link>

          {/* Navigation */}
          <nav className="hidden items-center gap-8 text-sm md:flex">
            <Link
              href="/clothing"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              محصولات
            </Link>

            <Link
              href="/journal"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              مجله
            </Link>

            <Link
              href="/dashboard"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              حساب کاربری
            </Link>

            <Link
              href="/admin"
              className="font-medium text-[var(--cherry)]"
            >
              پنل مدیریت
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />
            <CartBadge />
            <div className="mr-1 border-r border-[var(--border)] pr-3">
              <LogoutButton action={logout} danger />
            </div>
          </div>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-80px)]">
        <AdminSideMenu />

        <div className="min-w-0 flex-1">
          {children}
        </div>
      </div>
    </main>
  );
}
