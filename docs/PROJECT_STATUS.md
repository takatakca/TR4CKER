# TR4CKER by TAKATAK — état du projet

Mis à jour le 2026-12-09 par Taktak (Claude, Claude Code). Sources : ce dépôt, `WORKLOG.md`, PR #5, #6 et la PR de la
branche `feat/clover-order-sync-and-tips`, dossier Drive « tr4cker » et fiche Clover du 2026-10-30.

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
