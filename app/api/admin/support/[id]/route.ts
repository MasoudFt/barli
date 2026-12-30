import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";

type Context = {
  params: Promise<{ id: string }>;
};

const MAX_ID_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 5000;

const ALLOWED_STATUSES = [
  "pending",
  "in_progress",
  "answered",
] as const;

type TicketStatus = (typeof ALLOWED_STATUSES)[number];

function isValidBody(
  value: unknown,
): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

export async function PATCH(
  request: NextRequest,
  context: Context,
) {
  try {
    // احراز هویت ادمین
    const cookieStore = await cookies();

    const isAdmin = verifyAdminToken(
      cookieStore.get(ADMIN_COOKIE)?.value,
    );

    if (!isAdmin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 },
      );
    }

    // اعتبارسنجی شناسه تیکت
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

    // دریافت و اعتبارسنجی JSON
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

    const allowedFields = ["message", "status"];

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

    // اعتبارسنجی پاسخ
    if (
      body.message !== undefined &&
      typeof body.message !== "string"
    ) {
      return NextResponse.json(
        { message: "متن پاسخ معتبر نیست." },
        { status: 400 },
      );
    }

    const message =
      typeof body.message === "string"
        ? body.message.trim()
        : "";

    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        {
          message:
            "متن پاسخ نباید بیشتر از ۵۰۰۰ کاراکتر باشد.",
        },
        { status: 400 },
      );
    }

    // اعتبارسنجی وضعیت
    let status: TicketStatus | undefined;

    if (body.status !== undefined) {
      if (
        typeof body.status !== "string" ||
        !ALLOWED_STATUSES.includes(
          body.status as TicketStatus,
        )
      ) {
        return NextResponse.json(
          { message: "وضعیت انتخاب‌شده معتبر نیست." },
          { status: 400 },
        );
      }

      status = body.status as TicketStatus;
    }

    if (!message && !status) {
      return NextResponse.json(
        { message: "پاسخ یا وضعیت جدید را مشخص کنید." },
        { status: 400 },
      );
    }

    // بررسی وجود تیکت
    const ticket = await prisma.supportTicket.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!ticket) {
      return NextResponse.json(
        { message: "تیکت موردنظر پیدا نشد." },
        { status: 404 },
      );
    }

    // ثبت پاسخ و تغییر وضعیت در یک تراکنش
    const updatedTicket = await prisma.$transaction(
      async (tx) => {
        if (message) {
          await tx.supportMessage.create({
            data: {
              ticketId: ticket.id,
              sender: "admin",
              message,
            },
          });
        }

        return tx.supportTicket.update({
          where: { id: ticket.id },

          data: {
            ...(status ? { status } : {}),
            ...(message && !status
              ? { status: "answered" }
              : {}),
          },

          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },

            messages: {
              select: {
                id: true,
                ticketId: true,
                sender: true,
                message: true,
                createdAt: true,
              },
              orderBy: {
                createdAt: "asc",
              },
            },
          },
        });
      },
    );

    return NextResponse.json(updatedTicket, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("PATCH admin support:", error);

    return NextResponse.json(
      { message: "خطا در به‌روزرسانی تیکت." },
      { status: 500 },
    );
  }
  }