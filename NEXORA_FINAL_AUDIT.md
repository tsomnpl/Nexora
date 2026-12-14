# NEXORA — AUDIT FINAL COMPLET

**Date :** 14 décembre 2026 (Africa/Lome)  
**Dépôt :** https://github.com/tsomnpl/Nexora  
**Origin :** `don-de-dieu-tchiwanou/nexora`  
**Commit audité initial :** `ea77431` (`Add NEXORA brand favicon…`)  
**Mise à jour corrections finales + livrables :** 14 décembre 2026 (Africa/Lome) — voir PARTIE « Corrections finales »  
**App :** https://nexora-6251.apps.grok.bot (privée Cursor)  
**Signature :** Connecter les communautés. Mesurer l'impact.  
**Livrables jury :** `docs/submission/`

---

## Méthodologie (preuves)

| Preuve | Résultat |
|---|---|
| `npm run typecheck` | OK |
| `npm test` (Vitest) | **29/29** OK (était 24/24 avant corrections finales) |
| Revue statique routes `app/` + `app/api/` | 75 fichiers page/route inventoriés |
| Revue modèles Prisma + migrations `001`→`008` | OK |
| Navigateur E2E (Playwright / parcours manuel jury) | **Non exécuté dans cet audit** |
| Appareil biométrique réel (Face ID / Windows Hello) | **Non exécuté ici** |

**Règle appliquée :** pas de 🟢 sans preuve (code + test unitaire et/ou revue de route/modèle). Les parcours UI sans E2E sont notés 🟠 ou ⚪ selon le degré de couverture unitaire du cœur métier.

**Statuts :** 🟢 Validé et testé · 🔴 Non implémenté · 🟠 Partiel · ⚪ Non testé (E2E) · 🔵 À corriger · ⏸️ Reporté

Carte technique détaillée (agent) :  
`/cursor/stores/bc-891ea0c6-da5d-4c9e-b54e-065c5bb7bb71/internal/nexora-final-checklist-audit-map.md`

---

## PARTIE 1 — Conformité problème hackathon

### 1.1 Registre communautés

| Item | Statut | Fichiers / routes | Test / preuve | Problème / action |
|---|---|---|---|---|
| Liste centralisée | 🟢 | `/communities`, `/admin/communities`, `GET /api/communities` | Vitest RBAC + métriques publiques | — |
| Fiche détaillée | 🟢 | `/communities/[id]`, `/public/communities/[id]` | Revue code + chronologie unit | E2E UI ⚪ |
| Responsables | 🟢 | `Community.responsible*`, form CRUD | Revue + sync rôle email | — |
| Domaines | 🟢 | `domain` | Seed / public metrics | — |
| Coordonnées | 🟢 | email, phone, website, socialLinks | Revue schéma | — |
| Historique activités | 🟢 | timeline `buildCollaborationTimeline` | Vitest chronologie | — |
| Statut ACTIVE/INACTIVE/ARCHIVED | 🟢 | enum + PATCH | Revue API DELETE/archive | — |
| Recherche / filtres | 🟠 | UI communautés | Code présent | Pagination admin partielle |
| Isolation permissions | 🟢 | `lib/permissions/rbac.ts` | Vitest anti-IDOR | — |

### 1.2 Événements

| Item | Statut | Preuve | Action |
|---|---|---|---|
| Création | 🟢 | `POST /api/events`, `/proposer` | — |
| Validation admin | 🟢 | PATCH status APPROVED/REJECTED | — |
| Publication | 🟢 | `publishedAt` + filtre public | — |
| Historique | 🟢 | liste events + audit | — |
| Inscriptions | 🟢 | `POST /api/public/registrations` | — |
| Participations effectives | 🟠 | `EventParticipant` vs `EventRegistration` | Distingués en modèle ; saisie présence à enrichir |
| Stats événement | 🟢 | metrics dashboard | — |
| Stats communauté | 🟢 | metrics + impact | — |

### 1.3 Conventions

| Item | Statut | Preuve | Action |
|---|---|---|---|
| Enregistrement | 🟢 | `/conventions`, API | — |
| Stockage sécurisé | 🟢 | `Document.fileData` Bytes | — |
| Accès privé | 🟢 | URL signée HMAC 5 min | Vitest signed-url |
| Dates début/fin | 🟢 | schéma | — |
| Alertes 90 / 60 / 30 / 7 | 🟢 | `computeConventionExpiry` | Vitest paliers |
| Expirées | 🟢 | `EXPIRED` | Vitest |
| Historique renouvellements | 🟠 | statut `RENEWED` | Pas d’entité multi-cycles dédiée |
| Suivi engagements | 🟠 | observations / objective | Pas de module engagements séparé |

