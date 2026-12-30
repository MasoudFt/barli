
import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import CartQuantityClient from "@/components/CartQuantityClient-api";
import { checkoutCart } from "@/app/cart-checkout-action";

export const instant = false;

const MAX_CART_ITEMS = 100;
const MAX_QUANTITY = 99;
const MAX_CART_COOKIE_SIZE = 12_000;
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

type StoredCartItem = {
  id: string;
  quantity: number;
  size: string;
  clocheSelected: boolean;
  customDescription: string;
};

function isValidStoredCartItem(value: unknown): value is StoredCartItem {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const item = value as Record<string, unknown>;

  return (
    typeof item.id === "string" &&
    item.id.length > 0 &&
    item.id.length <= 100 &&
    (item.quantity === undefined ||
      (Number.isSafeInteger(item.quantity) &&
        Number(item.quantity) >= 1 &&
        Number(item.quantity) <= MAX_QUANTITY)) &&
    (item.size === undefined ||
      (typeof item.size === "string" && item.size.length <= 50)) &&
    (item.clocheSelected === undefined ||
      typeof item.clocheSelected === "boolean") &&
    (item.customDescription === undefined ||
      (typeof item.customDescription === "string" &&
        item.customDescription.length <= 1000))
  );
}

function toSafePrice(value: bigint): number | null {
  if (value < BigInt(0) || value > MAX_SAFE_BIGINT) {
    return null;
  }

  return Number(value);
}

export default async function CartPage() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get("spatial_cart")?.value || "";

  let stored: StoredCartItem[] = [];

  if (rawCart && rawCart.length <= MAX_CART_COOKIE_SIZE) {
    try {
      const parsed: unknown = JSON.parse(rawCart);

      if (
        Array.isArray(parsed) &&
        parsed.length <= MAX_CART_ITEMS &&
        parsed.every(isValidStoredCartItem)
      ) {
        const seen = new Set<string>();

        stored = parsed
          .filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          })
          .map((item) => ({
            id: item.id,
            quantity: item.quantity ?? 1,
            size: item.size ?? "",
            clocheSelected: item.clocheSelected ?? false,
            customDescription: item.customDescription ?? "",
          }));
      }
    } catch {
      stored = [];
    }
  }

  const productIds = [...new Set(stored.map((item) => item.id))];

  const products = productIds.length
    ? await prisma.product.findMany({
        where: {
          id: { in: productIds },
        },
        select: {
          id: true,
          name: true,
          code: true,
          price: true,
          image: true,
          sizes: true,
          hasCloche: true,
          clochePrice: true,
        },
      })
    : [];

  const productMap = new Map(
    products.map((product) => [product.id, product]),
  );

  const items = stored.flatMap((item) => {
    const product = productMap.get(item.id);

    if (!product) return [];

    const price = toSafePrice(product.price);

    if (price === null) return [];

    const clochePrice =
      product.clochePrice === null
        ? null
        : toSafePrice(product.clochePrice);

    if (product.clochePrice !== null && clochePrice === null) {
      return [];
    }

    const validSize =
      item.size && product.sizes.includes(item.size)
        ? item.size
        : "";

    const clocheSelected =
      item.clocheSelected &&
      product.hasCloche &&
      clochePrice !== null;

    return [
      {
        id: product.id,
        name: product.name,
        code: product.code,
        price,
        image: product.image,
        quantity: item.quantity,
        sizes: product.sizes,
        size: validSize,
        clochePrice,
        clocheSelected,
        customDescription: item.customDescription,
      },
    ];
  });

  return (
    <main dir="rtl" className="app-page min-h-screen">
      <header className="app-header">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5 md:px-8">
          <Link href="/" className="text-base font-bold tracking-[0.14em]">
            بارلی گالری
          </Link>

          <Link href="/clothing" className="app-muted-link text-xs">
            ادامه خرید
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
        <h1 className="text-3xl font-medium sm:text-4xl">
          سبد خرید و جزئیات سفارش
        </h1>

        {items.length === 0 ? (
          <div className="app-card mt-8 p-10 text-center">
            <p className="app-muted">سبد خرید شما خالی است.</p>

            <Link
              href="/clothing"
              className="app-primary-button mt-5 inline-flex h-11 px-6"
            >
              مشاهده محصولات
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_300px]">
            <div className="space-y-5">
              <CartQuantityClient items={items} />

              <section className="app-card p-5 md:p-6">
                <p className="text-xs font-semibold text-[var(--cherry)]">
                  راهنمای اندازه‌گیری
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {[
                    ["height", "قد (سانتی‌متر)"],
                    ["chest", "دور سینه (سانتی‌متر)"],
                    ["waist", "دور کمر (سانتی‌متر)"],
                    ["hips", "دور باسن (سانتی‌متر)"],
                  ].map(([name, label]) => (
                    <label key={name} className="app-label">
                      {label}
                      <input
                        form="checkout-form"
                        name={name}
                        type="number"
                        min="0"
                        max="300"
                        step="0.1"
                        className="app-input mt-2"
                      />
                    </label>
                  ))}

                  <label className="app-label sm:col-span-2">
                    سایر اندازه‌ها
                    <textarea
                      form="checkout-form"
                      name="otherMeasurements"
                      rows={3}
                      maxLength={2000}
                      className="app-input mt-2 resize-y py-3"
                    />
                  </label>
                </div>
              </section>
            </div>

            <aside className="app-card h-fit p-5">
              <h2 className="text-lg font-medium">تأیید سفارش</h2>

              <form id="checkout-form" action={checkoutCart}>
                <button
                  type="submit"
                  className="app-primary-button mt-6 h-12 w-full"
                >
                  تکمیل خرید
                </button>
              </form>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
