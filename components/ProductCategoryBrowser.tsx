
"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { addToCart } from "@/app/cart-actions";

export const PRODUCT_CATEGORIES = [
  "کراپ",
  "شومیز",
  "دامن",
  "پیراهن کوتاه",
  "عروسکی",
  "جذب و مجلسی",
  "دکولته بلند",
  "دکولته کوتاه",
  "آستین‌دار",
  "کودک",
] as const;

export type StoreProduct = {
  id: string;
  name: string;
  code: string;
  price: number;
  image: string;
  order: number;
  category?: string;
};

function isValidProduct(product: StoreProduct): boolean {
  return (
    typeof product.id === "string" &&
    product.id.length > 0 &&
    typeof product.name === "string" &&
    typeof product.code === "string" &&
    typeof product.price === "number" &&
    Number.isSafeInteger(product.price) &&
    product.price >= 0 &&
    typeof product.image === "string" &&
    product.image.length > 0 &&
    typeof product.order === "number" &&
    Number.isSafeInteger(product.order)
  );
}

export default function ProductCategoryBrowser({
  products,
}: {
  products: StoreProduct[];
}) {
  const [category, setCategory] = useState("همه");
  const [search, setSearch] = useState("");

  const [imageErrors, setImageErrors] = useState<Set<string>>(
    () => new Set(),
  );

  const safeProducts = useMemo(
    () => products.filter(isValidProduct),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();

    return safeProducts.filter((product) => {
      const matchesCategory =
        category === "همه" || product.category === category;

      const matchesSearch =
        !normalizedSearch ||
        product.name.toLocaleLowerCase().includes(normalizedSearch) ||
        product.code.toLocaleLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [safeProducts, category, search]);

  function resetFilters() {
    setCategory("همه");
    setSearch("");
  }

  function handleImageError(productId: string) {
    setImageErrors((previous) => {
      const next = new Set(previous);
      next.add(productId);
      return next;
    });
  }

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="جست‌وجوی نام یا کد محصول..."
          aria-label="جست‌وجوی محصولات"
          className="app-input h-12 w-full rounded-xl px-4 text-sm outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--cherry)]"
        />

        <button
          type="button"
          onClick={resetFilters}
          disabled={category === "همه" && search === ""}
          className="h-12 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--cherry)] hover:bg-[var(--cherry)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          پاک کردن فیلترها
        </button>
      </div>

      <div
        className="mb-6 flex gap-2 overflow-x-auto pb-2"
        aria-label="دسته‌بندی محصولات"
      >
        {["همه", ...PRODUCT_CATEGORIES].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setCategory(item)}
            aria-pressed={category === item}
            className={`h-10 shrink-0 rounded-full border px-4 text-xs font-semibold transition ${
              category === item
                ? "border-[var(--cherry)] bg-[var(--cherry)] text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--cherry)] hover:text-[var(--cherry)]"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div
        className="mb-5 text-xs text-[var(--muted)]"
        aria-live="polite"
      >
        تعداد محصولات: {visibleProducts.length.toLocaleString("fa-IR")}
      </div>

      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-16 text-center">
          <p className="text-sm font-semibold text-[var(--text)]">
            محصولی پیدا نشد
          </p>

          <p className="mt-2 text-xs text-[var(--muted)]">
            عبارت جست‌وجو یا دسته‌بندی انتخاب‌شده را تغییر دهید.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-full bg-[var(--cherry)] px-6 py-3 text-xs font-semibold text-white transition hover:opacity-90"
          >
            نمایش همه محصولات
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => {
            const productCategory = product.category || "بدون دسته";

            return (
              <article
                key={product.id}
                className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
              >
                <div className="relative overflow-hidden bg-[var(--surface-muted)]">
                  {imageErrors.has(product.id) ? (
                    <div className="flex h-72 w-full items-center justify-center text-xs text-[var(--muted)]">
                      تصویر محصول در دسترس نیست
                    </div>
                  ) : (
                    <Image
                      src={product.image}
                      alt={product.name}
                      width={600}
                      height={600}
                      unoptimized
                      onError={() => handleImageError(product.id)}
                      className="h-72 w-full object-contain p-5 transition duration-500 group-hover:scale-[1.03]"
                    />
                  )}

                  <span className="absolute bottom-3 right-3 rounded-full bg-[var(--surface)]/90 px-3 py-1 text-[10px] font-semibold text-[var(--cherry)] backdrop-blur-sm">
                    {productCategory}
                  </span>
                </div>

                <div className="p-4">
                  <h2 className="min-h-12 text-base font-medium text-[var(--text)]">
                    {product.name}
                  </h2>

                  <p className="mt-2 text-sm font-medium text-[var(--cherry)]">
                    {product.price.toLocaleString("fa-IR")} تومان
                  </p>

                  <form action={addToCart}>
                    <input
                      type="hidden"
                      name="id"
                      value={product.id}
                    />

                    <button
                      type="submit"
                      className="mt-4 h-11 w-full rounded-full bg-[var(--cherry)] text-xs font-semibold text-white transition hover:opacity-90"
                    >
                      افزودن به سبد خرید
                    </button>
                  </form>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
