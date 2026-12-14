import Link from "next/link";
import { MapPin, ExternalLink } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { Button } from "@/components/ui/button";
import { getPublicViewer } from "@/lib/public/viewer";

export const dynamic = "force-dynamic";

export default async function InstitutPage() {
  const prisma = await getPrisma();
  const [venues, viewer] = await Promise.all([
    prisma.venue.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      include: {
        rooms: {
          where: { isActive: true },
          orderBy: { name: "asc" },
        },
      },
    }),
    getPublicViewer(),
  ]);

  return (
    <div className="min-h-screen bg-white">
      <PublicSiteHeader viewer={viewer} />
      <main className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12 space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#00C6D7]">
            Lieux &amp; espaces
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#082B59] tracking-tight">
            Institut français du Togo
          </h1>
          <p className="text-[#475569] leading-relaxed">
            Les lieux et salles présentés ici sont gérés dans NEXORA. Les
            capacités, équipements et horaires sont renseignés et mis à jour
            par l&apos;administration — aucune information non vérifiée n&apos;est
            inventée.
          </p>
        </div>

        {venues.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            Aucun lieu n&apos;est encore publié. L&apos;administration peut les
            ajouter depuis l&apos;espace privé.
          </p>
        ) : (
          venues.map((venue) => (
            <section
              key={venue.id}
              className="border border-[#D8E0EA] p-6 lg:p-8 space-y-6"
            >
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 space-y-3">
                  <h2 className="text-2xl font-bold text-[#082B59]">
                    {venue.name}
                  </h2>
                  <p className="flex items-start gap-2 text-sm text-[#475569]">
                    <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#082B59]" />
                    {venue.address}, {venue.city}, {venue.country}
                  </p>
                  {venue.description ? (
                    <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-wrap">
                      {venue.description}
                    </p>
                  ) : null}
                  {venue.accessInfo ? (
                    <p className="text-sm text-[#64748B]">
                      Accès : {venue.accessInfo}
                    </p>
                  ) : null}
                  {venue.openingHours ? (
                    <p className="text-sm text-[#64748B]">
                      Horaires : {venue.openingHours}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-3 pt-2">
                    {venue.mapUrl ? (
                      <a href={venue.mapUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" className="rounded-[6px]">
                          Voir sur la carte
                          <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      </a>
                    ) : null}
                    {venue.website ? (
                      <a href={venue.website} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" className="text-[#082B59]">
                          Site officiel
                        </Button>
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="lg:col-span-5 space-y-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[#082B59]">
                    Espaces
                  </h3>
                  {venue.rooms.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      Aucune salle active pour ce lieu.
                    </p>
                  ) : (
                    venue.rooms.map((room) => (
                      <div
                        key={room.id}
                        className="border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1"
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
                          <p className="text-xs text-[#475569] pt-1">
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

        <p className="text-sm text-[#64748B]">
          <Link href="/evenements" className="text-[#164E8A] underline">
            Voir les événements
          </Link>{" "}
          organisés dans ces espaces.
        </p>
      </main>
    </div>
  );
}
