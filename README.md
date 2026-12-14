# NEXORA — Connecter les communautés. Mesurer l'impact.

> **Plateforme de gestion des communautés développée dans le cadre du Hackathon Les Pros de la Tech** (« Portail des Communautés – Institut français du Togo »).

NEXORA est une plateforme institutionnelle full-stack dédiée à la centralisation, à la coordination, au suivi contractuel et à la mesure d'impact des communautés technologiques de Lomé.

**Rapport de statut (fait / à faire / push) :** [`docs/RAPPORT_STATUT.md`](./docs/RAPPORT_STATUT.md)  
**Livrables de soumission jury :** [`docs/submission/DOSSIER_SOUMISSION.md`](./docs/submission/DOSSIER_SOUMISSION.md)  
**Audit final :** [`NEXORA_FINAL_AUDIT.md`](./NEXORA_FINAL_AUDIT.md)

---

## 1. Architecture & Stack technique

| Couche | Technologies |
| --- | --- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS v4, shadcn/ui, Lucide Icons, Recharts |
| **Authentification** | Clerk (`@clerk/nextjs`, localisation `frFR`, webhook Svix `/api/webhooks/clerk`) |
| **Base de données** | Neon PostgreSQL + Prisma 7 ORM (`@prisma/adapter-pg`), avec fallback PostgreSQL embarqué PGlite en développement local sans configuration |
| **Intelligence Artificielle** | Rodium.AI (`https://api.rodiumai.io/v1/chat/completions`, exclusivement côté serveur dans `lib/ai/rodium.ts`) |
| **Validation & Formulaires** | Zod v4 + React Hook Form |
| **Exports** | PDF institutionnel (`jsPDF` + `jspdf-autotable`) & CSV sécurisé UTF-8 |
| **Tests** | Vitest (RBAC, échéances contractuelles, CSRF, Rodium.AI, PDF/CSV, intégration PostgreSQL/Prisma) |
| **Déploiement** | Vercel + Neon PostgreSQL (ou hébergement Apps) |

---

## 2. Modules implémentés

1. **Portail public (`/`)** : présentation de NEXORA, indicateurs publics autorisés calculés en direct, annuaire des communautés publiques, événements publics, mentions légales (`/legal/privacy`, `/legal/terms`). Aucune donnée privée ou convention n'est exposée.
2. **Dashboard institutionnel (`/dashboard`)** : KPIs temps réel PostgreSQL, filtres période/communauté, 6 graphiques Recharts, méthodologie de calcul transparente et alertes déterministes.
3. **Registre des communautés (`/communities`, `/communities/[id]`)** : recherche instantanée, filtres, tri, pagination, création/modification/archivage, fiche détaillée à 5 onglets (Vue générale, Événements, Conventions autorisées, Statistiques, Documents).
4. **Gestion des événements (`/events`)** : vue Tableau & vue Calendrier mensuel, proposition par responsable (`PROPOSE`), validation/refus par administrateur (`APPROVED`/`CANCELLED`), déclaration des résultats et comptes rendus avec brouillon assisté par Rodium.AI et validation humaine obligatoire.
5. **Registre sécurisé des conventions (`/conventions`)** : suivi des statuts (`DRAFT`, `ACTIVE`, `EXPIRING`, `EXPIRED`, `RENEWED`, `TERMINATED`), alertes automatiques à 90 / 60 / 30 jours et à expiration, dépôt de pièces privées en base et téléchargement exclusif via liens signés HMAC valables 5 minutes + vérification RBAC serveur.
6. **Participants & Impact (`/participants`, `/impact`)** : distinction nette entre *participations cumulées* et *participants uniques suivis*, déclarations anonymisées par tranche d'âge (minimisation RGPD & Loi togolaise n° 2019-014).
7. **Rapports institutionnels (`/reports`)** : génération mensuelle/trimestrielle/annuelle/communauté, prévisualisation, téléchargement PDF brandé NEXORA et exports CSV (événements, communautés, conventions).
8. **Intelligence Artificielle Rodium.AI (`/assistant`)** :
   - *Community Intelligence Assistant* (contexte JSON limité et autorisé extrait de PostgreSQL, aucun accès SQL direct)
   - *Générateur de comptes rendus d'événements* (éditable + validation humaine)
   - *Analyse d'impact stratégique*
   - *Alertes intelligentes déterministes* côté serveur
   - *Historique traçable des analyses* (`AIAnalysis` + `AuditLog`)
9. **Notifications (`/notifications`)**, **Gestion des utilisateurs & RBAC (`/users`)**, **Journal d'activité (`/audit`)**, **Paramètres & Consentements (`/settings`)**.

---

## 3. Rôles et sécurité (RBAC)

Trois rôles sont gérés exclusivement côté serveur (`lib/permissions/rbac.ts`) et synchronisés avec Clerk via `User.clerkUserId` :

- **`ADMIN_INSTITUT`** : accès transversal complet (communautés, validation d'événements, conventions, documents privés, rapports, Rodium.AI, utilisateurs, journal d'activité).
- **`RESPONSABLE_COMMUNAUTE`** : périmètre strictement isolé à sa communauté (`user.communityId`), peut proposer des événements (`PROPOSE`), déclarer des participants, rédiger des comptes rendus et consulter uniquement les conventions/documents explicitement partagés (`isSharedWithCommunity: true`).
- **`VISITEUR`** : consultation du portail public uniquement.

