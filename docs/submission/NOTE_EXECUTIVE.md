# NEXORA — Note de présentation exécutive

**Connecter les communautés. Mesurer l'impact.**

## Le problème

L’Institut français du Togo travaille avec de nombreuses communautés technologiques. Sans outil commun, le registre des partenaires, la validation des activités, le suivi des conventions et la mesure d’impact restent fragmentés.

## La solution

**NEXORA** est une plateforme de **pilotage institutionnel** : portail public, validation administrative, inscriptions, conventions sécurisées, indicateurs d’impact, tickets de support internes et assistant Rodium.AI.

## Les utilisateurs

- **Public** : consulte et s’inscrit sans compte obligatoire.
- **Responsable de communauté** : propose et suit ses activités.
- **Administrateur Institut** : valide, pilote, traite le support, consulte l’audit.

## Fonctionnalités principales

Registre des communautés · Cycle de vie des événements · Inscriptions publiques · Conventions & alertes · Dashboard & rapports · Tickets internes · Passkeys admin (optionnelles) · Rodium.AI (si configuré).

## Architecture générale

Next.js 16 (App Router) · TypeScript · PostgreSQL + Prisma · Clerk (+ identité Cursor sur l’hébergement Apps) · RBAC serveur · Rodium.AI côté serveur · notifications internes Postgres (pas d’envoi e-mail externe requis).

## Impact attendu

Une vision consolidée pour l’Institut : qui sont les communautés, quelles activités sont publiées, combien d’inscriptions, quelles conventions arrivent à échéance, quelles demandes de support sont ouvertes.

## Perspectives

Consolider la conformité (DSAR), enrichir les présences (QR), et renforcer l’authentification forte (step-up) — sans compromettre la stabilité de la version actuelle.
