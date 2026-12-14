import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  canDownloadDocument,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { verifySignedDownloadToken } from "@/lib/security/signed-url";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth(request);
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") ?? "";
    const exp = Number(searchParams.get("exp") ?? "0");

    const validToken = await verifySignedDownloadToken(id, user.id, exp, token);
    if (!validToken) {
      throw new AuthorizationError(
        403,
        "INVALID_OR_EXPIRED_SIGNATURE",
        "Lien de téléchargement signé invalide ou expiré.",
      );
    }

    const prisma = await getPrisma();
    const doc = await prisma.document.findUnique({
      where: { id },
    });

    if (!doc || !doc.fileData) {
      throw new AuthorizationError(404, "NOT_FOUND", "Document introuvable.");
    }

    if (!canDownloadDocument(user, doc)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Téléchargement refusé : permissions insuffisantes.",
      );
    }

    await recordAuditLog({
      user,
      action: "DOCUMENT_DOWNLOADED",
      entityType: "Document",
      entityId: doc.id,
      metadata: { fileName: doc.fileName },
    });

    return new NextResponse(Buffer.from(doc.fileData), {
      status: 200,
      headers: {
        "Content-Type": doc.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename="${doc.fileName.replace(/"/g, "")}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
