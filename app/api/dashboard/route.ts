import { NextResponse } from "next/server";
import { requireAuth, requireRole, handleApiError } from "@/lib/permissions/rbac";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const { searchParams } = new URL(request.url);
    const periodDays = Number(searchParams.get("periodDays") ?? "365");
    const communityId = searchParams.get("communityId") || null;

    const [metrics, smartAlerts] = await Promise.all([
      getDashboardMetrics({
        user,
        periodDays: Number.isFinite(periodDays) ? periodDays : 365,
        communityId,
      }),
      computeSmartAlerts(user),
    ]);

    return NextResponse.json({
      metrics,
      smartAlerts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
