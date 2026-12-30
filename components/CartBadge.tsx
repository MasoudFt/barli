
import Link from "next/link";
import { cookies } from "next/headers";

const MAX_CART_ITEMS = 100;
const MAX_QUANTITY = 99;
const MAX_COOKIE_SIZE = 12_000;

type CartItem = {
  id: string;
  quantity?: number;
};

function isValidCart(value: unknown): value is CartItem[] {
  if (!Array.isArray(value) || value.length > MAX_CART_ITEMS) {
    return false;
  }

  return value.every(
    (item) =>
      item !== null &&
      typeof item === "object" &&
      !Array.isArray(item) &&
      typeof item.id === "string" &&
      item.id.length > 0 &&
      item.id.length <= 100 &&
      (item.quantity === undefined ||
        (typeof item.quantity === "number" &&
          Number.isSafeInteger(item.quantity) &&
          item.quantity >= 1 &&
          item.quantity <= MAX_QUANTITY)),
  );
}

function getCartCount(value: CartItem[]): number {
  const quantities = new Map<string, number>();

  for (const item of value) {
    const quantity = item.quantity ?? 1;
    const current = quantities.get(item.id) ?? 0;

    quantities.set(
      item.id,
      Math.min(current + quantity, MAX_QUANTITY),
    );
  }

  let total = 0;

  for (const quantity of quantities.values()) {
    total += quantity;
  }

  return Math.min(total, MAX_CART_ITEMS * MAX_QUANTITY);
}

export default async function CartBadge() {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get("spatial_cart")?.value || "";

  let count = 0;

  if (rawCart && rawCart.length <= MAX_COOKIE_SIZE) {
    try {
      const parsed: unknown = JSON.parse(rawCart);

      if (isValidCart(parsed)) {
        count = getCartCount(parsed);
      }
    } catch {
      count = 0;
    }
  }

  return (
    <Link
      href="/cart"
      aria-label={`سبد خرید، ${count} محصول`}
      className="flex h-10 items-center gap-2 rounded-full border border-[#7a2030]/15 px-3 text-xs font-semibold transition hover:border-[#7a2030] hover:bg-[#7a2030] hover:text-white"
    >
      <span className="hidden sm:inline">سبد خرید</span>

      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#7a2030] px-1 text-[10px] text-white">
        {count.toLocaleString("fa-IR")}
      </span>
    </Link>
  );
}
