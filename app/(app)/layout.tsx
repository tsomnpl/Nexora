import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isClerkConfigured, isRodiumConfigured } from "@/lib/auth/config";
import { getDatabaseMode, getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
import { notificationScopeWhere } from "@/lib/notifications/service";
import { AppShell } from "@/components/layout/app-shell";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/sign-in");
  }

  const clerkConfigured = isClerkConfigured();
  const prisma = await getPrisma();
  const admin = isAdmin(user);
  const notifScope = notificationScopeWhere({
    id: user.id,
    role: user.role,
    communityId: user.communityId,
    isAdmin: admin,
  });

  const [previewCommunities, unreadNotifications] = await Promise.all([
    !clerkConfigured
      ? prisma.community.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.notification.count({
      where: { ...notifScope, isRead: false },
    }),
  ]);

  return (
    <AppShell
      user={user}
      effectiveIsAdmin={admin}
      clerkConfigured={clerkConfigured}
      rodiumConfigured={isRodiumConfigured()}
      databaseMode={getDatabaseMode()}
      previewCommunities={previewCommunities}
      unreadNotifications={unreadNotifications}
    >
      {children}
    </AppShell>
  );
}
