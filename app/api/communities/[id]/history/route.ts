import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canViewCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    const prisma = await getPrisma();

    const community = await prisma.community.findUnique({
      where: { id },
      select: { id: true, isPublic: true, name: true },
    });

    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }

    if (!canViewCommunity(user, community)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Historique réservé à l'administrateur ou au responsable de la communauté.",
      );
    }

    const logs = await prisma.auditLog.findMany({
      where: {
        entityType: "Community",
        entityId: id,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        action: true,
        actorEmail: true,
        actorRole: true,
        metadata: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      communityId: id,
      communityName: community.name,
      history: logs,
    });
  } catch (error) {
    return handleApiError(error);
  }
}