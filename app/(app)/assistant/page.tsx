import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getRodiumConfig } from "@/lib/auth/config";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
import { computeSmartAlerts } from "@/lib/analytics/metrics";
import { AssistantClient } from "@/components/assistant/assistant-client";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!isAdmin(user)) redirect("/dashboard");

  const prisma = await getPrisma();
  const rodium = getRodiumConfig();
  const [communities, events, smartAlerts] = await Promise.all([
    prisma.community.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.event.findMany({
      select: {
        id: true,
        title: true,
        community: { select: { name: true } },
      },
      orderBy: { startDate: "desc" },
      take: 30,
    }),
    computeSmartAlerts(user),
  ]);

  return (
    <AssistantClient
      rodiumConfigured={rodium.configured}
      defaultModel={rodium.defaultModel}
      communities={communities}
      events={events.map((e) => ({
        id: e.id,
        title: e.title,
        communityName: e.community?.name ?? 'Sans communauté',
      }))}
      smartAlerts={smartAlerts}
    />
  );
}
