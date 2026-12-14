# Étude — Sécurité biométrique administrateur NEXORA

**Statut :** Passkeys WebAuthn **implémentées** pour les admins (Face ID / Windows Hello). Pas de reconnaissance faciale caméra.  
**Date :** 2026-12-14 (mise à jour implémentation)  
**Référentiel légal à croiser :** loi togolaise n° 2019-014 · RGPD (données biométriques = catégorie particulière)

---

## 1. Objectif

Renforcer l’accès `ADMIN_INSTITUT` au-delà de l’e-mail / Clerk / allowlist `NEXORA_ADMIN_EMAILS`, sans collecter ni stocker d’empreintes faciales ou digitales dans NEXORA.

## 2. Recommandation technique (niveau 2)

| Mécanisme | Avis |
|---|---|
| **Passkeys / WebAuthn** | **Recommandé** — biométrie locale (Windows Hello, Face ID, empreinte) gérée par l’OS ; NEXORA ne reçoit qu’une attestation cryptographique |
| MFA TOTP / SMS | Complément possible via Clerk |
| Reconnaissance faciale caméra + modèle serveur | **Non recommandé en l’état** — données biométriques sensibles, consentement, liveness, conservation, usurpation |

**Principe :** NEXORA ne doit pas recevoir ni stocker le visage ou l’empreinte. La biométrie reste sur l’appareil.

## 3. Niveau 1 déjà en place

- Clerk + identité Cursor  
- Allowlist `NEXORA_ADMIN_EMAILS`  
- RBAC serveur `isAdmin()`  
- Protection des routes `/admin/*`  

Une adresse e-mail seule **ne suffit pas** (allowlist obligatoire quand configurée).

## 4. Intégration Passkeys (livré)

1. **WebAuthn natif** (`@simplewebauthn`) — pas de template facial en base.  
2. UI admin : **Paramètres → Biométrie admin** — enregistrer / vérifier / supprimer.  
3. API : `/api/auth/passkeys/register`, `/authenticate`, `DELETE /api/auth/passkeys`.  
4. Journalisation `PASSKEY_REGISTERED` / `AUTHENTICATED` / `DELETED` dans `AuditLog`.  
5. Step-up obligatoire sur suppressions critiques : **backlog** (ne pas bloquer un admin sans appareil compatible pour l’instant).  
6. Alternative : connexion Clerk + allowlist reste le chemin principal.

## 5. Reconnaissance faciale directe — étude juridique / risques

| Question | Synthèse |
|---|---|
| Nécessité | Faible si Passkeys couvrent le besoin ; ROI sécurité / complexité discutable pour un hackathon / MVP institutionnel |
| Loi 2019-014 / RGPD | Données biométriques = traitement à risque élevé ; base légale, finalité limitée, minimisation, DPIA conseillée |
| Consentement | Explicite, libre, révocable ; information claire |
| Risques | Usurpation (photos), biais, fuite de templates, discrimination d’accès |
| Liveness | Obligatoire si caméra — sinon trivially bypassable |
| Stockage | Chiffrement, durée courte, droit à l’effacement |
| Alternative | Passkey / MFA — **obligatoire** |

**Conclusion :** ne pas mettre en production de collecte faciale NEXORA sans validation juridique IFT / DPO. Prioriser Passkeys.

## 6. Sécurité admin complémentaire (backlog)

- Journal connexions / appareils  
- Alertes tentatives suspectes  
- Rate-limit login  
- Step-up auth avant suppressions  

---

*Document de travail — ne constitue pas un avis juridique opposable.*