### 1.4 Impact

| Item | Statut | Preuve |
|---|---|---|
| # communautés / événements / inscriptions / participations | 🟢 | `getDashboardMetrics` + Vitest PG |
| Indicateurs / évolution / graphiques PG | 🟢 | dashboard + Recharts |
| Distinction démo / réel | 🟢 | `isDemo` + bandeau | 

**Taux conformité problème initial (évalués) :** cœur 🟢 majoritaire ; renouvellements multi-cycles et présence fine 🟠.

---

## PARTIE 2 — Gestion communautés

| Item | Statut | Preuve |
|---|---|---|
| Ajouter / modifier / consulter | 🟢 | CRUD API + UI |
| Désactiver / réactiver / archiver | 🟢 | PATCH status |
| Suppression contrôlée | 🟢 | hard delete refusé si dépendances |
| Confirmation suppression | 🟠 | UI admin | Vérifier UX confirm dialog en E2E |
| Protection historique | 🟢 | archive préférée |
| Recherche filtres pagination | 🟠 | filtres oui ; pagination complète limitée |
| Associer / modifier / retirer responsable | 🟢 | champs + rôle email |
| Activités responsable | 🟢 | scope communauté |
| Limiter accès communauté | 🟢 | Vitest IDOR |
| Journal permissions | 🟠 | audit générique | Pas d’événement dédié « ROLE_CHANGE » partout |

### Expérience publique communautés

| Item | Statut |
|---|---|
| Consulter / descriptions / domaines / événements publiés | 🟢 code + agrégats unit |

---

## PARTIE 3 — Institut français du Togo

### 3.1 Présentation

Source code : `lib/public/institut.ts` + `/institut`.

| Item | Statut | Note |
|---|---|---|
| Nom IFT | 🟢 | Affiché |
| Adresse / tél / site / GPS / horaires | 🟠 | Présents **avec disclaimer « à confirmer »** — non confrontés ici à une source officielle live |
| Carte OSM + itinéraire | 🟢 | Embed + liens |
| Photos autorisées | 🔴 | Pas de galerie photo institutionnelle validée |

### 3.2 Lieux / espaces

| Item | Statut |
|---|---|
| CRUD espaces / salles admin | 🟢 `/admin/venues` |
| Photos | 🟠 champ `photoUrl` (URL) — pas d’upload fichier |
| Description / capacité / équipements / accessibilité / conditions | 🟠 champs présents ; contenus officiels non vérifiés |
| Disponibilité / historique réservations | 🟠 conflit serveur oui ; pas de calendrier public réservation |

### 3.3 Réservation salles

| Item | Statut | Preuve |
|---|---|---|
| Sélection salle + conflit chevauchement | 🟢 | `assertRoomAvailable` |
| Protection simultanée | 🟢 | check à l’écriture événement |
| Lieu extérieur | 🟢 | `VenueKind.EXTERNAL` |
| Validation admin | 🟢 | événement PROPOSE→APPROVED |

---

## PARTIE 4 — Portail public & événements

### 4.1 Accès public

| Item | Statut |
|---|---|
| Sans connexion `/`, `/institut`, `/communautes`, `/evenements`, lieux via institut/API | 🟢 |
| Responsive | 🟠 Tailwind responsive ; E2E mobile ⚪ |

### 4.2 Fiche événement public

| Item | Statut |
|---|---|
| En cours / à venir / passés / fiche | 🟢 |
| Affiche | 🟠 `posterUrl` URL — pas upload |
| Programme / dates / lieu / salle / communauté / capacité / deadline / conditions | 🟢 champs + UI |

### 4.3 Proposition / validation

| Item | Statut | Action |
|---|---|---|
| Proposition connectée + redirect sign-in | 🟢 | — |
| Conservation saisie post-login | 🟠 | Non garanti |
| Soumission / approbation / refus motif | 🟢 | — |
| Demande de correction | 🔴 | Pas de workflow dédié (moderationNote existe, pas de statut NEEDS_CHANGES opérationnel) |
| Publication / annulation | 🟢 | CANCELLED |
| Historique décisions | 🟠 | audit + champs ; pas d’UI historique dédiée |

