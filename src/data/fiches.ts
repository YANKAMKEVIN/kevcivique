import type { NotionId, ThemeId } from '../core/types';

/**
 * Fiches « L'essentiel » : les repères à connaître par notion.
 * Rédigées d'après le référentiel de l'arrêté du 10 octobre 2025 (annexe I).
 */
export interface Fiche {
  readonly theme: ThemeId;
  readonly notion: NotionId;
  readonly titre: string;
  readonly points: readonly string[];
}

export const FICHES: readonly Fiche[] = [
  { theme: 'principes', notion: 'devise-symboles', titre: 'La République, sa devise, ses symboles', points: [
    '« La France est une République indivisible, laïque, démocratique et sociale » (Constitution, article 1er).',
    '« La souveraineté nationale appartient au peuple qui l’exerce par ses représentants et par la voie du référendum » (article 3).',
    'Devise : **Liberté, Égalité, Fraternité**. Elle figure sur les mairies et les écoles.',
    'Symboles : le drapeau **bleu, blanc, rouge**, l’hymne **La Marseillaise**, **Marianne**, la fête nationale du **14 juillet**, et le **coq** (symbole coutumier).',
    'Le français est la langue de la République (article 2). Les démarches administratives se font en français.',
    'Égalité : mêmes droits et mêmes devoirs pour tous, égalité femmes-hommes, interdiction des discriminations, du racisme, de l’antisémitisme et de la haine anti-LGBT.',
    'Fraternité : voir en l’autre un semblable. Payer ses impôts, c’est être solidaire : ils financent les services publics pour tous.',
    'Liberté : de pensée, d’expression, de religion, de circulation, de réunion, d’association, de se marier librement. La polygamie est interdite.',
  ] },
  { theme: 'principes', notion: 'laicite', titre: 'La laïcité', points: [
    'Loi du **9 décembre 1905** : séparation des Églises et de l’État.',
    'La laïcité n’est pas contre les religions : elle garantit la **liberté de conscience** (croire, ne pas croire, changer de religion) et l’égalité de tous.',
    'L’État est **neutre** : il ne reconnaît, ne salarie ni ne subventionne aucun culte, et protège le libre exercice des cultes.',
    'Les **agents publics** (enseignants, agents de mairie ou de préfecture) doivent être neutres : pas de signe religieux en service.',
    'Les **usagers** peuvent exprimer leurs convictions, dans le respect de l’ordre public et sans prosélytisme. Personne ne peut invoquer sa religion pour refuser les règles communes.',
    'À l’école publique, les élèves ne portent pas de signes religieux ostensibles (loi de 2004) et on ne peut pas refuser un enseignement pour des raisons religieuses.',
  ] },
  { theme: 'institutions', notion: 'democratie-vote', titre: 'Démocratie et droit de vote', points: [
    '**État de droit** : la loi s’applique à tous, y compris aux dirigeants.',
    'Trois pouvoirs séparés : **législatif** (le Parlement vote les lois), **exécutif** (le Gouvernement les applique), **judiciaire** (les juges rendent la justice).',
    'Pour voter : être **Français**, **majeur (18 ans)**, inscrit sur les listes et ne pas être privé de ses droits civiques. Le vote est secret et n’est pas obligatoire.',
    'Les citoyens de l’Union européenne vivant en France peuvent voter aux élections **municipales** et **européennes**.',
    'Mandats : président **5 ans** ; députés **5 ans** ; sénateurs **6 ans** ; maires et conseillers municipaux **6 ans** ; députés européens **5 ans**.',
    'Le **pluralisme** des partis politiques est une condition de la démocratie.',
  ] },
  { theme: 'institutions', notion: 'organisation', titre: 'Organisation de la République', points: [
    'Le **président de la République**, élu au suffrage universel direct, réside à l’**Élysée**. Il nomme le **Premier ministre** (qui siège à **Matignon**).',
    'Le **Premier ministre** dirige l’action du Gouvernement. Le Gouvernement est responsable devant l’Assemblée nationale.',
    'Le **Parlement** = l’**Assemblée nationale** (577 députés) + le **Sénat** (sénateurs élus au suffrage indirect).',
    'Collectivités : **communes** (dirigées par le maire), **départements** (101), **régions** (18 dont 13 en métropole).',
    'Le **préfet** représente l’État dans le département.',
    'Autres institutions : Conseil constitutionnel, **Défenseur des droits** (aide les personnes face aux discriminations ou à l’administration), Banque de France.',
  ] },
  { theme: 'institutions', notion: 'europe', titre: 'L’Union européenne', points: [
    '**27 États membres** (au 1er janvier 2025). Le Royaume-Uni est sorti en **2020**.',
    'Six pays fondateurs : France, Allemagne, Italie, Belgique, Pays-Bas, Luxembourg.',
    'Étapes : CECA (**1951**), CEE (**1957**, traité de Rome), Union européenne (**1992**, traité de Maastricht), euro en pièces et billets (**2002**).',
    'Drapeau : **12 étoiles dorées sur fond bleu**. Hymne : l’**Ode à la joie**. Devise : « **Unie dans la diversité** ». Journée de l’Europe : **9 mai**.',
    'Parlement européen à **Strasbourg**, Commission européenne à **Bruxelles**. Élections européennes tous les **5 ans**.',
  ] },
  { theme: 'droits', notion: 'droits-fondamentaux', titre: 'Les droits fondamentaux', points: [
    'Textes : la **Déclaration des droits de l’homme et du citoyen (1789)**, la **Constitution de 1958**, la **Charte de l’environnement (2004)**.',
    'Libertés individuelles : circuler, se marier, divorcer, penser, s’exprimer, croire ou ne pas croire.',
    'La **dignité humaine** et l’**intégrité physique** de chacun sont protégées. La **peine de mort** est abolie (1981).',
    'Femmes et hommes ont les mêmes droits. L’**IVG** est une liberté garantie par la Constitution depuis 2024.',
    'Chacun a droit à un procès équitable et à un **avocat** ; l’aide juridictionnelle aide ceux qui ont peu de moyens.',
  ] },
  { theme: 'droits', notion: 'obligations', titre: 'Obligations et devoirs', points: [
    'Les libertés ont des limites : la liberté des autres et l’**ordre public** (sécurité, tranquillité, salubrité, dignité).',
    'Chacun doit respecter la loi, **payer ses impôts** et ses cotisations sociales.',
    'Infractions, de la moins grave à la plus grave : **contravention**, **délit**, **crime**.',
    'La **police** et la **gendarmerie** assurent la sécurité et l’ordre public. On doit obéir à leurs ordres légitimes.',
    'Il faut **porter secours** à une personne en danger quand on peut le faire sans risque (alerter le 15, le 17, le 18 ou le 112).',
    'Respecter l’environnement : trier ses déchets, ne rien jeter dans la rue, déposer les encombrants en déchetterie.',
    'Les citoyens français votent et peuvent être appelés comme **jurés**.',
  ] },
  { theme: 'histoire', notion: 'periodes', titre: 'Les grands repères historiques', points: [
    'Monarchie jusqu’en **1789** (Louis XIV, le « Roi-Soleil » ; Louis XVI, exécuté en 1793).',
    '**1789** : Révolution française, Déclaration des droits de l’homme. **1792** : Ire République.',
    '**1804** : Napoléon Ier empereur, Code civil. **1848** : abolition définitive de l’esclavage.',
    '**1881-1882** : lois Jules Ferry, école gratuite, laïque et obligatoire.',
    '**1914-1918** : Première Guerre mondiale (armistice le 11 novembre). **1939-1945** : Seconde Guerre mondiale, Shoah, Résistance, appel du 18 juin 1940 du général de Gaulle.',
    '**1944** : droit de vote des femmes. **1945** : création de l’ONU. **1957** : CEE.',
    '**1958** : Ve République (de Gaulle). **1962** : élection du président au suffrage universel direct. Décolonisation (1950-1962), surtout en Afrique.',
    '**1981** : abolition de la peine de mort (François Mitterrand). **1992** : Union européenne. **2002** : l’euro.',
  ] },
  { theme: 'histoire', notion: 'geographie', titre: 'Territoires et géographie', points: [
    'Environ **68 millions d’habitants** (2025). 9 personnes sur 10 vivent dans des aires urbaines.',
    'Capitale : **Paris**, traversée par la **Seine**. Autres fleuves : Loire (le plus long), Rhône, Garonne.',
    'Montagnes : **Alpes** (avec l’Italie, mont Blanc), **Pyrénées** (avec l’Espagne), Massif central, Jura, Vosges.',
    'Mers et océans : **Manche**, mer du Nord, **océan Atlantique** (à l’ouest), **Méditerranée** (au sud).',
    'Voisins de la métropole : Belgique, Luxembourg, Allemagne, Suisse, Italie, Monaco, Espagne, Andorre.',
    '5 DROM : **Guadeloupe, Martinique, Guyane, La Réunion, Mayotte**. Il existe d’autres territoires d’outre-mer.',
    'Région la plus peuplée : **Île-de-France**. Grands ports : Marseille, Le Havre, Dunkerque. La France est la **1re destination touristique** du monde.',
  ] },
  { theme: 'histoire', notion: 'patrimoine', titre: 'Patrimoine et culture', points: [
    'Monuments : tour Eiffel, Louvre, Notre-Dame de Paris (incendie en 2019), château de Versailles, Mont-Saint-Michel.',
    'Écrivains : Molière, Jean de La Fontaine, Victor Hugo, George Sand, Baudelaire, Albert Camus, Simone de Beauvoir, Marguerite Yourcenar.',
    'Artistes : Cézanne, Renoir, Rodin, Chagall ; Joséphine Baker, Édith Piaf.',
    'Fêtes : Noël (25 décembre), 14 juillet, 1er mai, 8 mai, 11 novembre. Journées européennes du patrimoine en septembre.',
    'Francophonie : plus de 300 millions de francophones ; l’Organisation internationale de la Francophonie (OIF).',
  ] },
  { theme: 'societe', notion: 'installation', titre: 'S’installer et résider en France', points: [
    'Urgences : **15** SAMU, **17** police, **18** pompiers, **112** numéro européen, **114** par SMS (personnes sourdes ou ne pouvant pas parler).',
    'Déclarer une **naissance** à la mairie dans les **5 jours**. Le **mariage civil** à la mairie a lieu avant tout mariage religieux.',
    'Déclarer ses revenus chaque année, signaler ses changements d’adresse, s’assurer (responsabilité civile, voiture).',
    'Logement : un bail écrit, un loyer et des charges à payer, un logement décent fourni par le propriétaire.',
    'Permis de conduire étranger : à échanger dans les délais prévus, selon le pays.',
  ] },
  { theme: 'societe', notion: 'soins', titre: 'L’accès aux soins', points: [
    'L’**Assurance maladie** rembourse une partie des frais de santé ; la **carte Vitale** facilite le remboursement.',
    'Une **mutuelle** (complémentaire santé) rembourse tout ou partie de ce qui reste à payer.',
    'Le **médecin traitant** est le premier interlocuteur pour les soins courants. Les **urgences** sont réservées aux situations graves.',
    'Certains **vaccins sont obligatoires** pour les enfants.',
    'Le **secret médical** protège la vie privée du patient. Chacun choisit librement son médecin.',
  ] },
  { theme: 'societe', notion: 'travail', titre: 'Travailler en France', points: [
    'Durée légale : **35 heures par semaine**. Au-delà : heures supplémentaires, payées davantage. **5 semaines** de congés payés par an.',
    'Le **SMIC** est le salaire minimum. Le travail **non déclaré** est interdit.',
    '**France Travail** aide à trouver un emploi et verse les allocations chômage.',
    'Le **conseil de prud’hommes** règle les conflits entre salariés et employeurs.',
    'Droit syndical, droit de grève, règlement intérieur, sécurité au travail. Une personne étrangère en situation régulière peut créer son entreprise.',
  ] },
  { theme: 'societe', notion: 'parentalite', titre: 'Autorité parentale et école', points: [
    'L’**autorité parentale** est exercée par les deux parents, même après un divorce. Ils doivent protéger, éduquer et entretenir l’enfant.',
    'Les violences sur les enfants sont interdites. Numéro pour l’enfance en danger : **119**.',
    'Instruction **obligatoire de 3 à 16 ans**, pour tous les enfants vivant en France, quelle que soit leur nationalité. Majorité à **18 ans**.',
    'École maternelle, élémentaire, collège (**brevet**), lycée (**baccalauréat**), puis enseignement supérieur.',
    'Les parents doivent respecter le règlement de l’école ; ils ne peuvent pas contester les enseignements.',
  ] },
];
