
import Link from "next/link";
import { prisma } from "@/src/lib/prisma";
import CartBadge from "@/components/CartBadge";
import ProductCategoryBrowser from "@/components/ProductCategoryBrowser";

export const instant = false;

export default async function ClothingPage() {
  const products = await prisma.product.findMany({
    orderBy: { order: "asc" },
  });

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header sticky top-0 z-40">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <Link
            href="/"
            className="text-base font-bold tracking-[0.14em] text-[var(--foreground)] transition-colors hover:text-[var(--cherry)]"
          >
           بارلی گالری
          </Link>

          <nav className="hidden gap-7 text-sm md:flex">
            <Link href="/clothing" className="font-semibold text-[var(--cherry)]">
              محصولات
            </Link>

            <Link
              href="/journal"
              className="text-[var(--muted)] transition-colors hover:text-[var(--cherry)]"
            >
              مجله
            </Link>
          </nav>

          <CartBadge />
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 lg:px-8 lg:py-14">
        <div className="mb-8 border-b border-[var(--border)] pb-5">
          <p className="text-xs font-medium text-[var(--cherry)]">
            کلکسیون بارلی گالری
          </p>

          <h1 className="mt-2 text-4xl font-medium text-[var(--foreground)] sm:text-5xl">
            لباس‌ها
          </h1>
        </div>

        <ProductCategoryBrowser
          products={products.map((product) => ({
            id: product.id,
            code: product.code,
            name: product.name,
            price: Number(product.price),
            image: product.image,
            order: product.order,
            category: product.category,
          }))}
        />
      </div>
    </main>
  );
}
