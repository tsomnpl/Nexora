import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { handleApiError } from "@/lib/permissions/rbac";

export async function GET() {
  try {
    const prisma = await getPrisma();
    const venues = await prisma.venue.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        kind: true,
        address: true,
        city: true,
        country: true,
        description: true,
        phone: true,
        email: true,
        website: true,
        mapUrl: true,
        accessInfo: true,
        openingHours: true,
        photoUrl: true,
        rooms: {
          where: { isActive: true },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            slug: true,
            category: true,
            description: true,
            capacity: true,
            equipment: true,
            accessibilityNotes: true,
            photoUrl: true,
          },
        },
      },
    });
    return NextResponse.json({ venues });
  } catch (error) {
    return handleApiError(error);
  }
}
