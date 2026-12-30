import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
import { connection } from "next/server";
type OrderItem = {
  id: string;
  name?: string;
  code?: string;
  image?: string;
  quantity?: number;
  price?: number;
  size?: string;
  discount?: number;
  customDescription?: string;
  measurements?: Record<string, string>;
  clocheSelected?: boolean;
  clochePrice?: number;
};

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {

    await connection();

  const { id } = await params;
  const cookieStore = await cookies();
  const userId = verifyUserToken(cookieStore.get(USER_COOKIE)?.value);
  if (!userId) return null;
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
  });
  if (!transaction) notFound();

  const items = (
    Array.isArray(transaction.products) ? transaction.products : []
  ) as OrderItem[];
  const measurements = items[0]?.measurements;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="app-muted text-xs">جزئیات سفارش</p>
          <h1 className="mt-2 text-3xl font-medium">سفارش {id.slice(-8)}</h1>
        </div>
        <span className="app-status">{transaction.status}</span>
      </div>
      <p className="app-muted mt-3 text-xs">
        تاریخ ثبت: {new Date(transaction.createdAt).toLocaleString("fa-IR")}
      </p>
      <div className="mt-6 space-y-4">
        {items.map((item, index) => {
          const unit = item.price || 0;
          const quantity = item.quantity || 1;
          const discount = item.discount || 0;
          const cloche = item.clocheSelected ? item.clochePrice || 0 : 0;
          const finalPrice = Math.max(
            0,
            unit * quantity + cloche * quantity - discount * quantity,
          );
          return (
            <article
              key={`${item.id}-${index}`}
              className="app-card grid gap-4 p-5 sm:grid-cols-[110px_1fr]"
            >
              <img
                src={item.image || ""}
                alt={item.name || "محصول"}
                className="h-32 w-full rounded-xl bg-[var(--surface-muted)] object-contain sm:w-28"
              />
              <div>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="font-medium">{item.name || "محصول"}</h2>
                    <p className="app-muted mt-1 text-xs">
                      کد: {item.code || item.id}
                    </p>
                  </div>
                  <p className="text-[var(--cherry)]">
                    {finalPrice.toLocaleString("fa-IR")} تومان
                  </p>
                </div>
                <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                  <div>تعداد: {quantity}</div>
                  <div>سایز: {item.size || "ثبت نشده"}</div>
                  <div>قیمت واحد: {unit.toLocaleString("fa-IR")} تومان</div>
                  <div>تخفیف: {discount.toLocaleString("fa-IR")} تومان</div>
                  <div>قیمت کلوش: {cloche.toLocaleString("fa-IR")} تومان</div>
                </dl>
                {item.customDescription && (
                  <p className="app-muted mt-3 text-xs">
                    توضیحات اختصاصی: {item.customDescription}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {measurements && (
        <section className="app-card mt-5 p-5">
          <h2 className="text-lg font-medium">اطلاعات اندازه‌گیری</h2>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <div>قد: {measurements.height || "ثبت نشده"}</div>
            <div>دور سینه: {measurements.chest || "ثبت نشده"}</div>
            <div>دور کمر: {measurements.waist || "ثبت نشده"}</div>
            <div>دور باسن: {measurements.hips || "ثبت نشده"}</div>
            <div className="sm:col-span-2">
              سایر: {measurements.other || "ثبت نشده"}
            </div>
          </dl>
        </section>
      )}
      <div className="app-card mt-5 flex justify-between p-5">
        <span>مبلغ نهایی</span>
        <strong className="text-[var(--cherry)]">
          {transaction.total.toLocaleString("fa-IR")} تومان
        </strong>
      </div>
    </section>
  );
}
