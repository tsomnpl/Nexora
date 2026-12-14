import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/auth/config";
import { NexoraLogo } from "@/components/brand/nexora-logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignUpPage() {
  const clerkEnabled = isClerkConfigured();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F3F6FA] p-6">
      <div className="mb-8">
        <Link href="/">
          <NexoraLogo variant="dark" showTagline size="md" />
        </Link>
      </div>

      {clerkEnabled ? (
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard"
        />
      ) : (
        <Card className="w-full max-w-md border-slate-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-[#082B59]">
              Inscription — Clerk en attente de configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              Une fois vos clés Clerk configurées, les responsables de
              communautés et administrateurs pourront créer leur compte ici avec
              synchronisation automatique vers PostgreSQL.
            </p>
            <Link href="/dashboard">
              <Button className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white">
                Ouvrir l&apos;espace de démonstration
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
