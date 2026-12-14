"use client";

import React, { useMemo, useState } from "react";
import {
  Ticket,
  UserCheck,
  CheckCircle2,
  Unlock,
  AlertCircle,
  MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  TICKET_CATEGORIES,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_LABELS,
  categoryLabel,
} from "@/lib/support/categories";

export type TicketRow = {
  id: string;
  reference: string;
  subject: string;
  body: string;
  category: string;
  priority: "LOW" | "NORMAL" | "HIGH";
  status: keyof typeof TICKET_STATUS_LABELS;
  requesterName: string;
  requesterEmail: string;
  claimedById: string | null;
  claimedByName: string | null;
  claimedByEmail: string | null;
  claimedAt: string | null;
  resolvedAt: string | null;
  resolutionNote: string | null;
  createdAt: string;
  lastActivityAt: string;
  messageCount: number;
};

function mapApiTicket(x: Record<string, unknown>): TicketRow {
  const claimedBy = x.claimedBy as
    | { fullName?: string; email?: string }
    | null
    | undefined;
  const count = x._count as { messages?: number } | undefined;
  return {
    id: String(x.id),
    reference: String(x.reference),
    subject: String(x.subject),
    body: String(x.body),
    category: String(x.category ?? "OTHER"),
    priority: (x.priority as TicketRow["priority"]) ?? "NORMAL",
    status: x.status as TicketRow["status"],
    requesterName: String(x.requesterName),
    requesterEmail: String(x.requesterEmail),
    claimedById: (x.claimedById as string | null) ?? null,
    claimedByName: claimedBy?.fullName ?? null,
    claimedByEmail: claimedBy?.email ?? null,
    claimedAt: (x.claimedAt as string | null) ?? null,
    resolvedAt: (x.resolvedAt as string | null) ?? null,
    resolutionNote: (x.resolutionNote as string | null) ?? null,
    createdAt: String(x.createdAt),
    lastActivityAt: String(x.lastActivityAt ?? x.createdAt),
    messageCount: count?.messages ?? 0,
  };
}

