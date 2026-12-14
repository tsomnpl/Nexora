import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";

export async function GET() {
  try {
    const prisma = await getPrisma();
    const [communities, events] = await Promise.all([
      prisma.community.findMany({
        where: { isPublic: true, status: { not: "ARCHIVED" } },
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          domain: true,
          location: true,
          status: true,
          website: true,
          isDemo: true,
          _count: {
            select: {
              events: { where: { visibility: "PUBLIC" } },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.event.findMany({
        where: {
          visibility: "PUBLIC",
          status: { in: ["APPROVED", "COMPLETED"] },
        },
        select: {
          id: true,
          title: true,
          slug: true,
          description: true,
          eventType: true,
          location: true,
          startDate: true,
          endDate: true,
          participantCount: true,
          status: true,
          isDemo: true,
          community: {
            select: { id: true, name: true, domain: true },
          },
        },
        orderBy: { startDate: "desc" },
        take: 12,
      }),
    ]);

    const completedEvents = events.filter((e) => e.status === "COMPLETED");
    const cumulativeParticipants = completedEvents.reduce(
      (sum, e) => sum + e.participantCount,
      0,
    );
    const domains = Array.from(new Set(communities.map((c) => c.domain)));

    return NextResponse.json({
      stats: {
        publicCommunities: communities.length,
        activeCommunities: communities.filter((c) => c.status === "ACTIVE")
          .length,
        publicEventsCompleted: completedEvents.length,
        upcomingPublicEvents: events.filter(
          (e) => e.status === "APPROVED" && e.startDate >= new Date(),
        ).length,
        cumulativeParticipants,
        domainsCount: domains.length,
      },
      communities,
      events,
      hasDemoData: communities.some((c) => c.isDemo),
    });
  } catch (error) {
    console.error("[NEXORA Public Overview]", error);
    return NextResponse.json(
      { error: "Impossible de charger les données publiques." },
      { status: 500 },
    );
  }
}
