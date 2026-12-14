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

    const updateData: Prisma.EventUpdateInput = {
      ...(parsed.title !== undefined ? { title: parsed.title } : {}),
      ...(parsed.description !== undefined
        ? { description: parsed.description }
        : {}),
      ...(parsed.eventType !== undefined ? { eventType: parsed.eventType } : {}),
      ...(parsed.location !== undefined ? { location: parsed.location } : {}),
      ...(parsed.startDate !== undefined
        ? { startDate: new Date(parsed.startDate) }
        : {}),
      ...(parsed.endDate !== undefined
        ? { endDate: new Date(parsed.endDate) }
        : {}),
      ...(parsed.objectives !== undefined
        ? { objectives: parsed.objectives }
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
          category: "EVENT_APPROVED",
          title: `Événement validé : ${updated.title}`,
          message: `Votre proposition d'événement a été approuvée par l'administration.`,
          resourceUrl: "/events",
        });
      } else if (parsed.status === "CANCELLED") {
        await createNotification({
          targetRole: "RESPONSABLE_COMMUNAUTE",
          communityId: existing.communityId,
          category: "EVENT_REJECTED",
          title: `Événement annulé / refusé : ${updated.title}`,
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
