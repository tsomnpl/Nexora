# NEXORA — Focus audit (Institut / communautés / admin / support)

**Dépôt :** https://github.com/tsomnpl/Nexora · Origin `don-de-dieu-tchiwanou/nexora`  
**App live :** https://nexora-6251.apps.grok.bot  
**Statuts :** 🟢 VALIDÉ · 🔴 NON VALIDÉ · 🟠 PARTIEL · ⚪ NON TESTÉ · 🔵 À CORRIGER

---

## Synchronisation

| Cible | État |
|---|---|
| Origin Cursor | 🟢 poussé avec ce lot |
| GitHub `tsomnpl/Nexora` | 🟢 poussé avec ce lot (si token OK) |
| App nexora-6251 | 🟠 republier après ce commit |

---

## Support tickets — notifications internes (lot actuel)

**Décision :** aucun Resend / SMTP / SendGrid / Mailgun. Tout passe par PostgreSQL (`Notification` + tickets).

| # | Exigence | Statut | Preuve |
|---|---|---|---|
| S1 | Bulle « Autre problème / Contacter le support » | 🟢 | `support-help-fab.tsx` |
| S2 | Formulaire sujet / catégorie / description / capture | 🟢 | `support-ticket-form.tsx` |
| S3 | Identité Clerk si connecté ; e-mail + rate-limit si invité | 🟢 | `POST /api/support/tickets` |
| S4 | Ticket Postgres + référence unique non triviale | 🟢 | `lib/support/tickets.ts` · `NEX-YYYYMMDD-HEX` |
| S5 | Notifications **personnelles** à chaque admin autorisé | 🟢 | `notifyAuthorizedAdmins` |
| S6 | `/admin/tickets` liste / filtres / recherche / détail | 🟢 | `admin-tickets-client.tsx` |
| S7 | Prise en charge **atomique** exclusive | 🟢 | `UPDATE … WHERE claimedById IS NULL` + test double claim |
| S8 | Réattribution + historique | 🟢 | `SupportTicketAssignmentHistory` |
| S9 | Statuts OPEN / IN_PROGRESS / WAITING_USER / RESOLVED / CLOSED | 🟢 | enum + UI FR |
| S10 | Historique de statuts | 🟢 | `SupportTicketStatusHistory` |
| S11 | Réponse publique vs note interne | 🟢 | `isInternal` + filtre propriétaire |
| S12 | `/mes-tickets` propriétaire | 🟢 | page + API mine |
| S13 | Suivi invité ref + jeton (hash) | 🟢 | `/support/suivi` · `accessTokenHash` |
| S14 | Centre notifs isolé + polling 25s | 🟢 | scope `userId` · `AppShell` |
| S15 | Zéro dépendance e-mail pour fonctionner | 🟢 | `mail.ts` stub · tests sans Resend |

### Migrations

- `006_support_tickets_passkeys.sql` (base tickets + passkeys)
- `007_support_internal_only.sql` (catégorie, priorité, historiques, PJ, token)
- `008_support_claim_to_in_progress.sql` (CLAIMED → IN_PROGRESS)

### Routes

| Méthode | Chemin | Rôle |
|---|---|---|
| POST/GET | `/api/support/tickets` | Création publique rate-limitée / liste admin |
| GET/PATCH | `/api/support/tickets/[id]` | Admin ou propriétaire |
| GET | `/api/support/tickets/mine` | Connecté |
| POST | `/api/support/tickets/guest` | Invité (lookup / reply) |
| GET/PATCH | `/api/notifications` | Isolé par utilisateur |

### Tests exécutés

```
npm run typecheck  → OK
npm test           → 24/24 (dont claim exclusif, notes internes filtrées, jeton invité, résolution)
```

### Limites / reste

- Compteur notifs : polling 25s (pas de WebSocket).
- Pièces jointes : images ≤ ~1,5 Mo en BYTEA (pas de CDN).
- Admins notifiés = comptes `ADMIN_INSTITUT` actifs (+ filtre allowlist si configurée) ; un e-mail allowlist jamais connecté n’a pas encore de ligne `User` → pas de notif jusqu’à première connexion.
- Step-up passkey sur actions critiques : encore backlog (passkeys enregistrables dans Paramètres).

---

## Checklist focus métier (rappel)

| # | Exigence | Statut |
|---|---|---|
| 1–9 | Communautés, IFT, salles, events, inscriptions, conventions, dashboard, allowlist | 🟢 / 🟠 selon lignes précédentes |
| 10 | Passkeys admin | 🟢 enregistrer / vérifier (Paramètres) |
| 10b | Reconnaissance faciale caméra | 🔴 non (Passkeys privilégiés) |

---

## Fichiers créés / modifiés (support interne)

**Créés :** `migrations/007_*`, `008_*`, `lib/support/categories.ts`, `app/(app)/mes-tickets/*`, `app/support/suivi/*`, `components/support/my-tickets-client.tsx`, `guest-ticket-track-client.tsx`, `app/api/support/tickets/mine|guest/*`

**Réécrits / étendus :** `lib/support/tickets.ts`, `lib/notifications/service.ts`, `lib/support/mail.ts` (désactivé), UI admin tickets, FAB, formulaire, notifications API, `proxy.ts`, tests, `.env.example`
