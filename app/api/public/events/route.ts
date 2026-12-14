import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { listPublicEvents } from "@/lib/public/events-query";
import { handleApiError } from "@/lib/permissions/rbac";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      q: searchParams.get("q") ?? undefined,
      eventType: searchParams.get("eventType") ?? undefined,
      communityId: searchParams.get("communityId") ?? undefined,
      roomId: searchParams.get("roomId") ?? undefined,
      venueId: searchParams.get("venueId") ?? undefined,
      when: (searchParams.get("when") as
        | "ongoing"
        | "upcoming"
        | "past"
        | "all"
        | null) ?? "all",
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      take: Number(searchParams.get("take") ?? 48),
    };

    const prisma = await getPrisma();
    const events = await listPublicEvents(prisma, filters);
    return NextResponse.json({ events });
  } catch (error) {
    return handleApiError(error);
  }
}
