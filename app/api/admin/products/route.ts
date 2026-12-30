
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/src/generated/prisma/client";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";
import { validateProductInput } from "@/lib/product-validation";
import { prisma } from "@/src/lib/prisma";

async function isAdmin() {
  const cookieStore = await cookies();
  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "دسترسی غیرمجاز" },
      { status: 401 },
    );
  }

  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "فرمت اطلاعات ارسالی معتبر نیست." },
        { status: 400 },
      );
    }

    if (
      body === null ||
      typeof body !== "object" ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { error: "اطلاعات محصول معتبر نیست." },
        { status: 400 },
      );
    }

    const validated = validateProductInput(
      body as Record<string, unknown>,
    );

    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: 400 },
      );
    }

    const existingCode = await prisma.product.findUnique({
      where: { code: validated.data.code },
      select: { id: true },
    });

    if (existingCode) {
      return NextResponse.json(
        { error: "کد کالا تکراری است" },
        { status: 409 },
      );
    }

    const existingSlug = await prisma.product.findUnique({
      where: { slug: validated.data.slug },
      select: { id: true },
    });

    if (existingSlug) {
      return NextResponse.json(
        { error: "نامک محصول تکراری است" },
        { status: 409 },
      );
    }

    const product = await prisma.product.create({
      data: validated.data,
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "کد کالا یا نامک محصول تکراری است" },
        { status: 409 },
      );
    }

    console.error("Product create failed:", error);

    return NextResponse.json(
      { error: "ثبت محصول ناموفق بود" },
      { status: 500 },
    );
  }
}
