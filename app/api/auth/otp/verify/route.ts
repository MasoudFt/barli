import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/src/lib/prisma";
import { createUserToken, USER_COOKIE } from "@/lib/auth";
import { normalizeIranianMobile, verifyOtp } from "@/lib/otp-store";

export async function POST(request: NextRequest) {
  try {
    if (
      process.env.NODE_ENV === "production" &&
      (!process.env.SMS_API_URL || !process.env.SMS_API_TOKEN)
    ) {
      return NextResponse.json(
        { error: "ورود آزمایشی در این محیط فعال نیست" },
        { status: 403 },
      );
    }

    const body = (await request.json()) as { phone?: unknown; code?: unknown };
    const phone = normalizeIranianMobile(
      typeof body.phone === "string" ? body.phone : "",
    );
    const code = typeof body.code === "string" ? body.code.trim() : "";

    if (!phone) {
      return NextResponse.json(
        { error: "شماره موبایل معتبر نیست" },
        { status: 400 },
      );
    }
    if (!/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: "کد تأیید باید ۶ رقم باشد" },
        { status: 400 },
      );
    }

  const verified = await verifyOtp(phone, code);
    if (!verified.ok) {
      const messages = {
        code_not_found: "ابتدا درخواست کد جدید کنید",
        expired: "کد منقضی شده است",
        attempts: "تعداد تلاش‌های نامعتبر تمام شده است",
        invalid: "کد واردشده اشتباه است",
      };
      return NextResponse.json(
        {
          error: messages[verified.reason],
          ...(verified.reason === "invalid"
            ? { remaining: verified.remaining }
            : {}),
        },
        { status: 400 },
      );
    }

    let user = await prisma.user.findFirst({ where: { phone } });
    if (!user) {
      const syntheticEmail = `otp-${phone}@local.invalid`;
      user = await prisma.user.create({
        data: {
          name: "کاربر موبایل",
          phone,
          email: syntheticEmail,
          password: "otp-only",
        },
      });
    }

    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, phone: user.phone },
    });
    response.cookies.set(USER_COOKIE, createUserToken(user.id), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    return response;
  } catch (error) {
    console.error("OTP verify failed:", error);
    return NextResponse.json({ error: "تأیید کد ناموفق بود" }, { status: 500 });
  }
}
