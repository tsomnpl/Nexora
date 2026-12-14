import type { PrismaClient } from "@/generated/prisma/client";

const BLOCKING_STATUSES = ["PROPOSE", "APPROVED"] as const;

export interface RoomConflict {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  status: string;
}

/**
 * Détecte un chevauchement de créneau pour une même salle.
 * Les événements annulés / terminés / refusés ne bloquent pas.
 */
export async function findRoomBookingConflicts(
  prisma: PrismaClient,
  params: {
    roomId: string;
    startDate: Date;
    endDate: Date;
    excludeEventId?: string | null;
  },
): Promise<RoomConflict[]> {
  if (!params.roomId) return [];
  if (params.endDate <= params.startDate) return [];

  const conflicts = await prisma.event.findMany({
    where: {
      roomId: params.roomId,
      status: { in: [...BLOCKING_STATUSES] },
      ...(params.excludeEventId
        ? { id: { not: params.excludeEventId } }
        : {}),
      AND: [
        { startDate: { lt: params.endDate } },
        { endDate: { gt: params.startDate } },
      ],
    },
    select: {
      id: true,
      title: true,
      startDate: true,
      endDate: true,
      status: true,
    },
    orderBy: { startDate: "asc" },
    take: 10,
  });

  return conflicts;
}

export function formatRoomConflictMessage(conflicts: RoomConflict[]): string {
  if (conflicts.length === 0) return "";
  const sample = conflicts
    .slice(0, 3)
    .map(
      (c) =>
        `« ${c.title} » (${c.startDate.toISOString().slice(0, 16)} → ${c.endDate.toISOString().slice(0, 16)})`,
    )
    .join(" ; ");
  return `Créneau déjà réservé pour cette salle : ${sample}${
    conflicts.length > 3 ? "…" : ""
  }. Choisissez un autre horaire, une autre salle, ou un lieu extérieur.`;
}
