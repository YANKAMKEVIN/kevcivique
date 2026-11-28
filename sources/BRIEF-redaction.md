# Brief de rédaction — banque de questions « Laurier » (prépa examen civique)

Tu rédiges une partie de la banque de questions d'une application de préparation à l'examen civique français
(obligatoire depuis le 1er janvier 2026 pour une première carte de séjour pluriannuelle (CSP), une carte de résident (CR)
et la naturalisation). Les candidats sont des adultes étrangers, souvent avec un français de niveau A2-B1.
Une erreur factuelle peut faire échouer quelqu'un à un examen qui conditionne son titre de séjour : l'exactitude est la priorité absolue.

## Documents à lire d'abord (dans /home/claude/kevcivique/sources/)
- `arrete-2025-10-10.md` : format officiel, répartition par notion, référentiel des connaissances attendues. C'est le cadre.
- `liste-officielle-csp.txt` et `liste-officielle-cr.txt` : les énoncés officiels publiés par le ministère (sans réponses).

## Format de sortie
Un fichier JSON (tableau) écrit à l'emplacement indiqué dans ta mission. Chaque entrée :

```json
{
  "id": "pri-001",
  "theme": "principes",
  "notion": "devise-symboles",
  "type": "connaissance",
  "niveaux": ["csp", "cr"],
  "officielle": true,
  "enonce": "Quelle est la devise de la République française ?",
  "choix": ["Liberté, égalité, fraternité", "Travail, famille, patrie", "Unité, progrès, justice", "Paix, travail, patrie"],
  "bonne": 0,
  "explication": "La devise « Liberté, égalité, fraternité » est inscrite à l'article 2 de la Constitution. On la voit sur les mairies, les écoles et les bâtiments publics.",
  "reference": "Constitution, art. 2"
}
```

- `id` : préfixe à 3 lettres imposé dans ta mission + numéro sur 3 chiffres (`pri-001`, `pri-002`…). Uniques.
- `theme` : principes | institutions | droits | histoire | societe
- `notion` (doit correspondre au thème) :
  - principes : `devise-symboles` (tout ce qui n'est pas laïcité : République, devise, libertés, égalité, fraternité, symboles, langue, associations, Constitution…) | `laicite` | `situation`
  - institutions : `democratie-vote` (État de droit, séparation des pouvoirs, vote, élections, partis, mandats nationaux) | `organisation` (président, gouvernement, Parlement, préfet, communes, départements, régions, Défenseur des droits…) | `europe`
  - droits : `droits-fondamentaux` | `obligations` | `situation`
  - histoire : `periodes` (histoire, personnages historiques) | `geographie` | `patrimoine` (culture, artistes, monuments, fêtes, francophonie, gastronomie)
  - societe : `installation` (démarches, état civil, mariage, logement, permis, numéros d'urgence non médicaux…) | `soins` | `travail` | `parentalite` (autorité parentale, école)
- `type` : `connaissance` ou `situation` (une mise en situation a toujours `notion: "situation"` et `officielle: false`).
- `niveaux` : `["csp"]`, `["cr"]` ou `["csp","cr"]`. Pour une question officielle : les listes où l'énoncé figure.
  Si le même énoncé (ou presque, ex. « Etat »/« État ») apparaît dans les deux listes, fais UNE seule entrée avec les deux niveaux.
- `officielle` : true si l'énoncé reprend une question des listes officielles. Dans ce cas, recopie l'énoncé officiel
  à l'identique (tu peux seulement corriger une coquille évidente : apostrophe, majuscule accentuée).
- `choix` : exactement 4 propositions, une seule juste, pas de doublon. Interdit : « toutes les réponses », « aucune des réponses »,
  « A et B » (l'application mélange l'ordre des choix). Pour les énoncés à compléter (« Le Parlement est composé : »),
  les choix complètent la phrase.
- `bonne` : index (0 à 3) de la bonne réponse. Varie sa position.
- `explication` : 1 à 3 phrases simples (niveau B1) qui expliquent POURQUOI c'est la bonne réponse et donnent un repère
  pour mémoriser. Pas de jargon inutile. Pas de « Bonne réponse : ».
- `reference` (facultatif mais souhaité) : texte ou source courte (« Constitution, art. 3 », « Loi du 9 décembre 1905 », « Code civil, art. 147 »).

## Règles de qualité
1. **Exactitude** : uniquement des faits établis et à jour au 27/11/2026. Si un chiffre bouge (SMIC, montants), ne le cite pas :
   formule la réponse sans montant. Les repères du référentiel font foi (ex. population ≈ 68 millions en 2025,
   321 millions de francophones, 5e langue mondiale, euro en 2002, UE fondée en 1992).
2. **Une seule réponse défendable** : les 3 distracteurs doivent être plausibles pour quelqu'un qui ne sait pas,
   mais clairement faux pour quelqu'un qui connaît le cours. Jamais de piège sur une nuance juridique contestable.
3. **Distracteurs crédibles** : même format, même longueur approximative que la bonne réponse. Évite que la bonne réponse
   soit systématiquement la plus longue ou la plus nuancée.
4. **Langue** : français correct, phrases courtes, vocabulaire courant. Typographie française (« », apostrophe ’ ou ', espaces).
5. **Neutralité** : pas d'opinion politique, pas de stéréotype sur une origine, une religion ou un pays.
6. Questions en doublon dans la même liste officielle (ex. « Pour qui l'école est-elle obligatoire ? » deux fois) : une seule entrée.

## Mises en situation (seulement si ta mission en demande)
Le ministère ne les publie pas. Elles placent le candidat dans une scène de la vie quotidienne et demandent le bon
comportement ou la bonne réaction au regard de la loi et des valeurs de la République. Exemple :
« Au travail, votre responsable refuse une promotion à une collègue parce qu'elle est enceinte. Que dit la loi ? »
Règles : scène concrète en 1 à 3 phrases, vouvoiement ou 3e personne, une réponse conforme au droit français clairement juste,
des distracteurs qui représentent des comportements ou croyances erronés courants (sans caricature ni moquerie).
Varie les lieux (travail, école, mairie, voisinage, hôpital, transports, internet, famille, association, préfecture).
`officielle: false`, `type: "situation"`, `notion: "situation"`.

## Vérification
Quand ton fichier est écrit, lance : `node /home/claude/kevcivique/scripts/valider-questions.mjs <ton-fichier>`
et corrige jusqu'à « ✓ tout est valide ». Puis relis toi-même chaque bonne réponse une dernière fois.
Ne modifie aucun autre fichier du projet.

Dans ton rapport final : le nombre de questions, et la liste des points dont tu n'es pas sûr à 100 % (id + doute), pour vérification.
