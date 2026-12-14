"use client";

import React, { useMemo, useState } from "react";
import {
  Ticket,
  UserCheck,
  CheckCircle2,
  Unlock,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type TicketRow = {
  id: string;
  reference: string;
  subject: string;
  body: string;
  status: "OPEN" | "CLAIMED" | "RESOLVED" | "CLOSED";
  requesterName: string;
  requesterEmail: string;
  claimedById: string | null;
  claimedByName: string | null;
  claimedByEmail: string | null;
  claimedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  emailNotifyStatus: string;
  emailNotifyDetail: string | null;
  createdAt: string;
  messageCount: number;
};

const STATUS_LABEL: Record<TicketRow["status"], string> = {
  OPEN: "Ouvert",
  CLAIMED: "Pris en charge",
  RESOLVED: "Résolu",
  CLOSED: "Fermé",
};

export function AdminTicketsClient({
  initialTickets,
  currentUserId,
  highlightRef,
}: {
  initialTickets: TicketRow[];
  currentUserId: string;
  highlightRef: string | null;
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [filter, setFilter] = useState<"ALL" | TicketRow["status"]>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(
    () =>
      initialTickets.find((t) => t.reference === highlightRef)?.id ??
      initialTickets[0]?.id ??
      null,
  );
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filter === "ALL" ? tickets : tickets.filter((t) => t.status === filter),
    [tickets, filter],
  );

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  async function act(action: "claim" | "release" | "resolve") {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/support/tickets/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          resolutionNote: action === "resolve" ? note : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action impossible.");
        return;
      }
      const t = data.ticket as {
        id: string;
        status: TicketRow["status"];
        claimedById: string | null;
        claimedAt: string | null;
        resolvedAt: string | null;
        resolutionNote: string | null;
      };
      setTickets((prev) =>
        prev.map((row) =>
          row.id === t.id
            ? {
                ...row,
                status: t.status,
                claimedById: t.claimedById,
                claimedAt: t.claimedAt,
                resolvedAt: t.resolvedAt,
                resolutionNote: t.resolutionNote,
                claimedByName:
                  t.claimedById === currentUserId
                    ? "Vous"
                    : row.claimedByName,
                claimedByEmail:
                  t.claimedById === currentUserId
                    ? row.claimedByEmail
                    : row.claimedByEmail,
              }
            : row,
        ),
      );
      if (action === "resolve") setNote("");
      // Refresh list for accurate claimer names
      const list = await fetch("/api/support/tickets").then((r) => r.json());
      if (list.tickets) {
        setTickets(
          list.tickets.map(
            (x: {
              id: string;
              reference: string;
              subject: string;
              body: string;
              status: TicketRow["status"];
              requesterName: string;
              requesterEmail: string;
              claimedById: string | null;
              claimedBy: { fullName: string; email: string } | null;
              claimedAt: string | null;
              resolvedAt: string | null;
              resolutionNote: string | null;
              emailNotifyStatus: string;
              emailNotifyDetail: string | null;
              createdAt: string;
              _count: { messages: number };
            }) => ({
              id: x.id,
              reference: x.reference,
              subject: x.subject,
              body: x.body,
              status: x.status,
              requesterName: x.requesterName,
              requesterEmail: x.requesterEmail,
              claimedById: x.claimedById,
              claimedByName: x.claimedBy?.fullName ?? null,
              claimedByEmail: x.claimedBy?.email ?? null,
              claimedAt: x.claimedAt,
              resolvedAt: x.resolvedAt,
              resolutionNote: x.resolutionNote,
              emailNotifyStatus: x.emailNotifyStatus,
              emailNotifyDetail: x.emailNotifyDetail,
              createdAt: x.createdAt,
              messageCount: x._count.messages,
            }),
          ),
        );
      }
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
          Tickets support
        </h1>
        <p className="text-sm text-[#64748B]">
          Problèmes envoyés depuis la bulle d’aide. Prenez en charge un ticket
          pour éviter le doublon entre admins, puis marquez-le résolu.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          ["ALL", "OPEN", "CLAIMED", "RESOLVED", "CLOSED"] as const
        ).map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? "default" : "outline"}
            className={
              filter === s
                ? "bg-[#082B59] text-white rounded-[6px]"
                : "rounded-[6px]"
            }
            onClick={() => setFilter(s)}
          >
            {s === "ALL" ? "Tous" : STATUS_LABEL[s]}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#64748B]">Aucun ticket dans ce filtre.</p>
          ) : (
            filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full rounded-[8px] border px-3 py-3 text-left transition-colors ${
                  selectedId === t.id
                    ? "border-[#082B59] bg-[#F3F6FA]"
                    : "border-[#D8E0EA] bg-white hover:border-[#082B59]/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[#164E8A]">
                    {t.reference}
                  </span>
                  <Badge variant="outline" className="rounded-[4px] text-[10px]">
                    {STATUS_LABEL[t.status]}
                  </Badge>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#082B59] line-clamp-1">
                  {t.subject}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B]">
                  {t.requesterName} ·{" "}
                  {new Date(t.createdAt).toLocaleString("fr-FR", {
                    timeZone: "Africa/Lome",
                  })}
                </div>
                {t.status === "CLAIMED" && t.claimedByName ? (
                  <div className="mt-1 text-[11px] text-amber-800">
                    Pris par {t.claimedByName}
                    {t.claimedById === currentUserId ? " (vous)" : ""}
                  </div>
                ) : null}
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-7">
          {!selected ? (
            <Card className="border-[#D8E0EA] shadow-none">
              <CardContent className="py-10 text-sm text-[#64748B]">
                Sélectionnez un ticket.
              </CardContent>
            </Card>
          ) : (
            <Card className="border-[#D8E0EA] shadow-none">
              <CardHeader>
                <CardTitle className="text-[#082B59]">
                  {selected.subject}
                </CardTitle>
                <CardDescription>
                  {selected.reference} · {selected.requesterName} &lt;
                  {selected.requesterEmail}&gt;
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="whitespace-pre-wrap text-[#475569] leading-relaxed">
                  {selected.body}
                </p>

                {selected.status === "CLAIMED" && selected.claimedByName ? (
                  <div className="rounded-[6px] border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950 text-xs">
                    <UserCheck className="inline h-3.5 w-3.5 mr-1" />
                    Pris en charge par{" "}
                    <strong>
                      {selected.claimedByName}
                      {selected.claimedById === currentUserId ? " (vous)" : ""}
                    </strong>
                    {selected.claimedByEmail
                      ? ` — ${selected.claimedByEmail}`
                      : ""}
                  </div>
                ) : null}

                {selected.status === "RESOLVED" ? (
                  <div className="rounded-[6px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950 text-xs">
                    <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" />
                    Résolu
                    {selected.resolutionNote
                      ? ` — ${selected.resolutionNote}`
                      : ""}
                  </div>
                ) : null}

                <p className="text-[11px] text-[#64748B]">
                  Notif. e-mail : {selected.emailNotifyStatus}
                  {selected.emailNotifyDetail
                    ? ` — ${selected.emailNotifyDetail}`
                    : ""}
                </p>

                {error ? (
                  <div className="flex items-start gap-2 text-red-700 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                ) : null}

                {selected.status !== "RESOLVED" &&
                selected.status !== "CLOSED" ? (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                    <Textarea
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Note de résolution (optionnel)…"
                      className="rounded-[6px]"
                    />
                    <div className="flex flex-wrap gap-2">
                      {selected.status === "OPEN" ||
                      selected.claimedById === currentUserId ? (
                        <Button
                          disabled={busy}
                          onClick={() => act("claim")}
                          className="bg-[#082B59] text-white rounded-[6px]"
                        >
                          <UserCheck className="mr-1.5 h-4 w-4" />
                          Prendre en charge
                        </Button>
                      ) : null}
                      {selected.claimedById === currentUserId ? (
                        <Button
                          disabled={busy}
                          variant="outline"
                          onClick={() => act("release")}
                          className="rounded-[6px]"
                        >
                          <Unlock className="mr-1.5 h-4 w-4" />
                          Libérer
                        </Button>
                      ) : null}
                      {(selected.status === "OPEN" ||
                        selected.claimedById === currentUserId) && (
                        <Button
                          disabled={busy}
                          onClick={() => act("resolve")}
                          className="bg-[#00A3B4] hover:bg-[#008CA0] text-white rounded-[6px]"
                        >
                          <CheckCircle2 className="mr-1.5 h-4 w-4" />
                          Marquer résolu
                        </Button>
                      )}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