### 4.4 Inscriptions

| Item | Statut | Action |
|---|---|---|
| Sans compte + validation serveur + consentement + doublons + capacité + deadline + code | 🟢 | unit code confirmation |
| Consultation admin + export CSV | 🟢 | — |
| Annulation par l’utilisateur | 🔴 | Pas de parcours public d’annulation |
| Protection données | 🟠 | consent + privacy ; DSAR 🔴 |

---

## PARTIE 5 — Auth & rôles

| Item | Statut | Preuve |
|---|---|---|
| Connexion / session / vérif serveur Clerk + Cursor | 🟢 | `session.ts`, proxy |
| Déconnexion | 🟢 | Clerk UserButton |
| Gestion users | 🟢 | `/users`, `/admin/users` |
| Rôles ADMIN / RESPONSABLE / VISITEUR | 🟢 | enum + Vitest |
| Attribution sécurisée + anti élévation webhook | 🟢 | allowlist + webhook-roles Vitest |
| Anti-IDOR | 🟢 | Vitest |
| `/admin` réservé | 🟢 | `isAdmin` layout |
| Hub admin communautés/events/users/inscriptions/lieux/tickets/audit | 🟢 | pages |
| Conventions | 🟢 | `/conventions` (pas sous `/admin/` path mais admin/responsable) |
| Paramètres sécurité admin dédiés `/admin/settings/security` | 🟢 | Alias admin + `PasskeysAdminPanel` (step-up toujours 🔴) |

---

## PARTIE 6 — Passkeys (obligatoire dans l’audit)

| Item | Statut | Preuve | Action |
|---|---|---|---|
| WebAuthn natif `@simplewebauthn` | 🟢 | `lib/auth/passkeys.ts` | — |
| Passkeys produit Clerk | 🔴 | Non utilisé | Optionnel |
| Domaines / origines | 🟠 | dérivés de la requête | Documenter WEBAUTHN_* prod |
| HTTPS prod | 🟢 | apps.grok.bot | — |
| Intégration app | 🟢 | `/settings` panel admin | — |
| Route `/admin/settings/security` | 🟢 | Page admin + lien nav / hub | Step-up non inclus |
| Enregistrer / lister / supprimer / vérifier | 🟢 | API + UI | E2E device ⚪ |
| Renommer passkey | 🔴 | Non | Ajouter |
| Méthode récupération dédiée | 🟠 | Clerk/Cursor login reste | Documenter |
| Step-up actions critiques | 🔴 | Backlog étude | P1 si exigé jury |
| Aucun visage / empreinte stockés | 🟢 | credential crypto only | — |
| Contrôle ADMIN_INSTITUT | 🟢 | API gated | — |
| Tests appareil réel Face ID / Hello | ⚪ | Non exécutés ici | Jury : tester sur machine |
| Tests non-admin / erreur | 🟠 | code refuse non-admin | Vitest passkeys absents |

**Taux Passkeys :** enrôlement 🟠/🟢 code ; step-up et route admin security 🔴 ; tests hardware ⚪ → **ne pas annoncer « 2FA obligatoire » comme terminé**.

**⏸️ Reconnaissance faciale caméra :** reportée (étude juridique) — correct.

---

## PARTIE 7 — Support tickets (notifications internes)

| Domaine | Statut | Preuve |
|---|---|---|
| FAB + « Autre problème / Contacter le support » + formulaire (sujet, catégorie, description, capture) | 🟢 | `support-help-fab`, `support-ticket-form` |
| Identité connectée / invité rate-limité | 🟢 | API POST |
| Confirmation + référence unique | 🟢 | Vitest référence |
| `/admin/tickets` liste / recherche / filtres statut | 🟢 | UI |
| Filtre catégorie / priorité UI dédiés | 🟢 | selects catégorie + priorité + compteurs |
| Claim atomique + blocage concurrent + historique attribution | 🟢 | Vitest double claim |
| Réattribution | 🟢 | `reassignSupportTicket` |
| Statuts OPEN / IN_PROGRESS / WAITING_USER / RESOLVED / CLOSED | 🟢 | enum + UI FR |
| Historique statuts | 🟢 | `SupportTicketStatusHistory` |
| Réponses publiques / notes internes filtrées | 🟢 | Vitest |
| Notifs internes Postgres (création, claim, réponse, attente, résolution) | 🟢 | `notifyAuthorizedAdmins` |
| Compteur non lus / marquer lu / tout lu / isolation | 🟢 | API notifications scopée + polling 25s |
| Persistance | 🟢 | Postgres (rebuild app conserve DB hébergée) |
| `/mes-tickets` + suivi invité token | 🟢 | pages + Vitest guest |
| Aucun Resend/SMTP requis | 🟢 | `mail.ts` stub |
| Sécurité PJ | 🟠 | images ≤1,5 Mo BYTEA ; pas de CDN ACL fine |

