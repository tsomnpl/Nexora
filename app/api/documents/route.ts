import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import {
  requireAuth,
  isAdmin,
  isResponsable,
  AuthorizationError,
  handleApiError,
} from "@/lib/permissions/rbac";
import { assertSameOriginWrite } from "@/lib/security/csrf";
import { recordAuditLog } from "@/lib/audit/logger";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 Mo
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/plain; charset=utf-8",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export async function GET(request: Request) {
  try {
    const user = await requireAuth(request);
    if (!isAdmin(user) && !isResponsable(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Les documents privés ne sont pas accessibles aux visiteurs.",
      );
    }

    const prisma = await getPrisma();
    const documents = await prisma.document.findMany({
      where: isAdmin(user)
        ? {}
        : {
            communityId: user.communityId ?? "__none__",
            isSharedWithCommunity: true,
          },
      select: {
        id: true,
        title: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        storageScope: true,
        isSharedWithCommunity: true,
        communityId: true,
        community: { select: { name: true } },
        eventId: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ documents });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertSameOriginWrite(request);
    const user = await requireAuth(request);
    if (!isAdmin(user)) {
      throw new AuthorizationError(
        403,
        "FORBIDDEN",
        "Seul un administrateur peut téléverser un document contractuel dans l'espace privé.",
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") ?? "").trim();
    const communityId = String(formData.get("communityId") ?? "").trim() || null;
    const conventionId = String(formData.get("conventionId") ?? "").trim() || null;
    const isShared = String(formData.get("isSharedWithCommunity") ?? "false") === "true";

    if (!(file instanceof File)) {
      throw new AuthorizationError(400, "MISSING_FILE", "Aucun fichier fourni.");
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new AuthorizationError(
        400,
        "INVALID_FILE_SIZE",
        "La taille du fichier doit être comprise entre 1 octet et 5 Mo.",
      );
    }
    const mimeType = file.type || "application/octet-stream";
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new AuthorizationError(
        400,
        "UNSUPPORTED_FILE_TYPE",
        "Formats autorisés : PDF, DOCX, TXT, PNG, JPEG.",
      );
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    const buffer = new Uint8Array(await file.arrayBuffer());
    const prisma = await getPrisma();

    const doc = await prisma.document.create({
      data: {
        title: title || safeFileName,
        fileName: safeFileName,
        mimeType,
        fileSize: buffer.byteLength,
        fileData: buffer,
        storageScope: "PRIVATE",
        isSharedWithCommunity: isShared,
        communityId,
        uploadedById: user.id,
      },
      select: {
        id: true,
        title: true,
        fileName: true,
        mimeType: true,
        fileSize: true,
        isSharedWithCommunity: true,
        communityId: true,
        createdAt: true,
      },
    });

    if (conventionId) {
      await prisma.convention.update({
        where: { id: conventionId },
        data: { documentId: doc.id },
      });
    }

    await recordAuditLog({
      user,
      action: "DOCUMENT_UPLOADED",
      entityType: "Document",
      entityId: doc.id,
      metadata: {
        fileName: doc.fileName,
        fileSize: doc.fileSize,
        communityId,
        conventionId,
      },
    });

    return NextResponse.json({ document: doc }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
