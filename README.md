# CartePro

Dispositif d'avantages salariés dématérialisés (simulation fonctionnelle) — projet
Epitech **G-SVR-500-LIL-5-1-survivor-3**.

> !! Les spécifications actuelles proviennent uniquement du `brief_cartepro.pdf`
> (cahier des charges fonctionnel v1.0). Elles sont **partielles** et seront
> complétées. Toute la chaîne CI/CD décrite ici est volontairement **modulaire**
> pour absorber les futures décisions (stack, découpage des services, etc.).

## Périmètre (résumé du brief)

Trois espaces :

| Espace | Fonctions clés |
| --- | --- |
| Salarié | Solde temps réel, historique, génération QR code de paiement, recherche de partenaires |
| Partenaire | Création/gestion de compte (validation admin), encaissement (scan/saisie QR), tableau de bord financier, catalogue |
| Administration (Ministère) | Validation des partenaires, gestion des comptes, tableau de bord national, abondements employeurs |

Contraintes structurantes : web responsive, backend + base relationnelle, API REST
documentée, auth multi‑rôles avec sessions, HTTPS obligatoire, QR à usage unique ou
validité ≤ 5 min, transactions immuables après validation, endpoint public de
consultation du solde (JSON), génération QR < 2 s, catalogue paginé.

Jalons : **S1** preuve de concept (revue vendredi) — **S2** version finale (revue
technique jeudi + keynote vendredi).

## Organisation du dépôt

Ce dépôt (`CartePro`, privé) est le **dépôt de travail**. Le dépôt école
(`G-SVR-500-LIL-5-1-survivor-3`) est le **dépôt de livraison** : le job `mirror`
de `ci.yml` le tient en miroir complet de `CartePro` à chaque push sur `main`.

## Stack

- **Frontend** (racine du dépôt) : Vite + React + TypeScript + Tailwind CSS.
- **Backend** (`server/`) : Express + TypeScript, API REST connectée à PostgreSQL via `pg`.
- **Base de données** : PostgreSQL, lancée via Docker Compose.

## Démarrer en local

```bash
# 1. Base de données
docker compose up -d

# 2. Backend (dans un terminal)
cd server && npm install && npm run dev

# 3. Frontend (dans un autre terminal, depuis la racine)
npm install && npm run dev
```

Le frontend est servi sur `http://localhost:5173`, l'API sur `http://localhost:3000`
(healthcheck : `GET /api/health`), Postgres sur `localhost:5432`.
