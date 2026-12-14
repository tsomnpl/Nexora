# NEXORA — Scénario de démonstration (3 à 5 minutes)

Objectif : montrer que NEXORA est un **outil de pilotage institutionnel**, pas seulement un calendrier.

## Déroulé recommandé

### 1. Le problème initial (20 s)

« L’Institut accompagne de nombreuses communautés. Sans registre partagé, validation, conventions et impact restent dispersés. »

### 2. Accueil public NEXORA (30 s)

Ouvrir `/`. Montrer la signature **Connecter les communautés. Mesurer l'impact.**, la vitrine et l’absence de données confidentielles.

### 3. Registre des communautés (30 s)

Ouvrir `/communautes` puis une fiche publique. Souligner domaines, responsables visibles autorisés, historique d’activités.

### 4. Consultation d’un événement (20 s)

Ouvrir `/evenements` → une fiche `/public/events/[id]`. Montrer capacité, limite d’inscription, indication **Complet** si applicable.

### 5. Inscription publique (30 s)

Remplir le formulaire d’inscription. Montrer le **code de confirmation**. Préciser : pas d’e-mail externe obligatoire.

### 6. Proposition d’une activité (30 s)

`/proposer` (ou création responsable). Insister : statut **en attente**, invisible au public.

### 7. Validation administrative (40 s)

Se connecter admin → `/events` ou `/admin/events`. Montrer **Valider**, **Corrections**, **Refuser**. Valider une proposition et rappeler la publication `APPROVED` + `PUBLIC`.

### 8. Tableau de bord et indicateurs (40 s)

`/dashboard` ou `/admin` : communautés, tickets ouverts, événements, inscriptions. Optionnel : `/impact` ou un graphique.

### 9. Conventions (30 s)

`/conventions` : une convention active, mention des alertes d’échéance. Ne pas promettre l’OCR.

### 10. Tickets et notifications internes (40 s)

Créer ou ouvrir un ticket → `/admin/tickets` : claim, filtre catégorie/priorité, message de confirmation. Ouvrir `/notifications` : **notifications PostgreSQL**, pas d’e-mail Resend.

### 11. Sécurité admin et Passkeys (30 s)

`/admin/settings/security` : montrer l’enrôlement / liste des passkeys. Dire clairement : **Passkeys disponibles, double authentification obligatoire (step-up) non activée**.

## Transitions simples

Public → inscription → proposition → admin validation → indicateurs → conventions → support → sécurité.

## À ne pas forcer en 5 minutes

OCR, STT/TTS, QR, radar, facial, DSAR, hors-ligne, step-up Passkeys.
