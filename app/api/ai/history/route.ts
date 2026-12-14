import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const prisma = await getPrisma();
    const history = await prisma.aIAnalysis.findMany({
      where: isAdmin(user) ? {} : { createdById: user.id },
      include: {
        community: { select: { name: true } },
        event: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    });

    return NextResponse.json({ history });
  } catch (error) {
    return handleApiError(error);
  }
}
