
"use client";

import { useRef, useState } from "react";

export type CartClientItem = {
  id: string;
  name: string;
  code: string;
  price: number;
  image: string;
  quantity: number;
  sizes: string[];
  size?: string;
  clochePrice?: number | null;
  clocheSelected?: boolean;
  customDescription?: string;
};

type CartOptions = {
  size: string;
  clocheSelected: boolean;
  customDescription: string;
};

type OptionsApiResponse = {
  clocheSelected?: boolean;
  error?: string;
};

const MAX_QUANTITY = 99;
const MAX_DESCRIPTION_LENGTH = 1000;

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("پاسخ سرور معتبر نیست.");
  }
}

function getApiError(data: unknown): string {
  if (
    data !== null &&
    typeof data === "object" &&
    "error" in data &&
    typeof data.error === "string" &&
    data.error.length > 0
  ) {
    return data.error;
  }

  return "درخواست ناموفق بود. لطفاً دوباره تلاش کنید.";
}

function formatPrice(value: number): string {
  if (!Number.isSafeInteger(value) || value < 0) {
    return "۰";
  }

  return value.toLocaleString("fa-IR");
}

function calculateLineTotal(item: CartClientItem): bigint {
  if (
    !Number.isSafeInteger(item.price) ||
    item.price < 0 ||
    !Number.isSafeInteger(item.quantity) ||
    item.quantity < 1 ||
    item.quantity > MAX_QUANTITY
  ) {
    return BigInt(0);
  }

  const price = BigInt(item.price);
  const quantity = BigInt(item.quantity);

  let total = price * quantity;

  if (
    item.clocheSelected &&
    item.clochePrice != null &&
    Number.isSafeInteger(item.clochePrice) &&
    item.clochePrice >= 0
  ) {
    total += BigInt(item.clochePrice) * quantity;
  }

  return total;
}

