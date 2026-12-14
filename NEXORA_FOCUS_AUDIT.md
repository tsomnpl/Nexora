# NEXORA — Audit de recentrage IFT (Phase 1)

**Date :** 2026-12-14 (Africa/Lome)  
**Dépôt unique :** `https://github.com/tsomnpl/Nexora` (checkout VM `/workspace`)  
**Branche auditée au départ :** `main` @ `09bf306` — *Ship public portal, registrations, venues, and /admin hub*  
**Méthode :** inspection code + schéma Prisma + routes + Vitest/typecheck. Les parcours UI live restent ⚪ tant qu’aucun E2E navigateur n’a été exécuté sur l’app publiée.  
**Légende :** 🟢 opérationnel · 🟠 partiel · 🔴 manquant / non conforme · ⚪ non testé (UI) · 🔵 à corriger maintenant

---

## 1. État du dépôt & déploiement

| Élément | Statut | Preuve |
|---|---|---|
| Branche active (avant travail) | 🟢 | `main` @ `09bf306` |
| Remote | 🟢 | `origin` → `github.com/tsomnpl/Nexora` (pas de remote `github` séparé ; Origin = GitHub) |
| Stack | 🟢 | Next.js + Clerk + Prisma/Postgres + Rodium serveur + Vitest (`package.json`, `prisma/schema.prisma`) |
| App Cursor publiée depuis ce checkout | 🟠 | `cursor-app.json` déclare Postgres ; `get-app-access` : **aucune app encore publiée depuis ce run** (historique `nexora-6251` hors de ce clone) |
| Clerk webhooks | 🔵 hors scope | `CLERK_WEBHOOK_SECRET` présent dans `.env.example` mais **non demandé** pour ce run |

---

## 2. Architecture (résumé)

- **Portail public** (sans login) : `/`, `/institut`, `/communautes`, `/evenements`, `/proposer`, `/public/*`, `/legal/*`
- **Auth** : Clerk (`app/(auth)/sign-in`, `sign-up`) + identité Cursor preview (`lib/auth/session.ts`)
- **Espace privé** : `app/(app)/*` — dashboard, communities, events, conventions, admin hub
- **API** : `app/api/**` — RBAC `lib/permissions/rbac.ts`, CSRF same-origin `lib/security/csrf.ts`, audit `lib/audit/logger.ts`
- **Données** : modèles Prisma `Community`, `Venue`/`Room`, `Event`, `EventRegistration`, `Convention`, `AuditLog`, …

---

## 3. Checklist recentrage (cibles utilisateur)

| Domaine | Statut | Preuve fichier/route/modèle | Notes |
|---|---|---|---|
| **Communities CRUD** | 🟠 | `app/api/communities/route.ts`, `[id]/route.ts` · UI `/communities` · modèle `Community` | Create/list/search/filter/sort/pagination/edit/archive OK. Pas de route `/admin/communities`. Pas de purge hard-delete avec dépendances. Désactivation/réactivation UI limitée (archive seulement). |
| **Responsables + RBAC** | 🟢 | `responsibleEmail` + `resolveOperationalRole` (`lib/auth/session.ts`) · anti-IDOR tests Vitest | Email responsable → `RESPONSABLE_COMMUNAUTE` isolé à sa communauté. |
| **IFT présentation** | 🟠 | `/institut` · seed venue `venue_ift_lome` | Page lieux/salles OK, mais **pas** de fiche IFT dédiée (adresse/GPS/tél/site/horaires) avec marquage « non vérifié ». Site seed `iftogo.org` ≠ hint `institutfrancais-togo.com`. |
| **Spaces / salles** | 🔵 | `Venue`/`Room` · `/admin/venues` · seed invente Auditorium + Salle polyvalente | Brief : **données réelles seulement**. Seed invente des salles → à désactiver jusqu’à validation admin. |
| **Conflits de réservation** | 🔴 | `POST /api/events` ne vérifie pas les chevauchements `roomId` | Absent. |
| **Lieu extérieur** | 🟢 | `VenueKind.EXTERNAL` · admin venues | Admin peut créer un lieu externe. |
| **Validation admin événements** | 🟢 | `EventStatus.PROPOSE` → admin approve · `/admin/events` | |
| **Inscriptions publiques** | 🟢 | `POST /api/public/registrations` · modèle `EventRegistration` | Consent, capacité, doublons, code confirmation (tests). |
| **Conventions** | 🟢 | `/conventions` · alertes J-90…J-7 | Privées + URLs signées. |
| **Dashboard métriques Postgres** | 🟠 | `lib/analytics/metrics.ts` · `/api/dashboard` | KPIs communautés/events/conventions OK. **Manque** inscriptions publiques vs participation réelle + propositions en attente dans les KPIs core. |
| **Portail public + nav** | 🟠 | `components/public/site-header.tsx` | Accueil / Événements / Communautés / Institut / Proposer / Connexion. **Manque** entrée **Lieux** séparée ; ordre ≠ brief. |
| **Proposer (auth + approval)** | 🟢 | `/proposer` force auth · statut `PROPOSE` | |
| **Admin security (Clerk + allowlist)** | 🟢 | `NEXORA_ADMIN_EMAILS` · `shouldGrantAdminRole` · `isAdmin()` vérifie allowlist | Email seul hors liste **ne** donne **pas** ADMIN. Metadata Clerk ADMIN refusée hors allowlist. |
| **Passkeys / WebAuthn** | 🔴 | aucune occurrence code | Étude + plan d’intégration requis ; pas d’implémentation biométrique stockée. |
| **Reconnaissance faciale caméra** | 🔴 volontaire | non implémentée | Étude légale/tech (loi Togo 2019-014) **sans** collecte — alternative passkey/MFA obligatoire. |
| **Logging / sessions / alertes** | 🟠 | `AuditLog` · notifications in-app | Pas de re-auth dédiée pour ops sensibles ; pas d’alertes sécu (nouveau device). |
| **Responsive** | ⚪ | classes Tailwind mobile sur header public | Pas d’E2E mobile. |
| **Design palette NEXORA** | 🟢 | `#082B59` / `#00C6D7` / blanc / `#F3F6FA` dans pages publiques | Style institutionnel. |
| **Tests** | 🟢/🟠 | `tests/nexora.test.ts` — **20** tests passent (baseline ce checkout) | Couvre RBAC, allowlist, CSRF, métriques, timeline, FAQ… Pas de tests conflit salles / purge communauté. |

