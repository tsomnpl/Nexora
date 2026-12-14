# Guide administrateur NEXORA

## Accès

1. Connectez-vous (Clerk / identité Cursor selon l’hébergement).
2. Votre e-mail doit figurer dans `NEXORA_ADMIN_EMAILS` (Apps → App Secrets).
3. Ouvrez `/admin`.

## Modération des activités

1. Un organisateur soumet via `/proposer` → statut `PROPOSE` (invisible au public).
2. Dans `/events` (ou `/admin/events`) : approuver (`APPROVED`) et laisser `PUBLIC` pour publier.
3. Refus : statut `REJECTED` + motif (`rejectionReason`).
4. Une activité n’apparaît sur `/evenements` qu’en `APPROVED`/`COMPLETED` + `PUBLIC`.

## Inscriptions publiques

- Les visiteurs s’inscrivent depuis la fiche `/public/events/[id]` sans compte.
- Consultation / export CSV : `/admin/registrations`.

## Lieux & salles

- Gérer le registre : `/admin/venues`.
- Ne saisir que des informations vérifiées (adresse, capacité, équipements).

## Rôles

| Rôle | Accès |
|---|---|
| ADMIN_INSTITUT | Allowlist e-mail uniquement |
| RESPONSABLE_COMMUNAUTE | E-mail = responsable d’une communauté |
| VISITEUR | Portail public + aide |
