
export const instant = false;

import Link from "next/link";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
import ThemeToggle from "@/components/ThemeToggle";
import LogoutButton from "@/components/LogoutButton";
import UserMobileMenu from "@/components/UserMobileMenu";
import { logoutUser } from "@/app/auth-actions";

const desktopItems = [
  ["/dashboard", "داشبورد"],
  ["/dashboard/profile", "اطلاعات کاربر"],
  ["/dashboard/measurements", "اندازه‌های بدن"],
  ["/dashboard/orders", "سفارش‌ها"],
  ["/dashboard/support", "تیکت‌ها"],
];

export default async function UserDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  const cookieStore = await cookies();

  if (!verifyUserToken(cookieStore.get(USER_COOKIE)?.value)) {
    redirect("/auth/login");
  }

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link
            href="/"
            className="text-base font-bold tracking-[0.14em]"
          >
            بارلی گالری
          </Link>

          <nav className="hidden items-center gap-6 text-sm md:flex">
            <Link href="/dashboard/profile">اطلاعات حساب</Link>
            <Link href="/dashboard/orders">سفارش‌ها</Link>
            <Link href="/dashboard/support">پشتیبانی</Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton action={logoutUser} danger />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 pb-24 md:px-8 lg:pb-8">
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          {/* Desktop sidebar */}
          <aside className="hidden lg:block">
            <nav className="app-card sticky top-28 space-y-2 p-3">
              {desktopItems.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  className="block rounded-xl px-4 py-3 text-sm hover:bg-[var(--cherry-soft)]"
                >
                  {label}
                </Link>
              ))}

              <Link
                href="/cart"
                className="block rounded-xl px-4 py-3 text-sm hover:bg-[var(--cherry-soft)]"
              >
                سبد خرید
              </Link>
            </nav>
          </aside>

          {/* Page content */}
          <div className="min-w-0">{children}</div>
        </div>
      </div>

      {/* Mobile menu */}
      <UserMobileMenu />
    </main>
  );
}
