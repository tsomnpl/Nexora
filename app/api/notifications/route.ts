import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { notificationScopeWhere } from "@/lib/notifications/service";

const markReadSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const prisma = await getPrisma();
    const scope = notificationScopeWhere({
      id: user.id,
      role: user.role,
      communityId: user.communityId,
      isAdmin: isAdmin(user),
    });

    const notifications = await prisma.notification.findMany({
      where: scope,
      include: { community: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 80,
    });

    const unreadCount = await prisma.notification.count({
      where: { ...scope, isRead: false },
    });

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const body = markReadSchema.parse(await request.json());
    const prisma = await getPrisma();
    const scope = notificationScopeWhere({
      id: user.id,
      role: user.role,
      communityId: user.communityId,
      isAdmin: isAdmin(user),
    });

    if (body.markAll) {
      await prisma.notification.updateMany({
        where: { ...scope, isRead: false },
        data: { isRead: true },
      });
    } else if (body.id) {
      await prisma.notification.updateMany({
        where: { AND: [scope, { id: body.id }] },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
