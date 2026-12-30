
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

const CART_COOKIE = "spatial_cart";
const MAX_CART_ITEMS = 100;
const MAX_CART_COOKIE_SIZE = 12_000;
const MAX_QUANTITY = 99;
const MAX_DESCRIPTION_LENGTH = 1000;

type CartItem = {
  id: string;
  quantity: number;
  [key: string]: unknown;
};

function isValidCart(value: unknown): value is CartItem[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_CART_ITEMS &&
    value.every(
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
    )
  );
}

export async function POST(request: NextRequest) {
  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "اطلاعات نامعتبر است" },
        { status: 400 },
      );
    }

    if (
      body === null ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات نامعتبر است" },
        { status: 400 },
      );
    }

    const {
      id,
      size,
      clocheSelected: requestedClocheSelected,
      customDescription,
    } = body as {
      id?: unknown;
      size?: unknown;
      clocheSelected?: unknown;
      customDescription?: unknown;
    };

    if (
      typeof id !== "string" ||
      !id.trim() ||
      id.length > 100 ||
      (size !== undefined && typeof size !== "string") ||
      (requestedClocheSelected !== undefined &&
        typeof requestedClocheSelected !== "boolean") ||
      (customDescription !== undefined &&
        typeof customDescription !== "string")
    ) {
      return NextResponse.json(
        { error: "اطلاعات نامعتبر است" },
        { status: 400 },
      );
    }

    const normalizedSize = size ?? "";
    const normalizedDescription = customDescription ?? "";

    if (
      normalizedSize.length > 50 ||
      normalizedDescription.length > MAX_DESCRIPTION_LENGTH
    ) {
      return NextResponse.json(
        { error: "طول اطلاعات واردشده بیش از حد مجاز است" },
        { status: 400 },
      );
    }

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        sizes: true,
        hasCloche: true,
        clochePrice: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 },
      );
    }

    if (
      normalizedSize &&
      !product.sizes.includes(normalizedSize)
    ) {
      return NextResponse.json(
        { error: "سایز انتخاب‌شده معتبر نیست" },
        { status: 400 },
      );
    }

    const clocheSelected =
      requestedClocheSelected === true &&
      product.hasCloche &&
      product.clochePrice !== null;

    const cookieStore = await cookies();
    const rawCart = cookieStore.get(CART_COOKIE)?.value || "[]";

    if (rawCart.length > MAX_CART_COOKIE_SIZE) {
      return NextResponse.json(
        { error: "سبد خرید نامعتبر است" },
        { status: 400 },
      );
    }

    let parsedCart: unknown;

    try {
      parsedCart = JSON.parse(rawCart);
    } catch {
      return NextResponse.json(
        { error: "سبد خرید نامعتبر است" },
        { status: 400 },
      );
    }

    if (!isValidCart(parsedCart)) {
      return NextResponse.json(
        { error: "سبد خرید نامعتبر است" },
        { status: 400 },
      );
    }

    const itemExists = parsedCart.some((item) => item.id === id);

    if (!itemExists) {
      return NextResponse.json(
        { error: "محصول در سبد خرید وجود ندارد" },
        { status: 404 },
      );
    }

    const updatedCart = parsedCart.map((item) =>
      item.id === id
        ? {
            ...item,
            size: normalizedSize,
            clocheSelected,
            customDescription: normalizedDescription,
          }
        : item,
    );

    cookieStore.set(
      CART_COOKIE,
      JSON.stringify(updatedCart),
      {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 86400,
      },
    );

    return NextResponse.json({
      success: true,
      size: normalizedSize,
      clocheSelected,
      clochePrice: clocheSelected
        ? product.clochePrice
        : null,
    });
  } catch (error) {
    console.error("Cart options update failed:", error);

    return NextResponse.json(
      { error: "ذخیره گزینه‌های محصول ناموفق بود" },
      { status: 500 },
    );
  }
}
