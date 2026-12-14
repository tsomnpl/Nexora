import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { DemoEnvironmentBanner } from "@/components/public/demo-banner";
import { CollaborationTimeline } from "@/components/public/collaboration-timeline";
import {
  communityStatusLabel,
} from "@/lib/public/copy";
import { formatPublicDateFr } from "@/lib/public/format";
import { buildCollaborationTimeline } from "@/lib/public/timeline";

export const dynamic = "force-dynamic";

export default async function PublicCommunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prisma = await getPrisma();

  const community = await prisma.community.findFirst({
    where: {
      id,
      isPublic: true,
      status: { not: "ARCHIVED" },
    },
    select: {
      id: true,
      name: true,
      description: true,
      domain: true,
      location: true,
      status: true,
      website: true,
      responsibleName: true,
      isDemo: true,
      joinedAt: true,
      events: {
        where: {
          visibility: "PUBLIC",
          status: { in: ["APPROVED", "COMPLETED"] },
        },
        select: {
          id: true,
          title: true,
          eventType: true,
          startDate: true,
          status: true,
          visibility: true,
          participantCount: true,
          uniqueParticipantCount: true,
          reportContent: true,
          isDemo: true,
          location: true,
        },
        orderBy: { startDate: "desc" },
      },
      conventions: {
        where: { isSharedWithCommunity: true },
        select: {
          id: true,
          title: true,
          signatureDate: true,
          status: true,
          isDemo: true,
        },
      },
      documents: {
        where: {
          storageScope: "PUBLIC",
          isSharedWithCommunity: true,
        },
        select: {
          id: true,
          title: true,
          fileName: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 12,
      },
    },
  });

  if (!community) notFound();

  const completed = community.events.filter((e) => e.status === "COMPLETED");
  const upcoming = community.events.filter((e) => e.status === "APPROVED");
  const cumulative = completed.reduce((sum, e) => sum + e.participantCount, 0);
  const uniqueSum = completed.reduce(
    (sum, e) => sum + (e.uniqueParticipantCount ?? 0),
    0,
  );

  const timeline = buildCollaborationTimeline({
    community: {
      id: community.id,
      name: community.name,
      joinedAt: community.joinedAt,
      isDemo: community.isDemo,
    },
    events: community.events,
    conventions: community.conventions,
    linkMode: "public",
  });

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-[#D8E0EA]">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-6 lg:px-12">
          <Link href="/">
            <NexoraLogo variant="dark" size="sm" />
          </Link>
          <Link href="/#communautes">
            <Button variant="ghost" className="text-[#082B59]">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Registre public
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12 space-y-10">
        {community.isDemo ? <DemoEnvironmentBanner /> : null}

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-semibold uppercase tracking-[0.06em] text-[#164E8A]">
                  {community.domain}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-700">
                  <span
                    className={`h-2 w-2 ${
                      community.status === "ACTIVE"
                        ? "bg-emerald-600"
                        : "bg-slate-400"
                    }`}
                  />
                  {communityStatusLabel(community.status)}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#082B59]">
                {community.name}
              </h1>
              <p className="text-sm text-[#64748B]">{community.location}</p>
            </div>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#082B59]">Présentation</h2>
              <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
                {community.description}
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-lg font-bold text-[#082B59]">
                Responsable (affichage public)
              </h2>
              <p className="text-sm text-[#475569]">
                {community.responsibleName}
              </p>
              {community.website ? (
                <a
                  href={community.website}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-[#164E8A] hover:underline"
                >
                  {community.website}
                </a>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-bold text-[#082B59]">
                Historique des événements publics
              </h2>
              <div className="rounded-[8px] border border-[#D8E0EA] overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-[#F3F6FA] border-b border-[#D8E0EA]">
                    <tr>
                      <th className="px-4 py-2.5 text-left text-[11px] uppercase tracking-[0.06em] text-[#082B59]">
                        Date
                      </th>
                      <th className="px-4 py-2.5 text-left text-[11px] uppercase tracking-[0.06em] text-[#082B59]">
                        Événement
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] uppercase tracking-[0.06em] text-[#082B59]">
                        Statut
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {community.events.map((event) => (
                      <tr key={event.id}>
                        <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                          {formatPublicDateFr(event.startDate)}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/public/events/${event.id}`}
                            className="font-semibold text-[#082B59] hover:underline"
                          >
                            {event.title}
                          </Link>
                          <div className="text-xs text-[#64748B]">
                            {event.eventType} · {event.location}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-[#082B59] tabular-nums">
                          {event.status === "COMPLETED"
                            ? `Réalisé · ${event.participantCount}`
                            : "À venir"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {community.documents.length > 0 ? (
              <section className="space-y-3">
                <h2 className="text-lg font-bold text-[#082B59]">
                  Documents publics
                </h2>
                <ul className="space-y-2 text-sm text-[#475569]">
                  {community.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="rounded-[6px] border border-[#D8E0EA] px-3 py-2"
                    >
                      {doc.title}{" "}
                      <span className="text-xs text-[#64748B]">
                        ({doc.fileName})
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>

          <aside className="lg:col-span-4 space-y-8">
            <div className="rounded-[8px] border border-[#D8E0EA] border-t-2 border-t-[#082B59] bg-[#F3F6FA] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#082B59]">Statistiques</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">Événements réalisés</dt>
                  <dd className="font-semibold tabular-nums text-[#082B59]">
                    {completed.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">Événements à venir</dt>
                  <dd className="font-semibold tabular-nums text-[#082B59]">
                    {upcoming.length}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">Participations cumulées</dt>
                  <dd className="font-semibold tabular-nums text-[#082B59]">
                    {cumulative}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#64748B]">
                    Uniques déclarés (somme)
                  </dt>
                  <dd className="font-semibold tabular-nums text-[#082B59]">
                    {uniqueSum}
                  </dd>
                </div>
              </dl>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Périmètre : événements PUBLIC · APPROVED/COMPLETED de cette
                communauté uniquement. Aucune convention confidentielle.
              </p>
            </div>

            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#082B59]">
                Chronologie des collaborations
              </h2>
              <CollaborationTimeline items={timeline} />
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
