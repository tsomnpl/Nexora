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

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#64748B]"
    >
      {children}
    </label>
  );
}

function roomLabel(r: RoomOpt) {
  return `${r.name} — ${r.venueName}`;
}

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
    <form onSubmit={onSubmit} className="space-y-6 border border-[#D8E0EA] p-6">
      <div className="space-y-2">
        <FieldLabel htmlFor="prop-title">Titre de l&apos;activité</FieldLabel>
        <Input
          id="prop-title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex. Atelier Python pour débutants"
          className="rounded-[6px]"
        />
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-desc">Description</FieldLabel>
        <Textarea
          id="prop-desc"
          required
          rows={5}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Présentez le contenu, le public et le déroulé…"
          className="rounded-[6px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 min-w-0">
          <FieldLabel>Type d&apos;activité</FieldLabel>
          <Select value={eventType} onValueChange={setEventType}>
            <SelectTrigger className="w-full rounded-[6px]">
              <SelectValue placeholder="Choisir un type" />
            </SelectTrigger>
            <SelectContent className="min-w-[18rem]">
              {ACTIVITY_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 min-w-0">
          <FieldLabel>Communauté organisatrice</FieldLabel>
          <Select value={communityId} onValueChange={setCommunityId}>
            <SelectTrigger className="w-full rounded-[6px]">
              <SelectValue placeholder="Choisir une communauté" />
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
      </div>

      <div className="space-y-2">
        <FieldLabel>Lieu / salle</FieldLabel>
        <Select value={roomId} onValueChange={setRoomId}>
          <SelectTrigger className="w-full rounded-[6px]">
            <SelectValue placeholder="Choisir un lieu" />
          </SelectTrigger>
          <SelectContent className="min-w-[28rem]">
            <SelectItem value="none">Lieu externe / à préciser</SelectItem>
            {rooms.map((r) => (
              <SelectItem key={r.id} value={r.id}>
                {roomLabel(r)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-start">Début</FieldLabel>
          <Input
            id="prop-start"
            required
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-end">Fin</FieldLabel>
          <Input
            id="prop-end"
            required
            type="datetime-local"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-contact">Nom du responsable</FieldLabel>
          <Input
            id="prop-contact"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-email">E-mail de contact</FieldLabel>
          <Input
            id="prop-email"
            required
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-phone">Téléphone (facultatif)</FieldLabel>
        <Input
          id="prop-phone"
          value={contactPhone}
          onChange={(e) => setContactPhone(e.target.value)}
          className="rounded-[6px]"
        />
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-conditions">
          Conditions de participation
        </FieldLabel>
        <Textarea
          id="prop-conditions"
          value={participationConditions}
          onChange={(e) => setParticipationConditions(e.target.value)}
          placeholder="Prérequis, matériel, inscription…"
          className="rounded-[6px]"
        />
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-program">Programme (facultatif)</FieldLabel>
        <Textarea
          id="prop-program"
          value={program}
          onChange={(e) => setProgram(e.target.value)}
          className="rounded-[6px]"
        />
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-objectives">Objectifs</FieldLabel>
        <Textarea
          id="prop-objectives"
          value={objectives}
          onChange={(e) => setObjectives(e.target.value)}
          className="rounded-[6px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-capacity">Capacité max.</FieldLabel>
          <Input
            id="prop-capacity"
            type="number"
            min={1}
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
        <div className="space-y-2">
          <FieldLabel htmlFor="prop-deadline">
            Date limite d&apos;inscription
          </FieldLabel>
          <Input
            id="prop-deadline"
            type="datetime-local"
            value={registrationDeadline}
            onChange={(e) => setRegistrationDeadline(e.target.value)}
            className="rounded-[6px]"
          />
        </div>
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-ext-url">
          Lien d&apos;inscription externe (facultatif)
        </FieldLabel>
        <Input
          id="prop-ext-url"
          value={externalRegistrationUrl}
          onChange={(e) => setExternalRegistrationUrl(e.target.value)}
          placeholder="https://…"
          className="rounded-[6px]"
        />
      </div>

      <div className="space-y-2">
        <FieldLabel htmlFor="prop-poster">URL de l&apos;affiche (facultatif)</FieldLabel>
        <Input
          id="prop-poster"
          value={posterUrl}
          onChange={(e) => setPosterUrl(e.target.value)}
          placeholder="https://…"
          className="rounded-[6px]"
        />
      </div>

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
