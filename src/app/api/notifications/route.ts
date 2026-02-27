import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { id: string; orgId: string };
  const { searchParams } = new URL(request.url);
  const unreadOnly = searchParams.get("unreadOnly") === "true";

  const whereClause: Record<string, unknown> = {
    orgId: user.orgId,
    userId: user.id,
  };

  if (unreadOnly) {
    whereClause.read = false;
  }

  const notifications = await prisma.notification.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const unreadCount = await prisma.notification.count({
    where: {
      orgId: user.orgId,
      userId: user.id,
      read: false,
    },
  });

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { id: string; orgId: string };
    const body = await request.json();
    const { notificationId, markAllRead } = body;

    if (markAllRead) {
      await prisma.notification.updateMany({
        where: {
          orgId: user.orgId,
          userId: user.id,
          read: false,
        },
        data: { read: true },
      });

      return NextResponse.json({ success: true });
    }

    if (notificationId) {
      await prisma.notification.update({
        where: { id: notificationId },
        data: { read: true },
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json(
      { error: "Provide notificationId or markAllRead" },
      { status: 400 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}

// POST - Create notification (internal use / auto-notify)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }
    const body = await request.json();
    const { userId, type, title, message, link } = body;

    const user = session.user as { orgId: string };

    const notification = await prisma.notification.create({
      data: {
        orgId: user.orgId,
        userId: userId || (session.user as { id: string }).id,
        type: type || "info",
        title: title || "Notification",
        message: message || "",
        link: link || null,
      },
    });

    return NextResponse.json(notification, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
