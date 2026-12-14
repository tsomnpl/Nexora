"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  startRegistration,
  startAuthentication,
  browserSupportsWebAuthn,
} from "@simplewebauthn/browser";
import { Fingerprint, Plus, Trash2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PasskeyRow = {
  id: string;
  deviceLabel: string;
  backedUp: boolean;
  lastUsedAt: string | null;
  createdAt: string;
};

export function PasskeysAdminPanel() {
  const [supported, setSupported] = useState(false);
  const [passkeys, setPasskeys] = useState<PasskeyRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/auth/passkeys");
    if (!res.ok) return;
    const data = await res.json();
    setPasskeys(data.passkeys ?? []);
  }, []);

  useEffect(() => {
    setSupported(browserSupportsWebAuthn());
    load().catch(() => undefined);
  }, [load]);

  async function register() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const optRes = await fetch("/api/auth/passkeys/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "options" }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) throw new Error(optData.error ?? "Options indisponibles");

      const attestation = await startRegistration({
        optionsJSON: optData.options,
      });

      const verifyRes = await fetch("/api/auth/passkeys/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phase: "verify",
          response: attestation,
          deviceLabel: "Face ID / Windows Hello",
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error ?? "Échec enregistrement");

      setMessage("Passkey enregistrée. Face ID / Windows Hello est prêt.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec passkey");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const optRes = await fetch("/api/auth/passkeys/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "options" }),
      });
      const optData = await optRes.json();
      if (!optRes.ok) throw new Error(optData.error ?? "Options indisponibles");

      const assertion = await startAuthentication({
        optionsJSON: optData.options,
      });

      const verifyRes = await fetch("/api/auth/passkeys/authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phase: "verify", response: assertion }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok) throw new Error(verifyData.error ?? "Échec vérification");

      setMessage(
        `Vérifié avec ${verifyData.deviceLabel ?? "passkey"} — biométrie locale OK.`,
      );
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec authentification");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/passkeys", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Suppression impossible");
      await load();
      setMessage("Passkey retirée.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="border-[#D8E0EA] shadow-none">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-[#082B59]">
          <Fingerprint className="h-5 w-5 text-[#00C6D7]" />
          Biométrie admin (Passkeys)
        </CardTitle>
        <CardDescription>
          Face ID, Touch ID ou Windows Hello restent sur votre appareil — NEXORA
          ne stocke pas de visage ni d’empreinte, seulement une clé
          cryptographique.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {!supported ? (
          <p className="text-amber-800 text-xs">
            Ce navigateur ou appareil ne propose pas WebAuthn / passkeys.
          </p>
        ) : null}

        {passkeys.length === 0 ? (
          <p className="text-[#64748B] text-xs">
            Aucune passkey encore. Enregistrez Face ID ou Windows Hello pour
            renforcer l’accès administrateur.
          </p>
        ) : (
          <ul className="space-y-2">
            {passkeys.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-[6px] border border-[#D8E0EA] px-3 py-2"
              >
                <div>
                  <div className="font-medium text-[#082B59]">{p.deviceLabel}</div>
                  <div className="text-[11px] text-[#64748B]">
                    Ajoutée le{" "}
                    {new Date(p.createdAt).toLocaleString("fr-FR", {
                      timeZone: "Africa/Lome",
                    })}
                    {p.lastUsedAt
                      ? ` · dernière vérif. ${new Date(p.lastUsedAt).toLocaleString("fr-FR", { timeZone: "Africa/Lome" })}`
                      : ""}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => remove(p.id)}
                  aria-label="Supprimer la passkey"
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy || !supported}
            onClick={() => register()}
            className="bg-[#082B59] text-white rounded-[6px]"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Enregistrer Face ID / Windows Hello
          </Button>
          <Button
            disabled={busy || !supported || passkeys.length === 0}
            variant="outline"
            onClick={() => verify()}
            className="rounded-[6px]"
          >
            <ShieldCheck className="mr-1.5 h-4 w-4" />
            Vérifier maintenant
          </Button>
        </div>

        {message ? (
          <p className="text-xs text-emerald-800">{message}</p>
        ) : null}
        {error ? <p className="text-xs text-red-700">{error}</p> : null}
      </CardContent>
    </Card>
  );
}
