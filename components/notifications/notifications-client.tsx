"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  resourceUrl: string | null;
  isRead: boolean;
  createdAt: string;
  community: { name: string } | null;
}

export function NotificationsClient() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setItems(data.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setItems(data.notifications ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function markRead(id?: string) {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAll: true }),
    });
    await load();
  }

  const visible = filter === "unread" ? items.filter((n) => !n.isRead) : items;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#082B59]">
            Centre de notifications
          </h1>
          <p className="text-sm text-[#64748B]">
            Suivez les propositions d&apos;événements, échéances conventionnelles, comptes rendus et rapports.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={filter === "all" ? "default" : "outline"}
            onClick={() => setFilter("all")}
            className={filter === "all" ? "bg-[#082B59] text-white" : ""}
          >
            Toutes ({items.length})
          </Button>
          <Button
            size="sm"
            variant={filter === "unread" ? "default" : "outline"}
            onClick={() => setFilter("unread")}
            className={filter === "unread" ? "bg-[#082B59] text-white" : ""}
          >
            Non lues ({items.filter((i) => !i.isRead).length})
          </Button>
          <Button size="sm" variant="outline" onClick={() => markRead()}>
            <CheckCheck className="mr-1.5 h-4 w-4" />
            Tout marquer comme lu
          </Button>
        </div>
      </div>

      <Card className="border-slate-200 shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-[#082B59] flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#00A8B8]" />
            Historique des alertes
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Chargement...</p>
          ) : visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Aucune notification à afficher.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {visible.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-2 rounded-lg ${
                    !n.isRead ? "bg-cyan-50/40" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-[#00C6D7]" />
                      )}
                      <Badge variant="outline" className="text-[10px]">
                        {n.category}
                      </Badge>
                      <span className="text-sm font-semibold text-[#082B59]">
                        {n.title}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{n.message}</p>
                    <div className="text-[11px] text-slate-400">
                      {n.createdAt.slice(0, 16).replace("T", " ")} GMT
                      {n.community ? ` · ${n.community.name}` : ""}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!n.isRead && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markRead(n.id)}
                        className="text-xs"
                      >
                        Marquer lu
                      </Button>
                    )}
                    {n.resourceUrl && (
                      <Link href={n.resourceUrl}>
                        <Button size="sm" variant="outline" className="text-xs">
                          Ouvrir
                          <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
