import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/auth/config";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, ShieldCheck } from "lucide-react";

export default function SignInPage() {
  const clerkEnabled = isClerkConfigured();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F3F6FA]">
      {/* Colonne identitaire NEXORA */}
      <div className="lg:w-[44%] bg-[#082B59] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#00C6D7]/10 blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <Link href="/">
            <NexoraLogo variant="light" showTagline size="md" />
          </Link>
          <div className="mt-12 space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#164E8A] px-3 py-1 text-xs font-medium text-[#00C6D7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Espace institutionnel sécurisé — Clerk Auth
            </span>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight">
              Pilotez l&apos;écosystème des communautés technologiques de Lomé.
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed max-w-md">
              Centralisez vos communautés partenaires, suivez les événements,
              sécurisez vos conventions et mesurez l&apos;impact réel avec l&apos;appui
              de Rodium.AI.
            </p>
          </div>
        </div>

        <p className="relative z-10 mt-10 text-xs text-slate-400">
          Plateforme de gestion des communautés développée dans le cadre du
          Hackathon Les Pros de la Tech.
        </p>
      </div>

      {/* Colonne authentification */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        {clerkEnabled ? (
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            forceRedirectUrl="/dashboard"
          />
        ) : (
          <Card className="w-full max-w-md border-slate-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-[#082B59]">
                Connexion — Configuration Clerk requise
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <p>
                L&apos;intégration officielle <strong>Clerk</strong> est prête.
                Pour activer l&apos;écran de connexion Clerk multi-comptes,
                renseignez{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
                </code>{" "}
                et{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                  CLERK_SECRET_KEY
                </code>
                .
              </p>
              <p>
                En mode aperçu authentifié, vous pouvez accéder directement au
                tableau de bord institutionnel pour évaluer l&apos;ensemble des
                modules et permissions RBAC.
              </p>
              <div className="flex flex-col gap-2 pt-2">
                <Link href="/dashboard">
                  <Button className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white">
                    Accéder au tableau de bord
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="w-full">
                    Retour au portail public
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
