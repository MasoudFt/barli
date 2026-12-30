
"use client";

import { FormEvent, useEffect, useState } from "react";

type Message = {
  id: string;
  sender: "user" | "admin";
  message: string;
  createdAt: string;
};

type Ticket = {
  id: string;
  title: string;
  status: "pending" | "in_progress" | "answered";
  messages: Message[];
  createdAt: string;
  updatedAt: string;
};

function isTicket(value: unknown): value is Ticket {
  if (!value || typeof value !== "object") return false;

  const ticket = value as Record<string, unknown>;

  return (
    typeof ticket.id === "string" &&
    typeof ticket.title === "string" &&
    ["pending", "in_progress", "answered"].includes(
      String(ticket.status),
    ) &&
    typeof ticket.createdAt === "string" &&
    typeof ticket.updatedAt === "string" &&
    Array.isArray(ticket.messages) &&
    ticket.messages.every(
      (item: unknown) =>
        !!item &&
        typeof item === "object" &&
        typeof (item as Record<string, unknown>).id === "string" &&
        ["user", "admin"].includes(
          String((item as Record<string, unknown>).sender),
        ) &&
        typeof (item as Record<string, unknown>).message === "string" &&
        typeof (item as Record<string, unknown>).createdAt === "string",
    )
  );
}

