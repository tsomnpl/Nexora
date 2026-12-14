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

const venueSchema = z.object({
  name: z.string().trim().min(2).max(160),
  address: z.string().trim().min(3).max(240),
  city: z.string().trim().max(80).default("Lomé"),
  description: z.string().trim().max(4000).default(""),
  kind: z.enum(["INSTITUT", "EXTERNAL"]).default("INSTITUT"),
  website: z
    .union([
      z
        .string()
        .trim()
        .refine(
          (v) => v === "" || /^https?:\/\//i.test(v),
          "URL http(s) uniquement",
        ),
      z.null(),
    ])
    .optional(),
  mapUrl: z
    .union([
      z
        .string()
        .trim()
        .refine(
          (v) => v === "" || /^https?:\/\//i.test(v),
          "URL http(s) uniquement",
        ),
      z.null(),
    ])
    .optional(),
});

export async function GET(request: Request) {
  try {
    await requireAuth(request);
    const prisma = await getPrisma();
    const venues = await prisma.venue.findMany({
      orderBy: { name: "asc" },
      include: { rooms: { orderBy: { name: "asc" } } },
    });
    return NextResponse.json({ venues });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seuls les administrateurs gèrent les lieux.",
      );
    }
    const body = venueSchema.parse(await request.json());
    const prisma = await getPrisma();
    let slug = slugify(body.name);
    if (await prisma.venue.findUnique({ where: { slug } })) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }
    const venue = await prisma.venue.create({
      data: {
        name: body.name,
        slug,
        address: body.address,
        city: body.city,
        description: body.description,
        kind: body.kind,
        website: body.website || null,
        mapUrl: body.mapUrl || null,
      },
    });
    await recordAuditLog({
      user,
      action: "VENUE_CREATED",
      entityType: "Venue",
      entityId: venue.id,
      metadata: { name: venue.name },
    });
    return NextResponse.json({ venue }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
