import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  canManageEvent,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { addParticipantBatchSchema } from "@/lib/validations/schemas";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const { searchParams } = new URL(request.url);
    const communityId = isAdmin(user)
      ? searchParams.get("communityId") || undefined
      : (user.communityId ?? "__none__");
    const eventType = searchParams.get("eventType") || undefined;
    const periodDays = Number(searchParams.get("periodDays") ?? "365");
    const since = new Date(
      Date.now() - Math.min(Math.max(periodDays, 30), 730) * 86400_000,
    );

    const prisma = await getPrisma();
    const events = await prisma.event.findMany({
      where: {
        ...(communityId ? { communityId } : {}),
        ...(eventType ? { eventType } : {}),
        startDate: { gte: since },
      },
      include: {
        community: { select: { id: true, name: true, domain: true } },
        participants: {
          select: {
            id: true,
            participantReference: true,
            ageRange: true,
            attendanceStatus: true,
          },
        },
      },
      orderBy: { startDate: "desc" },
    });

    const completed = events.filter((e) => e.status === "COMPLETED");
    const cumulativeParticipations = completed.reduce(
      (sum, e) => sum + e.participantCount,
      0,
    );

    const allPresentRefs = new Set<string>();
    const ageBuckets: Record<string, number> = {};
    let recordedAttendances = 0;

    for (const evt of events) {
      for (const p of evt.participants) {
        if (p.attendanceStatus === "PRESENT") {
          recordedAttendances += 1;
          if (p.participantReference?.trim()) {
            allPresentRefs.add(p.participantReference.trim());
          }
          const bucket = p.ageRange || "NON_RENSEIGNE";
          ageBuckets[bucket] = (ageBuckets[bucket] ?? 0) + 1;
        }
      }
    }

    const declaredUniqueSum = completed.reduce(
      (sum, e) => sum + (e.uniqueParticipantCount ?? 0),
      0,
    );

    const byCommunityMap = new Map<
      string,
      { communityId: string; communityName: string; domain: string; eventsCompleted: number; cumulativeParticipants: number }
    >();
    for (const evt of completed) {
      if (!evt.communityId || !evt.community) continue;
      const existing = byCommunityMap.get(evt.communityId) ?? {
        communityId: evt.communityId,
        communityName: evt.community.name,
        domain: evt.community.domain,
        eventsCompleted: 0,
        cumulativeParticipants: 0,
      };
      existing.eventsCompleted += 1;
      existing.cumulativeParticipants += evt.participantCount;
      byCommunityMap.set(evt.communityId, existing);
    }

    return NextResponse.json({
      summary: {
        eventsCompleted: completed.length,
        cumulativeParticipations,
        uniqueTrackedReferences: allPresentRefs.size,
        declaredUniqueEstimate: declaredUniqueSum,
        recordedAnonymizedEntries: recordedAttendances,
        methodology: {
          cumulative:
            "Somme des participations déclarées sur les événements terminés (un participant présent à 3 ateliers compte pour 3 participations cumulées).",
          unique:
            "Comptage dédoublonné basé sur les références anonymisées (participantReference) afin d'éviter tout double comptage sans collecter d'identité nominative.",
          privacyNotice:
            "Conformément au principe de minimisation (RGPD & Loi togolaise n° 2019-014), NEXORA collecte uniquement des références anonymisées et tranches d'âge agrégées.",
        },
      },
      ageDistribution: Object.entries(ageBuckets).map(([ageRange, count]) => ({
        ageRange,
        count,
      })),
      byCommunity: Array.from(byCommunityMap.values()).sort(
        (a, b) => b.cumulativeParticipants - a.cumulativeParticipants,
      ),
      events: events.map((e) => ({
        id: e.id,
        title: e.title,
        communityId: e.communityId,
        communityName: e.community?.name ?? 'Sans communauté',
        domain: e.community?.domain ?? '',
        eventType: e.eventType,
        startDate: e.startDate,
        status: e.status,
        participantCount: e.participantCount,
        uniqueParticipantCount: e.uniqueParticipantCount,
        recordedEntries: e.participants.length,
        results: e.results,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const body = addParticipantBatchSchema.parse(await request.json());
    const prisma = await getPrisma();

    const event = await prisma.event.findUnique({
      where: { id: body.eventId },
    });
    if (!event) {
      throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
    }
    if (!canManageEvent(user, event)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous ne pouvez déclarer des participants que pour les événements de votre communauté.",
      );
    }

    await prisma.eventParticipant.createMany({
      data: body.entries.map((entry) => ({
        eventId: event.id,
        participantReference: entry.participantReference || null,
        ageRange: entry.ageRange || null,
        attendanceStatus: entry.attendanceStatus,
      })),
    });

    if (body.syncEventCount) {
      const presentAdded = body.entries.filter(
        (e) => e.attendanceStatus === "PRESENT",
      ).length;
      if (presentAdded > 0) {
        const distinctRefs = await prisma.eventParticipant.findMany({
          where: {
            eventId: event.id,
            attendanceStatus: "PRESENT",
            participantReference: { not: null },
          },
          distinct: ["participantReference"],
          select: { participantReference: true },
        });
        await prisma.event.update({
          where: { id: event.id },
          data: {
            participantCount: event.participantCount + presentAdded,
            uniqueParticipantCount:
              distinctRefs.length > 0
                ? Math.max(
                    event.uniqueParticipantCount ?? 0,
                    distinctRefs.length,
                  )
                : event.uniqueParticipantCount,
          },
        });
      }
    }

    await recordAuditLog({
      user,
      action: "PARTICIPANTS_DECLARED",
      entityType: "Event",
      entityId: event.id,
      metadata: { entriesCount: body.entries.length },
    });

    return NextResponse.json(
      { added: body.entries.length, eventId: event.id },
      { status: 201 },
    );
  } catch (error) {
    return handleApiError(error);
  }
}
