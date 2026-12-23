Crée un dossier d'avocat entièrement fictif, en français, sous forme de fichiers Markdown. Écris directement les fichiers, plusieurs par tour. Ne fais aucune recherche.

## Pièces, dans `Pièces/`, 20 à 24 fichiers `NN Titre.md`
- Un contrat de fourniture et d'intégration de logiciel, version signée : au moins 16 articles rédigés, chacun d'un à trois paragraphes (objet, livraison, recette, prix, révision, pénalités, propriété intellectuelle, confidentialité, garantie, plafond de responsabilité, sous-traitance, durée, résiliation, réversibilité, médiation préalable, juridiction). Des articles renvoient à d'autres articles et à une annexe.
- Un projet antérieur non signé, où trois articles diffèrent.
- Une annexe technique, deux avenants (un signé, un resté à l'état de projet), un acte de cautionnement, une cession du contrat à une autre société.
- Des procès-verbaux de recette, factures, courriels, une mise en demeure, une réponse, un rapport d'expert, des conclusions en demande et des conclusions en défense.
- Quatre décisions de justice, dans `Pièces/Jurisprudence/`, avec faits, motifs et dispositif. Deux se contredisent sur le plafond de responsabilité. Une décision en infirme une autre. Les conclusions citent ces décisions.

## Décisions fictives
Elles ne doivent jamais passer pour réelles. Première ligne de chacune : `DÉCISION FICTIVE - NE PAS CITER`. Juridictions inventées seulement (« cour d'appel de Villefictive », « tribunal de commerce de Bourg-Exemple »), numéros `FICTIF-01` à `FICTIF-04`. Partout où une pièce les cite, elle écrit aussi « décision fictive ». Ne cite aucune décision réelle.

## Personnes
Au moins huit personnes physiques et cinq sociétés, toutes inventées, aux noms manifestement fictifs (Jean Dupont, Société Exemple SAS, ZETABIO). Rôles et liens écrits dans les pièces : dirigeant, salariée, sous-traitant, caution, expert, filiale, mandataire. Deux personnes portent le même nom de famille sans être la même. Une société est nommée de deux façons.

## Pièges
Un montant contredit d'une pièce à l'autre ; une facture fondée sur l'avenant non signé ; une date d'événement différente de la date de la pièce ; un accord non signé ; une clause modifiée par l'avenant signé.

## Deux fichiers de contrôle, à la racine, écrits en dernier
`index.json` : liste de `{"fichier":"Pièces/…","titre":"…","date":"AAAA-MM-JJ ou vide si la pièce n'en porte pas","nature":"Contrat"}`, une entrée par pièce.
`verite.json` : `{"personnes":[{"nom":"…","type":"personne ou société","role":"…"}],"liens_personnes":[{"de":"…","relation":"…","vers":"…","piece":"Pièces/…","extrait":"…"}],"liens_pieces":[{"de":"Pièces/…","genre":"version de | modifie | remplace | renvoie à | contredit","vers":"Pièces/…","extrait":"…"}],"pieges":[{"question":"…","reponse":"…","piece":"Pièces/…","extrait":"…"}]}`. Chaque extrait est copié mot pour mot de la pièce. Les pièces ne parlent jamais de pièges ni de ces deux fichiers.

Termine en une phrase.
