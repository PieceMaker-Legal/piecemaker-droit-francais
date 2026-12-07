---
name: workflows
description: "Créer, modifier, tester ou retirer un workflow de l'onglet Workflows des documents Word (vérification, intégration, comparaison lancée d'un clic sur un .docx). À charger dès que l'avocat veut créer ou changer un workflow, ou automatiser une tâche répétée sur ses documents Word."
---

# Créer un workflow

Un workflow est un bouton de l'onglet **Workflows**, à droite de chaque document Word. Il sert pour tous les dossiers et tous les modèles. Il se définit par :

- `id` : minuscules, chiffres, tirets (`verifier-entites`) ;
- `nom` : libellé du bouton, court, verbe d'action (« Vérifier les entités ») ;
- `ancre` (facultative) : texte du docx que vise le workflow (`[DEMANDEUR]`) ;
- `commande` (facultative) : commande `pm`, sans le `pm` (`docx sources {document}`) ;
- `prompt` : consigne donnée à l'IA.

`{document}` et `{ancre}` sont remplacés dans la commande et dans le prompt.

Au clic, la commande passe d'abord. Si elle échoue, ou s'il n'y en a pas, le prompt part avec l'erreur dans l'onglet Chat du volet, et l'IA termine le travail.

## Déroulé

1. **Comprendre.** Fais décrire à l'avocat, en quelques questions courtes, ce que le workflow doit produire et sur quel texte du document il agit. Ne lui demande ni JSON ni commande.
2. **Éviter un doublon.** `pm workflows lister`. Si un workflow proche existe, propose de le modifier (même `id`).
3. **Code statique d'abord.** Cherche dans `pm --help` la commande qui fait le travail, ou sa partie mécanique. Une commande de vérification imprime `{"elements": [{"statut": "vert|jaune|rouge", "titre", "explication", "cible"}]}` : l'onglet affiche la liste en couleur et centre le document sur `cible` au clic. Si aucune commande ne convient, pas de `commande` : dis-le à l'avocat, le workflow reposera sur le prompt.
4. **Écrire le prompt.** Il se suffit à lui-même : but, document `{document}`, ancre `{ancre}`, commande à relancer, quoi faire si elle échoue, ce qui demande la validation de l'avocat dans le chat (par exemple deux entités qui pourraient correspondre), forme du résultat.
5. **Enregistrer.** `pm workflows ecrire --json '{"id": "…", "nom": "…", "ancre": "…", "commande": "…", "prompt": "…"}'`.
6. **Tester.** `pm workflows tester <id> <document.docx>` sur le document ouvert. Corrige et réenregistre tant que la commande échoue.
7. **Conclure** en une ligne : le bouton est dans l'onglet Workflows.

## Règles

- N'écris jamais `workflows.json` toi-même : `pm workflows ecrire` et `pm workflows retirer` seulement.
- Un workflow personnel de même `id` qu'un intégré le remplace : ne le fais que si l'avocat le demande.
- Pas de données d'un dossier dans un workflow : il sert pour tous les dossiers.
