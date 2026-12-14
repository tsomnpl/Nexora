import type { NotificationCategory, Role } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";

export async function createNotification(params: {
  userId?: string | null;
  targetRole?: Role | null;
  communityId?: string | null;
  category: NotificationCategory;
  title: string;
  message: string;
  resourceUrl?: string | null;
}): Promise<void> {
  try {
    const prisma = await getPrisma();
    await prisma.notification.create({
      data: {
        userId: params.userId ?? null,
        targetRole: params.targetRole ?? null,
        communityId: params.communityId ?? null,
        category: params.category,
        title: params.title,
        message: params.message,
        resourceUrl: params.resourceUrl ?? null,
      },
    });
  } catch (error) {
    console.error("[NEXORA Notification] Échec création notification :", error);
  }
}
