-- Communities RBAC: approval workflow, memberships, designated admin, orphan events
-- Uses enum-swap (not ADD VALUE + immediate use) so the whole file stays one transaction-safe unit.

-- 1) MembershipStatus
DO $$ BEGIN
  CREATE TYPE "MembershipStatus" AS ENUM ('EN_ATTENTE', 'ACCEPTEE', 'REFUSEE', 'SUSPENDUE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 2) Replace CommunityStatus via swap
DO $$ BEGIN
  CREATE TYPE "CommunityStatus_new" AS ENUM ('EN_ATTENTE', 'APPROUVEE', 'REFUSEE', 'ARCHIVEE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Preserve semantics before enum swap: soft-inactive & archived leave the public directory
UPDATE "Community" SET "isPublic" = false WHERE "status"::text IN ('INACTIVE', 'ARCHIVED');

ALTER TABLE "Community" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Community"
  ALTER COLUMN "status" TYPE "CommunityStatus_new"
  USING (
    CASE "status"::text
      WHEN 'ACTIVE' THEN 'APPROUVEE'
      WHEN 'INACTIVE' THEN 'APPROUVEE'
      WHEN 'ARCHIVED' THEN 'ARCHIVEE'
      WHEN 'EN_ATTENTE' THEN 'EN_ATTENTE'
      WHEN 'APPROUVEE' THEN 'APPROUVEE'
      WHEN 'REFUSEE' THEN 'REFUSEE'
      WHEN 'ARCHIVEE' THEN 'ARCHIVEE'
      ELSE 'EN_ATTENTE'
    END::"CommunityStatus_new"
  );

DROP TYPE IF EXISTS "CommunityStatus";
ALTER TYPE "CommunityStatus_new" RENAME TO "CommunityStatus";
ALTER TABLE "Community" ALTER COLUMN "status" SET DEFAULT 'EN_ATTENTE'::"CommunityStatus";

-- 3) Community approval / admin columns
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "adminUserId" TEXT;
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "requestedById" TEXT;
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3);

DO $$ BEGIN
  ALTER TABLE "Community"
    ADD CONSTRAINT "Community_adminUserId_fkey"
    FOREIGN KEY ("adminUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "Community"
    ADD CONSTRAINT "Community_requestedById_fkey"
    FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "Community_adminUserId_idx" ON "Community"("adminUserId");
CREATE INDEX IF NOT EXISTS "Community_requestedById_idx" ON "Community"("requestedById");

-- 4) Memberships
CREATE TABLE IF NOT EXISTS "CommunityMembership" (
  "id" TEXT NOT NULL,
  "communityId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "status" "MembershipStatus" NOT NULL DEFAULT 'EN_ATTENTE',
  "canCreateEvents" BOOLEAN NOT NULL DEFAULT false,
  "message" TEXT,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommunityMembership_pkey" PRIMARY KEY ("id")
);

DO $$ BEGIN
  ALTER TABLE "CommunityMembership"
    ADD CONSTRAINT "CommunityMembership_communityId_fkey"
    FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "CommunityMembership"
    ADD CONSTRAINT "CommunityMembership_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityMembership_communityId_userId_key"
  ON "CommunityMembership"("communityId", "userId");
CREATE INDEX IF NOT EXISTS "CommunityMembership_communityId_idx" ON "CommunityMembership"("communityId");
CREATE INDEX IF NOT EXISTS "CommunityMembership_userId_idx" ON "CommunityMembership"("userId");
CREATE INDEX IF NOT EXISTS "CommunityMembership_status_idx" ON "CommunityMembership"("status");

-- 5) Orphan events
ALTER TABLE "Event" ALTER COLUMN "communityId" DROP NOT NULL;
ALTER TABLE "Event" DROP CONSTRAINT IF EXISTS "Event_communityId_fkey";
ALTER TABLE "Event"
  ADD CONSTRAINT "Event_communityId_fkey"
  FOREIGN KEY ("communityId") REFERENCES "Community"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 6) Notification categories via swap-safe ADD in companion file risks — use new type merge
DO $$ BEGIN
  CREATE TYPE "NotificationCategory_new" AS ENUM (
    'EVENT_PROPOSAL',
    'EVENT_APPROVED',
    'EVENT_REJECTED',
    'EVENT_NEEDS_CHANGES',
    'EVENT_PUBLISHED',
    'EVENT_REGISTRATION',
    'EVENT_CANCELLED',
    'CONVENTION_EXPIRING',
    'CONVENTION_EXPIRED',
    'MISSING_REPORT',
    'REPORT_AVAILABLE',
    'ADMIN_ACTION',
    'SUPPORT_TICKET',
    'COMMUNITY_REQUESTED',
    'COMMUNITY_APPROVED',
    'COMMUNITY_REFUSED',
    'COMMUNITY_ADMIN_DESIGNATED',
    'MEMBERSHIP_REQUESTED',
    'MEMBERSHIP_ACCEPTED',
    'MEMBERSHIP_REFUSED',
    'MEMBERSHIP_SUSPENDED',
    'CAN_CREATE_EVENTS_GRANTED',
    'CAN_CREATE_EVENTS_REVOKED'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Notification"
  ALTER COLUMN "category" TYPE "NotificationCategory_new"
  USING ("category"::text::"NotificationCategory_new");

DROP TYPE IF EXISTS "NotificationCategory";
ALTER TYPE "NotificationCategory_new" RENAME TO "NotificationCategory";

-- 7) Preserve existing responsables as designated admins + accepted memberships
INSERT INTO "CommunityMembership" ("id", "communityId", "userId", "status", "canCreateEvents", "decidedAt", "createdAt", "updatedAt")
SELECT
  'mig_mbr_' || substr(md5(c."id" || u."id"), 1, 24),
  c."id",
  u."id",
  'ACCEPTEE'::"MembershipStatus",
  true,
  NOW(),
  NOW(),
  NOW()
FROM "Community" c
JOIN "User" u ON lower(u."email") = lower(c."responsibleEmail")
WHERE c."status"::text IN ('APPROUVEE', 'EN_ATTENTE')
ON CONFLICT ("communityId", "userId") DO NOTHING;

UPDATE "Community" c
SET "adminUserId" = u."id"
FROM "User" u
WHERE lower(u."email") = lower(c."responsibleEmail")
  AND c."adminUserId" IS NULL
  AND c."status"::text IN ('APPROUVEE', 'EN_ATTENTE');
