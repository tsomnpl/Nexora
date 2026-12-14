"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  Send,
  AlertTriangle,
  FileText,
  TrendingUp,
  History,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type { SmartAlert } from "@/lib/analytics/metrics";

interface AssistantClientProps {
  rodiumConfigured: boolean;
  defaultModel: string;
  communities: { id: string; name: string }[];
  events: { id: string; title: string; communityName: string }[];
  smartAlerts: SmartAlert[];
}

interface ChatEntry {
  id: string;
  question: string;
  answer?: string;
  error?: string;
  model?: string;
  status: "loading" | "completed" | "error";
  contextMeta?: Record<string, unknown>;
}

interface HistoryItem {
  id: string;
  type: string;
  modelUsed: string;
  promptSummary: string;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

const SUGGESTED_QUESTIONS = [
  "Combien d'événements avons-nous organisés ce trimestre ?",
  "Quelles communautés ont été les plus actives sur la période ?",
  "Quelles conventions arrivent à échéance dans les 60 prochains jours ?",
  "Génère un bilan synthétique des activités récentes et des points de vigilance.",
  "Quels domaines technologiques sont les plus représentés à Lomé ?",
];

export function AssistantClient({
  rodiumConfigured,
  defaultModel,
  communities,
  events,
  smartAlerts,
}: AssistantClientProps) {
  const [models, setModels] = useState<string[]>([defaultModel]);
  const [selectedModel, setSelectedModel] = useState(defaultModel);
  const [periodDays, setPeriodDays] = useState("180");
  const [communityId, setCommunityId] = useState("all");

  // Chat state
  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState<ChatEntry[]>([]);
  const [sendingChat, setSendingChat] = useState(false);

  // Event report generator state
  const [selectedEventId, setSelectedEventId] = useState(events[0]?.id ?? "");
  const [eventNotes, setEventNotes] = useState("");
  const [eventDraft, setEventDraft] = useState("");
  const [eventAiState, setEventAiState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [eventAiMessage, setEventAiMessage] = useState<string | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);

  // Impact analysis state
  const [impactOutput, setImpactOutput] = useState("");
  const [impactState, setImpactState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [impactError, setImpactError] = useState<string | null>(null);

  // DB history
  const [dbHistory, setDbHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetch("/api/ai/models")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.models?.length) {
          setModels(data.models);
        }
      })
      .catch(() => undefined);

