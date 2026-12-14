import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { getDashboardMetrics, computeSmartAlerts } from "@/lib/analytics/metrics";
import { isAdmin, isResponsable } from "@/lib/permissions/rbac";
import {
  getAdminAllowlistPublicStatus,
  isAllowlistedAdminEmail,
} from "@/lib/auth/admin-emails";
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

  // Visiteur : message humain + diagnostic admin doux (sans secrets).
  if (!isAdmin(user) && !isResponsable(user)) {
    const allowlist = getAdminAllowlistPublicStatus();
    const emailOnList = isAllowlistedAdminEmail(user.email);

    return (
      <div className="mx-auto max-w-xl space-y-6">
        <Card className="border-[#D8E0EA] shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#082B59]">
              <ShieldAlert className="h-5 w-5 text-[#00C6D7]" />
              Bienvenue, {user.fullName}
            </CardTitle>
            <CardDescription>
              Connecté avec <strong className="text-[#082B59]">{user.email}</strong>{" "}
              — rôle actuel : Visiteur (portail public).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-600">
            <p>
              L&apos;espace de pilotage est réservé aux administrateurs Institut
              et aux responsables de communauté autorisés.
            </p>
            {!allowlist.configured ? (
              <p className="rounded-[6px] border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs leading-relaxed">
                La liste des e-mails administrateurs n&apos;est pas encore
                renseignée. Pour devenir admin, ajoutez votre adresse exacte
                dans le secret <strong>NEXORA_ADMIN_EMAILS</strong> (Apps → App
                Secrets), puis rechargez cette page.
              </p>
            ) : !emailOnList ? (
              <p className="rounded-[6px] border border-amber-200 bg-amber-50 p-3 text-amber-900 text-xs leading-relaxed">
                Une liste d&apos;administrateurs est configurée (
                {allowlist.count} adresse
                {allowlist.count > 1 ? "s" : ""}), mais{" "}
                <strong>{user.email}</strong> n&apos;y figure pas. Ajoutez
                exactement cette adresse dans{" "}
                <strong>NEXORA_ADMIN_EMAILS</strong> (Apps → App Secrets),
                séparée par une virgule si plusieurs, puis rechargez.
              </p>
            ) : (
              <p className="rounded-[6px] border border-sky-200 bg-sky-50 p-3 text-sky-950 text-xs leading-relaxed">
                Votre e-mail est dans la liste admin, mais le rôle n&apos;est
                pas encore appliqué. Rechargez la page ; si le problème
                continue, déconnectez-vous puis reconnectez-vous.
              </p>
            )}
            <p>
              En attendant, vous pouvez utiliser le portail public, vous
              inscrire aux événements, ou proposer une activité.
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
