# NEXORA — Configuration et installation

## Prérequis

- Node.js 20+ recommandé
- npm
- Compte Clerk (ou hébergement Cursor Apps avec identité)
- PostgreSQL (Neon recommandé) pour la production
- Clé Rodium.AI optionnelle pour l’assistant

## Installation du projet

```bash
git clone https://github.com/tsomnpl/Nexora.git
cd Nexora
npm install
```

## Configuration des variables d’environnement

```bash
cp .env.example .env.local
```

Renseignez **vos** valeurs (ne committez jamais `.env.local`).

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | PostgreSQL poolée (app) |
| `DIRECT_URL` | PostgreSQL directe (migrations) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clé publique Clerk |
| `CLERK_SECRET_KEY` | Secret Clerk serveur |
| `CLERK_WEBHOOK_SECRET` | Webhook Clerk (optionnel) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Défaut `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Défaut `/sign-up` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL` | Défaut `/dashboard` |
| `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL` | Défaut `/dashboard` |
| `RODIUM_API_KEY` | Clé Rodium.AI (`rd_sk_…`) |
| `RODIUM_BASE_URL` | Défaut `https://api.rodiumai.io/v1` |
| `RODIUM_MODEL` | Défaut `rodium/auto` |
| `NEXORA_ADMIN_EMAILS` | Allowlist admins (virgules) |
| `NEXT_PUBLIC_APP_URL` | URL publique de l’app |
| `WEBAUTHN_RP_ID` | Optionnel Passkeys |
| `WEBAUTHN_ORIGIN` | Optionnel Passkeys |

Sur Cursor Apps, liez les secrets via le tableau de bord Apps — ne les collez pas dans le chat.

## Connexion à PostgreSQL

1. Créez un projet Neon (ou autre Postgres).
2. Copiez l’URL poolée dans `DATABASE_URL` et l’URL directe dans `DIRECT_URL`.
3. Sans `DATABASE_URL` en local, NEXORA utilise **PGlite** (`.pglite/`).

## Migrations Prisma

```bash
npm run db:generate
npm run db:migrate
# optionnel jeu démo :
npm run db:seed
```

Au build production, `npm run build` régénère Prisma, compile Next.js et applique les migrations.

## Lancement en développement

```bash
npm run dev
```

Ouvrez l’URL locale affichée par Next.js. Préférez un port non saturé si besoin (`next dev -p 3457`).

## Lancement des tests

```bash
npm run typecheck
npm test
```

Objectif : suite Vitest verte (29 tests à la date de ce document).

## Déploiement

1. Configurer les variables sur la plateforme (Vercel, Cursor Apps, etc.).
2. Définir `NEXORA_ADMIN_EMAILS` avec les e-mails des administrateurs Institut.
3. Déployer depuis la branche `main` après `typecheck` + `test` verts.
4. Vérifier `/health` si exposé, puis `/` et `/sign-in`.

**Ne publiez pas** une nouvelle version production sans migrations sûres et tests verts.
