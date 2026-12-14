import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import { aiEventReportSchema } from "@/lib/validations/schemas";
import { runEventReportGeneration } from "@/lib/ai/analysis";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    checkRateLimit(`ai-report:${user.id}`, 10, 60_000);

    const body = aiEventReportSchema.parse(await request.json());
    const result = await runEventReportGeneration({
      user,
      eventId: body.eventId,
      additionalNotes: body.additionalNotes,
      model: body.model,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: result.code,
          error: result.message,
          analysisId: result.analysisId,
        },
        { status: result.status },
      );
    }

    // Ne jamais sauvegarder automatiquement dans Event.reportContent :
    // l'utilisateur doit relire, éditer et valider explicitement avant enregistrement.
    return NextResponse.json({
      ok: true,
      draft: result.content,
      model: result.model,
      analysisId: result.analysisId,
      requiresHumanValidation: true,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
