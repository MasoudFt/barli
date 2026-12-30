import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import { addToCart } from "@/app/cart-actions";
import CartBadge from "@/components/CartBadge";
import ThemeToggle from "@/components/ThemeToggle";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug } });
  if (!product) notFound();

  const price = Number(product.price);
  const clochePrice =
    product.clochePrice == null ? null : Number(product.clochePrice);

  const measurementRows = (() => {
    const value = product.customMeasurements;
    if (Array.isArray(value)) {
      return value.flatMap((item, index) => {
        if (typeof item === "string") return [[`بند ${index + 1}`, item]];
        if (item && typeof item === "object") {
          return Object.entries(item).map(([key, itemValue]) => [
            key,
            String(itemValue),
          ]);
        }
        return [];
      });
    }
    if (value && typeof value === "object") {
      return Object.entries(value).map(([key, itemValue]) => [
        key,
        String(itemValue),
      ]);
    }
    return [];
  })();

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header sticky top-0 z-40">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link href="/" className="text-base font-bold tracking-[0.14em]">
            بارلی گالری
          </Link>
          <nav className="hidden items-center gap-7 text-sm md:flex">
            <Link href="/clothing" className="text-[var(--cherry)]">
              محصولات
            </Link>
            <Link
              href="/journal"
              className="text-[var(--muted)] hover:text-[var(--cherry)]"
            >
              مجله
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <CartBadge />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8 lg:py-12">
        <nav className="mb-5 flex items-center gap-2 text-xs text-[var(--muted)]">
          <Link href="/clothing" className="hover:text-[var(--cherry)]">
            فروشگاه
          </Link>
          <span>/</span>
          <span>{product.category || "بدون دسته"}</span>
        </nav>

        <div className="grid gap-7 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,.95fr)]">
          <section className="overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)]">
            <div className="grid min-h-[420px] place-items-center bg-[var(--surface-muted)] p-6 sm:min-h-[560px]">
              <img
                src={product.image}
                alt={product.name}
                className="h-full max-h-[620px] w-full object-contain"
              />
            </div>
          </section>

          <section className="app-card h-fit p-5 sm:p-7">
            <p className="text-xs font-semibold text-[var(--cherry)]">
              {product.category || "بدون دسته"}
            </p>
            <h1 className="mt-3 text-3xl leading-tight font-medium text-[var(--text)] sm:text-4xl">
              {product.name}
            </h1>
            <p className="app-muted mt-3 text-xs">
              کد محصول: <span dir="ltr">{product.code}</span>
            </p>

            <p className="mt-6 text-2xl font-medium text-[var(--cherry)]">
              {price.toLocaleString("fa-IR")} تومان
            </p>

            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <h2 className="text-sm font-semibold">توضیحات محصول</h2>
              <p className="mt-3 text-sm leading-8 text-[var(--muted)]">
                {product.description}
              </p>
            </div>

            <dl className="mt-5 grid gap-3 rounded-2xl bg-[var(--surface-muted)] p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="app-muted text-xs">جنس</dt>
                <dd className="mt-1 font-medium">
                  {product.material || "ثبت نشده"}
                </dd>
              </div>
              <div>
                <dt className="app-muted text-xs">رنگ</dt>
                <dd className="mt-1 font-medium">
                  {product.colour || "ثبت نشده"}
                </dd>
              </div>
              {product.customFabric && (
                <div>
                  <dt className="app-muted text-xs">جنس سفارشی</dt>
                  <dd className="mt-1 font-medium">{product.customFabric}</dd>
                </div>
              )}
              {clochePrice != null && (
                <div>
                  <dt className="app-muted text-xs">قیمت کلوش</dt>
                  <dd className="mt-1 font-medium">
                    {clochePrice.toLocaleString("fa-IR")} تومان
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-5">
              <h2 className="text-sm font-semibold">سایزهای موجود</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.length ? (
                  product.sizes.map((size) => (
                    <span
                      key={size}
                      className="grid min-w-11 h-11 place-items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-semibold"
                    >
                      {size}
                    </span>
                  ))
                ) : (
                  <span class="app-muted text-sm">سایز مشخص نشده است</span>
                )}
              </div>
            </div>

            {measurementRows.length > 0 && (
              <div className="mt-5">
                <h2 className="text-sm font-semibold">مشخصات اختصاصی</h2>
                <dl className="mt-3 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] px-4">
                  {measurementRows.map(([key, value], index) => (
                    <div
                      key={`${key}-${index}`}
                      className="flex justify-between gap-4 py-3 text-sm"
                    >
                      <dt className="app-muted">{key}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {product.customDescription && (
              <p className="mt-5 rounded-2xl bg-[var(--cherry-soft)] p-4 text-sm leading-7 text-[var(--cherry)]">
                {product.customDescription}
              </p>
            )}

            <form action={addToCart} className="mt-6">
              <input type="hidden" name="id" value={product.id} />
              <button
                type="submit"
                className="app-primary-button h-12 w-full !bg-[var(--cherry)] !text-white hover:!bg-[var(--cherry)]"
              >
                افزودن به سبد خرید
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
