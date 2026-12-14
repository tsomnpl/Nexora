import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canViewAuditLogs,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!canViewAuditLogs(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Les journaux d'activité sensibles sont strictement réservés aux administrateurs.",
      );
    }

    const prisma = await getPrisma();
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType")?.trim() || undefined;

    const logs = await prisma.auditLog.findMany({
      where: entityType ? { entityType } : {},
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ logs });
  } catch (error) {
    return handleApiError(error);
  }
}
