import { Suspense } from "react";
import Link from "next/link";
import { getPrisma } from "@/lib/db/prisma";
import { listPublicEvents } from "@/lib/public/events-query";
import { PublicSiteHeader } from "@/components/public/site-header";
import { EventsExplorer } from "@/components/public/events-explorer";
import { getPublicViewer } from "@/lib/public/viewer";

export const dynamic = "force-dynamic";

export default async function EvenementsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const get = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? v[0] : v;
  };

  const prisma = await getPrisma();
  const when = (get("when") as "ongoing" | "upcoming" | "past" | "all") || "upcoming";

  const [events, communities, rooms, viewer] = await Promise.all([
    listPublicEvents(prisma, {
      q: get("q"),
      eventType: get("eventType"),
      communityId: get("communityId"),
      roomId: get("roomId"),
      when,
      take: 60,
    }),
    prisma.community.findMany({
      where: { isPublic: true, status: { not: "ARCHIVED" } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    prisma.room.findMany({
      where: { isActive: true, venue: { isActive: true } },
      select: {
        id: true,
        name: true,
        venue: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    }),
    getPublicViewer(),
  ]);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12 space-y-8">
        <div className="space-y-3 max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Agenda public
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#082B59]">
            Découvrez les événements à venir à l&apos;Institut français du Togo
          </h1>
          <p className="text-[#475569] leading-relaxed">
            Ateliers, conférences, meetups et formations des communautés
            technologiques de Lomé — consultation libre, sans compte.
          </p>
        </div>

        <Suspense fallback={<p className="text-sm text-slate-500">Chargement…</p>}>
          <EventsExplorer
            initialEvents={events}
            communities={communities}
            rooms={rooms.map((r) => ({
              id: r.id,
              name: r.name,
              venueName: r.venue.name,
            }))}
          />
        </Suspense>

        <p className="text-sm text-[#64748B]">
          Vous organisez une activité ?{" "}
          <Link href="/proposer" className="text-[#164E8A] underline">
            Proposer une activité
          </Link>
        </p>
      </main>
    </div>
  );
}
