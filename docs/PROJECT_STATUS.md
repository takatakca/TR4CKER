# TR4CKER by TAKATAK — état du projet

Mis à jour le 2026-12-09 par Taktak (Claude, Claude Code). Sources : ce dépôt, `WORKLOG.md`, PR #5, #6 et #7 (branche
`feat/clover-order-sync-and-tips`), dossier Drive « tr4cker » et fiche Clover du 2026-10-30.

## En une phrase

Le code de l'app est complet pour les paliers Base et Premium et vérifié (typecheck, 81 tests, build, parcours complet sur
un serveur local relié à un faux Clover). **L'app n'est pas en ligne** : `tr4cker.on2go.ca` ne résout pas (vérifié le
2026-12-09) et la fiche Clover `EB2EPCWEJBZ82` reste un brouillon.

## Vérifié (preuve)

| Point | Preuve |
|---|---|
| Typecheck, tests, build | `npm run typecheck` OK · `npm test` 5 fichiers, 81 tests OK · `npm run build` OK (Next.js 16.4.6), 2026-12-09 |
| Dépendances | `npm audit --omit=dev` : 0 vulnérabilité après la mise à jour de Next.js 16.4.2 → 16.4.6 |
| Installation Clover, création de livraison, commande Clover lue | serveur `next start` local + faux Clover : connexion OAuth → `/app`; POST `/api/deliveries` avec un ID de commande → `clover.paymentState = OPEN`, total 34,50 $ |
| Parcours livreur et client sur téléphone (390 × 844) | Playwright : ES par défaut (navigateur es-MX), prénom « Karim », « Recogido », bascule FR visible côté client, code à 6 chiffres, mauvais code refusé, bon code → « Entregado », formulaire d'avis affiché |
| Pourboire lu dans Clover | commande payée avec pourboire de 6,00 $ → relue à la livraison → écran Pourboires : Karim 1 livraison, 6,00 $; colonne Clover : « Payée · 34,50 $ · pourboire 6,00 $ » |
| API sans secret | GET `/api/deliveries` : aucune clé `*Hash`, `*Salt`, `*Sealed` |
| Loi 25 | avis sur `/t` et `/c` en FR/EN/ES nommant Pierre Lévesque; `/legal/confidentialite` et `/legal/privacy` → 200, lien affiché sur l'accueil |
| Bulle d'aide | 40 px en bas à droite; sur un écran court qu'on fait défiler, elle s'efface chaque fois qu'un bouton ou un champ passe dessous (13 positions, 5 chevauchements, 0 bulle visible par-dessus) |
| Kit commun | aucun fichier du kit partagé modifié (contrôle par liste de chemins) |

## Pas vérifié / bloqué

- **LIVE** : aucun déploiement Coolify ni enregistrement DNS pour `tr4cker.on2go.ca` (`on2go.ca` résout, le sous-domaine non). Geste du propriétaire.
- **Fiche Clover** : brouillon; Site URL, EULA, captures et vidéo manquent; la vidéo exige le produit en ligne (script au Drive).
- **Webhooks Clover réels** : non testés en production (dépend du déploiement).

## Fonctions par palier

- **Base** : liens privés livreur/client, position toutes les 20 s, code de remise à 6 chiffres, commande Clover liée (payée / à encaisser), commandes directes Food Hub.
- **Premium** : avis (4–5 → Google, 1–3 privés), pourboires par livreur et par livraison.
- **VIP** : pourboire en ligne et paiement en ligne à la porte — dépendent des clés Ecommerce Clover du marchand (non fait).
## Succession de finalisation — 2026-12-14 (ChatGPT GPT-6.2)

### État GitHub revérifié

- main demeure à 82b4d247b388ce9fb00039ab4f562b45e8fe5cf8.
- PR #7 demeure ouverte, non fusionnée, non brouillon, branche feat/clover-order-sync-and-tips, HEAD a9c9e7801588e56f24790c666593ce3920b68fb1. Elle inclut les changements des PR #5 et #6.
- CI exacte du HEAD : run 49302107226 « Verify TR4CKER » — succès. Job verify complet.
- Vérifications du run : npm ci, npm audit --omit=dev, npm run typecheck, npm test et npm run build tous réussis.
- Audit : 0 vulnérabilité de production. Tests : 5 fichiers, 82 tests réussis.
- Ajouts de cette relève : test de non-divulgation dans tests/deliveries.test.ts pour les sept champs secrets (hashes, sels, copies chiffrées des liens et du PIN); le test confirme que les liens privés attendus restent disponibles au tableau de bord marchand. Le workflow .github/workflows/verify.yml exécute maintenant l'audit des dépendances de production.

