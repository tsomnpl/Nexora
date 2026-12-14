import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  isResponsable,
  canCreateEventForCommunity,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { createEventSchema, slugify } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";
import { createNotification } from "@/lib/notifications/service";
import {
  findRoomBookingConflicts,
  formatRoomConflictMessage,
} from "@/lib/events/room-conflicts";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    const prisma = await getPrisma();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() ?? "";
    const communityId = searchParams.get("communityId")?.trim() ?? "";
    const status = searchParams.get("status")?.trim() ?? "";
    const eventType = searchParams.get("eventType")?.trim() ?? "";
    const fromDate = searchParams.get("from")?.trim() ?? "";
    const toDate = searchParams.get("to")?.trim() ?? "";

    const where: Prisma.EventWhereInput = {};

    if (isResponsable(user)) {
      where.communityId = user.communityId ?? "__none__";
    } else if (!isAdmin(user)) {
      where.visibility = "PUBLIC";
      where.status = { in: ["APPROVED", "COMPLETED"] };
    } else if (communityId) {
      where.communityId = communityId;
    }

    if (status && ["PROPOSE", "APPROVED", "COMPLETED", "CANCELLED"].includes(status)) {
      where.status = status as "PROPOSE" | "APPROVED" | "COMPLETED" | "CANCELLED";
    }
    if (eventType) {
      where.eventType = eventType;
    }
    if (fromDate || toDate) {
      where.startDate = {
        ...(fromDate ? { gte: new Date(fromDate) } : {}),
        ...(toDate ? { lte: new Date(toDate) } : {}),
      };
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { location: { contains: search, mode: "insensitive" } },
        { community: { name: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [events, typesRaw] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          community: { select: { id: true, name: true, domain: true } },
          _count: { select: { participants: true, documents: true } },
        },
        orderBy: { startDate: "desc" },
      }),
      prisma.event.findMany({
        select: { eventType: true },
        distinct: ["eventType"],
      }),
    ]);

    return NextResponse.json({
      events,
      eventTypes: typesRaw.map((t) => t.eventType).sort(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    const body = createEventSchema.parse(await request.json());

    const targetCommunityId = isResponsable(user)
      ? (user.communityId ?? "")
      : body.communityId;

    if (!targetCommunityId || !canCreateEventForCommunity(user, targetCommunityId)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous ne pouvez proposer ou créer un événement que pour votre propre communauté.",
      );
    }

    const startDate = new Date(body.startDate);
    const endDate = new Date(body.endDate);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new AuthorizationError(400, "INVALID_DATE", "Dates d'événement invalides.");
    }
    if (endDate < startDate) {
      throw new AuthorizationError(
        400,
        "INVALID_DATE_RANGE",
        "La date de fin doit être postérieure à la date de début.",
      );
    }

    const prisma = await getPrisma();
    const community = await prisma.community.findUnique({
      where: { id: targetCommunityId },
      select: { id: true, name: true },
    });
    if (!community) {
      throw new AuthorizationError(404, "NOT_FOUND", "Communauté organisatrice introuvable.");
    }

    if (body.roomId) {
      const room = await prisma.room.findFirst({
        where: { id: body.roomId, isActive: true },
        select: { id: true, name: true },
      });
      if (!room) {
        throw new AuthorizationError(
          400,
          "INVALID_ROOM",
          "Salle introuvable ou inactive. Utilisez uniquement des espaces validés, ou un lieu extérieur.",
        );
      }
      const conflicts = await findRoomBookingConflicts(prisma, {
        roomId: body.roomId,
        startDate,
        endDate,
      });
      if (conflicts.length > 0) {
        throw new AuthorizationError(
          409,
          "ROOM_CONFLICT",
          formatRoomConflictMessage(conflicts),
        );
      }
    }

    let slug = slugify(body.title);
    const existingSlug = await prisma.event.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    // Un responsable propose toujours un événement au statut PROPOSE
    const initialStatus = isAdmin(user) ? body.status : "PROPOSE";

    const publishedAt =
      initialStatus === "APPROVED" && body.visibility === "PUBLIC"
        ? new Date()
        : null;

    const created = await prisma.event.create({
      data: {
        title: body.title,
        slug,
        description: body.description,
        communityId: community.id,
        eventType: body.eventType,
        location: body.location,
        venueId: body.venueId || null,
        roomId: body.roomId || null,
        startDate,
        endDate,
        objectives: body.objectives,
        program: body.program || null,
        participationConditions: body.participationConditions || null,
        capacity: body.capacity ?? null,
        registrationDeadline: body.registrationDeadline
          ? new Date(body.registrationDeadline)
          : null,
        externalRegistrationUrl: body.externalRegistrationUrl || null,
        posterUrl: body.posterUrl || null,
        contactName: body.contactName || null,
        contactEmail: body.contactEmail || null,
        contactPhone: body.contactPhone || null,
        results: body.results || null,
        difficulties: body.difficulties || null,
        recommendations: body.recommendations || null,
        participantCount: body.participantCount,
        uniqueParticipantCount: body.uniqueParticipantCount ?? null,
        status: initialStatus,
        visibility: body.visibility,
        reportContent: body.reportContent || null,
        publishedAt,
        createdById: user.id,
        isDemo: false,
      },
      include: {
        community: { select: { id: true, name: true, domain: true } },
      },
    });

    if (initialStatus === "PROPOSE") {
      await createNotification({
        targetRole: "ADMIN_INSTITUT",
        communityId: community.id,
        category: "EVENT_PROPOSAL",
        title: `Nouvelle proposition d'événement : ${created.title}`,
        message: `${community.name} a proposé un événement prévu le ${startDate.toISOString().slice(0, 10)}.`,
        resourceUrl: "/admin/events",
      });
    }

    await recordAuditLog({
      user,
      action: "EVENT_CREATED",
      entityType: "Event",
      entityId: created.id,
      metadata: {
        title: created.title,
        communityId: community.id,
        status: created.status,
      },
    });

    return NextResponse.json({ event: created }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
