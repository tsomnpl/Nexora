import Link from "next/link";
import { MapPin, Phone, Globe, Clock, ExternalLink } from "lucide-react";
import { PublicSiteHeader } from "@/components/public/site-header";
import { Button } from "@/components/ui/button";
import { IFT_PRESENTATION } from "@/lib/ift/presentation";

export const dynamic = "force-dynamic";

function UnverifiedBadge() {
  return (
    <span className="inline-flex items-center rounded-[4px] border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
      Non vérifié
    </span>
  );
}

export default function InstitutPage() {
  const ift = IFT_PRESENTATION;

  return (
    <div className="min-h-screen bg-[#F3F6FA]">
      <PublicSiteHeader />
      <main>
        <section className="relative overflow-hidden border-b border-[#D8E0EA] bg-gradient-to-br from-[#082B59] via-[#0A3A6E] to-[#064E5C] text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 20%, #00C6D7 0%, transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.2) 0%, transparent 40%)",
            }}
          />
          <div className="relative mx-auto max-w-[1240px] px-6 py-16 lg:px-12 lg:py-24">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#00C6D7]">
              Présentation
            </p>
            <h1 className="mt-3 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
              {ift.name}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85">
              Plateforme de coopération culturelle et numérique à Lomé. Les
              informations de contact ci-dessous sont indicatives jusqu&apos;à
              confirmation officielle.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/lieux">
                <Button className="rounded-[6px] bg-[#00C6D7] text-[#082B59] hover:bg-[#33D1DE]">
                  Voir les lieux
                </Button>
              </Link>
              <Link href="/evenements">
                <Button
                  variant="outline"
                  className="rounded-[6px] border-white/40 bg-transparent text-white hover:bg-white/10"
                >
                  Événements
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1240px] px-6 py-12 lg:px-12">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold text-[#082B59]">
              Coordonnées
            </h2>
            <UnverifiedBadge />
          </div>
          <p className="mb-8 max-w-3xl text-sm text-[#64748B]">
            {ift.verificationNote}
          </p>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-5 border border-[#D8E0EA] bg-white p-6">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#00C6D7]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#082B59]">
                      Adresse
                    </p>
                    <UnverifiedBadge />
                  </div>
                  <p className="mt-1 text-sm text-[#475569]">{ift.address.line}</p>
                  <p className="mt-2 text-xs text-[#64748B]">
                    GPS : {ift.gps.label}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#00C6D7]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#082B59]">
                      Téléphone
                    </p>
                    <UnverifiedBadge />
                  </div>
                  <a
                    href={`tel:${ift.phone.tel}`}
                    className="mt-1 block text-sm text-[#164E8A] underline"
                  >
                    {ift.phone.display}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe className="mt-0.5 h-5 w-5 shrink-0 text-[#00C6D7]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#082B59]">
                      Site web
                    </p>
                    <UnverifiedBadge />
                  </div>
                  <a
                    href={ift.website.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex items-center gap-1 text-sm text-[#164E8A] underline"
                  >
                    {ift.website.display}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#00C6D7]" />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#082B59]">
                      Horaires
                    </p>
                    <UnverifiedBadge />
                  </div>
                  <p className="mt-1 text-sm text-[#475569]">
                    {ift.openingHours.display}
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-[#D8E0EA] bg-white p-6">
              <h3 className="text-sm font-semibold uppercase tracking-[0.06em] text-[#082B59]">
                Carte (indicatif)
              </h3>
              <p className="mt-2 text-sm text-[#64748B]">
                Position GPS non vérifiée — ouverte dans OpenStreetMap.
              </p>
              <div className="mt-4 aspect-[4/3] w-full overflow-hidden border border-[#E2E8F0] bg-[#F3F6FA]">
                <iframe
                  title="Carte indicative Institut français du Togo"
                  className="h-full w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${ift.gps.longitude - 0.01}%2C${ift.gps.latitude - 0.008}%2C${ift.gps.longitude + 0.01}%2C${ift.gps.latitude + 0.008}&layer=mapnik&marker=${ift.gps.latitude}%2C${ift.gps.longitude}`}
                />
              </div>
              <a
                href={ift.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-sm text-[#164E8A] underline"
              >
                Ouvrir la carte
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <p className="mt-10 text-sm text-[#64748B]">
            Les espaces (salles) publiés sont listés sur{" "}
            <Link href="/lieux" className="text-[#164E8A] underline">
              Lieux
            </Link>
            — uniquement des données validées par l&apos;administration, sans
            salles inventées.
          </p>
        </section>
      </main>
    </div>
  );
}
