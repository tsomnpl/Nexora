import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  canManageEvent,
  canValidateEvent,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { updateEventSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { createNotification } from "@/lib/notifications/service";
import {
  findRoomBookingConflicts,
  formatRoomConflictMessage,
} from "@/lib/events/room-conflicts";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    const prisma = await getPrisma();

    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        community: { select: { id: true, name: true, domain: true } },
        participants: {
          orderBy: { createdAt: "desc" },
          take: 200,
        },
        documents: {
          where: isAdmin(user) ? {} : { isSharedWithCommunity: true },
          select: {
            id: true,
            title: true,
            fileName: true,
            mimeType: true,
            fileSize: true,
            createdAt: true,
          },
        },
      },
    });

    if (!event) {
      throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
    }

    const manager = canManageEvent(user, event);
    if (
      !manager &&
      !(event.visibility === "PUBLIC" && ["APPROVED", "COMPLETED"].includes(event.status))
    ) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous n'avez pas accès à cet événement privé.",
      );
    }

    // Les listes de participants restent réservées aux gestionnaires autorisés.
    const { participants, documents, ...publicSafe } = event;
    return NextResponse.json({
      event: manager
        ? event
        : {
            ...publicSafe,
            participants: [],
            documents: [],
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
    const prisma = await getPrisma();

    const existing = await prisma.event.findUnique({
      where: { id },
      include: { community: { select: { name: true } } },
    });

    if (!existing) {
      throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
    }

    if (!canManageEvent(user, existing)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous ne pouvez modifier que les événements de votre communauté.",
      );
    }

    const parsed = updateEventSchema.parse(await request.json());

    // Transitions de statut strictes :
    // - APPROVED / CANCELLED : admin uniquement
    // - Responsable : uniquement APPROVED → COMPLETED (clôture après réalisation)
    if (parsed.status && parsed.status !== existing.status) {
      if (canValidateEvent(user)) {
        // admin : transitions libres contrôlées plus bas
      } else if (
        existing.status === "APPROVED" &&
        parsed.status === "COMPLETED"
      ) {
        // responsable : clôture autorisée
      } else {
        throw new AuthorizationError(
          403,
          "FORBIDDEN",
          "Seul un administrateur peut valider/refuser un événement. Un responsable peut uniquement le marquer comme réalisé après approbation.",
        );
      }
    }

    const nextStatus = parsed.status ?? existing.status;
    const nextVisibility = parsed.visibility ?? existing.visibility;
    const shouldPublish =
      nextStatus === "APPROVED" &&
      nextVisibility === "PUBLIC" &&
      !existing.publishedAt;

    const nextRoomId =
      parsed.roomId !== undefined ? parsed.roomId : existing.roomId;
    const nextStart =
      parsed.startDate !== undefined
        ? new Date(parsed.startDate)
        : existing.startDate;
    const nextEnd =
      parsed.endDate !== undefined
        ? new Date(parsed.endDate)
        : existing.endDate;

    if (nextRoomId) {
      if (nextEnd < nextStart) {
        throw new AuthorizationError(
          400,
          "INVALID_DATE_RANGE",
          "La date de fin doit être postérieure à la date de début.",
        );
      }
      const room = await prisma.room.findFirst({
        where: { id: nextRoomId, isActive: true },
        select: { id: true },
      });
      if (!room) {
        throw new AuthorizationError(
          400,
          "INVALID_ROOM",
          "Salle introuvable ou inactive.",
        );
      }
      const conflicts = await findRoomBookingConflicts(prisma, {
        roomId: nextRoomId,
        startDate: nextStart,
        endDate: nextEnd,
        excludeEventId: id,
      });
      if (conflicts.length > 0) {
        throw new AuthorizationError(
          409,
          "ROOM_CONFLICT",
          formatRoomConflictMessage(conflicts),
        );
      }
    }

    const updateData: Prisma.EventUpdateInput = {
      ...(parsed.title !== undefined ? { title: parsed.title } : {}),
      ...(parsed.description !== undefined
        ? { description: parsed.description }
        : {}),
      ...(parsed.eventType !== undefined ? { eventType: parsed.eventType } : {}),
      ...(parsed.location !== undefined ? { location: parsed.location } : {}),
      ...(parsed.venueId !== undefined
        ? { venue: parsed.venueId ? { connect: { id: parsed.venueId } } : { disconnect: true } }
        : {}),
      ...(parsed.roomId !== undefined
        ? { room: parsed.roomId ? { connect: { id: parsed.roomId } } : { disconnect: true } }
        : {}),
      ...(parsed.startDate !== undefined
        ? { startDate: new Date(parsed.startDate) }
        : {}),
      ...(parsed.endDate !== undefined
        ? { endDate: new Date(parsed.endDate) }
        : {}),
      ...(parsed.objectives !== undefined
        ? { objectives: parsed.objectives }
        : {}),
      ...(parsed.program !== undefined ? { program: parsed.program || null } : {}),
      ...(parsed.participationConditions !== undefined
        ? { participationConditions: parsed.participationConditions || null }
        : {}),
      ...(parsed.capacity !== undefined ? { capacity: parsed.capacity } : {}),
      ...(parsed.registrationDeadline !== undefined
        ? {
            registrationDeadline: parsed.registrationDeadline
              ? new Date(parsed.registrationDeadline)
              : null,
          }
        : {}),
      ...(parsed.externalRegistrationUrl !== undefined
        ? { externalRegistrationUrl: parsed.externalRegistrationUrl || null }
        : {}),
      ...(parsed.posterUrl !== undefined
        ? { posterUrl: parsed.posterUrl || null }
        : {}),
      ...(parsed.contactName !== undefined
        ? { contactName: parsed.contactName || null }
        : {}),
      ...(parsed.contactEmail !== undefined
        ? { contactEmail: parsed.contactEmail || null }
        : {}),
      ...(parsed.contactPhone !== undefined
        ? { contactPhone: parsed.contactPhone || null }
        : {}),
      ...(parsed.rejectionReason !== undefined
        ? { rejectionReason: parsed.rejectionReason || null }
        : {}),
      ...(parsed.moderationNote !== undefined
        ? { moderationNote: parsed.moderationNote || null }
        : {}),
      ...(parsed.results !== undefined ? { results: parsed.results || null } : {}),
      ...(parsed.difficulties !== undefined
        ? { difficulties: parsed.difficulties || null }
        : {}),
      ...(parsed.recommendations !== undefined
        ? { recommendations: parsed.recommendations || null }
        : {}),
      ...(parsed.participantCount !== undefined
        ? { participantCount: parsed.participantCount }
        : {}),
      ...(parsed.uniqueParticipantCount !== undefined
        ? { uniqueParticipantCount: parsed.uniqueParticipantCount }
        : {}),
      ...(parsed.visibility !== undefined
        ? { visibility: parsed.visibility }
        : {}),
      ...(parsed.reportContent !== undefined
        ? { reportContent: parsed.reportContent || null }
        : {}),
      ...(parsed.status !== undefined ? { status: parsed.status } : {}),
      ...(shouldPublish ? { publishedAt: new Date() } : {}),
    };

    const updated = await prisma.event.update({
      where: { id },
      data: updateData,
      include: { community: { select: { id: true, name: true, domain: true } } },
    });

    if (parsed.status && parsed.status !== existing.status) {
      if (parsed.status === "APPROVED") {
        await createNotification({
          targetRole: "RESPONSABLE_COMMUNAUTE",
          communityId: existing.communityId,
          category: shouldPublish ? "EVENT_PUBLISHED" : "EVENT_APPROVED",
          title: shouldPublish
            ? `Événement publié : ${updated.title}`
            : `Événement validé : ${updated.title}`,
          message: shouldPublish
            ? `Votre activité est maintenant visible sur le portail public.`
            : `Votre proposition d'événement a été approuvée par l'administration.`,
          resourceUrl: "/events",
        });
      } else if (parsed.status === "REJECTED") {
        await createNotification({
          targetRole: "RESPONSABLE_COMMUNAUTE",
          communityId: existing.communityId,
          category: "EVENT_REJECTED",
          title: `Événement refusé : ${updated.title}`,
          message:
            parsed.rejectionReason?.trim() ||
            "Votre proposition a été refusée. Consultez le motif dans votre espace.",
          resourceUrl: "/events",
        });
      } else if (parsed.status === "CANCELLED") {
        await createNotification({
          targetRole: "RESPONSABLE_COMMUNAUTE",
          communityId: existing.communityId,
          category: "EVENT_CANCELLED",
          title: `Événement annulé : ${updated.title}`,
          message: `Le statut de cet événement est passé à CANCELLED.`,
          resourceUrl: "/events",
        });
      }
    }

    await recordAuditLog({
      user,
      action: "EVENT_UPDATED",
      entityType: "Event",
      entityId: id,
      metadata: {
        statusChanged: parsed.status !== undefined ? `${existing.status}->${parsed.status}` : null,
        fields: Object.keys(updateData),
      },
    });

    return NextResponse.json({ event: updated });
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
    const prisma = await getPrisma();

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) {
      throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
    }
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut archiver ou supprimer un événement.",
      );
    }

    const cancelled = await prisma.event.update({
      where: { id },
      data: { status: "CANCELLED" },
    });

    await recordAuditLog({
      user,
      action: "EVENT_CANCELLED",
      entityType: "Event",
      entityId: id,
      metadata: { title: existing.title },
    });

    return NextResponse.json({ event: cancelled });
  } catch (error) {
    return handleApiError(error);
  }
}
