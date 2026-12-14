"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatPublicDateFr } from "@/lib/public/format";

export type PublicEventTableRow = {
  id: string;
  title: string;
  eventType: string;
  location: string;
  startDate: string;
  participantCount: number;
  status: "APPROVED" | "COMPLETED";
  hasPublicReport: boolean;
  isDemo: boolean;
  community: { id: string; name: string; domain: string };
};

type PeriodFilter = "all" | "upcoming" | "completed" | "90d" | "180d";

export function PublicEventsTable({
  events,
}: {
  events: PublicEventTableRow[];
}) {
  const [communityId, setCommunityId] = useState("all");
  const [eventType, setEventType] = useState("all");
  const [period, setPeriod] = useState<PeriodFilter>("all");
  const now = useMemo(() => new Date(), []);

  const communities = useMemo(() => {
    const map = new Map<string, string>();
    for (const event of events) {
      map.set(event.community.id, event.community.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1], "fr"));
  }, [events]);

  const types = useMemo(() => {
    return Array.from(new Set(events.map((e) => e.eventType))).sort((a, b) =>
      a.localeCompare(b, "fr"),
    );
  }, [events]);

  const filtered = useMemo(() => {
    return events.filter((event) => {
      if (communityId !== "all" && event.community.id !== communityId) {
        return false;
      }
      if (eventType !== "all" && event.eventType !== eventType) {
        return false;
      }
      const start = new Date(event.startDate);
      if (period === "upcoming") {
        return event.status === "APPROVED" && start >= now;
      }
      if (period === "completed") {
        return event.status === "COMPLETED";
      }
      if (period === "90d") {
        const min = new Date(now);
        min.setUTCDate(min.getUTCDate() - 90);
        return start >= min && start <= now;
      }
      if (period === "180d") {
        const min = new Date(now);
        min.setUTCDate(min.getUTCDate() - 180);
        return start >= min && start <= now;
      }
      return true;
    });
  }, [events, communityId, eventType, period, now]);

  const selectClass =
    "h-9 rounded-[6px] border border-[#D8E0EA] bg-white px-3 text-xs text-[#082B59] outline-none focus:border-[#082B59]";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3 items-end">
        <label className="space-y-1 text-xs text-[#64748B]">
          <span className="block font-semibold uppercase tracking-[0.06em]">
            Communauté
          </span>
          <select
            className={selectClass}
            value={communityId}
            onChange={(e) => setCommunityId(e.target.value)}
          >
            <option value="all">Toutes</option>
            {communities.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs text-[#64748B]">
          <span className="block font-semibold uppercase tracking-[0.06em]">
            Type
          </span>
          <select
            className={selectClass}
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
          >
            <option value="all">Tous</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs text-[#64748B]">
          <span className="block font-semibold uppercase tracking-[0.06em]">
            Période
          </span>
          <select
            className={selectClass}
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
          >
            <option value="all">Tous les événements listés</option>
            <option value="upcoming">À venir</option>
            <option value="completed">Réalisés</option>
            <option value="90d">90 derniers jours</option>
            <option value="180d">180 derniers jours</option>
          </select>
        </label>

        <p className="text-[11px] text-[#64748B] pb-1">
          {filtered.length} / {events.length} dans la liste récente
        </p>
      </div>

      <div className="rounded-[8px] border border-[#D8E0EA] bg-white overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-[#082B59] bg-[#F3F6FA]/70">
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Date
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Événement
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Communauté
              </th>
              <th className="px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Type
              </th>
              <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Statut
              </th>
              <th className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.08em] text-[#082B59]">
                Détail
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-8 text-sm text-[#64748B] text-center"
                >
                  Aucun événement ne correspond aux filtres sélectionnés.
                </td>
              </tr>
            ) : (
              filtered.map((evt) => (
                <tr
                  key={evt.id}
                  className="hover:bg-[#F3F6FA]/60 transition-colors"
                >
                  <td className="px-4 py-3.5 text-xs text-[#64748B] whitespace-nowrap tabular-nums">
                    {formatPublicDateFr(evt.startDate)}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="font-semibold text-[#082B59]">{evt.title}</div>
                    <div className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                      {evt.location}
                      {evt.hasPublicReport ? " · Compte rendu public" : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                    {evt.community.name}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-medium uppercase tracking-[0.04em] text-[#164E8A] whitespace-nowrap">
                    {evt.eventType}
                  </td>
                  <td className="px-4 py-3.5 text-right whitespace-nowrap">
                    {evt.status === "COMPLETED" ? (
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#082B59] tabular-nums">
                        <span className="h-2 w-2 bg-emerald-600" />
                        Réalisé · {evt.participantCount} participations
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#164E8A]">
                        <span className="h-2 w-2 bg-[#00C6D7]" />
                        À venir
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Link href={`/public/events/${evt.id}`}>
                      <Button variant="ghost" size="sm" className="text-[#082B59]">
                        Voir
                        <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
