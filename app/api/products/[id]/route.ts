import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

const MAX_ID_LENGTH = 100;
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);
const ZERO = BigInt(0);

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;

    if (
      typeof id !== "string" ||
      id.length === 0 ||
      id.length > MAX_ID_LENGTH
    ) {
      return NextResponse.json(
        { error: "شناسه محصول معتبر نیست" },
        { status: 400 },
      );
    }

    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
        slug: true,
        description: true,
        category: true,
        material: true,
        customFabric: true,
        hasCloche: true,
        clochePrice: true,
        customDescription: true,
        customMeasurements: true,
        colour: true,
        sizes: true,
        price: true,
        image: true,
        order: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 },
      );
    }

    if (
      product.price < ZERO ||
      product.price > MAX_SAFE_BIGINT ||
      (product.clochePrice !== null &&
        (product.clochePrice < ZERO ||
          product.clochePrice > MAX_SAFE_BIGINT))
    ) {
      console.error("Invalid product price:", product.id);

      return NextResponse.json(
        { error: "اطلاعات قیمت محصول معتبر نیست" },
        { status: 500 },
      );
    }

    const serializedProduct = {
      ...product,
      price: Number(product.price),
      clochePrice:
        product.clochePrice === null
          ? null
          : Number(product.clochePrice),
    };

    return NextResponse.json(
      { product: serializedProduct },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Product detail failed:", error);

    return NextResponse.json(
      { error: "دریافت محصول ناموفق بود" },
      { status: 500 },
    );
  }
}