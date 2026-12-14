-- Mise à jour fiche lieu IFT (indications de travail — à confirmer officiellement)
UPDATE "Venue"
SET
  "address" = 'Avenue du Général de Gaulle, Quartier Administratif',
  "phone" = '+228 22 53 58 00',
  "website" = 'https://institutfrancais-togo.com',
  "openingHours" = 'Lun–Sam 09:00–13:00 / 14:30–17:30 (à confirmer)',
  "mapUrl" = 'https://www.openstreetmap.org/?mlat=6.12433&mlon=1.21612#map=17/6.12433/1.21612',
  "description" = 'Établissement culturel et de coopération. Coordonnées GPS indiquées : 6.12433 N, 1.21612 E (sources de travail — à valider officiellement). Capacités et équipements des salles à confirmer par l''administration.',
  "updatedAt" = CURRENT_TIMESTAMP
WHERE "id" = 'venue_ift_lome';
