# Publier Laurier sur l'App Store et Google Play

Les applis sont des coquilles Capacitor autour de la même appli web (`npm run natif` construit et synchronise
`android/` et `ios/`). La CI compile l'APK Android (artefact `laurier-android-debug`, installable pour tester) et
vérifie que le projet iOS compile.

## Ce que Kevin doit faire
1. **Comptes développeur**
   - Google Play Console : 25 $ une fois. Un compte personnel récent doit faire un test fermé avec au moins 12 testeurs pendant 14 jours avant la production.
   - Apple Developer Program : 99 $ par an. Il faut un Mac avec Xcode pour signer et envoyer l'app.
   - S'inscrire au **Small Business Program** d'Apple (commission de 15 % au lieu de 30 %). Côté Google, le taux de 15 % s'applique au premier million de dollars : vérifier dans la Play Console.
2. **Produit intégré** (même identifiant sur les deux stores) : `laurier_premium`, type *non consommable* (Apple) / *produit unique* (Google), prix 19,99 €.
3. **RevenueCat** (gratuit jusqu'à 2 500 $ de revenu mensuel) : créer le projet, relier les deux stores, créer l'entitlement **`premium`** et une offre *current* qui contient le produit. Copier les clés publiques iOS et Android dans `VITE_REVENUECAT_IOS` et `VITE_REVENUECAT_ANDROID`.
4. **Identifiant d'application** : `com.yankamkevin.laurier` dans `capacitor.config.ts`. Il ne pourra plus changer après la première publication.
5. **Signature et envoi**
   - Android : générer une clé d'upload, puis `cd android && ./gradlew bundleRelease` et envoyer l'AAB.
   - iOS : `npx cap open ios`, puis Product › Archive et envoi vers App Store Connect.

## Règles des stores déjà respectées dans le code
- Dans les applis, l'achat passe **uniquement** par l'achat intégré : pas de lien vers Stripe et pas de saisie de code de licence (Apple 3.1.1).
- Le bouton **« Restaurer un achat »** est présent (exigé par Apple).
- Pas de compte obligatoire et pas de collecte de données. Les fiches « Confidentialité » se remplissent ainsi : *Données non collectées* ; achats traités par Apple, Google et RevenueCat avec un identifiant anonyme.
- Le service worker est désactivé dans les applis (fichiers embarqués).

## Fiche store (texte prêt à coller)
**Nom** : Laurier : examen civique 2026
**Sous-titre (Apple, 30 caractères)** : Carte de séjour et résident
**Description courte (Google, 80 caractères)** : Questions officielles corrigées, mises en situation et examens blancs de 40 questions.

**Description** :
> Depuis le 1er janvier 2026, il faut réussir l'examen civique pour obtenir une carte de séjour pluriannuelle ou une carte de résident. Laurier vous prépare sérieusement, avec des explications en français simple.
>
> • Toutes les questions officielles publiées pour la carte de séjour pluriannuelle (CSP) et la carte de résident (CR), chacune avec quatre propositions et une explication
> • 120 mises en situation de la vie quotidienne : travail, école, mairie, santé, voisinage
> • Des examens blancs au format exact : 40 questions réparties par thème, 45 minutes, 32 bonnes réponses pour réussir
> • Des révisions intelligentes : les questions ratées reviennent au bon moment
> • Une estimation de votre score et de vos chances de réussite
> • Fonctionne hors ligne, sans compte et sans publicité. Vos données restent sur votre téléphone.
>
> Gratuit : 20 questions par jour, 1 examen blanc et toutes les fiches. Premium (achat unique, sans abonnement) : tout en illimité.
>
> Laurier est une application indépendante, non affiliée au ministère de l'Intérieur. Les énoncés des questions de connaissance proviennent des listes publiées sur formation-civique.interieur.gouv.fr.

**Mots-clés (Apple, 100 caractères)** : examen civique,test civique,titre de séjour,carte de résident,naturalisation,QCM,France
**Catégorie** : Éducation. **Âge** : 4+ / Tout public.
**Captures** : générer avec `npm run build && npm run e2e` (dossier `e2e/out`, format 390×844 à 2×). Apple demande du 6,9 pouces (1320×2868) : reprendre la même scène avec ce viewport.

## Avertissements
- Ne jamais écrire « officiel », « agréé » ou « certifié » dans le nom, les captures ou les publicités (art. L121-4 du Code de la consommation).
- Pas de Marianne ni de drapeau tricolore façon site de l'État dans l'icône ou les captures.
