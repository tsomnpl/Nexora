import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Globe2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const prisma = await getPrisma();
  const now = new Date();

  const [communities, events] = await Promise.all([
    prisma.community.findMany({
      where: { isPublic: true, status: { not: "ARCHIVED" } },
      select: {
        id: true,
        name: true,
        description: true,
        domain: true,
        location: true,
        status: true,
        isDemo: true,
        _count: {
          select: { events: { where: { visibility: "PUBLIC" } } },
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
        description: true,
        eventType: true,
        location: true,
        startDate: true,
        participantCount: true,
        status: true,
        isDemo: true,
        community: { select: { name: true, domain: true } },
      },
      orderBy: { startDate: "desc" },
      take: 6,
    }),
  ]);

  const completedEvents = events.filter((e) => e.status === "COMPLETED");
  const upcomingEvents = events.filter(
    (e) => e.status === "APPROVED" && e.startDate >= now,
  );
  const allCompletedCount = await prisma.event.count({
    where: { visibility: "PUBLIC", status: "COMPLETED" },
  });
  const totalParticipantsAgg = await prisma.event.aggregate({
    where: { visibility: "PUBLIC", status: "COMPLETED" },
    _sum: { participantCount: true },
  });
  const cumulativeParticipants = totalParticipantsAgg._sum.participantCount ?? 0;
  const domains = Array.from(new Set(communities.map((c) => c.domain)));
  const hasDemo = communities.some((c) => c.isDemo);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Header institutionnel */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center">
            <NexoraLogo variant="dark" size="sm" />
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#mission" className="hover:text-[#082B59] transition-colors">
              Mission
            </a>
            <a href="#communautes" className="hover:text-[#082B59] transition-colors">
              Communautés
            </a>
            <a href="#evenements" className="hover:text-[#082B59] transition-colors">
              Événements
            </a>
            <a href="#impact" className="hover:text-[#082B59] transition-colors">
              Impact
            </a>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link href="/sign-in">
              <Button variant="ghost" className="text-[#082B59] font-medium">
                Connexion
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white shadow-sm">
                Espace pilotage
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Section 1 : Hero */}
      <section className="relative overflow-hidden bg-[#082B59] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(0,198,215,0.22),transparent_48%),radial-gradient(circle_at_15%_85%,rgba(22,78,138,0.6),transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <Badge className="bg-[#164E8A] text-[#00C6D7] hover:bg-[#164E8A] border border-[#00C6D7]/30 px-3 py-1 text-xs font-medium">
                Hackathon Les Pros de la Tech — Portail des Communautés
              </Badge>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] leading-[1.1]">
                Connecter les communautés.{" "}
                <span className="text-[#00C6D7]">Mesurer l&apos;impact.</span>
              </h1>
              <p className="max-w-2xl text-base sm:text-lg text-slate-200 leading-relaxed">
                NEXORA centralise les communautés technologiques de Lomé, leurs
                responsables, leurs événements et leurs indicateurs d&apos;activité
                au sein d&apos;une plateforme institutionnelle structurée, transparente
                et assistée par Rodium.AI.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/dashboard">
                  <Button
                    size="lg"
                    className="bg-[#00C6D7] hover:bg-[#00b0c0] text-[#082B59] font-bold shadow-lg"
                  >
                    Accéder au tableau de bord
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <a href="#communautes">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                  >
                    Explorer les communautés
                  </Button>
                </a>
              </div>
              <p className="text-xs text-slate-300/90 pt-2">
                Plateforme de gestion des communautés développée dans le cadre
                du Hackathon Les Pros de la Tech.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-6 backdrop-blur-md shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <NexoraLogo variant="light" showTagline size="sm" />
                  {hasDemo && (
                    <Badge className="bg-amber-400/20 text-amber-200 border border-amber-300/30 text-[10px]">
                      Données démo
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#051E40]/80 p-4 border border-white/10">
                    <div className="text-xs text-slate-300">Communautés publiques</div>
                    <div className="mt-1 text-3xl font-bold text-white">
                      {communities.length}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#051E40]/80 p-4 border border-white/10">
                    <div className="text-xs text-slate-300">Événements réalisés</div>
                    <div className="mt-1 text-3xl font-bold text-[#00C6D7]">
                      {allCompletedCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#051E40]/80 p-4 border border-white/10">
                    <div className="text-xs text-slate-300">Participations cumulées</div>
                    <div className="mt-1 text-3xl font-bold text-white">
                      {cumulativeParticipants}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#051E40]/80 p-4 border border-white/10">
                    <div className="text-xs text-slate-300">Domaines couverts</div>
                    <div className="mt-1 text-3xl font-bold text-[#00C6D7]">
                      {domains.length}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <ShieldCheck className="h-4 w-4 text-[#00C6D7] shrink-0" />
                  <span>
                    Aucune donnée privée ou contractuelle n&apos;est exposée sur ce
                    portail public.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 : Présentation de NEXORA */}
      <section id="mission" className="bg-[#F3F6FA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[#00A8B8]">
              Architecture institutionnelle
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#082B59]">
              Une gouvernance claire entre institutions et communautés tech
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              NEXORA remplace le suivi dispersé par un socle unique permettant
              d&apos;accompagner les communautés partenaires, de suivre les
              échéances conventionnelles et de produire des bilans d&apos;impact
              vérifiés.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: Building2,
                title: "Registre centralisé",
                desc: "Fiches structurées par communauté, responsables désignés, domaines technologiques et historique vérifiable des activités.",
              },
              {
                icon: ShieldCheck,
                title: "Conventions & conformité",
                desc: "Espace contractuel strictement privé, alertes d'échéance à 90/60/30 jours et minimisation des données (RGPD & loi n° 2019-014).",
              },
              {
                icon: Sparkles,
                title: "Intelligence Rodium.AI",
                desc: "Assistant Community Intelligence, brouillons de comptes rendus validés par l'humain et analyses d'impact fondées uniquement sur les données réelles.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-slate-200/80 shadow-sm">
                  <CardHeader>
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#082B59] text-[#00C6D7]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="pt-3 text-lg text-[#082B59]">
                      {item.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-slate-600 leading-relaxed">
                    {item.desc}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3 & 4 : Communautés publiées */}
      <section id="communautes" className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#00A8B8]">
                Écosystème de Lomé
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#082B59]">
                Communautés technologiques publiées
              </h2>
            </div>
            {hasDemo && (
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-50 text-amber-900"
              >
                Jeu de démonstration fictif — Hackathon Les Pros de la Tech
              </Badge>
            )}
          </div>

          {communities.length === 0 ? (
            <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              Aucune communauté publique publiée pour le moment.
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {communities.map((comm) => (
                <Card
                  key={comm.id}
                  className="border-slate-200 hover:border-[#00C6D7] transition-all shadow-sm hover:shadow-md flex flex-col"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <Badge className="bg-[#082B59]/10 text-[#082B59] hover:bg-[#082B59]/15 font-medium">
                        {comm.domain}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          comm.status === "ACTIVE"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }
                      >
                        {comm.status === "ACTIVE" ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <CardTitle className="pt-2 text-lg text-[#082B59]">
                      {comm.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between gap-4 text-sm text-slate-600">
                    <p className="line-clamp-3 leading-relaxed">
                      {comm.description}
                    </p>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <Globe2 className="h-3.5 w-3.5 text-[#00A8B8]" />
                        {comm.location}
                      </span>
                      <span className="font-semibold text-[#082B59]">
                        {comm._count.events} événement(s) public(s)
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 5 : Événements publics */}
      <section id="evenements" className="bg-[#F3F6FA] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#00A8B8]">
                Agenda & réalisations
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#082B59]">
                Événements publics récents et à venir
              </h2>
            </div>
            <Link href="/events">
              <Button variant="outline" className="border-[#082B59] text-[#082B59]">
                Voir le calendrier complet
              </Button>
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {events.map((evt) => (
              <Card key={evt.id} className="border-slate-200 bg-white shadow-sm">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <Badge className="bg-[#00C6D7]/15 text-[#082B59] hover:bg-[#00C6D7]/20">
                      {evt.eventType}
                    </Badge>
                    <span className="font-medium text-slate-500">
                      {evt.startDate.toISOString().slice(0, 10)}
                    </span>
                  </div>
                  <CardTitle className="pt-2 text-base text-[#082B59] leading-snug">
                    {evt.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs text-slate-600">
                  <p className="line-clamp-2 text-sm">{evt.description}</p>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-medium text-[#164E8A]">
                      {evt.community.name}
                    </span>
                    {evt.status === "COMPLETED" ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <Users className="h-3.5 w-3.5" />
                        {evt.participantCount} participants
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#082B59]">
                        <CalendarDays className="h-3.5 w-3.5 text-[#00C6D7]" />
                        À venir
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6 : Impact publiable */}
      <section id="impact" className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl bg-gradient-to-br from-[#082B59] to-[#164E8A] p-8 sm:p-12 text-white shadow-xl">
            <div className="grid gap-8 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 space-y-4">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#00C6D7]">
                  <TrendingUp className="h-4 w-4" />
                  Mesure d&apos;impact transparente
                </span>
                <h2 className="text-3xl font-bold tracking-tight">
                  Des chiffres calculés en temps réel, sans approximation
                </h2>
                <p className="text-slate-200 text-sm sm:text-base leading-relaxed">
                  Chaque indicateur publié sur NEXORA est issu directement des
                  enregistrements PostgreSQL validés : distinction nette entre
                  participations cumulées et bénéficiaires uniques, rapports PDF
                  horodatés et conformité aux principes de protection des données.
                </p>
                <div className="grid sm:grid-cols-2 gap-3 pt-2 text-sm text-slate-100">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#00C6D7]" />
                    <span>{upcomingEvents.length} événement(s) public(s) à venir</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#00C6D7]" />
                    <span>{completedEvents.length} réalisations récentes documentées</span>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 flex lg:justify-end">
                <Link href="/dashboard">
                  <Button
                    size="lg"
                    className="bg-[#00C6D7] hover:bg-[#00b0c0] text-[#082B59] font-bold"
                  >
                    Ouvrir le pilotage institutionnel
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7 : Footer institutionnel */}
      <footer className="mt-auto border-t border-slate-200 bg-[#051B38] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-3">
              <NexoraLogo variant="light" showTagline size="sm" />
              <p className="text-xs text-slate-400 max-w-xl">
                Plateforme de gestion des communautés développée dans le cadre
                du Hackathon Les Pros de la Tech. Les données de démonstration
                affichées par défaut sont fictives et ne constituent pas un
                registre officiel de l&apos;Institut français du Togo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-xs">
              <Link
                href="/legal/privacy"
                className="hover:text-[#00C6D7] transition-colors"
              >
                Politique de confidentialité
              </Link>
              <Link
                href="/legal/terms"
                className="hover:text-[#00C6D7] transition-colors"
              >
                Conditions d&apos;utilisation
              </Link>
              <Link
                href="/sign-in"
                className="hover:text-[#00C6D7] transition-colors"
              >
                Accès espace privé
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
