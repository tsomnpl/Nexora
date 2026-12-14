import type { NotificationCategory, Role } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { getAdminAllowlistEmails, isAdminAllowlistConfigured } from "@/lib/auth/admin-emails";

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

/** Admins actifs en base, filtrés par allowlist si configurée. */
export async function listAuthorizedAdminUsers(): Promise<
  Array<{ id: string; email: string; fullName: string }>
> {
  const prisma = await getPrisma();
  const admins = await prisma.user.findMany({
    where: { role: "ADMIN_INSTITUT", isActive: true },
    select: { id: true, email: true, fullName: true },
  });
  if (!isAdminAllowlistConfigured()) return admins;
  const allow = new Set(getAdminAllowlistEmails());
  return admins.filter((a) => allow.has(a.email.trim().toLowerCase()));
}

/** Une notification personnelle par administrateur autorisé (source de vérité Postgres). */
export async function notifyAuthorizedAdmins(params: {
  category: NotificationCategory;
  title: string;
  message: string;
  resourceUrl?: string | null;
  excludeUserId?: string | null;
}): Promise<number> {
  const admins = await listAuthorizedAdminUsers();
  const targets = admins.filter((a) => a.id !== params.excludeUserId);
  if (targets.length === 0) return 0;

  const prisma = await getPrisma();
  await prisma.notification.createMany({
    data: targets.map((a) => ({
      userId: a.id,
      category: params.category,
      title: params.title,
      message: params.message,
      resourceUrl: params.resourceUrl ?? null,
    })),
  });
  return targets.length;
}

export function notificationScopeWhere(user: {
  id: string;
  role: Role;
  communityId: string | null;
  isAdmin: boolean;
}) {
  if (user.isAdmin) {
    return {
      OR: [
        { userId: user.id },
        { targetRole: "ADMIN_INSTITUT" as const, userId: null },
      ],
    };
  }
  if (user.role === "RESPONSABLE_COMMUNAUTE") {
    return {
      OR: [
        { userId: user.id },
        {
          targetRole: "RESPONSABLE_COMMUNAUTE" as const,
          userId: null,
          communityId: user.communityId ?? "__none__",
        },
      ],
    };
  }
  // Visiteur : uniquement ses notifications personnelles
  return { userId: user.id };
}