Sécurité mise en œuvre :
- Vérification d'autorisations sur chaque route API et Server Component (protection anti-IDOR).
- Protection CSRF (`Sec-Fetch-Site`) et limitation de débit (rate limiting) sur les routes sensibles et appels IA.
- Journaux d'audit nettoyés (aucun secret, mot de passe ou clé API n'est jamais journalisé).
- Conformité alignée sur les principes du RGPD et de la loi togolaise n° 2019-014 (sans se substituer à un audit juridique formel).

---

## 4. Installation locale

```bash
# 1. Installer les dépendances
npm install

# 2. Copier les variables d'environnement
cp .env.example .env.local

# 3. Générer le client Prisma
npm run db:generate

# 4. Lancer le serveur de développement
# Si DATABASE_URL n'est pas encore renseigné, NEXORA démarre automatiquement
# sur une base PostgreSQL locale embarquée (.pglite/) pré-remplie avec le jeu de démonstration fictif.
npm run dev
```

### Variables d'environnement (`.env.local`)

Consultez `.env.example` pour le détail de chaque variable :
- **Neon PostgreSQL** : `DATABASE_URL` (poolée), `DIRECT_URL` (directe pour migrations Prisma).
- **Clerk** : `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`.
- **Rodium.AI** : `RODIUM_API_KEY` (clé `rd_sk_...`), `RODIUM_BASE_URL` (`https://api.rodiumai.io/v1`), `RODIUM_MODEL` (`rodium/auto`).

### Logo officiel

Placez vos exports PNG haute résolution dans :
- `public/brand/nexora-logo.png`
- `public/brand/nexora-icon.png`
- `public/brand/nexora-logo-light.png`

En l'absence des fichiers PNG binaires, l'emblème vectoriel fidèle à la charte NEXORA (`#082B59` / `#00C6D7`) est affiché automatiquement.

---

## 5. Migrations, Seed & Tests

```bash
# Appliquer les migrations sur Neon PostgreSQL
npm run db:migrate

# Charger le jeu de données fictif de démonstration (idempotent)
npm run db:seed

# Lancer la suite de tests automatisés
npm test

# Vérifier TypeScript, ESLint et le build de production
npm run typecheck
npm run lint
npm run build
```

---

## 6. Déploiement sur Vercel + Neon + Clerk + Rodium.AI

1. **Base de données Neon** : créez un projet sur [neon.tech](https://neon.tech) et copiez `DATABASE_URL` (pooled) et `DIRECT_URL` (direct).
2. **Authentification Clerk** :
   - Créez une application sur [dashboard.clerk.com](https://dashboard.clerk.com).
   - Activez le français ou laissez `frFR` géré par NEXORA.
   - Créez vos comptes de test dans Clerk. Les rôles applicatifs sont résolus côté serveur (pas via le navigateur).
   - Optionnel : webhook Clerk (`CLERK_WEBHOOK_SECRET`) — hors scope tant qu'il n'y a pas de domaine custom.
3. **Admins Institut** : définissez `NEXORA_ADMIN_EMAILS` (emails séparés par virgule). **Seuls ces emails** reçoivent `ADMIN_INSTITUT`. Sur Cursor Apps, liez ce secret dans [Apps → App Secrets](https://cursor.com/dashboard/apps/security/secrets). Les responsables sont reconnus si leur email = `responsibleEmail` d'une communauté.
4. **Rodium.AI** : générez une clé `rd_sk_...` sur votre compte Rodium.AI et ajoutez `RODIUM_API_KEY` dans les variables d'environnement serveur Vercel.
5. **Déploiement Vercel** : importez le dépôt GitHub sur Vercel, renseignez les variables ci-dessus et déployez (`npm run build` génère Prisma, compile Next.js et applique les migrations SQL automatiquement).

---

## 7. Portail public & administration

- **Public (sans compte)** : `/`, `/evenements`, `/communautes`, `/institut`, fiches `/public/events/[id]` (inscription), `/public/communities/[id]`.
- **Proposer une activité** : `/proposer` (connexion requise) → statut `PROPOSE` → validation admin → publication (`APPROVED` + `PUBLIC`).
- **Admin** : `/admin` (dashboard), `/admin/events` → `/events`, `/admin/users` → `/users`, `/admin/registrations`, `/admin/venues`.
- **Allowlist admin** : `NEXORA_ADMIN_EMAILS` (emails séparés par virgule).

Vocabulaire produit ↔ code : *en attente* = `PROPOSE`, *publié* = `APPROVED` + `visibility=PUBLIC`, *refusé* = `REJECTED`.

---

## 8. Parcours de démonstration recommandé pour le jury (3 à 5 min)

1. **Portail public (`/`)** : montrer la vitrine institutionnelle, les chiffres en direct et l'absence totale de données confidentielles.
2. **Tableau de bord (`/dashboard`)** : montrer les 6 graphiques Recharts, le filtre par période/communauté et les alertes déterministes (conventions à 20 j / 45 j, compte rendu manquant).
3. **Parcours complet création → impact** :
   - Créer une communauté dans `/communities`.
   - Créer ou valider un événement dans `/events`.
   - Déclarer des participants anonymisés dans `/participants` et observer la mise à jour des compteurs.
   - Télécharger un document de convention par lien signé dans `/conventions`, puis basculer sur le rôle `RESPONSABLE_COMMUNAUTE` pour démontrer l'isolation RBAC en direct.
   - Interroger **Rodium.AI** dans `/assistant` (ou générer un brouillon de compte rendu modifiable).
   - Générer un rapport trimestriel dans `/reports` et télécharger le **PDF NEXORA** + **CSV**.
