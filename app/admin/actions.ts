
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { rm } from "node:fs/promises";
import path from "node:path";
import { Prisma } from "@/src/generated/prisma/client";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/src/lib/prisma";
import { uploadFile, deleteFile } from "@/src/lib/storage";
import {
  ADMIN_COOKIE,
  createAdminToken,
  verifyAdminToken,
} from "@/lib/admin-auth";
import { validateProductInput } from "@/lib/product-validation";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;


function safeCompare(value: string, expected: string): boolean {
  const valueBuffer = Buffer.from(value, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");

  if (valueBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(valueBuffer, expectedBuffer);
}


const PRODUCT_IMAGE_ROOT = path.resolve(
  process.cwd(),
  "public",
  "images",
  "products",
);

async function requireAdmin() {
  const cookieStore = await cookies();

  if (!verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value)) {
    throw new Error("Unauthorized");
  }
}

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `product-${Date.now()}`
  );
}

function detectImageType(
  buffer: Buffer,
): { mime: string; extension: string } | null {
  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    )
  ) {
    return { mime: "image/png", extension: ".png" };
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return { mime: "image/jpeg", extension: ".jpg" };
  }

  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { mime: "image/webp", extension: ".webp" };
  }

  return null;
}

function getManagedImagePath(imageUrl: string): string | null {
  const prefix = "/images/products/";

  if (!imageUrl.startsWith(prefix)) {
    return null;
  }

  const resolvedPath = path.resolve(
    process.cwd(),
    "public",
    imageUrl.slice(1),
  );

  if (!resolvedPath.startsWith(PRODUCT_IMAGE_ROOT + path.sep)) {
    return null;
  }

  return resolvedPath;
}

function isPrismaError(error: unknown, code: string) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code
  );
}


export async function login(formData: FormData) {
  const rawEmail = formData.get("email");
  const rawPassword = formData.get("password");

  if (
    typeof rawEmail !== "string" ||
    typeof rawPassword !== "string"
  ) {
    redirect("/admin/login?error=invalid");
  }

  const email = rawEmail.trim().toLowerCase();
  const password = rawPassword;

  if (
    !email ||
    email.length > 254 ||
    !password ||
    password.length > 1024
  ) {
    redirect("/admin/login?error=invalid");
  }

  const adminEmail = process.env.ADMIN_EMAIL
    ?.trim()
    .toLowerCase();

  const adminPassword = process.env.ADMIN_PASSWORD;
  const authSecret = process.env.AUTH_SECRET?.trim();

  if (
    !adminEmail ||
    !adminPassword ||
    !authSecret ||
    authSecret.length < 32
  ) {
    redirect("/admin/login?error=configuration");
  }

  const validEmail = safeCompare(email, adminEmail);
  const validPassword = safeCompare(password, adminPassword);

  if (!validEmail || !validPassword) {
    redirect("/admin/login?error=invalid");
  }

  const cookieStore = await cookies();

  cookieStore.set(ADMIN_COOKIE, createAdminToken(adminEmail), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 8 * 60 * 60,
    expires: new Date(Date.now() + 8 * 60 * 60 * 1000),
  });

  redirect("/admin");
}


export async function logout() {
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  redirect("/admin/login");
}

export type SaveProductState = {
  ok: boolean;
  message?: string;
};

