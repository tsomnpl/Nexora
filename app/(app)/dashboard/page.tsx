import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";
import { isAdmin, isResponsable } from "@/lib/permissions/rbac";
import { getAdminAllowlistPublicStatus } from "@/lib/auth/admin-emails";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");

  const allowlist = getAdminAllowlistPublicStatus();

  // Visiteur : pas d'accès au pilotage — message clair (plus de bounce silencieux).
  if (!isAdmin(user) && !isResponsable(user)) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <Card className="border-[#D8E0EA] shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#082B59]">
              <ShieldAlert className="h-5 w-5 text-[#00C6D7]" />
              Accès pilotage non accordé
            </CardTitle>
            <CardDescription>
              Connecté en tant que <strong>{user.fullName}</strong> ({user.email}).
              Votre rôle actuel est <strong>Visiteur</strong>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              L&apos;espace administrateur Institut est réservé aux emails listés
              dans la variable d&apos;environnement{" "}
              <code className="rounded bg-[#F3F6FA] border border-[#D8E0EA] px-1.5 py-0.5 text-xs">
                NEXORA_ADMIN_EMAILS
              </code>
              .
            </p>
            <p>
              {allowlist.configured
                ? `Allowlist active (${allowlist.count} email${allowlist.count > 1 ? "s" : ""}). Votre adresse n’y figure pas.`
                : "Allowlist non configurée : aucun administrateur ne peut encore être promu automatiquement. Ajoutez NEXORA_ADMIN_EMAILS dans Apps → App Secrets."}
            </p>
            <p>
              Les responsables de communauté sont reconnus automatiquement si leur
              email correspond au champ « email du responsable » d&apos;une
              communauté.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/">
                <Button variant="outline">Retour au portail public</Button>
              </Link>
              <Link href="/settings">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                  Voir mes paramètres
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const prisma = await getPrisma();
  const [metrics, alerts, communities] = await Promise.all([
    getDashboardMetrics({ user, periodDays: 365 }),
    computeSmartAlerts(user),
    isAdmin(user)
      ? prisma.community.findMany({
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <DashboardClient
      initialMetrics={metrics}
      initialAlerts={alerts}
      communities={communities}
      isAdmin={isAdmin(user)}
    />
  );
}
