"use client";

import React, { useEffect, useState } from "react";
import { Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  TICKET_STATUS_LABELS,
  categoryLabel,
} from "@/lib/support/categories";

type Row = {
  id: string;
  reference: string;
  subject: string;
  status: keyof typeof TICKET_STATUS_LABELS;
  category: string;
  createdAt: string;
  lastActivityAt: string;
  claimedByName: string | null;
  messageCount: number;
};

export function MyTicketsClient({
  initialTickets,
  highlightRef,
}: {
  initialTickets: Row[];
  highlightRef: string | null;
}) {
  const [tickets] = useState(initialTickets);
  const [selectedId, setSelectedId] = useState(
    () =>
      initialTickets.find((t) => t.reference === highlightRef)?.id ??
      initialTickets[0]?.id ??
      null,
  );
  const [messages, setMessages] = useState<
    Array<{
      id: string;
      body: string;
      authorEmail: string;
      createdAt: string;
      isInternal?: boolean;
    }>
  >([]);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/support/tickets/${selectedId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const msgs = (data?.ticket?.messages ?? []).filter(
          (m: { isInternal?: boolean }) => !m.isInternal,
        );
        setMessages(msgs);
      })
      .catch(() => undefined);
  }, [selectedId]);

  async function sendReply() {
    if (!selectedId || reply.trim().length < 1) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/support/tickets/${selectedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "message", body: reply, isInternal: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Envoi impossible.");
        return;
      }
      setReply("");
      const msgs = (data.ticket?.messages ?? []).filter(
        (m: { isInternal?: boolean }) => !m.isInternal,
      );
      setMessages(msgs);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#082B59] flex items-center gap-2">
          <Ticket className="h-6 w-6 text-[#00C6D7]" />
          Mes tickets support
        </h1>
        <p className="text-sm text-[#64748B]">
          Suivi de vos signalements — les notes internes des administrateurs
          ne sont jamais visibles ici.
        </p>
      </div>

      {tickets.length === 0 ? (
        <p className="text-sm text-[#64748B]">
          Aucun ticket pour le moment. Utilisez la bulle d’aide « Autre problème
          / Contacter le support ».
        </p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-2">
            {tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full rounded-[8px] border px-3 py-3 text-left ${
                  selectedId === t.id
                    ? "border-[#082B59] bg-[#F3F6FA]"
                    : "border-[#D8E0EA] bg-white"
                }`}
              >
                <div className="text-xs font-mono text-[#164E8A]">
                  {t.reference}
                </div>
                <div className="text-sm font-semibold text-[#082B59] line-clamp-1">
                  {t.subject}
                </div>
                <div className="text-[11px] text-[#64748B]">
                  {TICKET_STATUS_LABELS[t.status]} ·{" "}
                  {new Date(t.lastActivityAt).toLocaleString("fr-FR", {
                    timeZone: "Africa/Lome",
                  })}
                </div>
              </button>
            ))}
          </div>
          <div className="lg:col-span-8">
            {selected ? (
              <Card className="border-[#D8E0EA] shadow-none">
                <CardHeader>
                  <CardTitle className="text-[#082B59]">
                    {selected.subject}
                  </CardTitle>
                  <CardDescription>
                    {selected.reference} ·{" "}
                    {categoryLabel(selected.category as never)} ·{" "}
                    {TICKET_STATUS_LABELS[selected.status]}
                    {selected.claimedByName
                      ? ` · suivi par ${selected.claimedByName}`
                      : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-[6px] border border-[#D8E0EA] bg-[#F8FAFC] px-3 py-2 text-xs"
                    >
                      <div className="font-medium text-[#082B59]">
                        {m.authorEmail}
                      </div>
                      <div className="mt-1 whitespace-pre-wrap text-[#475569]">
                        {m.body}
                      </div>
                    </div>
                  ))}
                  {selected.status !== "CLOSED" ? (
                    <>
                      <Textarea
                        rows={3}
                        value={reply}
                        onChange={(e) => setReply(e.target.value)}
                        placeholder="Votre réponse…"
                        className="rounded-[6px]"
                      />
                      {error ? (
                        <p className="text-xs text-red-700">{error}</p>
                      ) : null}
                      <Button
                        disabled={busy || reply.trim().length < 1}
                        onClick={() => sendReply()}
                        className="bg-[#082B59] text-white rounded-[6px]"
                      >
                        Répondre
                      </Button>
                    </>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
