import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";
import { isAdmin } from "@/lib/permissions/rbac";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  if (user.role === "VISITEUR") {
    redirect("/");
  }

  const prisma = await getPrisma();
  const [metrics, alerts, communities] = await Promise.all([
    getDashboardMetrics({ user, periodDays: 365 }),
    computeSmartAlerts(user),
    isAdmin(user)
      ? prisma.community.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <DashboardClient
      initialMetrics={metrics}
      initialAlerts={alerts}
      communities={communities}
      isAdmin={isAdmin(user)}
    />
  );
}
