"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function RegisterForm() {
  const [submitted, setSubmitted] = useState(false);

  function submitDemo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#f4efe6] px-5 py-10 text-[#241f1f]"
    >
      <form
        onSubmit={submitDemo}
        className="w-full max-w-md rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 shadow-[0_20px_60px_rgba(122,32,48,0.08)] sm:p-8"
      >
        <Link href="/" className="text-xs font-bold tracking-[0.14em]">
          بارلی گالری
        </Link>
        <h1 className="mt-8 text-3xl font-medium">ساخت حساب جدید</h1>

        {submitted && (
          <p className="mt-5 rounded-xl border-r-2 border-[#7a2030] bg-[#7a2030]/8 px-3 py-3 text-sm text-[#7a2030]">
            اطلاعات ثبت‌نام آزمایشی دریافت شد.
          </p>
        )}

        <div className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="text-xs font-semibold sm:col-span-2">
            نام و نام خانوادگی
            <input
              name="name"
              required
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            شماره موبایل
            <input
              name="phone"
              type="tel"
              inputMode="tel"
              pattern="09[0-9]{9}"
              placeholder="09123456789"
              required
              dir="ltr"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-left outline-none focus:border-[#7a2030]"
            />
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            رمز عبور
            <input
              name="password"
              type="password"
              minLength={6}
              required
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>
          <label className="text-xs font-semibold sm:col-span-2">
            آدرس
            <textarea
              name="address"
              rows={3}
              className="mt-2 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
            />
          </label>
        </div>

        <button
          type="submit"
          className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724]"
        >
          ثبت‌نام آزمایشی
        </button>
        <p className="mt-5 text-center text-xs text-[#241f1f]/60">
          قبلاً حساب دارید؟{" "}
          <Link href="/auth/login" className="font-semibold text-[#7a2030]">
            ورود
          </Link>
        </p>
      </form>
    </main>
  );
}
