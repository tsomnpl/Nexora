-- NEXORA — Portail public : salles, inscriptions, champs événement, statuts

-- Enums
DO $$ BEGIN
  CREATE TYPE "RegistrationStatus" AS ENUM ('CONFIRMED', 'CANCELLED', 'WAITLIST', 'ATTENDED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "VenueKind" AS ENUM ('INSTITUT', 'EXTERNAL');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- EventStatus: add REJECTED if missing
DO $$ BEGIN
  ALTER TYPE "EventStatus" ADD VALUE 'REJECTED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- NotificationCategory extensions
DO $$ BEGIN
  ALTER TYPE "NotificationCategory" ADD VALUE 'EVENT_NEEDS_CHANGES';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TYPE "NotificationCategory" ADD VALUE 'EVENT_PUBLISHED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TYPE "NotificationCategory" ADD VALUE 'EVENT_REGISTRATION';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
DO $$ BEGIN
  ALTER TYPE "NotificationCategory" ADD VALUE 'EVENT_CANCELLED';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "Venue" (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL UNIQUE,
  "kind" "VenueKind" NOT NULL DEFAULT 'INSTITUT',
  "address" TEXT NOT NULL,
  "city" TEXT NOT NULL DEFAULT 'Lomé',
  "country" TEXT NOT NULL DEFAULT 'Togo',
  "description" TEXT NOT NULL DEFAULT '',
  "phone" TEXT,
  "email" TEXT,
  "website" TEXT,
  "mapUrl" TEXT,
  "accessInfo" TEXT,
  "openingHours" TEXT,
  "photoUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "Venue_kind_idx" ON "Venue"("kind");
CREATE INDEX IF NOT EXISTS "Venue_isActive_idx" ON "Venue"("isActive");

CREATE TABLE IF NOT EXISTS "Room" (
  "id" TEXT PRIMARY KEY,
  "venueId" TEXT NOT NULL REFERENCES "Venue"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'Salle',
  "description" TEXT NOT NULL DEFAULT '',
  "capacity" INTEGER,
  "equipment" TEXT NOT NULL DEFAULT '',
  "accessibilityNotes" TEXT,
  "usageConditions" TEXT,
  "photoUrl" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("venueId", "slug")
);

CREATE INDEX IF NOT EXISTS "Room_venueId_idx" ON "Room"("venueId");
CREATE INDEX IF NOT EXISTS "Room_isActive_idx" ON "Room"("isActive");

ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "venueId" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "roomId" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "program" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "participationConditions" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "capacity" INTEGER;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "registrationDeadline" TIMESTAMP(3);
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "externalRegistrationUrl" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "posterUrl" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "contactName" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "contactEmail" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "contactPhone" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "moderationNote" TEXT;
ALTER TABLE "Event" ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);

DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "Event" ADD CONSTRAINT "Event_roomId_fkey"
    FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE INDEX IF NOT EXISTS "Event_venueId_idx" ON "Event"("venueId");
CREATE INDEX IF NOT EXISTS "Event_roomId_idx" ON "Event"("roomId");
CREATE INDEX IF NOT EXISTS "Event_publishedAt_idx" ON "Event"("publishedAt");

CREATE TABLE IF NOT EXISTS "EventRegistration" (
  "id" TEXT PRIMARY KEY,
  "eventId" TEXT NOT NULL REFERENCES "Event"("id") ON DELETE CASCADE,
  "confirmationCode" TEXT NOT NULL UNIQUE,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "organization" TEXT,
  "consentAccepted" BOOLEAN NOT NULL DEFAULT false,
  "status" "RegistrationStatus" NOT NULL DEFAULT 'CONFIRMED',
  "notes" TEXT,
  "cancelledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE ("eventId", "email")
);

CREATE INDEX IF NOT EXISTS "EventRegistration_eventId_idx" ON "EventRegistration"("eventId");
CREATE INDEX IF NOT EXISTS "EventRegistration_email_idx" ON "EventRegistration"("email");
CREATE INDEX IF NOT EXISTS "EventRegistration_status_idx" ON "EventRegistration"("status");
CREATE INDEX IF NOT EXISTS "EventRegistration_createdAt_idx" ON "EventRegistration"("createdAt");

-- Lieu institutionnel de base (informations génériques vérifiables à compléter par l'admin)
INSERT INTO "Venue" ("id", "name", "slug", "kind", "address", "city", "country", "description", "website", "mapUrl", "isActive", "createdAt", "updatedAt")
SELECT
  'venue_ift_lome',
  'Institut français du Togo',
  'institut-francais-du-togo',
  'INSTITUT',
  'Avenue du Général de Gaulle, Lomé',
  'Lomé',
  'Togo',
  'Établissement culturel et de coopération de l''Institut français au Togo. Les salles et capacités exactes sont à renseigner et valider par l''administration NEXORA.',
  'https://iftogo.org',
  'https://www.openstreetmap.org/search?query=Institut%20fran%C3%A7ais%20Lom%C3%A9',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Venue" WHERE "id" = 'venue_ift_lome');

INSERT INTO "Room" ("id", "venueId", "name", "slug", "category", "description", "capacity", "equipment", "isActive", "createdAt", "updatedAt")
SELECT
  'room_ift_auditorium',
  'venue_ift_lome',
  'Auditorium',
  'auditorium',
  'Auditorium',
  'Espace de diffusion et de rencontres. Capacité et équipements à confirmer par l''administration.',
  NULL,
  '',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Room" WHERE "id" = 'room_ift_auditorium');

INSERT INTO "Room" ("id", "venueId", "name", "slug", "category", "description", "capacity", "equipment", "isActive", "createdAt", "updatedAt")
SELECT
  'room_ift_polyvalente',
  'venue_ift_lome',
  'Salle polyvalente',
  'salle-polyvalente',
  'Salle polyvalente',
  'Salle modulable pour ateliers et formations. Capacité à confirmer par l''administration.',
  NULL,
  '',
  true,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM "Room" WHERE "id" = 'room_ift_polyvalente');
