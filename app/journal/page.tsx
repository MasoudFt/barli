import Link from "next/link";

export default function JournalPage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[#f4efe6] text-[#241f1f]">
      <header className="border-b border-[#7a2030]/10">
        <div className="mx-auto flex h-20 max-w-4xl items-center justify-between px-5">
          <Link href="/" className="text-base font-bold tracking-[0.14em]">
            بارلی گالری
          </Link>
          <Link href="/clothing" className="text-xs text-[#7a2030]">
            محصولات
          </Link>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-5 py-12 md:py-20">
        <p className="text-xs text-[#7a2030]">مجله بارلی گالری</p>
        <h1 className="mt-3 text-4xl font-medium md:text-5xl">مجله</h1>
        <article className="mt-10 rounded-2xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 md:p-8">
          <p className="text-xs text-[#241f1f]/40">۲۴ آذر ۱۴۰۵</p>
          <h2 className="mt-3 text-2xl font-medium">
            هویت مد امروزی در فضاهای مینیمال
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[#241f1f]/60">
            برشی آرام، منسوجات سنگین و ترکیب‌های کاربردی؛ دنیای پوشاک اسپشیال
            ریل حول حرکت، تناسب و زندگی شهری شکل گرفته است.
          </p>
        </article>
      </div>
    </main>
  );
}
