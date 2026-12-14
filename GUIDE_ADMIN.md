# Guide administrateur NEXORA

## Accès

1. Connectez-vous (Clerk / identité Cursor selon l’hébergement).
2. Votre e-mail de connexion doit figurer **exactement** dans `NEXORA_ADMIN_EMAILS`
   (Apps → App Secrets : https://cursor.com/dashboard/apps/security/secrets ).
   Exemple de valeur : `ddtchiwanou@gmail.com,autre@ift.tg`
   Sans cette valeur, ou avec une faute de frappe, vous restez **Visiteur**.
   Ce n’est **pas** un serveur d’envoi d’e-mails (SMTP) : c’est uniquement la
   liste des comptes autorisés admin. Rechargez `/dashboard` après modification.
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
