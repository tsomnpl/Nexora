import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  requireRole,
  isAdmin,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { createReportSchema } from "@/lib/validations/schemas";
import { generateInstitutionalReport } from "@/lib/ai/report-generator";
import { createNotification } from "@/lib/notifications/service";

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const prisma = await getPrisma();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type")?.trim() ?? "";

    const reports = await prisma.report.findMany({
      where: {
        ...(isAdmin(user) ? {} : { communityId: user.communityId ?? "__none__" }),
        ...(type &&
        ["MONTHLY", "QUARTERLY", "ANNUAL", "COMMUNITY", "EVENT", "CUSTOM"].includes(
          type,
        )
          ? {
              type: type as
                | "MONTHLY"
                | "QUARTERLY"
                | "ANNUAL"
                | "COMMUNITY"
                | "EVENT"
                | "CUSTOM",
            }
          : {}),
      },
      include: {
        community: { select: { id: true, name: true } },
        createdBy: { select: { fullName: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ reports });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    requireRole(user, ["ADMIN_INSTITUT", "RESPONSABLE_COMMUNAUTE"]);

    const body = createReportSchema.parse(await request.json());
    const periodStart = new Date(body.periodStart);
    const periodEnd = new Date(body.periodEnd);

    const { report, aiWarning } = await generateInstitutionalReport({
      user,
      title: body.title,
      type: body.type,
      periodStart,
      periodEnd,
      communityId: body.communityId ?? null,
      eventId: body.eventId ?? null,
      observations: body.observations ?? null,
      recommendations: body.recommendations ?? null,
      useAI: body.useAI && isAdmin(user),
    });

    await createNotification({
      targetRole: "ADMIN_INSTITUT",
      communityId: report.communityId,
      category: "REPORT_AVAILABLE",
      title: `Nouveau rapport disponible : ${report.title}`,
      message: `Le rapport institutionnel (${report.type}) est prêt à la consultation et à l'export PDF.`,
      resourceUrl: "/reports",
    });

    return NextResponse.json({ report, aiWarning }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
