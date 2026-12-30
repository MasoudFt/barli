import { prisma } from "@/src/lib/prisma";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { transactions: true },
  });
  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <h1 className="text-3xl font-medium">مدیریت کاربران</h1>
      <div className="mt-6 space-y-3">
        {users.map((user) => (
          <article
            key={user.id}
            className="app-card flex flex-wrap items-center justify-between gap-3 p-5"
          >
            <div>
              <p className="font-medium">{user.name}</p>
              <p className="app-muted mt-1 text-xs">
                {user.phone || "شماره ثبت نشده"}
              </p>
            </div>
            <span className="app-status">{user.transactions.length} سفارش</span>
          </article>
        ))}
      </div>
    </div>
  );
}
