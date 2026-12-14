import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canDownloadDocument,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite, checkRateLimit } from "@/lib/security/csrf";
import { createSignedDownloadToken } from "@/lib/security/signed-url";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    checkRateLimit(`sign-doc:${user.id}`, 30, 60_000);

    const { id } = await context.params;
    const prisma = await getPrisma();
    const doc = await prisma.document.findUnique({
      where: { id },
      select: {
        id: true,
        fileName: true,
        communityId: true,
        isSharedWithCommunity: true,
      },
    });

    if (!doc) {
      throw new AuthorizationError(404, "NOT_FOUND", "Document introuvable.");
    }

    if (!canDownloadDocument(user, doc)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Vous n'êtes pas autorisé à accéder à ce document confidentiel.",
      );
    }

    const { token, exp } = await createSignedDownloadToken(doc.id, user.id, 300);
    const downloadUrl = `/api/documents/${encodeURIComponent(doc.id)}/download?exp=${exp}&token=${encodeURIComponent(token)}`;

    return NextResponse.json({
      downloadUrl,
      expiresAtUtc: new Date(exp * 1000).toISOString(),
      ttlSeconds: 300,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