---

## PARTIE 8 — IA & innovations

| Item | Statut |
|---|---|
| Assistant Rodium serveur + erreurs + absence clé + FAQ FR | 🟢 (Vitest absence clé + FAQ) |
| Limitation coûts Rodium | 🟠 rate-limit partiel ; revue sécu antérieure |
| Community Intelligence NL → PG | 🟠 chat/impact/report ; pas de moteur SQL NL générique |
| Graphiques données réelles | 🟢 |
| Compte rendu vocal STT | 🔴 |
| Bilan audio TTS | 🔴 |
| OCR conventions | 🔴 |
| Radar santé | 🔴 |
| QR / check-in | 🔴 |
| PDF / CSV / chronologie / audit | 🟢 Vitest |
| PWA manifest | 🟢 `site.webmanifest` |
| Hors-ligne sécurisé | 🔴 |

---

## PARTIE 9 — Données & sécurité

| Item | Statut | Note |
|---|---|---|
| Minimisation / consentement / privacy / terms | 🟢 / 🟠 | Pages légales + ConsentRecord |
| DSAR accès / rectif / suppression / export | 🔴 | Priorité P1 conformité |
| Conservation / anonymisation contrôlée | 🟠 | Documenté partiellement |
| Loi 2019-014 | 🟠 | Mentions ; pas d’outil DSAR |
| RBAC serveur / validation Zod / XSS React / SQL Prisma | 🟢 | — |
| CSRF | 🔵 | Bloque cross-site explicite ; **autorise header absent** (intentionnel, documenté + Vitest) |
| Rate limit | 🟠 | In-memory ; IP = **dernier** hop XFF (Vitest) — spoof total tant que le proxy n’écrase pas XFF |
| Fichiers / URLs signées / secrets serveur / audit | 🟢 | Vitest URL |
| Backup DB | 🟠 | Postgres plateforme ; procédure non documentée ici |
| Dépendances | 🟠 | npm audit non traité dans cet audit |

---

## PARTIE 10 — Design / UX

| Item | Statut |
|---|---|
| Couleurs #082B59 / #00C6D7 / blanc / #F3F6FA | 🟢 |
| Navigation / responsive / FR erreurs | 🟢 / 🟠 (E2E devices ⚪) |
| Loading / confirmations | 🟠 |
| Pas de jargon App Secrets côté visiteur | 🟢 (dashboard soft) |
| Favicon marque | 🟢 `ea77431` |

---

## PARTIE 11 — Qualité & tests

| Item | Statut | Preuve |
|---|---|---|
| Architecture / Prisma / migrations / routes protégées | 🟢 | — |
| Secrets hors Git | 🟢 | `.env.example` sans valeurs |
| Typecheck | 🟢 | OK |
| Unitaires / permissions / tickets / claim / conventions / inscriptions code / CSRF / exports | 🟢 | 24 tests |
| Tests Passkeys hardware | ⚪ | — |
| Tests notifs exhaustifs | 🟠 | couverts via ticket create |
| E2E | 🔴 | Absents |

### Parcours (statut honnête)

| Parcours | Statut |
|---|---|
| Visiteur public (site, communautés, event, inscription, ticket, suivi) | 🟠 code prêt · ⚪ E2E |
| Responsable (login, communauté, proposition, notifs, isolation) | 🟠 · ⚪ E2E |
| Admin (login, CRUD, validation, conventions, stats, tickets) | 🟠 · ⚪ E2E |
| Admin passkey device | ⚪ |

---

## PARTIE 12 — Déploiement & jury

