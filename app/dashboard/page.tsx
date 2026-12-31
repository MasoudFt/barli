import Link from "next/link";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
export const instant = false;
export default async function DashboardPage() {
  await connection();
  const cookieStore = await cookies();
  const userId = verifyUserToken(cookieStore.get(USER_COOKIE)?.value);
  if (!userId) return null;
  const [user, transactions] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  if (!user) return null;
  const totalSpent = transactions.reduce(
    (sum, item) => sum + item.total,
    BigInt(0),
  );

  return (
    <section>
      <p className="app-muted text-xs">خلاصه حساب</p>
      <h1 className="mt-2 text-3xl font-medium">سلام، {user.name}</h1>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <div className="app-card p-5">
          <p className="app-muted text-xs">تعداد سفارش‌ها</p>
          <p className="mt-3 text-3xl font-medium">{transactions.length}</p>
        </div>
        <div className="app-card p-5">
          <p className="app-muted text-xs">مجموع خرید</p>
          <p className="mt-3 text-3xl font-medium">
            {totalSpent.toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="app-card p-5">
          <p className="app-muted text-xs">شماره موبایل</p>
          <p dir="ltr" className="mt-3 text-lg font-medium">
            {user.phone}
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          ["/dashboard/profile", "اطلاعات کاربر", "ویرایش اطلاعات و آدرس"],
          [
            "/dashboard/measurements",
            "اندازه‌های بدن",
            "مشاهده راهنمای اندازه‌ها",
          ],
          ["/dashboard/orders", "سفارش‌ها", "پیگیری جزئیات سفارش‌ها"],
          ["/dashboard/support", "پشتیبانی", "ثبت و پیگیری تیکت"],
        ].map(([href, title, description]) => (
          <Link
            key={href}
            href={href}
            className="app-card p-5 transition hover:border-[var(--cherry)]"
          >
            <h2 className="font-medium">{title}</h2>
            <p className="app-muted mt-2 text-xs">{description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
