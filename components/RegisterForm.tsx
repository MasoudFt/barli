"use client";

import Link from "next/link";
import { register } from "@/app/auth/actions";

export default function RegisterForm() {
  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#f4efe6] px-5 py-10 text-[#241f1f]"
    >
      <form
        action={register}
        className="w-full max-w-md rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 shadow-[0_20px_60px_rgba(122,32,48,0.08)] sm:p-8"
      >
        <Link href="/" className="text-xs font-bold tracking-[0.14em]">
          بارلی گالری
        </Link>

        <h1 className="mt-8 text-3xl font-medium">
          ساخت حساب جدید
        </h1>

        <div className="mt-7 grid gap-5">
          <label className="text-xs font-semibold">
            نام و نام خانوادگی
            <input
              name="name"
              type="text"
              required
              maxLength={100}
              autoComplete="name"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>

          <label className="text-xs font-semibold">
            شماره موبایل
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="09123456789"
              required
              dir="ltr"
              autoComplete="tel"
              pattern="09[0-9]{9}"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-left outline-none focus:border-[#7a2030]"
            />
          </label>

          <label className="text-xs font-semibold">
            رمز عبور
            <input
              name="password"
              type="password"
              minLength={8}
              maxLength={1024}
              required
              autoComplete="new-password"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>

          <label className="text-xs font-semibold">
            آدرس
            <textarea
              name="address"
              rows={3}
              maxLength={500}
              autoComplete="street-address"
              className="mt-2 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724]"
        >
          ایجاد حساب کاربری
        </button>

        <p className="mt-5 text-center text-xs text-[#241f1f]/60">
          قبلاً حساب دارید؟{" "}
          <Link
            href="/auth/login"
            className="font-semibold text-[#7a2030]"
          >
            ورود
          </Link>
        </p>
      </form>
    </main>
  );
}