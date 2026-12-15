"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  Archive,
  ExternalLink,
  MapPin,
  Users,
  CalendarDays,
  FileCheck2,
  ChevronLeft,
  ChevronRight,
  Lock,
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
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { CommunityApprovalActions } from "@/components/admin/community-approval-actions";

const communityFormSchema = z.object({
  name: z.string().min(2, "Nom requis (2 caractères min.)"),
  domain: z.string().min(2, "Domaine requis"),
  description: z.string().min(10, "Description requise (10 caractères min.)"),
  email: z.string().email("Email invalide"),
  phone: z.string().optional(),
  website: z.string().optional(),
  location: z.string().min(2, "Localisation requise"),
  responsibleName: z.string().min(2, "Nom du responsable requis"),
  responsibleEmail: z.string().email("Email du responsable invalide"),
  status: z.enum(["EN_ATTENTE", "APPROUVEE", "REFUSEE", "ARCHIVEE"]),
  isPublic: z.boolean(),
});

type CommunityFormValues = z.infer<typeof communityFormSchema>;

interface CommunityListItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  domain: string;
  location: string;
  responsibleName: string;
  responsibleEmail: string | null;
  status: "EN_ATTENTE" | "APPROUVEE" | "REFUSEE" | "ARCHIVEE";
  isPublic: boolean;
  isDemo: boolean;
  eventsCount: number;
  completedEventsCount: number;
  cumulativeParticipants: number;
  conventionsCount: number;
}

