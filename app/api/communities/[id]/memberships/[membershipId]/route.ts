import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertCanManageCommunityMembers } from "@/lib/permissions/communities";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import {
  reviewMembershipSchema,
  membershipCanCreateEventsSchema,
} from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { createNotification } from "@/lib/notifications/service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; membershipId: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const { id, membershipId } = await context.params;
    await assertCanManageCommunityMembers(user, id);

    const raw = await request.json();
    const prisma = await getPrisma();

    const membership = await prisma.communityMembership.findFirst({
      where: { id: membershipId, communityId: id },
      include: {
        user: { select: { id: true, fullName: true } },
        community: { select: { id: true, name: true } },
      },
    });
    if (!membership) {
      throw new AuthorizationError(404, "NOT_FOUND", "Adhésion introuvable.");
    }

    if ("canCreateEvents" in raw && !("decision" in raw)) {
      const body = membershipCanCreateEventsSchema.parse(raw);
      if (membership.status !== "ACCEPTEE") {
        throw new AuthorizationError(
          409,
          "INVALID_STATE",
          "Le droit de proposer des activités ne s'applique qu'aux membres acceptés.",
        );
      }
      const updated = await prisma.communityMembership.update({
        where: { id: membershipId },
        data: { canCreateEvents: body.canCreateEvents },
      });

      await createNotification({
        userId: membership.userId,
        communityId: id,
        category: body.canCreateEvents
          ? "CAN_CREATE_EVENTS_GRANTED"
          : "CAN_CREATE_EVENTS_REVOKED",
        title: body.canCreateEvents
          ? `Droit de proposer — ${membership.community.name}`
          : `Droit retiré — ${membership.community.name}`,
        message: body.canCreateEvents
          ? "Vous pouvez désormais proposer des activités pour cette communauté."
          : "Votre droit de proposer des activités a été retiré.",
        resourceUrl: `/communities/${id}`,
      });

      await recordAuditLog({
        user,
        action: body.canCreateEvents
          ? "CAN_CREATE_EVENTS_GRANTED"
          : "CAN_CREATE_EVENTS_REVOKED",
        entityType: "CommunityMembership",
        entityId: membershipId,
        metadata: { communityId: id, canCreateEvents: body.canCreateEvents },
      });

      return NextResponse.json({ membership: updated });
    }

    const body = reviewMembershipSchema.parse(raw);
    const updated = await prisma.communityMembership.update({
      where: { id: membershipId },
      data: {
        status: body.decision,
        decidedAt: new Date(),
        canCreateEvents:
          body.decision === "ACCEPTEE"
            ? Boolean(body.canCreateEvents)
            : false,
      },
    });

    const category =
      body.decision === "ACCEPTEE"
        ? "MEMBERSHIP_ACCEPTED"
        : body.decision === "REFUSEE"
          ? "MEMBERSHIP_REFUSED"
          : "MEMBERSHIP_SUSPENDED";

    await createNotification({
      userId: membership.userId,
      communityId: id,
      category,
      title: `${membership.community.name} — adhésion ${body.decision.toLowerCase()}`,
      message:
        body.decision === "ACCEPTEE"
          ? "Votre demande d'adhésion a été acceptée."
          : body.decision === "REFUSEE"
            ? "Votre demande d'adhésion a été refusée."
            : "Votre adhésion a été suspendue.",
      resourceUrl: `/public/communities/${id}`,
    });

    await recordAuditLog({
      user,
      action: `MEMBERSHIP_${body.decision}`,
      entityType: "CommunityMembership",
      entityId: membershipId,
      metadata: {
        communityId: id,
        canCreateEvents: updated.canCreateEvents,
      },
    });

    return NextResponse.json({ membership: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
