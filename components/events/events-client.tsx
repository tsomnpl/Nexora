"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Plus,
  Search,
  Calendar as CalendarIcon,
  Table as TableIcon,
  CheckCircle2,
  XCircle,
  FileText,
  Sparkles,
  Users,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface EventItem {
  id: string;
  title: string;
  description: string;
  communityId: string;
  community: { id: string; name: string; domain: string };
  eventType: string;
  location: string;
  startDate: string;
  endDate: string;
  objectives: string;
  results: string | null;
  difficulties: string | null;
  recommendations: string | null;
  participantCount: number;
  uniqueParticipantCount: number | null;
  status: "PROPOSE" | "APPROVED" | "REJECTED" | "COMPLETED" | "CANCELLED";
  visibility: "PUBLIC" | "PRIVATE";
  reportContent: string | null;
  isDemo: boolean;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PROPOSE: { label: "Proposé", cls: "bg-amber-100 text-amber-800 border-amber-200" },
  APPROVED: { label: "Validé", cls: "bg-sky-100 text-sky-800 border-sky-200" },
  REJECTED: { label: "Refusé", cls: "bg-red-100 text-red-800 border-red-200" },
  COMPLETED: { label: "Réalisé", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  CANCELLED: { label: "Annulé", cls: "bg-slate-100 text-slate-600 border-slate-200" },
};

const EVENT_TYPES = [
  "Atelier pratique",
  "Conférence",
  "Bootcamp",
  "Hackathon",
  "Meetup",
  "Table ronde",
  "Réunion de coordination",
];

export function EventsClient({
  isAdmin,
  userCommunityId,
  communities,
}: {
  isAdmin: boolean;
  userCommunityId: string | null;
  communities: { id: string; name: string }[];
}) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"table" | "calendar">("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [communityFilter, setCommunityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [formState, setFormState] = useState(() => {
    const start = new Date(Date.now() + 7 * 86400_000);
    const end = new Date(start.getTime() + 3 * 3600_000);
    return {
      title: "",
      description: "",
      communityId: userCommunityId || communities[0]?.id || "",
      eventType: "Atelier pratique",
      location: "Lomé — Médiathèque Numérique",
      startDate: start.toISOString().slice(0, 16),
      endDate: end.toISOString().slice(0, 16),
      objectives: "",
      visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
      status: (isAdmin ? "APPROVED" : "PROPOSE") as
        | "PROPOSE"
        | "APPROVED"
        | "COMPLETED",
    };
  });

  // Report & AI modal state
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [reportDraft, setReportDraft] = useState("");
  const [resultsInput, setResultsInput] = useState("");
  const [difficultiesInput, setDifficultiesInput] = useState("");
  const [recommendationsInput, setRecommendationsInput] = useState("");
  const [participantInput, setParticipantInput] = useState("0");
  const [savingReport, setSavingReport] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiNotice, setAiNotice] = useState<{ type: "info" | "error"; text: string } | null>(null);

  // Calendar navigation
  const [calendarDate, setCalendarDate] = useState(() => new Date());

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (communityFilter !== "all") qs.set("communityId", communityFilter);
      if (typeFilter !== "all") qs.set("eventType", typeFilter);

      const res = await fetch(`/api/events?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, communityFilter, typeFilter]);

  useEffect(() => {
    const t = setTimeout(() => loadEvents(), 150);
    return () => clearTimeout(t);
  }, [loadEvents]);

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formState,
          startDate: new Date(formState.startDate).toISOString(),
          endDate: new Date(formState.endDate).toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error ?? "Impossible de créer l'événement.");
        return;
      }
      setCreateOpen(false);
      setFormState((prev) => ({ ...prev, title: "", description: "", objectives: "" }));
      await loadEvents();
    } finally {
      setCreating(false);
    }
  }

  async function handleQuickStatus(
    eventId: string,
    status: "APPROVED" | "COMPLETED" | "CANCELLED" | "REJECTED",
    extra?: { rejectionReason?: string; moderationNote?: string },
  ) {
    const confirmMsg =
      status === "APPROVED"
        ? "Valider cette proposition et la publier si elle est publique ?"
        : status === "CANCELLED"
          ? "Annuler cet événement ? Il ne sera plus ouvert aux inscriptions."
          : status === "REJECTED"
            ? "Refuser cette proposition ?"
            : null;
    if (confirmMsg && !confirm(confirmMsg)) return;

    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, ...extra }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Action impossible.");
      return;
    }
    await loadEvents();
  }

  async function handleRequestChanges(eventId: string, title: string) {
    const note = window.prompt(
      `Demande de corrections pour « ${title} ».\nDécrivez les points à améliorer (le statut reste « en attente ») :`,
    );
    if (note === null) return;
    const trimmed = note.trim();
    if (trimmed.length < 5) {
      alert("Indiquez une note de correction (5 caractères minimum).");
      return;
    }
    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ moderationNote: trimmed, status: "PROPOSE" }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      alert(data.error ?? "Impossible d'enregistrer la demande de correction.");
      return;
    }
    alert("Demande de correction enregistrée. Le responsable a été notifié.");
    await loadEvents();
  }

  function openReportDialog(evt: EventItem) {
    setSelectedEvent(evt);
    setReportDraft(evt.reportContent ?? "");
    setResultsInput(evt.results ?? "");
    setDifficultiesInput(evt.difficulties ?? "");
    setRecommendationsInput(evt.recommendations ?? "");
    setParticipantInput(String(evt.participantCount));
    setAiNotice(null);
  }

  async function handleGenerateAiReport() {
    if (!selectedEvent) return;
    setGeneratingAI(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/ai/event-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          additionalNotes: [resultsInput, difficultiesInput, recommendationsInput]
            .filter(Boolean)
            .join("\n"),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setAiNotice({
          type: "error",
          text:
            data.error ??
            "Rodium.AI n'a pas pu générer le brouillon. Vérifiez RODIUM_API_KEY.",
        });
        return;
      }
      setReportDraft(data.draft);
      setAiNotice({
        type: "info",
        text: `Brouillon généré via Rodium.AI (${data.model}). Relisez, ajustez si besoin puis cliquez sur « Valider et enregistrer ».`,
      });
    } finally {
      setGeneratingAI(false);
    }
  }

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent) return;
    setSavingReport(true);
    try {
      const res = await fetch(`/api/events/${selectedEvent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          results: resultsInput || null,
          difficulties: difficultiesInput || null,
          recommendations: recommendationsInput || null,
          participantCount: Number(participantInput) || 0,
          reportContent: reportDraft || null,
          status: "COMPLETED",
        }),
      });
      if (res.ok) {
        setSelectedEvent(null);
        await loadEvents();
      }
    } finally {
      setSavingReport(false);
    }
  }

  // Monthly calendar grid computation
  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Lundi = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; dateStr: string }[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, dateStr: `empty-start-${i}` });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push({ day: d, dateStr: iso });
    }
    return cells;
  }, [calendarDate]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            {isAdmin ? "Gestion des événements" : "Mes événements"}
          </h1>
          <p className="text-sm text-[#64748B]">
            Propositions communautaires, validation administrative, calendrier et comptes rendus.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <Button
              size="sm"
              variant={viewMode === "table" ? "default" : "ghost"}
              onClick={() => setViewMode("table")}
              className={viewMode === "table" ? "bg-[#082B59] text-white" : ""}
            >
              <TableIcon className="mr-1.5 h-3.5 w-3.5" />
              Tableau
            </Button>
            <Button
              size="sm"
              variant={viewMode === "calendar" ? "default" : "ghost"}
              onClick={() => setViewMode("calendar")}
              className={viewMode === "calendar" ? "bg-[#082B59] text-white" : ""}
            >
              <CalendarIcon className="mr-1.5 h-3.5 w-3.5" />
              Calendrier
            </Button>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                <Plus className="mr-1.5 h-4 w-4" />
                {isAdmin ? "Créer un événement" : "Proposer un événement"}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  {isAdmin
                    ? "Nouvel événement institutionnel ou communautaire"
                    : "Proposer un événement (validation requise)"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateEvent} className="space-y-4">
                {createError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                    {createError}
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label>Titre de l&apos;événement *</Label>
                  <Input
                    required
                    value={formState.title}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, title: e.target.value }))
                    }
                    placeholder="Ex : Atelier Déploiement Cloud & PostgreSQL"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Communauté organisatrice *</Label>
                    <Select
                      value={formState.communityId}
                      onValueChange={(v) =>
                        setFormState((s) => ({ ...s, communityId: v }))
                      }
                      disabled={!isAdmin}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                      <SelectContent>
                        {communities.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Type d&apos;événement *</Label>
                    <Select
                      value={formState.eventType}
                      onValueChange={(v) =>
                        setFormState((s) => ({ ...s, eventType: v }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {EVENT_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Début *</Label>
                    <Input
                      type="datetime-local"
                      required
                      value={formState.startDate}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, startDate: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Fin *</Label>
                    <Input
                      type="datetime-local"
                      required
                      value={formState.endDate}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, endDate: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Lieu *</Label>
                    <Input
                      required
                      value={formState.location}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, location: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Visibilité</Label>
                    <Select
                      value={formState.visibility}
                      onValueChange={(v) =>
                        setFormState((s) => ({
                          ...s,
                          visibility: v as "PUBLIC" | "PRIVATE",
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PUBLIC">Public (portail visible)</SelectItem>
                        <SelectItem value="PRIVATE">Privé (interne uniquement)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Description *</Label>
                  <Textarea
                    required
                    rows={3}
                    value={formState.description}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, description: e.target.value }))
                    }
                    placeholder="Programme, public cible et déroulement prévu..."
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Objectifs mesurables *</Label>
                  <Textarea
                    required
                    rows={2}
                    value={formState.objectives}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, objectives: e.target.value }))
                    }
                    placeholder="Ex : Former 40 participants et livrer 10 projets documentés."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateOpen(false)}
                  >
                    Annuler
                  </Button>
                  <Button
                    type="submit"
                    disabled={creating}
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    {creating
                      ? "Enregistrement..."
                      : isAdmin
                        ? "Créer l'événement"
                        : "Soumettre la proposition"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filtres */}
      <Card className="border-slate-200 shadow-sm">
        <CardContent className="pt-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un événement, lieu, communauté..."
                className="pl-9"
              />
            </div>

            {isAdmin && (
              <div className="md:col-span-3">
                <Select value={communityFilter} onValueChange={setCommunityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Communauté" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Toutes les communautés</SelectItem>
                    {communities.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="md:col-span-3">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les types</SelectItem>
                  {EVENT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="PROPOSE">Proposé</SelectItem>
                  <SelectItem value="APPROVED">Validé</SelectItem>
                  <SelectItem value="COMPLETED">Réalisé</SelectItem>
                  <SelectItem value="CANCELLED">Annulé</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vue Tableau ou Calendrier */}
      {viewMode === "table" ? (
        <Card className="border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-[#F8FAFC]">
                <TableRow>
                  <TableHead>Événement</TableHead>
                  <TableHead>Communauté</TableHead>
                  <TableHead>Date (UTC)</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Compte rendu</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Chargement des événements...
                    </TableCell>
                  </TableRow>
                ) : events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-slate-500">
                      Aucun événement trouvé pour ces critères.
                    </TableCell>
                  </TableRow>
                ) : (
                  events.map((evt) => {
                    const st = STATUS_BADGE[evt.status] ?? STATUS_BADGE.PROPOSE;
                    return (
                      <TableRow key={evt.id}>
                        <TableCell className="max-w-[260px]">
                          <div className="font-semibold text-sm text-[#082B59] truncate">
                            {evt.title}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {evt.eventType} · {evt.location}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-slate-700">
                          {evt.community.name}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-slate-600">
                          {evt.startDate.slice(0, 10)}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#082B59]">
                            <Users className="h-3.5 w-3.5 text-[#00A8B8]" />
                            {evt.participantCount}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={st.cls}>
                            {st.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {evt.reportContent ? (
                            <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-50">
                              Documenté
                            </Badge>
                          ) : evt.status === "COMPLETED" ? (
                            <Badge className="bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-50">
                              Manquant
                            </Badge>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {isAdmin && evt.status === "PROPOSE" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickStatus(evt.id, "APPROVED")}
                                  className="h-7 px-2 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                  Valider
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    handleRequestChanges(evt.id, evt.title)
                                  }
                                  className="h-7 px-2 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                                >
                                  Corrections
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  title="Refuser"
                                  onClick={() => {
                                    const reason = window.prompt(
                                      "Motif du refus (affiché au responsable) :",
                                    );
                                    if (reason === null) return;
                                    handleQuickStatus(evt.id, "REJECTED", {
                                      rejectionReason:
                                        reason.trim() ||
                                        "Proposition refusée par l'administration.",
                                    });
                                  }}
                                  className="h-7 px-2 text-xs text-red-600 hover:bg-red-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openReportDialog(evt)}
                              className="h-7 px-2.5 text-xs border-[#082B59]/30 text-[#082B59]"
                            >
                              <FileText className="mr-1 h-3.5 w-3.5 text-[#00A8B8]" />
                              Compte rendu
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        <Card className="border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base text-[#082B59] capitalize">
              {calendarDate.toLocaleDateString("fr-FR", {
                month: "long",
                year: "numeric",
              })}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCalendarDate(
                    (d) => new Date(d.getFullYear(), d.getMonth() - 1, 1),
                  )
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCalendarDate(new Date())}
              >
                Aujourd&apos;hui
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  setCalendarDate(
                    (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
                  )
                }
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500 pb-2">
              {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell) => {
                const dayEvents = cell.day
                  ? events.filter((e) => e.startDate.slice(0, 10) === cell.dateStr)
                  : [];
                return (
                  <div
                    key={cell.dateStr}
                    className={`min-h-[86px] rounded-lg border p-1.5 text-left ${
                      cell.day ? "border-slate-200 bg-white" : "border-transparent bg-slate-50/40"
                    }`}
                  >
                    {cell.day && (
                      <div className="text-xs font-semibold text-slate-600 mb-1">
                        {cell.day}
                      </div>
                    )}
                    <div className="space-y-1">
                      {dayEvents.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => openReportDialog(e)}
                          className="w-full truncate rounded bg-[#082B59] px-1.5 py-0.5 text-left text-[10px] font-medium text-white hover:bg-[#164E8A]"
                          title={e.title}
                        >
                          {e.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal Compte rendu + Rodium.AI */}
      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => !open && setSelectedEvent(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          {selectedEvent && (
            <>
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  Compte rendu & bilan — {selectedEvent.title}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSaveReport} className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Nombre de participants déclarés</Label>
                    <Input
                      type="number"
                      min={0}
                      value={participantInput}
                      onChange={(e) => setParticipantInput(e.target.value)}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleGenerateAiReport}
                      disabled={generatingAI}
                      className="w-full border-[#00C6D7] text-[#082B59] hover:bg-[#00C6D7]/10"
                    >
                      <Sparkles className="mr-1.5 h-4 w-4 text-[#00A8B8]" />
                      {generatingAI
                        ? "Génération Rodium.AI..."
                        : "Générer un brouillon (Rodium.AI)"}
                    </Button>
                  </div>
                </div>

                {aiNotice && (
                  <Alert
                    className={
                      aiNotice.type === "error"
                        ? "border-amber-300 bg-amber-50 text-amber-900"
                        : "border-cyan-300 bg-cyan-50 text-[#082B59]"
                    }
                  >
                    <AlertDescription className="text-xs">
                      {aiNotice.text}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label>Résultats obtenus</Label>
                  <Textarea
                    rows={2}
                    value={resultsInput}
                    onChange={(e) => setResultsInput(e.target.value)}
                    placeholder="Livrables, projets produits, compétences acquises..."
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Difficultés rencontrées</Label>
                    <Textarea
                      rows={2}
                      value={difficultiesInput}
                      onChange={(e) => setDifficultiesInput(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Recommandations</Label>
                    <Textarea
                      rows={2}
                      value={recommendationsInput}
                      onChange={(e) => setRecommendationsInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>
                    Compte rendu complet (Markdown — validation humaine obligatoire avant enregistrement)
                  </Label>
                  <Textarea
                    rows={9}
                    value={reportDraft}
                    onChange={(e) => setReportDraft(e.target.value)}
                    placeholder="Saisissez ou générez via Rodium.AI puis relisez attentivement avant de valider..."
                    className="font-mono text-xs"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSelectedEvent(null)}
                  >
                    Fermer
                  </Button>
                  <Button
                    type="submit"
                    disabled={savingReport}
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    <Check className="mr-1.5 h-4 w-4" />
                    {savingReport
                      ? "Validation..."
                      : "Valider et enregistrer (statut Réalisé)"}
                  </Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
