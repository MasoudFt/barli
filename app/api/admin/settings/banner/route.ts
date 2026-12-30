
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";
import { prisma } from "@/src/lib/prisma";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const UPLOAD_DIRECTORY = path.join(
  process.cwd(),
  "public",
  "uploads",
  "banners",
);

async function isAdmin() {
  const cookieStore = await cookies();

  return verifyAdminToken(cookieStore.get(ADMIN_COOKIE)?.value);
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

function getManagedBannerPath(imageUrl: string): string | null {
  const prefix = "/uploads/banners/";

  if (!imageUrl.startsWith(prefix)) {
    return null;
  }

  const resolvedPath = path.resolve(
    process.cwd(),
    "public",
    imageUrl.slice(1),
  );

  const root = path.resolve(UPLOAD_DIRECTORY);

  if (!resolvedPath.startsWith(root + path.sep)) {
    return null;
  }

  return resolvedPath;
}

export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "دسترسی غیرمجاز" },
      { status: 401 },
    );
  }

  try {
    const banner = await prisma.banner.findFirst({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    return NextResponse.json({ banner });
  } catch (error) {
    console.error("Banner fetch failed:", error);

    return NextResponse.json(
      { error: "دریافت اطلاعات بنر ناموفق بود" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) {
    return NextResponse.json(
      { error: "دسترسی غیرمجاز" },
      { status: 401 },
    );
  }

  let uploadedFilePath: string | null = null;

  try {
    const formData = await request.formData();
    const file = formData.get("image");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        { error: "لطفاً یک تصویر انتخاب کنید" },
        { status: 400 },
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return NextResponse.json(
        { error: "حجم تصویر نباید بیشتر از ۵ مگابایت باشد" },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detectedType = detectImageType(buffer);

    if (!detectedType) {
      return NextResponse.json(
        { error: "فایل تصویر معتبر نیست. فقط JPG، PNG و WebP مجاز هستند." },
        { status: 400 },
      );
    }

    if (file.type && file.type !== detectedType.mime) {
      return NextResponse.json(
        { error: "نوع واقعی تصویر با نوع فایل ارسالی مطابقت ندارد." },
        { status: 400 },
      );
    }

    await mkdir(UPLOAD_DIRECTORY, { recursive: true });

    const fileName = `${randomUUID()}${detectedType.extension}`;

    uploadedFilePath = path.join(UPLOAD_DIRECTORY, fileName);

    const imageUrl = `/uploads/banners/${fileName}`;

    await writeFile(uploadedFilePath, buffer, { flag: "wx" });

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.banner.findFirst({
        orderBy: { order: "asc" },
      });

      await tx.banner.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });

      const banner = existing
        ? await tx.banner.update({
            where: { id: existing.id },
            data: {
              image: imageUrl,
              isActive: true,
            },
          })
        : await tx.banner.create({
            data: {
              image: imageUrl,
              isActive: true,
              order: 0,
            },
          });

      return {
        banner,
        previousImage: existing?.image || null,
      };
    });

    // پس از ثبت موفق بنر، تصویر قبلی حذف می‌شود.
    if (result.previousImage) {
      const previousPath = getManagedBannerPath(result.previousImage);

      if (previousPath && previousPath !== uploadedFilePath) {
        await rm(previousPath, { force: true }).catch((error) => {
          console.error("Old banner cleanup failed:", error);
        });
      }
    }

    uploadedFilePath = null;

    return NextResponse.json({ banner: result.banner });
  } catch (error) {
    if (uploadedFilePath) {
      await rm(uploadedFilePath, { force: true }).catch((cleanupError) => {
        console.error("New banner cleanup failed:", cleanupError);
      });
    }

    console.error("Banner upload failed:", error);

    return NextResponse.json(
      { error: "آپلود تصویر بنر ناموفق بود" },
      { status: 500 },
    );
  }
}
