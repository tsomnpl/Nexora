import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertCanManageCommunityMembers } from "@/lib/permissions/communities";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { joinCommunitySchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import {
  createNotification,
  notifyAuthorizedAdmins,
} from "@/lib/notifications/service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    await assertCanManageCommunityMembers(user, id);

    const prisma = await getPrisma();
    const memberships = await prisma.communityMembership.findMany({
      where: { communityId: id },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, role: true },
        },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ memberships });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id } = await context.params;
    const body = joinCommunitySchema.parse(await request.json());
    const prisma = await getPrisma();

    const community = await prisma.community.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        status: true,
        isPublic: true,
        adminUserId: true,
      },
    });
    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté introuvable.");
    }
    if (community.status !== "APPROUVEE" || !community.isPublic) {
      throw new AuthorizationError(
        403,
        "COMMUNITY_NOT_JOINABLE",
        "Seules les communautés approuvées et publiques acceptent des demandes d'adhésion.",
      );
    }

    const existing = await prisma.communityMembership.findUnique({
      where: {
        communityId_userId: { communityId: id, userId: user.id },
      },
    });
    if (existing) {
      if (existing.status === "ACCEPTEE" || existing.status === "EN_ATTENTE") {
        throw new AuthorizationError(
          409,
          "ALREADY_MEMBER",
          existing.status === "ACCEPTEE"
            ? "Vous êtes déjà membre de cette communauté."
            : "Une demande d'adhésion est déjà en attente.",
        );
      }
      const revived = await prisma.communityMembership.update({
        where: { id: existing.id },
        data: {
          status: "EN_ATTENTE",
          canCreateEvents: false,
          message: body.message ?? null,
          decidedAt: null,
        },
      });

      await notifyJoin(community, user, id);
      await recordAuditLog({
        user,
        action: "MEMBERSHIP_REQUESTED",
        entityType: "CommunityMembership",
        entityId: revived.id,
        metadata: { communityId: id },
      });
      return NextResponse.json({ membership: revived }, { status: 201 });
    }

    const created = await prisma.communityMembership.create({
      data: {
        communityId: id,
        userId: user.id,
        status: "EN_ATTENTE",
        canCreateEvents: false,
        message: body.message ?? null,
      },
    });

    await notifyJoin(community, user, id);
    await recordAuditLog({
      user,
      action: "MEMBERSHIP_REQUESTED",
      entityType: "CommunityMembership",
      entityId: created.id,
      metadata: { communityId: id },
    });

    return NextResponse.json({ membership: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

async function notifyJoin(
  community: { id: string; name: string; adminUserId: string | null },
  user: { id: string; fullName: string },
  communityId: string,
) {
  if (community.adminUserId) {
    await createNotification({
      userId: community.adminUserId,
      communityId,
      category: "MEMBERSHIP_REQUESTED",
      title: `Demande d'adhésion — ${community.name}`,
      message: `${user.fullName} souhaite rejoindre la communauté.`,
      resourceUrl: `/communities/${communityId}`,
    });
  } else {
    await notifyAuthorizedAdmins({
      category: "MEMBERSHIP_REQUESTED",
      title: `Demande d'adhésion — ${community.name}`,
      message: `${user.fullName} souhaite rejoindre « ${community.name} ».`,
      resourceUrl: `/admin/communities`,
      excludeUserId: user.id,
    });
  }
}
