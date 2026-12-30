
import { NextRequest, NextResponse } from "next/server";
import { getOtpProvider } from "@/lib/otp-provider";
import {
  createOtp,
  normalizeIranianMobile,
  clearOtp,
} from "@/lib/otp-store";

export async function POST(request: NextRequest) {
  let phoneForCleanup: string | null = null;

  try {
    const body = (await request.json()) as { phone?: unknown };

    const phone = normalizeIranianMobile(
      typeof body.phone === "string" ? body.phone : "",
    );

    if (!phone) {
      return NextResponse.json(
        { error: "شماره موبایل معتبر نیست" },
        { status: 400 },
      );
    }

    if (
      process.env.NODE_ENV === "production" &&
      (!process.env.SMS_API_URL || !process.env.SMS_API_TOKEN)
    ) {
      return NextResponse.json(
        { error: "ارسال کد در این محیط فعال نیست" },
        { status: 503 },
      );
    }

    const challenge = await createOtp(phone);

    if (!challenge.ok) {
      return NextResponse.json(
        {
          error: "لطفاً کمی صبر کنید",
          retryAfter: challenge.retryAfter,
        },
        { status: 429 },
      );
    }

    phoneForCleanup = phone;

    await getOtpProvider().send(phone, challenge.code);

    phoneForCleanup = null;

    return NextResponse.json({
      success: true,
      expiresIn: 300,
      ...(process.env.NODE_ENV === "development"
        ? { devCode: challenge.code }
        : {}),
    });
  } catch (error) {
    if (phoneForCleanup) {
      try {
        await clearOtp(phoneForCleanup);
      } catch (cleanupError) {
        console.error("OTP cleanup failed:", cleanupError);
      }
    }

    console.error("OTP request failed:", error);

    return NextResponse.json(
      { error: "خطا در ارسال کد" },
      { status: 500 },
    );
  }
}
