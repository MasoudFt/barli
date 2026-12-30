
import { connection } from "next/server";
import MeasurementsForm from "@/components/MeasurementsForm";

export default async function MeasurementsPage() {
  await connection();

  return (
    <section>
      <h1 className="text-3xl font-medium">اندازه‌های بدن</h1>

      <MeasurementsForm />

      <p className="app-muted mt-3 text-xs">
        اندازه‌ها بر حسب سانتی‌متر ثبت می‌شوند و فقط برای حساب کاربری شما ذخیره خواهند شد.
      </p>
    </section>
  );
}
