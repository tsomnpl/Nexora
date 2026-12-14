"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Edit3,
  FileCheck2,
  Globe,
  Mail,
  MapPin,
  Phone,
  Users,
  ShieldCheck,
  History,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface CommunityDetail {
  id: string;
  name: string;
  description: string;
  domain: string;
  email: string;
  phone: string | null;
  website: string | null;
  location: string;
  responsibleName: string;
  responsibleEmail: string;
  status: string;
  isPublic: boolean;
  isDemo: boolean;
  joinedAt: string;
  events: {
    id: string;
    title: string;
    eventType: string;
    startDate: string;
    status: string;
    participantCount: number;
    location: string;
  }[];
  conventions: {
    id: string;
    reference: string;
    title: string;
    status: string;
    startDate: string;
    endDate: string;
    isSharedWithCommunity: boolean;
    expiry: { alertLevel: string; alertLabel: string; daysRemaining: number };
    document: { id: string; title: string; fileName: string } | null;
  }[];
  documents: {
    id: string;
    title: string;
    fileName: string;
    mimeType: string;
    fileSize: number;
    createdAt: string;
  }[];
  stats: {
    totalEvents: number;
    completedEvents: number;
    upcomingEvents: number;
    cumulativeParticipants: number;
    averageParticipants: number;
  };
}

interface TimelineItemView {
  id: string;
  kind: string;
  title: string;
  description: string;
  occurredAt: string;
  href?: string | null;
}

interface AuditHistoryItem {
  id: string;
  action: string;
  actorEmail: string | null;
  actorRole: string | null;
  metadata: unknown;
  createdAt: string;
}

