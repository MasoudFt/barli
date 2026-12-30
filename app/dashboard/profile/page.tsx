import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";
import { updateProfile } from "@/app/auth-actions";
import { connection } from "next/server";

export default async function ProfilePage() {
  await connection();
  
  const cookieStore = await cookies();
  const userId = verifyUserToken(cookieStore.get(USER_COOKIE)?.value);
  if (!userId) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;

  return (
    <section>
      <h1 className="text-3xl font-medium">اطلاعات کاربر</h1>
      <form action={updateProfile} className="app-card mt-6 max-w-2xl p-5">
        <label className="app-label">
          نام و نام خانوادگی
          <input
            name="name"
            defaultValue={user.name}
            className="app-input mt-2"
          />
        </label>
        <label className="app-label mt-4 block">
          شماره موبایل
          <input
            value={user.phone}
            readOnly
            dir="ltr"
            className="app-input mt-2 text-left"
          />
        </label>
        <label className="app-label mt-4 block">
          آدرس
          <textarea
            name="address"
            defaultValue={user.address}
            rows={4}
            className="app-input mt-2 resize-y py-3"
          />
        </label>
        <button type="submit" className="app-primary-button mt-5 h-11 px-6">
          ذخیره تغییرات
        </button>
      </form>
    </section>
  );
}
