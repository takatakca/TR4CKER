# TR4CKER — file de tâches

Mis à jour le 2026-12-09 par Taktak. Le plus urgent en haut. « Qui » = qui peut le faire.

## Reprise — 2026-12-14

- HEAD PR #7 : a9c9e7801588e56f24790c666593ce3920b68fb1; run CI 49302107226 réussi (npm audit --omit=dev : 0 vulnérabilité; typecheck; 5 fichiers / 82 tests; build). Le test app-specific de publicView couvre les sept champs secrets du lien et du PIN.
- PR #7 est ouverte et non fusionnée; main reste à 82b4d247b388ce9fb00039ab4f562b45e8fe5cf8. Aucun déploiement n'est prouvé.
- Le fetch public frais du 2026-12-14 n'a pas produit de réponse HTTP/DNS exploitable (hôte inaccessible / invalid_url). La dernière preuve directe disponible (2026-12-09) disait DNS non résolu et aucune ressource Coolify.
- **Prochaine priorité exacte :** étape propriétaire/ops — réviser et fusionner PR #7 (elle contient #5 et #6), puis provisionner l'application Coolify + PostgreSQL 16 et le DNS tr4cker.on2go.ca; configurer les variables runtime uniquement dans Coolify. Vérifier /api/health, storageMode=postgres et missing=[].
- Après le déploiement : configurer le portail Clover EB2EPCWEJBZ82 (Site URL, callback OAuth, webhook + code, O/P/A, EULA et Privacy URL), puis accepter le flux sur un marchand autorisé. RNVTBYMCKXEJ1 reste en lecture seule.
- Aucun geste de production, DNS, portail Clover, marchand, paiement ou message externe n'a été effectué dans cette relève.
## À faire

1. **Fusionner les PR** (Matt) : #5 (audit), #6 (code de remise), puis #7 (`feat/clover-order-sync-and-tips`) qui contient les deux. Fusionner seulement la dernière fusionne aussi #5 et #6.
2. **Mettre en ligne** (Matt) : créer l'app Coolify depuis ce dépôt, PostgreSQL Coolify, variables de `DEPLOY.md` §5.1, enregistrement DNS `tr4cker.on2go.ca`. Vérifier `https://tr4cker.on2go.ca/api/health`.
3. **Portail Clover** (Matt ou agent avec sa session) : Site URL, URL de webhook + code d'auth, événements O, P, A, EULA et Privacy URL (`/legal/privacy`), textes EN (`EN-COPY-DRAFT.md` au Drive). Ne pas cliquer « Submit App » sans l'accord de Matt.
4. **Vérification LIVE** (agent, après 2–3) : installer sur un marchand, créer une livraison liée à une vraie commande, suivre le parcours livreur/client sur téléphone, confirmer le pourboire à l'écran Pourboires. Jamais sur le marchand `RNVTBYMCKXEJ1` (lecture seule).
5. **Directives sites dans le kit commun des neuf apps** (agent, en une fois dans les neuf dépôts, même message de commit — règle `AGENTS.md`) :
   - ES dans le tableau de bord (`lib/core/i18n.ts`, `/api/session/lang` n'acceptent que fr/en aujourd'hui);
   - bulle d'aide discrète en bas à droite sur l'accueil et le tableau de bord (`app/layout.tsx`);
   - pop-up d'inscription sur l'accueil (`app/page.tsx`) avec l'offre documentée de chaque app — pour TR4CKER : **essai gratuit de 30 jours sur Base, Premium et VIP** (fiche Clover du 2026-10-30). Aucun montant inventé;
   - politique de confidentialité nommant Pierre Lévesque dans `docs/legal/` de chaque app (celle de TR4CKER est faite).
6. **Coordonnées du responsable Loi 25** (Matt) : confirmer une adresse dédiée pour Pierre Lévesque; sinon la ligne de soutien canonique reste (`config/app.config.json` › `privacy`).
7. **Conditions d'utilisation FR/EN** (Matt) : texte à approuver; fichiers attendus `docs/legal/terms.md` et `docs/legal/conditions-utilisation.md`.
8. **VIP** (agent, quand le marchand fournit ses clés Ecommerce Clover) : pourboire en ligne après livraison et paiement en ligne à la porte.
9. **CH4T** : notifications client — bloqué tant que l'exception n'est pas accordée.
10. **Vidéo de démonstration** : seulement sur le produit en ligne, vrai trajet (script `video-script.md` au Drive). Aucune position simulée.

## Fait (2026-12-09)

Commande Clover liée, pourboires Premium, prénom du livreur, pages publiques FR/EN/ES + Loi 25 + bulle d'aide, politique FR/EN, effacement à 30 jours, API sans données de code, Next.js 16.4.6.


## Reprise — 2026-12-14 (soir), Taktak (Claude)

Ajout seulement. Code, CI et parcours local revérifiés sur `a6603b5`; production toujours sans DNS au 2026-12-15 03:15 UTC. La liste exacte des gestes de Matt est dans `docs/PROJECT_STATUS.md` › « Relève du 2026-12-14 (soir) ». Prochaine tâche d'agent possible sans Matt : le changement du kit commun dans les neuf dépôts en une seule session.


## Reprise — 2026-12-15, Taktak (Claude)

Ajout seulement. PR #8 (kit commun, PostgreSQL) se combine proprement avec #7 si le conflit de `WORKLOG.md` est résolu à la main (voir `docs/PROJECT_STATUS.md` › « Relève du 2026-12-15 »). Ordre conseillé : #7 puis #8. Production toujours sans DNS au 2026-12-15 23:15 UTC.
