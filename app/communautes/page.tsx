import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { getPublicViewer } from "@/lib/public/viewer";
import { getCurrentUser } from "@/lib/auth/session";
import { CommunitiesDirectoryClient } from "@/components/public/communities-directory-client";

export const dynamic = "force-dynamic";

export default async function CommunautesPage() {
  const prisma = await getPrisma();
  const [communities, viewer, user] = await Promise.all([
    prisma.community.findMany({
      where: { isPublic: true, status: "APPROUVEE" },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        domain: true,
        location: true,
        _count: {
          select: {
            events: {
              where: {
                visibility: "PUBLIC",
                status: { in: ["APPROVED", "COMPLETED"] },
              },
            },
          },
        },
      },
    }),
    getPublicViewer(),
    getCurrentUser(),
  ]);

  const membershipByCommunity = new Map<
    string,
    "EN_ATTENTE" | "ACCEPTEE" | "REFUSEE" | "SUSPENDUE"
  >();
  if (user) {
    const memberships = await prisma.communityMembership.findMany({
      where: {
        userId: user.id,
        communityId: { in: communities.map((c) => c.id) },
      },
      select: { communityId: true, status: true },
    });
    for (const m of memberships) {
      membershipByCommunity.set(m.communityId, m.status);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12">
        <CommunitiesDirectoryClient
          signedIn={Boolean(user)}
          communities={communities.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description,
            domain: c.domain,
            location: c.location,
            eventsCount: c._count.events,
            membershipStatus: membershipByCommunity.get(c.id) ?? null,
          }))}
        />
      </main>
    </div>
  );
}
