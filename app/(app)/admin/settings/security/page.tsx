import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdmin } from "@/lib/permissions/rbac";
import { PasskeysAdminPanel } from "@/components/settings/passkeys-admin-panel";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

/**
 * Alias admin dédié pour les Passkeys.
 * Réutilise PasskeysAdminPanel (même logique que /settings) — pas de
 * nouvelle infrastructure WebAuthn, pas de step-up obligatoire.
 */
export default async function AdminSecuritySettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?redirect_url=/admin/settings/security");
  if (!isAdmin(user)) redirect("/dashboard");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A]">
            Administration · Sécurité
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold text-[#082B59]">
            <Shield className="h-6 w-6 text-[#00C6D7]" />
            Passkeys administrateur
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Enregistrement, consultation et suppression de passkeys (Face ID,
            Windows Hello, etc.). La double authentification obligatoire
            (step-up) n&apos;est pas activée sur NEXORA à ce stade.
          </p>
        </div>
        <Link href="/admin">
          <Button variant="outline" className="rounded-[6px]">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Tableau admin
          </Button>
        </Link>
      </div>

      <PasskeysAdminPanel />

      <p className="text-xs text-[#94A3B8]">
        Accès réservé au rôle ADMIN_INSTITUT. Le même panneau est aussi
        disponible sous{" "}
        <Link href="/settings" className="text-[#164E8A] underline">
          Paramètres
        </Link>
        .
      </p>
    </div>
  );
}
