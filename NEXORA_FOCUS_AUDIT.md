# NEXORA — Focus audit (Institut / communautés / admin)

**Dépôt de référence :** https://github.com/tsomnpl/Nexora  
**Branche locale :** `main`  
**Commit local / Origin :** (à jour après push de cette livraison)  
**GitHub remote :** **en retard** — dernier commit GitHub connu `09bf306` ; push bloqué (token invalide). Origin Cursor est à jour.  
**App live :** https://nexora-6251.apps.grok.bot  

**Statuts :** 🟢 VALIDÉ · 🔴 NON VALIDÉ · 🟠 PARTIEL · ⚪ NON TESTÉ · 🔵 À CORRIGER

---

## Synchronisation

| Cible | État |
|---|---|
| Origin Cursor `don-de-dieu-tchiwanou/nexora` | 🟢 poussé |
| GitHub `tsomnpl/Nexora` | 🔵 token invalide — reconnecter pour sync |
| App nexora-6251 | 🟢 déployée (republier après ce lot) |

---

## Checklist focus

| # | Exigence | Statut | Preuve | Test |
|---|---|---|---|---|
| 1 | Gestion communautés (CRUD + archive) | 🟢 | `/communities`, `/admin/communities`, `PATCH/DELETE /api/communities/[id]` | Vitest RBAC + typecheck |
| 1b | Désactiver / réactiver | 🟢 | PATCH `status` INACTIVE/ACTIVE · UI admin | Code |
| 1c | Suppression définitive contrôlée | 🟢 | `DELETE ?mode=hard` refuse si dépendances | Code |
| 2 | Responsables | 🟢 | `responsibleEmail` + sync rôle · `/users` | Unit allowlist |
| 3 | Présentation IFT | 🟢 | `/institut` + `lib/public/institut.ts` (mentions « à confirmer ») | Code |
| 4 | Espaces / salles | 🟠 | `/admin/venues` · Venue/Room · capacités null si non confirmées | Unit schema |
| 4b | Conflits de réservation | 🟢 | `lib/events/room-availability.ts` sur POST/PATCH events | Unit à étendre |
| 5 | Événements + validation admin | 🟢 | PROPOSE → APPROVED | Unit public listing |
| 6 | Inscriptions publiques | 🟢 | `/api/public/registrations` | Unit confirmation |
| 7 | Conventions | 🟢 | `/conventions` + alertes J-7 | Unit expiry |
| 8 | Dashboard + inscriptions vs participations | 🟢 | `publicRegistrations` KPI | Unit metrics |
| 9 | Sécurité admin allowlist | 🟢 | `NEXORA_ADMIN_EMAILS` · webhook hardened | Unit |
| 10 | Passkeys / biométrie | 🟠 | Étude `docs/ETUDE_BIOMETRIE_ADMIN.md` — pas encore branché | Doc |
| 10b | Reconnaissance faciale caméra | 🔴 | Non implémentée (étude seulement) | — |
| 11 | Responsive | ⚪ | Layouts Tailwind | E2E manquant |
| 12 | Déploiement | 🟢 | App privée Cursor + Postgres | Publish notices |

---

## Ce qui existait déjà

Portail public, registre communautés, events, conventions, venues basiques, RBAC, Rodium, admin hub, inscriptions.

## Corrigé / ajouté (cette refocalisation)

- `/admin/communities`  
- Hard delete protégé + désactiver/réactiver UI  
- Page Institut centrée (adresse, GPS, tél., horaires, carte OSM, itinéraire) avec disclaimer  
- Conflits de salles  
- KPI inscriptions publiques  
- Rodium aide réservé admin/responsable (FAQ pour tous)  
- Étude biométrie admin  
- Migration `005_institut_venue_contacts.sql`

## Reste à faire

1. Reconnecter token GitHub et pousser  
2. Implémenter Passkeys Clerk (après validation)  
3. E-mails transactionnels · DSAR  
4. E2E parcours  
5. Photos espaces / upload affiches  
6. Facial caméra : **uniquement** après validation juridique (voir étude)

## Tests automatisés

`npm run typecheck` · `npm test` (suite Vitest étendue)

*Ne jamais cocher 🟢 sans preuve de test.*
