
"use client";

import Link from "next/link";
import { login } from "@/app/auth/actions";

export default function OtpLoginForm() {
  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#f4efe6] px-5 py-10 text-[#241f1f]"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 shadow-[0_20px_60px_rgba(122,32,48,0.08)] sm:p-8">
        <Link href="/" className="text-xs font-bold tracking-[0.14em]">
          بارلی گالری
        </Link>

        <h1 className="mt-8 text-3xl font-medium">
          ورود با شماره موبایل
        </h1>

        <form action={login}>
          <label className="mt-8 block text-xs font-semibold">
            شماره موبایل
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              dir="ltr"
              required
              placeholder="09123456789"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-left outline-none focus:border-[#7a2030]"
            />
          </label>

          <label className="mt-5 block text-xs font-semibold">
            رمز عبور
            <input
              name="password"
              type="password"
              required
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>

          <button
            type="submit"
            className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724]"
          >
            ورود به حساب
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#241f1f]/60">
          حساب ندارید؟{" "}
          <Link href="/auth/register" className="font-semibold text-[#7a2030]">
            ثبت‌نام کنید
          </Link>
        </p>
      </div>
    </main>
  );
}
