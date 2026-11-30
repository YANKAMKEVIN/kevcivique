# Laurier — préparation à l’examen civique

Application web installable (PWA, hors ligne) pour réussir l’**examen civique** obligatoire depuis le 1er janvier 2026
pour une première **carte de séjour pluriannuelle (CSP)** ou une **carte de résident (CR)**.

- **540 questions** corrigées et expliquées :
  - les **366 énoncés officiels** des listes CSP et CR du ministère de l’Intérieur, repris mot pour mot, avec 4 propositions, la bonne réponse, une explication simple et une référence ;
  - **120 mises en situation** originales (le ministère ne les publie pas) : 60 « Principes et valeurs », 60 « Droits et devoirs », en deux niveaux ;
  - 54 questions complémentaires couvrant les points du référentiel absents des listes.
- **Examen blanc** fidèle à l’arrêté du 10 octobre 2025 : 40 questions, répartition exacte par thème et par notion (11/6/11/8/4, dont 12 mises en situation), 45 minutes, seuil 32/40, correction détaillée à la fin, reprise après fermeture.
- **Entraînement** par thème et par notion, série rapide, mises en situation, **mes erreurs**, **révisions du jour** (répétition espacée de Leitner).
- **Niveau estimé** : probabilité d’obtenir 32/40, calculée par une loi de Poisson-binomiale sur la répartition officielle.
- **Fiches « L’essentiel »** par notion, rédigées d’après le référentiel officiel.
- Mode sombre, grand texte, sons et vibrations désactivables, raccourcis clavier (A-D, 1-4, ←/→).
- Données **uniquement sur l’appareil**, export/import de la progression.

## Sources officielles

| Élément | Source |
| --- | --- |
| Format, répartition des 40 questions, seuil, durée, référentiel | Arrêté du 10 octobre 2025 (NOR INTV2527907A), version en vigueur vérifiée le 27/11/2026 — [`sources/arrete-2025-10-10.md`](sources/arrete-2025-10-10.md) |
| Énoncés des questions de connaissance | Listes officielles CSP et CR, formation-civique.interieur.gouv.fr, relevées le 27/11/2026 — [`sources/`](sources/) |

Les listes publiques ne donnent que les énoncés : propositions, réponses et explications sont rédigées par Laurier,
puis relues par une seconde passe de vérification factuelle (≈ 125 corrections). Un test automatisé vérifie que
**chaque énoncé officiel** est présent dans la banque, dans le bon thème et au bon niveau.

Laurier est une application indépendante, sans lien avec le ministère de l’Intérieur, la CCI Paris Île-de-France
ou France Éducation international.

## Architecture

```
src/
  core/        domaine pur, sans DOM : types, thèmes (répartition officielle), banque, examen,
               entraînement, répétition espacée, progression, sauvegarde versionnée, validation
  data/        questions/*.json (banque), fiches.ts
  ui/          dom.ts (fabrique typée, pas d'innerHTML pour le contenu), routeur, état, écrans, composants
  main.ts
scripts/       validation de la banque, génération de l'emblème, des icônes et du service worker
tests/         59 tests : données réelles, examen (200 tirages par niveau), Leitner, estimation, sauvegarde, interface (jsdom)
e2e/           parcours complet joué dans Chromium sur le build de production
sources/       textes officiels relevés + briefs de rédaction et de vérification
```

- **Sauvegarde** : versionnée (`VERSION_SAUVEGARDE`), migrations testées, copie de secours tournante,
  récupération automatique d’une sauvegarde abîmée, champs invalides écartés sans planter, stockage indisponible toléré.
- **Performance mobile** : aucun framework, ~100 Ko de JS compressé (dont la banque), polices latin uniquement,
  service worker qui met tout en cache pour un usage hors ligne.
- **Qualité** : TypeScript strict (`noUncheckedIndexedAccess`), ESLint avec limite de 400 lignes par fichier.

## Commandes

```bash
npm install
npm run dev        # développement
npm run ci         # valider + types + lint + tests + build + parcours e2e (identique à la CI)
npm run e2e        # parcours complet dans Chromium, captures dans e2e/out
```

La CI GitHub Actions bloque sur chaque étape et déploie sur GitHub Pages depuis `main`.

## Vente (Premium à 19,99 €) et applis mobiles

- Offre gratuite (20 questions par jour, 1 examen blanc, fiches) et Premium en achat unique. Tout reste gratuit tant que la vente n'est pas configurée : voir [docs/VENTE.md](docs/VENTE.md).
- Page de vente (`index.html`), appli (`app/`), CGV, mentions légales et confidentialité générées depuis les variables du vendeur.
- Serveur de licence Stripe sans base de données : `serveur/` (Cloudflare Worker).
- Applis iOS et Android (Capacitor, achat intégré via RevenueCat) : `npm run natif`. Voir [docs/STORES.md](docs/STORES.md).
- `npm run e2e:vente` joue tout le parcours d'achat dans un navigateur, avec un paiement simulé.
