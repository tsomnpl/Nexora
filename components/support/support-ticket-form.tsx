"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Send, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { TICKET_CATEGORIES } from "@/lib/support/categories";

export function SupportTicketForm({
  source,
  defaultName,
  defaultEmail,
  compact,
  signedIn,
}: {
  source: string;
  defaultName?: string;
  defaultEmail?: string;
  compact?: boolean;
  signedIn?: boolean;
}) {
  const [name, setName] = useState(defaultName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>("OTHER");
  const [body, setBody] = useState("");
  const [attachment, setAttachment] = useState<{
    name: string;
    mime: string;
    base64: string;
  } | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    reference: string;
    trackPath: string;
  } | null>(null);

  async function onFile(file: File | null) {
    if (!file) {
      setAttachment(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setError("La capture doit être une image.");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Image trop lourde (max. ~1,5 Mo).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      setAttachment({
        name: file.name,
        mime: file.type,
        base64: result,
      });
      setError(null);
    };
    reader.readAsDataURL(file);
  }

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
          category,
          requesterName: signedIn ? undefined : name || undefined,
          requesterEmail: signedIn ? undefined : email || undefined,
          source,
          attachment,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Impossible d’envoyer le ticket.");
        return;
      }
      setDone({
        reference: data.ticket.reference,
        trackPath: data.trackPath,
      });
      setSubject("");
      setBody("");
      setAttachment(null);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div
        className={`rounded-[6px] border border-emerald-200 bg-emerald-50 text-emerald-950 ${
          compact ? "p-2.5 text-xs" : "p-4 text-sm"
        }`}
      >
        <div className="flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Ticket enregistré dans NEXORA</p>
            <p className="mt-1">
              Référence <span className="font-mono">{done.reference}</span>.
              Les administrateurs sont notifiés dans l’application.
            </p>
            <Link
              href={done.trackPath}
              className="mt-2 inline-block underline font-medium"
            >
              Suivre mon ticket
            </Link>
            <button
              type="button"
              className="mt-2 ml-3 underline"
              onClick={() => setDone(null)}
            >
              Nouveau signalement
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
          Votre demande est enregistrée dans NEXORA. Les administrateurs
          reçoivent une notification interne (aucun e-mail externe).
        </p>
      ) : null}

      {!signedIn ? (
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
              required
            />
          </div>
        </div>
      ) : (
        <p className="text-[11px] text-[#64748B]">
          Connecté : {defaultName} &lt;{defaultEmail}&gt;
        </p>
      )}

      <div className="space-y-1">
        <Label className={compact ? "text-[11px]" : undefined}>Catégorie</Label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-[6px] border border-[#D8E0EA] bg-white px-3 py-2 text-sm text-[#082B59]"
        >
          {TICKET_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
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
        <Label className={compact ? "text-[11px]" : undefined}>
          Description détaillée
        </Label>
        <Textarea
          rows={compact ? 3 : 5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="rounded-[6px]"
          placeholder="Décrivez le problème (sans coller de secrets)…"
        />
      </div>

      <div className="space-y-1">
        <Label className={compact ? "text-[11px]" : undefined}>
          Capture d’écran (facultatif)
        </Label>
        <Input
          type="file"
          accept="image/*"
          className="rounded-[6px]"
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
        {attachment ? (
          <p className="text-[11px] text-[#64748B]">{attachment.name}</p>
        ) : null}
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
        Envoyer au support
        <Send className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
