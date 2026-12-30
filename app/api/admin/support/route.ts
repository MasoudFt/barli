import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/src/lib/prisma";
import { ADMIN_COOKIE, verifyAdminToken } from "@/lib/admin-auth";
import { connection } from "next/server";


const MAX_TICKETS = 100;

export async function GET() {
  await connection();
  try {
    const cookieStore = await cookies();

    const isAdmin = verifyAdminToken(
      cookieStore.get(ADMIN_COOKIE)?.value,
    );

    if (!isAdmin) {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز است." },
        { status: 401 },
      );
    }

    const [tickets, pendingCount] = await prisma.$transaction([
      prisma.supportTicket.findMany({
        take: MAX_TICKETS,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
            },
          },
          messages: {
            select: {
              id: true,
              ticketId: true,
              sender: true,
              message: true,
              createdAt: true,
            },
            orderBy: {
              createdAt: "asc",
            },
          },
        },
        orderBy: [
          { updatedAt: "desc" },
          { id: "desc" },
        ],
      }),

      prisma.supportTicket.count({
        where: {
          status: "pending",
        },
      }),
    ]);

    return NextResponse.json(
      {
        tickets,
        pendingCount,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("GET admin support:", error);

    return NextResponse.json(
      { message: "خطا در دریافت تیکت‌ها." },
      { status: 500 },
    );
  }
}