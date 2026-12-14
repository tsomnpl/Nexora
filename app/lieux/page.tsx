import Link from "next/link";
import { MapPin, ExternalLink } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function LieuxPage() {
  const prisma = await getPrisma();
  const venues = await prisma.venue.findMany({
    where: { isActive: true },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
    include: {
      rooms: {
        where: { isActive: true },
        orderBy: { name: "asc" },
      },
    },
  });

  return (
    <div className="min-h-screen bg-white">
      <PublicSiteHeader />
      <main className="mx-auto max-w-[1240px] space-y-12 px-6 py-12 lg:px-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Espaces
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#082B59] sm:text-4xl">
            Lieux &amp; salles
          </h1>
          <p className="leading-relaxed text-[#475569]">
            Uniquement des lieux et salles actifs validés dans NEXORA. Aucune
            salle inventée n&apos;est affichée. Les lieux extérieurs peuvent
            être ajoutés par l&apos;administration pour des événements hors
            Institut.
          </p>
          <Link href="/institut" className="inline-block text-sm text-[#164E8A] underline">
            Présentation de l&apos;Institut français
          </Link>
        </div>

        {venues.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            Aucun lieu actif pour le moment. L&apos;administration peut les
            publier depuis l&apos;espace privé.
          </p>
        ) : (
          venues.map((venue) => (
            <section
              key={venue.id}
              className="space-y-6 border border-[#D8E0EA] p-6 lg:p-8"
            >
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-2xl font-bold text-[#082B59]">
                      {venue.name}
                    </h2>
                    <span className="rounded-[4px] border border-[#D8E0EA] bg-[#F3F6FA] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#082B59]">
                      {venue.kind === "EXTERNAL" ? "Lieu extérieur" : "Institut"}
                    </span>
                  </div>
                  <p className="flex items-start gap-2 text-sm text-[#475569]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#082B59]" />
                    {venue.address}, {venue.city}, {venue.country}
                  </p>
                  {venue.description ? (
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#475569]">
                      {venue.description}
                    </p>
                  ) : null}
                  {venue.openingHours ? (
                    <p className="text-sm text-[#64748B]">
                      Horaires : {venue.openingHours}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3 pt-2">
                    {venue.mapUrl ? (
                      <a
                        href={venue.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="outline" className="rounded-[6px]">
                          Carte
                          <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      </a>
                    ) : null}
                    {venue.website ? (
                      <a
                        href={venue.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="ghost" className="text-[#082B59]">
                          Site
                        </Button>
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="space-y-3 lg:col-span-5">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[#082B59]">
                    Espaces actifs
                  </h3>
                  {venue.rooms.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      Aucune salle active pour ce lieu. Les réservations peuvent
                      utiliser un lieu extérieur ou attendre la validation
                      d&apos;un espace.
                    </p>
                  ) : (
                    venue.rooms.map((room) => (
                      <div
                        key={room.id}
                        className="space-y-1 border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                      >
                        <div className="font-semibold text-[#082B59]">
                          {room.name}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          {room.category}
                          {room.capacity != null
                            ? ` · capacité max. ${room.capacity}`
                            : " · capacité à confirmer"}
                        </div>
                        {room.description ? (
                          <p className="pt-1 text-xs text-[#475569]">
                            {room.description}
                          </p>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          ))
        )}
      </main>
    </div>
  );
}
