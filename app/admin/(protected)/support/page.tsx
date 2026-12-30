
"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

type TicketStatus = "pending" | "in_progress" | "answered";

type SupportMessage = {
  id: string;
  sender: "user" | "admin";
  message: string;
  createdAt: string;
};

type Ticket = {
  id: string;
  title: string;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
  };
  messages: SupportMessage[];
};

type SupportApiResponse = {
  tickets: Ticket[];
  pendingCount: number;
};

type StatusFilter = "all" | TicketStatus;

function statusLabel(status: TicketStatus) {
  switch (status) {
    case "pending":
      return "در انتظار پاسخ";
    case "in_progress":
      return "در حال بررسی";
    case "answered":
      return "پاسخ داده شد";
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function isSupportApiResponse(
  data: unknown,
): data is SupportApiResponse {
  if (!data || typeof data !== "object") return false;

  const value = data as Record<string, unknown>;

  return (
    Array.isArray(value.tickets) &&
    typeof value.pendingCount === "number" &&
    Number.isSafeInteger(value.pendingCount) &&
    value.pendingCount >= 0
  );
}

export default function AdminSupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [totalPendingCount, setTotalPendingCount] = useState(0);
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [statuses, setStatuses] = useState<Record<string, TicketStatus>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const inProgressCount = tickets.filter(
    (ticket) => ticket.status === "in_progress",
  ).length;

  const answeredCount = tickets.filter(
    (ticket) => ticket.status === "answered",
  ).length;

  const filteredTickets = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const matchesStatus =
        statusFilter === "all" || ticket.status === statusFilter;

      const searchableValues = [
        ticket.title,
        ticket.user.name,
        ticket.user.email,
        ticket.user.phone,
        ...ticket.messages.map((item) => item.message),
      ];

      const matchesSearch =
        !searchValue ||
        searchableValues.some((value) =>
          value?.toLowerCase().includes(searchValue),
        );

      return matchesStatus && matchesSearch;
    });
  }, [tickets, search, statusFilter]);

  const loadTickets = useCallback(async () => {
    try {
      setError("");

      const response = await fetch("/api/admin/support", {
        cache: "no-store",
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "دریافت تیکت‌ها ناموفق بود.";

        throw new Error(message);
      }

      if (!isSupportApiResponse(data)) {
        throw new Error("ساختار اطلاعات دریافتی معتبر نیست.");
      }

      setTickets(data.tickets);
      setTotalPendingCount(data.pendingCount);

      setStatuses((current) => {
        const next: Record<string, TicketStatus> = {};

        for (const ticket of data.tickets) {
          next[ticket.id] =
            current[ticket.id] === ticket.status
              ? current[ticket.id]
              : ticket.status;
        }

        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "خطا در دریافت تیکت‌ها.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialLoad() {
      try {
        const response = await fetch("/api/admin/support", {
          cache: "no-store",
        });

        const data: unknown = await response.json();

        if (!response.ok) {
          const message =
            data &&
            typeof data === "object" &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : "دریافت تیکت‌ها ناموفق بود.";

          throw new Error(message);
        }

        if (!isSupportApiResponse(data)) {
          throw new Error("ساختار اطلاعات دریافتی معتبر نیست.");
        }

        if (!active) return;

        setTickets(data.tickets);
        setTotalPendingCount(data.pendingCount);

        setStatuses((current) => {
          const next: Record<string, TicketStatus> = {};

          for (const ticket of data.tickets) {
            next[ticket.id] =
              current[ticket.id] === ticket.status
                ? current[ticket.id]
                : ticket.status;
          }

          return next;
        });

        setError("");
      } catch (err) {
        if (!active) return;

        setError(
          err instanceof Error
            ? err.message
            : "خطا در دریافت تیکت‌ها.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialLoad();

    return () => {
      active = false;
    };
  }, []);

  async function updateTicket(
    event: FormEvent<HTMLFormElement>,
    ticket: Ticket,
  ) {
    event.preventDefault();

    if (savingId) return;

    const message = replies[ticket.id]?.trim() || "";
    const status = statuses[ticket.id] || ticket.status;

    if (!message && status === ticket.status) return;

    try {
      setSavingId(ticket.id);
      setError("");

      const response = await fetch(
        `/api/admin/support/${ticket.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(message ? { message } : {}),
            ...(status !== ticket.status ? { status } : {}),
          }),
        },
      );

      const data: unknown = await response.json();

      if (!response.ok) {
        const errorMessage =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "ذخیره تغییرات ناموفق بود.";

        throw new Error(errorMessage);
      }

      if (
        !data ||
        typeof data !== "object" ||
        !("id" in data) ||
        data.id !== ticket.id ||
        !("status" in data) ||
        !["pending", "in_progress", "answered"].includes(
          String(data.status),
        ) ||
        !("messages" in data) ||
        !Array.isArray(data.messages)
      ) {
        throw new Error("پاسخ دریافتی از سرور معتبر نیست.");
      }

      const updatedTicket = data as Ticket;

      setTickets((current) =>
        current.map((item) =>
          item.id === ticket.id ? updatedTicket : item,
        ),
      );

      setReplies((current) => ({
        ...current,
        [ticket.id]: "",
      }));

      setStatuses((current) => ({
        ...current,
        [ticket.id]: updatedTicket.status,
      }));

      if (ticket.status === "pending" && updatedTicket.status !== "pending") {
        setTotalPendingCount((current) => Math.max(0, current - 1));
      } else if (
        ticket.status !== "pending" &&
        updatedTicket.status === "pending"
      ) {
        setTotalPendingCount((current) => current + 1);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "خطا در ذخیره تغییرات.",
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-5 py-8 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium">مدیریت تیکت‌ها</h1>
          <p className="app-muted mt-2 text-sm">
            مشاهده و پاسخ‌گویی به درخواست‌های کاربران
          </p>
        </div>

        <button
          type="button"
          onClick={loadTickets}
          disabled={loading}
          className="app-outline-button px-5 py-2 text-xs disabled:opacity-50"
        >
          بروزرسانی
        </button>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="app-card p-4">
          <p className="app-muted text-xs">کل تیکت‌ها</p>
          <p className="mt-2 text-2xl font-semibold">{tickets.length}</p>
        </div>

        <div className="app-card p-4">
          <p className="app-muted text-xs">در انتظار پاسخ</p>
          <p className="mt-2 text-2xl font-semibold">
            {totalPendingCount}
          </p>
        </div>

        <div className="app-card p-4">
          <p className="app-muted text-xs">در حال بررسی</p>
          <p className="mt-2 text-2xl font-semibold">
            {inProgressCount}
          </p>
        </div>

        <div className="app-card p-4">
          <p className="app-muted text-xs">پاسخ داده‌شده</p>
          <p className="mt-2 text-2xl font-semibold">
            {answeredCount}
          </p>
        </div>
      </div>

      <div className="app-card mt-5 grid gap-3 p-4 md:grid-cols-[1fr_220px]">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="جست‌وجو در عنوان، نام، ایمیل یا متن پیام..."
          className="app-input w-full"
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as StatusFilter)
          }
          className="app-input w-full"
        >
          <option value="all">همه تیکت‌ها</option>
          <option value="pending">در انتظار پاسخ</option>
          <option value="in_progress">در حال بررسی</option>
          <option value="answered">پاسخ داده‌شده</option>
        </select>
      </div>

      <p className="app-muted mt-4 text-xs">
        نمایش {filteredTickets.length} تیکت از {tickets.length} تیکت اخیر
      </p>

      {loading ? (
        <p className="app-muted py-12 text-center text-sm">
          در حال دریافت تیکت‌ها...
        </p>
      ) : tickets.length === 0 ? (
        <div className="app-card mt-6 p-10 text-center">
          <p className="app-muted text-sm">
            هنوز تیکتی ثبت نشده است.
          </p>
        </div>
      ) : filteredTickets.length === 0 ? (
        <div className="app-card mt-6 p-10 text-center">
          <p className="app-muted text-sm">
            تیکتی با این مشخصات پیدا نشد.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {filteredTickets.map((ticket) => (
            <article
              key={ticket.id}
              className="app-card p-5 md:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-medium">
                    #{ticket.id.slice(-6)} — {ticket.title}
                  </h2>

                  <div className="app-muted mt-3 space-y-1 text-xs">
                    <p>نام کاربر: {ticket.user.name}</p>
                    <p>ایمیل: {ticket.user.email}</p>

                    {ticket.user.phone && (
                      <p>تلفن: {ticket.user.phone}</p>
                    )}

                    <p>تاریخ ثبت: {formatDate(ticket.createdAt)}</p>
                  </div>
                </div>

                <span className="app-status">
                  {statusLabel(ticket.status)}
                </span>
              </div>

              <div className="my-5 border-t border-[var(--border)]" />

              <h3 className="mb-3 text-sm font-medium">
                مکاتبات تیکت
              </h3>

              <div className="space-y-3">
                {ticket.messages.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl p-4 ${
                      item.sender === "admin"
                        ? "bg-[var(--cherry-soft)]"
                        : "bg-[var(--surface-muted)]"
                    }`}
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {item.sender === "admin"
                          ? "پشتیبانی BARLI"
                          : ticket.user.name}
                      </span>

                      <span className="app-muted text-[10px]">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-7">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(event) => updateTicket(event, ticket)}
                className="mt-5 border-t border-[var(--border)] pt-5"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="app-label">
                    وضعیت تیکت

                    <select
                      value={statuses[ticket.id] || ticket.status}
                      onChange={(event) =>
                        setStatuses((current) => ({
                          ...current,
                          [ticket.id]: event.target.value as TicketStatus,
                        }))
                      }
                      className="app-input mt-2 w-full"
                    >
                      <option value="pending">در انتظار پاسخ</option>
                      <option value="in_progress">در حال بررسی</option>
                      <option value="answered">پاسخ داده شد</option>
                    </select>
                  </label>
                </div>

                <label className="app-label mt-4 block">
                  پاسخ ادمین

                  <textarea
                    value={replies[ticket.id] || ""}
                    onChange={(event) =>
                      setReplies((current) => ({
                        ...current,
                        [ticket.id]: event.target.value,
                      }))
                    }
                    rows={3}
                    maxLength={5000}
                    placeholder="پاسخ خود را برای کاربر بنویسید..."
                    className="app-input mt-2 w-full resize-y"
                  />
                </label>

                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={
                      savingId === ticket.id ||
                      (!replies[ticket.id]?.trim() &&
                        (statuses[ticket.id] || ticket.status) ===
                          ticket.status)
                    }
                    className="app-primary-button px-6 py-3 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {savingId === ticket.id
                      ? "در حال ذخیره..."
                      : "ذخیره تغییرات"}
                  </button>
                </div>
              </form>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
