import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPublicDateFr } from "@/lib/public/format";

export type EventCardData = {
  id: string;
  title: string;
  description: string;
  eventType: string;
  location: string;
  startDate: Date | string;
  endDate: Date | string;
  posterUrl?: string | null;
  community: { name: string } | null;
  venue?: { name: string } | null;
  room?: { name: string } | null;
};

function formatTime(value: Date | string) {
  const d = typeof value === "string" ? new Date(value) : value;
  return d.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Lome",
  });
}

export function PublicEventCard({ event }: { event: EventCardData }) {
  const place =
    [event.venue?.name, event.room?.name].filter(Boolean).join(" · ") ||
    event.location;

  return (
    <article className="flex flex-col border border-[#D8E0EA] bg-white overflow-hidden">
      <div className="relative aspect-[16/9] bg-[#F3F6FA] border-b border-[#D8E0EA]">
        {event.posterUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.posterUrl}
            alt=""
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-[#082B59]/30">
            <CalendarDays className="h-12 w-12" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A]">
          {event.eventType}
        </div>
        <h3 className="text-lg font-bold tracking-tight text-[#082B59] leading-snug">
          {event.title}
        </h3>
        <p className="text-sm text-[#475569] line-clamp-3 leading-relaxed">
          {event.description}
        </p>
        <div className="mt-auto space-y-1.5 text-xs text-[#64748B] pt-2">
          <div className="flex items-start gap-2">
            <CalendarDays className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#082B59]" />
            <span>
              {formatPublicDateFr(event.startDate)} · {formatTime(event.startDate)}
              {" – "}
              {formatTime(event.endDate)}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#082B59]" />
            <span>
              {place}
              {event.community?.name ? ` · ${event.community?.name ?? 'Sans communauté'}` : ""}
            </span>
          </div>
        </div>
        <Link href={`/public/events/${event.id}`} className="pt-2">
          <Button
            variant="outline"
            className="w-full rounded-[6px] border-[#082B59] text-[#082B59]"
          >
            Voir les détails
            <ArrowRight className="ml-1.5 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </article>
  );
}
