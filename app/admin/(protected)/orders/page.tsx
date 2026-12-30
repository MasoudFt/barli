import Link from "next/link";
import { prisma } from "@/src/lib/prisma";

export default async function AdminOrdersPage() {
  const transactions = await prisma.transaction.findMany({
    orderBy: { createdAt: "desc" },
    include: { user: true },
  });
  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <h1 className="text-3xl font-medium">مدیریت سفارش‌ها</h1>
      <div className="mt-6 space-y-3">
        {transactions.map((transaction) => (
          <Link
            key={transaction.id}
            href={`/admin/orders/${transaction.id}`}
            className="app-card flex flex-wrap items-center justify-between gap-3 p-5"
          >
            <div>
              <p className="font-medium">سفارش {transaction.id.slice(-8)}</p>
              <p className="app-muted mt-1 text-xs">
                {transaction.user.name} — {transaction.user.phone}
              </p>
            </div>
            <p className="text-[var(--cherry)]">
              {transaction.total.toLocaleString("fa-IR")} تومان
            </p>
            <span className="app-status">{transaction.status}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
