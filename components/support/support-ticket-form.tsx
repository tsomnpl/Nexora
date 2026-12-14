"use client";

import React, { useState } from "react";
import { Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

export function SupportTicketForm({
  source,
  defaultName,
  defaultEmail,
  compact,
  onDone,
}: {
  source: string;
  defaultName?: string;
  defaultEmail?: string;
  compact?: boolean;
  onDone?: (reference: string) => void;
}) {
  const [name, setName] = useState(defaultName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState<string | null>(null);

  async function submit() {
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          body,
          requesterName: name || undefined,
          requesterEmail: email || undefined,
          source,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Impossible d’envoyer le ticket.");
        return;
      }
      setReference(data.ticket.reference);
      setSubject("");
      setBody("");
      onDone?.(data.ticket.reference);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSending(false);
    }
  }

  if (reference) {
    return (
      <div
        className={`rounded-[6px] border border-emerald-200 bg-emerald-50 text-emerald-950 ${
          compact ? "p-2.5 text-xs" : "p-4 text-sm"
        }`}
      >
        <div className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Ticket envoyé aux administrateurs</p>
            <p className="mt-1">
              Référence <span className="font-mono">{reference}</span>. Ils
              verront s’il est déjà pris en charge ou résolu.
            </p>
            <button
              type="button"
              className="mt-2 underline"
              onClick={() => setReference(null)}
            >
              Envoyer un autre message
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${compact ? "text-xs" : "text-sm"}`}>
      {!compact ? (
        <p className="text-[#64748B]">
          Décrivez le problème : un ticket est créé pour les e-mails
          administrateurs (notification NEXORA + e-mail si Resend est lié).
        </p>
      ) : null}
      <div className={compact ? "space-y-1.5" : "grid gap-3 sm:grid-cols-2"}>
        <div className="space-y-1">
          <Label className={compact ? "text-[11px]" : undefined}>Nom</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-[6px]"
            placeholder="Votre nom"
          />
        </div>
        <div className="space-y-1">
          <Label className={compact ? "text-[11px]" : undefined}>E-mail</Label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-[6px]"
            placeholder="vous@exemple.com"
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label className={compact ? "text-[11px]" : undefined}>Sujet</Label>
        <Input
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-[6px]"
          placeholder="Ex. : Impossible de valider un événement"
        />
      </div>
      <div className="space-y-1">
        <Label className={compact ? "text-[11px]" : undefined}>Message</Label>
        <Textarea
          rows={compact ? 3 : 5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="rounded-[6px]"
          placeholder="Décrivez le problème (sans coller de secrets)…"
        />
      </div>
      {error ? <p className="text-red-700">{error}</p> : null}
      <Button
        size={compact ? "sm" : "default"}
        disabled={
          sending || subject.trim().length < 3 || body.trim().length < 10
        }
        onClick={() => submit()}
        className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
      >
        Envoyer aux admins
        <Send className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
