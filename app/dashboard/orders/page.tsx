import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
import { connection } from "next/server";
export default async function OrdersPage() {
  await connection();
  const cookieStore = await cookies();
  const userId = verifyUserToken(cookieStore.get(USER_COOKIE)?.value);
  if (!userId) return null;
  const transactions = await prisma.transaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section>
      <h1 className="text-3xl font-medium">سفارش‌ها</h1>
      <div className="mt-6 space-y-3">
        {transactions.length === 0 ? (
          <div className="app-card p-8 app-muted">
            هنوز سفارشی ثبت نشده است.
          </div>
        ) : (
          transactions.map((transaction) => (
            <Link
              key={transaction.id}
              href={`/dashboard/orders/${transaction.id}`}
              className="app-card flex flex-wrap items-center justify-between gap-3 p-5"
            >
              <div>
                <p className="font-medium">سفارش {transaction.id.slice(-8)}</p>
                <p className="app-muted mt-1 text-xs">
                  {new Date(transaction.createdAt).toLocaleDateString("fa-IR")}
                </p>
              </div>
              <p className="text-[var(--cherry)]">
                {transaction.total.toLocaleString("fa-IR")} تومان
              </p>
              <span className="app-status">{transaction.status}</span>
            </Link>
          ))
        )}
      </div>
    </section>
  );
}
