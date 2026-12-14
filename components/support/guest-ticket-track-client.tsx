"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TICKET_STATUS_LABELS } from "@/lib/support/categories";

export function GuestTicketTrackClient({
  initialRef,
  initialToken,
}: {
  initialRef: string;
  initialToken: string;
}) {
  const [reference, setReference] = useState(initialRef);
  const [accessToken, setAccessToken] = useState(initialToken);
  const [ticket, setTicket] = useState<{
    id: string;
    reference: string;
    subject: string;
    status: keyof typeof TICKET_STATUS_LABELS;
    messages: Array<{
      id: string;
      body: string;
      authorEmail: string;
      isInternal: boolean;
    }>;
  } | null>(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function lookup() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/support/tickets/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "lookup",
          reference,
          accessToken,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTicket(null);
        setError(data.error ?? "Accès refusé.");
        return;
      }
      setTicket(data.ticket);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialRef && initialToken) {
      lookup().catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendReply() {
    if (!ticket || reply.trim().length < 1) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/support/tickets/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reply",
          reference,
          accessToken,
          body: reply,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Envoi impossible.");
        return;
      }
      setTicket(data.ticket);
      setReply("");
    } catch {
      setError("Erreur réseau.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="border-[#D8E0EA] shadow-none">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59]">
            Ouvrir mon ticket
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Référence NEX-…"
            className="rounded-[6px]"
          />
          <Input
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            placeholder="Jeton de suivi"
            className="rounded-[6px]"
          />
          <Button
            disabled={busy}
            onClick={() => lookup()}
            className="bg-[#082B59] text-white rounded-[6px]"
          >
            Afficher
          </Button>
          {error ? <p className="text-xs text-red-700">{error}</p> : null}
        </CardContent>
      </Card>

      {ticket ? (
        <Card className="border-[#D8E0EA] shadow-none">
          <CardHeader>
            <CardTitle className="text-base text-[#082B59]">
              {ticket.subject}
            </CardTitle>
            <p className="text-xs text-[#64748B]">
              {ticket.reference} · {TICKET_STATUS_LABELS[ticket.status]}
            </p>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {(ticket.messages ?? [])
              .filter((m) => !m.isInternal)
              .map((m) => (
                <div
                  key={m.id}
                  className="rounded-[6px] border border-[#D8E0EA] bg-white px-3 py-2 text-xs"
                >
                  <div className="font-medium text-[#082B59]">
                    {m.authorEmail}
                  </div>
                  <div className="mt-1 whitespace-pre-wrap text-[#475569]">
                    {m.body}
                  </div>
                </div>
              ))}
            <Textarea
              rows={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Répondre…"
              className="rounded-[6px]"
            />
            <Button
              disabled={busy || reply.trim().length < 1}
              onClick={() => sendReply()}
              className="bg-[#082B59] text-white rounded-[6px]"
            >
              Envoyer
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
