# Grille d'actions : test de l'expérience utilisateur du volet Word

Document à utiliser : `contrat-test-fictif.docx` (contrat de prestation entre deux sociétés fictives, aucune donnée réelle).
Il contient : 4 notes de bas de page, 2 paragraphes encadrés (bordure + fond bleu, articles 1 et 4), un tableau (article 3),
des modifications suivies de l'auteur « Relecteur (fictif) » (articles 2, 3 et 5 : remplacements, ajout, paragraphe entier supprimé après le tableau).

Pour chaque action, noter : OK / KO / gênant, ce qui s'affiche, les erreurs console ou réseau, et une capture si KO.
Rendu attendu : un tableau `n° | action | résultat attendu | résultat observé | gravité (bloquant / majeur / mineur) | capture`.

## A. Ouverture et affichage
1. Importer le docx dans un projet, l'ouvrir depuis la liste des documents. Attendu : rendu sans message « Load failed » ni erreur en haut.
2. Vérifier la pagination : les cadres des articles 1 et 4 ne chevauchent pas la ligne précédente, le tableau est lisible.
3. Vérifier les appels de note (exposants 1 à 4) et le texte des notes en bas de page.
4. Vérifier l'affichage des modifications suivies (barré / souligné, couleur) et l'absence de bulles dans la marge.
5. Faire défiler tout le document rapidement, haut puis bas. Attendu : pas de clignotement ni rechargement de la fiche ou du volet.
6. Redimensionner la fenêtre (étroite puis large) et ouvrir / fermer le volet avec le bouton « Volet ».

## B. Commentaires
7. Sélectionner un mot dans le corps (art. 6), ajouter un commentaire. Attendu : il apparaît dans l'onglet Commentaires et le compteur augmente.
8. Sélectionner du texte dans une note de bas de page et commenter.
9. Sélectionner du texte dans un paragraphe encadré et commenter.
10. Sélectionner une cellule du tableau et commenter.
11. Répondre à un commentaire, puis cliquer « Voir dans le document » : le texte ciblé doit être mis en évidence et visible.
12. Fermer le document, le rouvrir : les commentaires sont conservés, on peut encore en ajouter un.

## C. Propositions (modifications suivies)
13. Ouvrir l'onglet Propositions : les 6 modifications suivies sont listées (auteur, date, texte inséré ou supprimé).
14. Cliquer une proposition : le document défile jusqu'à elle.
15. Accepter une modification, en refuser une autre (si les boutons existent). Vérifier le document et la liste.
16. Vérifier le cas du paragraphe entièrement supprimé (après le tableau).

## D. Autres onglets
17. Plan / Table des matières : les 7 articles apparaissent, un clic y mène.
18. Fiche : s'affiche sans clignoter, ne se recharge pas au défilement.
19. Sources : les références (Code civil, CPC, arrêt fictif) sont proposées ou vérifiables ; ouvrir puis fermer une source.
20. Chat : sans conversation ouverte au préalable, poser « Résume l'article 4 ». Attendu : la conversation démarre seule, avec le modèle choisi.
21. Chat : changer de modèle, reposer une question, vérifier que le modèle suivi est le bon.
22. Workflows : ouvrir l'onglet, lancer un workflow sur une sélection, vérifier le résultat et le repli vers le Chat.

## E. Robustesse
23. Changer d'onglet rapidement pendant qu'une réponse du Chat arrive.
24. Ouvrir deux documents l'un après l'autre : le volet suit le bon document.
25. Couper le réseau / serveur un instant pendant l'ajout d'un commentaire : message clair, pas de perte silencieuse.
26. Navigation clavier : Tab entre les onglets du volet, Échap pour fermer, focus visible.

À la fin : liste triée par gravité de tout ce qui génère une erreur ou fonctionne mal, avec étapes pour reproduire.
