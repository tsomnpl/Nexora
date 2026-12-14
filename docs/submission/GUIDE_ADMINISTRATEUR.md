# NEXORA — Guide administrateur

Réservé au rôle **ADMIN_INSTITUT**.

## Connexion administrateur

1. Connectez-vous (Clerk ou identité Cursor selon l’hébergement).
2. Votre e-mail doit figurer **exactement** dans `NEXORA_ADMIN_EMAILS`.
3. L’e-mail doit être digne de confiance (vérifié ; ou non infirmé sous hébergement Cursor).
4. Ouvrez `/admin`. Sans allowlist correcte, vous restez Visiteur.

Ce n’est **pas** un serveur SMTP : `NEXORA_ADMIN_EMAILS` est uniquement la liste d’accès.

## Gestion des communautés

- Route : `/admin/communities` (ou `/communities`).
- Création, filtres, recherche, pagination.
- **Archivage** : confirmation explicite ; l’historique reste consultable admin.
- **Désactivation / réactivation** : réversibles.
- **Suppression définitive** : uniquement sans dépendances ; sinon archivez.

## Gestion des responsables

- Champ `responsibleEmail` sur la communauté.
- Un compte dont l’e-mail vérifié correspond devient `RESPONSABLE_COMMUNAUTE`.
- Utilisateurs : `/users` ou `/admin/users`.

## Gestion des événements

- `/events` ou `/admin/events`.
- **Valider** : `APPROVED` (+ publication si `PUBLIC`).
- **Demander des corrections** : note de modération, statut reste `PROPOSE`, notification `EVENT_NEEDS_CHANGES`.
- **Refuser** : `REJECTED` + motif.
- **Annuler** un événement déjà validé : `CANCELLED`.

## Gestion des inscriptions

- `/admin/registrations` : liste, recherche, export CSV.
- Les codes `NX-…` y sont visibles.

## Gestion des conventions

- `/conventions` : création, statuts, documents privés.
- Téléchargement via URL signée à durée limitée.
- Alertes d’échéance 90 / 60 / 30 / 7 jours (dashboard / métriques).

## Gestion des lieux

- `/admin/venues` : lieux et salles, capacités, contacts.

## Gestion des tickets

- `/admin/tickets`.
- Filtres : statut, **catégorie**, **priorité**, recherche texte.
- Compteurs : total / ouverts / priorité haute.
- **Prendre en charge** (claim atomique), répondre, note interne, attente utilisateur, résoudre, fermer, réattribuer.
- Messages de confirmation après attribution / résolution.

## Notifications internes

- `/notifications` : cloche dans la navigation, compteur non lus.
- Création ticket, claim, réponses, résolution : notifications PostgreSQL uniquement.
- Aucun Resend / SMTP requis.

## Paramètres de sécurité

- Route dédiée : `/admin/settings/security` (aussi accessible depuis le panneau admin et le menu).
- Équivalent Passkeys également sous `/settings` pour les admins.

## Passkeys et limites actuelles

**Disponible :** enregistrer, lister, supprimer, vérifier une passkey (Face ID / Windows Hello / etc.).

**Non disponible / non annoncé comme terminé :**

- Step-up obligatoire sur chaque action administrative critique.
- Obligation de passkey pour tous les admins.
- Récupération de compte dédiée hors Clerk / Cursor.
- Reconnaissance faciale par caméra applicative.

## Journal d’audit

- `/audit` : actions administratives tracées (sans secrets).
