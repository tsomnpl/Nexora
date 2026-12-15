import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { attachOrphanEventSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { isApprovedCommunityStatus } from "@/lib/permissions/communities";

/** Liste des événements sans communauté (gestion Institut uniquement). */
export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Réservé à l'Institut.",
      );
    }
    const prisma = await getPrisma();
    const events = await prisma.event.findMany({
      where: { communityId: null },
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        status: true,
        startDate: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}

/** Attache (ou détache) un orphelin — jamais d'assignation automatique. */
export async function PATCH(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Réservé à l'Institut.",
      );
    }

    const url = new URL(request.url);
    const eventId = url.searchParams.get("eventId")?.trim();
    if (!eventId) {
      throw new AuthorizationError(
        400,
        "EVENT_ID_REQUIRED",
        "Paramètre eventId requis.",
      );
    }

    const body = attachOrphanEventSchema.parse(await request.json());
    const prisma = await getPrisma();

    const event = await prisma.event.findUnique({
      where: { id: eventId },
      select: { id: true, title: true, communityId: true },
    });
    if (!event) {
      throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
    }

    if (body.communityId) {
      const community = await prisma.community.findUnique({
        where: { id: body.communityId },
        select: { id: true, name: true, status: true },
      });
      if (!community || !isApprovedCommunityStatus(community.status)) {
        throw new AuthorizationError(
          400,
          "COMMUNITY_NOT_APPROVED",
          "Rattachement possible uniquement à une communauté approuvée.",
        );
      }
    } else if (event.communityId !== null && body.communityId === null) {
      // explicit detach → orphan
    }

    const updated = await prisma.event.update({
      where: { id: eventId },
      data: { communityId: body.communityId },
    });

    await recordAuditLog({
      user,
      action:
        body.communityId === null
          ? "EVENT_ORPHANED"
          : "EVENT_ATTACHED_TO_COMMUNITY",
      entityType: "Event",
      entityId: eventId,
      metadata: {
        previousCommunityId: event.communityId,
        communityId: body.communityId,
      },
    });

    return NextResponse.json({ event: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
