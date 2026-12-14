import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { isRodiumConfigured } from "@/lib/auth/config";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { DemoEnvironmentBanner } from "@/components/public/demo-banner";
import { PublicCommunityCardView } from "@/components/public/community-card";
import { PublicEventsTable } from "@/components/public/events-table";
import { SupportHelpFab } from "@/components/support/support-help-fab";
import { DEMO_ENVIRONMENT_BANNER } from "@/lib/public/copy";
import { loadPublicPortalData } from "@/lib/public/metrics";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const prisma = await getPrisma();
  const { stats, communities, events, hasDemoData } =
    await loadPublicPortalData(prisma);
  const rodiumReady = isRodiumConfigured();

  const eventTableRows = events.map((e) => ({
    ...e,
    startDate: e.startDate.toISOString(),
  }));

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-[#D8E0EA] bg-white">
        <div className="mx-auto flex h-18 max-w-[1240px] items-center justify-between px-6 lg:px-12">
          <Link href="/" className="flex items-center">
            <NexoraLogo variant="dark" size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#64748B]">
            <a href="#mission" className="hover:text-[#082B59] transition-colors">
              Présentation
            </a>
            <a
              href="#communautes"
              className="hover:text-[#082B59] transition-colors"
            >
              Communautés
            </a>
            <a
              href="#evenements"
              className="hover:text-[#082B59] transition-colors"
            >
              Événements
            </a>
            <a href="#impact" className="hover:text-[#082B59] transition-colors">
              Impact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <Button variant="ghost" className="text-[#082B59]">
                Connexion
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                Espace pilotage
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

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
                <span className="swiss-label text-[#082B59]">
                  Hackathon Les Pros de la Tech — Portail des Communautés
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold tracking-[-0.035em] leading-[1.03] text-[#082B59]">
                Connecter les communautés.
                <br />
                <span className="text-[#164E8A]">Mesurer l&apos;impact.</span>
              </h1>

              <p className="max-w-[58ch] text-base sm:text-lg text-[#475569] leading-relaxed">
                NEXORA centralise les communautés technologiques de Lomé, leurs
                responsables, leurs événements, leurs conventions et leurs
                indicateurs d&apos;activité au sein d&apos;une plateforme
                institutionnelle rigoureuse
                {rodiumReady
                  ? ", assistée par Rodium.AI sur les données PostgreSQL validées."
                  : ". L’assistance Rodium.AI est disponible dans l’espace privé dès configuration de la clé API."}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link href="/dashboard">
                  <Button
                    size="lg"
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    Accéder au tableau de bord
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <a href="#communautes">
                  <Button size="lg" variant="outline">
                    Consulter le registre public
                  </Button>
                </a>
              </div>
            </div>

            <div className="lg:col-span-4 border-t-[3px] border-[#082B59] bg-[#F3F6FA] p-6 rounded-b-[8px] border-x border-b border-x-[#D8E0EA] border-b-[#D8E0EA] space-y-4">
              <div className="flex items-center justify-between">
                <span className="swiss-label">Périmètre institutionnel</span>
                <span className="h-2 w-8 bg-[#00C6D7]" />
              </div>

              <dl className="divide-y divide-[#D8E0EA] text-sm">
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#64748B]">Territoire</dt>
                  <dd className="font-semibold text-[#082B59]">Lomé, Togo</dd>
                </div>
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#64748B]">Gouvernance</dt>
                  <dd className="font-semibold text-[#082B59]">RBAC 3 rôles</dd>
                </div>
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#64748B]">Analyse IA</dt>
                  <dd className="font-semibold text-[#082B59]">
                    {rodiumReady ? "Rodium.AI connecté" : "Rodium.AI (clé requise)"}
                  </dd>
                </div>
                <div className="py-2.5 flex items-baseline justify-between gap-4">
                  <dt className="text-[#64748B]">Confidentialité</dt>
                  <dd className="font-semibold text-[#082B59]">
                    RGPD · Loi 2019-014
                  </dd>
                </div>
              </dl>

              <div className="flex items-start gap-2.5 border-t border-[#D8E0EA] pt-3 text-xs text-[#64748B] leading-relaxed">
                <ShieldCheck className="h-4 w-4 text-[#082B59] shrink-0 mt-0.5" />
                <span>
                  Aucune donnée privée ni convention confidentielle n&apos;est
                  accessible sur le portail public.
                </span>
              </div>
            </div>
          </div>

          <div className="mt-16 border-t-2 border-[#082B59] pt-8 grid grid-cols-2 gap-8 lg:grid-cols-4">
            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#082B59] tabular-nums">
                {stats.publicCommunities}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Communautés publiées
              </div>
            </div>
            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#00A3B4] tabular-nums">
                {stats.eventsCompleted}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Événements réalisés
              </div>
            </div>
            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#082B59] tabular-nums">
                {stats.cumulativeParticipations}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Participations cumulées
              </div>
            </div>
            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#00A3B4] tabular-nums">
                {stats.domainsCount}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Domaines couverts
              </div>
            </div>
          </div>
          <p className="mt-4 max-w-3xl text-[11px] text-[#64748B] leading-relaxed">
            {stats.scopeLabel} Liste récente ci-dessous :{" "}
            {stats.recentListCompleted} réalisés et {stats.recentListUpcoming}{" "}
            à venir (participations visibles sur la liste :{" "}
            {stats.recentListParticipations}).
          </p>
        </div>
      </section>

      <section
        id="mission"
        className="border-t border-[#D8E0EA] bg-[#F3F6FA] py-20"
      >
        <div className="mx-auto max-w-[1240px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-3 space-y-2">
              <span className="swiss-label block text-[#082B59]">
                01 / Présentation
              </span>
              <div className="h-0.5 w-10 bg-[#00C6D7]" />
            </div>

            <div className="lg:col-span-9 space-y-10">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#082B59] leading-tight">
                  Une gouvernance lisible entre institutions et communautés
                  technologiques
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  NEXORA remplace les suivis dispersés par un socle unique
                  permettant de recenser les communautés partenaires, piloter
                  les échéances contractuelles et publier des bilans mesurables.
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-3">
                {[
                  {
                    index: "01",
                    title: "Registre centralisé",
                    desc: "Fiches structurées par communauté, responsables désignés, domaines technologiques et historique vérifiable des activités.",
                  },
                  {
                    index: "02",
                    title: "Conventions sécurisées",
                    desc: "Espace contractuel strictement privé, téléchargements par URL signée temporaire et alertes d'échéance à 90, 60 et 30 jours.",
                  },
                  {
                    index: "03",
                    title: rodiumReady
                      ? "Analyse Rodium.AI"
                      : "Analyse Rodium.AI (espace privé)",
                    desc: rodiumReady
                      ? "Community Intelligence, brouillons de comptes rendus validés par l’humain et synthèses basées exclusivement sur PostgreSQL."
                      : "Disponible dans l’espace privé une fois RODIUM_API_KEY configurée : Community Intelligence, comptes rendus et analyse d’impact sans invention de statistiques.",
                  },
                ].map((item) => (
                  <div
                    key={item.index}
                    className="rounded-[8px] border border-[#D8E0EA] border-t-2 border-t-[#082B59] bg-white p-6 space-y-3"
                  >
                    <div className="font-mono text-xs font-semibold text-[#00A3B4]">
                      {item.index}
                    </div>
                    <h3 className="text-base font-bold text-[#082B59]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        id="communautes"
        className="border-t border-[#D8E0EA] bg-white py-20"
      >
        <div className="mx-auto max-w-[1240px] px-6 lg:px-12 space-y-10">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end">
            <div className="lg:col-span-3 space-y-2">
              <span className="swiss-label block text-[#082B59]">
                02 / Écosystème de Lomé
              </span>
              <div className="h-0.5 w-10 bg-[#00C6D7]" />
            </div>
            <div className="lg:col-span-9 space-y-3">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#082B59]">
                Communautés technologiques publiées
              </h2>
              {hasDemoData ? <DemoEnvironmentBanner /> : null}
            </div>
          </div>

          {communities.length === 0 ? (
            <div className="rounded-[8px] border border-dashed border-[#CBD5E1] p-12 text-left text-sm text-[#64748B]">
              Aucune communauté publique n&apos;est encore publiée dans le
              registre.
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {communities.map((comm) => (
                <PublicCommunityCardView key={comm.id} community={comm} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section
        id="evenements"
        className="border-t border-[#D8E0EA] bg-[#F3F6FA] py-20"
      >
        <div className="mx-auto max-w-[1240px] px-6 lg:px-12 space-y-10">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-end">
            <div className="lg:col-span-3 space-y-2">
              <span className="swiss-label block text-[#082B59]">
                03 / Agenda & réalisations
              </span>
              <div className="h-0.5 w-10 bg-[#00C6D7]" />
            </div>
            <div className="lg:col-span-9 space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#082B59]">
                Événements publics récents et à venir
              </h2>
              <p className="text-sm text-[#64748B]">
                Liste récente limitée aux 12 derniers événements publics
                validés. Les indicateurs globaux ci-dessus portent sur
                l&apos;ensemble du registre.
              </p>
            </div>
          </div>

          <PublicEventsTable events={eventTableRows} />
        </div>
      </section>

      <section id="impact" className="bg-[#082B59] text-white py-20">
        <div className="mx-auto max-w-[1240px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-3 space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.11em] text-[#00C6D7] block">
                04 / Mesure d&apos;impact
              </span>
              <div className="h-0.5 w-10 bg-[#00C6D7]" />
            </div>

            <div className="lg:col-span-6 space-y-5 text-left">
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
                Des indicateurs calculés sur données réelles, sans
                approximation.
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-[58ch]">
                Distinction stricte : participations cumulées (somme des
                effectifs déclarés) ≠ participants uniques déclarés par
                événement. Les conventions et documents privés restent hors
                portail public.
              </p>

              <div className="grid grid-cols-2 gap-6 border-t border-white/20 pt-6">
                <div>
                  <div className="text-2xl font-bold text-[#00C6D7] tabular-nums">
                    {stats.eventsUpcoming}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Événements publics à venir (registre complet)
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white tabular-nums">
                    {stats.eventsCompleted}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Événements réalisés (registre complet)
                  </div>
                </div>
                {stats.uniqueParticipantsDeclared !== null ? (
                  <div className="col-span-2">
                    <div className="text-2xl font-bold text-[#00C6D7] tabular-nums">
                      {stats.uniqueParticipantsDeclared}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      Somme des participants uniques déclarés par événement
                      (non dédoublonnés entre événements)
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-3 flex lg:justify-end lg:pt-2">
              <Link href="/dashboard">
                <Button
                  size="lg"
                  className="bg-[#00C6D7] hover:bg-[#00b2c2] text-[#082B59] font-bold"
                >
                  Ouvrir le pilotage
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-auto border-t border-[#D8E0EA] bg-white text-slate-700">
        <div className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-3">
              <NexoraLogo variant="dark" showTagline size="sm" />
              <p className="text-xs text-[#64748B] max-w-lg leading-relaxed">
                {DEMO_ENVIRONMENT_BANNER}
              </p>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <div className="swiss-label text-[#082B59]">Portail public</div>
              <ul className="space-y-2 text-[#64748B]">
                <li>
                  <a href="#communautes" className="hover:text-[#082B59]">
                    Communautés
                  </a>
                </li>
                <li>
                  <a href="#evenements" className="hover:text-[#082B59]">
                    Événements
                  </a>
                </li>
                <li>
                  <a href="#impact" className="hover:text-[#082B59]">
                    Impact
                  </a>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <div className="swiss-label text-[#082B59]">
                Conformité & accès
              </div>
              <ul className="space-y-2 text-[#64748B]">
                <li>
                  <Link href="/legal/privacy" className="hover:text-[#082B59]">
                    Politique de confidentialité
                  </Link>
                </li>
                <li>
                  <Link href="/legal/terms" className="hover:text-[#082B59]">
                    Conditions d&apos;utilisation
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-[#082B59]">
                    Accès espace privé
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-[#E2E8F0] pt-5 flex flex-wrap items-center justify-between gap-4 text-[11px] text-[#64748B]">
            <span>
              NEXORA — Connecter les communautés. Mesurer l&apos;impact.
            </span>
            <span>Conformité RGPD &amp; Loi togolaise n° 2019-014</span>
          </div>
        </div>
      </footer>

      <SupportHelpFab />
    </div>
  );
}
