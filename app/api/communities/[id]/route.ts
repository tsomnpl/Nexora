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

    const communityMeta = await prisma.community.findUnique({
      where: { id },
      select: {
        id: true,
        isPublic: true,
        status: true,
      },
    });

    if (!communityMeta) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }

    if (!canViewCommunity(user, communityMeta)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Accès refusé aux données privées d'une autre communauté.",
      );
    }

    const canSeePrivateCommunityData =
      isAdmin(user) ||
      (user.role === "RESPONSABLE_COMMUNAUTE" && user.communityId === id);

    // VISITEUR / lecteurs hors communauté : uniquement événements publics validés.
    const eventsWhere = canSeePrivateCommunityData
      ? undefined
      : {
          visibility: "PUBLIC" as const,
          status: { in: ["APPROVED" as const, "COMPLETED" as const] },
        };

    const community = await prisma.community.findUnique({
      where: { id },
      include: {
        members: canSeePrivateCommunityData
          ? { orderBy: { isPrimary: "desc" } }
          : false,
        events: {
          where: eventsWhere,
          orderBy: { startDate: "desc" },
          ...(canSeePrivateCommunityData
            ? {
                include: {
                  _count: { select: { participants: true } },
                },
              }
            : {}),
        },
        conventions: canSeePrivateCommunityData
          ? {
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
            }
          : false,
        documents: canSeePrivateCommunityData
          ? {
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
            }
          : false,
      },
    });

    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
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
        members: canSeePrivateCommunityData ? community.members : [],
        conventions: canSeePrivateCommunityData
          ? community.conventions.map((conv) => ({
              ...conv,
              expiry: computeConventionExpiry(conv.endDate, conv.status),
            }))
          : [],
        documents: canSeePrivateCommunityData ? community.documents : [],
        // Masque les coordonnées sensibles aux visiteurs
        email: canSeePrivateCommunityData ? community.email : null,
        phone: canSeePrivateCommunityData ? community.phone : null,
        responsibleEmail: canSeePrivateCommunityData
          ? community.responsibleEmail
          : null,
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
        "Seul un administrateur peut archiver ou supprimer une communauté.",
      );
    }

    const prisma = await getPrisma();
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode") ?? "archive";

    if (mode === "hard") {
      const existing = await prisma.community.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          _count: {
            select: {
              events: true,
              conventions: true,
              documents: true,
              members: true,
              users: true,
            },
          },
        },
      });
      if (!existing) {
        throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
      }

      const deps =
        existing._count.events +
        existing._count.conventions +
        existing._count.documents +
        existing._count.users;
      if (deps > 0) {
        throw new AuthorizationError(
          409,
          "HAS_DEPENDENCIES",
          `Suppression définitive refusée : ${existing._count.events} événement(s), ${existing._count.conventions} convention(s), ${existing._count.documents} document(s), ${existing._count.users} compte(s) lié(s). Archivez la communauté à la place.`,
        );
      }

      await prisma.communityMember.deleteMany({ where: { communityId: id } });
      await prisma.community.delete({ where: { id } });

      await recordAuditLog({
        user,
        action: "COMMUNITY_DELETED",
        entityType: "Community",
        entityId: id,
        metadata: { name: existing.name, mode: "hard" },
      });

      return NextResponse.json({ deleted: true, id });
    }

    const archived = await prisma.community.update({
      where: { id },
      data: { status: "ARCHIVEE", isPublic: false },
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