export default function CartQuantityClient({
  items,
}: {
  items: CartClientItem[];
}) {
  const [cart, setCart] = useState(items);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // جلوگیری از شروع درخواست هم‌زمان، حتی پیش از رندر مجدد React
  const mutationLock = useRef(false);

  function clearError(id: string) {
    setErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function setError(id: string, message: string) {
    setErrors((current) => ({
      ...current,
      [id]: message,
    }));
  }

  async function runMutation(
    id: string,
    callback: () => Promise<void>,
  ) {
    if (mutationLock.current) return;

    mutationLock.current = true;
    setSaving(true);
    clearError(id);

    try {
      await callback();
    } catch (error) {
      setError(
        id,
        error instanceof Error
          ? error.message
          : "انجام عملیات ناموفق بود.",
      );
    } finally {
      mutationLock.current = false;
      setSaving(false);
    }
  }

  async function saveOptions(id: string, options: CartOptions) {
    if (
      options.size.length > 50 ||
      options.customDescription.length > MAX_DESCRIPTION_LENGTH
    ) {
      setError(id, "اطلاعات واردشده معتبر نیست.");
      return;
    }

    await runMutation(id, async () => {
      const response = await fetch("/api/cart/options", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          ...options,
        }),
      });

      const result: unknown = await readJson(response);

      if (!response.ok) {
        throw new Error(getApiError(result));
      }

      if (
        !result ||
        typeof result !== "object" ||
        !("clocheSelected" in result) ||
        typeof result.clocheSelected !== "boolean"
      ) {
        throw new Error("پاسخ سرور معتبر نیست.");
      }

      const apiResult = result as OptionsApiResponse;

      setCart((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                ...options,
                clocheSelected: apiResult.clocheSelected,
              }
            : item,
        ),
      );
    });
  }

  async function changeQuantity(id: string, value: number) {
    if (
      !Number.isSafeInteger(value) ||
      value < 1 ||
      value > MAX_QUANTITY
    ) {
      return;
    }

    await runMutation(id, async () => {
      const response = await fetch("/api/cart/quantity", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          quantity: value,
        }),
      });

      if (!response.ok) {
        const result = await readJson(response);
        throw new Error(getApiError(result));
      }

      setCart((current) =>
        current.map((item) =>
          item.id === id
            ? { ...item, quantity: value }
            : item,
        ),
      );
    });
  }

  async function remove(id: string) {
    await runMutation(id, async () => {
      const response = await fetch("/api/cart/remove", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      if (!response.ok) {
        const result = await readJson(response);
        throw new Error(getApiError(result));
      }

      setCart((current) =>
        current.filter((item) => item.id !== id),
      );
    });
  }

  const total = cart.reduce(
    (sum, item) => sum + calculateLineTotal(item),
    BigInt(0),
  );

  return (
    <div className="app-card overflow-hidden">
      {cart.length === 0 ? (
        <p className="p-6 text-center app-muted">
          سبد خرید شما خالی است.
        </p>
      ) : (
        <>
          {cart.map((item) => (
            <article
              key={item.id}
              className="grid gap-4 border-b border-[var(--border)] p-4 last:border-0 sm:grid-cols-[96px_1fr_auto]"
            >
              <img
                src={item.image}
                alt={item.name}
                loading="lazy"
                className="h-28 w-full rounded-xl bg-[var(--surface-muted)] object-contain sm:h-24 sm:w-20"
              />

              <div className="min-w-0">
                <p className="font-medium">{item.name}</p>

                <p className="app-muted mt-1 text-xs">
                  کد: {item.code}
                </p>

                <p className="mt-2 text-sm text-[var(--cherry)]">
                  {formatPrice(item.price)} تومان
                </p>

                {item.clochePrice != null && (
                  <p className="app-muted mt-1 text-xs">
                    قیمت کلوش: {formatPrice(item.clochePrice)} تومان
                  </p>
                )}

                <div className="mt-4 grid gap-3">
                  <label className="app-label">
                    انتخاب سایز

                    <select
                      className="app-input mt-2"
                      value={item.size || ""}
                      disabled={saving}
                      onChange={(event) =>
                        saveOptions(item.id, {
                          size: event.target.value,
                          clocheSelected: !!item.clocheSelected,
                          customDescription:
                            item.customDescription || "",
                        })
                      }
                    >
                      <option value="">انتخاب سایز</option>

                      {item.sizes.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>

                  {item.clochePrice != null && (
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={!!item.clocheSelected}
                        disabled={saving}
                        onChange={(event) =>
                          saveOptions(item.id, {
                            size: item.size || "",
                            clocheSelected: event.target.checked,
                            customDescription:
                              item.customDescription || "",
                          })
                        }
                      />

                      <span>افزودن کلوش</span>
                    </label>
                  )}

                  <label className="app-label">
                    توضیحات و جزئیات اختصاصی لباس

                    <textarea
                      className="app-input mt-2 resize-y py-3"
                      rows={3}
                      maxLength={MAX_DESCRIPTION_LENGTH}
                      value={item.customDescription || ""}
                      disabled={saving}
                      placeholder="توضیحات موردنظر خود را بنویسید..."
                      onChange={(event) => {
                        const value = event.target.value;

                        setCart((current) =>
                          current.map((currentItem) =>
                            currentItem.id === item.id
                              ? {
                                  ...currentItem,
                                  customDescription: value,
                                }
                              : currentItem,
                          ),
                        );

                        clearError(item.id);
                      }}
                      onBlur={(event) =>
                        saveOptions(item.id, {
                          size: item.size || "",
                          clocheSelected: !!item.clocheSelected,
                          customDescription:
                            event.currentTarget.value,
                        })
                      }
                    />
                  </label>
                </div>

                {errors[item.id] && (
                  <p
                    className="mt-2 text-xs text-red-500"
                    role="alert"
                  >
                    {errors[item.id]}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving || item.quantity <= 1}
                  onClick={() =>
                    changeQuantity(item.id, item.quantity - 1)
                  }
                  className="app-icon-button"
                  aria-label="کاهش تعداد"
                >
                  −
                </button>

                <span className="grid h-10 min-w-10 place-items-center rounded-xl border border-[var(--border)] text-sm">
                  {item.quantity.toLocaleString("fa-IR")}
                </span>

                <button
                  type="button"
                  disabled={saving || item.quantity >= MAX_QUANTITY}
                  onClick={() =>
                    changeQuantity(item.id, item.quantity + 1)
                  }
                  className="app-icon-button"
                  aria-label="افزایش تعداد"
                >
                  +
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => remove(item.id)}
                  className="app-danger-button h-10 px-3 text-xs"
                >
                  حذف
                </button>
              </div>

              <p className="text-left text-sm font-medium text-[var(--cherry)] sm:col-span-3">
                {calculateLineTotal(item).toLocaleString("fa-IR")} تومان
              </p>
            </article>
          ))}

          <p className="p-4 text-left text-lg font-medium">
            مبلغ کل: {total.toLocaleString("fa-IR")} تومان
          </p>
        </>
      )}
    </div>
  );
}
