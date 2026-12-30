
import type { ReactNode } from "react";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";

export default function AppHeader({
  title = "بارلی گالری",
  cartHref,
  cartLabel,
  actions,
}: {
  title?: string;
  cartHref?: string;
  cartLabel?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="app-header sticky top-0 z-40">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Link
          href="/"
          className="text-base font-bold tracking-[0.14em]"
          aria-label="صفحه اصلی بارلی گالری"
        >
          {title}
        </Link>

        <nav
          aria-label="ناوبری اصلی"
          className="hidden items-center gap-7 text-sm md:flex"
        >
          <Link href="/clothing">محصولات</Link>
          <Link href="/journal">مجله</Link>
          <Link href="/dashboard">حساب کاربری</Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          {cartHref && (
            <Link
              href={cartHref}
              aria-label={cartLabel || "سبد خرید"}
              className="app-outline-button h-10 px-3 text-xs"
            >
              {cartLabel || "سبد خرید"}
            </Link>
          )}

          {actions}
        </div>
      </div>
    </header>
  );
}
