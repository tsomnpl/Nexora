import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canDesignateCommunityAdmin,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { designateAdminSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { createNotification } from "@/lib/notifications/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!canDesignateCommunityAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul l'Institut peut désigner l'administrateur d'une communauté.",
      );
    }

    const { id } = await context.params;
    const body = designateAdminSchema.parse(await request.json());
    const prisma = await getPrisma();

    const community = await prisma.community.findUnique({
      where: { id },
      select: { id: true, name: true, status: true, adminUserId: true },
    });
    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }
    if (community.status === "REFUSEE" || community.status === "ARCHIVEE") {
      throw new AuthorizationError(
        409,
        "INVALID_STATE",
        "Impossible de désigner un admin pour une communauté refusée ou archivée.",
      );
    }

    const adminUser = await prisma.user.findUnique({
      where: { id: body.adminUserId },
      select: { id: true, fullName: true, email: true, isActive: true },
    });
    if (!adminUser?.isActive) {
      throw new AuthorizationError(
        400,
        "INVALID_ADMIN",
        "Utilisateur introuvable ou inactif.",
      );
    }

    const previousAdminId = community.adminUserId;

    const updated = await prisma.community.update({
      where: { id },
      data: {
        adminUserId: adminUser.id,
        responsibleName: adminUser.fullName,
        responsibleEmail: adminUser.email,
      },
    });

    await prisma.communityMembership.upsert({
      where: {
        communityId_userId: { communityId: id, userId: adminUser.id },
      },
      create: {
        communityId: id,
        userId: adminUser.id,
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
      where: { id: adminUser.id },
      data: {
        role: "RESPONSABLE_COMMUNAUTE",
        communityId: id,
      },
    });

    if (previousAdminId && previousAdminId !== adminUser.id) {
      const stillAdminElsewhere = await prisma.community.findFirst({
        where: {
          adminUserId: previousAdminId,
          id: { not: id },
          status: { in: ["APPROUVEE", "EN_ATTENTE"] },
        },
        select: { id: true },
      });
      if (!stillAdminElsewhere) {
        await prisma.user.update({
          where: { id: previousAdminId },
          data: { role: "VISITEUR", communityId: null },
        });
      }
    }

    await createNotification({
      userId: adminUser.id,
      communityId: id,
      category: "COMMUNITY_ADMIN_DESIGNATED",
      title: `Admin de « ${community.name} »`,
      message: "L'Institut vous a désigné administrateur de cette communauté.",
      resourceUrl: `/communities/${id}`,
    });

    await recordAuditLog({
      user,
      action: "COMMUNITY_ADMIN_DESIGNATED",
      entityType: "Community",
      entityId: id,
      metadata: {
        adminUserId: adminUser.id,
        previousAdminId,
      },
    });

    return NextResponse.json({ community: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
