import Link from "next/link";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPolicyPage() {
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
              Politique de confidentialité & Protection des données
            </CardTitle>
            <p className="text-xs text-slate-500">
              Référentiels pris en compte : RGPD (UE 2016/679) et Loi togolaise n° 2019-014 relative à la protection des données à caractère personnel.
            </p>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-slate-700 leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-semibold text-[#082B59]">
                1. Finalité et minimisation des données
              </h2>
              <p>
                NEXORA collecte uniquement les informations strictement
                nécessaires à la coordination des communautés technologiques, au
                suivi des événements et à la mesure d&apos;impact agrégée. Les
                déclarations de participants privilégient des références
                anonymisées et des tranches d&apos;âge agrégées, sans imposer de
                collecte nominative.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold text-[#082B59]">
                2. Cloisonnement contractuel et sécurité
              </h2>
              <p>
                Les conventions et documents associés sont stockés dans un espace
                privé protégé par contrôle d&apos;accès basé sur les rôles (RBAC) et
                liens signés à durée limitée (5 minutes). Aucune convention n&apos;est
                exposée sur le portail public ni transmise par défaut aux modèles
                d&apos;intelligence artificielle.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold text-[#082B59]">
                3. Traçabilité et droits des personnes
              </h2>
              <p>
                Les utilisateurs disposent de droits d&apos;accès, de rectification,
                de retrait de consentement (gérable depuis Paramètres &gt;
                Conformité) et de demande de suppression de leur compte. Les
                journaux d&apos;audit excluent automatiquement tout secret, mot de
                passe ou clé technique.
              </p>
            </section>
            <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              <strong>Avertissement de conformité :</strong> Les mesures
              techniques implémentées dans NEXORA s&apos;alignent sur les bonnes
              pratiques du RGPD et de la loi togolaise n° 2019-014, sans
              remplacer un audit juridique spécialisé ni les formalités
              déclaratives auprès de l&apos;IPDCP avant toute mise en production
              institutionnelle.
            </section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
