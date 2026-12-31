
"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import {
  createUserToken,
  hashPassword,
  USER_COOKIE,
  verifyPassword,
  verifyUserToken,
} from "@/lib/auth";

const SESSION_DURATION = 7 * 24 * 60 * 60;

function getStringField(formData: FormData, key: string): string | null {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : null;
}

function getPasswordField(formData: FormData): string | null {
  const value = formData.get("password");
  return typeof value === "string" ? value : null;
}

function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, "");

  if (digits.startsWith("0098")) return `0${digits.slice(4)}`;
  if (digits.startsWith("98")) return `0${digits.slice(2)}`;
  if (digits.startsWith("9") && digits.length === 10) return `0${digits}`;

  return digits;
}

function isValidPhone(phone: string): boolean {
  return /^09\d{9}$/.test(phone);
}

function isPrismaError(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error
  );
}

async function setUserSession(userId: string) {
  const cookieStore = await cookies();

  cookieStore.set(USER_COOKIE, createUserToken(userId), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION,
    expires: new Date(Date.now() + SESSION_DURATION * 1000),
  });
}

export async function register(formData: FormData) {
  const name = getStringField(formData, "name");
  const phoneValue = getStringField(formData, "phone");
  const address = getStringField(formData, "address") ?? "";
  const password = getPasswordField(formData);

  const phone = phoneValue ? normalizePhone(phoneValue) : "";

  if (
    !name ||
    name.length > 100 ||
    !isValidPhone(phone) ||
    !password ||
    password.length < 8 ||
    password.length > 1024 ||
    address.length > 500
  ) {
    redirect("/auth/register?error=invalid");
  }

  try {
    const user = await prisma.user.create({
      data: {
        name,
        phone,
        address,
        password: hashPassword(password),
      },
      select: { id: true },
    });

    await setUserSession(user.id);
    redirect("/dashboard");
  } catch (error) {
    if (isRedirectError(error)) throw error;

    if (isPrismaError(error, "P2002")) {
      redirect("/auth/register?error=exists");
    }

    console.error("Registration failed:", error);
    redirect("/auth/register?error=server");
  }
}

export async function login(formData: FormData) {
  const phoneValue = getStringField(formData, "phone");
  const password = getPasswordField(formData);

  const phone = phoneValue ? normalizePhone(phoneValue) : "";

  if (
    !isValidPhone(phone) ||
    !password ||
    password.length > 1024
  ) {
    redirect("/auth/login?error=invalid");
  }

  try {
    const user = await prisma.user.findUnique({
      where: { phone },
      select: {
        id: true,
        password: true,
      },
    });

    if (!user || !verifyPassword(password, user.password)) {
      redirect("/auth/login?error=invalid");
    }

    await setUserSession(user.id);
    redirect("/dashboard");
  } catch (error) {
    if (isRedirectError(error)) throw error;

    console.error("Login failed:", error);
    redirect("/auth/login?error=server");
  }
}

export async function logoutUser() {
  const cookieStore = await cookies();

  cookieStore.set(USER_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  redirect("/");
}

export async function updateProfile(formData: FormData) {
  const cookieStore = await cookies();
  const userId = verifyUserToken(
    cookieStore.get(USER_COOKIE)?.value,
  );

  if (!userId) {
    redirect("/auth/login");
  }

  const name = getStringField(formData, "name");
  const phoneValue = getStringField(formData, "phone");
  const address = getStringField(formData, "address");

  const phone = phoneValue ? normalizePhone(phoneValue) : "";

  if (
    name === null ||
    address === null ||
    !name ||
    name.length > 100 ||
    !isValidPhone(phone) ||
    address.length > 500
  ) {
    redirect("/dashboard?error=invalid");
  }

  try {
    await prisma.user.update({
      where: { id: userId },
      data: {
        name,
        phone,
        address,
      },
    });

    revalidatePath("/dashboard");
    redirect("/dashboard?updated=1");
  } catch (error) {
    if (isRedirectError(error)) throw error;

    if (isPrismaError(error, "P2025")) {
      redirect("/auth/login");
    }

    if (isPrismaError(error, "P2002")) {
      redirect("/dashboard?error=phone-exists");
    }

    console.error("Profile update failed:", error);
    redirect("/dashboard?error=server");
  }
}
