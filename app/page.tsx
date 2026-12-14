import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { Button } from "@/components/ui/button";
import { DemoEnvironmentBanner } from "@/components/public/demo-banner";
import { PublicCommunityCardView } from "@/components/public/community-card";
import { PublicSiteHeader } from "@/components/public/site-header";
import { PublicEventCard } from "@/components/public/event-card";
import { SupportHelpFab } from "@/components/support/support-help-fab";
import { loadPublicPortalData } from "@/lib/public/metrics";
import { listPublicEvents } from "@/lib/public/events-query";
import { getPublicViewer } from "@/lib/public/viewer";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const prisma = await getPrisma();
  const { stats, communities, hasDemoData } = await loadPublicPortalData(prisma);
  const [upcoming, ongoing, venues, viewer] = await Promise.all([
    listPublicEvents(prisma, { when: "upcoming", take: 6 }),
    listPublicEvents(prisma, { when: "ongoing", take: 3 }),
    prisma.venue.findMany({
      where: { isActive: true, kind: "INSTITUT" },
      take: 1,
      select: { id: true, name: true, address: true, city: true },
    }),
    getPublicViewer(),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <PublicSiteHeader viewer={viewer} />

      {hasDemoData ? (
        <div className="border-b border-[#D8E0EA] bg-white">
          <div className="mx-auto max-w-[1240px] px-6 py-3 lg:px-12">
            <DemoEnvironmentBanner />
          </div>
        </div>
      ) : null}

      <section className="bg-white">
        <div className="mx-auto max-w-[1240px] px-6 pt-16 pb-14 lg:px-12 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8 items-start">
            <div className="lg:col-span-8 space-y-6 text-left">
              <div className="flex items-center gap-2.5">
                <span className="inline-block h-2.5 w-2.5 bg-[#00C6D7] shrink-0" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#082B59]">
                  Portail des communautés — Institut français du Togo
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-[-0.035em] leading-[1.03] text-[#082B59]">
                Connecter les communautés.
                <br />
                <span className="text-[#164E8A]">Mesurer l&apos;impact.</span>
              </h1>

              <p className="max-w-[58ch] text-base sm:text-lg text-[#475569] leading-relaxed">
                NEXORA centralise les communautés technologiques de Lomé, leurs
                événements publics et les espaces de l&apos;Institut français du
                Togo. Découvrez l&apos;agenda, inscrivez-vous sans compte, ou
                proposez une activité après connexion.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/evenements">
                  <Button
                    size="lg"
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
                  >
                    Voir les événements
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/proposer">
                  <Button size="lg" variant="outline" className="rounded-[6px]">
                    Proposer une activité
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 border-t-[3px] border-[#082B59] bg-[#F3F6FA] p-6 border-x border-b border-x-[#D8E0EA] border-b-[#D8E0EA] space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Chiffres publics
              </div>
              <dl className="divide-y divide-[#D8E0EA] text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Communautés</dt>
                  <dd className="font-bold tabular-nums text-[#082B59]">
                    {stats.publicCommunities}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Événements à venir</dt>
                  <dd className="font-bold tabular-nums text-[#082B59]">
                    {stats.eventsUpcoming}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#64748B]">Événements réalisés</dt>
                  <dd className="font-bold tabular-nums text-[#082B59]">
                    {stats.eventsCompleted}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {ongoing.length > 0 ? (
        <section className="border-t border-[#D8E0EA] bg-[#F8FAFC]">
          <div className="mx-auto max-w-[1240px] px-6 py-14 lg:px-12 space-y-6">
            <h2 className="text-2xl font-extrabold text-[#082B59]">
              En cours maintenant
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {ongoing.map((event) => (
                <PublicEventCard key={event.id} event={event} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section id="evenements" className="border-t border-[#D8E0EA]">
        <div className="mx-auto max-w-[1240px] px-6 py-14 lg:px-12 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-2xl font-extrabold text-[#082B59]">
                Découvrez les événements à venir à l&apos;Institut français du
                Togo
              </h2>
              <p className="text-sm text-[#64748B]">
                Consultation libre — inscriptions ouvertes sur chaque fiche
                publiée.
              </p>
            </div>
            <Link href="/evenements">
              <Button variant="outline" className="rounded-[6px]">
                Tout l&apos;agenda
              </Button>
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-[#64748B] border border-dashed border-[#D8E0EA] p-8 text-center">
              Aucun événement à venir publié pour le moment.
            </p>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.map((event) => (
                <PublicEventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section id="communautes" className="border-t border-[#D8E0EA] bg-[#F8FAFC]">
        <div className="mx-auto max-w-[1240px] px-6 py-14 lg:px-12 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-[#082B59]">
              Communautés technologiques
            </h2>
            <Link href="/communautes">
              <Button variant="outline" className="rounded-[6px]">
                Voir le registre
              </Button>
            </Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {communities.slice(0, 6).map((c) => (
              <PublicCommunityCardView key={c.id} community={c} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-[#D8E0EA]">
        <div className="mx-auto max-w-[1240px] px-6 py-14 lg:px-12 grid gap-8 lg:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-2xl font-extrabold text-[#082B59]">
              Lieux de l&apos;Institut français
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {venues[0]
                ? `${venues[0].name} — ${venues[0].address}, ${venues[0].city}.`
                : "Les espaces seront publiés dès validation administrative."}{" "}
              Consultez les salles et conditions d&apos;accès.
            </p>
            <Link href="/institut">
              <Button className="bg-[#082B59] text-white rounded-[6px]">
                Lieux &amp; espaces
              </Button>
            </Link>
          </div>
          <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#082B59] font-semibold">
              <ShieldCheck className="h-4 w-4" />
              Proposer une activité
            </div>
            <p className="text-sm text-[#475569]">
              Les organisateurs connectés soumettent une proposition. Elle reste
              invisible au public jusqu&apos;à validation et publication par
              l&apos;administration.
            </p>
            <Link href="/proposer">
              <Button variant="outline" className="rounded-[6px]">
                Ouvrir le formulaire
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#D8E0EA] bg-white">
        <div className="mx-auto max-w-[1240px] px-6 py-10 lg:px-12">
          <div className="flex flex-wrap items-center justify-between gap-4 text-[11px] text-[#64748B]">
            <span>NEXORA — Connecter les communautés. Mesurer l&apos;impact.</span>
            <div className="flex gap-4">
              <Link href="/legal/privacy" className="hover:text-[#082B59]">
                Confidentialité
              </Link>
              <Link href="/legal/terms" className="hover:text-[#082B59]">
                Conditions
              </Link>
              {viewer ? (
                <Link href="/dashboard" className="hover:text-[#082B59]">
                  Mon espace
                </Link>
              ) : (
                <Link href="/sign-in" className="hover:text-[#082B59]">
                  Connexion
                </Link>
              )}
            </div>
          </div>
        </div>
      </footer>

      <SupportHelpFab />
    </div>
  );
}
