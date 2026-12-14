"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

interface SettingsClientProps {
  clerkConfigured: boolean;
  rodiumConfigured: boolean;
  databaseMode: "postgres" | "pglite-local";
  userEmail: string;
  userRole: string;
  isAdmin: boolean;
  adminAllowlistConfigured: boolean;
  adminAllowlistCount: number;
}

interface ConsentItem {
  id: string;
  consentType: string;
  policyVersion: string;
  accepted: boolean;
  acceptedAt: string;
}

export function SettingsClient({
  clerkConfigured,
  rodiumConfigured,
  databaseMode,
  userEmail,
  userRole,
  isAdmin,
  adminAllowlistConfigured,
  adminAllowlistCount,
}: SettingsClientProps) {
  const [consents, setConsents] = useState<ConsentItem[]>([]);
  const [dataProcessingConsent, setDataProcessingConsent] = useState(true);
  const [aiConsent, setAiConsent] = useState(true);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/consent")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.consents) {
          setConsents(data.consents);
          const latestData = data.consents.find(
            (c: ConsentItem) => c.consentType === "DATA_PROCESSING_INSTITUTIONAL",
          );
          const latestAi = data.consents.find(
            (c: ConsentItem) => c.consentType === "AI_ASSISTANCE_RODIUM",
          );
          if (latestData) setDataProcessingConsent(latestData.accepted);
          if (latestAi) setAiConsent(latestAi.accepted);
        }
      })
      .catch(() => undefined);
  }, []);

  async function saveConsent(consentType: string, accepted: boolean) {
    setSavedNotice(null);
    const res = await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentType, accepted, policyVersion: "1.0" }),
    });
    if (res.ok) {
      const { consent } = await res.json();
      setConsents((prev) => [consent, ...prev]);
      setSavedNotice("Préférence de consentement enregistrée et horodatée dans PostgreSQL.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
          Paramètres & conformité RGPD / Loi n° 2019-014
        </h1>
        <p className="text-sm text-[#64748B]">
          État des intégrations externes (sans exposition de secrets) et gestion de vos consentements.
        </p>
      </div>

      {/* Diagnostic des services */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59]">
            Diagnostic des services configurés
          </CardTitle>
          <CardDescription>
            Compte connecté : {userEmail} ({userRole})
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-[#082B59]">
                Admins autorisés
              </span>
              {adminAllowlistConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-500" />
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {adminAllowlistConfigured
                ? `${adminAllowlistCount} email${adminAllowlistCount > 1 ? "s" : ""} dans NEXORA_ADMIN_EMAILS. ${isAdmin ? "Votre compte est admin." : "Votre email n’est pas dans la liste."}`
                : "NEXORA_ADMIN_EMAILS non configuré — ajoutez les mails admin dans Apps → App Secrets."}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-[#082B59]">
                Authentification Clerk
              </span>
              {clerkConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600" />
              )}
            </div>
            <Badge variant="outline">
              {clerkConfigured ? "Actif en production" : "Mode aperçu (clés en attente)"}
            </Badge>
            <p className="text-xs text-slate-500">
              Variables : <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>,{" "}
              <code>CLERK_SECRET_KEY</code>, <code>CLERK_WEBHOOK_SECRET</code>.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-[#082B59]">
                PostgreSQL + Prisma
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <Badge variant="outline">
              {databaseMode === "postgres" ? "Neon / Postgres connecté" : "PGlite local embarqué"}
            </Badge>
            <p className="text-xs text-slate-500">
              Variables : <code>DATABASE_URL</code>, <code>DIRECT_URL</code>.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-sm text-[#082B59]">
                Intelligence Rodium.AI
              </span>
              {rodiumConfigured ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-amber-600" />
              )}
            </div>
            <Badge variant="outline">
              {rodiumConfigured ? "Connecté (api.rodiumai.io)" : "RODIUM_API_KEY requise"}
            </Badge>
            <p className="text-xs text-slate-500">
              Variables : <code>RODIUM_API_KEY</code>, <code>RODIUM_BASE_URL</code>,{" "}
              <code>RODIUM_MODEL</code>.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Gestion des consentements */}
      <Card className="border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00A8B8]" />
            Gestion de vos consentements (RGPD & Loi togolaise n° 2019-014)
          </CardTitle>
          <CardDescription>
            Chaque modification est enregistrée dans la table ConsentRecord avec date et version de politique.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
            <div>
              <div className="font-medium text-sm text-slate-900">
                Traitement institutionnel des données de coordination
              </div>
              <div className="text-xs text-slate-500">
                Permet d&apos;associer votre compte aux communautés et événements gérés.
              </div>
            </div>
            <Switch
              checked={dataProcessingConsent}
              onCheckedChange={(v) => {
                setDataProcessingConsent(v);
                saveConsent("DATA_PROCESSING_INSTITUTIONAL", v);
              }}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-4">
            <div>
              <div className="font-medium text-sm text-slate-900">
                Assistance rédactionnelle via Rodium.AI (données agrégées uniquement)
              </div>
              <div className="text-xs text-slate-500">
                Autorise l&apos;envoi de résumés non nominatifs vers Rodium.AI sur votre action explicite.
              </div>
            </div>
            <Switch
              checked={aiConsent}
              onCheckedChange={(v) => {
                setAiConsent(v);
                saveConsent("AI_ASSISTANCE_RODIUM", v);
              }}
            />
          </div>

          {savedNotice && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
              {savedNotice}
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/legal/privacy">
              <Button variant="outline" size="sm">
                <FileText className="mr-1.5 h-4 w-4" />
                Politique de confidentialité
              </Button>
            </Link>
            <Link href="/legal/terms">
              <Button variant="outline" size="sm">
                <FileText className="mr-1.5 h-4 w-4" />
                Conditions d&apos;utilisation
              </Button>
            </Link>
          </div>

          {consents.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">
                Historique récent de vos consentements :
              </div>
              {consents.slice(0, 5).map((c) => (
                <div key={c.id} className="text-xs text-slate-500 flex justify-between">
                  <span>
                    {c.consentType} (v{c.policyVersion}) —{" "}
                    <strong>{c.accepted ? "Accepté" : "Révoqué"}</strong>
                  </span>
                  <span className="font-mono">{c.acceptedAt.slice(0, 16).replace("T", " ")} GMT</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
