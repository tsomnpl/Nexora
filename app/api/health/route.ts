import { NextResponse } from "next/server";
import { getDatabaseMode, getPrisma } from "@/lib/db/prisma";
import { isClerkConfigured, isRodiumConfigured } from "@/lib/auth/config";

export async function GET() {
  try {
    const prisma = await getPrisma();
    const communitiesCount = await prisma.community.count();
    return NextResponse.json({
      status: "ok",
      database: getDatabaseMode(),
      communitiesCount,
      clerkConfigured: isClerkConfigured(),
      rodiumConfigured: isRodiumConfigured(),
      timestampUtc: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[NEXORA Health]", error);
    return NextResponse.json(
      { status: "degraded", error: "Database unreachable" },
      { status: 503 },
    );
  }
}
