-- Remap the local demo admin identity to the Cursor identity.dev viewer (sub = user:dev).
-- Removes any first-visitor "preview owner" claim that could escalate privileges.
UPDATE "User"
SET "clerkUserId" = 'cursor_preview_user:dev',
    "updatedAt" = NOW()
WHERE "id" = 'usr_admin_demo';

-- Demote any ADMIN account that was auto-created via the old first-visitor race
-- (Cursor preview identities), except the seeded institutional demo admin.
UPDATE "User"
SET "role" = 'VISITEUR',
    "communityId" = NULL,
    "updatedAt" = NOW()
WHERE "role" = 'ADMIN_INSTITUT'
  AND "id" <> 'usr_admin_demo'
  AND "clerkUserId" LIKE 'cursor_preview_%';

DELETE FROM "SystemSetting"
WHERE "key" = 'nexora_preview_owner_sub';
