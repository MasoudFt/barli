import Link from "next/link";

export default function DashboardSideMenu({
  active = "profile",
}: {
  active?: "profile" | "orders";
}) {
  return (
    <aside className="hidden w-56 shrink-0 lg:block">
      <nav className="sticky top-6 space-y-2 rounded-2xl border border-[#7a2030]/10 bg-[#fffaf2] p-3">
        <Link
          href="/dashboard"
          className={`block rounded-xl px-4 py-3 text-sm transition ${active === "profile" ? "bg-[#7a2030] text-white" : "text-[#241f1f]/70 hover:bg-[#7a2030]/5 hover:text-[#7a2030]"}`}
        >
          اطلاعات حساب
        </Link>
        <Link
          href="/dashboard#orders"
          className="block rounded-xl px-4 py-3 text-sm text-[#241f1f]/70 transition hover:bg-[#7a2030]/5 hover:text-[#7a2030]"
        >
          سفارش‌های من
        </Link>
        <Link
          href="/cart"
          className="block rounded-xl px-4 py-3 text-sm text-[#241f1f]/70 transition hover:bg-[#7a2030]/5 hover:text-[#7a2030]"
        >
          سبد خرید
        </Link>
        <Link
          href="/"
          className="block rounded-xl px-4 py-3 text-sm text-[#241f1f]/70 transition hover:bg-[#7a2030]/5 hover:text-[#7a2030]"
        >
          بازگشت به فروشگاه
        </Link>
      </nav>
    </aside>
  );
}