export function CommunitiesClient({ isAdmin }: { isAdmin: boolean }) {
  const [items, setItems] = useState<CommunityListItem[]>([]);
  const [domains, setDomains] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [domainFilter, setDomainFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const form = useForm<CommunityFormValues>({
    resolver: zodResolver(communityFormSchema),
    defaultValues: {
      name: "",
      domain: "Développement Web & Mobile",
      description: "",
      email: "",
      phone: "",
      website: "",
      location: "Lomé, Togo",
      responsibleName: "",
      responsibleEmail: "",
      status: "APPROUVEE",
      isPublic: true,
    },
  });

  const loadCommunities = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: "9",
        sortBy,
      });
      if (search.trim()) qs.set("search", search.trim());
      if (statusFilter !== "all") qs.set("status", statusFilter);
      if (domainFilter !== "all") qs.set("domain", domainFilter);

      const res = await fetch(`/api/communities?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.communities);
        setDomains(data.domains ?? []);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, domainFilter, sortBy]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadCommunities();
    }, 180);
    return () => clearTimeout(t);
  }, [loadCommunities]);

  async function onSubmit(values: CommunityFormValues) {
    setSubmitError(null);
    const res = await fetch("/api/communities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const data = await res.json();
    if (!res.ok) {
      setSubmitError(data.error ?? "Impossible de créer la communauté.");
      return;
    }
    form.reset();
    setCreateOpen(false);
    await loadCommunities();
  }

  async function handleArchive(id: string, name: string) {
    if (
      !confirm(
        `Archiver la communauté « ${name} » ?\n\nElle ne sera plus visible publiquement. L’historique (événements, conventions) reste consultable par les administrateurs.`,
      )
    ) {
      return;
    }
    setActionNotice(null);
    const res = await fetch(`/api/communities/${id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error ?? "Archivage impossible.");
      return;
    }
    setActionNotice(`Communauté « ${name} » archivée. Historique conservé.`);
    await loadCommunities();
  }

  async function handleDeactivate(id: string, name: string) {
    if (
      !confirm(
        `Désactiver « ${name} » ?\n\nStatut ARCHIVEE (réversible via réactivation). La communauté n’apparaîtra plus comme active.`,
      )
    ) {
      return;
    }
    setActionNotice(null);
    const res = await fetch(`/api/communities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "ARCHIVEE", isPublic: false }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error ?? "Désactivation impossible.");
      return;
    }
    setActionNotice(`Communauté « ${name} » désactivée.`);
    await loadCommunities();
  }

  async function handleReactivate(id: string, name: string) {
    if (!confirm(`Réactiver « ${name} » ?`)) return;
    setActionNotice(null);
    const res = await fetch(`/api/communities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "APPROUVEE", isPublic: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error ?? "Réactivation impossible.");
      return;
    }
    setActionNotice(`Communauté « ${name} » réactivée.`);
    await loadCommunities();
  }

  async function handleHardDelete(id: string, name: string) {
    if (
      !confirm(
        `Suppression DÉFINITIVE de « ${name} » ?\n\nUniquement si aucun événement, convention, document ou compte lié. Sinon archivez pour conserver l’historique.`,
      )
    ) {
      return;
    }
    setActionNotice(null);
    const res = await fetch(`/api/communities/${id}?mode=hard`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      alert(data.error ?? "Suppression impossible.");
      return;
    }
    setActionNotice(`Communauté « ${name} » supprimée définitivement.`);
    await loadCommunities();
  }

  return (
    <div className="space-y-6">
      {actionNotice ? (
        <div className="rounded-[6px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {actionNotice}
        </div>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            {isAdmin ? "Registre des communautés" : "Ma communauté"}
          </h1>
          <p className="text-sm text-[#64748B]">
            {isAdmin
              ? "Gérez l'annuaire des communautés technologiques partenaires, leurs responsables et leurs indicateurs."
              : "Consultez et mettez à jour la fiche officielle de votre communauté."}
          </p>
        </div>

        {isAdmin && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-[#082B59] hover:bg-[#164E8A] text-white">
                <Plus className="mr-1.5 h-4 w-4" />
                Nouvelle communauté
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-[#082B59]">
                  Enregistrer une communauté technologique
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                {submitError && (
                  <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                    {submitError}
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Nom de la communauté *</Label>
                    <Input id="name" placeholder="Ex : GDG Lomé" {...form.register("name")} />
                    {form.formState.errors.name && (
                      <p className="text-xs text-red-600">{form.formState.errors.name.message}</p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="domain">Domaine technologique *</Label>
                    <Input
                      id="domain"
                      placeholder="Ex : Intelligence Artificielle"
                      {...form.register("domain")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    rows={3}
                    placeholder="Mission, activités principales et public visé..."
                    {...form.register("description")}
                  />
                  {form.formState.errors.description && (
                    <p className="text-xs text-red-600">
                      {form.formState.errors.description.message}
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email officiel *</Label>
                    <Input id="email" type="email" {...form.register("email")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Téléphone</Label>
                    <Input id="phone" placeholder="+228 ..." {...form.register("phone")} />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="responsibleName">Responsable principal *</Label>
                    <Input id="responsibleName" {...form.register("responsibleName")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="responsibleEmail">Email du responsable *</Label>
                    <Input
                      id="responsibleEmail"
                      type="email"
                      {...form.register("responsibleEmail")}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="location">Localisation *</Label>
                    <Input id="location" {...form.register("location")} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="website">Site web (https://...)</Label>
                    <Input id="website" placeholder="https://..." {...form.register("website")} />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900">
                      Publier sur le portail public
                    </div>
                    <div className="text-xs text-slate-500">
                      Seules les informations générales sont visibles publiquement.
                    </div>
                  </div>
                  <Switch
                    checked={form.watch("isPublic")}
                    onCheckedChange={(v) => form.setValue("isPublic", v)}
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
                    disabled={form.formState.isSubmitting}
                    className="bg-[#082B59] hover:bg-[#164E8A] text-white"
                  >
                    {form.formState.isSubmitting ? "Enregistrement..." : "Créer la communauté"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Barre de recherche & filtres */}
      {isAdmin && (
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-5">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Rechercher par nom, domaine, responsable, quartier..."
                  className="pl-9"
                />
              </div>

              <div className="md:col-span-3">
                <Select
                  value={domainFilter}
                  onValueChange={(v) => {
                    setDomainFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Domaine" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les domaines</SelectItem>
                    {domains.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select
                  value={statusFilter}
                  onValueChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous statuts</SelectItem>
                    <SelectItem value="APPROUVEE">Approuvées</SelectItem>
                    <SelectItem value="EN_ATTENTE">En attente</SelectItem>
                    <SelectItem value="REFUSEE">Refusées</SelectItem>
                    <SelectItem value="ARCHIVEE">Archivées</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue placeholder="Tri" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="name">Nom (A-Z)</SelectItem>
                    <SelectItem value="domain">Domaine</SelectItem>
                    <SelectItem value="recent">Plus récentes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Liste des communautés */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card className="border-dashed border-slate-300">
          <CardContent className="py-12 text-center text-sm text-slate-500">
            Aucune communauté ne correspond aux filtres sélectionnés.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((comm) => (
            <Card
              key={comm.id}
              className="border-slate-200 hover:border-[#00C6D7] transition-all shadow-sm flex flex-col"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-[#082B59]/10 text-[#082B59] hover:bg-[#082B59]/15">
                    {comm.domain}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    {comm.isDemo && (
                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50 text-amber-800 text-[10px]"
                      >
                        Démo
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={
                        comm.status === "APPROUVEE"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : comm.status === "ARCHIVEE"
                            ? "border-slate-300 bg-slate-100 text-slate-600"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                      }
                    >
                      {comm.status === "APPROUVEE"
                        ? "Approuvée"
                        : comm.status === "ARCHIVEE"
                          ? "Archivée"
                          : comm.status === "REFUSEE"
                            ? "Refusée"
                            : "En attente"}
                    </Badge>
                  </div>
                </div>
                <CardTitle className="pt-2 text-lg text-[#082B59]">
                  <Link
                    href={`/communities/${comm.id}`}
                    className="hover:text-[#00A8B8] transition-colors"
                  >
                    {comm.name}
                  </Link>
                </CardTitle>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-[#00A8B8]" />
                  <span>{comm.location}</span>
                </div>
              </CardHeader>

              <CardContent className="flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {comm.description}
                  </p>
                  <div className="text-xs text-slate-500">
                    Responsable :{" "}
                    <span className="font-medium text-slate-800">
                      {comm.responsibleName}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {isAdmin && comm.status === "EN_ATTENTE" ? (
                    <CommunityApprovalActions
                      communityId={comm.id}
                      status={comm.status}
                      onDone={() => void loadCommunities()}
                    />
                  ) : null}
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#F3F6FA] p-2.5 text-center">
                    <div>
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#082B59]">
                        <CalendarDays className="h-3 w-3 text-[#00A8B8]" />
                        {comm.eventsCount}
                      </div>
                      <div className="text-[10px] text-slate-500">Événements</div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#082B59]">
                        <Users className="h-3 w-3 text-[#00A8B8]" />
                        {comm.cumulativeParticipants}
                      </div>
                      <div className="text-[10px] text-slate-500">Participants</div>
                    </div>
                    <div>
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-[#082B59]">
                        <FileCheck2 className="h-3 w-3 text-[#00A8B8]" />
                        {comm.conventionsCount}
                      </div>
                      <div className="text-[10px] text-slate-500">Conventions</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Link href={`/communities/${comm.id}`} className="flex-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full border-[#082B59]/30 text-[#082B59] hover:bg-[#082B59] hover:text-white"
                      >
                        Consulter la fiche
                        <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </Link>
                    {isAdmin ? (
                      <div className="flex items-center gap-0.5">
                        {comm.status === "APPROUVEE" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleDeactivate(comm.id, comm.name)
                            }
                            title="Désactiver"
                            className="text-slate-400 hover:text-amber-700"
                          >
                            <Lock className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {comm.status === "ARCHIVEE" ||
                        comm.status === "REFUSEE" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              handleReactivate(comm.id, comm.name)
                            }
                            title="Réactiver"
                            className="text-xs text-[#082B59]"
                          >
                            Réactiver
                          </Button>
                        ) : null}
                        {comm.status !== "ARCHIVEE" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              handleArchive(comm.id, comm.name)
                            }
                            title="Archiver"
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handleHardDelete(comm.id, comm.name)
                          }
                          title="Supprimer définitivement (si aucune dépendance)"
                          className="text-xs text-red-700"
                        >
                          Suppr.
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            <ChevronLeft className="h-4 w-4 mr-1" />
            Précédent
          </Button>
          <span className="text-xs text-slate-600">
            Page {page} sur {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Suivant
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      )}
    </div>
  );
}
