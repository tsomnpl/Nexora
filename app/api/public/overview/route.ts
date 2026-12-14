import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { loadPublicPortalData } from "@/lib/public/metrics";
import { shortenPublicDescription } from "@/lib/public/copy";

export async function GET() {
  try {
    const prisma = await getPrisma();
    const data = await loadPublicPortalData(prisma);

    return NextResponse.json({
      stats: {
        publicCommunities: data.stats.publicCommunities,
        eventsCompleted: data.stats.eventsCompleted,
        eventsUpcoming: data.stats.eventsUpcoming,
        cumulativeParticipations: data.stats.cumulativeParticipations,
        uniqueParticipantsDeclared: data.stats.uniqueParticipantsDeclared,
        domainsCount: data.stats.domainsCount,
        recentListCompleted: data.stats.recentListCompleted,
        recentListUpcoming: data.stats.recentListUpcoming,
        recentListParticipations: data.stats.recentListParticipations,
        scopeLabel: data.stats.scopeLabel,
      },
      communities: data.communities.map((c) => ({
        ...c,
        shortDescription: shortenPublicDescription(c.description),
      })),
      events: data.events.map((e) => ({
        ...e,
        startDate: e.startDate.toISOString(),
        endDate: e.endDate.toISOString(),
      })),
      hasDemoData: data.hasDemoData,
      generatedAt: data.generatedAt.toISOString(),
    });
  } catch (error) {
    console.error("[NEXORA Public Overview]", error);
    return NextResponse.json(
      { error: "Impossible de charger les données publiques." },
      { status: 500 },
    );
  }
}
