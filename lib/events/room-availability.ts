import type { PrismaClient } from "@/generated/prisma/client";
import { AuthorizationError } from "@/lib/permissions/rbac";

/**
 * Empêche deux événements non annulés/refusés de se chevaucher dans la même salle.
 */
export async function assertRoomAvailable(
  prisma: PrismaClient,
  params: {
    roomId: string | null | undefined;
    startDate: Date;
    endDate: Date;
    excludeEventId?: string;
  },
): Promise<void> {
  if (!params.roomId) return;

  const conflict = await prisma.event.findFirst({
    where: {
      roomId: params.roomId,
      ...(params.excludeEventId ? { id: { not: params.excludeEventId } } : {}),
      status: { notIn: ["CANCELLED", "REJECTED"] },
      startDate: { lt: params.endDate },
      endDate: { gt: params.startDate },
    },
    select: {
      id: true,
      title: true,
      startDate: true,
      endDate: true,
    },
  });

  if (conflict) {
    throw new AuthorizationError(
      409,
      "ROOM_CONFLICT",
      `La salle est déjà réservée pour « ${conflict.title} » sur ce créneau.`,
    );
  }
}