export function AdminTicketsClient({
  initialTickets,
  currentUserId,
  highlightRef,
  adminOptions,
}: {
  initialTickets: TicketRow[];
  currentUserId: string;
  highlightRef: string | null;
  adminOptions: Array<{ id: string; fullName: string; email: string }>;
}) {
  const [tickets, setTickets] = useState(initialTickets);
  const [filter, setFilter] = useState<"ALL" | TicketRow["status"]>("ALL");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(
    () =>
      initialTickets.find((t) => t.reference === highlightRef)?.id ??
      initialTickets[0]?.id ??
      null,
  );
  const [note, setNote] = useState("");
  const [reply, setReply] = useState("");
  const [internal, setInternal] = useState(false);
  const [reassignTo, setReassignTo] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detailMessages, setDetailMessages] = useState<
    Array<{
      id: string;
      body: string;
      isInternal: boolean;
      authorEmail: string;
      createdAt: string;
    }>
  >([]);

  const filtered = useMemo(() => {
    let list = tickets;
    if (filter !== "ALL") list = list.filter((t) => t.status === filter);
    if (q.trim()) {
      const s = q.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.reference.toLowerCase().includes(s) ||
          t.subject.toLowerCase().includes(s) ||
          t.requesterName.toLowerCase().includes(s) ||
          t.requesterEmail.toLowerCase().includes(s),
      );
    }
    return list;
  }, [tickets, filter, q]);

  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  async function refreshList() {
    const list = await fetch("/api/support/tickets").then((r) => r.json());
    if (list.tickets) setTickets(list.tickets.map(mapApiTicket));
  }

  async function loadDetail(id: string) {
    const res = await fetch(`/api/support/tickets/${id}`);
    if (!res.ok) return;
    const data = await res.json();
    setDetailMessages(
      (data.ticket?.messages ?? []).map(
        (m: {
          id: string;
          body: string;
          isInternal: boolean;
          authorEmail: string;
          createdAt: string;
        }) => ({
          id: m.id,
          body: m.body,
          isInternal: m.isInternal,
          authorEmail: m.authorEmail,
          createdAt: m.createdAt,
        }),
      ),
    );
  }

  React.useEffect(() => {
    if (selectedId) loadDetail(selectedId).catch(() => undefined);
  }, [selectedId]);

  async function act(payload: Record<string, unknown>) {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/support/tickets/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Action impossible.");
        return;
      }
      await refreshList();
      await loadDetail(selected.id);
      setNote("");
      setReply("");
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
          Notifications internes NEXORA uniquement — prise en charge exclusive
          entre administrateurs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher référence, sujet, auteur…"
          className="rounded-[6px] max-w-xs"
        />
        {(
          [
            "ALL",
            "OPEN",
            "IN_PROGRESS",
            "WAITING_USER",
            "RESOLVED",
            "CLOSED",
          ] as const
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
            {s === "ALL" ? "Tous" : TICKET_STATUS_LABELS[s]}
          </Button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#64748B]">Aucun ticket.</p>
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
                    {TICKET_STATUS_LABELS[t.status]}
                  </Badge>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#082B59] line-clamp-1">
                  {t.subject}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B]">
                  {categoryLabel(t.category as never)} ·{" "}
                  {TICKET_PRIORITY_LABELS[t.priority]} · {t.requesterName}
                </div>
                {t.claimedByName ? (
                  <div className="mt-1 text-[11px] text-amber-800">
                    Responsable : {t.claimedByName}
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
                  {selected.reference} ·{" "}
                  {categoryLabel(selected.category as never)} ·{" "}
                  {selected.requesterName} &lt;{selected.requesterEmail}&gt;
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <p className="whitespace-pre-wrap text-[#475569] leading-relaxed">
                  {selected.body}
                </p>

                {selected.claimedByName ? (
                  <div className="rounded-[6px] border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950 text-xs">
                    <UserCheck className="inline h-3.5 w-3.5 mr-1" />
                    Pris en charge par{" "}
                    <strong>
                      {selected.claimedByName}
                      {selected.claimedById === currentUserId ? " (vous)" : ""}
                    </strong>
                  </div>
                ) : null}

                <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                  <div className="text-xs font-semibold text-[#082B59] flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5" />
                    Messages
                  </div>
                  {detailMessages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-[6px] border px-3 py-2 text-xs ${
                        m.isInternal
                          ? "border-amber-200 bg-amber-50"
                          : "border-[#D8E0EA] bg-[#F8FAFC]"
                      }`}
                    >
                      <div className="font-medium text-[#082B59]">
                        {m.isInternal ? "Note interne · " : ""}
                        {m.authorEmail}
                      </div>
                      <div className="mt-1 whitespace-pre-wrap text-[#475569]">
                        {m.body}
                      </div>
                    </div>
                  ))}
                </div>

                {error ? (
                  <div className="flex items-start gap-2 text-red-700 text-xs">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {error}
                  </div>
                ) : null}

                {selected.status !== "CLOSED" ? (
                  <div className="space-y-3 border-t border-[#E2E8F0] pt-4">
                    <Textarea
                      rows={2}
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder="Réponse publique ou note…"
                      className="rounded-[6px]"
                    />
                    <label className="flex items-center gap-2 text-xs text-[#64748B]">
                      <input
                        type="checkbox"
                        checked={internal}
                        onChange={(e) => setInternal(e.target.checked)}
                      />
                      Note interne (invisible pour l’utilisateur)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        disabled={busy || reply.trim().length < 1}
                        onClick={() =>
                          act({
                            action: "message",
                            body: reply,
                            isInternal: internal,
                          })
                        }
                        className="bg-[#082B59] text-white rounded-[6px]"
                      >
                        Envoyer
                      </Button>
                      {!selected.claimedById ||
                      selected.claimedById === currentUserId ? (
                        <Button
                          disabled={busy}
                          onClick={() => act({ action: "claim" })}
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
                          onClick={() => act({ action: "release" })}
                          className="rounded-[6px]"
                        >
                          <Unlock className="mr-1.5 h-4 w-4" />
                          Libérer
                        </Button>
                      ) : null}
                      <Button
                        disabled={busy}
                        onClick={() =>
                          act({
                            action: "status",
                            status: "WAITING_USER",
                            note,
                          })
                        }
                        variant="outline"
                        className="rounded-[6px]"
                      >
                        Attente utilisateur
                      </Button>
                      <Button
                        disabled={busy}
                        onClick={() =>
                          act({
                            action: "resolve",
                            resolutionNote: note || reply,
                          })
                        }
                        className="bg-[#00A3B4] hover:bg-[#008CA0] text-white rounded-[6px]"
                      >
                        <CheckCircle2 className="mr-1.5 h-4 w-4" />
                        Résoudre
                      </Button>
                      <Button
                        disabled={busy}
                        variant="outline"
                        onClick={() =>
                          act({ action: "status", status: "CLOSED", note })
                        }
                        className="rounded-[6px]"
                      >
                        Fermer
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Note de statut / résolution…"
                      className="rounded-[6px]"
                    />
                    <div className="flex flex-wrap gap-2 items-center">
                      <select
                        value={reassignTo}
                        onChange={(e) => setReassignTo(e.target.value)}
                        className="rounded-[6px] border border-[#D8E0EA] px-2 py-1.5 text-xs"
                      >
                        <option value="">Réattribuer à…</option>
                        {adminOptions
                          .filter((a) => a.id !== currentUserId)
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.fullName} ({a.email})
                            </option>
                          ))}
                      </select>
                      <Button
                        size="sm"
                        disabled={busy || !reassignTo}
                        variant="outline"
                        className="rounded-[6px]"
                        onClick={() =>
                          act({
                            action: "reassign",
                            toAdminId: reassignTo,
                            note,
                          })
                        }
                      >
                        Réattribuer
                      </Button>
                    </div>
                    <p className="text-[10px] text-[#94A3B8]">
                      Catégories :{" "}
                      {TICKET_CATEGORIES.map((c) => c.label).join(" · ")}
                    </p>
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