---

## 4. Routes publiques vs admin (inventaire)

### Public
`/`, `/institut`, `/communautes`, `/evenements`, `/proposer`, `/public/communities/[id]`, `/public/events/[id]`, `/legal/privacy`, `/legal/terms`, `/sign-in`, `/sign-up`

### Privé / admin
`/dashboard`, `/communities`, `/communities/[id]`, `/events`, `/conventions`, `/users`, `/participants`, `/reports`, `/impact`, `/audit`, `/notifications`, `/settings`, `/assistant`, `/aide`, `/admin`, `/admin/events`, `/admin/registrations`, `/admin/users`, `/admin/venues`

### API clés
`/api/communities`, `/api/events`, `/api/venues`, `/api/public/*`, `/api/dashboard`, `/api/audit`, `/api/auth/me`, `/api/webhooks/clerk` (hors scope)

---

## 5. Priorités de correction (ce run)

1. 🔵 Désactiver salles inventées + fiche IFT non vérifiée (adresse/GPS/tél/horaires/site)
2. 🔵 Admin communautés : désactiver / réactiver / archiver / purge confirmée + historique audit + alias `/admin/communities`
3. 🔵 Détection de conflits de réservation de salle
4. 🔵 Nav publique Accueil · Institut · Communautés · Événements · Lieux · Proposer · Connexion
5. 🔵 Dashboard : inscriptions vs participation + propositions en attente
6. 🔵 Docs store : rapport utilisateur + étude passkeys + faisabilité faciale (loi 2019-014)
7. Tests unitaires des nouveaux comportements + push GitHub + publish

---

## 6. Ce qui fonctionne déjà (ne pas reconstruire)

Registre communautés + isolation responsable, cycle proposition/validation événements, inscriptions publiques, conventions + alertes, RBAC allowlist ADMIN, portail public de base, lieux admin, assistant Rodium serveur, journal d’audit, design palette.

---

## 7. Mises à jour après implémentation (même run)

Branche : `cursor/ift-refocus-admin-290d`  
Tests : Vitest **24/24** · typecheck OK

| Domaine | Nouveau statut | Preuve |
|---|---|---|
| Communities admin | 🟢→🟠 | `/admin/communities` · désactiver/réactiver/archiver/purge + history |
| IFT présentation | 🟢 | `/institut` + `lib/ift/presentation.ts` (UNVERIFIED) |
| Spaces inventés | 🟢 (désactivés) | `migrations/005_ift_refocus.sql` |
| Conflits réservation | 🟢 | `lib/events/room-conflicts.ts` + API events |
| Nav publique | 🟢 | Accueil/Institut/Communautés/Événements/Lieux/Proposer |
| Dashboard inscriptions | 🟢 | KPIs `publicRegistrations` / `attendedFromRegistrations` / `pendingProposals` |
| Passkeys | 🟠 étude | doc store `nexora-passkeys-webauthn-etude.md` |
| Face caméra | 🔴 volontaire + étude | doc store `nexora-reconnaissance-faciale-faisabilite.md` |
| E2E UI live | ⚪ | Non exécuté |
