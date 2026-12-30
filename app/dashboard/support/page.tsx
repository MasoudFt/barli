import SupportTicketsPanel from "@/components/SupportTicketsPanel";
import { connection } from "next/server";
export default async function SupportPage() {
  await connection();
  return (
    <section data-support-page="true">
      <h1 className="text-3xl font-medium">تیکت‌های پشتیبانی</h1>
      <SupportTicketsPanel />
    </section>
  );
}
