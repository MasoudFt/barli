
"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/src/lib/prisma";

const CART_COOKIE = "spatial_cart";
const MAX_CART_ITEMS = 100;
const MAX_QUANTITY = 99;
const MAX_CART_COOKIE_SIZE = 12_000;
const CART_MAX_AGE = 30 * 86400;

type CartItem = {
  id: string;
  quantity: number;
  [key: string]: unknown;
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
      Number.isSafeInteger(item.quantity) &&
      item.quantity >= 1 &&
      item.quantity <= MAX_QUANTITY,
  );
}

function getStringField(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  return typeof value === "string" ? value : null;
}

async function readCart(): Promise<CartItem[] | null> {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get(CART_COOKIE)?.value;

  if (!rawCart) return [];

  if (rawCart.length > MAX_CART_COOKIE_SIZE) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(rawCart);
    return isValidCart(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function saveCart(cart: CartItem[]): Promise<boolean> {
  const serialized = JSON.stringify(cart);

  if (serialized.length > MAX_CART_COOKIE_SIZE) {
    return false;
  }

  const cookieStore = await cookies();

  cookieStore.set(CART_COOKIE, serialized, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });

  revalidatePath("/cart");
  return true;
}

export async function setCartQuantity(formData: FormData) {
  const id = getStringField(formData, "id")?.trim() || "";
  const quantityValue = getStringField(formData, "quantity");

  if (!id || id.length > 100 || !quantityValue) return;

  if (!/^\d+$/.test(quantityValue)) return;

  const quantity = Number(quantityValue);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return;
  }

  const cart = await readCart();

  if (!cart) return;

  const itemExists = cart.some((item) => item.id === id);
  if (!itemExists) return;

  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!product) return;

  const updatedCart = cart.map((item) =>
    item.id === id ? { ...item, quantity } : item,
  );

  await saveCart(updatedCart);
}

export async function setCartOption(formData: FormData) {
  const id = getStringField(formData, "id")?.trim() || "";
  const size = getStringField(formData, "size");
  const customDescription = getStringField(
    formData,
    "customDescription",
  );
  const clocheValue = getStringField(formData, "clocheSelected");

  if (
    !id ||
    id.length > 100 ||
    size === null ||
    customDescription === null ||
    clocheValue === null
  ) {
    return;
  }

  if (
    size.length > 50 ||
    customDescription.length > 1000 ||
    (clocheValue !== "true" && clocheValue !== "false")
  ) {
    return;
  }

  const cart = await readCart();

  if (!cart) return;

  const itemExists = cart.some((item) => item.id === id);
  if (!itemExists) return;

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      sizes: true,
      hasCloche: true,
      clochePrice: true,
    },
  });

  if (!product) return;

  // سایز انتخاب‌شده باید جزو سایزهای تعریف‌شده محصول باشد.
  if (size && !product.sizes.includes(size)) {
    return;
  }

  const requestedCloche = clocheValue === "true";

  // انتخاب کلوش فقط برای محصولاتی مجاز است که کلوش و قیمت آن را دارند.
  const clocheSelected =
    requestedCloche &&
    product.hasCloche &&
    product.clochePrice !== null;

  const updatedCart = cart.map((item) =>
    item.id === id
      ? {
          ...item,
          size,
          customDescription: customDescription.trim(),
          clocheSelected,
        }
      : item,
  );

  await saveCart(updatedCart);
}
