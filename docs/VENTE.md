# Ouvrir la vente de Laurier Premium (19,99 €)

Tant qu'aucune clé de licence n'est configurée, Laurier reste **entièrement gratuit** : fusionner le code ne change rien
pour les utilisateurs. La vente s'active en renseignant des variables, sans toucher au code.

## Comment ça marche

```
Appli web ──(Débloquer)──► serveur de licence /paiement ──► Stripe Checkout (19,99 €)
     ▲                                                          │
     └──── ?session_id=cs_… ◄───────────── retour après paiement ┘
Appli ──► /licence?session_id=… ──► le serveur vérifie auprès de Stripe que c'est payé
     ◄── licence signée (Ed25519) ── vérifiée hors ligne par l'appli avec la clé publique
Applis iOS/Android ──► achat intégré App Store / Google Play (via RevenueCat)
```

- **Offre gratuite** : 20 questions d'entraînement par jour, 1 examen blanc, toutes les fiches (`src/core/acces.ts`).
- **Licence** : un code `LAURIER-1.…` signé avec une clé privée que seuls le serveur et Kevin possèdent.
  L'appli ne contient que la clé publique : on ne peut pas fabriquer de code à partir de l'appli.
  Le code permet de réactiver Premium sur un autre appareil (Profil › Laurier Premium › « J'ai déjà un code »).
- **Serveur de licence** : `serveur/` (Cloudflare Worker, offre gratuite suffisante), sans base de données.
- **Droit de rétractation** : case à cocher obligatoire avant paiement (art. L221-28 13°) ; la description du paiement,
  reprise sur le reçu Stripe envoyé par e-mail, sert de confirmation sur support durable.
- **Garde-fou** : le build échoue si la vente est activée sans les informations légales du vendeur.

## Étapes (dans l'ordre)

### 1. Statut et banque (Kevin)
1. Créer une micro-entreprise (autoentrepreneur.urssaf.fr), activité « édition de logiciels / vente de contenus numériques ».
   Noter le SIRET. Franchise de TVA tant que le chiffre d'affaires reste sous le seuil (mention « TVA non applicable, article 293 B du CGI »).
2. Adhérer à un **médiateur de la consommation** (obligatoire pour vendre à des particuliers ; liste sur economie.gouv.fr/mediation-conso).
3. Choisir une adresse e-mail de support (ex. contact@…).

### 2. Clés de licence (Kevin, sur son ordinateur)
```bash
npm run licence -- cles
```
- La **clé publique** va dans la variable GitHub `VITE_LICENCE_CLE_PUBLIQUE`.
- La **clé privée** va dans un gestionnaire de mots de passe et dans le secret Cloudflare `LICENCE_CLE_PRIVEE`. Jamais ailleurs.

### 3. Stripe (Kevin)
1. Créer le compte Stripe, vérifier l'identité et le RIB.
2. Catalogue de produits › « Laurier Premium », prix unique **19,99 € EUR**. Noter l'identifiant `price_…`.
3. Paramètres › E-mails clients : activer les **reçus pour les paiements réussis** (confirmation sur support durable).
4. Développeurs › Clés API : copier la clé secrète `sk_live_…` (commencer avec `sk_test_…` pour tester).

### 4. Serveur de licence (Kevin, 10 minutes)
```bash
cd serveur
npx wrangler login
npx wrangler secret put STRIPE_SECRET_KEY     # sk_test_… puis sk_live_…
npx wrangler secret put STRIPE_PRICE_ID       # price_…
npx wrangler secret put LICENCE_CLE_PRIVEE    # clé privée de l'étape 2
npx wrangler deploy
```
Adapter `ORIGINES` dans `serveur/wrangler.toml` si le site change de domaine. Noter l'adresse du worker
(`https://laurier-licence.<compte>.workers.dev`) : c'est `VITE_API_VENTE`. Vérifier : `<adresse>/sante` répond `{"ok":true}`.

### 5. Variables du dépôt GitHub (Settings › Secrets and variables › Actions › Variables)
| Variable | Exemple |
|---|---|
| `VITE_LICENCE_CLE_PUBLIQUE` | 64 caractères hexadécimaux (étape 2) |
| `VITE_API_VENTE` | `https://laurier-licence.xxx.workers.dev` |
| `VITE_EDITEUR_NOM` | Prénom Nom |
| `VITE_EDITEUR_STATUT` | entrepreneur individuel (micro-entreprise) |
| `VITE_EDITEUR_SIRET` | 123 456 789 00012 |
| `VITE_EDITEUR_ADRESSE` | adresse postale (ou domiciliation) |
| `VITE_CONTACT` | adresse e-mail du support |
| `VITE_MENTION_TVA` | TVA non applicable, article 293 B du CGI |
| `VITE_MEDIATEUR` | nom et site du médiateur |
| `VITE_PRIX` (facultatif) | 19,99 € |
| `VITE_SITE` (facultatif) | adresse publique du site, si domaine personnalisé |
| `VITE_REVENUECAT_IOS` / `VITE_REVENUECAT_ANDROID` | clés publiques RevenueCat (applis mobiles) |

Relancer la CI sur `main` : le site redéployé affiche alors le tarif, les CGV et le paiement.

### 6. Tester avant d'ouvrir
1. Avec `sk_test_…` : acheter avec la carte de test `4242 4242 4242 4242`, vérifier le code affiché, le reçu, puis
   réactiver le code dans une fenêtre privée.
2. Passer en `sk_live_…`, faire un vrai achat, se le rembourser depuis Stripe.

## Support
- Code perdu : retrouver le paiement dans Stripe, puis `LICENCE_CLE_PRIVEE=… npm run licence -- signer <référence>`
  donne un nouveau code et un lien d'activation à envoyer au client.
- Codes cadeaux (presse, associations, influenceurs) : même commande.

## Fichiers
- `src/core/licence.ts` : format et vérification des licences (partagé appli / serveur / scripts).
- `src/core/acces.ts` : règles de l'offre gratuite.
- `src/achat/` : boutique web (Stripe) et store (RevenueCat).
- `serveur/src/licence-serveur.ts` : serveur de licence.
- `e2e/vente.mjs` : parcours de vente complet dans un navigateur (paiement simulé, clé de test).
