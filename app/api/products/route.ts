import { NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";

const MAX_PRODUCTS = 100;
const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      take: MAX_PRODUCTS,
      orderBy: [
        { order: "asc" },
        { createdAt: "desc" },
      ],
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

    const serializedProducts = products.map((product) => {
      if (
        product.price < BigInt(0) ||
        product.price > MAX_SAFE_BIGINT ||
        (product.clochePrice !== null &&
          (product.clochePrice < BigInt(0) ||
            product.clochePrice > MAX_SAFE_BIGINT))
      ) {
        throw new Error(
          `Invalid product price: ${product.id}`,
        );
      }

      return {
        ...product,
        price: Number(product.price),
        clochePrice:
          product.clochePrice === null
            ? null
            : Number(product.clochePrice),
      };
    });

    return NextResponse.json(
      { products: serializedProducts },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Product list failed:", error);

    return NextResponse.json(
      { error: "دریافت محصولات ناموفق بود" },
      { status: 500 },
    );
  }
}