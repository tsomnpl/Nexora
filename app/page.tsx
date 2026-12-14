import Link from "next/link";
import { ArrowRight, ArrowUpRight, ShieldCheck } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PublicLandingPage() {
  const prisma = await getPrisma();
  const now = new Date();

  const [communities, events, allCompletedCount, totalParticipantsAgg] =
    await Promise.all([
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
        take: 8,
      }),
      prisma.event.count({
        where: { visibility: "PUBLIC", status: "COMPLETED" },
      }),
      prisma.event.aggregate({
        where: { visibility: "PUBLIC", status: "COMPLETED" },
        _sum: { participantCount: true },
      }),
    ]);

  const completedEvents = events.filter((e) => e.status === "COMPLETED");
  const upcomingEvents = events.filter(
    (e) => e.status === "APPROVED" && e.startDate >= now,
  );
  const cumulativeParticipants = totalParticipantsAgg._sum.participantCount ?? 0;
  const domains = Array.from(new Set(communities.map((c) => c.domain)));
  const hasDemo = communities.some((c) => c.isDemo);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Navigation suisse minimaliste — fond blanc pur, filet fin */}
      <header className="sticky top-0 z-30 border-b border-[#D8E0EA] bg-white">
        <div className="mx-auto flex h-18 max-w-[1240px] items-center justify-between px-6 lg:px-12">
          <Link href="/" className="flex items-center">
            <NexoraLogo variant="dark" size="sm" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#64748B]">
            <a
              href="#mission"
              className="hover:text-[#082B59] transition-colors"
            >
              Architecture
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
            <a
              href="#impact"
              className="hover:text-[#082B59] transition-colors"
            >
              Impact
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link href="/sign-in">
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

      {/* Section 1 : Hero — Grille 12 colonnes asymétrique sur blanc pur */}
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
                institutionnelle rigoureuse et assistée par Rodium.AI.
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

            {/* Bloc d'ancrage éditorial à droite — géométrie sobre, sans dégradé */}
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
                  <dd className="font-semibold text-[#082B59]">Rodium.AI</dd>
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

          {/* Bandeau d'indicateurs clés — Style affiche suisse (filet supérieur 2px #082B59) */}
          <div className="mt-16 border-t-2 border-[#082B59] pt-8 grid grid-cols-2 gap-8 lg:grid-cols-4">
            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#082B59] tabular-nums">
                {communities.length}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Communautés publiées
              </div>
            </div>

            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#00A3B4] tabular-nums">
                {allCompletedCount}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Événements réalisés
              </div>
            </div>

            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#082B59] tabular-nums">
                {cumulativeParticipants}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Participations cumulées
              </div>
            </div>

            <div className="text-left">
              <div className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#00A3B4] tabular-nums">
                {domains.length}
              </div>
              <div className="mt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#64748B]">
                Domaines couverts
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 : Architecture & Mission — Alternance gris clair #F3F6FA */}
      <section
        id="mission"
        className="border-t border-[#D8E0EA] bg-[#F3F6FA] py-20"
      >
        <div className="mx-auto max-w-[1240px] px-6 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-3 space-y-2">
              <span className="swiss-label block text-[#082B59]">
                01 / Architecture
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
                    title: "Analyse Rodium.AI",
                    desc: "Assistant Community Intelligence, brouillons de comptes rendus validés par l'humain et synthèses basées exclusivement sur PostgreSQL.",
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

      {/* Section 3 : Communautés publiées — Fond blanc pur */}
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

            <div className="lg:col-span-9 flex flex-col gap-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#082B59]">
                Communautés technologiques publiées
              </h2>

              {/* Bandeau rectangulaire discret (aucune pilule / capsule) */}
              {hasDemo && (
                <div className="swiss-banner px-4 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="font-semibold text-[#082B59]">
                      Jeu de démonstration fictif — Hackathon Les Pros de la
                      Tech.
                    </strong>{" "}
                    Les entités affichées servent à illustrer le fonctionnement
                    de la plateforme et ne constituent pas un registre officiel.
                  </span>
                </div>
              )}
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
                <article
                  key={comm.id}
                  className="flex flex-col justify-between rounded-[8px] border border-[#D8E0EA] bg-white p-6 transition-colors hover:border-[#082B59]"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3 text-xs">
                      <span className="font-semibold uppercase tracking-[0.06em] text-[#164E8A]">
                        {comm.domain}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <span
                          className={`inline-block h-2 w-2 ${
                            comm.status === "ACTIVE"
                              ? "bg-emerald-600"
                              : "bg-slate-400"
                          }`}
                        />
                        {comm.status === "ACTIVE" ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-[#082B59] leading-snug">
                      {comm.name}
                    </h3>

                    <p className="text-sm text-[#475569] leading-relaxed line-clamp-3">
                      {comm.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                    <span>{comm.location}</span>
                    <span className="font-semibold text-[#082B59] tabular-nums">
                      {comm._count.events} événement(s) public(s)
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 4 : Événements publics — Tableau structuré sur fond #F3F6FA */}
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

            <div className="lg:col-span-9 flex flex-wrap items-end justify-between gap-4">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#082B59]">
                Événements publics récents et à venir
              </h2>
              <Link href="/events">
                <Button variant="outline">
                  Calendrier complet
                  <ArrowUpRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="rounded-[8px] border border-[#D8E0EA] bg-white overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-[#082B59] bg-[#F3F6FA]/70">
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                    Date (GMT)
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                    Événement
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                    Communauté
                  </th>
                  <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                    Type
                  </th>
                  <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                    Statut / Participation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {events.map((evt) => (
                  <tr
                    key={evt.id}
                    className="hover:bg-[#F3F6FA]/60 transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] whitespace-nowrap tabular-nums">
                      {evt.startDate.toISOString().slice(0, 10)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-[#082B59]">
                        {evt.title}
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                        {evt.location}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                      {evt.community.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium uppercase tracking-[0.04em] text-[#164E8A] whitespace-nowrap">
                      {evt.eventType}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {evt.status === "COMPLETED" ? (
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#082B59] tabular-nums">
                          <span className="h-2 w-2 bg-emerald-600" />
                          {evt.participantCount} participants
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#164E8A]">
                          <span className="h-2 w-2 bg-[#00C6D7]" />
                          À venir
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 5 : Bascule délibérée dans le bleu profond NEXORA (#082B59 uni, zéro dégradé) */}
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
                Chaque chiffre publié sur NEXORA provient directement des
                enregistrements PostgreSQL validés : distinction stricte entre
                participations cumulées et bénéficiaires uniques, rapports PDF
                et CSV horodatés, et journalisation des actions sensibles.
              </p>

              <div className="grid grid-cols-2 gap-6 border-t border-white/20 pt-6">
                <div>
                  <div className="text-2xl font-bold text-[#00C6D7] tabular-nums">
                    {upcomingEvents.length}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Événement(s) public(s) programmé(s)
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white tabular-nums">
                    {completedEvents.length}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    Réalisations récentes documentées
                  </div>
                </div>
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

      {/* Footer institutionnel — Fond blanc pur, grille 12 colonnes */}
      <footer className="mt-auto border-t border-[#D8E0EA] bg-white text-slate-700">
        <div className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            <div className="lg:col-span-6 space-y-3">
              <NexoraLogo variant="dark" showTagline size="sm" />
              <p className="text-xs text-[#64748B] max-w-lg leading-relaxed">
                Plateforme de gestion des communautés développée dans le cadre
                du Hackathon Les Pros de la Tech. Les données de démonstration
                affichées par défaut sont fictives et ne constituent pas un
                registre officiel de l&apos;Institut français du Togo.
              </p>
            </div>

            <div className="lg:col-span-3 space-y-2.5 text-xs">
              <div className="swiss-label text-[#082B59]">Plateforme</div>
              <ul className="space-y-2 text-[#64748B]">
                <li>
                  <Link href="/dashboard" className="hover:text-[#082B59]">
                    Tableau de bord
                  </Link>
                </li>
                <li>
                  <Link href="/communities" className="hover:text-[#082B59]">
                    Registre des communautés
                  </Link>
                </li>
                <li>
                  <Link href="/events" className="hover:text-[#082B59]">
                    Calendrier des événements
                  </Link>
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
                  <Link href="/sign-in" className="hover:text-[#082B59]">
                    Accès espace privé
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-[#E2E8F0] pt-5 flex flex-wrap items-center justify-between gap-4 text-[11px] text-[#64748B]">
            <span>NEXORA — Connecter les communautés. Mesurer l&apos;impact.</span>
            <span>Conformité RGPD &amp; Loi togolaise n° 2019-014</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
