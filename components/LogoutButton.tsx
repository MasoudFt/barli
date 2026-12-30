
"use client";

import { useState } from "react";

export default function LogoutButton({
  action,
  danger = false,
}: {
  action: () => Promise<void>;
  danger?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (pending) return;

    setPending(true);
    setError("");

    try {
      try {
        localStorage.removeItem("spatial_user");
      } catch {
        // خطای localStorage نباید مانع خروج شود.
      }

      await action();
    } catch (err) {
      console.error("Logout failed:", err);
      setError("خروج انجام نشد. دوباره تلاش کنید.");
      setPending(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleLogout}>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={
            danger
              ? "h-10 rounded-md border border-red-700/30 px-4 text-xs font-semibold text-red-700 transition hover:bg-red-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              : "h-10 rounded-md border border-black/15 px-4 text-xs font-semibold transition hover:bg-[#171717] hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          }
        >
          {pending ? "در حال خروج..." : "خروج"}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