### Vérification de production

- Tentatives de lecture fraîche de https://tr4cker.on2go.ca/api/health, de l'accueil et des deux routes légales : le navigateur de recherche n'a pas pu accéder à l'hôte; le fetch web a renvoyé invalid_url. Ce ne sont pas des réponses HTTP du serveur et elles ne prouvent pas un statut DNS actuel.
- Dernière preuve directe consignée dans les notes du 9 décembre : tr4cker.on2go.ca ne résolvait pas et aucune application Coolify n'existait alors. Aucun élément frais ne permet aujourd'hui de certifier une résolution DNS, un déploiement, un /api/health 200 ou un SHA de production.
- config/app.config.json conserve portalStatus: draft pour Clover EB2EPCWEJBZ82. Aucun changement au portail Clover, aucun secret ou identifiant de production ajouté, aucune écriture marchand, aucun paiement ou webhook réel.

### Décision / prochain pas exact

- Code et CI : prêts au niveau de la PR #7; PAS LIVE.
- Pré-requis externe : l'opérateur propriétaire doit confirmer/établir le DNS tr4cker.on2go.ca et la ressource Coolify + PostgreSQL 16, puis configurer les variables runtime dans Coolify (jamais dans Git).
- Ensuite, Matt révise/fusionne PR #7 (elle inclut #5 et #6), déploie, puis vérifie /api/health avec storageMode=postgres et missing=[], les routes publiques et le SHA exact.
- Portail Clover : Site URL, callback OAuth, webhook + code d'authentification, événements O/P/A, EULA et Privacy URL restent à configurer. L'acceptation réelle doit utiliser un marchand autorisé; le marchand RNVTBYMCKXEJ1 reste strictement en lecture seule.
- Aucun merge, déploiement, achat, changement DNS, action de portail Clover, paiement, courriel, SMS ou message externe n'a été effectué dans cette relève.


## Relève du 2026-12-14 (soir) — Taktak (Claude, Claude Code)

Ajout seulement : rien de ce qui précède n'est modifié. Repris par-dessus la relève ChatGPT du matin (test de non-divulgation, audit de dépendances en CI).

### Preuves fraîches (HEAD `a6603b5`)

- GitHub : PR #7 ouverte, non fusionnée; `main` toujours à `82b4d247`. CI du HEAD : run 49303020639, job `verify` = success (2026-12-14 13:58 UTC).
- Local, même HEAD : `npm ci` OK · `npm audit --omit=dev` : 0 vulnérabilité · `next@16.4.6` · typecheck OK · 5 fichiers / 82 tests OK · build OK (`/t/[token]`, `/c/[token]`, `/api/track/lang` présents).
- Parcours rejoué au format téléphone (Playwright, serveur `next start` local + faux Clover — vérification du code, pas une preuve LIVE) : installation Clover; livraison liée à une commande (OPEN, 34,50 $); page livreur en espagnol par défaut (« A pagar en la puerta: 34,50 CAD. »), prénom « Karim », « Recogido »; page client basculée en FR (« À payer à la porte : 34,50 $. »), code à 6 chiffres, lien de carte; avis Loi 25 avec Pierre Lévesque; bulle d'aide 40 px à 12 px du coin, 8 éléments d'aide; mauvais code refusé; bon code → « Entregado »; formulaire d'avis; écran Pourboires : Karim, 1 livraison, 6,00 $; `/legal/confidentialite` et `/legal/privacy` → 200.
- Production, contrôle du 2026-12-15 03:15 UTC : `tr4cker.on2go.ca` ne résout pas (aucune réponse DNS); `on2go.ca` résout (31.220.96.134); `https://tr4cker.on2go.ca/api/health` : aucune connexion (le proxy de sortie signale « connect_unreachable », hôte sans enregistrement DNS public). **Pas LIVE.**

### Ce qui exige Matt (rien d'autre ne bloque le code de TR4CKER)