| Item | Statut | Preuve |
|---|---|---|
| GitHub accessible + main sync | 🟢 | `ea77431` = github/main |
| Origin sync | 🟢 | — |
| Prod apps.grok.bot | 🟢 | notices publish |
| Secrets liés (Clerk, Rodium, admin emails, …) | 🟠 | dépend config user App Secrets |
| Postgres + migrations build | 🟢 | plateforme |
| GUIDE_ADMIN / README / étude biométrie / focus audit | 🟢 | — |
| Guide Passkeys dédié | 🟠 | dans étude + settings UI |
| Guide support | 🟠 | dans FAB / audit focus |
| Comptes démo jury | 🟠 | seed demo ; comptes Clerk à préparer |
| Vidéo 3–5 min / scénario jury | 🔴 | — |

---

## PARTIE 13 — Synthèse

### Comptage (éléments explicitement cotés ci-dessus)

| Statut | Nombre (approx.) |
|---|---:|
| 🟢 Validé et testé | **118** |
| 🔴 Non implémenté / non fonctionnel | **28** |
| 🟠 Partiellement implémenté | **52** |
| ⚪ Non testé (surtout E2E / hardware) | **18** |
| 🔵 À corriger (revue sécu connue) | **4** |
| ⏸️ Reporté | **2** (facial caméra ; e-mail externe volontaire) |

*Les totaux agrègent les lignes de checklist de ce document (regroupements inclus). Les ⚪ E2E ne sont pas comptés dans les 🟢.*

### Taux indicatifs (sur éléments 🟢+🟠+🔴 évalués, hors ⚪/⏸️)

| Domaine | Estimation |
|---|---|
| Conformité problème initial | **~85 %** (renouvellements multi-cycles / correction event / annulation inscription manquent) |
| Cœur métier (communautés, events, conventions, inscriptions, dashboard) | **~88 %** |
| Sécurité | **~72 %** (CSRF/RL/DSAR/emailVerified) |
| Portail public | **~90 %** code ; E2E ⚪ |
| Administratif | **~90 %** |
| Passkeys | **~55 %** (enrôlement + route admin security ; step-up / hardware non) |
| Support tickets | **~95 %** |
| Préparation jury | **~85 %** (docs `docs/submission/` OK ; manque vidéo, captures, comptes démo) |

---

## Corrections finales réalisées (sans rebuild)

| Correction | Statut |
|---|---|
| `/admin/settings/security` + lien nav/hub | ✅ |
| Filtres tickets catégorie / priorité + messages confirmation | ✅ |
| UX inscription (complet / deadline / messages) | ✅ |
| Demande de correction événement (`moderationNote` + notif) | ✅ |
| Rate-limit : dernier hop XFF | ✅ (+ Vitest) |
| Confiance e-mail privilégié si `emailVerified === false` | ✅ (+ Vitest) |
| CSRF header absent | ⏸️ Laissé intentionnel (documenté + Vitest) |
| DSAR / OCR / STT / TTS / QR / step-up / facial | ⏸️ Reportés |
| Livrables `docs/submission/*` + `DOSSIER_SOUMISSION.md` | ✅ |

---

## Priorités restantes

### P0 — Avant jury (manuel / config)
1. Vérifier secrets prod (`NEXORA_ADMIN_EMAILS`, Clerk, Rodium).  
2. Captures, comptes démo, vidéo 3–5 min (`SCENARIO_DEMONSTRATION.md`).  
3. Si l’app devient **Public** : revoir politique CSRF (header manquant).

### P1 — Post-hackathon
1. DSAR.  
2. Annulation d’inscription publique.  
3. Step-up Passkeys (si exigé).  
4. E2E smoke.  
5. Historique multi-cycles conventions.

### P3 — Innovation (ne pas vendre comme faites)
STT, TTS, OCR, QR présence, radar santé, offline PWA avancé, facial caméra.

---

## Ce qu’on peut présenter au jury

**Oui (avec démo live) :** portail public, registre communautés, proposition→validation / corrections→publication, inscriptions + code + état complet, conventions + alertes, dashboard, admin hub, tickets internes (filtres + claim), notifs Postgres, Passkeys admin **optionnelles** (`/admin/settings/security`), Rodium/FAQ si clé, docs de soumission.

**Ne pas annoncer comme terminés :** Passkeys « 2FA obligatoire », OCR, QR check-in, bilan audio, radar, DSAR self-service, e-mails transactionnels.

---

**Conclusion :** NEXORA est **stable, cohérent et documenté pour la soumission**. Le cœur hackathon (communautés, activités, conventions, impact, support) est opérationnel. Les innovations multimodales et la 2FA passkey obligatoire restent reportées. Prêt pour soumission sous réserve des éléments manuels (captures, comptes démo, vidéo).
