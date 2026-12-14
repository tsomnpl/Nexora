# NEXORA — État réel des fonctionnalités

Date de référence : 14 décembre 2026 (Africa/Lome).  
Règle : une fonctionnalité partielle n’est jamais présentée comme terminée.

## Terminées et testées (Vitest / typecheck)

| Fonctionnalité | Preuve |
|---|---|
| RBAC + anti-IDOR | Vitest |
| Allowlist admin `NEXORA_ADMIN_EMAILS` | Vitest + code session |
| Confiance e-mail rôles privilégiés | Vitest `email-trust` |
| CSRF Sec-Fetch-Site (bloque cross-site) | Vitest |
| Rate-limit IP dernier hop XFF | Vitest |
| Alertes échéance conventions | Vitest |
| Inscriptions / code confirmation | Vitest + API |
| Claim atomique tickets | Vitest |
| Isolation notes internes tickets | Vitest |
| Rodium.AI absent → pas de fake | Vitest |
| Exports PDF / CSV sécurisés | Vitest |
| URLs signées documents | Vitest |
| Métriques dashboard / portail | Vitest |
| Typecheck TypeScript | `npm run typecheck` OK |

**Résultat suite :** 29/29 tests Vitest (évolution depuis 24/24 après ajouts de régression sécurité).

## Opérationnelles mais non testées en E2E navigateur

| Fonctionnalité | Note |
|---|---|
| Portail public complet | Parcours UI non automatisé Playwright |
| Formulaires communautés / événements | Confirmations navigateur |
| Passkeys sur appareil réel | Face ID / Windows Hello non exécutés ici |
| Notifications cloche (polling) | Code + API ; E2E non joué |
| Proposition publique `/proposer` | Workflow code ; E2E non joué |
| Tableau de bord Recharts | Données réelles ; E2E non joué |

## Partielles

| Fonctionnalité | Limite honnête |
|---|---|
| Passkeys | Enrôlement OK ; **pas** de step-up obligatoire |
| CSRF | Header absent volontairement autorisé |
| Rate-limit | Mémoire processus ; pas de Redis partagé |
| Présences | Modèle participants ≠ check-in QR |
| Historique conventions multi-cycles | Statut `RENEWED` sans entité cycles dédiée |
| Filtres tickets | Statut + catégorie + priorité OK ; pas d’analytics tickets avancés |
| PJ tickets | Images ≤ ~1,5 Mo en base ; pas de CDN ACL |

## Reportées (non simulées)

- DSAR complet (export / rectification / suppression automatisés)
- OCR intelligent des conventions
- Transcription vocale (STT) et bilan audio (TTS)
- QR code / gestion avancée des présences
- Radar de santé communautaire
- Fonctionnement hors ligne avancé
- Reconnaissance faciale par caméra
- Step-up authentication complexe avec Passkeys
- Infrastructure documentaire avancée (stockage objet dédié)

## Non développées

- Envoi e-mail transactionnel (Resend / SMTP / Gmail) — **volontairement exclu**
- Passkeys produit Clerk comme substitut WebAuthn maison
- Renommage de passkey dans l’UI
- Deuxième bibliothèque de composants UI
