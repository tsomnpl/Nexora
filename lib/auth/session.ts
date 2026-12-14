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

export async function getCurrentUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const prisma = await getPrisma();

  if (isClerkConfigured()) {
    const { userId } = await auth();
    if (!userId) return null;

    let dbUser = await prisma.user.findUnique({
      where: { clerkUserId: userId },
      include: { community: { select: { name: true } } },
    });

    if (!dbUser) {
      const clerkUser = await currentUser();
      if (!clerkUser) return null;

      const email =
        clerkUser.primaryEmailAddress?.emailAddress ??
        clerkUser.emailAddresses[0]?.emailAddress ??
        `${userId}@users.nexora.local`;
      const fullName =
        [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
        clerkUser.username ||
        email;

      const metadataRole = parseMetadataRole(
        (clerkUser.publicMetadata as Record<string, unknown> | undefined)?.role,
      );

      let matchedCommunity = await prisma.community.findFirst({
        where: { responsibleEmail: { equals: email, mode: "insensitive" } },
        select: { id: true, name: true },
      });

      const resolvedRole: Role =
        metadataRole ??
        (matchedCommunity ? "RESPONSABLE_COMMUNAUTE" : "VISITEUR");

      const existingByEmail = await prisma.user.findUnique({
        where: { email },
        include: { community: { select: { name: true } } },
      });

      if (existingByEmail) {
        dbUser = await prisma.user.update({
          where: { id: existingByEmail.id },
          data: {
            clerkUserId: userId,
            fullName,
          },
          include: { community: { select: { name: true } } },
        });
      } else {
        try {
          dbUser = await prisma.user.upsert({
            where: { clerkUserId: userId },
            update: { fullName },
            create: {
              clerkUserId: userId,
              fullName,
              email,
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

  // Fallback sécurisé via Cursor App Identity lorsque Clerk n'est pas encore configuré
  const identityInput = request ?? (await headers());
  const identity = await getIdentity(identityInput);
  if (!identity.verified) {
    return null;
  }

  const previewKey = `cursor_preview_${identity.sub}`;
  const email = identity.email || `${identity.sub.replace(/[^a-zA-Z0-9._-]/g, "_")}@preview.nexora.local`;
  const fullName = identity.name || "Administrateur Aperçu NEXORA";

  // Détermine de manière déterministe le propriétaire initial de l'aperçu
  const ownerSetting = await prisma.systemSetting.findUnique({
    where: { key: "nexora_preview_owner_sub" },
  });
  let isPreviewOwner = ownerSetting?.value === previewKey;
  if (!ownerSetting) {
    try {
      await prisma.systemSetting.create({
        data: { key: "nexora_preview_owner_sub", value: previewKey },
      });
      isPreviewOwner = true;
    } catch {
      const refetched = await prisma.systemSetting.findUnique({
        where: { key: "nexora_preview_owner_sub" },
      });
      isPreviewOwner = refetched?.value === previewKey;
    }
  }

  let dbUser = await prisma.user.findUnique({
    where: { clerkUserId: previewKey },
    include: { community: { select: { name: true } } },
  });

  if (!dbUser) {
    const existingByEmail = await prisma.user.findUnique({
      where: { email },
      include: { community: { select: { name: true } } },
    });

    if (existingByEmail) {
      dbUser = await prisma.user.update({
        where: { id: existingByEmail.id },
        data: { clerkUserId: previewKey, fullName },
        include: { community: { select: { name: true } } },
      });
    } else {
      try {
        dbUser = await prisma.user.upsert({
          where: { clerkUserId: previewKey },
          update: { fullName },
          create: {
            clerkUserId: previewKey,
            fullName,
            email,
            role: isPreviewOwner ? "ADMIN_INSTITUT" : "VISITEUR",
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
