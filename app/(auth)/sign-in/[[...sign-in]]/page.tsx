import Link from "next/link";
import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import { isClerkConfigured, isCursorHostedApp } from "@/lib/auth/config";
import { getCurrentUser } from "@/lib/auth/session";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight } from "lucide-react";

export default async function SignInPage() {
  // Déjà authentifié (Cursor gate ou Clerk) → pas de rebond inutile.
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }

  const clerkEnabled = isClerkConfigured();
  const cursorHosted = isCursorHostedApp();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white">
      <div className="lg:w-[44%] bg-[#082B59] text-white p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <Link href="/">
            <NexoraLogo variant="light" showTagline size="md" />
          </Link>
          <div className="mt-14 space-y-5">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 bg-[#00C6D7] shrink-0" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.11em] text-[#00C6D7]">
                Espace institutionnel sécurisé
              </span>
            </div>
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.08]">
              Pilotez l&apos;écosystème des communautés technologiques de Lomé.
            </h1>
            <p className="text-slate-200 text-sm leading-relaxed max-w-md">
              Centralisez vos communautés partenaires, suivez les événements,
              sécurisez vos conventions et mesurez l&apos;impact réel de
              l&apos;écosystème technologique de Lomé.
            </p>
          </div>
        </div>

        <p className="mt-10 border-t border-white/15 pt-5 text-xs text-slate-300">
          Plateforme de gestion des communautés développée dans le cadre du
          Hackathon Les Pros de la Tech.
        </p>
      </div>

      <div className="flex-1 flex items-center justify-center bg-white p-6 lg:p-12">
        {cursorHosted ? (
          <Card className="w-full max-w-md border-[#D8E0EA]">
            <CardHeader>
              <CardTitle className="text-[#082B59]">
                Accès à l&apos;espace de pilotage
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <p>
                Vous êtes déjà authentifié via Cursor sur cette app privée.
                Ouvrez directement le tableau de bord institutionnel.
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
        ) : clerkEnabled ? (
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            forceRedirectUrl="/dashboard"
          />
        ) : (
          <Card className="w-full max-w-md border-[#D8E0EA]">
            <CardHeader>
              <CardTitle className="text-[#082B59]">
                Connexion — Configuration Clerk requise
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-slate-600">
              <p>
                L&apos;intégration officielle <strong>Clerk</strong> est prête.
                Pour activer l&apos;écran de connexion multi-comptes, liez{" "}
                <code className="rounded-[4px] bg-[#F3F6FA] border border-[#D8E0EA] px-1.5 py-0.5 text-xs">
                  CLERK_SECRET_KEY
                </code>{" "}
                dans Apps → App Secrets.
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
