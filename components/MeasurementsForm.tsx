
"use client";

import { useEffect, useState } from "react";

type MeasurementData = {
  height: number | null;
  chest: number | null;
  waist: number | null;
  hips: number | null;
  other: string;
};

type MeasurementResponse = {
  height: number | null;
  chest: number | null;
  waist: number | null;
  hips: number | null;
  other: string;
};

const INITIAL_DATA: MeasurementData = {
  height: null,
  chest: null,
  waist: null,
  hips: null,
  other: "",
};

const FIELDS = [
  ["height", "قد"],
  ["chest", "دور سینه"],
  ["waist", "دور کمر"],
  ["hips", "دور باسن"],
] as const;

function isValidMeasurementValue(
  value: unknown,
): value is number | null {
  return (
    value === null ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value > 0 &&
      value <= 300)
  );
}

function isValidMeasurementResponse(
  value: unknown,
): value is MeasurementResponse {
  if (!value || typeof value !== "object") return false;

  const data = value as Record<string, unknown>;

  return (
    isValidMeasurementValue(data.height) &&
    isValidMeasurementValue(data.chest) &&
    isValidMeasurementValue(data.waist) &&
    isValidMeasurementValue(data.hips) &&
    typeof data.other === "string" &&
    data.other.length <= 2000
  );
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new Error("پاسخ سرور معتبر نیست.");
  }
}

function getErrorMessage(
  data: unknown,
  fallback: string,
): string {
  if (
    data &&
    typeof data === "object" &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error;
  }

  return fallback;
}

export default function MeasurementsForm() {
  const [form, setForm] = useState<MeasurementData>(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    async function loadMeasurements() {
      try {
        const response = await fetch("/api/dashboard/measurements", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        const result: unknown = await readJson(response);

        if (!response.ok) {
          throw new Error(
            getErrorMessage(result, "دریافت اندازه‌ها ناموفق بود."),
          );
        }

        if (
          !result ||
          typeof result !== "object" ||
          !("measurement" in result)
        ) {
          throw new Error("ساختار اطلاعات دریافتی معتبر نیست.");
        }

        const measurement = result.measurement;

        if (measurement === null) {
          if (active) setForm(INITIAL_DATA);
          return;
        }

        if (!isValidMeasurementResponse(measurement)) {
          throw new Error("اطلاعات اندازه‌های بدن معتبر نیست.");
        }

        if (active) {
          setForm({
            height: measurement.height,
            chest: measurement.chest,
            waist: measurement.waist,
            hips: measurement.hips,
            other: measurement.other,
          });
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "خطا در دریافت اطلاعات.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMeasurements();

    return () => {
      active = false;
    };
  }, []);

  function handleChange(name: keyof MeasurementData, value: string) {
    if (name === "other") {
      setForm((previous) => ({
        ...previous,
        other: value,
      }));
    } else {
      const parsed = value === "" ? null : Number(value);

      setForm((previous) => ({
        ...previous,
        [name]: parsed,
      }));
    }

    setError("");
    setSuccess("");
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (saving) return;

    for (const [name, label] of FIELDS) {
      const value = form[name];

      if (
        value !== null &&
        (!Number.isFinite(value) || value <= 0 || value > 300)
      ) {
        setError(`${label} باید بیشتر از صفر و حداکثر ۳۰۰ باشد.`);
        return;
      }
    }

    if (form.other.length > 2000) {
      setError("توضیحات تکمیلی نباید بیشتر از ۲۰۰۰ کاراکتر باشد.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await fetch("/api/dashboard/measurements", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(form),
      });

      const result: unknown = await readJson(response);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(result, "ذخیره اندازه‌ها ناموفق بود."),
        );
      }

      if (
        !result ||
        typeof result !== "object" ||
        !("measurement" in result) ||
        !isValidMeasurementResponse(result.measurement)
      ) {
        throw new Error("اطلاعات ذخیره‌شده معتبر نیست.");
      }

      const measurement = result.measurement;

      setForm({
        height: measurement.height,
        chest: measurement.chest,
        waist: measurement.waist,
        hips: measurement.hips,
        other: measurement.other,
      });

      setSuccess("اندازه‌های بدن با موفقیت ذخیره شد.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در ذخیره اطلاعات.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="app-card mt-6 max-w-3xl p-6 text-sm app-muted">
        در حال دریافت اندازه‌های بدن...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="app-card mt-6 max-w-3xl p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map(([name, label]) => (
          <label key={name} className="app-label">
            {label} (سانتی‌متر)
            <input
              name={name}
              type="number"
              min="0.1"
              max="300"
              step="0.1"
              value={form[name] ?? ""}
              onChange={(event) =>
                handleChange(name, event.target.value)
              }
              className="app-input mt-2"
            />
          </label>
        ))}

        <label className="app-label sm:col-span-2">
          سایر اندازه‌ها
          <textarea
            name="other"
            rows={4}
            maxLength={2000}
            value={form.other}
            onChange={(event) =>
              handleChange("other", event.target.value)
            }
            className="app-input mt-2 resize-y py-3"
            placeholder="توضیحات تکمیلی درباره اندازه‌های بدن..."
          />
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="app-primary-button mt-5 h-11 px-6 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? "در حال ذخیره..." : "ذخیره اندازه‌ها"}
      </button>
    </form>
  );
}