export function CommunityDetailClient({
  community: initialCommunity,
  isAdmin,
  timeline = [],
}: {
  community: CommunityDetail;
  isAdmin: boolean;
  timeline?: TimelineItemView[];
}) {
  const router = useRouter();
  const [community, setCommunity] = useState(initialCommunity);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [description, setDescription] = useState(community.description);
  const [phone, setPhone] = useState(community.phone ?? "");
  const [website, setWebsite] = useState(community.website ?? "");
  const [location, setLocation] = useState(community.location);
  const [responsibleName, setResponsibleName] = useState(community.responsibleName);
  const [responsibleEmail, setResponsibleEmail] = useState(community.responsibleEmail);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AuditHistoryItem[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/communities/${community.id}/history`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setHistory(data.history ?? []);
          setHistoryLoaded(true);
        }
      } catch {
        if (!cancelled) setHistoryLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [community.id]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: Record<string, unknown> = {
        description,
        phone: phone || null,
        website: website || null,
        location,
      };
      if (isAdmin) {
        payload.responsibleName = responsibleName;
        payload.responsibleEmail = responsibleEmail;
      }
      const res = await fetch(`/api/communities/${community.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Impossible de mettre à jour la fiche.");
        return;
      }
      setCommunity((prev) => ({
        ...prev,
        ...data.community,
      }));
      setEditOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadDocument(docId: string) {
    const res = await fetch(`/api/documents/${docId}/signed-url`, {
      method: "POST",
    });
    if (!res.ok) {
      alert("Téléchargement refusé ou document indisponible.");
      return;
    }
    const data = await res.json();
    window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/communities"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#164E8A] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Retour au registre
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#082B59]">{community.name}</h1>
            <Badge className="bg-[#082B59]/10 text-[#082B59]">{community.domain}</Badge>
            <Badge
              variant="outline"
              className={
                community.status === "ACTIVE"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }
            >
              {community.status === "ACTIVE"
                ? "En activité"
                : community.status === "INACTIVE"
                  ? "En veille"
                  : community.status}
            </Badge>
            {community.isDemo && (
              <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800">
                Données de démonstration
              </Badge>
            )}
          </div>
        </div>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
              <Edit3 className="mr-1.5 h-4 w-4" />
              Modifier la fiche
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="text-[#082B59]">
                Modifier les informations autorisées
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSave} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-2.5 text-xs text-red-700">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Localisation</Label>
                  <Input value={location} onChange={(e) => setLocation(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Téléphone</Label>
                  <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Site web</Label>
                <Input value={website} onChange={(e) => setWebsite(e.target.value)} />
              </div>
              {isAdmin && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Responsable principal</Label>
                    <Input
                      value={responsibleName}
                      onChange={(e) => setResponsibleName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email du responsable</Label>
                    <Input
                      type="email"
                      value={responsibleEmail}
                      onChange={(e) => setResponsibleEmail(e.target.value)}
                    />
                  </div>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                  Annuler
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                >
                  {saving ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* 5 Onglets requis */}
      <Tabs defaultValue="general" className="space-y-4">
        <TabsList className="bg-white border border-slate-200 flex-wrap h-auto">
          <TabsTrigger value="general">Vue générale</TabsTrigger>
          <TabsTrigger value="events">
            Événements ({community.events.length})
          </TabsTrigger>
          <TabsTrigger value="conventions">
            Conventions autorisées ({community.conventions.length})
          </TabsTrigger>
          <TabsTrigger value="stats">Statistiques</TabsTrigger>
          <TabsTrigger value="timeline">
            Chronologie ({timeline.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="mr-1 h-3.5 w-3.5" />
            Journal ({historyLoaded ? history.length : "…"})
          </TabsTrigger>
          <TabsTrigger value="documents">
            Documents ({community.documents.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2 border-slate-200">
              <CardHeader>
                <CardTitle className="text-base text-[#082B59]">
                  Présentation & mission
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-slate-700 leading-relaxed">
                <p>{community.description}</p>
                <div className="grid gap-3 sm:grid-cols-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <MapPin className="h-4 w-4 text-[#00A8B8]" />
                    <span>{community.location}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Mail className="h-4 w-4 text-[#00A8B8]" />
                    <span>{community.email}</span>
                  </div>
                  {community.phone && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="h-4 w-4 text-[#00A8B8]" />
                      <span>{community.phone}</span>
                    </div>
                  )}
                  {community.website && /^https?:\/\//i.test(community.website) && (
                    <div className="flex items-center gap-2 text-slate-600">
                      <Globe className="h-4 w-4 text-[#00A8B8]" />
                      <a
                        href={community.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#164E8A] hover:underline truncate"
                      >
                        {community.website}
                      </a>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200">
              <CardHeader>
                <CardTitle className="text-base text-[#082B59]">
                  Gouvernance & contact
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <div className="text-xs text-slate-500">Responsable principal</div>
                  <div className="font-semibold text-slate-900">
                    {community.responsibleName}
                  </div>
                  <div className="text-xs text-slate-600">
                    {community.responsibleEmail}
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <div className="text-xs text-slate-500">Date d&apos;intégration</div>
                  <div className="font-medium text-slate-800">
                    {community.joinedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-3">
                  <div className="text-xs text-slate-500">Visibilité portail public</div>
                  <div className="font-medium text-slate-800">
                    {community.isPublic ? "Publiée" : "Interne uniquement"}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="events">
          <Card className="border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base text-[#082B59]">
                  Historique des événements
                </CardTitle>
                <CardDescription>
                  Activités réalisées, validées et proposées par cette communauté.
                </CardDescription>
              </div>
              <Link href="/events">
                <Button size="sm" variant="outline">
                  Gérer les événements
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {community.events.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucun événement enregistré pour cette communauté.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {community.events.map((evt) => (
                    <div
                      key={evt.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="font-semibold text-sm text-[#082B59]">
                          {evt.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {evt.startDate.slice(0, 10)} · {evt.eventType} · {evt.location}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-medium text-slate-700">
                          {evt.participantCount} participants
                        </span>
                        <Badge variant="outline">{evt.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="conventions">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#00A8B8]" />
                Conventions autorisées
              </CardTitle>
              <CardDescription>
                {isAdmin
                  ? "Vue administrateur complète sur l'ensemble des conventions de cette communauté."
                  : "Seules les conventions explicitement partagées par l'Institut sont visibles ici."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {community.conventions.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucune convention autorisée à afficher.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {community.conventions.map((conv) => (
                    <div
                      key={conv.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#164E8A]">
                            {conv.reference}
                          </span>
                          <span className="font-semibold text-sm text-slate-900">
                            {conv.title}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500">
                          Du {conv.startDate.slice(0, 10)} au {conv.endDate.slice(0, 10)} ·{" "}
                          {conv.expiry.alertLabel}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{conv.status}</Badge>
                        {conv.document && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDownloadDocument(conv.document!.id)}
                          >
                            <Download className="mr-1.5 h-3.5 w-3.5" />
                            Document
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-slate-500">
                  Total événements
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="text-3xl font-bold text-[#082B59]">
                  {community.stats.totalEvents}
                </span>
                <CalendarDays className="h-5 w-5 text-[#00C6D7]" />
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-slate-500">
                  Événements réalisés
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="text-3xl font-bold text-[#082B59]">
                  {community.stats.completedEvents}
                </span>
                <FileCheck2 className="h-5 w-5 text-[#00C6D7]" />
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-slate-500">
                  Participations cumulées
                </CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <span className="text-3xl font-bold text-[#082B59]">
                  {community.stats.cumulativeParticipants}
                </span>
                <Users className="h-5 w-5 text-[#00C6D7]" />
              </CardContent>
            </Card>
            <Card className="border-slate-200">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-slate-500">
                  Moyenne / événement
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold text-[#082B59]">
                  {community.stats.averageParticipants}
                </span>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59]">
                Journal d&apos;administration
              </CardTitle>
              <CardDescription>
                Actions auditables sur cette communauté (création, modifications,
                veille, archive, purge).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!historyLoaded ? (
                <p className="text-sm text-slate-500">Chargement…</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Aucune entrée d&apos;audit pour cette communauté.
                </p>
              ) : (
                history.map((entry) => (
                  <div
                    key={entry.id}
                    className="border border-slate-100 bg-[#F8FAFC] px-3 py-2 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#082B59]">
                        {entry.action}
                      </span>
                      <span className="text-xs text-slate-500">
                        {new Date(entry.createdAt).toLocaleString("fr-FR")}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {entry.actorEmail ?? "acteur inconnu"}
                      {entry.actorRole ? ` · ${entry.actorRole}` : ""}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="timeline">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59]">
                Chronologie des collaborations
              </CardTitle>
              <CardDescription>
                Jalons issus des enregistrements PostgreSQL autorisés pour votre
                rôle (intégration, conventions partagées, événements, comptes
                rendus validés).
              </CardDescription>
            </CardHeader>
            <CardContent>
              {timeline.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucun jalon documenté pour le moment.
                </p>
              ) : (
                <ol className="relative ml-2 space-y-0 border-l border-[#D8E0EA]">
                  {timeline.map((item) => (
                    <li key={item.id} className="relative pb-5 pl-6 last:pb-0">
                      <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 bg-[#00C6D7]" />
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#164E8A]">
                        {item.title}
                      </div>
                      <div className="text-xs tabular-nums text-[#64748B]">
                        {item.occurredAt.slice(0, 10)}
                      </div>
                      <p className="text-sm font-semibold text-[#082B59]">
                        {item.description}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-base text-[#082B59]">
                Documents privés autorisés
              </CardTitle>
              <CardDescription>
                Chaque téléchargement génère un lien signé valable 5 minutes après vérification des permissions serveur.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {community.documents.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Aucun document autorisé pour cette communauté.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {community.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div>
                        <div className="font-semibold text-sm text-slate-900">
                          {doc.title}
                        </div>
                        <div className="text-xs text-slate-500">
                          {doc.fileName} · {(doc.fileSize / 1024).toFixed(1)} Ko
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownloadDocument(doc.id)}
                      >
                        <Download className="mr-1.5 h-3.5 w-3.5" />
                        Télécharger (signé)
                      </Button>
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
