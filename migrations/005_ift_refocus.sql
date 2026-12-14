-- NEXORA — recentrage IFT : mettre à jour le lieu institutionnel,
-- désactiver les salles inventées (capacité/équipement non confirmés).

UPDATE "Venue"
SET
  "address" = 'Avenue du Général de Gaulle, Quartier Administratif, Lomé',
  "phone" = '+228 22 53 58 00',
  "website" = 'https://institutfrancais-togo.com',
  "mapUrl" = 'https://www.openstreetmap.org/?mlat=6.12433&mlon=1.21612#map=17/6.12433/1.21612',
  "openingHours" = 'Lun–Sam 09:00–13:00 & 14:30–17:30 (indicatif — non vérifié)',
  "accessInfo" = 'GPS indicatif non vérifié : 6.12433 N / 1.21612 E',
  "description" = 'Établissement culturel et de coopération. Les coordonnées, horaires et espaces ci-dessous sont indicatifs jusqu''à validation officielle par l''administration NEXORA. Aucune salle n''est inventée : seuls les espaces validés apparaissent actifs.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'venue_ift_lome';

-- Salles seed inventées : désactivées jusqu'à confirmation admin
UPDATE "Room"
SET
  "isActive" = false,
  "description" = 'Espace non confirmé — désactivé. L''administration doit créer/activer uniquement des salles réellement existantes.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" IN ('room_ift_auditorium', 'room_ift_polyvalente');
