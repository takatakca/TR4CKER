# TR4CKER — passation entre agents

Dernière passation : 2026-12-14, ChatGPT GPT-6.2.

## État de la relève du 2026-12-14

- Ne pas refaire la PR #7 : elle est déjà ouverte sur feat/clover-order-sync-and-tips. HEAD vérifié après les changements de cette relève : a9c9e7801588e56f24790c666593ce3920b68fb1; main : 82b4d247b388ce9fb00039ab4f562b45e8fe5cf8.
- CI exacte du HEAD : run 49302107226 réussi; npm audit --omit=dev = 0 vulnérabilité; typecheck, 5 fichiers / 82 tests et build réussis.
- Cette relève a ajouté une régression de sécurité sur publicView (aucun courierHash/trackHash/courierSealed/trackSealed/recipientPinHash/recipientPinSalt/recipientPinSealed dans la vue marchand) et un audit de dépendances de production au workflow.
- Production non certifiée : la tentative de fetch publique fraîche n'a pas obtenu de réponse HTTP exploitable. Dernière preuve directe disponible, 2026-12-09 : sous-domaine DNS non résolu et aucune app Coolify constatée. Ne pas présenter cette ancienne preuve comme un contrôle DNS frais.
- Prochaine étape : propriétaire/opérateur doit réviser/fusionner PR #7 (inclut #5 et #6), créer/relier Coolify + PostgreSQL 16, configurer DNS et secrets runtime; ensuite seulement vérifier /api/health, les routes et le SHA live, puis configurer le portail Clover et effectuer l'acceptation sur un marchand autorisé.
- Interdiction maintenue : aucun accès en écriture au marchand RNVTBYMCKXEJ1; aucun secret dans Git; aucune simulation GPS; pas de courriel/SMS, achat, action Clover, paiement ou changement de compte.
## Lire d'abord

1. `AGENTS.md` (règles, kit commun identique dans les neuf dépôts, marchand `RNVTBYMCKXEJ1` en lecture seule).
2. Le haut de `WORKLOG.md` et les PR ouvertes.
3. `docs/PROJECT_STATUS.md` (ce qui est vérifié) et `docs/TASK_QUEUE.md` (quoi faire ensuite).
4. Drive : dossier « tr4cker » (`EN-COPY-DRAFT.md`, `video-script.md`), fiche Clover du 2026-10-30, spécification du 2026-10-27.

## Où est quoi (code propre à l'app)

- `lib/domain/deliveries.ts` — livraisons, liens privés, code de remise, position, avis, Food Hub, nettoyage (`sweep`), commande Clover (`syncDeliveryOrder`, `onCloverOrderEvent`), pourboires (`tipsReport`), vue API (`publicView`).
- `lib/domain/clover-order.ts` — lecture de la commande et de ses paiements dans Clover (lecture seule).
- `lib/domain/public-i18n.ts`, `public-page.ts` — langues FR/EN/ES des pages publiques, coordonnées Loi 25.
- `components/PublicFrame.tsx`, `HelpBubble.tsx`, `Courier.tsx`, `Feedback.tsx`, `Panel.tsx`.
- `app/t/[token]`, `app/c/[token]`, `app/api/track/*`, `app/api/deliveries/*`.
- `docs/legal/` — politique de confidentialité FR/EN.

## Vérifier sans Clover réel

Un faux Clover local (petit serveur HTTP qui répond à `/oauth/v2/token`, `/v3/merchants/{id}`, `/billing_info`, `/orders/{id}`)
et `next start` avec `CLOVER_API_BASE` et `CLOVER_WEB_URL` pointés dessus suffisent pour installer, créer une livraison et
parcourir les pages au téléphone (Playwright). Ce n'est qu'une vérification du code : la preuve LIVE reste à faire sur
`tr4cker.on2go.ca` une fois déployé.

## Pièges

- `lib/core/markdown.ts` (kit) ne rend ni tableaux ni liens relatifs : écrire les textes légaux en listes, liens `https://` ou `mailto:`.
- La compilation refuse une version de Next.js visée par un avis de sécurité : garder Next.js à jour (16.4.6 au 2026-12-09).
- Aucune position GPS simulée dans une démo ou une vidéo.
