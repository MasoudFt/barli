
"use client";
import Image from "next/image";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { saveProduct } from "@/app/admin/actions";
import { PRODUCT_CATEGORIES } from "@/lib/product-validation";

const MAX_SAFE_PRICE = Number.MAX_SAFE_INTEGER;
const MAX_ORDER = 2_147_483_647;

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="h-12 flex-1 bg-[#171717] text-xs font-semibold text-white transition hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending ? "در حال ذخیره..." : "ذخیره تغییرات"}
    </button>
  );
}

export default function AdminProductEditForm({
  product,
}: {
  product: {
    id: string;
    name: string;
    code: string;
    slug: string;
    description: string;
    category: string;
    material: string;
    customFabric: string;
    colour: string;
    sizes: string[];
    price: number;
    order: number;
    image: string;
    customDescription: string;
    customMeasurements: unknown;
    hasCloche: boolean;
    clochePrice: number | null;
  };
}) {
  const [state, action] = useActionState(saveProduct, {
    ok: false,
  });

  const customMeasurementsValue =
    typeof product.customMeasurements === "string"
      ? product.customMeasurements
      : JSON.stringify(product.customMeasurements ?? []);

  return (
    <>
      {state.message && (
        <div
          role={state.ok ? "status" : "alert"}
          className={`mb-5 rounded-xl border px-4 py-3 text-sm ${state.ok
              ? "border-emerald-700/20 bg-emerald-50 text-emerald-800"
              : "border-[#7a2030]/20 bg-[#7a2030]/8 text-[#7a2030]"
            }`}
        >
          {state.message}
        </div>
      )}

      <form
        action={action}
        className="mt-8 grid gap-5 border border-black/10 bg-[#eceae4] p-5 md:grid-cols-2 md:p-8"
      >
        <input type="hidden" name="id" value={product.id} />

        <label className="text-xs font-semibold">
          نام محصول
          <input
            name="name"
            type="text"
            required
            maxLength={120}
            defaultValue={product.name}
            autoComplete="off"
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          نامک
          <input
            name="slug"
            type="text"
            required
            maxLength={160}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="نامک باید با حروف انگلیسی کوچک، اعداد و خط تیره باشد."
            defaultValue={product.slug}
            dir="ltr"
            autoComplete="off"
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          کد کالا
          <input
            name="code"
            type="text"
            required
            maxLength={64}
            defaultValue={product.code}
            dir="ltr"
            autoComplete="off"
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3 text-left"
          />
        </label>

        <label className="text-xs font-semibold">
          دسته‌بندی
          <select
            name="category"
            required
            defaultValue={product.category || ""}
            className="mt-2 h-11 w-full border border-black/20 bg-[#eceae4] px-3"
          >
            <option value="" disabled>
              انتخاب دسته‌بندی
            </option>

            {PRODUCT_CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          توضیحات
          <textarea
            name="description"
            required
            maxLength={5000}
            defaultValue={product.description}
            rows={4}
            className="mt-2 w-full resize-y border border-black/20 bg-transparent px-3 py-3"
          />
        </label>

        <label className="text-xs font-semibold">
          جنس
          <input
            name="material"
            type="text"
            required
            maxLength={80}
            defaultValue={product.material}
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          جنس سفارشی
          <input
            name="customFabric"
            type="text"
            maxLength={120}
            defaultValue={product.customFabric}
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          رنگ
          <input
            name="colour"
            type="text"
            required
            maxLength={80}
            defaultValue={product.colour}
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          اندازه‌ها
          <textarea
            name="sizes"
            required
            maxLength={1500}
            defaultValue={product.sizes.join("، ")}
            rows={2}
            placeholder="مثلاً: S، M، L، XL"
            className="mt-2 w-full border border-black/20 bg-transparent px-3 py-3"
          />
        </label>

        <label className="text-xs font-semibold">
          قیمت (تومان)
          <input
            name="price"
            type="number"
            min="0"
            max={MAX_SAFE_PRICE}
            step="1"
            required
            defaultValue={product.price}
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold">
          ترتیب نمایش
          <input
            name="sortOrder"
            type="number"
            min="0"
            max={MAX_ORDER}
            step="1"
            defaultValue={product.order}
            className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
          />
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          توضیحات اختصاصی
          <textarea
            name="customDescription"
            maxLength={1000}
            rows={3}
            defaultValue={product.customDescription}
            className="mt-2 w-full resize-y border border-black/20 bg-transparent px-3 py-3"
          />
        </label>

        <label className="text-xs font-semibold md:col-span-2">
          اندازه‌های اختصاصی محصول
          <textarea
            name="customMeasurements"
            maxLength={25000}
            rows={3}
            defaultValue={customMeasurementsValue}
            placeholder='مثلاً: ["قد لباس", "دور سینه"]'
            dir="auto"
            className="mt-2 w-full resize-y border border-black/20 bg-transparent px-3 py-3"
          />
        </label>

        <div className="md:col-span-2">
          <label className="flex w-fit items-center gap-3 text-xs font-semibold">
            <input
              name="hasCloche"
              type="checkbox"
              defaultChecked={product.hasCloche}
              className="h-4 w-4 accent-[#7a2030]"
            />
            دارای کلوش
          </label>

          <label className="mt-4 block max-w-sm text-xs font-semibold">
            قیمت کلوش (تومان)
            <input
              name="clochePrice"
              type="number"
              min="0"
              max={MAX_SAFE_PRICE}
              step="1"
              defaultValue={product.clochePrice ?? ""}
              className="mt-2 h-11 w-full border border-black/20 bg-transparent px-3"
            />
          </label>
        </div>

        <div className="md:col-span-2">
          <p className="mb-2 text-xs font-semibold">تصویر فعلی</p>

          <Image
            src={product.image}
            alt={`تصویر ${product.name}`}
            width={128}
            height={160}
            unoptimized
            className="h-40 w-32 border border-black/10 object-contain"
          />
        </div>

        <label className="text-xs font-semibold md:col-span-2">
          جایگزینی تصویر
          <input
            name="image"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="mt-2 block w-full file:ml-4 file:h-11 file:border-0 file:bg-[#171717] file:px-4 file:text-xs file:text-white"
          />
          <span className="mt-2 block text-[11px] font-normal text-neutral-500">
            فرمت‌های مجاز PNG، JPG و WebP؛ حداکثر حجم ۵ مگابایت.
          </span>
        </label>

        <div className="flex gap-3 md:col-span-2">
          <SubmitButton />

          <a
            href="/admin"
            className="grid h-12 flex-1 place-items-center border border-black text-xs font-semibold transition hover:bg-black hover:text-white"
          >
            انصراف
          </a>
        </div>
      </form>
    </>
  );
}
