import Link from "next/link";
import { prisma } from "@/src/lib/prisma";
import { deleteProduct } from "@/app/admin/actions";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({ orderBy: { order: "asc" } });
  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--cherry)]">فهرست محصولات</p>
          <h1 className="mt-2 text-3xl">محصولات</h1>
        </div>
        <Link
          href="/admin/products/new"
          className="app-primary-button h-11 px-5"
        >
          افزودن محصول
        </Link>
      </div>
      <div className="app-card mt-6 overflow-x-auto">
        <table className="w-full min-w-[720px] text-right text-sm">
          <thead>
            <tr className="border-b border-[var(--border)]">
              <th className="p-4">محصول</th>
              <th className="p-4">دسته‌بندی</th>
              <th className="p-4">قیمت</th>
              <th className="p-4">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b border-[var(--border)] last:border-0"
              >
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={product.image}
                      alt=""
                      className="h-14 w-11 rounded-lg bg-[var(--surface-muted)] object-contain"
                    />
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="app-muted text-xs">کد: {product.code}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4">{product.category || "بدون دسته"}</td>
                <td className="p-4 text-[var(--cherry)]">
                  {product.price.toLocaleString("fa-IR")} تومان
                </td>
                <td className="p-4">
                  <div className="flex gap-2">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="app-outline-button h-9 px-3 text-xs"
                    >
                      ویرایش
                    </Link>
                    <form action={deleteProduct}>
                      <input type="hidden" name="id" value={product.id} />
                      <button
                        type="submit"
                        className="app-danger-button h-9 px-3 text-xs"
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
