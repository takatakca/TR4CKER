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
