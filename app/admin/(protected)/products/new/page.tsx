"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveProduct } from "../../../actions";

const CATEGORIES = [
  "کراپ",
  "شومیز",
  "دامن",
  "پیراهن کوتاه",
  "عروسکی",
  "جذب و مجلسی",
  "دکولته بلند",
  "دکولته کوتاه",
  "آستین‌دار",
  "کودک",
] as const;

const FABRICS = [
  "پنبه",
  "کتان",
  "کرپ",
  "ساتن",
  "تور",
  "ژاکارد",
  "ابریشم",
  "سایر",
] as const;

export default function NewProductPage() {
  const [state, action] = useActionState(saveProduct, { ok: false });
  const [hasCloche, setHasCloche] = useState(false);
  const [fabric, setFabric] = useState("پنبه");

  return (
    <div dir="rtl" className="mx-auto max-w-4xl px-5 py-8 md:px-10 md:py-10">
      <div className="mb-7">
        <p className="text-xs font-semibold text-[#7a2030]">محصولات / ایجاد</p>
        <h1 className="mt-2 text-3xl font-medium sm:text-4xl">
          افزودن محصول جدید
        </h1>
      </div>

      {state.message && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-sm ${
            state.ok
              ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
              : "border-[#7a2030]/20 bg-[#7a2030]/8 text-[#7a2030]"
          }`}
        >
          {state.message}
        </div>
      )}

      <form
        action={action}
        className="grid gap-5 rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-5 shadow-[0_18px_50px_rgba(122,32,48,0.06)] md:grid-cols-2 md:p-8"
      >
        <input type="hidden" name="id" value="" />
        <input type="hidden" name="slug" value="" />
        <input type="hidden" name="sizes" value="S، M، L، XL" />

        <label className="text-xs font-semibold">
          نام کالا
          <input
            name="name"
            required
            placeholder="مثلاً پیراهن مجلسی"
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold">
          کد کالا
          <input
            name="code"
            required
            placeholder="مثلاً CH-1024"
            dir="ltr"
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-left outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold">
          قیمت (تومان)
          <input
            name="price"
            type="number"
            min="0"
            required
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold">
          دسته‌بندی
          <select
            name="category"
            required
            defaultValue=""
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-[#fffaf2] px-3 outline-none focus:border-[#7a2030]"
          >
            <option value="" disabled>
              انتخاب دسته‌بندی
            </option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          توضیحات
          <textarea
            name="description"
            required
            rows={4}
            className="mt-2 w-full resize-y rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold">
          نوع جنس پارچه
          <select
            name="material"
            value={fabric}
            onChange={(event) => setFabric(event.target.value)}
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-[#fffaf2] px-3 outline-none focus:border-[#7a2030]"
          >
            {FABRICS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        {fabric === "سایر" && (
          <label className="text-xs font-semibold">
            توضیح جنس دلخواه
            <input
              name="customFabric"
              required
              placeholder="نوع جنس پارچه"
              className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
            />
          </label>
        )}

        <div className="md:col-span-2">
          <label className="flex w-fit cursor-pointer items-center gap-3 rounded-xl border border-[#7a2030]/15 bg-[#f4efe6] px-4 py-3 text-xs font-semibold">
            <input
              name="hasCloche"
              type="checkbox"
              className="h-4 w-4 accent-[#7a2030]"
              checked={hasCloche}
              onChange={(e) => setHasCloche(e.target.checked)}
            />
            دارای کلوش
          </label>

          {hasCloche && (
            <label className="mt-4 block max-w-sm text-xs font-semibold">
              قیمت کلوش (تومان)
              <input
                name="clochePrice"
                type="number"
                min="0"
                required
                className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
              />
            </label>
          )}
        </div>

        <label className="text-xs font-semibold md:col-span-2">
          تصویر محصول
          <input
            name="image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            className="mt-2 block w-full rounded-xl border border-[#7a2030]/15 file:ml-4 file:h-11 file:border-0 file:bg-[#7a2030] file:px-4 file:text-xs file:text-white"
          />
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          توضیحات اختصاصی و اندازه‌های لباس
          <textarea
            name="customDescription"
            rows={3}
            placeholder="توضیحات دوخت، موارد تغییر سایز یا اندازه اختصاصی"
            className="mt-2 w-full resize-y rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          اندازه‌های اختصاصی محصول
          <textarea
            name="customMeasurements"
            rows={3}
            placeholder="مثلاً طول آستین، عرض شانه، قد جلو"
            className="mt-2 w-full resize-y rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="text-xs font-semibold">
          ترتیب نمایش
          <input
            name="sortOrder"
            type="number"
            min="0"
            step="1"
            defaultValue="0"
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <div className="flex flex-col-reverse gap-3 sm:flex-row md:col-span-2">
          <a
            href="/admin"
            className="grid h-12 flex-1 place-items-center rounded-full border border-[#7a2030]/20 text-xs font-semibold transition hover:border-[#7a2030] hover:text-[#7a2030]"
          >
            انصراف
          </a>
          <SubmitButton />
        </div>
      </form>
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 flex-1 rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "در حال ذخیره..." : "ثبت محصول"}
    </button>
  );
}
