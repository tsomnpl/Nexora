import { getPrisma } from "@/lib/db/prisma";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { computeConventionExpiry } from "@/lib/conventions/alerts";

export interface DashboardMetrics {
  scope: {
    role: string;
    communityId: string | null;
    periodDays: number;
    generatedAt: string;
  };
  kpis: {
    totalCommunities: number;
    activeCommunities: number;
    inactiveCommunities: number;
    totalEvents: number;
    completedEvents: number;
    upcomingEvents: number;
    proposedEvents: number;
    pendingProposals: number;
    publicRegistrations: number;
    attendedFromRegistrations: number;
    cumulativeParticipants: number;
    uniqueTrackedParticipants: number;
    activeConventions: number;
    expiringConventions: number;
    expiredConventions: number;
    reportsCount: number;
  };
  methodology: {
    cumulativeParticipants: string;
    uniqueParticipants: string;
    publicRegistrations: string;
    attendedFromRegistrations: string;
  };
  charts: {
    monthlyEvents: { month: string; events: number; completed: number }[];
    monthlyParticipation: { month: string; participants: number }[];
    eventsByType: { type: string; count: number }[];
    communitiesByDomain: { domain: string; count: number }[];
    communityComparison: {
      name: string;
      events: number;
      participants: number;
    }[];
    conventionsByStatus: { status: string; label: string; count: number }[];
  };
}

export interface SmartAlert {
  id: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  category:
    | "CONVENTION_EXPIRY"
    | "INACTIVE_COMMUNITY"
    | "MISSING_REPORT"
    | "MISSING_INFO"
    | "DATA_ANOMALY";
  title: string;
  description: string;
  resourceUrl: string;
  communityName?: string;
}

const MONTH_LABELS_FR = [
  "Jan",
  "Fév",
  "Mar",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sep",
  "Oct",
  "Nov",
  "Déc",
];

const CONVENTION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Brouillon",
  ACTIVE: "Active",
  EXPIRING: "À échéance",
  EXPIRED: "Expirée",
  RENEWED: "Renouvelée",
  TERMINATED: "Résiliée",
};

