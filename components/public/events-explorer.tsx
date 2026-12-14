"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PublicEventCard, type EventCardData } from "@/components/public/event-card";
import { ACTIVITY_TYPES } from "@/lib/events/constants";

type CommunityOpt = { id: string; name: string };
type RoomOpt = { id: string; name: string; venueName: string };

export function EventsExplorer({
  initialEvents,
  communities,
  rooms,
}: {
  initialEvents: EventCardData[];
  communities: CommunityOpt[];
  rooms: RoomOpt[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [when, setWhen] = useState(searchParams.get("when") ?? "upcoming");
  const [eventType, setEventType] = useState(searchParams.get("eventType") ?? "all");
  const [communityId, setCommunityId] = useState(
    searchParams.get("communityId") ?? "all",
  );
  const [roomId, setRoomId] = useState(searchParams.get("roomId") ?? "all");

  function applyFilters(e?: React.FormEvent) {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (when && when !== "all") params.set("when", when);
    if (eventType !== "all") params.set("eventType", eventType);
    if (communityId !== "all") params.set("communityId", communityId);
    if (roomId !== "all") params.set("roomId", roomId);
    router.push(`/evenements?${params.toString()}`);
  }

  const empty = initialEvents.length === 0;

  return (
    <div className="space-y-8">
      <form
        onSubmit={applyFilters}
        className="grid gap-3 border border-[#D8E0EA] bg-[#F3F6FA] p-4 md:grid-cols-6"
      >
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher…"
          className="md:col-span-2 rounded-[6px] bg-white"
        />
        <Select value={when} onValueChange={setWhen}>
          <SelectTrigger className="w-full rounded-[6px] bg-white">
            <SelectValue placeholder="Période" />
          </SelectTrigger>
          <SelectContent className="min-w-[14rem]">
            <SelectItem value="upcoming">À venir</SelectItem>
            <SelectItem value="ongoing">En cours</SelectItem>
            <SelectItem value="past">Passés</SelectItem>
            <SelectItem value="all">Tous</SelectItem>
          </SelectContent>
        </Select>
        <Select value={eventType} onValueChange={setEventType}>
          <SelectTrigger className="w-full rounded-[6px] bg-white">
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent className="min-w-[18rem]">
            <SelectItem value="all">Tous les types</SelectItem>
            {ACTIVITY_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={communityId} onValueChange={setCommunityId}>
          <SelectTrigger className="w-full rounded-[6px] bg-white">
            <SelectValue placeholder="Communauté" />
          </SelectTrigger>
          <SelectContent className="min-w-[22rem]">
            <SelectItem value="all">Toutes les communautés</SelectItem>
            {communities.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={roomId} onValueChange={setRoomId}>
          <SelectTrigger className="w-full rounded-[6px] bg-white">
            <SelectValue placeholder="Salle" />
          </SelectTrigger>
          <SelectContent className="min-w-[24rem]">
            <SelectItem value="all">Toutes les salles</SelectItem>
            {rooms.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {r.name} · {r.venueName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="submit"
          className="md:col-span-6 lg:col-span-1 bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
        >
          Filtrer
        </Button>
      </form>

      {empty ? (
        <p className="text-sm text-[#64748B] border border-dashed border-[#D8E0EA] p-8 text-center">
          Aucun événement ne correspond à ces critères pour le moment.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {initialEvents.map((event) => (
            <PublicEventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
