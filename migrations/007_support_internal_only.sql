-- Support tickets : notifications internes uniquement (pas d'e-mail externe)
-- Statuts enrichis, catégorie, priorité, historiques, pièces jointes, suivi invité

DO $$ BEGIN
  CREATE TYPE "SupportTicketCategory" AS ENUM (
    'ACCOUNT', 'LOGIN', 'COMMUNITY', 'EVENT', 'REGISTRATION', 'TECHNICAL', 'OTHER'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "SupportTicketPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "SupportTicketStatus" ADD VALUE 'IN_PROGRESS';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TYPE "SupportTicketStatus" ADD VALUE 'WAITING_USER';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "SupportTicket"
  ADD COLUMN IF NOT EXISTS "category" "SupportTicketCategory" NOT NULL DEFAULT 'OTHER',
  ADD COLUMN IF NOT EXISTS "priority" "SupportTicketPriority" NOT NULL DEFAULT 'NORMAL',
  ADD COLUMN IF NOT EXISTS "closedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "accessTokenHash" TEXT,
  ADD COLUMN IF NOT EXISTS "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "SupportTicketMessage"
  ADD COLUMN IF NOT EXISTS "attachmentName" TEXT,
  ADD COLUMN IF NOT EXISTS "attachmentMime" TEXT,
  ADD COLUMN IF NOT EXISTS "attachmentData" BYTEA;

CREATE TABLE IF NOT EXISTS "SupportTicketAssignmentHistory" (
  "id" TEXT PRIMARY KEY,
  "ticketId" TEXT NOT NULL REFERENCES "SupportTicket"("id") ON DELETE CASCADE,
  "fromAdminId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "toAdminId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "actorUserId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "SupportTicketAssignmentHistory_ticketId_idx"
  ON "SupportTicketAssignmentHistory"("ticketId");
CREATE INDEX IF NOT EXISTS "SupportTicketAssignmentHistory_createdAt_idx"
  ON "SupportTicketAssignmentHistory"("createdAt");

CREATE TABLE IF NOT EXISTS "SupportTicketStatusHistory" (
  "id" TEXT PRIMARY KEY,
  "ticketId" TEXT NOT NULL REFERENCES "SupportTicket"("id") ON DELETE CASCADE,
  "fromStatus" "SupportTicketStatus",
  "toStatus" "SupportTicketStatus" NOT NULL,
  "actorUserId" TEXT REFERENCES "User"("id") ON DELETE SET NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "SupportTicketStatusHistory_ticketId_idx"
  ON "SupportTicketStatusHistory"("ticketId");
CREATE INDEX IF NOT EXISTS "SupportTicketStatusHistory_createdAt_idx"
  ON "SupportTicketStatusHistory"("createdAt");
CREATE INDEX IF NOT EXISTS "SupportTicketStatusHistory_toStatus_idx"
  ON "SupportTicketStatusHistory"("toStatus");

CREATE INDEX IF NOT EXISTS "SupportTicket_category_idx" ON "SupportTicket"("category");
CREATE INDEX IF NOT EXISTS "SupportTicket_priority_idx" ON "SupportTicket"("priority");
CREATE INDEX IF NOT EXISTS "SupportTicket_requesterUserId_idx" ON "SupportTicket"("requesterUserId");
CREATE INDEX IF NOT EXISTS "SupportTicket_lastActivityAt_idx" ON "SupportTicket"("lastActivityAt");
CREATE INDEX IF NOT EXISTS "SupportTicket_accessTokenHash_idx" ON "SupportTicket"("accessTokenHash");
CREATE INDEX IF NOT EXISTS "SupportTicketMessage_isInternal_idx" ON "SupportTicketMessage"("isInternal");
CREATE INDEX IF NOT EXISTS "Notification_userId_isRead_idx" ON "Notification"("userId", "isRead");

-- Colonnes e-mail externe : plus utilisées (conservées nullable pour ne pas casser les anciennes lignes)
ALTER TABLE "SupportTicket" ALTER COLUMN "emailNotifyStatus" DROP NOT NULL;
ALTER TABLE "SupportTicket" ALTER COLUMN "emailNotifyStatus" DROP DEFAULT;
