
export const PRODUCT_CATEGORIES = [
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

export type ProductInput = {
  name: string;
  code: string;
  slug: string;
  description: string;
  category: string;
  material: string;
  customFabric: string;
  hasCloche: boolean;
  clochePrice: number | null;
  customDescription: string;
  customMeasurements: string[];
  colour: string;
  sizes: string[];
  price: number;
  order: number;
  image: string;
};

const MAX_SAFE_PRICE = Number.MAX_SAFE_INTEGER;
const MAX_ORDER = 2_147_483_647;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function integer(value: unknown): number | null {
  let parsed: number;

  if (typeof value === "number") {
    parsed = value;
  } else if (typeof value === "string" && value.trim()) {
    parsed = Number(value.trim());
  } else {
    return null;
  }

  return Number.isSafeInteger(parsed) ? parsed : null;
}

function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function parseMeasurements(
  value: unknown,
): { ok: true; data: string[] } | { ok: false } {
  let items: unknown[] = [];

  if (typeof value === "string") {
    const raw = value.trim();

    if (!raw) {
      return { ok: true, data: [] };
    }

    try {
      const parsed: unknown = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        return { ok: false };
      }

      items = parsed;
    } catch {
      items = [raw];
    }
  } else if (Array.isArray(value)) {
    items = value;
  } else if (value == null) {
    return { ok: true, data: [] };
  } else {
    return { ok: false };
  }

  if (items.length > 50) {
    return { ok: false };
  }

  const result: string[] = [];

  for (const item of items) {
    let normalized: string;

    if (typeof item === "string") {
      normalized = item.trim();
    } else if (
      item !== null &&
      typeof item === "object" &&
      !Array.isArray(item)
    ) {
      normalized = JSON.stringify(item);
    } else {
      return { ok: false };
    }

    if (normalized.length > 500) {
      return { ok: false };
    }

    if (normalized) {
      result.push(normalized);
    }
  }

  return { ok: true, data: result };
}

export function validateProductInput(
  body: Record<string, unknown>,
  existingImage = "",
): { ok: true; data: ProductInput } | { ok: false; error: string } {
  const name = text(body.name);
  const code = text(body.code);
  const rawSlug = text(body.slug);
  const description = text(body.description);
  const category = text(body.category);
  const material = text(body.material);
  const customFabric = text(body.customFabric);
  const colour = text(body.colour);
  const image = text(body.image) || existingImage;

  const price = integer(body.price);
  const clochePrice = integer(body.clochePrice);

  const rawHasCloche = body.hasCloche;

  let hasCloche = false;

  if (
    rawHasCloche === true ||
    rawHasCloche === "true" ||
    rawHasCloche === "on"
  ) {
    hasCloche = true;
  } else if (
    rawHasCloche === false ||
    rawHasCloche === "false" ||
    rawHasCloche === "off" ||
    rawHasCloche == null ||
    rawHasCloche === ""
  ) {
    hasCloche = false;
  } else {
    return {
      ok: false,
      error: "وضعیت کلوش معتبر نیست.",
    };
  }

  const rawOrder = body.sortOrder ?? body.order;
  const order =
    rawOrder === "" || rawOrder == null
      ? 0
      : integer(rawOrder);

  if (!name || !code || !description || !category) {
    return {
      ok: false,
      error: "نام، کد، توضیحات و دسته‌بندی الزامی هستند.",
    };
  }

  if (name.length > 120) {
    return { ok: false, error: "نام محصول بیش از حد طولانی است." };
  }

  if (code.length > 64) {
    return { ok: false, error: "کد محصول بیش از حد طولانی است." };
  }

  if (description.length > 5000) {
    return { ok: false, error: "توضیحات محصول بیش از حد طولانی است." };
  }

  if (!(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
    return { ok: false, error: "دسته‌بندی نامعتبر است." };
  }

  if (!material || material.length > 80) {
    return { ok: false, error: "جنس پارچه معتبر نیست." };
  }

  if (material === "سایر" && !customFabric) {
    return { ok: false, error: "جنس پارچه الزامی است." };
  }

  if (customFabric.length > 120) {
    return { ok: false, error: "نام جنس پارچه بیش از حد طولانی است." };
  }

  if (price === null || price < 0 || price > MAX_SAFE_PRICE) {
    return { ok: false, error: "قیمت معتبر نیست." };
  }

  if (order === null || order < 0 || order > MAX_ORDER) {
    return { ok: false, error: "ترتیب نمایش معتبر نیست." };
  }

  if (
    hasCloche &&
    (clochePrice === null ||
      clochePrice < 0 ||
      clochePrice > MAX_SAFE_PRICE)
  ) {
    return { ok: false, error: "قیمت کلوش معتبر نیست." };
  }

  if (!image || image.length > 1000) {
    return { ok: false, error: "تصویر محصول معتبر نیست." };
  }

  if (colour.length > 80) {
    return { ok: false, error: "رنگ محصول بیش از حد طولانی است." };
  }

  let slug = rawSlug;

  if (!slug) {
    slug =
      code
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      `product-${Date.now()}`;
  }

  if (slug.length > 160 || !isValidSlug(slug)) {
    return { ok: false, error: "آدرس محصول معتبر نیست." };
  }

  const sizes = Array.isArray(body.sizes)
    ? body.sizes.map((size) => {
        if (typeof size !== "string") return null;
        return size.trim();
      })
    : text(body.sizes)
        .split(/[,،]/)
        .map((size) => size.trim());

  if (
    sizes.length > 30 ||
    sizes.some((size) => size === null || size.length > 40)
  ) {
    return { ok: false, error: "سایزهای محصول معتبر نیستند." };
  }

  const normalizedSizes = [
    ...new Set(sizes.filter((size): size is string => !!size)),
  ];
  if (normalizedSizes.length === 0) {
  return {
    ok: false,
    error: "حداقل یک سایز برای محصول وارد کنید.",
  };
}

  const measurementsResult = parseMeasurements(
    body.customMeasurements,
  );

  if (!measurementsResult.ok) {
    return {
      ok: false,
      error: "اندازه‌گیری‌های سفارشی معتبر نیستند.",
    };
  }

  const customDescription = text(body.customDescription);

  if (customDescription.length > 1000) {
    return {
      ok: false,
      error: "توضیحات سفارشی بیش از حد طولانی است.",
    };
  }

  return {
    ok: true,
    data: {
      name,
      code,
      slug,
      description,
      category,
      material,
      customFabric: material === "سایر" ? customFabric : "",
      hasCloche,
      clochePrice: hasCloche ? clochePrice : null,
      customDescription,
      customMeasurements: measurementsResult.data,
      colour,
      sizes: normalizedSizes,
      price,
      order,
      image,
    },
  };
}
