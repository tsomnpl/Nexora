import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  canViewCommunity,
  canManageCommunity,
  canArchiveCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { updateCommunitySchema } from "@/lib/validations/schemas";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import { recordAuditLog } from "@/lib/audit/logger";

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
      include: {
        members: { orderBy: { isPrimary: "desc" } },
        events: {
          orderBy: { startDate: "desc" },
          include: {
            _count: { select: { participants: true } },
          },
        },
        conventions: {
          where: isAdmin(user) ? {} : { isSharedWithCommunity: true },
          orderBy: { endDate: "asc" },
          include: {
            document: {
              select: {
                id: true,
                title: true,
                fileName: true,
                mimeType: true,
                fileSize: true,
                isSharedWithCommunity: true,
              },
            },
          },
        },
        documents: {
          where: isAdmin(user) ? {} : { isSharedWithCommunity: true },
          select: {
            id: true,
            title: true,
            fileName: true,
            mimeType: true,
            fileSize: true,
            isSharedWithCommunity: true,
            createdAt: true,
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }

    if (!canViewCommunity(user, community)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Accès refusé aux données privées d'une autre communauté.",
      );
    }

    const completedEvents = community.events.filter(
      (e) => e.status === "COMPLETED",
    );
    const cumulativeParticipants = completedEvents.reduce(
      (sum, e) => sum + e.participantCount,
      0,
    );

    return NextResponse.json({
      community: {
        ...community,
        conventions:
          user.role === "VISITEUR"
            ? []
            : community.conventions.map((conv) => ({
                ...conv,
                expiry: computeConventionExpiry(conv.endDate, conv.status),
              })),
        documents: user.role === "VISITEUR" ? [] : community.documents,
        stats: {
          totalEvents: community.events.length,
          completedEvents: completedEvents.length,
          upcomingEvents: community.events.filter(
            (e) => e.status === "APPROVED" && e.startDate >= new Date(),
          ).length,
          cumulativeParticipants,
          averageParticipants:
            completedEvents.length > 0
              ? Math.round(cumulativeParticipants / completedEvents.length)
              : 0,
        },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id } = await context.params;

    if (!canManageCommunity(user, id)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous ne pouvez modifier que les informations autorisées de votre communauté.",
      );
    }

    const parsed = updateCommunitySchema.parse(await request.json());
    const prisma = await getPrisma();

    // Un responsable ne peut pas changer le statut institutionnel ou la visibilité publique
    const updateData: Prisma.CommunityUpdateInput = {
      ...(parsed.description !== undefined ? { description: parsed.description } : {}),
      ...(parsed.phone !== undefined ? { phone: parsed.phone || null } : {}),
      ...(parsed.website !== undefined ? { website: parsed.website || null } : {}),
      ...(parsed.location !== undefined ? { location: parsed.location } : {}),
      ...(parsed.socialLinks !== undefined
        ? { socialLinks: parsed.socialLinks as Prisma.InputJsonValue }
        : {}),
      ...(isAdmin(user)
        ? {
            ...(parsed.name !== undefined ? { name: parsed.name } : {}),
            ...(parsed.domain !== undefined ? { domain: parsed.domain } : {}),
            ...(parsed.email !== undefined ? { email: parsed.email } : {}),
            ...(parsed.responsibleName !== undefined
              ? { responsibleName: parsed.responsibleName }
              : {}),
            ...(parsed.responsibleEmail !== undefined
              ? { responsibleEmail: parsed.responsibleEmail }
              : {}),
            ...(parsed.status !== undefined ? { status: parsed.status } : {}),
            ...(parsed.isPublic !== undefined ? { isPublic: parsed.isPublic } : {}),
          }
        : {}),
    };

    const updated = await prisma.community.update({
      where: { id },
      data: updateData,
    });

    await recordAuditLog({
      user,
      action: "COMMUNITY_UPDATED",
      entityType: "Community",
      entityId: id,
      metadata: { fields: Object.keys(updateData) },
    });

    return NextResponse.json({ community: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id } = await context.params;

    if (!canArchiveCommunity(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut archiver une communauté.",
      );
    }

    const prisma = await getPrisma();
    const archived = await prisma.community.update({
      where: { id },
      data: { status: "ARCHIVED", isPublic: false },
    });

    await recordAuditLog({
      user,
      action: "COMMUNITY_ARCHIVED",
      entityType: "Community",
      entityId: id,
      metadata: { name: archived.name },
    });

    return NextResponse.json({ community: archived });
  } catch (error) {
    return handleApiError(error);
  }
}