export async function saveProduct(
  _previousState: SaveProductState,
  formData: FormData,
): Promise<SaveProductState> {
  const id = String(formData.get("id") || "");
  let uploadedStorageKey: string | null = null;

  try {
    await requireAdmin();

    const existing = id
      ? await prisma.product.findUnique({ where: { id } })
      : null;

    if (id && !existing) {
      return {
        ok: false,
        message: "محصول موردنظر پیدا نشد.",
      };
    }

    const slugCandidate = String(formData.get("slug") || "").trim();
    const code = String(formData.get("code") || "").trim();

    const slug = slugCandidate
      ? slugify(slugCandidate)
      : slugify(code || String(formData.get("name") || ""));

    const imageValue = formData.get("image");
    console.log("[BARLI IMAGE DEBUG]", {
      isFile: imageValue instanceof File,
      name: imageValue instanceof File ? imageValue.name : null,
      size: imageValue instanceof File ? imageValue.size : null,
      type: imageValue instanceof File ? imageValue.type : null,
    });
    let imagePath = existing?.image || "";
    let imageBuffer: Buffer | null = null;
    let imageMime = "";

    if (imageValue instanceof File && imageValue.size > 0) {
      if (imageValue.size > MAX_IMAGE_SIZE) {
        return {
          ok: false,
          message: "حجم تصویر نباید بیشتر از ۵ مگابایت باشد.",
        };
      }

      imageBuffer = Buffer.from(await imageValue.arrayBuffer());
      console.log("[IMAGE SIGNATURE DEBUG]", {
        length: imageBuffer.length,
        firstBytes: Array.from(imageBuffer.subarray(0, 16)),
        hex: imageBuffer.subarray(0, 16).toString("hex"),
        detected: detectImageType(imageBuffer),
      });
      const detectedType = detectImageType(imageBuffer);

      if (!detectedType) {
        return {
          ok: false,
          message: "فایل تصویر معتبر نیست. فقط PNG، JPG و WebP مجاز هستند.",
        };
      }

      if (imageValue.type && imageValue.type !== detectedType.mime) {
        return {
          ok: false,
          message: "نوع واقعی تصویر با نوع فایل ارسالی مطابقت ندارد.",
        };
      }

      imageMime = detectedType.mime;

      const fileName = `${randomUUID()}${detectedType.extension}`;

      uploadedStorageKey = `products/${slug}/${fileName}`;
    } else if (imageValue !== null && !(imageValue instanceof File)) {
      return {
        ok: false,
        message: "فایل تصویر معتبر نیست.",
      };
    }

    const body: Record<string, unknown> = {
      name: formData.get("name"),
      code,
      slug,
      description: formData.get("description"),
      category: formData.get("category"),
      material: formData.get("material") || formData.get("fabric"),
      customFabric: formData.get("customFabric"),
      hasCloche:
        formData.get("hasCloche") === "on" ||
        formData.get("hasCloche") === "true",
      clochePrice: formData.get("clochePrice"),
      customDescription: formData.get("customDescription"),
      customMeasurements: formData.get("customMeasurements") || [],
      colour: formData.get("colour") || "",
      sizes: formData.get("sizes") || "S، M، L، XL",
      price: formData.get("price"),
      sortOrder: formData.get("sortOrder") ?? formData.get("order"),
      image: uploadedStorageKey || imagePath
    };

    const validated = validateProductInput(
      body,
      existing?.image || "",
    );

    if (!validated.ok) {
      return {
        ok: false,
        message: validated.error,
      };
    }

    const duplicateCode = await prisma.product.findFirst({
      where: {
        code: validated.data.code,
        ...(id ? { NOT: { id } } : {}),
      },
      select: { id: true },
    });

    if (duplicateCode) {
      return {
        ok: false,
        message: "کد کالا تکراری است.",
      };
    }

    const duplicateSlug = await prisma.product.findFirst({
      where: {
        slug: validated.data.slug,
        ...(id ? { NOT: { id } } : {}),
      },
      select: { id: true },
    });

    if (duplicateSlug) {
      return {
        ok: false,
        message: "نامک محصول تکراری است.",
      };
    }

    let finalData = validated.data;

    // ابتدا تصویر جدید در Object Storage آپلود می‌شود.
    if (imageBuffer && uploadedStorageKey) {
      const publicImageUrl = await uploadFile(
        uploadedStorageKey,
        imageBuffer,
        imageMime,
      );

      finalData = {
        ...validated.data,
        image: publicImageUrl,
      };
    }

    // سپس محصول در دیتابیس ذخیره می‌شود.
    if (existing) {
      await prisma.product.update({
        where: { id },
        data: finalData,
      });
    } else {
      await prisma.product.create({
        data: finalData,
      });
    }

    // از این لحظه تصویر جدید متعلق به محصول ثبت‌شده است.
    // دیگر در صورت خطای بعدی نباید حذف شود.
    uploadedStorageKey = null;

    revalidatePath("/");
    revalidatePath("/clothing");
    revalidatePath("/admin");

  } catch (error) {
    // اگر ذخیره محصول شکست خورد، تصویر جدید پاک می‌شود.
    if (uploadedStorageKey) {
      await deleteFile(uploadedStorageKey).catch((cleanupError) => {
        console.error("New product image cleanup failed:", cleanupError);
      });
    }

    if (isPrismaError(error, "P2002")) {
      return {
        ok: false,
        message: "کد کالا یا نامک محصول تکراری است.",
      };
    }

    if (isPrismaError(error, "P2025")) {
      return {
        ok: false,
        message: "محصول موردنظر پیدا نشد.",
      };
    }

    console.error("Save product failed:", error);

    return {
      ok: false,
      message: "ذخیره محصول انجام نشد. لطفاً دوباره تلاش کنید.",
    };
  }

  return {
    ok: true,
    message: id
      ? "تغییرات محصول ذخیره شد."
      : "محصول جدید با موفقیت ایجاد شد.",
  };
}



export async function deleteProduct(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") || "");

  if (!id || id.length > 100) return;

  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, image: true, slug: true },
  });

  if (!product) return;

  await prisma.product.delete({
    where: { id },
  });

  // حذف تصویر از Object Storage
  if (product.image) {
    try {
      const publicUrl = process.env.S3_PUBLIC_URL;
      const bucket = process.env.S3_BUCKET;

      if (publicUrl && bucket) {
        const imageUrl = new URL(product.image);
        const storageUrl = new URL(publicUrl);

        const prefix = `/${bucket}/`;

        if (
          imageUrl.origin === storageUrl.origin &&
          imageUrl.pathname.startsWith(prefix)
        ) {
          const key = decodeURIComponent(
            imageUrl.pathname.slice(prefix.length),
          );

          if (key) {
            await deleteFile(key);
          }
        }
      }
    } catch (error) {
      console.error("Object Storage image cleanup failed:", error);
    }
  }

  // پاک‌سازی تصویرهای قدیمی روی دیسک محلی
  const imagePath = getManagedImagePath(product.image);

  if (imagePath) {
    await rm(imagePath, { force: true }).catch((error) => {
      console.error("Product image cleanup failed:", error);
    });
  }

  revalidatePath("/");
  revalidatePath("/clothing");
  revalidatePath("/admin");

  redirect("/admin");
}

