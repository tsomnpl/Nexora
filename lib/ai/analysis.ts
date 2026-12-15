import type { Prisma } from "@/generated/prisma/client";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { canUseAIFeature, isAdmin, AuthorizationError } from "@/lib/permissions/rbac";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";
import { callRodiumChat, type RodiumCallResult } from "@/lib/ai/rodium";
import {
  COMMUNITY_INTELLIGENCE_SYSTEM_PROMPT,
  EVENT_REPORT_SYSTEM_PROMPT,
  IMPACT_ANALYSIS_SYSTEM_PROMPT,
} from "@/lib/ai/prompts";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import { recordAuditLog } from "@/lib/audit/logger";

export async function runCommunityIntelligenceChat(params: {
  user: AuthenticatedUser;
  question: string;
  periodDays: number;
  communityId?: string | null;
  model?: string;
}): Promise<RodiumCallResult & { analysisId?: string; contextMeta?: Record<string, unknown> }> {
  if (!canUseAIFeature(params.user, "CHAT_ASSISTANT", params.communityId)) {
    throw new AuthorizationError(
      403,
      "FORBIDDEN",
      "L'assistant Community Intelligence est réservé aux administrateurs de l'Institut.",
    );
  }

  const prisma = await getPrisma();
  // Confidentialité : aucune référence / titre / fiche de convention n'est
  // transmise à Rodium. Seuls des agrégats d'échéances et des alertes
  // déterministes non contractuelles peuvent enrichir le contexte.
  const [metrics, alerts, communities, events, conventionAgg] = await Promise.all([
    getDashboardMetrics({
      user: params.user,
      periodDays: params.periodDays,
      communityId: params.communityId,
    }),
    computeSmartAlerts(params.user),
    prisma.community.findMany({
      where: params.communityId ? { id: params.communityId } : {},
      select: {
        id: true,
        name: true,
        domain: true,
        status: true,
        location: true,
        isDemo: true,
      },
      take: 30,
    }),
    prisma.event.findMany({
      where: params.communityId ? { communityId: params.communityId } : {},
      select: {
        title: true,
        eventType: true,
        status: true,
        startDate: true,
        participantCount: true,
        uniqueParticipantCount: true,
        community: { select: { name: true } },
      },
      orderBy: { startDate: "desc" },
      take: 40,
    }),
    isAdmin(params.user)
      ? prisma.convention.findMany({
          where: params.communityId ? { communityId: params.communityId } : {},
          select: { status: true, endDate: true },
          take: 100,
        })
      : Promise.resolve([]),
  ]);

  const conventionExpiryBuckets = {
    expired: 0,
    urgent30: 0,
    warning60: 0,
    notice90: 0,
    ok: 0,
    total: conventionAgg.length,
  };
  for (const c of conventionAgg) {
    const exp = computeConventionExpiry(c.endDate, c.status);
    if (exp.alertLevel === "EXPIRED") conventionExpiryBuckets.expired += 1;
    else if (exp.alertLevel === "URGENT_7" || exp.alertLevel === "URGENT_30")
      conventionExpiryBuckets.urgent30 += 1;
    else if (exp.alertLevel === "WARNING_60") conventionExpiryBuckets.warning60 += 1;
    else if (exp.alertLevel === "NOTICE_90") conventionExpiryBuckets.notice90 += 1;
    else conventionExpiryBuckets.ok += 1;
  }

  const structuredContext = {
    periodDays: params.periodDays,
    generatedAtUtc: new Date().toISOString(),
    kpis: metrics.kpis,
    methodology: metrics.methodology,
    communities: communities.map((c) => ({
      name: c.name,
      domain: c.domain,
      status: c.status,
      location: c.location,
      isDemo: c.isDemo,
    })),
    recentEvents: events.map((e) => ({
      title: e.title,
      community: e.community?.name ?? 'Sans communauté',
      type: e.eventType,
      status: e.status,
      date: e.startDate.toISOString().slice(0, 10),
      participantCount: e.participantCount,
      uniqueParticipantCount: e.uniqueParticipantCount,
    })),
    conventionExpiryAggregatesOnly: conventionExpiryBuckets,
    deterministicAlertsCount: alerts.length,
    topAlerts: alerts.slice(0, 10).map((a) => ({
      severity: a.severity,
      category: a.category,
      title: a.title,
    })),
  };

  const result = await callRodiumChat({
    model: params.model,
    messages: [
      { role: "system", content: COMMUNITY_INTELLIGENCE_SYSTEM_PROMPT },
      {
        role: "user",
        content: `CONTEXTE RÉEL POSTGRESQL (NE PAS INVENTER HORS DE CE JSON) :\n${JSON.stringify(structuredContext, null, 2)}\n\nQUESTION DE L'UTILISATEUR :\n${params.question}`,
      },
    ],
  });

  const contextMeta = {
    periodDays: params.periodDays,
    communitiesCount: communities.length,
    eventsCount: events.length,
    conventionsCount: conventionExpiryBuckets.total,
    alertsCount: alerts.length,
    conventionsDetailSharedWithModel: false,
  };

  const saved = await prisma.aIAnalysis.create({
    data: {
      type: "CHAT_ASSISTANT",
      modelUsed: result.ok ? result.model : (params.model ?? "unconfigured"),
      promptSummary: params.question.slice(0, 300),
      inputContextMeta: contextMeta as Prisma.InputJsonValue,
      outputContent: result.ok ? result.content : "",
      periodLabel: `${params.periodDays} derniers jours`,
      communityId: params.communityId ?? null,
      status: result.ok ? "COMPLETED" : result.code,
      errorMessage: result.ok ? null : result.message,
      createdById: params.user.id,
    },
  });

  await recordAuditLog({
    user: params.user,
    action: "AI_CHAT_ASSISTANT",
    entityType: "AIAnalysis",
    entityId: saved.id,
    metadata: { ok: result.ok, model: saved.modelUsed },
  });

  return { ...result, analysisId: saved.id, contextMeta };
}

