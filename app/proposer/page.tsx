import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { ProposeActivityForm } from "@/components/public/propose-activity-form";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function ProposerPage() {
  const user = await getCurrentUser();
  const prisma = await getPrisma();
  const viewer = user
    ? { fullName: user.fullName, email: user.email }
    : null;

  const [communities, rooms] = await Promise.all([
    prisma.community.findMany({
      where: { status: { not: "ARCHIVED" } },
      select: { id: true, name: true },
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

  return (
    <div className="min-h-screen bg-white">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-12 space-y-8">
        <div className="space-y-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Soumission
          </p>
          <h1 className="text-3xl font-extrabold text-[#082B59] tracking-tight">
            Proposer une activité
          </h1>
          <p className="text-[#475569] leading-relaxed">
            Toute proposition est examinée par l&apos;équipe NEXORA avant
            publication. Aucun événement n&apos;est publié automatiquement.
          </p>
        </div>

        {!user ? (
          <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-6 space-y-4">
            <p className="text-sm text-[#475569]">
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
        ) : (
          <ProposeActivityForm
            communities={
              user.role === "RESPONSABLE_COMMUNAUTE" && user.communityId
                ? communities.filter((c) => c.id === user.communityId)
                : communities
            }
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
