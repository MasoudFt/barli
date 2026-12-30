
import { timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, createAdminToken } from "@/lib/admin-auth";

const SESSION_DURATION = 8 * 60 * 60;

function safeCompare(value: string, expected: string): boolean {
  const valueBuffer = Buffer.from(value, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (valueBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(valueBuffer, expectedBuffer);
}


function createLoginResponse(
  request: NextRequest,
  email: string,
  browserForm: boolean,
) {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    .trim();

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    .trim();

  const publicOrigin = forwardedHost
    ? `${forwardedProto || "https"}://${forwardedHost}`
    : new URL(request.url).origin;

  const response = browserForm
    ? NextResponse.redirect(new URL("/admin", publicOrigin), 303)
    : NextResponse.json({ success: true });

  response.cookies.set(ADMIN_COOKIE, createAdminToken(email), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
    expires: new Date(Date.now() + SESSION_DURATION * 1000),
  });

  return response;
}


export async function POST(request: NextRequest) {
  try {
    const browserForm =
      request.headers.get("accept")?.includes("text/html") ?? false;

    // تشخیص آدرس عمومی سایت پشت Proxy
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      .trim();

    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim();

    const requestOrigin = forwardedHost
      ? `${forwardedProto || "https"}://${forwardedHost}`
      : new URL(request.url).origin;

    const origin = request.headers.get("origin");
    const fetchSite = request.headers.get("sec-fetch-site");

    console.log("ADMIN LOGIN ORIGIN CHECK:", {
      origin,
      requestOrigin,
      fetchSite,
      forwardedHost,
      forwardedProto,
    });

    // جلوگیری از درخواست Cross-Origin
    if (origin && origin !== requestOrigin) {
      return NextResponse.json(
        { error: "درخواست غیرمجاز است" },
        { status: 403 },
      );
    }

    if (fetchSite === "cross-site") {
      return NextResponse.json(
        { error: "درخواست غیرمجاز است" },
        { status: 403 },
      );
    }

    const formData = await request.formData();

    const rawEmail = formData.get("email");
    const rawPassword = formData.get("password");

    if (
      typeof rawEmail !== "string" ||
      typeof rawPassword !== "string"
    ) {
      return NextResponse.json(
        { error: "اطلاعات ورود نامعتبر است" },
        { status: 400 },
      );
    }

    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword;

    if (
      email.length === 0 ||
      email.length > 254 ||
      password.length === 0 ||
      password.length > 1024
    ) {
      return NextResponse.json(
        { error: "اطلاعات ورود نامعتبر است" },
        { status: 400 },
      );
    }

    const adminEmail = (process.env.ADMIN_EMAIL || "")
      .trim()
      .toLowerCase();

    const adminPassword = process.env.ADMIN_PASSWORD || "";
    const authSecret = process.env.AUTH_SECRET?.trim();

    if (
      !adminEmail ||
      !adminPassword ||
      !authSecret ||
      authSecret.length < 32
    ) {
      console.error("Admin login configuration is incomplete.");

      return NextResponse.json(
        { error: "پیکربندی ورود مدیر کامل نیست" },
        { status: 500 },
      );
    }

    const validEmail = safeCompare(email, adminEmail);
    const validPassword = safeCompare(password, adminPassword);

    if (!validEmail || !validPassword) {
      if (browserForm) {
        return NextResponse.redirect(
          new URL("/admin/login?error=invalid", requestOrigin),
          303,
        );
      }

      return NextResponse.json(
        { error: "ایمیل یا رمز عبور اشتباه است" },
        { status: 401 },
      );
    }

    return createLoginResponse(request, adminEmail, browserForm);
  } catch (error) {
    console.error("Admin login failed:", error);

    return NextResponse.json(
      { error: "خطای سرور" },
      { status: 500 },
    );
  }
}

