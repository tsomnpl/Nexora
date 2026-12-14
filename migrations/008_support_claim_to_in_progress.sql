-- Utilise IN_PROGRESS ajouté dans 007 (transaction séparée obligatoire pour les enums PG)
UPDATE "SupportTicket"
SET "status" = 'IN_PROGRESS'
WHERE "status" = 'CLAIMED';
