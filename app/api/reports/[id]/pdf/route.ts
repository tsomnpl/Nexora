import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { generateInstitutionalReportPdf } from "@/lib/exports/pdf";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    const prisma = await getPrisma();

    const report = await prisma.report.findUnique({
      where: { id },
    });

    if (!report) {
      throw new AuthorizationError(404, "NOT_FOUND", "Rapport introuvable.");
    }

    if (!isAdmin(user)) {
      if (!report.communityId || report.communityId !== user.communityId) {
        throw new AuthorizationError(
          403,
          "FORBIDDEN",
          "Accès refusé à ce rapport institutionnel.",
        );
      }
    }

    const pdfBytes = generateInstitutionalReportPdf({
      title: report.title,
      type: report.type,
      periodStart: report.periodStart.toISOString().slice(0, 10),
      periodEnd: report.periodEnd.toISOString().slice(0, 10),
      generatedAt: report.createdAt.toISOString().slice(0, 16).replace("T", " "),
      executiveSummary: report.executiveSummary,
      contentMarkdown: report.contentMarkdown,
      observations: report.observations,
      recommendations: report.recommendations,
      generatedByAI: report.generatedByAI,
      metricsSnapshot: (report.metricsSnapshot ?? {}) as Record<string, unknown>,
    });

    const safeName = `nexora-rapport-${report.id}.pdf`;
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${safeName}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
