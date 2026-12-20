# TR4CKER — décisions

Plus récentes en haut. Chaque décision dit d'où elle vient.

## 2026-12-09 — Taktak : directives sites appliquées aux pages propres à TR4CKER, pas au kit commun

Les directives de Matt (Loi 25 avec Pierre Lévesque, FR/EN/ES visible, bulle d'aide, pop-up d'inscription) visent tous
les sites. Dans TR4CKER, l'accueil, le tableau de bord, la mise en page et les pages légales viennent du **kit commun des
neuf apps**, qu'on ne change qu'en une fois dans les neuf dépôts (`AGENTS.md`). Appliqué ici : les pages publiques propres
à TR4CKER (suivi client, livreur), la politique de confidentialité (`docs/legal/`, contenu propre à l'app) et l'effacement à
30 jours. Le reste est inscrit dans `docs/TASK_QUEUE.md` §5.

## 2026-12-09 — Pas de pop-up d'inscription sur la page de suivi

La page de suivi est vue par le client du restaurant, en pleine livraison; l'inscription de TR4CKER concerne le
commerçant. L'offre documentée pour un nouveau commerçant est l'**essai gratuit de 30 jours** sur les forfaits payants
(fiche Clover du 2026-10-30). Elle ira dans le pop-up de l'accueil (kit commun). Aucun montant de rabais n'est inventé.

## 2026-12-09 — Coordonnées du responsable Loi 25

Responsable : Pierre Lévesque (directive de Matt du 2026-12-06). Aucune adresse dédiée n'est documentée pour TR4CKER : les
demandes passent par la ligne de soutien canonique de la suite (takatak.ca@gmail.com, +1 450-999-4999, fiche Clover) « à
l'attention de Pierre Lévesque ». À remplacer dans `config/app.config.json` › `privacy` dès que Matt confirme une adresse.

## 2026-12-09 — Pourboires : lus dans Clover, pas saisis

Le pourboire d'une livraison est celui des paiements réussis de la commande Clover liée (Payments Read). Aucune saisie
manuelle, aucune écriture dans Clover. Le pourboire en ligne après livraison (lien Ecommerce) reste VIP et attend les clés
Ecommerce du marchand.

## 2026-12-09 — Prénom du client et adresse effacés après 30 jours

Loi 25 : garder seulement le nécessaire. Le reste de la livraison (numéro, heures, livreur, montants, avis) reste pour les
rapports du commerçant.

## 2026-12-09 — Next.js 16.4.6

La compilation s'arrête sur 16.4.2 (avis de sécurité visant 16.0.0–16.4.4). Mise à jour de correctif seulement. Les huit
autres dépôts de la suite ont probablement la même version : à vérifier dans chacun (non fait ici).

## 2026-12-07 — Travail par-dessus les PR #5 et #6

La branche `feat/clover-order-sync-and-tips` part de la PR #5 et a fusionné la PR #6 (code de remise) sans rien réécrire.
