import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { isClerkConfigured, isRodiumConfigured } from "@/lib/auth/config";
import { getDatabaseMode, getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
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

  const [previewCommunities, unreadNotifications] = await Promise.all([
    !clerkConfigured
      ? prisma.community.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.notification.count({
      where: admin
        ? {
            isRead: false,
            OR: [
              { targetRole: "ADMIN_INSTITUT" },
              { userId: user.id },
              { targetRole: null, userId: null },
            ],
          }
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
