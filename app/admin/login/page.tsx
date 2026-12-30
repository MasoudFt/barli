export const instant = false;

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main
      dir="rtl"
      className="grid min-h-screen place-items-center bg-[#f4efe6] px-5 text-[#241f1f]"
    >
      <form
        action="/api/admin/login"
        method="post"
        className="w-full max-w-sm rounded-3xl border border-[#7a2030]/10 bg-[#fffaf2] p-6 shadow-[0_20px_60px_rgba(122,32,48,0.08)] sm:p-8"
      >
        <p className="mb-8 text-xs font-bold tracking-[0.18em]">بارلی گالری</p>
        <h1 className="text-3xl font-medium">ورود مدیر</h1>

        {error && (
          <p className="mt-5 rounded-xl border-r-2 border-[#7a2030] bg-[#7a2030]/8 px-3 py-3 text-sm text-[#7a2030]">
            اطلاعات ورود نامعتبر است.
          </p>
        )}

        <label className="mt-8 block text-[11px] font-semibold">
          ایمیل
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-sm outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="mt-5 block text-[11px] font-semibold">
          رمز عبور
          <input
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-2 h-12 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 text-sm outline-none focus:border-[#7a2030]"
          />
        </label>

        <button
          type="submit"
          className="mt-7 h-12 w-full rounded-full bg-[#7a2030] text-[11px] font-semibold text-white transition hover:bg-[#5d1724]"
        >
          ورود به مدیریت
        </button>
      </form>
    </main>
  );
}
