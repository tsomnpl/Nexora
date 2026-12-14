"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ACTIVITY_TYPES } from "@/lib/events/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CommunityOpt = { id: string; name: string };
type RoomOpt = {
  id: string;
  name: string;
  venueId: string;
  venueName: string;
  venueAddress: string;
};

export function ProposeActivityForm({
  communities,
  rooms,
  defaultContactName,
  defaultContactEmail,
}: {
  communities: CommunityOpt[];
  rooms: RoomOpt[];
  defaultContactName: string;
  defaultContactEmail: string;
}) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<string>(ACTIVITY_TYPES[0]);
  const [communityId, setCommunityId] = useState(communities[0]?.id ?? "");
  const [roomId, setRoomId] = useState<string>("none");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [objectives, setObjectives] = useState("");
  const [program, setProgram] = useState("");
  const [participationConditions, setParticipationConditions] = useState("");
  const [capacity, setCapacity] = useState("");
  const [registrationDeadline, setRegistrationDeadline] = useState("");
  const [externalRegistrationUrl, setExternalRegistrationUrl] = useState("");
  const [posterUrl, setPosterUrl] = useState("");
  const [contactName, setContactName] = useState(defaultContactName);
  const [contactEmail, setContactEmail] = useState(defaultContactEmail);
  const [contactPhone, setContactPhone] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!communityId) {
      setError("Choisissez une communauté organisatrice.");
      return;
    }
    setSending(true);
    setError(null);

    const room = rooms.find((r) => r.id === roomId);
    const location = room
      ? `${room.venueName} — ${room.name}`
      : "Lomé, Togo";

    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          communityId,
          eventType,
          location,
          roomId: room ? room.id : null,
          venueId: room ? room.venueId : null,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          objectives: objectives || "À préciser",
          program: program || null,
          participationConditions: participationConditions || null,
          capacity: capacity ? Number(capacity) : null,
          registrationDeadline: registrationDeadline
            ? new Date(registrationDeadline).toISOString()
            : null,
          externalRegistrationUrl: externalRegistrationUrl || null,
          posterUrl: posterUrl || null,
          contactName,
          contactEmail,
          contactPhone: contactPhone || null,
          status: "PROPOSE",
          visibility: "PUBLIC",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Soumission impossible.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="border border-[#D8E0EA] bg-[#F3F6FA] p-6 space-y-3">
        <h2 className="font-bold text-[#082B59]">Proposition transmise</h2>
        <p className="text-sm text-[#475569] leading-relaxed">
          Votre proposition a bien été transmise. Elle sera examinée par
          l&apos;équipe de NEXORA avant publication. Elle n&apos;apparaît pas
          encore sur le portail public.
        </p>
        <Button
          className="bg-[#082B59] text-white rounded-[6px]"
          onClick={() => router.push("/dashboard")}
        >
          Voir mon espace
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 border border-[#D8E0EA] p-6">
      <Input
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Titre de l'activité *"
        className="rounded-[6px]"
      />
      <Textarea
        required
        rows={5}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description complète *"
        className="rounded-[6px]"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select value={eventType} onValueChange={setEventType}>
          <SelectTrigger className="w-full rounded-[6px]">
            <SelectValue placeholder="Type *" />
          </SelectTrigger>
          <SelectContent className="min-w-[18rem]">
            {ACTIVITY_TYPES.map((t) => (
              <SelectItem key={t} value={t}>
                {t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={communityId} onValueChange={setCommunityId}>
          <SelectTrigger className="w-full rounded-[6px]">
            <SelectValue placeholder="Communauté *" />
          </SelectTrigger>
          <SelectContent className="min-w-[22rem]">
            {communities.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Select value={roomId} onValueChange={setRoomId}>
        <SelectTrigger className="w-full rounded-[6px]">
          <SelectValue placeholder="Salle / espace" />
        </SelectTrigger>
        <SelectContent className="min-w-[24rem]">
          <SelectItem value="none">Lieu externe / à préciser</SelectItem>
          {rooms.map((r) => (
            <SelectItem key={r.id} value={r.id}>
              {r.name} · {r.venueName}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-[#64748B] space-y-1">
          Début *
          <Input
            required
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-[6px]"
          />
        </label>
        <label className="text-xs text-[#64748B] space-y-1">
          Fin *
          <Input
            required
            type="datetime-local"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-[6px]"
          />
        </label>
      </div>
      <Input
        required
        value={contactName}
        onChange={(e) => setContactName(e.target.value)}
        placeholder="Nom du responsable *"
        className="rounded-[6px]"
      />
      <Input
        required
        type="email"
        value={contactEmail}
        onChange={(e) => setContactEmail(e.target.value)}
        placeholder="Contact e-mail *"
        className="rounded-[6px]"
      />
      <Input
        value={contactPhone}
        onChange={(e) => setContactPhone(e.target.value)}
        placeholder="Téléphone"
        className="rounded-[6px]"
      />
      <Textarea
        value={participationConditions}
        onChange={(e) => setParticipationConditions(e.target.value)}
        placeholder="Conditions de participation"
        className="rounded-[6px]"
      />
      <Textarea
        value={program}
        onChange={(e) => setProgram(e.target.value)}
        placeholder="Programme (facultatif)"
        className="rounded-[6px]"
      />
      <Textarea
        value={objectives}
        onChange={(e) => setObjectives(e.target.value)}
        placeholder="Objectifs"
        className="rounded-[6px]"
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          type="number"
          min={1}
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          placeholder="Capacité max."
          className="rounded-[6px]"
        />
        <Input
          type="datetime-local"
          value={registrationDeadline}
          onChange={(e) => setRegistrationDeadline(e.target.value)}
          placeholder="Date limite d'inscription"
          className="rounded-[6px]"
        />
      </div>
      <Input
        value={externalRegistrationUrl}
        onChange={(e) => setExternalRegistrationUrl(e.target.value)}
        placeholder="Lien d'inscription externe (https://…)"
        className="rounded-[6px]"
      />
      <Input
        value={posterUrl}
        onChange={(e) => setPosterUrl(e.target.value)}
        placeholder="URL de l'affiche (https://…)"
        className="rounded-[6px]"
      />
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button
        type="submit"
        disabled={sending}
        className="w-full bg-[#082B59] hover:bg-[#164E8A] text-white rounded-[6px]"
      >
        {sending ? "Envoi…" : "Soumettre pour validation"}
      </Button>
    </form>
  );
}
