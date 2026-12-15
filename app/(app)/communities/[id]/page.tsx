import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { isAdmin, canViewCommunity } from "@/lib/permissions/rbac";
import { computeConventionExpiry } from "@/lib/conventions/alerts";
import { CommunityDetailClient } from "@/components/communities/community-detail-client";
import { buildCollaborationTimeline } from "@/lib/public/timeline";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role === "VISITEUR") redirect("/dashboard");

  const { id } = await params;
  const prisma = await getPrisma();
  const community = await prisma.community.findUnique({
    where: { id },
    include: {
      events: { orderBy: { startDate: "desc" } },
      memberships: {
        include: {
          user: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      },
      conventions: {
        where: isAdmin(user) ? {} : { isSharedWithCommunity: true },
        orderBy: { endDate: "asc" },
        include: {
          document: {
            select: { id: true, title: true, fileName: true },
          },
        },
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
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!community) notFound();
  if (!canViewCommunity(user, community)) {
    redirect("/communities");
  }

  const completed = community.events.filter((e) => e.status === "COMPLETED");
  const cumulativeParticipants = completed.reduce(
    (s, e) => s + e.participantCount,
    0,
  );

  const timeline = buildCollaborationTimeline({
    community: {
      id: community.id,
      name: community.name,
      joinedAt: community.joinedAt,
      isDemo: community.isDemo,
    },
    events: community.events.map((e) => ({
      id: e.id,
      title: e.title,
      startDate: e.startDate,
      status: e.status,
      visibility: e.visibility,
      reportContent: e.reportContent,
      isDemo: e.isDemo,
    })),
    conventions: community.conventions.map((c) => ({
      id: c.id,
      title: c.title,
      signatureDate: c.signatureDate,
      status: c.status,
      isDemo: c.isDemo,
    })),
    linkMode: "private",
  });

  return (
    <CommunityDetailClient
      isAdmin={isAdmin(user)}
      timeline={timeline.map((item) => ({
        id: item.id,
        kind: item.kind,
        title: item.title,
        description: item.description,
        occurredAt: item.occurredAt.toISOString(),
        href: item.href ?? null,
      }))}
      community={{
        id: community.id,
        name: community.name,
        description: community.description,
        domain: community.domain,
        email: community.email,
        phone: community.phone,
        website: community.website,
        location: community.location,
        responsibleName: community.responsibleName,
        responsibleEmail: community.responsibleEmail,
        status: community.status,
        isPublic: community.isPublic,
        isDemo: community.isDemo,
        joinedAt: community.joinedAt.toISOString(),
        events: community.events.map((e) => ({
          id: e.id,
          title: e.title,
          eventType: e.eventType,
          startDate: e.startDate.toISOString(),
          status: e.status,
          participantCount: e.participantCount,
          location: e.location,
        })),
        conventions: community.conventions.map((c) => ({
          id: c.id,
          reference: c.reference,
          title: c.title,
          status: c.status,
          startDate: c.startDate.toISOString(),
          endDate: c.endDate.toISOString(),
          isSharedWithCommunity: c.isSharedWithCommunity,
          expiry: computeConventionExpiry(c.endDate, c.status),
          document: c.document,
        })),
        documents: community.documents.map((d) => ({
          ...d,
          createdAt: d.createdAt.toISOString(),
        })),
        stats: {
          totalEvents: community.events.length,
          completedEvents: completed.length,
          upcomingEvents: community.events.filter(
            (e) => e.status === "APPROVED" && e.startDate >= new Date(),
          ).length,
          cumulativeParticipants,
          averageParticipants:
            completed.length > 0
              ? Math.round(cumulativeParticipants / completed.length)
              : 0,
        },
        memberships: community.memberships.map((m) => ({
          id: m.id,
          status: m.status,
          canCreateEvents: m.canCreateEvents,
          message: m.message,
          user: m.user,
        })),
      }}
    />
  );
}
