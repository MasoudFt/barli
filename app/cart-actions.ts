
"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/src/lib/prisma";

const CART_COOKIE = "spatial_cart";
const MAX_CART_ITEMS = 100;
const MAX_QUANTITY = 99;
const MAX_COOKIE_SIZE = 12_000;
const CART_MAX_AGE = 30 * 24 * 60 * 60;

export type CartItem = {
  id: string;
  name: string;
  code: string;
  price: number;
  image: string;
  quantity: number;
  sizes: string[];
  size?: string;
  clochePrice?: number | null;
  clocheSelected?: boolean;
  discount?: number;
  customDescription?: string;
  measurements?: Record<string, string>;
};

function isValidCart(value: unknown): value is CartItem[] {
  if (!Array.isArray(value) || value.length > MAX_CART_ITEMS) {
    return false;
  }

  return value.every((item) => {
    if (
      typeof item !== "object" ||
      item === null ||
      Array.isArray(item)
    ) {
      return false;
    }

    const cartItem = item as Record<string, unknown>;

    return (
      typeof cartItem.id === "string" &&
      cartItem.id.length > 0 &&
      cartItem.id.length <= 100 &&
      typeof cartItem.quantity === "number" &&
      Number.isSafeInteger(cartItem.quantity) &&
      cartItem.quantity >= 1 &&
      cartItem.quantity <= MAX_QUANTITY
    );
  });
}

function toSafeNumber(value: bigint): number | null {
  if (
    value < BigInt(0) ||
    value > BigInt(Number.MAX_SAFE_INTEGER)
  ) {
    return null;
  }

  return Number(value);
}

async function readCart(): Promise<CartItem[]> {
  const cookieStore = await cookies();
  const rawCart = cookieStore.get(CART_COOKIE)?.value;

  if (!rawCart || rawCart.length > MAX_COOKIE_SIZE) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(rawCart);
    return isValidCart(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function saveCart(cart: CartItem[]) {
  const cookieStore = await cookies();
  const value = JSON.stringify(cart);

  if (value.length > MAX_COOKIE_SIZE) {
    throw new Error("Cart cookie size limit exceeded");
  }

  cookieStore.set(CART_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CART_MAX_AGE,
  });
}

export async function addToCart(formData: FormData) {
  const rawId = formData.get("id");

  if (
    typeof rawId !== "string" ||
    !rawId.trim() ||
    rawId.length > 100
  ) {
    return;
  }

  const id = rawId.trim();

  const product = await prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      code: true,
      price: true,
      image: true,
      sizes: true,
      clochePrice: true,
    },
  });

  if (!product) {
    return;
  }

  const price = toSafeNumber(product.price);
  const clochePrice =
    product.clochePrice === null
      ? null
      : toSafeNumber(product.clochePrice);

  if (
    price === null ||
    (product.clochePrice !== null && clochePrice === null)
  ) {
    throw new Error("Invalid product price");
  }

  const cart = await readCart();
  const found = cart.find((item) => item.id === id);

  if (found) {
    found.quantity = Math.min(
      MAX_QUANTITY,
      found.quantity + 1,
    );
  } else {
    if (cart.length >= MAX_CART_ITEMS) {
      redirect("/cart?error=limit");
    }

    cart.push({
      id: product.id,
      name: product.name,
      code: product.code,
      price,
      image: product.image,
      quantity: 1,
      sizes: product.sizes,
      clochePrice,
      clocheSelected: false,
      discount: 0,
    });
  }

  await saveCart(cart);

  redirect("/cart");
}

export async function removeFromCart(formData: FormData) {
  const rawId = formData.get("id");

  if (
    typeof rawId !== "string" ||
    !rawId.trim() ||
    rawId.length > 100
  ) {
    redirect("/cart");
  }

  const id = rawId.trim();
  const cart = await readCart();

  await saveCart(cart.filter((item) => item.id !== id));

  redirect("/cart");
}
