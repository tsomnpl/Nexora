"use client";

import React, { useState, useEffect, useCallback } from "react";
import { ShieldCheck } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface UserRow {
  id: string;
  clerkUserId: string;
  fullName: string;
  email: string;
  role: "ADMIN_INSTITUT" | "RESPONSABLE_COMMUNAUTE" | "VISITEUR";
  communityId: string | null;
  community: { id: string; name: string } | null;
  isActive: boolean;
  createdAt: string;
}

export function UsersClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [communities, setCommunities] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
      setCommunities(data.communities ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/users")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setUsers(data.users ?? []);
        setCommunities(data.communities ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const load = fetchUsers;

  async function updateUser(
    user: UserRow,
    patch: Partial<{
      role: UserRow["role"];
      communityId: string | null;
      isActive: boolean;
    }>,
  ) {
    setSavingId(user.id);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          role: patch.role ?? user.role,
          communityId:
            patch.communityId !== undefined ? patch.communityId : user.communityId,
          isActive: patch.isActive !== undefined ? patch.isActive : user.isActive,
        }),
      });
      if (res.ok) await load();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
          Gestion des utilisateurs & rôles (RBAC)
        </h1>
        <p className="text-sm text-[#64748B]">
          Les identités Clerk sont synchronisées avec PostgreSQL. Tous les droits d&apos;accès sont vérifiés côté serveur.
        </p>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader>
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00A8B8]" />
            Comptes synchronisés ({users.length})
          </CardTitle>
          <CardDescription>
            ADMIN_INSTITUT uniquement pour les emails de{" "}
            <code className="text-xs">NEXORA_ADMIN_EMAILS</code>. Sinon
            RESPONSABLE_COMMUNAUTE (communauté obligatoire) ou VISITEUR.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-[#F8FAFC]">
              <TableRow>
                <TableHead>Utilisateur</TableHead>
                <TableHead>ID Clerk / Synchronisation</TableHead>
                <TableHead>Rôle serveur</TableHead>
                <TableHead>Communauté rattachée</TableHead>
                <TableHead className="text-right">Actif</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-slate-500">
                    Chargement...
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="font-semibold text-sm text-[#082B59]">
                        {u.fullName}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">
                      {u.clerkUserId}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={u.role}
                        disabled={savingId === u.id}
                        onValueChange={(v) =>
                          updateUser(u, { role: v as UserRow["role"] })
                        }
                      >
                        <SelectTrigger className="w-[210px] h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ADMIN_INSTITUT">
                            ADMIN_INSTITUT
                          </SelectItem>
                          <SelectItem value="RESPONSABLE_COMMUNAUTE">
                            RESPONSABLE_COMMUNAUTE
                          </SelectItem>
                          <SelectItem value="VISITEUR">VISITEUR</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {u.role === "RESPONSABLE_COMMUNAUTE" ? (
                        <Select
                          value={u.communityId ?? "none"}
                          disabled={savingId === u.id}
                          onValueChange={(v) =>
                            updateUser(u, {
                              communityId: v === "none" ? null : v,
                            })
                          }
                        >
                          <SelectTrigger className="w-[210px] h-8 text-xs">
                            <SelectValue placeholder="Choisir une communauté" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Aucune communauté</SelectItem>
                            {communities.map((c) => (
                              <SelectItem key={c.id} value={c.id}>
                                {c.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="outline" className="text-[11px] text-slate-500">
                          {u.role === "ADMIN_INSTITUT"
                            ? "Accès transversal"
                            : "Portail public"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch
                        checked={u.isActive}
                        disabled={savingId === u.id}
                        onCheckedChange={(v) => updateUser(u, { isActive: v })}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
