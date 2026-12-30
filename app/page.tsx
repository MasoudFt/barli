
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/src/lib/prisma";
import { addToCart } from "@/app/cart-actions";
import CartBadge from "@/components/CartBadge";
import ThemeToggle from "@/components/ThemeToggle";

export const instant = false;

export default async function Home() {
  const products = await prisma.product.findMany({
    orderBy: { order: "asc" },
    take: 12,
  });

  const banner = await prisma.banner.findFirst({
    where: { isActive: true },
    orderBy: { order: "asc" },
  });

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header sticky top-0 z-40 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link
            href="/"
            className="text-base font-bold tracking-[0.14em] text-[var(--foreground)]"
          >
            بارلی گالری
          </Link>

          <nav className="hidden items-center gap-8 text-sm md:flex">
            <Link
              href="/clothing"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              محصولات
            </Link>
            <Link
              href="/journal"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              مجله
            </Link>
            <Link
              href="/dashboard"
              className="text-[var(--muted)] transition hover:text-[var(--cherry)]"
            >
              حساب کاربری
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <CartBadge />
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_420px] lg:px-8 lg:py-16">
        <div className="relative flex min-h-[600px] flex-col justify-between overflow-hidden rounded-[28px] bg-[var(--cherry)] px-7 py-8 text-white md:px-10 md:py-10">
          <Image
            src={banner?.image || "/baner2.jpg"}
            alt={banner?.title || "مجموعه لباس‌های BARLI"}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 60vw"
            className="object-cover"
          />

          <div className="absolute inset-0 bg-gradient-to-l from-[#24151a]/85 via-[#24151a]/45 to-transparent" />

          <div className="relative z-10">
            <p className="text-xs font-semibold tracking-[0.22em] text-white/80">
              COLLECTION 2026
            </p>
          </div>

          <div className="relative z-10">
            <Link
              href="/clothing"
              className="mt-8 inline-flex h-12 items-center rounded-full border border-white/60 px-6 text-sm font-semibold text-white transition hover:bg-white hover:text-[#7a2030]"
            >
              مشاهده مجموعه
            </Link>
          </div>
        </div>

        <aside className="grid min-h-[420px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] sm:grid-cols-2 lg:grid-cols-1">
          {products[0] ? (
            <>
              <div className="relative min-h-[260px] h-full w-full bg-[var(--surface-muted)]">
                <Image
                  src={products[0].image}
                  alt={products[0].name}
                  fill
                  unoptimized
                  sizes="(max-width: 1024px) 50vw, 420px"
                  className="object-contain p-6"
                />
              </div>

              <div className="flex flex-col justify-end p-6">
                <p className="app-muted text-xs">برگزیده این فصل</p>
                <h2 className="mt-2 text-2xl font-medium text-[var(--foreground)]">
                  {products[0].name}
                </h2>
                <p className="mt-2 text-sm text-[var(--cherry)]">
                  {products[0].price.toLocaleString("fa-IR")} تومان
                </p>
              </div>
            </>
          ) : (
            <div className="grid min-h-[420px] place-items-center p-8 text-center text-sm text-[var(--muted)]">
              مجموعه به‌زودی اضافه می‌شود.
            </div>
          )}
        </aside>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 lg:px-8">
        <div className="mb-6 flex items-end justify-between border-b border-[var(--border)] pb-4">
          <div>
            <p className="text-xs text-[var(--cherry)]">جدیدترین‌ها</p>
            <h2 className="mt-2 text-3xl font-medium text-[var(--foreground)]">
              محصولات منتخب
            </h2>
          </div>

          <Link
            href="/clothing"
            className="text-sm text-[var(--muted)] transition hover:text-[var(--cherry)]"
          >
            مشاهده همه
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <article
              key={product.id}
              className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
            >
              <Link
                href="/clothing"
                className="block overflow-hidden bg-[var(--surface-muted)]"
              >
                <div className="relative h-72 w-full">
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    unoptimized
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-contain p-5 transition duration-500 group-hover:scale-[1.03]"
                  />
                </div>
              </Link>

              <div className="p-4">
                <h3 className="min-h-12 text-base font-medium text-[var(--foreground)]">
                  {product.name}
                </h3>

                <p className="mt-2 text-sm text-[var(--cherry)]">
                  {product.price.toLocaleString("fa-IR")} تومان
                </p>

                <form action={addToCart} className="mt-4">
                  <input type="hidden" name="id" value={product.id} />

                  <button
                    type="submit"
                    className="h-11 w-full rounded-full bg-[var(--cherry)] text-xs font-semibold text-white transition hover:opacity-85"
                  >
                    افزودن به سبد خرید
                  </button>
                </form>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
