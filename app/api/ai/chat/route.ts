import { NextResponse } from "next/server";
import { requireAuth, handleApiError } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import { aiChatSchema } from "@/lib/validations/schemas";
import { runCommunityIntelligenceChat } from "@/lib/ai/analysis";

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    checkRateLimit(`ai-chat:${user.id}`, 15, 60_000);

    const body = aiChatSchema.parse(await request.json());
    const result = await runCommunityIntelligenceChat({
      user,
      question: body.question,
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
          contextMeta: result.contextMeta,
        },
        { status: result.status },
      );
    }

    return NextResponse.json({
      ok: true,
      content: result.content,
      model: result.model,
      usage: result.usage,
      requestId: result.requestId,
      analysisId: result.analysisId,
      contextMeta: result.contextMeta,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
