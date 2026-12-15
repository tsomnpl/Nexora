import type { Prisma, ReportType } from "@/generated/prisma/client";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin } from "@/lib/permissions/rbac";
import { callRodiumChat } from "@/lib/ai/rodium";
import { INSTITUTIONAL_REPORT_SYSTEM_PROMPT } from "@/lib/ai/prompts";
import { recordAuditLog } from "@/lib/audit/logger";

export interface GenerateInstitutionalReportInput {
  user: AuthenticatedUser;
  title: string;
  type: ReportType;
  periodStart: Date;
  periodEnd: Date;
  communityId?: string | null;
  eventId?: string | null;
  observations?: string | null;
  recommendations?: string | null;
  useAI: boolean;
}

export async function generateInstitutionalReport(
  input: GenerateInstitutionalReportInput,
) {
  const prisma = await getPrisma();

  const scopedCommunityId = isAdmin(input.user)
    ? input.communityId || null
    : input.user.communityId || "__none__";

  const eventWhere = {
    startDate: { gte: input.periodStart, lte: input.periodEnd },
    ...(scopedCommunityId ? { communityId: scopedCommunityId } : {}),
    ...(input.eventId ? { id: input.eventId } : {}),
  };

  const [communities, events, conventions] = await Promise.all([
    prisma.community.findMany({
      where: scopedCommunityId ? { id: scopedCommunityId } : {},
      select: { id: true, name: true, domain: true, status: true },
    }),
    prisma.event.findMany({
      where: eventWhere,
      include: { community: { select: { name: true } } },
      orderBy: { startDate: "asc" },
    }),
    isAdmin(input.user)
      ? prisma.convention.findMany({
          where: scopedCommunityId ? { communityId: scopedCommunityId } : {},
          select: { reference: true, status: true, endDate: true },
        })
      : Promise.resolve([]),
  ]);

  const completedEvents = events.filter((e) => e.status === "COMPLETED");
  const cumulativeParticipants = completedEvents.reduce(
    (sum, e) => sum + e.participantCount,
    0,
  );
  const documentedResults = completedEvents
    .filter((e) => Boolean(e.results))
    .map((e) => `- **${e.title}** (${e.community?.name ?? 'Sans communauté'}) : ${e.results}`);

  const metricsSnapshot = {
    totalCommunities: communities.length,
    activeCommunities: communities.filter((c) => c.status === "APPROUVEE").length,
    totalEvents: events.length,
    completedEvents: completedEvents.length,
    cumulativeParticipants,
    activeConventions: conventions.filter(
      (c) => c.status === "ACTIVE" || c.status === "RENEWED" || c.status === "EXPIRING",
    ).length,
    communitiesInvolved: communities.map((c) => c.name),
    eventsSummary: completedEvents.map((e) => ({
      title: e.title,
      community: e.community?.name ?? 'Sans communauté',
      date: e.startDate.toISOString().slice(0, 10),
      type: e.eventType,
      participants: e.participantCount,
    })),
  };

  let executiveSummary =
    completedEvents.length > 0
      ? `Sur la période du ${input.periodStart.toISOString().slice(0, 10)} au ${input.periodEnd.toISOString().slice(0, 10)}, ${communities.length} communauté(s) ont animé ${completedEvents.length} événement(s) réalisé(s) totalisant ${cumulativeParticipants} participations cumulées.`
      : `Aucun événement réalisé n'a été enregistré sur la période du ${input.periodStart.toISOString().slice(0, 10)} au ${input.periodEnd.toISOString().slice(0, 10)}.`;

  let contentMarkdown = [
    `# ${input.title}`,
    `**Période :** ${input.periodStart.toISOString().slice(0, 10)} → ${input.periodEnd.toISOString().slice(0, 10)}`,
    `**Date de génération (UTC / Lomé) :** ${new Date().toISOString().slice(0, 16).replace("T", " ")} GMT`,
    "",
    "## 1. Résumé exécutif",
    executiveSummary,
    "",
    "## 2. Indicateurs clés (calculés depuis PostgreSQL)",
    `- Communautés impliquées : **${metricsSnapshot.totalCommunities}** (dont ${metricsSnapshot.activeCommunities} actives)`,
    `- Événements programmés sur la période : **${metricsSnapshot.totalEvents}**`,
    `- Événements réalisés : **${metricsSnapshot.completedEvents}**`,
    `- Participations cumulées : **${metricsSnapshot.cumulativeParticipants}**`,
    `- Conventions suivies actives : **${metricsSnapshot.activeConventions}**`,
    "",
    "## 3. Résultats documentés",
    documentedResults.length > 0
      ? documentedResults.join("\n")
      : "_Aucun résultat détaillé documenté sur cette période._",
    "",
    "## 4. Observations",
    input.observations?.trim() || "_Aucune observation complémentaire saisie._",
    "",
    "## 5. Recommandations",
    input.recommendations?.trim() ||
      "_Aucune recommandation complémentaire saisie._",
  ].join("\n");

  let generatedByAI = false;
  let aiWarning: string | null = null;

  if (input.useAI) {
    const aiResult = await callRodiumChat({
      messages: [
        { role: "system", content: INSTITUTIONAL_REPORT_SYSTEM_PROMPT },
        {
          role: "user",
          content: `TITRE : ${input.title}\nPÉRIODE : ${input.periodStart.toISOString().slice(0, 10)} au ${input.periodEnd.toISOString().slice(0, 10)}\nOBSERVATIONS UTILISATEUR : ${input.observations ?? "Aucune"}\nRECOMMANDATIONS UTILISATEUR : ${input.recommendations ?? "Aucune"}\n\nINSTANTANÉ CHIFFRÉ RÉEL :\n${JSON.stringify(metricsSnapshot, null, 2)}`,
        },
      ],
    });

    if (aiResult.ok) {
      contentMarkdown = aiResult.content;
      const firstParagraph = aiResult.content
        .split("\n")
        .find((line) => line.trim().length > 40 && !line.trim().startsWith("#"));
      if (firstParagraph) {
        executiveSummary = firstParagraph.trim().slice(0, 420);
      }
      generatedByAI = true;
    } else {
      aiWarning = aiResult.message;
    }
  }

  const report = await prisma.report.create({
    data: {
      title: input.title,
      type: input.type,
      periodStart: input.periodStart,
      periodEnd: input.periodEnd,
      communityId: scopedCommunityId,
      eventId: input.eventId ?? null,
      executiveSummary,
      contentMarkdown,
      metricsSnapshot: metricsSnapshot as Prisma.InputJsonValue,
      observations: input.observations ?? null,
      recommendations: input.recommendations ?? null,
      generatedByAI,
      createdById: input.user.id,
    },
    include: {
      community: { select: { name: true } },
    },
  });

  await recordAuditLog({
    user: input.user,
    action: "REPORT_CREATED",
    entityType: "Report",
    entityId: report.id,
    metadata: { type: input.type, generatedByAI },
  });

  return { report, aiWarning };
}
