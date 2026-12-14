import { NextResponse } from "next/server";
import { z } from "zod";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { recordAuditLog } from "@/lib/audit/logger";

function slugify(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

const roomSchema = z.object({
  venueId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80).default("Salle"),
  description: z.string().trim().max(2000).default(""),
  capacity: z.coerce.number().int().min(1).max(20000).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seuls les administrateurs gèrent les salles.",
      );
    }
    const body = roomSchema.parse(await request.json());
    const prisma = await getPrisma();
    const venue = await prisma.venue.findUnique({
      where: { id: body.venueId },
      select: { id: true },
    });
    if (!venue) {
      throw new AuthorizationError(404, "NOT_FOUND", "Lieu introuvable.");
    }
    let slug = slugify(body.name);
    const clash = await prisma.room.findFirst({
      where: { venueId: body.venueId, slug },
    });
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-3)}`;

    const room = await prisma.room.create({
      data: {
        venueId: body.venueId,
        name: body.name,
        slug,
        category: body.category,
        description: body.description,
        capacity: body.capacity ?? null,
      },
    });
    await recordAuditLog({
      user,
      action: "ROOM_CREATED",
      entityType: "Room",
      entityId: room.id,
      metadata: { venueId: body.venueId, name: room.name },
    });
    return NextResponse.json({ room }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