1. Réviser et fusionner la PR #7 (elle contient #5 et #6), puis fermer #5 et #6.
2. Créer l'app Coolify depuis ce dépôt avec PostgreSQL 16 et les variables de `DEPLOY.md` §5.1 (secrets dans Coolify seulement).
3. Créer l'enregistrement DNS `tr4cker.on2go.ca` vers le serveur Coolify.
4. Portail Clover `EB2EPCWEJBZ82` : Site URL, callback OAuth, URL de webhook + code d'auth, événements O/P/A, EULA et Privacy URL (`/legal/privacy`), textes EN (`EN-COPY-DRAFT.md` au Drive); décision de soumettre.
5. Désigner un marchand autorisé pour l'acceptation LIVE (jamais `RNVTBYMCKXEJ1`).
6. Confirmer une adresse dédiée pour Pierre Lévesque (sinon la ligne de soutien canonique reste dans `config/app.config.json`).
7. Approuver des conditions d'utilisation FR/EN.
8. Fournir les clés Ecommerce Clover d'un marchand pour le VIP (pourboire et paiement en ligne).
9. Accorder l'exception CH4T pour les notifications client.

### À faire par un agent, hors de ce dépôt seul

- Directives sites dans le **kit commun des neuf apps** (ES au tableau de bord, bulle et pop-up d'inscription sur l'accueil avec l'essai gratuit de 30 jours documenté, politique nommant Pierre Lévesque dans chaque app) : une session dédiée qui change les neuf dépôts en une fois (`AGENTS.md`). Non commencé ici pour ne pas écraser le travail en cours des autres dépôts.
- Après le déploiement : vérification LIVE selon `docs/DEPLOYMENT.md` › « Contrôle après mise en ligne ».

Aucun courriel (règle du 2026-12-11 : notes signées seulement), aucun envoi externe, aucun achat, aucune fusion, aucun déploiement, aucune écriture marchand ou Clover dans cette relève.


## Relève du 2026-12-15 — Taktak (Claude, Claude Code)

Ajout seulement.

- **AVANT** — relu : `WORKLOG.md`, ce fichier, `docs/TASK_QUEUE.md`, PR #5 à #8, CI, Drive (dossier « tr4cker », notes du 2026-12-06 et du 2026-12-09, note CH4T du 2026-12-15 sur la coordination des neuf apps).
- **PENDANT** —
  - CI du HEAD `597a702` : run 49453792555, job `verify` = success (2026-12-15 03:18 UTC). Aucun code changé depuis le parcours téléphone rejoué sur `a6603b5` (seulement des notes).
  - Production, 2026-12-15 23:15 UTC : `tr4cker.on2go.ca` ne résout toujours pas; `on2go.ca` → 31.220.96.134. Pas LIVE.
  - **PR #8** (brouillon, Codex, `fix/suite-postgres-init-20261215`) : correctif du kit commun pour réessayer la première connexion PostgreSQL, coordonné avec les neuf apps; passe aussi à `next 16.4.6`. Lue, non modifiée. Aucune CI sur sa branche (le workflow n'existe que sur les branches de #6 et #7).
  - Combinaison #7 + #8 sur une branche locale jetable (non poussée) : conflits seulement dans `WORKLOG.md` et `package.json`.
    - `package.json` : mêmes versions des deux côtés, seul l'ordre des clés diffère → garder l'un ou l'autre.
    - `WORKLOG.md` : **ne pas prendre la résolution automatique** (elle place la ligne de #8 au-dessus de l'en-tête et duplique trois lignes de novembre). Mettre la ligne du 2026-12-15 de #8 en tête, juste sous l'en-tête; résultat : 11 lignes uniques.
    - Résultat combiné : `npm ci` OK, `npm audit --omit=dev` 0 vulnérabilité, typecheck OK, 6 fichiers / 85 tests OK, build OK.
- **APRÈS** — rien d'autre à coder dans TR4CKER sans Matt. Gestes de Matt : la liste de la relève du 2026-12-14 (soir) ci-dessus, plus la décision de fusionner #8 en même temps que les huit autres dépôts (coordination CH4T #7). Ordre conseillé : #7 (contient #5 et #6), puis #8.

Aucun courriel, aucun envoi externe, aucun achat, aucune fusion, aucun déploiement, aucune écriture marchand ou Clover.
