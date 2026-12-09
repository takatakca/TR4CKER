# TR4CKER — déploiement

La procédure complète, étape par étape, est dans **`DEPLOY.md`** à la racine (gestes du propriétaire : Developer Dashboard
Clover, Coolify, variables, webhooks, suite Food Hub). Ce fichier n'en garde que l'état.

## État au 2026-12-09 (Taktak)

- **Non déployé.** `tr4cker.on2go.ca` ne résout pas (DNS); `on2go.ca` résout. Aucune preuve LIVE.
- Hébergement visé : Coolify, image Docker du dépôt (`Dockerfile`, copie de `docs/` incluse pour les pages légales), base **PostgreSQL Coolify** (`DATABASE_URL`). Pas de MongoDB, pas de WordPress.
- Courriel : l'app n'en envoie aucun. Si un envoi est ajouté un jour : SMTP seulement, jamais Resend.
- Variables : `DEPLOY.md` §5.1 (noms seulement). Aucune nouvelle variable depuis le 2026-10-28.
- Webhooks : événements O, P, A (`DEPLOY.md` §5.2 et §5.6).

## Contrôle après mise en ligne

1. `GET https://tr4cker.on2go.ca/api/health` → 200.
2. Installer sur un marchand de test réel (jamais `RNVTBYMCKXEJ1`), ouvrir `/app`.
3. Créer une livraison liée à une vraie commande Clover, suivre le lien livreur et le lien client sur deux téléphones.
4. Payer la commande avec pourboire dans Clover → colonne Clover « Payée » et écran Pourboires.
5. `/legal/confidentialite` et `/legal/privacy` → 200.
