# NEXORA — Présentation officielle du projet

**Signature :** Connecter les communautés. Mesurer l'impact.

**Dépôt :** https://github.com/tsomnpl/Nexora  
**Application :** https://nexora-6251.apps.grok.bot

---

## Contexte du hackathon

NEXORA a été conçue dans le cadre du **Hackathon Les Pros de la Tech**, sur le défi « Portail des Communautés – Institut français du Togo ». L’objectif n’est pas de remplacer un simple calendrier d’événements, mais de fournir à l’Institut un **outil de pilotage institutionnel** : connaître les communautés, valider les activités, suivre les conventions, mesurer l’impact et traiter le support de façon traçable.

## L’Institut français du Togo

L’Institut français du Togo accompagne un écosystème dynamique de communautés technologiques, culturelles et citoyennes à Lomé et au-delà. Ces communautés organisent ateliers, meetups, hackathons et conférences. Sans registre partagé, la coordination reste fragmentée : propositions dispersées, conventions difficiles à suivre, impact peu mesurable.

## Problème initial identifié

- Absence d’un **registre centralisé** des communautés partenaires.
- Difficulté à **valider et publier** les activités de façon homogène.
- Inscriptions et présences **peu structurées**.
- Conventions et échéances **difficiles à surveiller**.
- Indicateurs d’impact **non consolidés**.
- Demandes de support **sans file d’attente ni attribution claire**.

## Objectifs de la solution

1. Centraliser le registre des communautés et leurs responsables.
2. Structurer le cycle de vie des événements (proposition → validation → publication → réalisation).
3. Permettre l’inscription publique et le suivi administratif des inscrits.
4. Sécuriser le dépôt et le suivi des conventions (alertes d’échéance).
5. Produire des indicateurs et rapports exploitables par l’Institut.
6. Offrir un support interne (tickets + notifications PostgreSQL) sans dépendance e-mail externe.
7. Renforcer l’accès administrateur (allowlist e-mail, Passkeys optionnelles).

## Publics concernés

| Public | Besoin principal |
|---|---|
| Visiteurs / citoyens | Consulter communautés et agenda, s’inscrire |
| Responsables de communauté | Proposer des activités, suivre leur validation, déclarer des résultats |
| Administrateurs Institut | Valider, piloter, conventions, tickets, utilisateurs, audit |
| Jury / partenaires | Comprendre la valeur institutionnelle en démonstration courte |

## Présentation des fonctionnalités

- **Portail public** : accueil, annuaire, agenda, fiches événement / communauté, proposition d’activité.
- **Administration** : tableau de bord, communautés, événements, inscriptions, lieux, utilisateurs, tickets, audit.
- **Conventions** : registre, documents privés, liens de téléchargement signés, alertes 90/60/30/7 jours.
- **Impact & rapports** : indicateurs PostgreSQL, graphiques, exports PDF / CSV.
- **Rodium.AI** : assistant et brouillons de comptes rendus (côté serveur, jamais simulé si non configuré).
- **Support** : tickets avec claim atomique, filtres, réponses, notifications internes uniquement.
- **Sécurité** : RBAC serveur, CSRF Sec-Fetch-Site, rate-limit, Passkeys admin (enrôlement, pas de step-up obligatoire).

## Valeur ajoutée pour l’Institut français

NEXORA transforme une collection d’activités isolées en **chaîne de pilotage** : qui propose, qui valide, qui publie, qui s’inscrit, quelles conventions sont actives, quel impact est mesuré, quelles demandes de support restent ouvertes. L’Institut dispose d’une vue unique, traçable et alignée sur ses pratiques institutionnelles.

## Innovations réellement disponibles

- Workflow de modération des activités avec notifications internes.
- Inscriptions publiques avec code de confirmation `NX-…`.
- Alertes déterministes d’échéance des conventions.
- Tickets support avec attribution exclusive (anti double-prise).
- Passkeys WebAuthn pour administrateurs (enregistrement / consultation / suppression).
- Assistant Rodium.AI branché uniquement si la clé serveur est présente.

## Résultats obtenus

- Plateforme Next.js 16 + Prisma / PostgreSQL opérationnelle.
- Suite de tests Vitest verte (RBAC, CSRF, rate-limit IP, confiance e-mail, tickets, exports, métriques).
- Documentation de soumission complète sous `docs/submission/`.
- Identité visuelle institutionnelle conservée (`#082B59` / `#00C6D7`).

## Perspectives d’évolution

Reportées volontairement (non simulées) : DSAR automatisé, OCR des conventions, STT/TTS, QR / présences avancées, radar de santé communautaire, step-up Passkeys obligatoire, reconnaissance faciale caméra, hors-ligne avancé. Ces pistes restent documentées dans l’état des fonctionnalités et l’audit final.
