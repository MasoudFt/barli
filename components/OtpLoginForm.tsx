"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function OtpLoginForm() {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [devCode, setDevCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function requestCode(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = (await response.json()) as {
        error?: string;
        devCode?: string;
        retryAfter?: number;
      };
      if (!response.ok) {
        setError(
          data.retryAfter
            ? `${data.error}؛ ${data.retryAfter} ثانیه`
            : data.error || "خطا در ارسال کد",
        );
        return;
      }
      setDevCode(data.devCode || "");
      setStep("code");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setLoading(false);
    }
  }

  async function verifyCode(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = (await response.json()) as {
        error?: string;
        remaining?: number;
      };
      if (!response.ok) {
        setError(
          data.remaining
            ? `${data.error}؛ ${data.remaining} تلاش باقی مانده`
            : data.error || "کد تأیید نامعتبر است",
        );
        return;
      }
      window.location.href = "/dashboard";
    } catch {
      setError("تأیید کد با خطا مواجه شد.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#f4efe6] px-5 py-10 text-[#241f1f]"
    >
      <div className="w-full max-w-sm rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 shadow-[0_20px_60px_rgba(122,32,48,0.08)] sm:p-8">
        <Link href="/" className="text-xs font-bold tracking-[0.14em]">
          بارلی گالری
        </Link>
        <h1 className="mt-8 text-3xl font-medium">ورود با شماره موبایل</h1>

        {error && (
          <p className="mt-5 rounded-xl border-r-2 border-[#7a2030] bg-[#7a2030]/8 px-3 py-3 text-sm text-[#7a2030]">
            {error}
          </p>
        )}

        {step === "phone" ? (
          <form onSubmit={requestCode}>
            <label className="mt-8 block text-xs font-semibold">
              شماره موبایل
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                name="phone"
                type="tel"
                inputMode="tel"
                dir="ltr"
                required
                placeholder="09123456789"
                className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-left outline-none focus:border-[#7a2030]"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724] disabled:opacity-60"
            >
              {loading ? "در حال ارسال..." : "دریافت کد تأیید آزمایشی"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyCode}>
            <p className="mt-6 text-xs leading-6 text-[#241f1f]/60">
              کد تأیید برای شماره واردشده ساخته شد.
            </p>
            {devCode && (
              <div className="mt-4 rounded-xl border border-[#7a2030]/15 bg-[#7a2030]/5 px-4 py-3 text-sm">
                کد آزمایشی Development:{" "}
                <strong dir="ltr" className="mr-2">
                  {devCode}
                </strong>
              </div>
            )}
            <label className="mt-5 block text-xs font-semibold">
              کد ۶ رقمی
              <input
                value={code}
                onChange={(event) =>
                  setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
                name="code"
                type="text"
                inputMode="numeric"
                dir="ltr"
                required
                maxLength={6}
                className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-center text-lg tracking-[0.5em] outline-none focus:border-[#7a2030]"
              />
            </label>
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724] disabled:opacity-60"
            >
              {loading ? "در حال بررسی..." : "تأیید و ورود"}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setCode("");
                setDevCode("");
                setError("");
              }}
              className="mt-3 h-10 w-full text-xs text-[#7a2030]"
            >
              تغییر شماره موبایل
            </button>
          </form>
        )}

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
