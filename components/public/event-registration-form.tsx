"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function EventRegistrationForm({
  eventId,
  externalUrl,
  isFull = false,
  registrationClosed = false,
  closedReason = null,
  spotsLeft = null,
}: {
  eventId: string;
  externalUrl?: string | null;
  isFull?: boolean;
  registrationClosed?: boolean;
  closedReason?: string | null;
  spotsLeft?: number | null;
}) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [organization, setOrganization] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/public/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId,
          fullName,
          email,
          phone: phone || null,
          organization: organization || null,
          consentAccepted: consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            (res.status === 409
              ? "Cet événement est complet."
              : "Inscription impossible."),
        );
        return;
      }
      setCode(data.confirmationCode);
    } catch {
      setError("Erreur réseau. Réessayez dans un instant.");
    } finally {
      setSending(false);
    }
  }

  if (code) {
    return (
      <div className="border border-emerald-200 bg-emerald-50 p-5 space-y-2">
        <h3 className="font-bold text-[#082B59]">Inscription confirmée</h3>
        <p className="text-sm text-[#475569]">
          Merci. Conservez votre code de confirmation :{" "}
          <strong className="font-mono text-[#082B59]">{code}</strong>
        </p>
        <p className="text-xs text-[#64748B]">
          Présentez ce code si un contrôle d&apos;accès est organisé. Aucun
          e-mail externe n&apos;est envoyé depuis NEXORA.
        </p>
      </div>
    );
  }

  if (isFull || registrationClosed) {
    return (
      <div className="border border-amber-200 bg-amber-50 p-5 space-y-2">
        <h3 className="font-bold text-[#082B59]">
          {isFull ? "Événement complet" : "Inscriptions closes"}
        </h3>
        <p className="text-sm text-[#475569]">
          {closedReason ||
            (isFull
              ? "La capacité d'accueil est atteinte. Les nouvelles inscriptions ne sont plus acceptées."
              : "Les inscriptions ne sont plus ouvertes pour cet événement.")}
        </p>
        {externalUrl ? (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm text-[#164E8A] underline"
          >
            Consulter le lien d&apos;inscription externe
          </a>
        ) : null}
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="border border-[#D8E0EA] p-5 space-y-3">
      <h3 className="font-bold text-[#082B59]">S&apos;inscrire à cet événement</h3>
      <p className="text-xs text-[#64748B]">
        Aucun compte NEXORA n&apos;est requis. Vos données restent confidentielles.
        {spotsLeft != null ? (
          <>
            {" "}
            Places restantes :{" "}
            <strong className="text-[#082B59]">{spotsLeft}</strong>.
          </>
        ) : null}
      </p>
      <Input
        required
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Nom et prénom"
        className="rounded-[6px]"
        disabled={sending}
      />
      <Input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Adresse e-mail"
        className="rounded-[6px]"
        disabled={sending}
      />
      <Input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Téléphone (facultatif)"
        className="rounded-[6px]"
        disabled={sending}
      />
      <Input
        value={organization}
        onChange={(e) => setOrganization(e.target.value)}
        placeholder="Organisation ou communauté (facultatif)"
        className="rounded-[6px]"
        disabled={sending}
      />
      <label className="flex items-start gap-2 text-xs text-[#475569]">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
          required
          disabled={sending}
        />
        J&apos;accepte que mes données soient utilisées uniquement pour gérer
        mon inscription à cet événement (RGPD / Loi n° 2019-014).
      </label>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button
        type="submit"
        disabled={sending || !consent}
        className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
      >
        {sending ? "Envoi en cours…" : "Confirmer mon inscription"}
      </Button>
      {externalUrl ? (
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-center text-sm text-[#164E8A] underline"
        >
          Lien d&apos;inscription externe
        </a>
      ) : null}
    </form>
  );
}
