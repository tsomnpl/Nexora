import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { isClerkConfigured, isRodiumConfigured } from "@/lib/auth/config";
import { getDatabaseMode, getPrisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) {
      return NextResponse.json(
        {
          authenticated: false,
          user: null,
          system: {
            clerkConfigured: isClerkConfigured(),
            rodiumConfigured: isRodiumConfigured(),
            databaseMode: getDatabaseMode(),
          },
        },
        { status: 401 },
      );
    }

    const prisma = await getPrisma();
    const communities =
      !isClerkConfigured()
        ? await prisma.community.findMany({
            select: { id: true, name: true },
            orderBy: { name: "asc" },
          })
        : [];

    return NextResponse.json({
      authenticated: true,
      user,
      previewCommunities: communities,
      system: {
        clerkConfigured: isClerkConfigured(),
        rodiumConfigured: isRodiumConfigured(),
        databaseMode: getDatabaseMode(),
      },
    });
  } catch (error) {
    console.error("[NEXORA Auth Me]", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du profil utilisateur." },
      { status: 500 },
    );
  }
}
