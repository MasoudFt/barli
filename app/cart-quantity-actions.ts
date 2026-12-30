
"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/src/lib/prisma";

const CART_COOKIE = "spatial_cart";
const MAX_QUANTITY = 99;
const MAX_CART_ITEMS = 100;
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

export async function setCartQuantity(formData: FormData) {
  const idValue = formData.get("id");
  const quantityValue = formData.get("quantity");

  if (typeof idValue !== "string" || typeof quantityValue !== "string") {
    return;
  }

  const id = idValue.trim();

  if (!id || id.length > 100 || !/^\d+$/.test(quantityValue)) {
    return;
  }

  const quantity = Number(quantityValue);

  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > MAX_QUANTITY
  ) {
    return;
  }

  const cookieStore = await cookies();
  const rawCart = cookieStore.get(CART_COOKIE)?.value;

  if (!rawCart || rawCart.length > MAX_CART_COOKIE_SIZE) {
    return;
  }

  let parsedCart: unknown;

  try {
    parsedCart = JSON.parse(rawCart);
  } catch {
    return;
  }

  if (!isValidCart(parsedCart)) {
    return;
  }

  const itemExists = parsedCart.some((item) => item.id === id);

  if (!itemExists) {
    return;
  }

  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!product) {
    return;
  }

  const nextCart = parsedCart.map((item) =>
    item.id === id ? { ...item, quantity } : item,
  );

  const serializedCart = JSON.stringify(nextCart);

  if (serializedCart.length > MAX_CART_COOKIE_SIZE) {
    return;
  }

  cookieStore.set(CART_COOKIE, serializedCart, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });

  revalidatePath("/cart");
}
