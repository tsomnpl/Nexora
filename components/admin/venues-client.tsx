"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Room = {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  capacity: number | null;
  equipment: string;
  isActive: boolean;
};

type Venue = {
  id: string;
  name: string;
  slug: string;
  kind: string;
  address: string;
  city: string;
  description: string;
  website: string | null;
  mapUrl: string | null;
  isActive: boolean;
  rooms: Room[];
};

export function AdminVenuesClient({ initial }: { initial: Venue[] }) {
  const router = useRouter();
  const [venues, setVenues] = useState(initial);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [roomVenueId, setRoomVenueId] = useState(initial[0]?.id ?? "");
  const [roomName, setRoomName] = useState("");
  const [roomCategory, setRoomCategory] = useState("Salle");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function createVenue(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/venues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, address, description, kind: "INSTITUT" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Création impossible.");
        return;
      }
      setName("");
      setAddress("");
      setDescription("");
      router.refresh();
      setVenues((prev) => [...prev, { ...data.venue, rooms: [] }]);
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  }

  async function createRoom(e: React.FormEvent) {
    e.preventDefault();
    if (!roomVenueId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/venues/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: roomVenueId,
          name: roomName,
          category: roomCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Création de salle impossible.");
        return;
      }
      setRoomName("");
      router.refresh();
      setVenues((prev) =>
        prev.map((v) =>
          v.id === roomVenueId
            ? { ...v, rooms: [...v.rooms, data.room] }
            : v,
        ),
      );
    } catch {
      setError("Erreur réseau.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#082B59]">Lieux &amp; salles</h1>
        <p className="text-sm text-[#64748B]">
          Registre administrable. Ne renseignez que des informations vérifiées.
        </p>
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <form
        onSubmit={createVenue}
        className="grid gap-3 border border-[#D8E0EA] p-4 md:grid-cols-2"
      >
        <h2 className="md:col-span-2 font-semibold text-[#082B59]">
          Ajouter un lieu
        </h2>
        <Input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nom du lieu"
          className="rounded-[6px]"
        />
        <Input
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Adresse"
          className="rounded-[6px]"
        />
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description vérifiée"
          className="md:col-span-2 rounded-[6px]"
        />
        <Button
          type="submit"
          disabled={saving}
          className="bg-[#082B59] text-white rounded-[6px]"
        >
          Enregistrer le lieu
        </Button>
      </form>

      <form
        onSubmit={createRoom}
        className="grid gap-3 border border-[#D8E0EA] p-4 md:grid-cols-3"
      >
        <h2 className="md:col-span-3 font-semibold text-[#082B59]">
          Ajouter une salle
        </h2>
        <select
          className="rounded-[6px] border border-[#D8E0EA] px-3 py-2 text-sm"
          value={roomVenueId}
          onChange={(e) => setRoomVenueId(e.target.value)}
        >
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
        <Input
          required
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="Nom de la salle"
          className="rounded-[6px]"
        />
        <Input
          value={roomCategory}
          onChange={(e) => setRoomCategory(e.target.value)}
          placeholder="Catégorie"
          className="rounded-[6px]"
        />
        <Button
          type="submit"
          disabled={saving || !roomVenueId}
          className="bg-[#082B59] text-white rounded-[6px]"
        >
          Enregistrer la salle
        </Button>
      </form>

      <div className="space-y-4">
        {venues.map((v) => (
          <div key={v.id} className="border border-[#D8E0EA] p-4 space-y-2">
            <div className="font-bold text-[#082B59]">{v.name}</div>
            <div className="text-sm text-[#64748B]">
              {v.address}, {v.city}
            </div>
            <ul className="text-sm text-[#475569] list-disc pl-5">
              {v.rooms.map((r) => (
                <li key={r.id}>
                  {r.name} ({r.category}
                  {r.capacity != null ? ` · ${r.capacity} places` : ""})
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
