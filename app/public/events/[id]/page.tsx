import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { getPublicEventById } from "@/lib/public/events-query";
import { PublicSiteHeader } from "@/components/public/site-header";
import { EventRegistrationForm } from "@/components/public/event-registration-form";
import { Button } from "@/components/ui/button";
import { formatPublicDateFr } from "@/lib/public/format";
import { getPublicViewer } from "@/lib/public/viewer";

export const dynamic = "force-dynamic";

function formatTime(d: Date) {
  return d.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lome",
  });
}

export default async function PublicEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const prisma = await getPrisma();
  const [event, viewer] = await Promise.all([
    getPublicEventById(prisma, id),
    getPublicViewer(),
  ]);
  if (!event) notFound();

  const place =
    [event.venue?.name, event.room?.name].filter(Boolean).join(" · ") ||
    event.location;

  const registered = event._count.registrations ?? 0;
  const isFull =
    event.capacity != null && registered >= event.capacity;
  const deadlinePassed = Boolean(
    event.registrationDeadline &&
      event.registrationDeadline.getTime() < Date.now(),
  );
  const eventPast =
    event.status === "COMPLETED" ||
    event.startDate.getTime() < Date.now() - 6 * 3600_000;
  const registrationClosed = deadlinePassed || eventPast;
  const closedReason = isFull
    ? "La capacité d'accueil de cet événement est atteinte."
    : deadlinePassed
      ? "La date limite d'inscription est dépassée."
      : eventPast
        ? "Les inscriptions sont closes (événement passé ou terminé)."
        : null;
  const spotsLeft =
    event.capacity != null
      ? Math.max(0, event.capacity - registered)
      : null;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <PublicSiteHeader viewer={viewer} />

      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-12 space-y-8">
        <Link href="/evenements">
          <Button variant="ghost" className="text-[#082B59] -ml-2">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Agenda public
          </Button>
        </Link>

        {event.posterUrl ? (
          <div className="aspect-[16/9] border border-[#D8E0EA] overflow-hidden bg-[#F3F6FA]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={event.posterUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A]">
            {event.eventType}
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#082B59]">
            {event.title}
          </h1>
          <p className="text-sm text-[#64748B]">
            {formatPublicDateFr(event.startDate)} · {formatTime(event.startDate)}{" "}
            – {formatTime(event.endDate)}
          </p>
          <p className="text-sm text-[#475569]">{place}</p>
          <Link
            href={event.community ? `/public/communities/${event.community.id}` : '/communautes'}
            className="inline-block text-sm font-semibold text-[#164E8A] hover:underline"
          >
            {event.community?.name ?? 'Sans communauté'}
          </Link>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-[#082B59]">Présentation</h2>
          <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
            {event.description}
          </p>
        </section>

        {event.program ? (
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#082B59]">Programme</h2>
            <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
              {event.program}
            </p>
          </section>
        ) : null}

        {event.participationConditions ? (
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#082B59]">
              Conditions de participation
            </h2>
            <p className="text-sm leading-relaxed text-[#475569] whitespace-pre-line">
              {event.participationConditions}
            </p>
          </section>
        ) : null}

        <dl className="grid gap-4 sm:grid-cols-2 border border-[#D8E0EA] bg-[#F3F6FA] p-5 text-sm">
          {event.capacity != null ? (
            <div>
              <dt className="text-xs text-[#64748B]">Capacité</dt>
              <dd className="font-semibold text-[#082B59]">
                {event.capacity} places · {registered} inscrits
                {isFull ? " · Complet" : ""}
              </dd>
            </div>
          ) : null}
          {event.registrationDeadline ? (
            <div>
              <dt className="text-xs text-[#64748B]">Limite d&apos;inscription</dt>
              <dd className="font-semibold text-[#082B59]">
                {formatPublicDateFr(event.registrationDeadline)}
                {deadlinePassed ? " · Clôturée" : ""}
              </dd>
            </div>
          ) : null}
          {event.contactName ? (
            <div>
              <dt className="text-xs text-[#64748B]">Organisateur</dt>
              <dd className="font-semibold text-[#082B59]">{event.contactName}</dd>
            </div>
          ) : null}
        </dl>

        <EventRegistrationForm
          eventId={event.id}
          externalUrl={event.externalRegistrationUrl}
          isFull={isFull}
          registrationClosed={registrationClosed}
          closedReason={closedReason}
          spotsLeft={spotsLeft}
        />
      </main>
    </div>
  );
}
