import { randomBytes } from "node:crypto";
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticatorTransportFuture,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { getPrisma } from "@/lib/db/prisma";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

const CHALLENGE_TTL_MS = 5 * 60 * 1000;

export function getWebAuthnConfig(request: Request): {
  rpID: string;
  rpName: string;
  origin: string;
} {
  const url = new URL(request.url);
  // Prefer request host/origin so published apps.grok.bot works even if
  // NEXT_PUBLIC_APP_URL still points at localhost for local scripts.
  const rpID =
    process.env.WEBAUTHN_RP_ID?.trim() ||
    process.env.NEXT_PUBLIC_WEBAUTHN_RP_ID?.trim() ||
    url.hostname;
  const origin =
    process.env.WEBAUTHN_ORIGIN?.trim() || url.origin;
  return {
    rpID,
    rpName: "NEXORA Institut français du Togo",
    origin: origin.replace(/\/+$/, ""),
  };
}

async function storeChallenge(
  userId: string,
  type: "registration" | "authentication",
  challenge: string,
): Promise<void> {
  const prisma = await getPrisma();
  await prisma.webAuthnChallenge.deleteMany({
    where: { userId, type },
  });
  await prisma.webAuthnChallenge.create({
    data: {
      id: `wac_${randomBytes(8).toString("hex")}`,
      userId,
      type,
      challenge,
      expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS),
    },
  });
}

async function consumeChallenge(
  userId: string,
  type: "registration" | "authentication",
): Promise<string | null> {
  const prisma = await getPrisma();
  const row = await prisma.webAuthnChallenge.findFirst({
    where: { userId, type, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!row) return null;
  await prisma.webAuthnChallenge.deleteMany({ where: { userId, type } });
  return row.challenge;
}

function parseTransports(raw: string): AuthenticatorTransportFuture[] {
  return raw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean) as AuthenticatorTransportFuture[];
}

export async function listUserPasskeys(userId: string) {
  const prisma = await getPrisma();
  return prisma.passkeyCredential.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      deviceLabel: true,
      transports: true,
      backedUp: true,
      lastUsedAt: true,
      createdAt: true,
    },
  });
}

export async function beginPasskeyRegistration(
  user: AuthenticatedUser,
  request: Request,
) {
  const { rpID, rpName } = getWebAuthnConfig(request);
  const prisma = await getPrisma();
  const existing = await prisma.passkeyCredential.findMany({
    where: { userId: user.id },
    select: { credentialId: true, transports: true },
  });

  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: user.email,
    userDisplayName: user.fullName,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({
      id: c.credentialId,
      transports: parseTransports(c.transports),
    })),
    authenticatorSelection: {
      residentKey: "preferred",
      userVerification: "preferred",
      authenticatorAttachment: "platform",
    },
  });

  await storeChallenge(user.id, "registration", options.challenge);
  return options;
}

export async function finishPasskeyRegistration(
  user: AuthenticatedUser,
  request: Request,
  response: RegistrationResponseJSON,
  deviceLabel?: string,
) {
  const expectedChallenge = await consumeChallenge(user.id, "registration");
  if (!expectedChallenge) {
    throw new Error("Défi passkey expiré. Recommencez l’enregistrement.");
  }

  const { rpID, origin } = getWebAuthnConfig(request);
  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });

  if (!verification.verified || !verification.registrationInfo) {
    throw new Error("Vérification passkey échouée.");
  }

  const { credential, credentialDeviceType, credentialBackedUp } =
    verification.registrationInfo;
  const prisma = await getPrisma();
  const transports = (response.response.transports ?? []).join(",");

  const created = await prisma.passkeyCredential.create({
    data: {
      id: `pk_${randomBytes(8).toString("hex")}`,
      userId: user.id,
      credentialId: credential.id,
      publicKey: Buffer.from(credential.publicKey).toString("base64url"),
      counter: BigInt(credential.counter),
      transports,
      deviceLabel: (deviceLabel?.trim() || "Face ID / Windows Hello").slice(
        0,
        80,
      ),
      backedUp: credentialBackedUp || credentialDeviceType === "multiDevice",
    },
  });

  await recordAuditLog({
    user,
    action: "PASSKEY_REGISTERED",
    entityType: "PasskeyCredential",
    entityId: created.id,
    metadata: { deviceLabel: created.deviceLabel },
  });

  return created;
}

export async function beginPasskeyAuthentication(
  user: AuthenticatedUser,
  request: Request,
) {
  const { rpID } = getWebAuthnConfig(request);
  const prisma = await getPrisma();
  const existing = await prisma.passkeyCredential.findMany({
    where: { userId: user.id },
  });
  if (existing.length === 0) {
    throw new Error(
      "Aucune passkey enregistrée. Ajoutez Face ID / Windows Hello dans Paramètres.",
    );
  }

  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "preferred",
    allowCredentials: existing.map((c) => ({
      id: c.credentialId,
      transports: parseTransports(c.transports),
    })),
  });

  await storeChallenge(user.id, "authentication", options.challenge);
  return options;
}

export async function finishPasskeyAuthentication(
  user: AuthenticatedUser,
  request: Request,
  response: AuthenticationResponseJSON,
) {
  const expectedChallenge = await consumeChallenge(user.id, "authentication");
  if (!expectedChallenge) {
    throw new Error("Défi passkey expiré. Réessayez.");
  }

  const prisma = await getPrisma();
  const stored = await prisma.passkeyCredential.findUnique({
    where: { credentialId: response.id },
  });
  if (!stored || stored.userId !== user.id) {
    throw new Error("Passkey inconnue pour ce compte.");
  }

  const { rpID, origin } = getWebAuthnConfig(request);
  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: stored.credentialId,
      publicKey: Buffer.from(stored.publicKey, "base64url"),
      counter: Number(stored.counter),
      transports: parseTransports(stored.transports),
    },
  });

  if (!verification.verified) {
    throw new Error("Authentification passkey refusée.");
  }

  await prisma.passkeyCredential.update({
    where: { id: stored.id },
    data: {
      counter: BigInt(verification.authenticationInfo.newCounter),
      lastUsedAt: new Date(),
    },
  });

  await recordAuditLog({
    user,
    action: "PASSKEY_AUTHENTICATED",
    entityType: "PasskeyCredential",
    entityId: stored.id,
    metadata: { deviceLabel: stored.deviceLabel },
  });

  return { ok: true as const, deviceLabel: stored.deviceLabel };
}

export async function deletePasskey(
  user: AuthenticatedUser,
  passkeyId: string,
): Promise<void> {
  const prisma = await getPrisma();
  const row = await prisma.passkeyCredential.findUnique({
    where: { id: passkeyId },
  });
  if (!row || row.userId !== user.id) {
    throw new Error("Passkey introuvable.");
  }
  await prisma.passkeyCredential.delete({ where: { id: passkeyId } });
  await recordAuditLog({
    user,
    action: "PASSKEY_DELETED",
    entityType: "PasskeyCredential",
    entityId: passkeyId,
  });
}
