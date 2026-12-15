import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canApproveCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { reviewCommunitySchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import {
  createNotification,
  notifyAuthorizedAdmins,
} from "@/lib/notifications/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canApproveCommunity(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul l'Institut peut approuver ou refuser une communauté.",
      );
    }

    const { id } = await context.params;
    const body = reviewCommunitySchema.parse(await request.json());
    const prisma = await getPrisma();

    const existing = await prisma.community.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
        requestedById: true,
        adminUserId: true,
      },
    });
    if (!existing) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }
    if (existing.status !== "EN_ATTENTE") {
      throw new AuthorizationError(
        409,
        "INVALID_STATE",
        "Seules les communautés en attente peuvent être examinées.",
      );
    }

    if (body.decision === "REFUSEE") {
      const updated = await prisma.community.update({
        where: { id },
        data: {
          status: "REFUSEE",
          rejectionReason: body.rejectionReason?.trim() || "Demande refusée",
          reviewedAt: new Date(),
          isPublic: false,
        },
      });

      if (existing.requestedById) {
        await createNotification({
          userId: existing.requestedById,
          communityId: id,
          category: "COMMUNITY_REFUSED",
          title: `Communauté refusée : ${existing.name}`,
          message:
            body.rejectionReason?.trim() ||
            "L'Institut a refusé la demande de création de communauté.",
          resourceUrl: "/communautes",
        });
      }

      await recordAuditLog({
        user,
        action: "COMMUNITY_REFUSED",
        entityType: "Community",
        entityId: id,
        metadata: { rejectionReason: updated.rejectionReason },
      });

      return NextResponse.json({ community: updated });
    }

    const adminUserId = body.adminUserId ?? existing.adminUserId;
    if (adminUserId) {
      const adminUser = await prisma.user.findUnique({
        where: { id: adminUserId },
        select: { id: true, email: true, fullName: true, isActive: true },
      });
      if (!adminUser?.isActive) {
        throw new AuthorizationError(
          400,
          "INVALID_ADMIN",
          "L'administrateur désigné est introuvable ou inactif.",
        );
      }
    }

    const updated = await prisma.community.update({
      where: { id },
      data: {
        status: "APPROUVEE",
        rejectionReason: null,
        reviewedAt: new Date(),
        isPublic: true,
        ...(adminUserId
          ? {
              adminUserId,
            }
          : {}),
      },
    });

    if (adminUserId) {
      await prisma.communityMembership.upsert({
        where: {
          communityId_userId: { communityId: id, userId: adminUserId },
        },
        create: {
          communityId: id,
          userId: adminUserId,
          status: "ACCEPTEE",
          canCreateEvents: true,
          decidedAt: new Date(),
        },
        update: {
          status: "ACCEPTEE",
          canCreateEvents: true,
          decidedAt: new Date(),
        },
      });

      await prisma.user.update({
        where: { id: adminUserId },
        data: {
          role: "RESPONSABLE_COMMUNAUTE",
          communityId: id,
        },
      });

      await createNotification({
        userId: adminUserId,
        communityId: id,
        category: "COMMUNITY_ADMIN_DESIGNATED",
        title: `Vous êtes admin de « ${existing.name} »`,
        message:
          "L'Institut vous a désigné administrateur de cette communauté.",
        resourceUrl: `/communities/${id}`,
      });
    }

    if (existing.requestedById) {
      await createNotification({
        userId: existing.requestedById,
        communityId: id,
        category: "COMMUNITY_APPROVED",
        title: `Communauté approuvée : ${existing.name}`,
        message: "L'Institut a approuvé votre communauté.",
        resourceUrl: `/public/communities/${id}`,
      });
    }

    await notifyAuthorizedAdmins({
      category: "COMMUNITY_APPROVED",
      title: `Communauté approuvée : ${existing.name}`,
      message: `${user.fullName} a approuvé « ${existing.name} ».`,
      resourceUrl: "/admin/communities",
      excludeUserId: user.id,
    });

    await recordAuditLog({
      user,
      action: "COMMUNITY_APPROVED",
      entityType: "Community",
      entityId: id,
      metadata: { adminUserId: adminUserId ?? null },
    });

    return NextResponse.json({ community: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
