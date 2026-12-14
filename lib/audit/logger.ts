import type { Prisma } from "@/generated/prisma/client";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

const SENSITIVE_KEYS = [
  "password",
  "secret",
  "token",
  "apikey",
  "api_key",
  "authorization",
  "cookie",
  "filedata",
  "clerk",
  "rodium",
];

function sanitizeMetadata(
  input?: Record<string, unknown>,
): Record<string, unknown> {
  if (!input) return {};
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    const lower = key.toLowerCase();
    if (SENSITIVE_KEYS.some((s) => lower.includes(s))) {
      continue;
    }
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      clean[key] = value;
    } else if (Array.isArray(value)) {
      clean[key] = value.slice(0, 20);
    }
  }
  return clean;
}

export async function recordAuditLog(params: {
  user?: AuthenticatedUser | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const prisma = await getPrisma();
    await prisma.auditLog.create({
      data: {
        userId: params.user?.id ?? null,
        actorEmail: params.user?.email ?? null,
        actorRole: params.user?.role ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: sanitizeMetadata(params.metadata) as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    console.error("[NEXORA AuditLog] Impossible d'enregistrer le journal :", error);
  }
}
