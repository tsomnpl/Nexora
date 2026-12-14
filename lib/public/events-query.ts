import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export type PublicEventFilters = {
  q?: string;
  eventType?: string;
  communityId?: string;
  roomId?: string;
  venueId?: string;
  when?: "ongoing" | "upcoming" | "past" | "all";
  from?: string;
  to?: string;
  take?: number;
};

const PUBLIC_STATUSES = ["APPROVED", "COMPLETED"] as const;

export function publicEventWhere(
  filters: PublicEventFilters = {},
): Prisma.EventWhereInput {
  const now = new Date();
  const and: Prisma.EventWhereInput[] = [
    { visibility: "PUBLIC" },
    { status: { in: [...PUBLIC_STATUSES] } },
    { community: { isPublic: true, status: { not: "ARCHIVED" } } },
  ];

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    and.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { location: { contains: q, mode: "insensitive" } },
        { community: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }
  if (filters.eventType) and.push({ eventType: filters.eventType });
  if (filters.communityId) and.push({ communityId: filters.communityId });
  if (filters.roomId) and.push({ roomId: filters.roomId });
  if (filters.venueId) and.push({ venueId: filters.venueId });
  if (filters.from) and.push({ startDate: { gte: new Date(filters.from) } });
  if (filters.to) and.push({ endDate: { lte: new Date(filters.to) } });

  if (filters.when === "ongoing") {
    and.push({ startDate: { lte: now }, endDate: { gte: now } });
  } else if (filters.when === "upcoming") {
    and.push({ startDate: { gt: now } });
  } else if (filters.when === "past") {
    and.push({ endDate: { lt: now } });
  }

  return { AND: and };
}

export const publicEventSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  eventType: true,
  location: true,
  startDate: true,
  endDate: true,
  posterUrl: true,
  capacity: true,
  registrationDeadline: true,
  externalRegistrationUrl: true,
  program: true,
  participationConditions: true,
  contactName: true,
  participantCount: true,
  uniqueParticipantCount: true,
  status: true,
  isDemo: true,
  publishedAt: true,
  community: {
    select: { id: true, name: true, domain: true },
  },
  venue: {
    select: { id: true, name: true, address: true, city: true },
  },
  room: {
    select: { id: true, name: true, category: true, capacity: true },
  },
  _count: {
    select: {
      registrations: { where: { status: { in: ["CONFIRMED", "ATTENDED"] } } },
    },
  },
} satisfies Prisma.EventSelect;

export async function listPublicEvents(
  prisma: PrismaClient,
  filters: PublicEventFilters = {},
) {
  return prisma.event.findMany({
    where: publicEventWhere(filters),
    select: publicEventSelect,
    orderBy: { startDate: filters.when === "past" ? "desc" : "asc" },
    take: Math.min(filters.take ?? 48, 100),
  });
}

export async function getPublicEventById(prisma: PrismaClient, id: string) {
  return prisma.event.findFirst({
    where: {
      id,
      ...publicEventWhere(),
    },
    select: {
      ...publicEventSelect,
      objectives: true,
      contactEmail: true,
      contactPhone: true,
      results: true,
      reportContent: true,
    },
  });
}
