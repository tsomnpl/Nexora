import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { ProposeActivityForm } from "@/components/public/propose-activity-form";
import { Button } from "@/components/ui/button";
import { isAdmin } from "@/lib/permissions/rbac";

export const dynamic = "force-dynamic";

export default async function ProposerPage() {
  const user = await getCurrentUser();
  const prisma = await getPrisma();
  const viewer = user
    ? { fullName: user.fullName, email: user.email }
    : null;

  const [allApproved, rooms] = await Promise.all([
    prisma.community.findMany({
      where: { status: "APPROUVEE" },
      select: { id: true, name: true, isPublic: true },
      orderBy: { name: "asc" },
    }),
    prisma.room.findMany({
      where: { isActive: true, venue: { isActive: true } },
      select: {
        id: true,
        name: true,
        venueId: true,
        venue: { select: { id: true, name: true, address: true } },
      },
      orderBy: { name: "asc" },
    }),
  ]);

  let communities = allApproved.filter((c) => c.isPublic);

  if (user && !isAdmin(user)) {
    const allowed = await prisma.communityMembership.findMany({
      where: {
        userId: user.id,
        status: "ACCEPTEE",
        canCreateEvents: true,
        community: { status: "APPROUVEE" },
      },
      select: { communityId: true },
    });
    const allowedIds = new Set(allowed.map((m) => m.communityId));
    if (user.communityId) allowedIds.add(user.communityId);
    communities = allApproved.filter((c) => allowedIds.has(c.id));
  } else if (user && isAdmin(user)) {
    communities = allApproved;
  }

  return (
    <div className="min-h-screen bg-background">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-12 space-y-8">
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Soumission
          </p>
          <h1 className="text-3xl font-extrabold text-[#082B59] tracking-tight dark:text-[#E8EEF6]">
            Proposer une activité
          </h1>
          <p className="text-[#475569] leading-relaxed dark:text-slate-300">
            Connexion, communauté approuvée, adhésion acceptée et droit de
            proposer sont requis. Toute proposition est examinée par l&apos;Institut
            avant publication.
          </p>
        </div>

        {!user ? (
          <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-6 space-y-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-[#475569] dark:text-slate-300">
              La soumission nécessite une connexion. Après authentification,
              vous serez ramené(e) sur ce formulaire.
            </p>
            <div className="flex flex-wrap gap-2">
              <Link href="/sign-in?redirect_url=/proposer">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  Se connecter
                </Button>
              </Link>
              <Link href="/sign-up?redirect_url=/proposer">
                <Button variant="outline" className="rounded-[6px]">
                  Créer un compte
                </Button>
              </Link>
            </div>
          </div>
        ) : communities.length === 0 ? (
          <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-6 space-y-3 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-sm text-[#475569] dark:text-slate-300">
              Aucune communauté ne vous autorise encore à proposer une activité.
              Rejoignez une communauté approuvée et demandez le droit de
              proposer à son administrateur.
            </p>
            <Link href="/communautes">
              <Button variant="outline" className="rounded-[6px]">
                Voir les communautés
              </Button>
            </Link>
          </div>
        ) : (
          <ProposeActivityForm
            communities={communities.map((c) => ({ id: c.id, name: c.name }))}
            rooms={rooms.map((r) => ({
              id: r.id,
              name: r.name,
              venueId: r.venueId,
              venueName: r.venue.name,
              venueAddress: r.venue.address,
            }))}
            defaultContactName={user.fullName}
            defaultContactEmail={user.email}
          />
        )}
      </main>
    </div>
  );
}
