# TR4CKER — file de tâches

Mis à jour le 2026-12-09 par Taktak. Le plus urgent en haut. « Qui » = qui peut le faire.

## À faire

1. **Fusionner les PR** (Matt) : #5 (audit), #6 (code de remise), puis la PR de `feat/clover-order-sync-and-tips` qui contient les deux. Fusionner seulement la dernière fusionne aussi #5 et #6.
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
