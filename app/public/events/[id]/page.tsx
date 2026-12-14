import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { DemoEnvironmentBanner } from "@/components/public/demo-banner";
import { formatPublicDateFr } from "@/lib/public/format";

export const dynamic = "force-dynamic";

export default async function PublicEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prisma = await getPrisma();

  const event = await prisma.event.findFirst({
    where: {
      id,
      visibility: "PUBLIC",
      status: { in: ["APPROVED", "COMPLETED"] },
      community: { isPublic: true, status: { not: "ARCHIVED" } },
    },
    select: {
      id: true,
      title: true,
      description: true,
      eventType: true,
      location: true,
      startDate: true,
      endDate: true,
      objectives: true,
      results: true,
      participantCount: true,
      uniqueParticipantCount: true,
      status: true,
      reportContent: true,
      isDemo: true,
      community: {
        select: {
          id: true,
          name: true,
          domain: true,
        },
      },
    },
  });

  if (!event) notFound();

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-[#D8E0EA]">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between px-6 lg:px-12">
          <Link href="/">
            <NexoraLogo variant="dark" size="sm" />
          </Link>
          <Link href="/#evenements">
            <Button variant="ghost" className="text-[#082B59]">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              Agenda public
            </Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-12 space-y-8">
        {event.isDemo ? <DemoEnvironmentBanner /> : null}

        <div className="space-y-3">
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="font-semibold uppercase tracking-[0.06em] text-[#164E8A]">
              {event.eventType}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
              <span
                className={`h-2 w-2 ${
                  event.status === "COMPLETED" ? "bg-emerald-600" : "bg-[#00C6D7]"
                }`}
              />
              {event.status === "COMPLETED" ? "Réalisé" : "À venir"}
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#082B59]">
            {event.title}
          </h1>
          <p className="text-sm text-[#64748B]">
            {formatPublicDateFr(event.startDate)} · {event.location}
          </p>
          <Link
            href={`/public/communities/${event.community.id}`}
            className="inline-block text-sm font-semibold text-[#164E8A] hover:underline"
          >
            {event.community.name} · {event.community.domain}
          </Link>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#082B59]">Présentation</h2>
          <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
            {event.description}
          </p>
        </section>

        <section className="rounded-[8px] border border-[#D8E0EA] bg-[#F3F6FA] p-5 space-y-2">
          <h2 className="text-sm font-bold text-[#082B59]">Objectifs</h2>
          <p className="text-sm text-[#475569] whitespace-pre-line">
            {event.objectives}
          </p>
          {event.status === "COMPLETED" ? (
            <dl className="grid grid-cols-2 gap-4 pt-3 border-t border-[#D8E0EA] text-sm">
              <div>
                <dt className="text-xs text-[#64748B]">Participations cumulées</dt>
                <dd className="font-semibold tabular-nums text-[#082B59]">
                  {event.participantCount}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">
                  Participants uniques déclarés
                </dt>
                <dd className="font-semibold tabular-nums text-[#082B59]">
                  {event.uniqueParticipantCount ?? "—"}
                </dd>
              </div>
            </dl>
          ) : null}
        </section>

        {event.results ? (
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#082B59]">Résultats</h2>
            <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
              {event.results}
            </p>
          </section>
        ) : null}

        {event.reportContent?.trim() ? (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#082B59]">
              Compte rendu public
            </h2>
            <div className="rounded-[8px] border border-[#D8E0EA] p-5 text-sm text-[#475569] whitespace-pre-wrap leading-relaxed">
              {event.reportContent}
            </div>
          </section>
        ) : (
          <p className="text-sm text-[#64748B]">
            Aucun compte rendu public n&apos;est publié pour cet événement.
          </p>
        )}
      </main>
    </div>
  );
}
