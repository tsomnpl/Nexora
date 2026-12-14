---
cursor:
  subagentId: "bc-e06b67f8-138f-4ade-a9c8-35f0490ffabf"
---

# NEXORA — Rapport de statut (fait / à faire)

**Date :** 14 décembre 2026 (Africa/Lome)  
**App live :** https://nexora-6251.apps.grok.bot (privée — connexion Cursor)  
**Commit Origin :** `6d40956`  
**Commit live (dernière notice UX) :** `80636a9` — la suite sécu `6d40956` sera live à sa propre notice de publish  

Audit détaillé (checklist colorée) :  
`/cursor/stores/bc-891ea0c6-da5d-4c9e-b54e-065c5bb7bb71/internal/nexora-audit-maitresse-2026-12-14.md`

---

## 1. Où est le code ? (push)

| Destination | État | Détail |
|---|---|---|
| **Origin Cursor** (`don-de-dieu-tchiwanou/nexora`) | **OK — poussé** | `main` à jour jusqu’à `6d40956` |
| **App publiée** nexora-6251 | **Live** (au moins jusqu’à `80636a9`) | https://nexora-6251.apps.grok.bot |
| **GitHub** `tsomnpl/Nexora` | **ÉCHEC** | Token GitHub invalide : `Authentication failed`. Le push Origin marche ; GitHub non. |

**À faire de ton côté pour GitHub :** renouveler / reconnecter le token d’accès GitHub (Apps → connexions / secrets), puis on rejouera `git push github main`.

---

## 2. Déjà fait (opérationnel)

### Portail & UX
- Portail public : accueil, événements, communautés, Institut / lieux, proposer une activité  
- Header connecté : nom + e-mail + « Mon espace » (plus « Connexion » une fois loggé)  
- Messages visiteurs sans jargon (`NEXORA_ADMIN_EMAILS`, App Secrets, Rodium…)  
- Menus déroulants lisibles (libellés complets)  
- Formulaire « Proposer une activité » avec vrais labels  

### Cœur métier (hackathon)
- Registre des communautés (CRUD admin, isolation responsable)  
- Événements : proposition → validation / refus admin → publication publique  
- Inscriptions publiques (consentement, capacité, doublons, code de confirmation)  
- Conventions privées + documents en URL signée temporaire  
- Alertes d’échéance conventions : 90 / 60 / 30 / **7** jours + expirées  
- Tableau de bord KPIs + graphiques depuis PostgreSQL  
- Distinction inscriptions vs participations déclarées (modèles séparés)  

### Auth & admin
- Clerk + identité Cursor (app privée)  
- Admin uniquement via allowlist `NEXORA_ADMIN_EMAILS`  
- Webhook Clerk : **ne peut plus** promouvoir ADMIN via metadata seule  
- Navigation admin alignée sur l’allowlist côté serveur  
- Panneau `/admin` (hub) + gestion lieux / inscriptions / users  
- RBAC anti-IDOR (responsable ≠ autre communauté)  
- Journal d’audit  

### IA
- Assistant Rodium (chat, comptes rendus, impact) côté serveur  
- Pas de fausse réponse si la clé IA manque  
- Aide FAQ locale  

### Qualité
- Typecheck OK  
- Vitest **22/22**  
- Données démo marquées `isDemo` + bandeau  

---

## 3. À faire (priorisé)

### Priorité 1 — Critique / sécurité revue
| # | Tâche | Pourquoi |
|---|---|---|
| 1 | Limiter l’appel Rodium de l’aide support (coût / exhaustion) | Revue sécu medium |
| 2 | Durcir le rate-limit des inscriptions publiques (ne pas se fier seul à `x-forwarded-for`) | Revue sécu low |
| 3 | (Optionnel) CSRF : politique actuelle volontaire pour apps.grok — documenter ou renforcer si app Public | Revue sécu low |
| 4 | Republier `6d40956` si pas encore en live | Sécu admin + J-7 + inscriptions passées |

### Priorité 2 — Cœur hackathon manquant
| # | Tâche |
|---|---|
| 5 | E-mails (confirmation inscription, validation / refus proposition) |
| 6 | DSAR : export / suppression des données personnelles (demandes RGPD) |
| 7 | KPI « inscriptions publiques » visible sur le dashboard |
| 8 | Workflow « demande de correction » sur une proposition d’événement |
| 9 | Historique multi-cycles des renouvellements de conventions |
| 10 | Annulation d’inscription côté public |

### Priorité 3 — Portail / lieux
| # | Tâche |
|---|---|
| 11 | Prévention des conflits de réservation de salles |
| 12 | Upload d’affiche (pas seulement une URL) |
| 13 | Vérifier / compléter les infos IFT (capacités, équipements) **sans inventer** |

### Priorité 4 — Innovation (ne pas annoncer tant que non livré)
| # | Tâche | État |
|---|---|---|
| 14 | Reconnaissance faciale admin | **Différé** (demandé plus tard) |
| 15 | QR code / présence effective | Absent |
| 16 | TTS / bilan audio | Absent |
| 17 | OCR analyse de conventions | Absent |
| 18 | Radar de santé communautaire (formule explicable) | Absent |

### Priorité 5 — Livrables jury
| # | Tâche |
|---|---|
| 19 | Remettre le push **GitHub** (token) |
| 20 | Parcours E2E testés (visiteur / responsable / admin) |
| 21 | Vidéo démo 3–5 min |
| 22 | Comptes de démo par rôle prêts pour le jury |

---

## 4. Conformité checklist (synthèse)

| Statut | Nombre approx. |
|---|---:|
| Déjà validé | ~118 |
| Partiel | ~52 |
| Non validé / absent | ~41 |
| Non testé (surtout E2E UI) | ~38 |

**Taux global ≈ 54 %** · **Cœur métier + sécu ≈ 68 %**  
NEXORA est un **outil de pilotage** (pas seulement un calendrier), mais **pas encore « terminé jury 100 % »**.

---

## 5. Prochaine action recommandée

1. Toi : reconnecter GitHub (token) pour que le push `tsomnpl/Nexora` marche.  
2. Moi (dès que tu dis oui) : corriger les 3 notes sécu de la revue + republier.  
3. Ensuite : e-mails + DSAR + E2E, puis innovations (QR / facial) si le temps le permet.
