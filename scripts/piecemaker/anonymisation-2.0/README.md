# Vérifier le mapping d’un Markdown

La commande travaille sur une pièce déjà convertie. Elle ne modifie ni le mapping ni les pièces.
Elle ne démarre jamais avec le scan. Utilisez Node 24.11.1 depuis la racine du dépôt.

## Préparer la revue

1. Sélectionnez la base avec `DATABASE_PATH` ou `CLOUDCLI_HOME`. Par défaut, la commande lit `~/.piecemaker-droit-francais/auth.db`.
2. Indiquez l’identifiant du projet, son dossier enregistré et le Markdown relatif à ce dossier.
3. Examinez les alertes et les extraits avant tout envoi. L’aperçu peut contenir des données confidentielles.

```sh
outil=scripts/piecemaker/anonymisation-2.0
node "$outil/verifier.mjs" projet-exemple /dossier/exemple piece.md --apercu --plafond 1
```

Sans `--envoyer` ni `--local`, la commande simule la revue sans accès réseau.
Omettez `--apercu` pour masquer les extraits dans la sortie. Le contrôle réutilise le dictionnaire et les règles de substitution du proxy.
Il masque aussi les URL courantes, les courriels et certains numéros. Un nom inconnu peut subsister.
La commande contacte directement le fournisseur choisi. Le proxy du serveur ne filtre pas cet envoi une seconde fois.

Les doublons et collisions détectés localement vont dans `alertesLocales`. Ces codes restent à relire sans requête dédiée.
`absents` liste les codes du projet absents de la pièce. Les codes mal formés bloquent la revue.

## Choisir le traitement

| Option | Effet |
| --- | --- |
| Par défaut | Une cible par requête. GPT-5.4 mini reçoit 24 mots de chaque côté des occurrences. GPT-5.4 reprend les incertitudes avec 64 mots. |
| `--progressif` | Ajoute une première passe de 12 mots avec le petit modèle. Seuls les avis incertains passent à l’étape suivante. |
| `--grouper` | Réunit jusqu’à huit codes dont les premières fenêtres se chevauchent. Fusionne les passages communs et conserve les autres occurrences. |
| `--lot` | Utilise [OpenAI Batch](https://developers.openai.com/api/docs/guides/batch). Relancez la même commande pour récupérer les avis puis lancer les reprises nécessaires. |
| `--local MODELE` | Lance immédiatement le modèle Ollama installé sur la machine. Toutes les étapes utilisent ce modèle, sans clé ni repli externe. |

Pour tester localement cinq exemples fictifs, lancez `node "$outil/evaluer-local.mjs" MODELE`.
Le résultat indique les verdicts et les durées. Cet essai ne mesure pas la qualité sur vos pièces.

## Maîtriser les coûts

Pour utiliser OpenAI, configurez `OPENAI_API_KEY` avant la simulation. La clé distingue les caches.
Après contrôle, reprenez les mêmes options et ajoutez `--envoyer EMPREINTE --plafond 1`.
Remplacez `EMPREINTE` par la valeur de `empreinte`. Le plafond est cumulatif par projet, en dollars, réservations comprises.
Toute modification du contenu préparé ou de la stratégie impose une nouvelle simulation.

Chaque étape indique son estimation et sa réserve. La simulation s’arrête à la première étape dont les résultats manquent.
L’estimation suppose trois octets par jeton et 24 jetons de réponse par cible.
La réserve compte un jeton par octet du JSON, une marge de 256 jetons et la sortie maximale.
La commande refuse une étape qui dépasserait le plafond. Elle remplace ensuite chaque réserve par le coût calculé selon les jetons déclarés.
Les tarifs de [GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) et [GPT-5.4](https://developers.openai.com/api/docs/models/gpt-5.4) figurent dans `modeles.mjs`.
Le calcul applique la remise de 50 % par lot. Vérifiez les tarifs avant utilisation. Le plafond local ne garantit pas la facture du fournisseur.

Le registre `auth.db.revue.sqlite`, à côté de la base, conserve les empreintes, les verdicts, les réservations et les identifiants de lots. Il ne conserve aucun extrait.
Pour les lots, la commande demande au fournisseur une expiration après deux jours pour les entrées et sept jours pour les sorties.
Récupérez les résultats avec le même document, la même clé et les mêmes options.
Une interruption peut laisser une réservation sans résultat. Vérifiez le débit et l’état du traitement avant une reprise.
Pour réessayer une requête, ajoutez `--reessayer IDENTIFIANT` à la simulation puis à l’envoi. Prenez l’identifiant dans `reservationsSansResultat`.
La première réserve reste comptée. La nouvelle requête peut être facturée.

## Lire les résultats

`aRelire` réunit les alertes locales, les avis manquants et les verdicts autres que `ok`.
Les motifs possibles sont `type`, `fusion`, `doublon` et `incertain`. Avec `--apercu`, une anomalie indique son passage.
Le modèle évalue la cohérence des usages. Il ne voit pas la correspondance avec l’identité réelle. Un avis favorable ne certifie pas l’anonymisation.

L’export Markdown reste facultatif. Lancez `node "$outil/generer-chunks-par-pseudonyme.mjs" projet-exemple /dossier/exemple piece.md`.
Chaque version utilise un dossier distinct. Le script conserve les éditions existantes et refuse de les écraser.

Exécutez les tests hors ligne avec `node --test "$outil/verifier.test.mjs"`.
