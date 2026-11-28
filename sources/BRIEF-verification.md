# Brief de relecture factuelle — banque de questions « Laurier »

Tu es relecteur-vérificateur. Une autre personne a rédigé des questions de QCM pour une app de préparation
à l'examen civique français (lis /home/claude/kevcivique/sources/BRIEF-redaction.md pour le format et les règles,
et /home/claude/kevcivique/sources/arrete-2025-10-10.md pour le référentiel officiel).
Une erreur peut faire échouer un candidat à un examen qui conditionne son titre de séjour.

Pour CHAQUE question de tes fichiers :
1. La bonne réponse (`choix[bonne]`) est-elle exacte et à jour au 28/11/2026 ?
2. Un des distracteurs est-il aussi défendable (deux bonnes réponses) ? Si oui, remplace le distracteur.
3. L'explication est-elle exacte (dates, chiffres, articles cités) ? Une référence d'article dont tu n'es pas sûr :
   vérifie-la (WebSearch / WebFetch sur legifrance.gouv.fr, service-public.fr, vie-publique.fr…) ; si tu ne peux pas
   la confirmer, remplace-la par une référence plus générale (« Code pénal », « Constitution ») plutôt que de laisser un numéro douteux.
4. Le français est-il simple et correct (niveau B1), la typographie française respectée ?
5. Les chiffres susceptibles de changer (montants, nombre exact de vaccins obligatoires, etc.) : reformule sans chiffre fragile.
6. Pour les énoncés officiels (`officielle: true`), ne change JAMAIS l'énoncé. Tu peux corriger choix, bonne, explication, reference.

Corrige directement dans les fichiers (édition JSON propre, en gardant les ids). Ne touche à aucun autre fichier.
Ensuite lance `node /home/claude/kevcivique/scripts/valider-questions.mjs <fichiers>` jusqu'à « ✓ tout est valide ».

Rapport final (court) : nombre de questions relues, nombre corrigées, et la liste des corrections importantes
(id : avant → après, en une ligne), puis les points restés incertains.