function getStatusLabel(status: Ticket["status"]) {
  switch (status) {
    case "pending":
      return "در انتظار پاسخ";
    case "in_progress":
      return "در حال بررسی";
    case "answered":
      return "پاسخ داده شد";
    default:
      return status;
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("fa-IR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function SupportTicketsPanel() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function initialLoad() {
      try {
        const response = await fetch("/api/support", {
          cache: "no-store",
          signal: controller.signal,
        });

        const data: unknown = await response.json();

        if (!response.ok) {
          const errorMessage =
            data &&
            typeof data === "object" &&
            "message" in data &&
            typeof data.message === "string"
              ? data.message
              : "خطا در دریافت تیکت‌ها.";

          throw new Error(errorMessage);
        }

        if (!Array.isArray(data) || !data.every(isTicket)) {
          throw new Error("ساختار اطلاعات تیکت‌ها معتبر نیست.");
        }

        if (!controller.signal.aborted) {
          setTickets(data);
        }
      } catch (err) {
        if (controller.signal.aborted) return;

        setError(
          err instanceof Error
            ? err.message
            : "خطا در دریافت تیکت‌ها.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void initialLoad();

    return () => {
      controller.abort();
    };
  }, []);

  async function submitTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !message.trim() || submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch("/api/support", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          message: message.trim(),
        }),
      });

      const data: unknown = await response.json();

      if (!response.ok) {
        const errorMessage =
          data &&
          typeof data === "object" &&
          "message" in data &&
          typeof data.message === "string"
            ? data.message
            : "ثبت تیکت انجام نشد.";

        throw new Error(errorMessage);
      }

      if (!isTicket(data)) {
        throw new Error("پاسخ سرور برای ثبت تیکت معتبر نیست.");
      }

      setTickets((current) => [data, ...current]);
      setTitle("");
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "خطا در ثبت تیکت.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function submitReply(
    event: FormEvent<HTMLFormElement>,
    ticketId: string,
  ) {
    event.preventDefault();

    const reply = replies[ticketId]?.trim();

    if (!reply || replyingId) return;

    try {
      setReplyingId(ticketId);
      setError("");

      const response = await fetch(
        `/api/support/${ticketId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ message: reply }),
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
            : "ارسال پیام انجام نشد.";

        throw new Error(errorMessage);
      }

      if (
        !data ||
        typeof data !== "object" ||
        typeof (data as Record<string, unknown>).id !== "string" ||
        typeof (data as Record<string, unknown>).message !== "string" ||
        !["user", "admin"].includes(
          String((data as Record<string, unknown>).sender),
        ) ||
        typeof (data as Record<string, unknown>).createdAt !== "string"
      ) {
        throw new Error("پاسخ سرور برای ارسال پیام معتبر نیست.");
      }

      const newMessage = data as Message;

      setTickets((current) =>
        current.map((ticket) =>
          ticket.id === ticketId
            ? {
                ...ticket,
                status: "pending",
                messages: [...ticket.messages, newMessage],
                updatedAt: newMessage.createdAt,
              }
            : ticket,
        ),
      );

      setReplies((current) => ({
        ...current,
        [ticketId]: "",
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "خطا در ارسال پیام.",
      );
    } finally {
      setReplyingId(null);
    }
  }

  return (
    <section className="mt-5 grid gap-5 lg:grid-cols-[320px_1fr]">
      <form
        onSubmit={submitTicket}
        className="h-fit rounded-2xl border border-[#7a2030]/10 bg-[#fffaf2] p-5"
      >
        <h2 className="mb-5 text-lg font-medium">
          ثبت تیکت پشتیبانی
        </h2>

        <label className="block text-xs font-semibold">
          عنوان تیکت
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={120}
            className="mt-2 h-11 w-full rounded-xl border border-[#7a2030]/15 bg-transparent px-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <label className="mt-4 block text-xs font-semibold">
          متن پیام
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            required
            maxLength={5000}
            rows={5}
            className="mt-2 w-full resize-y rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 outline-none focus:border-[#7a2030]"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="mt-5 h-11 w-full rounded-full bg-[#7a2030] text-xs font-semibold text-white transition hover:bg-[#5d1724] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? "در حال ارسال..." : "ارسال تیکت"}
        </button>
      </form>

      <div className="overflow-hidden rounded-2xl border border-[#7a2030]/10 bg-[#fffaf2]">
        <h2 className="border-b border-[#7a2030]/10 p-5 text-lg font-medium">
          تیکت‌های پشتیبانی
        </h2>

        {error && (
          <div className="m-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-6 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="p-8 text-center text-sm text-[#241f1f]/50">
            در حال دریافت تیکت‌ها...
          </p>
        ) : tickets.length === 0 ? (
          <p className="p-8 text-center text-sm text-[#241f1f]/50">
            هنوز تیکتی ثبت نکرده‌اید.
          </p>
        ) : (
          tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="border-b border-[#7a2030]/8 p-5 last:border-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    #{ticket.id.slice(-6)} — {ticket.title}
                  </p>
                  <p className="mt-2 text-[10px] text-[#241f1f]/45">
                    {formatDate(ticket.createdAt)}
                  </p>
                </div>

                <span className="shrink-0 rounded-full border border-[#7a2030]/15 bg-[#7a2030]/5 px-3 py-1 text-[10px] font-semibold text-[#7a2030]">
                  {getStatusLabel(ticket.status)}
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {ticket.messages.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl p-3 ${
                      item.sender === "admin"
                        ? "bg-[#7a2030]/8"
                        : "bg-[#241f1f]/5"
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {item.sender === "admin"
                          ? "پشتیبانی BARLI"
                          : "شما"}
                      </span>

                      <span className="text-[10px] text-[#241f1f]/45">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap text-xs leading-7 text-[#241f1f]/75">
                      {item.message}
                    </p>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(event) =>
                  submitReply(event, ticket.id)
                }
                className="mt-4 flex flex-col gap-2"
              >
                <textarea
                  value={replies[ticket.id] || ""}
                  onChange={(event) =>
                    setReplies((current) => ({
                      ...current,
                      [ticket.id]: event.target.value,
                    }))
                  }
                  rows={2}
                  maxLength={5000}
                  placeholder="پیام پیگیری خود را بنویسید..."
                  className="w-full resize-y rounded-xl border border-[#7a2030]/15 bg-transparent px-3 py-3 text-xs outline-none focus:border-[#7a2030]"
                />

                <button
                  type="submit"
                  disabled={
                    replyingId === ticket.id ||
                    !replies[ticket.id]?.trim()
                  }
                  className="h-10 self-end rounded-full bg-[#7a2030] px-5 text-xs font-semibold text-white transition hover:bg-[#5d1724] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {replyingId === ticket.id
                    ? "در حال ارسال..."
                    : "ارسال پیام"}
                </button>
              </form>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
