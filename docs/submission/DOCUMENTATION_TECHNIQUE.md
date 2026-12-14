# NEXORA — Documentation technique

## Architecture

Application monolithique **Next.js 16 App Router** :

- Interfaces React (portail public + espace connecté).
- Routes API (`app/api/**`) pour les mutations et lectures métier.
- Accès données via **Prisma 7** vers **PostgreSQL** (Neon en prod, PGlite en local sans `DATABASE_URL`).
- Auth : **Clerk** et, sur hébergement Cursor Apps, **identité Cursor** (`cursor/identity.ts`).
- IA : **Rodium.AI** exclusivement côté serveur (`lib/ai/rodium.ts`).

```
Navigateur → Next.js (RSC / Client) → API Routes → Prisma → PostgreSQL
                              ↘ Clerk / Cursor Identity
                              ↘ Rodium.AI (HTTPS serveur)
```

## Stack réellement utilisée

| Couche | Technologie |
|---|---|
| UI | React 19, Tailwind CSS, shadcn/ui, Lucide, Recharts |
| Framework | Next.js 16.5 |
| Langage | TypeScript |
| ORM / DB | Prisma 7, PostgreSQL, `@prisma/adapter-pg`, PGlite |
| Auth | `@clerk/nextjs`, Cursor identity |
| Passkeys | `@simplewebauthn/server` + browser |
| Validation | Zod, React Hook Form |
| Exports | jsPDF, CSV UTF-8 |
| Tests | Vitest |

## Structure des dossiers (principale)

| Chemin | Rôle |
|---|---|
| `app/` | Pages App Router (public, auth, espace app, admin) |
| `app/api/` | Routes API métier |
| `components/` | UI (admin, public, settings, support, layout) |
| `lib/auth/` | Session, allowlist admin, Passkeys, confiance e-mail |
| `lib/permissions/` | RBAC |
| `lib/support/` | Tickets |
| `lib/security/` | CSRF, rate-limit, URLs signées |
| `lib/ai/` | Rodium.AI |
| `prisma/` | `schema.prisma`, seed |
| `migrations/` | SQL versionnées |
| `tests/` | Vitest |
| `docs/submission/` | Livrables jury |

## Clerk

- Clés : `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, optionnel `CLERK_WEBHOOK_SECRET`.
- Pages `/sign-in`, `/sign-up`.
- Session résolue dans `lib/auth/session.ts` ; les rôles applicatifs ne sont **pas** lus depuis le navigateur pour élévation admin.
- Webhook `/api/webhooks/clerk` : synchronisation utilisateurs ; admin refusé hors allowlist.

## PostgreSQL et Prisma

- Schéma : `prisma/schema.prisma`.
- Client généré : `generated/prisma`.
- Migrations SQL dans `migrations/` (001 → 008) + scripts `npm run db:migrate` / `scripts/migrate.mjs` au build.
- Seed démo : `npm run db:seed` (`prisma/seed.ts`).

## Rôles et permissions

Rôles enum : `ADMIN_INSTITUT`, `RESPONSABLE_COMMUNAUTE`, `VISITEUR`.

- **Admin** : e-mail dans `NEXORA_ADMIN_EMAILS` **et** e-mail considéré digne de confiance (`lib/auth/email-trust.ts`).
- **Responsable** : e-mail vérifié égal à `Community.responsibleEmail`.
- Contrôles : `lib/permissions/rbac.ts` (anti-IDOR testé).

## Rodium.AI

- Variables : `RODIUM_API_KEY`, `RODIUM_BASE_URL`, `RODIUM_MODEL`.
- Routes : `/api/ai/*`.
- Si la clé est absente : réponse honnête `NOT_CONFIGURED` (jamais de fausse génération).

## Routes principales

**Public :** `/`, `/evenements`, `/communautes`, `/institut`, `/proposer`, `/public/events/[id]`, `/public/communities/[id]`, `/support/suivi`, `/legal/*`

**Connecté :** `/dashboard`, `/communities`, `/events`, `/conventions`, `/participants`, `/impact`, `/reports`, `/assistant`, `/notifications`, `/settings`, `/mes-tickets`, `/aide`, `/audit`, `/users`

**Admin :** `/admin`, `/admin/communities`, `/admin/events`, `/admin/registrations`, `/admin/venues`, `/admin/users`, `/admin/tickets`, `/admin/settings/security`

## Modèles de données (aperçu)

User · Community · Event · EventRegistration · EventParticipant · Venue · Room · Convention · Document · Notification · SupportTicket · SupportTicketMessage · SupportTicketStatusHistory · WebAuthnCredential · AuditLog · AIAnalysis · ConsentRecord · …

## Sécurité

- CSRF : `assertSameOriginWrite` — refuse `Sec-Fetch-Site` cross-site / same-site ; **autorise l’absence d’en-tête** (intentionnel pour outils / proxys).
- Rate-limit mémoire : `checkRateLimit` ; IP via `clientIpFromRequest` (**dernier** hop `X-Forwarded-For`).
- Documents : téléchargement par URL signée HMAC à durée courte.
- Passkeys : enrôlement admin uniquement ; **pas** de step-up obligatoire sur les actions critiques.
- Aucun secret ne doit figurer dans le dépôt ni dans cette documentation.

## Déploiement

- Hébergement actuel : Cursor Apps (`nexora-6251.apps.grok.bot`, accès privé Cursor).
- Build : `prisma generate` + `next build` + migrations (`npm run build`).
- Secrets applicatifs via le tableau de bord Apps / variables d’environnement de la plateforme — jamais collés dans le chat.

## Variables d’environnement à configurer

Noms uniquement (valeurs hors documentation) :

- `DATABASE_URL`, `DIRECT_URL`
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`
- `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`
- `RODIUM_API_KEY`, `RODIUM_BASE_URL`, `RODIUM_MODEL`
- `NEXORA_ADMIN_EMAILS`
- `NEXT_PUBLIC_APP_URL`
- Optionnel : `WEBAUTHN_RP_ID`, `WEBAUTHN_ORIGIN`
- Hébergement Cursor : `CURSOR_APP_ID` (fourni par la plateforme)
