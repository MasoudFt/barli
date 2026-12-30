
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

const items = [
  { href: "/admin", label: "داشبورد", icon: "layout-dashboard" },
  { href: "/admin/products", label: "محصولات", icon: "shopping-bag" },
  { href: "/admin/orders", label: "سفارش‌ها", icon: "package" },
  { href: "/admin/users", label: "کاربران", icon: "users" },
  { href: "/admin/discounts", label: "تخفیف‌ها", icon: "ticket-percent" },
  { href: "/admin/support", label: "پشتیبانی", icon: "messages-square" },
  { href: "/admin/settings", label: "تنظیمات", icon: "settings" },
] as const;

function MenuIcon({ name }: { name: string }) {
  const common = {
    width: 23,
    height: 23,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "layout-dashboard":
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      );

    case "shopping-bag":
      return (
        <svg {...common}>
          <path d="M5 8h14l1 13H4L5 8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
      );

    case "package":
      return (
        <svg {...common}>
          <path d="m12 3 9 5-9 5-9-5 9-5Z" />
          <path d="M3 8v9l9 5 9-5V8" />
          <path d="M12 13v9M7.5 5.5l9 5" />
        </svg>
      );

    case "users":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "ticket-percent":
      return (
        <svg {...common}>
          <path d="M2 9a3 3 0 0 0 0 6v4h20v-4a3 3 0 0 1 0-6V5H2v4Z" />
          <path d="m9 15 6-6M9 9h.01M15 15h.01" />
        </svg>
      );

    case "messages-square":
      return (
        <svg {...common}>
          <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 4a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.4Z" />
        </svg>
      );

    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" />
        </svg>
      );
  }
}

function AdminSideMenuContent({ pathname }: { pathname: string }) {
  const [pendingCount, setPendingCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadPendingTickets = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/admin/support", {
        cache: "no-store",
        signal,
      });

      if (!response.ok) return;

      const data: unknown = await response.json();

      if (
        !data ||
        typeof data !== "object" ||
        !("pendingCount" in data) ||
        typeof data.pendingCount !== "number" ||
        !Number.isSafeInteger(data.pendingCount) ||
        data.pendingCount < 0
      ) {
        return;
      }

      setPendingCount(data.pendingCount);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      console.error("خطا در دریافت تعداد تیکت‌ها:", error);
    }
  }, []);

useEffect(() => {
  const controller = new AbortController();

  queueMicrotask(() => {
    void loadPendingTickets(controller.signal);
  });

  const interval = window.setInterval(() => {
    void loadPendingTickets();
  }, 30000);

  return () => {
    controller.abort();
    window.clearInterval(interval);
  };
}, [loadPendingTickets]);


  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname.startsWith(href);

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

  const renderLabel = (href: string, label: string) => (
    <span className="flex items-center justify-between gap-2">
      <span>{label}</span>

      {href === "/admin/support" && pendingCount > 0 && (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[var(--cherry)] px-1 text-[10px] font-semibold text-white">
          {pendingCount > 99 ? "99+" : pendingCount}
        </span>
      )}
    </span>
  );

  return (
    <>
      <aside className="hidden w-56 shrink-0 border-l border-[var(--border)] bg-[var(--surface)] px-4 py-8 lg:block">
        <nav className="sticky top-6 space-y-2">
          {items.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`block rounded-xl px-4 py-3 text-sm ${
                isActive(href)
                  ? "bg-[var(--cherry)] text-white"
                  : "text-[var(--muted)] hover:bg-[var(--cherry-soft)]"
              }`}
            >
              {renderLabel(href, label)}
            </Link>
          ))}

          <Link
            href="/"
            target="_blank"
            className="block rounded-xl px-4 py-3 text-sm text-[var(--muted)]"
          >
            مشاهده فروشگاه
          </Link>
        </nav>
      </aside>

      <div className="lg:hidden">
        <button
          type="button"
          aria-label="بستن منو"
          aria-hidden={!mobileMenuOpen}
          tabIndex={mobileMenuOpen ? 0 : -1}
          onClick={() => setMobileMenuOpen(false)}
          className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ${
            mobileMenuOpen
              ? "visible opacity-100"
              : "invisible opacity-0"
          }`}
        />

        <section
          aria-label="منوی مدیریت"
          aria-hidden={!mobileMenuOpen}
          className={`fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] border-t border-[var(--border)] bg-[var(--surface)] px-5 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-3 shadow-[0_-12px_50px_rgba(0,0,0,0.16)] transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[var(--border)]" />

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[var(--foreground)]">
                منوی مدیریت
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
                    {renderLabel(href, label)}
                  </span>
                </Link>
              );
            })}
          </nav>

          <Link
            href="/"
            target="_blank"
            tabIndex={mobileMenuOpen ? 0 : -1}
            onClick={() => setMobileMenuOpen(false)}
            className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--border)] text-sm text-[var(--muted)]"
          >
            مشاهده فروشگاه
          </Link>
        </section>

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

            {pendingCount > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-[var(--cherry)]">
                {pendingCount > 99 ? "99+" : pendingCount}
              </span>
            )}
          </button>
        )}
      </div>
    </>
  );
}

export default function AdminSideMenu() {
  const pathname = usePathname();

  return <AdminSideMenuContent key={pathname} pathname={pathname} />;
}
