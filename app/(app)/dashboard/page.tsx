import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";
import { isAdmin, isResponsable } from "@/lib/permissions/rbac";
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

  // Visiteur : message humain, sans jargon technique.
  if (!isAdmin(user) && !isResponsable(user)) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <Card className="border-[#D8E0EA] shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#082B59]">
              <ShieldAlert className="h-5 w-5 text-[#00C6D7]" />
              Bienvenue, {user.fullName}
            </CardTitle>
            <CardDescription>
              Votre compte ({user.email}) est actif en lecture publique.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              L&apos;espace de pilotage institutionnel est réservé aux
              administrateurs et aux responsables de communauté autorisés.
            </p>
            <p>
              Vous pouvez consulter le portail public, vous inscrire aux
              événements publiés, ou proposer une activité (soumise à
              validation).
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link href="/">
                <Button variant="outline" className="rounded-[6px]">
                  Retour au portail public
                </Button>
              </Link>
              <Link href="/settings">
                <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]">
                  Voir mes paramètres
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Button>
              </Link>
              <Link href="/proposer">
                <Button variant="ghost" className="text-[#082B59]">
                  Proposer une activité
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
