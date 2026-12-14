import { headers } from "next/headers";
import { auth, currentUser } from "@clerk/nextjs/server";
import type { Role } from "@/generated/prisma/client";
import { getIdentity } from "@/cursor/identity";
import { getPrisma } from "@/lib/db/prisma";
import { isClerkConfigured } from "@/lib/auth/config";

export interface AuthenticatedUser {
  id: string;
  clerkUserId: string;
  fullName: string;
  email: string;
  role: Role;
  communityId: string | null;
  communityName: string | null;
  isActive: boolean;
  authProvider: "clerk" | "cursor-preview";
}

function parseMetadataRole(value: unknown): Role | null {
  if (
    value === "ADMIN_INSTITUT" ||
    value === "RESPONSABLE_COMMUNAUTE" ||
    value === "VISITEUR"
  ) {
    return value;
  }
  return null;
}

function isVerifiedClerkEmail(
  clerkUser: NonNullable<Awaited<ReturnType<typeof currentUser>>>,
  email: string,
): boolean {
  return clerkUser.emailAddresses.some(
    (entry) =>
      entry.emailAddress.toLowerCase() === email.toLowerCase() &&
      entry.verification?.status === "verified",
  );
}

function uniqueFallbackEmail(identityKey: string, preferredEmail: string): string {
  const safeKey = identityKey.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 64);
  if (!preferredEmail || !preferredEmail.includes("@")) {
    return `${safeKey}@users.nexora.local`;
  }
  const [local, domain] = preferredEmail.split("@");
  return `${local}+${safeKey}@${domain}`.slice(0, 190);
}

async function resolveClerkUser(): Promise<AuthenticatedUser | null> {
  if (!isClerkConfigured()) return null;

  const { userId } = await auth();
  if (!userId) return null;

  const prisma = await getPrisma();

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: userId },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    const clerkUser = await currentUser();
    if (!clerkUser) return null;

    const preferredEmail =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress ??
      null;
    const emailVerified = preferredEmail
      ? isVerifiedClerkEmail(clerkUser, preferredEmail)
      : false;

    const email =
      preferredEmail && emailVerified
        ? preferredEmail
        : uniqueFallbackEmail(userId, preferredEmail ?? "");

    const fullName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
      clerkUser.username ||
      email;

    const metadataRole = parseMetadataRole(
      (clerkUser.publicMetadata as Record<string, unknown> | undefined)?.role,
    );

    let matchedCommunity =
      preferredEmail && emailVerified
        ? await prisma.community.findFirst({
            where: {
              responsibleEmail: { equals: preferredEmail, mode: "insensitive" },
            },
            select: { id: true, name: true },
          })
        : null;

    // Sur app privée Cursor sans metadata Clerk : éviter le piège VISITEUR → redirect /
    const resolvedRole: Role =
      metadataRole ??
      (matchedCommunity
        ? "RESPONSABLE_COMMUNAUTE"
        : process.env.CURSOR_APP_ID?.trim()
          ? "ADMIN_INSTITUT"
          : "VISITEUR");

    const emailTaken = await prisma.user.findUnique({
      where: { email },
      select: { id: true, clerkUserId: true },
    });
    const createEmail =
      emailTaken && emailTaken.clerkUserId !== userId
        ? uniqueFallbackEmail(userId, preferredEmail ?? email)
        : email;

    try {
      dbUser = await prisma.user.upsert({
        where: { clerkUserId: userId },
        update: { fullName },
        create: {
          clerkUserId: userId,
          fullName,
          email: createEmail,
          role: resolvedRole,
          communityId:
            resolvedRole === "RESPONSABLE_COMMUNAUTE"
              ? (matchedCommunity?.id ?? null)
              : null,
          isActive: true,
        },
        include: { community: { select: { name: true } } },
      });
    } catch {
      dbUser = await prisma.user.findUnique({
        where: { clerkUserId: userId },
        include: { community: { select: { name: true } } },
      });
      if (!dbUser) return null;
    }
    matchedCommunity = null;
  }

  if (!dbUser.isActive) return null;

  return {
    id: dbUser.id,
    clerkUserId: dbUser.clerkUserId,
    fullName: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    communityId: dbUser.communityId,
    communityName: dbUser.community?.name ?? null,
    isActive: dbUser.isActive,
    authProvider: "clerk",
  };
}

async function resolveCursorIdentityUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const prisma = await getPrisma();
  const identityInput = request ?? (await headers());
  const identity = await getIdentity(identityInput);
  if (!identity.verified) {
    return null;
  }

  if (identity.kind !== "person") {
    return null;
  }

  const previewKey = `cursor_preview_${identity.sub}`;
  const preferredEmail = identity.email?.trim() || "";
  const emailVerified = Boolean(identity.emailVerified && preferredEmail);
  const fullName = identity.name?.trim() || "Utilisateur NEXORA";

  // App privée Cursor : le viewer est déjà admis par le gate. Sans session Clerk,
  // on ouvre l'espace de pilotage (ADMIN) pour éviter la boucle dashboard → /.
  // Les rôles fins restent gérés via Clerk publicMetadata quand une session Clerk existe.
  const privateAppOperator =
    identity.appVisibility === "private" || Boolean(process.env.CURSOR_APP_ID?.trim());
  const initialRole: Role = privateAppOperator ? "ADMIN_INSTITUT" : "VISITEUR";

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: previewKey },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    const emailCandidate =
      preferredEmail && emailVerified
        ? preferredEmail
        : uniqueFallbackEmail(identity.sub, preferredEmail);

    const emailTaken = await prisma.user.findUnique({
      where: { email: emailCandidate },
      select: { id: true, clerkUserId: true },
    });

    const createEmail =
      emailTaken && emailTaken.clerkUserId !== previewKey
        ? uniqueFallbackEmail(identity.sub, preferredEmail || emailCandidate)
        : emailCandidate;

    try {
      dbUser = await prisma.user.upsert({
        where: { clerkUserId: previewKey },
        update: { fullName },
        create: {
          clerkUserId: previewKey,
          fullName,
          email: createEmail,
          role: initialRole,
          communityId: null,
          isActive: true,
        },
        include: { community: { select: { name: true } } },
      });
    } catch {
      dbUser = await prisma.user.findUnique({
        where: { clerkUserId: previewKey },
        include: { community: { select: { name: true } } },
      });
      if (!dbUser) return null;
    }
  } else {
    const patch: { fullName?: string; role?: Role } = {};
    if (fullName && fullName !== dbUser.fullName) patch.fullName = fullName;
    // Répare les comptes déjà créés en VISITEUR pendant la boucle de redirection.
    if (privateAppOperator && dbUser.role === "VISITEUR") {
      patch.role = "ADMIN_INSTITUT";
    }
    if (Object.keys(patch).length > 0) {
      dbUser = await prisma.user.update({
        where: { id: dbUser.id },
        data: patch,
        include: { community: { select: { name: true } } },
      });
    }
  }

  if (!dbUser.isActive) return null;

  return {
    id: dbUser.id,
    clerkUserId: dbUser.clerkUserId,
    fullName: dbUser.fullName,
    email: dbUser.email,
    role: dbUser.role,
    communityId: dbUser.communityId,
    communityName: dbUser.community?.name ?? null,
    isActive: dbUser.isActive,
    authProvider: "cursor-preview",
  };
}

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  // 1) Session Clerk si cookie présent
  const clerkUser = await resolveClerkUser();
  if (clerkUser) return clerkUser;

  // 2) Sinon identité Cursor (app privée / aperçu / local)
  return resolveCursorIdentityUser(request);
}
