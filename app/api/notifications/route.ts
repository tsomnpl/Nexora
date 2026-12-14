import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";

const markReadSchema = z.object({
  id: z.string().optional(),
  markAll: z.boolean().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const prisma = await getPrisma();
    const where = isAdmin(user)
      ? {
          OR: [
            { targetRole: "ADMIN_INSTITUT" as const },
            { userId: user.id },
            { targetRole: null, userId: null },
          ],
        }
      : {
          OR: [
            { userId: user.id },
            {
              targetRole: "RESPONSABLE_COMMUNAUTE" as const,
              communityId: user.communityId ?? "__none__",
            },
          ],
        };

    const notifications = await prisma.notification.findMany({
      where,
      include: { community: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const body = markReadSchema.parse(await request.json());
    const prisma = await getPrisma();

    if (body.markAll) {
      await prisma.notification.updateMany({
        where: isAdmin(user)
          ? { isRead: false }
          : {
              isRead: false,
              OR: [
                { userId: user.id },
                {
                  targetRole: "RESPONSABLE_COMMUNAUTE",
                  communityId: user.communityId ?? "__none__",
                },
              ],
            },
        data: { isRead: true },
      });
    } else if (body.id) {
      await prisma.notification.updateMany({
        where: isAdmin(user)
          ? { id: body.id }
          : {
              id: body.id,
              OR: [
                { userId: user.id },
                {
                  targetRole: "RESPONSABLE_COMMUNAUTE",
                  communityId: user.communityId ?? "__none__",
                },
              ],
            },
        data: { isRead: true },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}
