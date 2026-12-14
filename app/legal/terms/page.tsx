import Link from "next/link";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#F3F6FA] py-12 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/">
            <NexoraLogo variant="dark" size="sm" />
          </Link>
          <Link href="/dashboard">
            <Button variant="outline">Retour à l&apos;application</Button>
          </Link>
        </div>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl text-[#082B59]">
              Conditions d&apos;utilisation — NEXORA
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              NEXORA est une plateforme de gestion des communautés développée
              dans le cadre du Hackathon Les Pros de la Tech.
            </p>
            <p>
              <strong>Accès par rôle :</strong> L&apos;utilisation des espaces
              administrateur et responsable de communauté est soumise à une
              authentification personnelle et au strict respect de la
              confidentialité des informations contractuelles.
            </p>
            <p>
              <strong>Assistance IA (Rodium.AI) :</strong> Les textes générés par
              l&apos;assistant (comptes rendus, analyses, synthèses de rapports)
              constituent des aides à la rédaction et doivent faire l&apos;objet
              d&apos;une relecture et d&apos;une validation humaine avant diffusion
              institutionnelle.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
