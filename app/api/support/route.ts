import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";

const MAX_TITLE_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 5000;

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

// دریافت تیکت‌های کاربر
export async function GET() {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "برای مشاهده تیکت‌ها وارد حساب کاربری شوید." },
        { status: 401 },
      );
    }

    const tickets = await prisma.supportTicket.findMany({
      where: { userId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(tickets, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("GET /api/support:", error);

    return NextResponse.json(
      { message: "خطا در دریافت تیکت‌ها." },
      { status: 500 },
    );
  }
}

// ثبت تیکت جدید
export async function POST(request: NextRequest) {
  try {
    const userId = await getUserId();

    if (!userId) {
      return NextResponse.json(
        { message: "برای ثبت تیکت وارد حساب کاربری شوید." },
        { status: 401 },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { message: "فرمت اطلاعات ارسالی معتبر نیست." },
        { status: 400 },
      );
    }

    if (!isValidBody(body)) {
      return NextResponse.json(
        { message: "اطلاعات ارسالی معتبر نیست." },
        { status: 400 },
      );
    }

    const allowedFields = ["title", "message"];

    if (
      Object.keys(body).some(
        (key) => !allowedFields.includes(key),
      )
    ) {
      return NextResponse.json(
        { message: "فیلدهای ارسالی معتبر نیستند." },
        { status: 400 },
      );
    }

    if (
      typeof body.title !== "string" ||
      typeof body.message !== "string"
    ) {
      return NextResponse.json(
        { message: "عنوان و متن پیام باید متنی باشند." },
        { status: 400 },
      );
    }

    const title = body.title.trim();
    const message = body.message.trim();

    if (!title || !message) {
      return NextResponse.json(
        { message: "عنوان و متن پیام الزامی هستند." },
        { status: 400 },
      );
    }

    if (
      title.length > MAX_TITLE_LENGTH ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      return NextResponse.json(
        { message: "طول عنوان یا پیام بیش از حد مجاز است." },
        { status: 400 },
      );
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        userId,
        title,
        status: "pending",
        messages: {
          create: {
            sender: "user",
            message,
          },
        },
      },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json(ticket, {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("POST /api/support:", error);

    return NextResponse.json(
      { message: "خطا در ثبت تیکت." },
      { status: 500 },
    );
  }
  }