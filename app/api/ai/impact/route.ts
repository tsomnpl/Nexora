import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import { aiImpactAnalysisSchema } from "@/lib/validations/schemas";
import { runImpactAnalysis } from "@/lib/ai/analysis";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    checkRateLimit(`ai-impact:${user.id}`, 10, 60_000);

    const body = aiImpactAnalysisSchema.parse(await request.json());
    const result = await runImpactAnalysis({
      user,
      periodDays: body.periodDays,
      communityId: body.communityId ?? null,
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

    return NextResponse.json({
      ok: true,
      analysis: result.content,
      model: result.model,
      analysisId: result.analysisId,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
