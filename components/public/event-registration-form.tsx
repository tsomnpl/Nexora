"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function EventRegistrationForm({
  eventId,
  externalUrl,
}: {
  eventId: string;
  externalUrl?: string | null;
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
        setError(data.error ?? "Inscription impossible.");
        return;
      }
      setCode(data.confirmationCode);
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSending(false);
    }
  }

  if (code) {
    return (
      <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-5 space-y-2">
        <h3 className="font-bold text-[#082B59]">Inscription confirmée</h3>
        <p className="text-sm text-[#475569]">
          Conservez votre identifiant de confirmation :{" "}
          <strong className="text-[#082B59]">{code}</strong>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="border border-[#D8E0EA] p-5 space-y-3">
      <h3 className="font-bold text-[#082B59]">S&apos;inscrire à cet événement</h3>
      <p className="text-xs text-[#64748B]">
        Aucun compte NEXORA n&apos;est requis. Vos données restent confidentielles.
      </p>
      <Input
        required
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        placeholder="Nom et prénom"
        className="rounded-[6px]"
      />
      <Input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Adresse e-mail"
        className="rounded-[6px]"
      />
      <Input
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="Téléphone (facultatif)"
        className="rounded-[6px]"
      />
      <Input
        value={organization}
        onChange={(e) => setOrganization(e.target.value)}
        placeholder="Organisation ou communauté (facultatif)"
        className="rounded-[6px]"
      />
      <label className="flex items-start gap-2 text-xs text-[#475569]">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5"
          required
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
        {sending ? "Envoi…" : "Confirmer mon inscription"}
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
