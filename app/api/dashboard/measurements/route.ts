import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
import { prisma } from "@/src/lib/prisma";

const MAX_OTHER_LENGTH = 2000;

async function getUserId() {
  const cookieStore = await cookies();

  return verifyUserToken(
    cookieStore.get(USER_COOKIE)?.value,
  );
}

function isValidBody(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function parseMeasurement(
  value: unknown,
): number | null | undefined {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (
    typeof value !== "number" &&
    typeof value !== "string"
  ) {
    return undefined;
  }

  if (typeof value === "string" && !value.trim()) {
    return null;
  }

  const numberValue =
    typeof value === "number"
      ? value
      : Number(value);

  if (
    !Number.isFinite(numberValue) ||
    numberValue <= 0 ||
    numberValue > 300
  ) {
    return undefined;
  }

  return numberValue;
}

// دریافت اندازه‌های بدن کاربر
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید" },
        { status: 401 },
      );
    }

    const measurement = await prisma.measurement.findUnique({
      where: { userId },
    });

    return NextResponse.json({ measurement });
  } catch (error) {
    console.error("Get measurements failed:", error);

    return NextResponse.json(
      { error: "دریافت اندازه‌ها ناموفق بود" },
      { status: 500 },
    );
  }
}

// ثبت یا ویرایش اندازه‌های بدن کاربر
export async function PUT(request: NextRequest) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "ابتدا وارد حساب کاربری شوید" },
        { status: 401 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "فرمت اطلاعات ارسالی معتبر نیست" },
        { status: 400 },
      );
    }

    if (!isValidBody(body)) {
      return NextResponse.json(
        { error: "اطلاعات ارسالی معتبر نیست" },
        { status: 400 },
      );
    }

    const allowedFields = [
      "height",
      "chest",
      "waist",
      "hips",
      "other",
    ];

    if (
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      )
    ) {
      return NextResponse.json(
        { error: "فیلدهای ارسالی معتبر نیستند" },
        { status: 400 },
      );
    }

    const height = parseMeasurement(body.height);
    const chest = parseMeasurement(body.chest);
    const waist = parseMeasurement(body.waist);
    const hips = parseMeasurement(body.hips);

    if (
      height === undefined ||
      chest === undefined ||
      waist === undefined ||
      hips === undefined
    ) {
      return NextResponse.json(
        {
          error:
            "اندازه‌ها باید عددی مثبت و حداکثر ۳۰۰ باشند",
        },
        { status: 400 },
      );
    }

    if (
      body.other !== undefined &&
      typeof body.other !== "string"
    ) {
      return NextResponse.json(
        { error: "توضیحات تکمیلی معتبر نیست" },
        { status: 400 },
      );
    }

    const other =
      typeof body.other === "string"
        ? body.other.trim()
        : "";

    if (other.length > MAX_OTHER_LENGTH) {
      return NextResponse.json(
        {
          error:
            "توضیحات نباید بیشتر از ۲۰۰۰ کاراکتر باشد",
        },
        { status: 400 },
      );
    }

    const measurement = await prisma.measurement.upsert({
      where: { userId },

      create: {
        userId,
        height,
        chest,
        waist,
        hips,
        other,
      },

      update: {
        height,
        chest,
        waist,
        hips,
        other,
      },
    });

    return NextResponse.json({
      success: true,
      message: "اندازه‌های بدن با موفقیت ذخیره شد",
      measurement,
    });
  } catch (error) {
    console.error("Save measurements failed:", error);

    return NextResponse.json(
      { error: "ذخیره اندازه‌ها ناموفق بود" },
      { status: 500 },
    );
  }
}