export async function runEventReportGeneration(params: {
  user: AuthenticatedUser;
  eventId: string;
  additionalNotes?: string;
  model?: string;
}): Promise<RodiumCallResult & { analysisId?: string }> {
  const prisma = await getPrisma();
  const event = await prisma.event.findUnique({
    where: { id: params.eventId },
    include: {
      community: { select: { id: true, name: true, domain: true, location: true } },
      participants: { select: { ageRange: true, attendanceStatus: true } },
    },
  });

  if (!event) {
    throw new AuthorizationError(404, "NOT_FOUND", "Événement introuvable.");
  }

  if (!canUseAIFeature(params.user, "EVENT_REPORT", event.communityId)) {
    throw new AuthorizationError(
      403,
      "FORBIDDEN",
      "Vous n'êtes pas autorisé à générer un compte rendu pour cet événement.",
    );
  }

  const ageDistribution: Record<string, number> = {};
  for (const p of event.participants) {
    if (p.attendanceStatus === "PRESENT" && p.ageRange) {
      ageDistribution[p.ageRange] = (ageDistribution[p.ageRange] ?? 0) + 1;
    }
  }

  const eventPayload = {
    title: event.title,
    community: event.community?.name ?? 'Sans communauté',
    domain: event.community?.domain ?? '',
    eventType: event.eventType,
    location: event.location,
    startDate: event.startDate.toISOString(),
    endDate: event.endDate.toISOString(),
    status: event.status,
    objectives: event.objectives,
    description: event.description,
    results: event.results ?? null,
    difficulties: event.difficulties ?? null,
    recommendations: event.recommendations ?? null,
    participantCount: event.participantCount,
    uniqueParticipantCount: event.uniqueParticipantCount ?? null,
    anonymizedAgeBreakdown: ageDistribution,
    additionalNotes: params.additionalNotes ?? null,
  };

  const result = await callRodiumChat({
    model: params.model,
    messages: [
      { role: "system", content: EVENT_REPORT_SYSTEM_PROMPT },
      {
        role: "user",
        content: `DONNÉES RÉELLES DE L'ÉVÉNEMENT :\n${JSON.stringify(eventPayload, null, 2)}`,
      },
    ],
  });

  const saved = await prisma.aIAnalysis.create({
    data: {
      type: "EVENT_REPORT",
      modelUsed: result.ok ? result.model : (params.model ?? "unconfigured"),
      promptSummary: `Compte rendu IA : ${event.title}`,
      inputContextMeta: { eventId: event.id, participantCount: event.participantCount },
      outputContent: result.ok ? result.content : "",
      communityId: event.communityId,
      eventId: event.id,
      status: result.ok ? "COMPLETED" : result.code,
      errorMessage: result.ok ? null : result.message,
      createdById: params.user.id,
    },
  });

  await recordAuditLog({
    user: params.user,
    action: "AI_EVENT_REPORT_DRAFT",
    entityType: "Event",
    entityId: event.id,
    metadata: { ok: result.ok, analysisId: saved.id },
  });

  return { ...result, analysisId: saved.id };
}

