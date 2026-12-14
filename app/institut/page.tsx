import Link from "next/link";
import { MapPin, ExternalLink, Phone, Clock, Globe } from "lucide-react";
import { getPrisma } from "@/lib/db/prisma";
import { PublicSiteHeader } from "@/components/public/site-header";
import { Button } from "@/components/ui/button";
import { getPublicViewer } from "@/lib/public/viewer";
import { INSTITUT_FRANCAIS_TOGO as IFT } from "@/lib/public/institut";

export const dynamic = "force-dynamic";

export default async function InstitutPage() {
  const prisma = await getPrisma();
  const [venues, viewer] = await Promise.all([
    prisma.venue.findMany({
      where: { isActive: true, kind: "INSTITUT" },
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
            L&apos;Institut français
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#082B59] tracking-tight">
            {IFT.name}
          </h1>
          <p className="text-[#475569] leading-relaxed">
            Présentation des lieux d&apos;accueil et des espaces gérés dans
            NEXORA pour les communautés partenaires. Les capacités et
            équipements non confirmés ne sont pas inventés.
          </p>
          <p className="text-xs text-[#64748B] border border-[#D8E0EA] bg-[#F8FAFC] p-3 leading-relaxed">
            {IFT.verificationNote}
          </p>
        </div>

        <section className="grid gap-8 lg:grid-cols-12 border border-[#D8E0EA] p-6 lg:p-8">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xl font-bold text-[#082B59]">
              Informations pratiques
            </h2>
            <p className="flex items-start gap-2 text-sm text-[#475569]">
              <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#082B59]" />
              {IFT.addressLine}
            </p>
            <p className="text-xs text-[#64748B] pl-6">
              GPS (indication) : {IFT.latitude} N · {IFT.longitude} E
            </p>
            <p className="flex items-center gap-2 text-sm text-[#475569]">
              <Phone className="h-4 w-4 shrink-0 text-[#082B59]" />
              <a
                href={`tel:${IFT.phoneDisplay.replace(/\s/g, "")}`}
                className="hover:text-[#082B59]"
              >
                {IFT.phoneDisplay}
              </a>
            </p>
            <p className="flex items-center gap-2 text-sm text-[#475569]">
              <Globe className="h-4 w-4 shrink-0 text-[#082B59]" />
              <a
                href={IFT.websiteDisplay}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#082B59] underline-offset-2 hover:underline"
              >
                {IFT.websiteDisplay.replace(/^https?:\/\//, "")}
              </a>
            </p>
            <p className="flex items-start gap-2 text-sm text-[#475569]">
              <Clock className="h-4 w-4 mt-0.5 shrink-0 text-[#082B59]" />
              {IFT.openingHoursDisplay}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={IFT.googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button className="bg-[#082B59] text-white rounded-[6px]">
                  Itinéraire Google Maps
                  <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </a>
              <a
                href={IFT.openStreetMapPageUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" className="rounded-[6px]">
                  OpenStreetMap
                </Button>
              </a>
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="aspect-[4/3] w-full border border-[#D8E0EA] bg-[#F3F6FA] overflow-hidden">
              <iframe
                title="Carte — Institut français du Togo"
                src={IFT.openStreetMapEmbedUrl}
                className="h-full w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-extrabold text-[#082B59]">
            Lieux &amp; espaces dans NEXORA
          </h2>
          {venues.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              Aucun lieu institutionnel n&apos;est encore publié. L&apos;administration
              peut les ajouter depuis « Lieux &amp; salles ».
            </p>
          ) : (
            venues.map((venue) => (
              <article
                key={venue.id}
                className="border border-[#D8E0EA] p-6 space-y-5"
              >
                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-[#082B59]">
                    {venue.name}
                  </h3>
                  <p className="text-sm text-[#475569]">
                    {venue.address}, {venue.city}, {venue.country}
                  </p>
                  {venue.description ? (
                    <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-wrap">
                      {venue.description}
                    </p>
                  ) : null}
                  {venue.openingHours ? (
                    <p className="text-sm text-[#64748B]">
                      Horaires (fiche lieu) : {venue.openingHours}
                    </p>
                  ) : null}
                  {venue.phone ? (
                    <p className="text-sm text-[#64748B]">Tél. : {venue.phone}</p>
                  ) : null}
                </div>
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-[0.06em] text-[#082B59]">
                    Espaces
                  </h4>
                  {venue.rooms.length === 0 ? (
                    <p className="text-sm text-[#64748B]">
                      Aucune salle active — à renseigner par l&apos;administration.
                    </p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {venue.rooms.map((room) => (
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
                          {room.equipment ? (
                            <p className="text-xs text-[#64748B]">
                              Équipements : {room.equipment}
                            </p>
                          ) : (
                            <p className="text-xs text-[#94A3B8]">
                              Équipements non renseignés
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            ))
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/evenements">
            <Button className="bg-[#082B59] text-white rounded-[6px]">
              Voir les événements
            </Button>
          </Link>
          <Link href="/proposer">
            <Button variant="outline" className="rounded-[6px]">
              Proposer une activité
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
