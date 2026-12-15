import type { PrismaClient } from "@/generated/prisma/client";

const PUBLIC_EVENT_STATUSES = ["APPROVED", "COMPLETED"] as const;

export type PublicPortalStats = {
  publicCommunities: number;
  eventsCompleted: number;
  eventsUpcoming: number;
  cumulativeParticipations: number;
  uniqueParticipantsDeclared: number | null;
  domainsCount: number;
  recentListCompleted: number;
  recentListUpcoming: number;
  recentListParticipations: number;
  scopeLabel: string;
};

export type PublicCommunityCard = {
  id: string;
  name: string;
  description: string;
  domain: string;
  location: string;
  status: string;
  isDemo: boolean;
  responsibleName: string;
  publicEventCount: number;
};

export type PublicEventRow = {
  id: string;
  title: string;
  description: string;
  eventType: string;
  location: string;
  startDate: Date;
  endDate: Date;
  participantCount: number;
  uniqueParticipantCount: number | null;
  status: "APPROVED" | "COMPLETED";
  isDemo: boolean;
  hasPublicReport: boolean;
  community: { id: string; name: string; domain: string };
};

/**
 * Agrégats publics cohérents : les KPI globaux portent sur TOUT le périmètre
 * public validé (APPROVED/COMPLETED), indépendamment de la liste récente affichée.
 */
export async function loadPublicPortalData(prisma: PrismaClient) {
  const now = new Date();

  const [
    communities,
    recentEvents,
    completedAgg,
    upcomingCount,
    uniqueSum,
  ] = await Promise.all([
    prisma.community.findMany({
      where: { isPublic: true, status: "APPROUVEE" },
      select: {
        id: true,
        name: true,
        description: true,
        domain: true,
        location: true,
        status: true,
        isDemo: true,
        responsibleName: true,
        _count: {
          select: {
            events: {
              where: {
                visibility: "PUBLIC",
                status: { in: [...PUBLIC_EVENT_STATUSES] },
              },
            },
          },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.event.findMany({
      where: {
        visibility: "PUBLIC",
        status: { in: [...PUBLIC_EVENT_STATUSES] },
      },
      select: {
        id: true,
        title: true,
        description: true,
        eventType: true,
        location: true,
        startDate: true,
        endDate: true,
        participantCount: true,
        uniqueParticipantCount: true,
        status: true,
        isDemo: true,
        reportContent: true,
        community: { select: { id: true, name: true, domain: true } },
      },
      orderBy: { startDate: "desc" },
      take: 12,
    }),
    prisma.event.aggregate({
      where: { visibility: "PUBLIC", status: "COMPLETED" },
      _count: { _all: true },
      _sum: { participantCount: true, uniqueParticipantCount: true },
    }),
    prisma.event.count({
      where: {
        visibility: "PUBLIC",
        status: "APPROVED",
        startDate: { gte: now },
      },
    }),
    prisma.event.aggregate({
      where: {
        visibility: "PUBLIC",
        status: "COMPLETED",
        uniqueParticipantCount: { not: null },
      },
      _sum: { uniqueParticipantCount: true },
      _count: { _all: true },
    }),
  ]);

  const recentCompleted = recentEvents.filter((e) => e.status === "COMPLETED");
  const recentUpcoming = recentEvents.filter(
    (e) => e.status === "APPROVED" && e.startDate >= now,
  );

  const stats: PublicPortalStats = {
    publicCommunities: communities.length,
    eventsCompleted: completedAgg._count._all,
    eventsUpcoming: upcomingCount,
    cumulativeParticipations: completedAgg._sum.participantCount ?? 0,
    uniqueParticipantsDeclared:
      uniqueSum._count._all > 0
        ? (uniqueSum._sum.uniqueParticipantCount ?? 0)
        : null,
    domainsCount: new Set(communities.map((c) => c.domain)).size,
    recentListCompleted: recentCompleted.length,
    recentListUpcoming: recentUpcoming.length,
    recentListParticipations: recentCompleted.reduce(
      (sum, e) => sum + e.participantCount,
      0,
    ),
    scopeLabel:
      "Périmètre : communautés publiques non archivées · événements PUBLIC + APPROVED/COMPLETED · participations cumulées = somme des effectifs déclarés par événement réalisé (sans dédoublonnage inter-événements).",
  };

  const communityCards: PublicCommunityCard[] = communities.map((c) => ({
    id: c.id,
    name: c.name,
    description: c.description,
    domain: c.domain,
    location: c.location,
    status: c.status,
    isDemo: c.isDemo,
    responsibleName: c.responsibleName,
    publicEventCount: c._count.events,
  }));

  const eventRows: PublicEventRow[] = recentEvents
    .filter((e): e is typeof e & { community: NonNullable<typeof e.community> } =>
      Boolean(e.community),
    )
    .map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      eventType: e.eventType,
      location: e.location,
      startDate: e.startDate,
      endDate: e.endDate,
      participantCount: e.participantCount,
      uniqueParticipantCount: e.uniqueParticipantCount,
      status: e.status as "APPROVED" | "COMPLETED",
      isDemo: e.isDemo,
      hasPublicReport: Boolean(e.reportContent?.trim()),
      community: e.community,
    }));

  return {
    stats,
    communities: communityCards,
    events: eventRows,
    hasDemoData: communities.some((c) => c.isDemo) || eventRows.some((e) => e.isDemo),
    generatedAt: now,
  };
}
