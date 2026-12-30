import { notFound } from "next/navigation";
import { prisma } from "@/src/lib/prisma";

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

export default async function AdminOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!transaction) notFound();
  const items = (
    Array.isArray(transaction.products) ? transaction.products : []
  ) as OrderItem[];
  const measurements = items[0]?.measurements;
  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <p className="app-muted text-xs">جزئیات سفارش</p>
          <h1 className="mt-2 text-3xl">سفارش {id.slice(-8)}</h1>
        </div>
        <span className="app-status">{transaction.status}</span>
      </div>
      <p className="app-muted mt-3 text-sm">
        مشتری: {transaction.user.name} — {transaction.user.phone}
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
                  <strong className="text-[var(--cherry)]">
                    {finalPrice.toLocaleString("fa-IR")} تومان
                  </strong>
                </div>
                <dl className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                  <div>تعداد: {quantity}</div>
                  <div>سایز: {item.size || "ثبت نشده"}</div>
                  <div>قیمت واحد: {unit.toLocaleString("fa-IR")}</div>
                  <div>تخفیف: {discount.toLocaleString("fa-IR")}</div>
                  <div>کلوش: {cloche.toLocaleString("fa-IR")}</div>
                </dl>
                {item.customDescription && (
                  <p className="app-muted mt-3 text-xs">
                    توضیحات: {item.customDescription}
                  </p>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {measurements && (
        <section className="app-card mt-5 p-5">
          <h2 className="text-lg">اندازه‌ها</h2>
          <p className="app-muted mt-3 text-sm">
            قد: {measurements.height || "ثبت نشده"} — سینه:{" "}
            {measurements.chest || "ثبت نشده"} — کمر:{" "}
            {measurements.waist || "ثبت نشده"} — باسن:{" "}
            {measurements.hips || "ثبت نشده"}
          </p>
          <p className="app-muted mt-2 text-sm">
            سایر: {measurements.other || "ثبت نشده"}
          </p>
        </section>
      )}
      <div className="app-card mt-5 flex justify-between p-5">
        <span>مبلغ نهایی</span>
        <strong className="text-[var(--cherry)]">
          {transaction.total.toLocaleString("fa-IR")} تومان
        </strong>
      </div>
    </div>
  );
}