    fetch("/api/ai/history")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.history) setDbHistory(data.history);
      })
      .catch(() => undefined);
  }, []);

  async function refreshHistory() {
    const res = await fetch("/api/ai/history");
    if (res.ok) {
      const data = await res.json();
      setDbHistory(data.history ?? []);
    }
  }

  async function handleAsk(promptText?: string) {
    const q = (promptText ?? question).trim();
    if (!q || sendingChat) return;
    setQuestion("");
    setSendingChat(true);

    const entryId = `chat-${crypto.randomUUID()}`;
    setChatHistory((prev) => [
      { id: entryId, question: q, status: "loading" },
      ...prev,
    ]);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          periodDays: Number(periodDays),
          communityId: communityId === "all" ? null : communityId,
          model: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setChatHistory((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  status: "error",
                  error: data.error ?? "Erreur de communication avec Rodium.AI.",
                }
              : item,
          ),
        );
      } else {
        setChatHistory((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  status: "completed",
                  answer: data.content,
                  model: data.model,
                  contextMeta: data.contextMeta,
                }
              : item,
          ),
        );
      }
      await refreshHistory();
    } finally {
      setSendingChat(false);
    }
  }

  async function handleGenerateEventDraft() {
    if (!selectedEventId) return;
    setEventAiState("loading");
    setEventAiMessage(null);
    try {
      const res = await fetch("/api/ai/event-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEventId,
          additionalNotes: eventNotes || undefined,
          model: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setEventAiState("error");
        setEventAiMessage(data.error ?? "Impossible de générer le compte rendu.");
      } else {
        setEventDraft(data.draft);
        setEventAiState("done");
        setEventAiMessage(
          `Brouillon généré via ${data.model}. Relisez et modifiez-le avant validation définitive.`,
        );
      }
      await refreshHistory();
    } catch {
      setEventAiState("error");
      setEventAiMessage("Erreur réseau lors de l'appel à Rodium.AI.");
    }
  }

  async function handleValidateAndSaveDraft() {
    if (!selectedEventId || !eventDraft.trim()) return;
    setSavingDraft(true);
    try {
      const res = await fetch(`/api/events/${selectedEventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportContent: eventDraft,
          status: "COMPLETED",
        }),
      });
      if (res.ok) {
        setEventAiMessage("Compte rendu validé humainement et enregistré dans PostgreSQL.");
      }
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleRunImpact() {
    setImpactState("loading");
    setImpactError(null);
    try {
      const res = await fetch("/api/ai/impact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodDays: Number(periodDays),
          communityId: communityId === "all" ? null : communityId,
          model: selectedModel,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setImpactState("error");
        setImpactError(data.error ?? "Erreur lors de l'analyse d'impact.");
      } else {
        setImpactOutput(data.analysis);
        setImpactState("done");
      }
      await refreshHistory();
    } catch {
      setImpactState("error");
      setImpactError("Erreur réseau.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59] flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-[#00C6D7]" />
            Community Intelligence — Rodium.AI
          </h1>
          <p className="text-sm text-[#64748B]">
            Assistant institutionnel alimenté exclusivement par vos données PostgreSQL autorisées, via l&apos;API officielle Rodium.AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            className={
              rodiumConfigured
                ? "bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                : "bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-100"
            }
          >
            {rodiumConfigured ? (
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Rodium.AI configuré
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <XCircle className="h-3.5 w-3.5" />
                RODIUM_API_KEY non configurée
              </span>
            )}
          </Badge>

          <Select value={selectedModel} onValueChange={setSelectedModel}>
            <SelectTrigger className="w-[210px] bg-white text-xs">
              <SelectValue placeholder="Modèle Rodium.AI" />
            </SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m} value={m} className="text-xs">
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {!rodiumConfigured && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-950">
          <ShieldAlert className="h-4 w-4 text-amber-700" />
          <AlertDescription className="text-xs leading-relaxed">
            <strong>Transparence IA :</strong> NEXORA ne simule jamais une IA
            factice. Pour activer les réponses génératives (endpoint vérifié{" "}
            <code className="rounded bg-white px-1 py-0.5 border">
              https://api.rodiumai.io/v1/chat/completions
            </code>
            ), renseignez la variable serveur{" "}
            <code className="rounded bg-white px-1 py-0.5 border">
              RODIUM_API_KEY
            </code>{" "}
            (clé <code className="rounded bg-white px-1 py-0.5 border">rd_sk_...</code>).
            Les <strong>alertes intelligentes déterministes</strong> ci-dessous restent pleinement opérationnelles dès maintenant.
          </AlertDescription>
        </Alert>
      )}

      {/* Filtres de contexte */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <span className="font-semibold text-[#082B59]">Périmètre transmis au serveur :</span>
        <Select value={periodDays} onValueChange={setPeriodDays}>
          <SelectTrigger className="h-8 w-[160px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="90">90 derniers jours</SelectItem>
            <SelectItem value="180">6 derniers mois</SelectItem>
            <SelectItem value="365">12 derniers mois</SelectItem>
          </SelectContent>
        </Select>
        <Select value={communityId} onValueChange={setCommunityId}>
          <SelectTrigger className="h-8 w-[220px] text-xs">
            <SelectValue />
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
        <span className="text-slate-500 ml-auto">
          Aucun accès SQL direct · Documents confidentiels exclus par défaut
        </span>
      </div>

      <Tabs defaultValue="chat" className="space-y-4">
        <TabsList className="bg-white border border-slate-200 flex-wrap h-auto">
          <TabsTrigger value="chat">Assistant Conversationnel</TabsTrigger>
          <TabsTrigger value="event-report">Comptes rendus d&apos;événements</TabsTrigger>
          <TabsTrigger value="impact">Analyse d&apos;impact IA</TabsTrigger>
          <TabsTrigger value="alerts">
            Alertes déterministes ({smartAlerts.length})
          </TabsTrigger>
          <TabsTrigger value="history">Historique ({dbHistory.length})</TabsTrigger>
        </TabsList>

        {/* Onglet A : Community Intelligence Assistant */}
        <TabsContent value="chat" className="space-y-4">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base text-[#082B59]">
                Interroger les données de l&apos;écosystème
              </CardTitle>
              <CardDescription>
                Posez une question analytique : le serveur extrait uniquement les données autorisées de PostgreSQL et demande à Rodium.AI d&apos;y répondre sans inventer de chiffres.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleAsk(q)}
                    className="rounded-[6px] border border-[#D8E0EA] bg-[#F3F6FA] px-3 py-1.5 text-xs font-medium text-[#082B59] hover:border-[#082B59] hover:bg-white transition-colors text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <Textarea
                  rows={2}
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ex : Quelles communautés ont généré le plus de participants sur les 6 derniers mois ?"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAsk();
                    }
                  }}
                />
                <Button
                  onClick={() => handleAsk()}
                  disabled={sendingChat || !question.trim()}
                  className="bg-[#082B59] hover:bg-[#164E8A] text-white self-end h-12 px-5"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {chatHistory.length > 0 && (
                <div className="space-y-3 pt-2">
                  {chatHistory.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5"
                    >
                      <div className="text-sm font-semibold text-[#082B59]">
                        Q : {item.question}
                      </div>
                      {item.status === "loading" && (
                        <div className="text-xs text-[#164E8A] animate-pulse">
                          Traitement en cours via Rodium.AI ({selectedModel})...
                        </div>
                      )}
                      {item.status === "error" && (
                        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                          {item.error}
                        </div>
                      )}
                      {item.status === "completed" && item.answer && (
                        <div className="space-y-2">
                          <div className="rounded-lg bg-white border border-slate-200 p-3.5 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                            {item.answer}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Modèle : {item.model} · Contexte vérifié PostgreSQL
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet B : Génération de comptes rendus */}
        <TabsContent value="event-report">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#00A8B8]" />
                Générateur de comptes rendus d&apos;événements
              </CardTitle>
              <CardDescription>
                Produit un compte rendu structuré (Contexte, Objectifs, Déroulement, Résultats, Difficultés, Recommandations, Conclusion) modifiable et soumis à validation humaine avant enregistrement.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Sélectionner un événement</Label>
                  <Select value={selectedEventId} onValueChange={setSelectedEventId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir un événement" />
                    </SelectTrigger>
                    <SelectContent>
                      {events.map((e) => (
                        <SelectItem key={e.id} value={e.id}>
                          {e.title} ({e.communityName})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={handleGenerateEventDraft}
                    disabled={eventAiState === "loading" || !selectedEventId}
                    className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    <Sparkles className="mr-1.5 h-4 w-4 text-[#00C6D7]" />
                    {eventAiState === "loading"
                      ? "Génération en cours..."
                      : "Générer le brouillon via Rodium.AI"}
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Notes terrain complémentaires (facultatif)</Label>
                <Textarea
                  rows={2}
                  value={eventNotes}
                  onChange={(e) => setEventNotes(e.target.value)}
                  placeholder="Ajoutez des faits observés (ex : interventions remarquables, points logistiques)..."
                />
              </div>

              {eventAiMessage && (
                <Alert
                  className={
                    eventAiState === "error"
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-cyan-300 bg-cyan-50 text-[#082B59]"
                  }
                >
                  <AlertDescription className="text-xs">
                    {eventAiMessage}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <Label>Contenu éditable (validation humaine requise)</Label>
                <Textarea
                  rows={12}
                  value={eventDraft}
                  onChange={(e) => setEventDraft(e.target.value)}
                  placeholder="Le brouillon généré apparaîtra ici. Vous pouvez le modifier librement avant de l'enregistrer sur la fiche de l'événement."
                  className="font-mono text-xs"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleValidateAndSaveDraft}
                  disabled={savingDraft || !eventDraft.trim()}
                  className="bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  <Check className="mr-1.5 h-4 w-4" />
                  {savingDraft
                    ? "Enregistrement..."
                    : "Valider et enregistrer sur l'événement"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet C : Analyse d'impact IA */}
        <TabsContent value="impact">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#00A8B8]" />
                  Analyse d&apos;impact stratégique
                </CardTitle>
                <CardDescription>
                  Analyse les tendances réelles, communautés les plus actives, domaines représentés et pistes d&apos;amélioration sur {periodDays} jours.
                </CardDescription>
              </div>
              <Button
                onClick={handleRunImpact}
                disabled={impactState === "loading"}
                className="bg-[#082B59] hover:bg-[#164E8A] text-white"
              >
                <Sparkles className="mr-1.5 h-4 w-4 text-[#00C6D7]" />
                {impactState === "loading" ? "Analyse..." : "Lancer l'analyse"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {impactError && (
                <Alert className="border-amber-300 bg-amber-50 text-amber-900">
                  <AlertDescription className="text-xs">{impactError}</AlertDescription>
                </Alert>
              )}
              {impactOutput ? (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {impactOutput}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-300 py-12 text-center text-xs text-slate-500">
                  Cliquez sur « Lancer l&apos;analyse » pour interroger Rodium.AI sur les données réelles de la période sélectionnée.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet D : Alertes intelligentes déterministes */}
        <TabsContent value="alerts">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Alertes intelligentes déterministes ({smartAlerts.length})
              </CardTitle>
              <CardDescription>
                Calculées strictement par des règles métier côté serveur (fiabilité 100 % indépendante de la disponibilité de l&apos;IA).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {smartAlerts.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucune anomalie ou échéance critique détectée.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {smartAlerts.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge
                            className={
                              a.severity === "CRITICAL"
                                ? "bg-red-100 text-red-700 hover:bg-red-100"
                                : a.severity === "WARNING"
                                  ? "bg-amber-100 text-amber-800 hover:bg-amber-100"
                                  : "bg-sky-100 text-sky-800 hover:bg-sky-100"
                            }
                          >
                            {a.severity}
                          </Badge>
                          <span className="text-sm font-semibold text-[#082B59]">
                            {a.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{a.description}</p>
                      </div>
                      <Link href={a.resourceUrl}>
                        <Button size="sm" variant="outline">
                          Traiter
                          <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Onglet E : Historique des analyses */}
        <TabsContent value="history">
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
                <History className="h-4 w-4 text-[#00A8B8]" />
                Journal des appels Rodium.AI
              </CardTitle>
            </CardHeader>
            <CardContent>
              {dbHistory.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucune requête IA enregistrée pour le moment.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dbHistory.map((h) => (
                    <div
                      key={h.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">
                          {h.promptSummary}
                        </div>
                        <div className="text-slate-500">
                          {h.type} · Modèle : {h.modelUsed} · {h.createdAt.slice(0, 16).replace("T", " ")} UTC
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={
                          h.status === "COMPLETED"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }
                      >
                        {h.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
