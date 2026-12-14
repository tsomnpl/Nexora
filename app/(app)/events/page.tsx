import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
import { EventsClient } from "@/components/events/events-client";

export const dynamic = "force-dynamic";

export default async function EventsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");

  const prisma = await getPrisma();
  const communities = await prisma.community.findMany({
    where: isAdmin(user) ? {} : { id: user.communityId ?? "__none__" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <EventsClient
      isAdmin={isAdmin(user)}
      userCommunityId={user.communityId}
      communities={communities}
    />
  );
}