function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_LABELS_FR[idx] ?? m} ${y.slice(2)}`;
}

export async function getDashboardMetrics(params: {
  user: AuthenticatedUser;
  periodDays?: number;
  communityId?: string | null;
}): Promise<DashboardMetrics> {
  const prisma = await getPrisma();
  const periodDays = Math.min(Math.max(params.periodDays ?? 365, 30), 730);
  const now = new Date();
  const since = new Date(now.getTime() - periodDays * 24 * 60 * 60 * 1000);

  const scopedCommunityId = isAdmin(params.user)
    ? params.communityId || null
    : params.user.communityId || "__none__";

  const communityWhere = scopedCommunityId ? { id: scopedCommunityId } : {};
  const eventWhere = {
    ...(scopedCommunityId ? { communityId: scopedCommunityId } : {}),
    startDate: { gte: since },
  };
  const conventionWhere = isAdmin(params.user)
    ? scopedCommunityId
      ? { communityId: scopedCommunityId }
      : {}
    : {
        communityId: scopedCommunityId ?? "__none__",
        isSharedWithCommunity: true,
      };
  const reportWhere = scopedCommunityId
    ? { communityId: scopedCommunityId }
    : isAdmin(params.user)
      ? {}
      : { communityId: "__none__" };

  const registrationWhere = {
    createdAt: { gte: since },
    ...(scopedCommunityId
      ? { event: { communityId: scopedCommunityId } }
      : {}),
  };

  const [
    communities,
    events,
    conventions,
    reportsCount,
    participantRefs,
    pendingProposals,
    publicRegistrations,
    attendedFromRegistrations,
  ] = await Promise.all([
      prisma.community.findMany({
        where: communityWhere,
        select: { id: true, name: true, status: true, domain: true },
      }),
      prisma.event.findMany({
        where: eventWhere,
        select: {
          id: true,
          title: true,
          communityId: true,
          eventType: true,
          startDate: true,
          status: true,
          participantCount: true,
          uniqueParticipantCount: true,
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.convention.findMany({
        where: conventionWhere,
        select: {
          id: true,
          status: true,
          endDate: true,
          communityId: true,
        },
      }),
      prisma.report.count({ where: reportWhere }),
      prisma.eventParticipant.findMany({
        where: {
          attendanceStatus: "PRESENT",
          participantReference: { not: null },
          event: eventWhere,
        },
        select: { participantReference: true },
      }),
      prisma.event.count({
        where: {
          status: "PROPOSE",
          ...(scopedCommunityId ? { communityId: scopedCommunityId } : {}),
        },
      }),
      prisma.eventRegistration.count({
        where: {
          ...registrationWhere,
          status: { in: ["CONFIRMED", "ATTENDED", "WAITLIST"] },
        },
      }),
      prisma.eventRegistration.count({
        where: {
          ...registrationWhere,
          status: "ATTENDED",
        },
      }),
    ]);

  const activeCommunities = communities.filter(
    (c) => c.status === "ACTIVE",
  ).length;
  const inactiveCommunities = communities.filter(
    (c) => c.status !== "ACTIVE",
  ).length;

  const completedEvents = events.filter((e) => e.status === "COMPLETED");
  const upcomingEvents = events.filter(
    (e) =>
      (e.status === "APPROVED" || e.status === "PROPOSE") &&
      e.startDate >= now,
  );
  const proposedEvents = events.filter((e) => e.status === "PROPOSE");

  const cumulativeParticipants = completedEvents.reduce(
    (acc, e) => acc + Math.max(0, e.participantCount),
    0,
  );

  const distinctRefs = new Set(
    participantRefs
      .map((p) => p.participantReference?.trim())
      .filter((r): r is string => Boolean(r)),
  );
  const uniqueFromEvents = completedEvents.reduce(
    (acc, e) => acc + (e.uniqueParticipantCount ?? 0),
    0,
  );
  const uniqueTrackedParticipants =
    distinctRefs.size > 0
      ? Math.max(distinctRefs.size, uniqueFromEvents)
      : uniqueFromEvents;

  let activeConventions = 0;
  let expiringConventions = 0;
  let expiredConventions = 0;

  for (const conv of conventions) {
    const expiry = computeConventionExpiry(conv.endDate, conv.status, now);
    if (expiry.alertLevel === "EXPIRED") {
      expiredConventions += 1;
    } else if (
      expiry.alertLevel === "URGENT_30" ||
      expiry.alertLevel === "WARNING_60" ||
      expiry.alertLevel === "NOTICE_90"
    ) {
      expiringConventions += 1;
      activeConventions += 1;
    } else if (conv.status === "ACTIVE" || conv.status === "RENEWED") {
      activeConventions += 1;
    }
  }

  // Monthly series
  const monthlyMap = new Map<
    string,
    { events: number; completed: number; participants: number }
  >();
  for (const evt of events) {
    const k = monthKey(evt.startDate);
    const entry = monthlyMap.get(k) ?? {
      events: 0,
      completed: 0,
      participants: 0,
    };
    entry.events += 1;
    if (evt.status === "COMPLETED") {
      entry.completed += 1;
      entry.participants += evt.participantCount;
    }
    monthlyMap.set(k, entry);
  }
  const sortedMonths = Array.from(monthlyMap.keys()).sort();

  const monthlyEvents = sortedMonths.map((k) => ({
    month: monthLabel(k),
    events: monthlyMap.get(k)!.events,
    completed: monthlyMap.get(k)!.completed,
  }));

  const monthlyParticipation = sortedMonths.map((k) => ({
    month: monthLabel(k),
    participants: monthlyMap.get(k)!.participants,
  }));

  // Events by type
  const typeCounts = new Map<string, number>();
  for (const evt of events) {
    typeCounts.set(evt.eventType, (typeCounts.get(evt.eventType) ?? 0) + 1);
  }
  const eventsByType = Array.from(typeCounts.entries())
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count);

  // Communities by domain
  const domainCounts = new Map<string, number>();
  for (const c of communities) {
    domainCounts.set(c.domain, (domainCounts.get(c.domain) ?? 0) + 1);
  }
  const communitiesByDomain = Array.from(domainCounts.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count);

  // Community comparison
  const commNameMap = new Map(communities.map((c) => [c.id, c.name]));
  const commStats = new Map<string, { events: number; participants: number }>();
  for (const c of communities) {
    commStats.set(c.id, { events: 0, participants: 0 });
  }
  for (const evt of events) {
    const stat = commStats.get(evt.communityId);
    if (stat) {
      stat.events += 1;
      if (evt.status === "COMPLETED") {
        stat.participants += evt.participantCount;
      }
    }
  }
  const communityComparison = Array.from(commStats.entries())
    .map(([id, s]) => ({
      name: commNameMap.get(id) ?? id,
      events: s.events,
      participants: s.participants,
    }))
    .sort((a, b) => b.participants - a.participants);

  // Conventions by status
  const convStatusCounts = new Map<string, number>();
  for (const conv of conventions) {
    convStatusCounts.set(
      conv.status,
      (convStatusCounts.get(conv.status) ?? 0) + 1,
    );
  }
  const conventionsByStatus = Array.from(convStatusCounts.entries()).map(
    ([status, count]) => ({
      status,
      label: CONVENTION_STATUS_LABELS[status] ?? status,
      count,
    }),
  );

  return {
    scope: {
      role: params.user.role,
      communityId: scopedCommunityId,
      periodDays,
      generatedAt: now.toISOString(),
    },
    kpis: {
      totalCommunities: communities.length,
      activeCommunities,
      inactiveCommunities,
      totalEvents: events.length,
      completedEvents: completedEvents.length,
      upcomingEvents: upcomingEvents.length,
      proposedEvents: proposedEvents.length,
      pendingProposals,
      publicRegistrations,
      attendedFromRegistrations,
      cumulativeParticipants,
      uniqueTrackedParticipants,
      activeConventions,
      expiringConventions,
      expiredConventions,
      reportsCount,
    },
    methodology: {
      cumulativeParticipants:
        "Somme des participations déclarées sur tous les événements au statut COMPLETED sur la période (un même bénéficiaire présent à plusieurs activités est compté à chaque participation).",
      uniqueParticipants:
        "Participants distincts mesurés à partir des références anonymisées (participantReference) ou des effectifs uniques déclarés par événement, sans double comptage.",
      publicRegistrations:
        "Inscriptions publiques (EventRegistration) créées sur la période, hors annulées — distinctes des participations déclarées.",
      attendedFromRegistrations:
        "Inscriptions marquées ATTENDED sur la période (présence réelle quand renseignée).",
    },
    charts: {
      monthlyEvents,
      monthlyParticipation,
      eventsByType,
      communitiesByDomain,
      communityComparison,
      conventionsByStatus,
    },
  };
}

export async function computeSmartAlerts(
  user: AuthenticatedUser,
): Promise<SmartAlert[]> {
  const prisma = await getPrisma();
  const now = new Date();
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
  const alerts: SmartAlert[] = [];

  const communityScope = isAdmin(user)
    ? {}
    : { id: user.communityId ?? "__none__" };

  const [communities, events, conventions] = await Promise.all([
    prisma.community.findMany({
      where: communityScope,
      include: {
        events: {
          orderBy: { startDate: "desc" },
          take: 1,
          select: { startDate: true, status: true },
        },
      },
    }),
    prisma.event.findMany({
      where: isAdmin(user)
        ? {}
        : { communityId: user.communityId ?? "__none__" },
      include: { community: { select: { name: true } } },
    }),
    prisma.convention.findMany({
      where: isAdmin(user)
        ? {}
        : {
            communityId: user.communityId ?? "__none__",
            isSharedWithCommunity: true,
          },
      include: { community: { select: { name: true } } },
    }),
  ]);

  // 1. Alertes déterministes d'échéance de conventions (90j / 60j / 30j / expirées)
  for (const conv of conventions) {
    const expiry = computeConventionExpiry(conv.endDate, conv.status, now);
    if (expiry.alertLevel === "EXPIRED") {
      alerts.push({
        id: `conv-exp-${conv.id}`,
        severity: "CRITICAL",
        category: "CONVENTION_EXPIRY",
        title: `Convention expirée : ${conv.reference}`,
        description: `${conv.title} (${conv.community.name}) — ${expiry.alertLabel}.`,
        resourceUrl: "/conventions",
        communityName: conv.community.name,
      });
    } else if (expiry.alertLevel === "URGENT_30") {
      alerts.push({
        id: `conv-30-${conv.id}`,
        severity: "CRITICAL",
        category: "CONVENTION_EXPIRY",
        title: `Échéance sous 30 jours : ${conv.reference}`,
        description: `${conv.title} (${conv.community.name}) expire dans ${expiry.daysRemaining} jours.`,
        resourceUrl: "/conventions",
        communityName: conv.community.name,
      });
    } else if (expiry.alertLevel === "WARNING_60") {
      alerts.push({
        id: `conv-60-${conv.id}`,
        severity: "WARNING",
        category: "CONVENTION_EXPIRY",
        title: `Échéance sous 60 jours : ${conv.reference}`,
        description: `${conv.title} (${conv.community.name}) expire dans ${expiry.daysRemaining} jours.`,
        resourceUrl: "/conventions",
        communityName: conv.community.name,
      });
    } else if (expiry.alertLevel === "NOTICE_90") {
      alerts.push({
        id: `conv-90-${conv.id}`,
        severity: "INFO",
        category: "CONVENTION_EXPIRY",
        title: `Échéance sous 90 jours : ${conv.reference}`,
        description: `${conv.title} (${conv.community.name}) expire dans ${expiry.daysRemaining} jours.`,
        resourceUrl: "/conventions",
        communityName: conv.community.name,
      });
    }
  }

  // 2. Événements terminés sans compte rendu & anomalies de saisie
  for (const evt of events) {
    if (evt.status === "COMPLETED" && (!evt.reportContent || evt.reportContent.trim().length < 20)) {
      alerts.push({
        id: `evt-report-${evt.id}`,
        severity: "WARNING",
        category: "MISSING_REPORT",
        title: `Compte rendu manquant : ${evt.title}`,
        description: `Événement terminé organisé par ${evt.community.name} sans compte rendu documenté.`,
        resourceUrl: "/events",
        communityName: evt.community.name,
      });
    }

    if (evt.status === "COMPLETED" && evt.participantCount === 0) {
      alerts.push({
        id: `evt-zero-${evt.id}`,
        severity: "WARNING",
        category: "DATA_ANOMALY",
        title: `Anomalie de saisie : 0 participant déclaré`,
        description: `L'événement terminé « ${evt.title} » (${evt.community.name}) indique 0 participant.`,
        resourceUrl: "/events",
        communityName: evt.community.name,
      });
    }

    if (evt.endDate < evt.startDate) {
      alerts.push({
        id: `evt-dates-${evt.id}`,
        severity: "CRITICAL",
        category: "DATA_ANOMALY",
        title: `Incohérence de dates : ${evt.title}`,
        description: `La date de fin est antérieure à la date de début pour ${evt.community.name}.`,
        resourceUrl: "/events",
        communityName: evt.community.name,
      });
    }
  }

  // 3. Communautés sans activité récente (> 90 jours) ou informations incomplètes
  for (const comm of communities) {
    if (comm.status === "ARCHIVED") continue;
    const lastEvt = comm.events[0];
    if (!lastEvt || lastEvt.startDate < ninetyDaysAgo) {
      alerts.push({
        id: `comm-inactive-${comm.id}`,
        severity: "WARNING",
        category: "INACTIVE_COMMUNITY",
        title: `Aucune activité récente : ${comm.name}`,
        description: lastEvt
          ? `Dernier événement enregistré il y a plus de 90 jours.`
          : `Aucun événement enregistré pour cette communauté.`,
        resourceUrl: `/communities/${comm.id}`,
        communityName: comm.name,
      });
    }

    if (!comm.responsibleName?.trim() || !comm.responsibleEmail?.trim()) {
      alerts.push({
        id: `comm-info-${comm.id}`,
        severity: "INFO",
        category: "MISSING_INFO",
        title: `Responsable non renseigné : ${comm.name}`,
        description: `Les coordonnées du responsable principal sont incomplètes.`,
        resourceUrl: `/communities/${comm.id}`,
        communityName: comm.name,
      });
    }
  }

  const weight = { CRITICAL: 0, WARNING: 1, INFO: 2 };
  return alerts.sort((a, b) => weight[a.severity] - weight[b.severity]);
}