export async function runImpactAnalysis(params: {
  user: AuthenticatedUser;
  periodDays: number;
  communityId?: string | null;
  model?: string;
}): Promise<RodiumCallResult & { analysisId?: string }> {
  if (!canUseAIFeature(params.user, "IMPACT_ANALYSIS", params.communityId)) {
    throw new AuthorizationError(
      403,
      "FORBIDDEN",
      "L'analyse d'impact IA est réservée aux administrateurs de l'Institut.",
    );
  }

  const prisma = await getPrisma();
  const [metrics, alerts] = await Promise.all([
    getDashboardMetrics({
      user: params.user,
      periodDays: params.periodDays,
      communityId: params.communityId,
    }),
    computeSmartAlerts(params.user),
  ]);

  // Pas de titres / références d'alertes conventionnelles vers Rodium :
  // uniquement des agrégats par catégorie et sévérité.
  const alertAggregates: Record<string, number> = {};
  for (const alert of alerts) {
    const key = `${alert.category}:${alert.severity}`;
    alertAggregates[key] = (alertAggregates[key] ?? 0) + 1;
  }

  const result = await callRodiumChat({
    model: params.model,
    messages: [
      { role: "system", content: IMPACT_ANALYSIS_SYSTEM_PROMPT },
      {
        role: "user",
        content: `DONNÉES D'IMPACT RÉELLES (${params.periodDays} jours) :\n${JSON.stringify(
          {
            kpis: metrics.kpis,
            methodology: metrics.methodology,
            charts: metrics.charts,
            alertAggregates,
            alertsCount: alerts.length,
          },
          null,
          2,
        )}`,
      },
    ],
  });

  const saved = await prisma.aIAnalysis.create({
    data: {
      type: "IMPACT_ANALYSIS",
      modelUsed: result.ok ? result.model : (params.model ?? "unconfigured"),
      promptSummary: `Analyse d'impact sur ${params.periodDays} jours`,
      inputContextMeta: {
        periodDays: params.periodDays,
        communityId: params.communityId ?? null,
        totalEvents: metrics.kpis.totalEvents,
        cumulativeParticipants: metrics.kpis.cumulativeParticipants,
      },
      outputContent: result.ok ? result.content : "",
      periodLabel: `${params.periodDays} derniers jours`,
      communityId: params.communityId ?? null,
      status: result.ok ? "COMPLETED" : result.code,
      errorMessage: result.ok ? null : result.message,
      createdById: params.user.id,
    },
  });

  await recordAuditLog({
    user: params.user,
    action: "AI_IMPACT_ANALYSIS",
    entityType: "AIAnalysis",
    entityId: saved.id,
    metadata: { ok: result.ok, periodDays: params.periodDays },
  });

  return { ...result, analysisId: saved.id };
}
