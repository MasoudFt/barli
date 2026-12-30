import Link from "next/link";
import { prisma } from "@/src/lib/prisma";
import { deleteProduct } from "../actions";

export default async function AdminDashboard() {
  const products = await prisma.product.findMany({ orderBy: { order: "asc" } });

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8 md:py-10">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold text-[#7a2030]">
            فهرست محصولات
          </p>
          <h1 className="mt-2 text-3xl font-medium sm:text-4xl">محصولات</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="grid h-11 place-items-center rounded-full bg-[#7a2030] px-5 text-[10px] font-semibold text-white transition hover:bg-[#5d1724]"
        >
          افزودن محصول جدید
        </Link>
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-[#7a2030]/10 bg-[#fffaf2]">
        <table className="w-full min-w-180 text-right text-sm">
          <thead className="border-b border-[#7a2030]/10 text-[10px] text-[#241f1f]/50">
            <tr>
              <th className="px-4 py-4">محصول</th>
              <th className="px-4 py-4">دسته‌بندی</th>
              <th className="px-4 py-4">قیمت</th>
              <th className="px-4 py-4">ترتیب</th>
              <th className="px-4 py-4">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b border-[#7a2030]/8 last:border-0"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.image}
                      alt=""
                      className="h-14 w-11 rounded-lg bg-[#ebe4d8] object-contain"
                    />
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="mt-1 text-[10px] text-[#241f1f]/40">
                        کد: {product.code}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="rounded-full border border-[#7a2030]/15 px-3 py-1 text-xs text-[#7a2030]">
                    {product.category || "بدون دسته"}
                  </span>
                </td>
                <td className="px-4 py-3 text-[#7a2030]">
                  {product.price.toLocaleString("fa-IR")} تومان
                </td>
                <td className="px-4 py-3">{product.order}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="rounded-full border border-[#7a2030]/20 px-3 py-2 text-[10px] transition hover:bg-[#7a2030] hover:text-white"
                    >
                      ویرایش
                    </Link>
                    <form action={deleteProduct}>
                      <input type="hidden" name="id" value={product.id} />
                      <button
                        type="submit"
                        className="rounded-full border border-[#7a2030]/20 px-3 py-2 text-[10px] text-[#7a2030] transition hover:bg-[#7a2030] hover:text-white"
                      >
                        حذف
                      </button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
