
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

function isValidBody(body: unknown): body is Record<string, unknown> {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body)
  );
}

function isPrismaError(error: unknown, code: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code
  );
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "دسترسی غیرمجاز" },
      { status: 401 },
    );
  }

  try {
    const { id } = await context.params;

    if (!id || id.length > 100) {
      return NextResponse.json(
        { error: "شناسه محصول معتبر نیست." },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({
      where: { id },
      select: { id: true, image: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "فرمت اطلاعات ارسالی معتبر نیست." },
        { status: 400 },
      );
    }

    if (!isValidBody(body)) {
      return NextResponse.json(
        { error: "اطلاعات محصول معتبر نیست." },
        { status: 400 },
      );
    }

    const validated = validateProductInput(body, existing.image);

    if (!validated.ok) {
      return NextResponse.json(
        { error: validated.error },
        { status: 400 },
      );
    }

    const duplicateCode = await prisma.product.findFirst({
      where: {
        code: validated.data.code,
        NOT: { id },
      },
      select: { id: true },
    });

    if (duplicateCode) {
      return NextResponse.json(
        { error: "کد کالا تکراری است" },
        { status: 409 },
      );
    }

    const duplicateSlug = await prisma.product.findFirst({
      where: {
        slug: validated.data.slug,
        NOT: { id },
      },
      select: { id: true },
    });

    if (duplicateSlug) {
      return NextResponse.json(
        { error: "نامک محصول تکراری است" },
        { status: 409 },
      );
    }

    const product = await prisma.product.update({
      where: { id },
      data: validated.data,
    });

    return NextResponse.json({ product });
  } catch (error) {
    if (isPrismaError(error, "P2002")) {
      return NextResponse.json(
        { error: "کد کالا یا نامک محصول تکراری است" },
        { status: 409 },
      );
    }

    if (isPrismaError(error, "P2025")) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 },
      );
    }

    console.error("Product update failed:", error);

    return NextResponse.json(
      { error: "ویرایش محصول ناموفق بود" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "دسترسی غیرمجاز" },
      { status: 401 },
    );
  }

  try {
    const { id } = await context.params;

    if (!id || id.length > 100) {
      return NextResponse.json(
        { error: "شناسه محصول معتبر نیست." },
        { status: 400 },
      );
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (isPrismaError(error, "P2025")) {
      return NextResponse.json(
        { error: "محصول یافت نشد" },
        { status: 404 },
      );
    }

    console.error("Product delete failed:", error);

    return NextResponse.json(
      { error: "حذف محصول ناموفق بود" },
      { status: 500 },
    );
  }
}
