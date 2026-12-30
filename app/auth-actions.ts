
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
  const email = getStringField(formData, "email")?.toLowerCase();
  const phone = getStringField(formData, "phone");
  const address = getStringField(formData, "address");
  const password = getStringField(formData, "password");

  if (
    name === null ||
    email === undefined ||
    phone === null ||
    address === null ||
    password === null
  ) {
    redirect("/auth/register?error=invalid");
  }

  if (
    !name ||
    name.length > 100 ||
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    phone.length > 30 ||
    address.length > 500
  ) {
    redirect("/auth/register?error=invalid");
  }

  if (password.length < 8 || password.length > 1024) {
    redirect("/auth/register?error=weak");
  }

  try {
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      redirect("/auth/register?error=exists");
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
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
  const email = getStringField(formData, "email")?.toLowerCase();
  const password = getStringField(formData, "password");

  if (
    !email ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    password.length > 1024
  ) {
    redirect("/auth/login?error=invalid");
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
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
  const phone = getStringField(formData, "phone");
  const address = getStringField(formData, "address");

  if (
    name === null ||
    phone === null ||
    address === null ||
    !name ||
    name.length > 100 ||
    phone.length > 30 ||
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

    console.error("Profile update failed:", error);
    redirect("/dashboard?error=server");
  }
}
