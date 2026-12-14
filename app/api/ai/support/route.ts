import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, handleApiError } from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import {
  canUseSupportHelp,
  listSupportFaqQuestions,
  runSupportHelpChat,
} from "@/lib/ai/support";
import { AuthorizationError } from "@/lib/permissions/rbac";

const supportSchema = z.object({
  question: z.string().trim().min(3).max(2000),
  model: z.string().trim().optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!canUseSupportHelp(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "L’assistant d’aide est réservé aux administrateurs et responsables.",
      );
    }
    return NextResponse.json({
      topics: listSupportFaqQuestions(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    checkRateLimit(`ai-support:${user.id}`, 20, 60_000);

    if (!canUseSupportHelp(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "L’assistant d’aide est réservé aux administrateurs et responsables.",
      );
    }

    const body = supportSchema.parse(await request.json());
    const result = await runSupportHelpChat({
      user,
      question: body.question,
      model: body.model,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: result.code,
          error: result.message,
          source: result.source,
          faqHits: result.faqHits,
        },
        { status: result.status },
      );
    }

    return NextResponse.json({
      ok: true,
      content: result.content,
      model: result.model,
      source: result.source,
      faqHits: result.faqHits,
      analysisId: result.analysisId,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
