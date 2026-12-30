import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";

type Context = {
  params: Promise<{ id: string }>;
};

const MAX_ID_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 5000;

function isValidBody(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export async function POST(
  request: NextRequest,
  context: Context,
) {
  try {
    const cookieStore = await cookies();

    const userId = verifyUserToken(
      cookieStore.get(USER_COOKIE)?.value,
    );

    if (!userId) {
      return NextResponse.json(
        { message: "ابتدا وارد حساب کاربری شوید." },
        { status: 401 },
      );
    }

    const { id } = await context.params;

    if (
      typeof id !== "string" ||
      !id.trim() ||
      id.length > MAX_ID_LENGTH
    ) {
      return NextResponse.json(
        { message: "شناسه تیکت معتبر نیست." },
        { status: 400 },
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

    if (
      Object.keys(body).some((key) => key !== "message")
    ) {
      return NextResponse.json(
        { message: "فیلدهای ارسالی معتبر نیستند." },
        { status: 400 },
      );
    }

    if (typeof body.message !== "string") {
      return NextResponse.json(
        { message: "متن پیام باید متنی باشد." },
        { status: 400 },
      );
    }

    const message = body.message.trim();

    if (
      !message ||
      message.length > MAX_MESSAGE_LENGTH
    ) {
      return NextResponse.json(
        {
          message:
            "متن پیام الزامی است و نباید بیشتر از ۵۰۰۰ کاراکتر باشد.",
        },
        { status: 400 },
      );
    }

    const ticket = await prisma.supportTicket.findFirst({
      where: {
        id,
        userId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { message: "تیکت موردنظر پیدا نشد." },
        { status: 404 },
      );
    }

    // در صورت بسته بودن تیکت، امکان ارسال پیام وجود ندارد.
    if (ticket.status === "closed") {
      return NextResponse.json(
        { message: "این تیکت بسته شده است و امکان ارسال پیام ندارد." },
        { status: 409 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const newMessage = await tx.supportMessage.create({
        data: {
          ticketId: ticket.id,
          sender: "user",
          message,
        },
      });

      await tx.supportTicket.update({
        where: {
          id: ticket.id,
        },
        data: {
          status: "pending",
          updatedAt: new Date(),
        },
      });

      return newMessage;
    });

    return NextResponse.json(result, {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("POST support message:", error);

    return NextResponse.json(
      { message: "خطا در ارسال پیام." },
      { status: 500 },
    );
  }
}