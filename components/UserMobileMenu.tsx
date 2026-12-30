
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "داشبورد", icon: "dashboard" },
  { href: "/dashboard/profile", label: "اطلاعات حساب", icon: "user" },
  { href: "/dashboard/measurements", label: "اندازه‌های بدن", icon: "ruler" },
  { href: "/dashboard/orders", label: "سفارش‌ها", icon: "shopping" },
  { href: "/dashboard/support", label: "تیکت‌های پشتیبانی", icon: "support" },
  { href: "/cart", label: "سبد خرید", icon: "cart" },
];

function MenuIcon({ name }: { name: string }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );

    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );

    case "ruler":
      return (
        <svg {...common}>
          <path d="m3 17 14-14 4 4L7 21z" />
          <path d="m14 6 4 4M10 10l2 2M6 14l2 2" />
        </svg>
      );

    case "shopping":
      return (
        <svg {...common}>
          <path d="M5 7h14l1 14H4L5 7Z" />
          <path d="M9 9V6a3 3 0 0 1 6 0v3" />
        </svg>
      );

    case "support":
      return (
        <svg {...common}>
          <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
          <path d="M4 13h3v6H6a2 2 0 0 1-2-2v-4ZM20 13h-3v6h1a2 2 0 0 0 2-2v-4Z" />
          <path d="M17 19a5 5 0 0 1-5 3" />
        </svg>
      );

    case "cart":
      return (
        <svg {...common}>
          <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 8H6" />
          <circle cx="10" cy="21" r="1" />
          <circle cx="18" cy="21" r="1" />
        </svg>
      );

    default:
      return null;
  }
}

function UserMobileMenuContent({ pathname }: { pathname: string }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === href;
    if (href === "/cart") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <div className="lg:hidden">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="بستن منو"
        tabIndex={mobileMenuOpen ? 0 : -1}
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          mobileMenuOpen
            ? "visible opacity-100"
            : "invisible opacity-0"
        }`}
      />

      {/* Menu panel */}
      <section
        aria-label="منوی حساب کاربری"
        aria-hidden={!mobileMenuOpen}
        className={`fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-[28px] border-t border-[var(--border)] bg-[var(--surface)] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 shadow-[0_-12px_50px_rgba(0,0,0,0.16)] transition-transform duration-300 ease-out ${
          mobileMenuOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[var(--border)]" />

        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--foreground)]">
              منوی حساب کاربری
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              بخش موردنظر را انتخاب کنید
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="بستن منو"
            className="grid h-9 w-9 place-items-center rounded-full bg-[var(--surface-muted)] text-[var(--muted)]"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="m18 6-12 12M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="grid grid-cols-2 gap-3">
          {items.map(({ href, label, icon }) => {
            const active = isActive(href);

            return (
              <Link
                key={href}
                href={href}
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex min-h-[76px] items-center gap-3 rounded-2xl border p-3 transition-colors ${
                  active
                    ? "border-[var(--cherry)] bg-[var(--cherry-soft)] text-[var(--cherry)]"
                    : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--foreground)] hover:border-[var(--cherry)]"
                }`}
              >
                <span
                  className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${
                    active
                      ? "bg-[var(--cherry)] text-white"
                      : "bg-[var(--surface)] text-[var(--muted)]"
                  }`}
                >
                  <MenuIcon name={icon} />
                </span>

                <span className="min-w-0 flex-1 text-sm font-medium">
                  {label}
                </span>
              </Link>
            );
          })}
        </nav>

        <Link
          href="/"
          tabIndex={mobileMenuOpen ? 0 : -1}
          onClick={() => setMobileMenuOpen(false)}
          className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] text-sm text-[var(--muted)]"
        >
          مشاهده فروشگاه
        </Link>
      </section>

      {/* Floating toggle - only visible when menu is closed */}
      {!mobileMenuOpen && (
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="باز کردن منو"
          aria-expanded={false}
          className="fixed bottom-4 left-1/2 z-[60] grid h-12 w-14 -translate-x-1/2 place-items-center rounded-2xl bg-[var(--cherry)] text-white shadow-lg shadow-[var(--cherry)]/30 transition-all duration-300"
        >
          <svg
            width="23"
            height="23"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
      )}
    </div>
  );
}

export default function UserMobileMenu() {
  const pathname = usePathname();

  return <UserMobileMenuContent key={pathname} pathname={pathname} />;
}
