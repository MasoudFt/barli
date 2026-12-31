"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";

const CART_COOKIE = "spatial_cart";

const MAX_CART_ITEMS = 100;
const MAX_CART_COOKIE_SIZE = 12_000;
const MAX_QUANTITY = 99;
const MAX_ID_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_MEASUREMENTS_LENGTH = 2000;
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const ZERO = BigInt(0);

type CartItem = {
  id: string;
  quantity: number;
  size?: string;
  customDescription?: string;
  clocheSelected?: boolean;
};

function isValidCart(value: unknown): value is CartItem[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.length <= MAX_CART_ITEMS &&
    value.every(
      (item) =>
        item !== null &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.id === "string" &&
        item.id.length > 0 &&
        item.id.length <= MAX_ID_LENGTH &&
        Number.isSafeInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= MAX_QUANTITY &&
        (item.size === undefined || typeof item.size === "string") &&
        (item.customDescription === undefined ||
          typeof item.customDescription === "string") &&
        (item.clocheSelected === undefined ||
          typeof item.clocheSelected === "boolean"),
    )
  );
}

function parseMeasurement(
  value: FormDataEntryValue | null,
): string | null {
  if (value === null) return "";

  if (typeof value !== "string") return null;

  const normalized = value.trim();

  if (!normalized) return "";

  const number = Number(normalized);

  if (!Number.isFinite(number) || number <= 0 || number > 300) {
    return null;
  }

  return normalized;
}

function parseOtherMeasurements(
  value: FormDataEntryValue | null,
): string | null {
  if (value === null) return "";

  if (typeof value !== "string") return null;

  const normalized = value.trim();

  if (normalized.length > MAX_MEASUREMENTS_LENGTH) {
    return null;
  }

  return normalized;
}

export async function checkoutCart(formData: FormData) {
  const cookieStore = await cookies();

  // احراز هویت کاربر
  const userId = verifyUserToken(
    cookieStore.get(USER_COOKIE)?.value,
  );

  if (!userId) {
    redirect("/auth/login?next=/cart");
  }

  // دریافت و اعتبارسنجی سبد خرید
  const rawCart = cookieStore.get(CART_COOKIE)?.value || "[]";

  if (rawCart.length > MAX_CART_COOKIE_SIZE) {
    redirect("/cart");
  }

  let parsedCart: unknown;

  try {
    parsedCart = JSON.parse(rawCart);
  } catch {
    redirect("/cart");
  }

  if (!isValidCart(parsedCart)) {
    redirect("/cart");
  }

  const cart = parsedCart;

  const ids = [...new Set(cart.map((item) => item.id))];

  // دریافت اطلاعات محصولات از دیتابیس
  const products = await prisma.product.findMany({
    where: {
      id: { in: ids },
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
  });

  if (products.length !== ids.length) {
    redirect("/cart");
  }

  const productMap = new Map(
    products.map((product) => [product.id, product]),
  );

  // اعتبارسنجی اندازه‌های ثبت‌شده
  const measurements = {
    height: parseMeasurement(formData.get("height")),
    chest: parseMeasurement(formData.get("chest")),
    waist: parseMeasurement(formData.get("waist")),
    hips: parseMeasurement(formData.get("hips")),
    other: parseOtherMeasurements(
      formData.get("otherMeasurements"),
    ),
  };

  if (
    measurements.height === null ||
    measurements.chest === null ||
    measurements.waist === null ||
    measurements.hips === null ||
    measurements.other === null
  ) {
    redirect("/cart");
  }

  // ساخت اقلام سفارش با اطلاعات معتبر دیتابیس
  const orderItems: Array<{
    id: string;
    name: string;
    code: string;
    price: number;
    image: string;
    quantity: number;
    size: string;
    clocheSelected: boolean;
    clochePrice: number;
    discount: number;
    customDescription: string;
    measurements: typeof measurements;
  }> = [];

  let total = ZERO;

  for (const item of cart) {
    const product = productMap.get(item.id);

    if (!product) {
      redirect("/cart");
    }

    const size = item.size ?? "";
    const customDescription = item.customDescription ?? "";

    if (
      size.length > 50 ||
      (size && !product.sizes.includes(size)) ||
      customDescription.length > MAX_DESCRIPTION_LENGTH
    ) {
      redirect("/cart");
    }

    const clocheSelected =
      item.clocheSelected === true &&
      product.hasCloche &&
      product.clochePrice !== null;

    const price = product.price;
    const clochePrice = product.clochePrice ?? ZERO;

    // جلوگیری از قیمت نامعتبر یا خارج از محدوده امن Number
    if (
      price < ZERO ||
      clochePrice < ZERO ||
      price > MAX_SAFE_BIGINT ||
      clochePrice > MAX_SAFE_BIGINT
    ) {
      redirect("/cart");
    }

    const quantity = item.quantity;

    // محاسبه دقیق مبلغ هر ردیف با BigInt
    const lineTotal =
      (price + (clocheSelected ? clochePrice : ZERO)) *
      BigInt(quantity);

    if (lineTotal > MAX_SAFE_BIGINT) {
      redirect("/cart");
    }

    total += lineTotal;

    orderItems.push({
      id: product.id,
      name: product.name,
      code: product.code,
      price: Number(price),
      image: product.image,
      quantity,
      size,
      clocheSelected,
      clochePrice: Number(clochePrice),
      discount: 0,
      customDescription,
      measurements,
    });
  }

  if (orderItems.length === 0 || total < ZERO) {
    redirect("/cart");
  }

  // ثبت سفارش
  await prisma.transaction.create({
    data: {
      userId,
      products: orderItems,
      total,
      status: "pending",
    },
  });

  // پاک کردن سبد خرید پس از ثبت موفق سفارش
  cookieStore.delete(CART_COOKIE);

  redirect("/dashboard/orders");
}