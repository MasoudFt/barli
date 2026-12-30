import { notFound } from "next/navigation";
import { prisma } from "@/src/lib/prisma";
import AdminProductEditForm from "@/components/AdminProductEditForm";

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) notFound();

  return (
    <div dir="rtl" className="mx-auto max-w-3xl px-5 py-10 md:px-10">
      <h1 className="text-4xl font-medium">ویرایش محصول</h1>
      <AdminProductEditForm
        product={{
          id: product.id,
          name: product.name,
          code: product.code,
          slug: product.slug,
          description: product.description,
          category: product.category,
          material: product.material,
          customFabric: product.customFabric,
          colour: product.colour,
          sizes: product.sizes,
          price: Number(product.price),
          order: product.order,
          image: product.image,
          customDescription: product.customDescription,
          customMeasurements: product.customMeasurements,
          hasCloche: product.hasCloche,
          clochePrice: product.clochePrice == null ? null : Number(product.clochePrice),
        }}
      />
    </div>
  );
}
