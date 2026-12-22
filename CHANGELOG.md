# Changelog

All notable changes to PieceMaker will be documented in this file.


## [2.4.3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.4.2...v2.4.3) (2026-12-02)

### New Features

* **fils:** suivi de progression et fin silencieuse ([f0f4fd5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f0f4fd5bb1e0fb6edaaaf665d833d56732b222a6))
* **orchestrateur:** partager la mémoire par sujet sans écraser un dossier ([32b9db5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/32b9db53fbb7c1a23d1ba1786811fd8dab04c15a))
* **orchestrateur:** rendre l'historique et les détails consultables ([7e1cec9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e1cec97c3acd124a4e0e1fd11a2c972d8c410d4))

### Bug Fixes

* **fils:** compléter les règles de conduite et le registre ([754207b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/754207b7c2d47fcb974353282a4747d3e58c7020))
* **orchestrateur:** arrêter les rotations sur erreur ([117f916](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/117f9169e1c00926db0d29e7abe122805cd20e6e))
* **orchestrateur:** borner le récapitulatif de reprise ([851e2c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/851e2c83bbe49a99dbcffb6e403ca2d29cc01685))
* **orchestrateur:** masquer la clé et compléter la réception L03 ([64775a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64775a3d81805877724d51c400ac2b80eb723416))
* **orchestrateur:** normaliser les références de livrable et refuser les doublons ([2842d0c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2842d0c9cc6a7927c5e911857edf43bb8315e235))
* **orchestrateur:** protéger l'invite et clarifier les consignes L04 ([3390ba5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3390ba52aeca48c4b5a84e741f6c78f16e562639))
* **orchestrateur:** protéger la clé de session du fil et tester l'outil Artifact ([009dacd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/009dacd67407babbccbc12634564f8b179a13cc7))
* **orchestrateur:** transmettre la version des livrables au serveur ([7a19d94](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a19d94ec687bf60e3b0c1b89af00d1ac6942016))
* **orchestrateur:** une ligne de livrable par fil, type et référence ([3358549](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3358549986bb01885c69b77677cb50399535d2c1))

### Documentation

* **orchestrateur:** déclarer les lectures paginées dans la carte ([1d740da](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d740da0f1559a472de557085d776cfaba1d3827))

### Maintenance

* **carte-outils:** embarquer l'instantané du graphe ([f231436](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f231436903f74006f85b92b734faa04383d3166e))

## [2.4.2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.4.1...v2.4.2) (2026-12-02)

### New Features

* **agent:** raccorder la vue personnalisée ([cc1891d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc1891dd13e8275fa9e02c4cb4f21c68167b1f80))
* **agent:** regrouper les fils par état et afficher les résultats filtrés ([0d8a354](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d8a3547f6cd5377e3409b8a676db40322892f38))
* **herisson:** suppression du hook de cloisonnement ([4879ee6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4879ee6a09d718f58abc0b75d4734412a835d35a))
* interdire cua_repl (lecture d'écran) dans les sessions Codex ([8578107](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8578107dd5c4a6353d41c5bd0cf6f8dbc3f361e5))
* **onglets:** placer Dossier et Analyse Tabulaire après Chat et Fichiers ([51a9c39](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51a9c3915e9e336c0e22d34d02303096c3ce9e20))
* **orchestrateur:** le dream devient un cron pilotable qui rêve le bundle OKF ([ab8824e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ab8824ebc5f32ad5fbd5dfc9c333da573ec3b40a))
* **orchestrateur:** mesurer les incidents et les tokens ([5f779b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5f779b5a6b1cb0b6c4cac4b0efb20f0228d28b9b))
* range les fils de l’agent en accordéons par état ([639aff9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/639aff9695964a2f602952189f5068f544792af1))

### Bug Fixes

* **agent:** clarifier les réglages différés ([b10fc75](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b10fc754a5a7c784be800c48b5ea91773a7690db))
* **agent:** réserver le MCP orchestrateur au coordinateur ([f9478f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f9478f217895569eaf96d5983d0961080c5c6e1b))
* **agent:** rétablir le modèle par défaut des fils ([0c51e31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0c51e3113eb8195fd550ce925b1841e6a958b155))
* **orchestrateur:** appliquer le modèle du projet ([89cd7c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89cd7c45eb013b4e30eddb9435b3fa1171e0618f))
* **orchestrateur:** limiter le dream aux dossiers autorisés ([39d4043](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/39d404368b5d4d0f6d67283bffbae92183e8d0b5))
* **orchestrateur:** reprendre les fils interrompus ([8160567](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8160567bdc50c13c4444bc4a4f01bf6df79e8e5e))
* **orchestrateur:** supprimer le bloc de citations vide ([44f7850](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44f78502c600e5ac2e15a63e31d146681aed652b))
* preserve coordinator batches across restarts ([fb3b072](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb3b07204738112ec3c56bf6c25561f796310f13))
* preserve quota errors after successful completion ([dcf66a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dcf66a9f81abee06945ff8442f48b155593de226))
* refine orchestrator quota handling ([62257b4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62257b444bd1eedffd3268800bd877f6fe10559b))
* suspend orchestrator after provider quota ([4a6c640](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a6c640c4bd28b3084b4a417b12667db0a5c0369))

### Documentation

* compléter l’audit de la vue Agent et des réglages ([1321632](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/13216328f81d26f200ae75adda15e904415c1392))
* consigner l’audit de l’agent PieceMaker ([4f1a844](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f1a8445b1fa680b649854391f472dd0f273429f))
* répartir les corrections de l’agent en dix lots vérifiables ([6cff415](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6cff41593be6dd77ddf38f38934a0b49f1d59d25))

## [2.4.1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.4.0...v2.4.1) (2026-11-25)

### Bug Fixes

* **mistral-sdk:** statut réel du compte et outils refusés appliqués au runtime ([5865a7b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5865a7b3f4eb3a991225408f602b67c322f1e3ac))
* **orchestrateur:** la reprise après recyclage part avec l'événement suivant ([0129127](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/012912799e77eb0f0e275023ca6cda5b114377fd))
* **orchestrateur:** recréer une session de chat disparue de la base locale ([5944b09](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5944b090705cb1e7575de53922e929d93bbeff8e))

## [2.4.0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.3.4...v2.4.0) (2026-11-24)

### New Features

* **brain:** goals par dossier (Goal.md, Memory.md, Archive.md, Timeline.json) ([c301442](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3014426f2b805b59ae0cd9596bef5f778be6153))
* **catala:** faits du dossier reliés directement aux pièces citées ([03ae6ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/03ae6ff2d202b0a39da154a049d70d6f0be051cf))
* **library:** library de l'agent central sur Legal-OKF, clients et projets générés ([66d21c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66d21c24bf133085bedca40b29ecf9275583b815))
* **okf:** bundle Context-OKF 0.3 validé par le Hérisson, frontend adapté ([4ba760a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ba760a9ec2e9769aa26b9ff899282a14f49b058))
* **okf:** bundle persons généré depuis la base, auteur gliner/agent/human ([b5957cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5957cd9d92afb903b29c56ff26351f5e3a9718b))
* **okf:** bundle restreint aux dossiers de type Pièces ([a8500ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8500ece997c05b05444d2496b5271b073da106e))
* **okf:** documents/ généré depuis l'Index du dossier ([7cd5dfb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7cd5dfb415465a615208cde16791a1b43b152528))
* **okf:** documents/ ne garde que les fiches générées par le Case index ([ed98b0a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed98b0adae22b71b69b430fe31f5bd790f44c31b))
* **okf:** fichiers du bundle limités à 500 lignes, concision dans le skill ([7c96f68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c96f685d5681604a53bbaa417d34fbb6e6bff11))
* **okf:** graphe libre à la souris et suppression de l'affichage de l'ontologie ([328fa9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/328fa9f835db995b7df936a2f3dbd0b7c37098e9))
* **okf:** liens persons réécrits dans tout le bundle quand un code change ([419072f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/419072ff0153448f69cdf8708d289450451c6a10))
* **okf:** ontologie Legal Ontologies Foundry à la place des prémisses ([be5b382](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be5b38200dced2c3186d8fec3216f90102bf305a))
* **okf:** verify refuse une resource hors des pièces de l'arborescence ([b8debc8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8debc8f7ad2cb9e02572029c70663d4ae69f2fa))

### Bug Fixes

* **brain:** un dossier n'entre dans le brain que sur choix ; noms Catala lus dans les goals ([181ea18](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/181ea18b517c235ab68f8326067dd5754847e0cd))
* **build:** typer les propriétaires de goals pour la compilation du serveur ([b0b492a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b0b492ab5540d2d9d69538f6f925f8013975e871))
* **okf:** erreur d'arborescence et roundRect du graphe ([7b7eea6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b7eea68f8493c64a4b6543c33423d2c2731540f))

### Refactoring

* **catala:** détacher Catala des prémisses OKF ([03b11f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/03b11f3767dfbedbf3230cf56d88292b20e93813))
* **dossier:** renomme l'Index du dossier en Case index ([e595b9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e595b9d201bf9900e6b237e2ac1d90a82f7b0c3c))

### Documentation

* **carte-outils:** ancre default_provider recalée, instantané régénéré ([1ae5ed8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1ae5ed80e016ab14ca693ee045e42499b64dc5b1))
* **okf:** le skill part de l'Index du dossier pour chaque pièce ([84004b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84004b7605af268428806edad278c55b922b94a8))

## [2.3.4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.3.3...v2.3.4) (2026-11-23)

### Bug Fixes

* **demarrage:** le serveur n'attend plus l'import de la Bibliothèque ([d2a46fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2a46fb2fc0e1e27e3802313908c8a15b6768a10))

## [2.3.3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.3.2...v2.3.3) (2026-11-23)

### Bug Fixes

* **build:** démarrer le serveur compilé sur une base neuve avec ses données vendor ([8be8a14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8be8a14dca92bad3ac0f58bfb34914d5179faf6e))

## [2.3.2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.3.1...v2.3.2) (2026-11-23)

### Bug Fixes

* **build:** charger depuis les sources les scripts que tsc n'émet pas ([a2c5af5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2c5af5c0f1a53f1d851bdb8c80794bea66c0d3b))

## [2.3.1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.3.0...v2.3.1) (2026-11-23)

### Bug Fixes

* **build:** embarquer dans dist-server les scripts non compilés importés ([866a4a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/866a4a2b85230d4b02f3b9941520058589d81431))

## [2.3.0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.2.2...v2.3.0) (2026-11-22)

### New Features

* **agent:** agent PieceMaker central au-dessus des dossiers ([9b275c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b275c8c2ee4a67880da26f8fd1d11c975f922cf))
* **agent:** ajouter le dream de l'agent central ([27ab9ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27ab9ac40017e44a9b77a504df381c59eaabd4fd))
* **agent:** cloisonner chaque session dans son dossier, pour tous les fournisseurs ([56e75d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56e75d834f4379ebe93fd96b70b7c48121cb635e))
* **agent:** fournisseur par défaut des fils réglable, qui suit le chat principal ([866ad4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/866ad4af672503374ee99676a1baf62bb52701c2))
* **agent:** icône PieceMaker et onglets des paramètres de l'agent central ([5db0efb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5db0efb6f6ae359afebf24e219cc5924ec4cc916))
* **agent:** joindre le rapport du Hérisson à la réponse d'un fil de l'agent central ([3a55cb2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3a55cb2ba82cf2255449cc9716a3e0249ac8070a))
* **agent:** lister les dossiers dans le contexte de l'agent central et éditer leur paire ([ddf494c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ddf494ccb7f0ac9d1772bd80718cd94c1f07f167))
* **agent:** modèle du chat, volet en une barre et statut réel des fournisseurs ([dd6e4f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd6e4f9ef5ff1fca2c4ebb735876e4c00e92efc5))
* **agent:** ouvrir l'agent central dans un brain choisi par l'avocat ([541c36f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/541c36f204325087162ce39ec094a16b4f02a1b7))
* **agent:** ouvrir les fils de l'agent central dans un volet imbriqué ([4ce29af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ce29afcc9db8730aa0959b4534cefe73bec1826))
* **agents:** deep-research-maker, revue tabulaire de jurisprudence ([fa79803](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa7980365fe017931f8ff0e169a9760426607e69))
* **agent:** session de l'agent dans le chat CloudCLI et volet natif ([5cf781b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5cf781b0f0dc8b12e0e9d05061c5dd1cc187088c))
* **agents:** noms d'affichage, recherche Légifrance réservée à research-maker ([6d65b38](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d65b38c7036a2b69abaa03b4569460b37aec7aa))
* **agents:** reasoning-maker centré sur Catala, modèle par défaut de l'utilisateur ([9636863](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96368634683570d187c5d0a10938aa0b7559a52e))
* **agents:** sous-agents index, premise, reasoning et research-maker ([449aaf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/449aaf6e13aa1a7ea6b06e7a93c36acdedec910c))
* **agents:** sous-agents PieceMaker installés d'office dans chaque dossier ([f8a351e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8a351ef1477b50742b1365be7703113e9bfea5c))
* **agents:** suppression de reasoning-maker et des commandes, vérification par sous-agent ([9be23b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9be23b2d7fed6f0f069fed1f38988491b55a31e5))
* **agent:** tâches arrêtées rangées en Inactif, suppression après confirmation ([833c5e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/833c5e8a22674f2a02ef0bc4866065954c1370af))
* **agent:** tâches planifiées repliées sur leur titre, détail et artéfact au clic ([6985c89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6985c89f9a48e1295d3d98b1b88b3c19a45b403b))
* **anonymisation:** prénom et nom seuls deviennent variantes de la personne ([5fef4ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5fef4cad906849eb667f43615f38457347507054))
* **artifacts:** afficher les créations du fil dans le chat ([4160b60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4160b60380cd700f5fd5965a3df5776c53c7675a))
* **artifacts:** Artifacts de Claude dans PieceMaker, templates dans un dépôt séparé, revue Plannotator ([fde79a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fde79a06313d91810b2687f9bd6149f833bd39ba))
* **artifacts:** identifier le fichier Word dans Eigenpal ([0712f7e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0712f7e3cf7691e3a2b15046f2852e7a23289ab4))
* **artifacts:** intégrer la revue dans PieceMaker ([e03cf44](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e03cf44c99ede82fbb0b10fa2a8d4cad3957dea9))
* **artifacts:** onglet Templates dans le volet Artifacts ([4838f9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4838f9d67e61c64c5c1c05909c4d058a8bf3f4b7))
* **artifacts:** ouvrir et modifier les artifacts depuis Projet ([5b0126b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5b0126bfd2bd480510bdefeca4b976dd93bd4baf))
* **artifacts:** références et scripts Python attachés aux templates ([ac00065](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ac00065efa5ecc6258c8e67c44f8f30e2139e34f))
* **brain:** déplacer tout le brain quand son emplacement change ([361f182](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/361f1820da64a2ca521ffa88d15e0f73b8536bc0))
* **brain:** ranger le suivi de chaque dossier dans Roadmap.json et About.md ([a4aca03](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a4aca0388a04becf38788f491fa7e739aea3c4a9))
* **browser-use:** add browser_upload_file MCP tool ([#1704](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1704)) ([2c49a4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c49a4a178b47bf90a27f405fb7692d9c528b70b))
* **browser-use:** let the user click and type in the Browser panel ([#1571](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1571)) ([a3a51d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a3a51d906ffb0906428f2fdbd13e2657441e96eb)), closes [#1570](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1570)
* **carte-outils:** commiter depuis l'artefact par un workflow GitHub ([342894f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/342894f9183f884d1c6bf61caa4e79138744b6aa))
* **carte-outils:** commiter par un fichier de demande prérempli sur GitHub ([a7cd5b4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a7cd5b4886197a57cc1df02843e5ae45caa6d60a))
* **carte-outils:** commiter par un ticket GitHub prérempli, sans connecteur ([6af1910](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6af191023d2af9897ad26ee30b5d78171b346b2c))
* **carte-outils:** graphe des instructions internes, lu et édité dans le code ([9d2f13b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d2f13ba0b5bbd882f59ec724e863975cb852c5a))
* **carte-outils:** modifier et commiter depuis l'artefact ([76510e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/76510e328baa321a8720dc9250e62b3c1d127816))
* **carte-outils:** n'éditer et ne commiter que le texte lu par l'agent ([c51182b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c51182bb01e1fc9a3725863b3e94a7a5d91b96fe))
* **carte-outils:** statut vérifié par instruction et par arête, retour dans le panneau ([8bcff4e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8bcff4e90e569ece624b5ef50eee7877ea99d316))
* **catala:** --au obligatoire pour la vigueur, titres à l'infinitif pour les règles ([5e67fe8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e67fe8956bfd95ce7245c5ed50e9d23e27ba741))
* **catala:** afficher les noms des sources dans la visionneuse ([e132f5f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e132f5fd039916ae36e6c0edd5950c3b1a3f2a9a))
* **catala:** afficher un arbre des exceptions dans l’onglet ([1331322](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1331322c8078d0f65bca9086ee698f4f4c7edc1a))
* **catala:** aligner le graphe et l'actualiser après vérification ([7cac59e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7cac59e9018415bed0452a75c63e125edc2fce25))
* **catala:** arbre du raisonnement lisible pour un juriste ([3c4b0a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c4b0a1b12e20d91a27918fb52055a4704276f4c))
* **catala:** bouton Rédiger vers un nouveau chat, onglet Acte supprimé ([a6304d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a6304d9fb7c4c6432b033e07b8a67901bedb300f))
* **catala:** bouton Vérification unique, sans alerte « Hypothèse du scénario » ([0817f01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0817f0123ebac4feb61b92d6a8dcdec7b5088f13))
* **catala:** carte ciblée en pastille, envoyée avec son fichier et ses lignes ([6643115](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66431150dbfdfce9147acf1120629173001e4d93))
* **catala:** catleg lit la date de référence calculée par les scénarios ([b7a4dde](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7a4ddea2045bb856f8c3783f2f0de1bdbbc3ca2))
* **catala:** cibler une carte du graphe pour l'insérer dans le chat ([c91545b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c91545b5a1e2340192a6b899bd91693dae43c7f1))
* **catala:** contrôle renforcé des sources (ancrage, vigueur, texte intégral) ([2eb20e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2eb20e4ebe7bc9a5d1f85604ff1ec8441543a7d8))
* **catala:** date de référence déclarée dans le programme pour la vigueur catleg ([2a77cd7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a77cd707d8ffe807d11adcfa494228d411dad80))
* **catala:** erreurs du compilateur, squelette, trace et fiche de syntaxe ([0a3ab9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a3ab9e70ebdd39422e1e66c182d60030d6338d6))
* **catala:** erreurs sous une pastille à bulle rouge, en clair, avec demande de correction ([e89252b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e89252bad5fd03fc35ac1e8bea6b63a8210b38a8))
* **catala:** exiger que les entrées dérivent des prémisses OKF ([22d359c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22d359cda6eccbfffd75a07666e64214fe11cbb9))
* **catala:** expliquer les executions avec le pack precompile ([c806739](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c8067397b36ca184fc2a69be5b973cc1509dbc51))
* **catala:** faits de scénario justifiés par ## okf:/_premises/<fiche>.md ([90d265b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/90d265b8e7866cc6876f11d5306f4e84c199bf09))
* **catala:** faits établis et valeur attendue vérifiée par premise-maker ([6d3ef70](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d3ef70aee016673dccc511564bb6c8a0cf377f6))
* **catala:** graphe des documents cités, une case par document ([71d8243](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/71d82435646b81f3b058cdcdd942f8ecc58c1ffc))
* **catala:** graphe en arbre, de la conclusion vers les faits, coloré par état ([68d9d43](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68d9d436a7fbdbb3c42e51a66d69289fbaed9533))
* **catala:** graphe en blocs règle, conditions, faits, conséquence ([14567dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/14567dc0164e8ef6722fd820f9c88fef8bc1b21d))
* **catala:** graphe en colonnes comme le raisonnement YAML ([0846167](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0846167d8ef9f1c5ee5d723e7c32f2abade03df4))
* **catala:** graphe juridique, objectif et documents cités dans chaque case ([7dfe698](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7dfe69898b2dcbbfd6d6a5f3da1dfcf58ccff75f))
* **catala:** graphe séparant le droit et les faits, en profondeur ([c8ee451](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c8ee45183befece69675423066cebfc2407d6010))
* **catala:** imposer doc et quote pour le raisonnement ([a4d0dec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a4d0decdacff33b2020a82d6d380905d05a94c61))
* **catala:** l'objectif est la conclusion finale, branches courbes ([04abb98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/04abb982ed92909e742569a53219b16c74cf0397))
* **catala:** la carte ciblée porte son identifiant, sa valeur et son scénario ([4fc6114](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4fc61140305957caafc09f94a8a6d99eb351ec2c))
* **catala:** le bouton Rédiger ne propose que les documents du skill de style ([3c796e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c796e61afa5bab2609ecbffc10b60f6ba2d656e))
* **catala:** le graphe n'ouvre plus de panneau de détail ([4f02218](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f02218673ff99b64ea36947d6364d43c8ac714c))
* **catala:** le Hérisson compile avant l'écriture, pm catala section écrit la source ([06efceb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06efcebff979d9c3f185be3ca0e1645ff609b767))
* **catala:** le volet affiche la date à laquelle le droit est apprécié ([807206d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/807206d4a09ab93df256505fb53e7a19086cd478))
* **catala:** montrer la règle, sa projection et sa justification à l'avocat ([4aad86b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4aad86b62630b4174a11a225088e37fc6db7ae17))
* **catala:** onglet Catala séparé et programmes dans .piecemaker/catala ([9cd0848](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9cd0848db1de0cd53ad8b37dd2e20a3e1f7f9177))
* **catala:** onglet Programme, texte Markdown et graphe de chaque bloc ([36723bc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36723bc3ee8d59eb11c99e43d5d9c820274c0e27))
* **catala:** pack Catala installé par l'app de bureau, pm catala et skill catala ([85e3bd0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/85e3bd03b89c6c040e9ab78651975df8553eaf9a))
* **catala:** precompiler le pack et bloquer les livraisons incompletes ([2c29867](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c29867c9a12928282303e8bc7e6f87f96bb120d))
* **catala:** présenter le raisonnement règle par règle à l'avocat ([5229729](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/522972935a221209986e2766dcfa30b8c10c4186))
* **catala:** présenter les règles et leurs conséquences verticalement ([c3ca974](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3ca9744c5dd115121db65507a54f5fd042e3ccd))
* **catala:** programme fondé sur les seules sources trouvées (modèle D) ([bd3f126](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bd3f12669e0d66b7f439c8ddb5f8cbc12cf42c8a))
* **catala:** projeter le dossier fictif d’indemnité de départ ([94a042e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94a042e3749d22de432c408e9345ec1239d8fe8c))
* **catala:** regrouper les contrôles et vérifier les citations ([89c6352](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89c6352f6525f136631441c79b662d06adff9b4b))
* **catala:** relier le graphe aux sources et aux scénarios ([317865c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/317865c90852260317d99116504e0b9afafb6e40))
* **catala:** relier les références et afficher les opérateurs en pills ([d2a53e5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2a53e51b0d1dbfa44e9562e16ed51cfa2794015))
* **catala:** reprendre les étapes et séparer les vues du volet ([2650544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/26505443efc40b87f1c986e151a2b6c63a3c7a97))
* **catala:** réunir condition, fondement et fait dans le graphe ([855a348](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/855a348742b1ca7edd5dee48bf303fc62a724dce))
* **catala:** style des titres fixé par le skill, sans contrôle mécanique ([9b84544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b84544df8d7859df9ca8c9f9a86e59631a79669))
* **catala:** titres des cases au participe passé (ASD-STE100) ([3b6ec64](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b6ec647c59ac9254d569929718ba61950622e79))
* **catala:** un programme par tâche, plusieurs raisonnements par tâche ([33f831d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33f831d37781f495f0b556d7b6b400a09a0f8e7a))
* **catala:** une décision de moins de cinq ans garde le contrôle distant de son historique ([bf50d2f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf50d2ff9947d099a8e86a7f9038f8ba14eb754f))
* **catala:** vérificateur plus strict sur tests, typage et blocs ([4248112](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42481126e9a66a5a5e2090d67a7d60513c9c30f3))
* **catala:** verifier formate les fichiers, skill en trois groupes de commandes ([6e3a951](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e3a9517a8b1afc2d91fe7b9c63ff1bdc7bcd8a4))
* **catala:** vérifieur branché sur le format titres ## et attributs piecemaker.* ([299eaaf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/299eaaf45762cba6fd66ac9dec5b8415ec45d306))
* **catala:** volet en une barre, fil écrit du raisonnement et onglet Acte ([59bb206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59bb206d1c1aed23e007a61c1e733cc1c110809b))
* **catala:** vue Catala dans l'onglet Raisonnement ([e3ea6ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3ea6ab76db0c299dd1e8be1d4ca232134602a9f))
* **chat:** carte de conversion du dossier au-dessus du compositeur ([ce543e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce543e69577b093076f029146eb834642749e5b0))
* **chat:** ciblage générique pour le chat, propositions d'ontologie ([0768b2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0768b2d00b084023890f4eed894f3626114d5b51))
* **chat:** name the permission mode in the composer ([#1631](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1631)) ([a82918c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a82918cac9cde8bee79173b193002efdbe1f7a30)), closes [#1593](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1593)
* **chat:** side questions answered by each provider's own session ([#1673](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1673)) ([dcc0bfb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dcc0bfbce58142ca41c526d13c83b7e5a9b4cf3e)), closes [#N](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/N) [#1698](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1698)
* **chat:** steer a message into the running Claude turn at its next tool call ([#1760](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1760)) ([624da21](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/624da21b795e90d1bdaa18c947d1868391dbe9fc))
* **claude:** offer pinned model versions in the Claude model picker ([#1790](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1790)) ([5bf1e91](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5bf1e91da160cffdd0767b5cbe6c17da4d9395b1))
* **code-editor:** download the original file from the binary viewer ([#1759](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1759)) ([ca95ec4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca95ec4ce50bd165d296484206dcf9b450b0add0)), closes [#1692](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1692)
* **desktop:** add Linux .deb build ([#1092](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1092)) ([a8c7813](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8c781397e38bde5f9020d4605bcfc382350c4e1)), closes [#1066](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1066)
* **desktop:** récupération locale du mot de passe par authentification système ([7a7b5b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a7b5b6e5c54b70c59ab285a722221abe0db8b74))
* **docx:** integrate Mike revisions and review cards with Eigenpal ([60bc07c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/60bc07c5fba7bcf22770b3eec0ef1d09dd66da05))
* **docx:** logo de Claude, Codex ou Mistral dans l'avatar de leurs commentaires ([057ed19](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/057ed1912923f17bbe5f64cfdafb779bbc3cf863))
* **docx:** relier les éditions docx-cli aux cartes de révision ([a254c00](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a254c00d7c3d4d7cd041f191fdab0a765374d980))
* **dossier:** bascule Prémisses dans la légende du Graphe, Index sans bandeaux d'erreur ([00d6d3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/00d6d3f3e11906be4cde4302638561177f647984))
* **dossier:** bouclier d’anonymisation dans l’en-tête du volet ([9717c23](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9717c23a410160ff3bbc11a27e78c3b19e3b97a0))
* **dossier:** bouclier d’anonymisation sur l’icône de pseudonymisation ([8755a76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8755a76e8ad1f19bb0e6f1dd8be01ce034e0c942))
* **dossier:** Index et Graphe en plein espace, légende flottante ([d362d0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d362d0d21a038b0030db89bf70132d0177b73e2c))
* **dossier:** livrer les types réduits et afficher les titres des documents ([8df9672](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8df96720902be4135725dbe107aa3f465f2bccf8))
* **dossier:** nouvelle icône Parties et icône d'origine sur l'onglet Index ([a48af01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a48af013612037be08eb0f80b01ed622fe9ec6db))
* **dossier:** table de routage des skills dans AGENTS.md ([a0659fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0659fde0fa3bb2edf7d69f65f070fbe62409e07))
* **features:** catalogue des features dans herisson.json ([3bc228a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3bc228a62c8eb696157a7686c008fc0745cd4b40))
* **features:** commandes pm en anglais, actions run, close et quickstart ([57c99f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57c99f604d448b1ce44f7cc6497076c21cc9752d))
* **features:** commentaires ancrés sur les éléments ciblés ([dc37a2a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dc37a2ade805fc92b4872d1c2c698139e1f3103a))
* **features:** feature Projets, déclaration du MCP et garde du Hérisson ([11566b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/11566b8a1a8cbaa80b4ce3185e2cd2d86949a9b2))
* **features:** outil OkfWrite, fin de la garde des fiches OKF ([b35c50e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b35c50e27a9c300219ccdec99a68ab9cce74fdd9))
* **features:** plusieurs liens par appel d'OkfWrite ([3157b52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3157b52eac0d5175b1ea1e388f486da2543ab2bf))
* **features:** renvoyer à la référence à lire avant chaque tâche ([b61253e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b61253e6bdc636d54c48c671c4ae24199a74f405))
* **features:** serveur MCP features (Feature, FeatureData, FeatureComments) ([572c45c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/572c45c53376196a4ad0901051454464ca0f404d))
* **features:** store FeatureData et FeatureComments sur fichiers JSON ([65493be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/65493be4213645a471809b2a5a0145d18f46c6a8))
* **herisson:** format avant écriture, rapport en delta, rapport complet en fin de tour ([0d8674e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d8674e6a7022d142ee17882887b0e1a450910bf))
* **herisson:** la fin de tour attend les sous-agents PieceMaker lancés en arrière-plan ([ffc032a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ffc032a3a5b8cc797b948440ebdc72d62dea3de7))
* **herisson:** le refus avant écriture cite le texte de la ligne fautive ([19f5507](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/19f5507c73fb20cdc68ea0071f2066c85c3ccc5a))
* **herisson:** messages du Hérisson à l'agent en anglais technique simple ([73b2074](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73b20746c02a2a63ccd73b961ad78b6f974d0d5c))
* **herisson:** verifier la memoire projet et le brouillon de revue tabulaire ([16acebc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16acebc34acb1675a0bc9394eb0cca1315cbeaca))
* **hermes:** profil dédié sans mémoire et rappels d'échéances ([208ece6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/208ece64e10b6ad9b24aad777a981fd5e964ae65))
* **hooks:** feature centrale, registre features.json et vérification après écriture ([c70bad9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c70bad9bbc7ac2a5a87c038a4944914d93e52a83))
* **hooks:** le Hérisson filtre Catala à l'écriture et suit pm okf ([57a3127](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57a31271fd260c9c9ba0aea12493e1894c2b8b11))
* **hooks:** le Hérisson refuse un programme Catala hors format avant l'écriture ([5b3ce09](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5b3ce096b0091aa663e04af520909d3136221362))
* **i18n:** add Simplified and Traditional Chinese Git namespace ([#1653](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1653)) ([ba51f62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba51f627813fcf79c11ce9ec76782401d76f5b20))
* **i18n:** complete Spanish translations ([#1624](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1624)) ([7238368](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7238368fca24e90938e9a6736d38af8b86575eb9))
* **i18n:** complete Turkish translation and add Turkish git namespace ([#1768](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1768)) ([62cfa8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62cfa8e526051ceff52a3b50d755b3598d2364fc))
* **index:** éditer arborescence.json ou ontologie.json crée une proposition ([c71a3ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c71a3ba4ea06177d582a0e718f77f2c1ca4a1205))
* **index:** l'agent propose l'arborescence, l'avocat valide en suivi des modifications ([aa3bed9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aa3bed98eef8f204dc59c35c10ba16bec18ef060))
* **index:** l'Index du dossier passe en SQLite, une seule vue dans l'onglet ([18e0e46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/18e0e4605a88b99fa6b9b074c2bba70f050ce098))
* **index:** mode chronologie de l'Index, les pièces seules par date ([d17e9bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d17e9bd7fe8891debf351592d5166cdb1a8e2d8b))
* **index:** pm dossier index ouvre l'analyse tabulaire du Dossier, le serveur range les pièces ([99975d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99975d42e124673f1886525f52987623a5e3b0ff))
* intégrer Hermes et raccorder PieceMaker ([8340442](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8340442feaddba37d4ee43e0aefd7fd95f223a8d))
* **legal-search:** garde research-maker pour Codex et délégation Mistral ([494a43d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/494a43d2746cba66ce2e39cfea5f4f06c329c58c))
* **legifrance:** cache local des articles pour les vérifications ([b4b541a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4b541a986f9419d426d5b741d6a3d7d701b79dd))
* **mistral-sdk:** délégation à tous les sous-agents Vibe ([3f5474c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f5474c76be29d74608ef969b2b5ec90c4f0bf16))
* **modèles:** listes de modèles dans le volet de l'Agent et changement de fournisseur dans le chat ([4f369dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f369dcde54a3d4f9e1b804cfcdfacbffbcef089))
* **models:** derniers modèles Codex en automatique, modèle Claude actif visible ([6764306](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67643062690ab895f3fe32ec091f79e299ec9e08))
* **notifications:** add an opt-in webhook channel for run lifecycle events ([#1714](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1714)) ([0b581d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0b581d4c19566988236699b6f72b2d99efeb0e29)), closes [#1586](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1586)
* **okf:** écran d'ontologie simplifié, liens entre pièces seulement ([99154e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99154e92acd36782dbf0146fd6a5bf708fdbc1b7))
* **okf:** faits, parties et contradictions, l'OKF fait autorité ([7ecbe94](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ecbe94f842d3bbc5b440dba7e66d5e8f5ed6847))
* **okf:** fiche à côté du graphe, couleurs lisibles, nœuds écartés, ciblage ([38403e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38403e86c2c482c75e39092cd9bc170fdb9379cc))
* **okf:** fiches du graphe au design de la fiche de partie ([ef88c85](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef88c85be39535323bdfb912b7b1fff5788852a4))
* **okf:** fiches du graphe ouvertes dans un volet latéral ([dc004dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dc004dc09e45ca1ed8038a053322d241dafe98dd))
* **okf:** graphe figé et resserré, fiche dans le cadre, signature et fichier source ([36ab6fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36ab6fd41ad39137341cb043d834c6a01565e838))
* **okf:** index du dossier au format Open Knowledge Format ([43fc0ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/43fc0abd08da8fd19b9cad51a0ded7fa6d4348b7))
* **okf:** onglet Graphe, prémisses masquées par défaut, graphe aéré ([06cac6b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06cac6be023c4b834a66fca50d8ec3375c58bf89))
* **okf:** ontologie des liens par dossier, réglée par l'avocat ([f1c111c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1c111c3c82103986cddac128f7f520a9a050296))
* **okf:** ontologie globale scellée, garde étendue à Mistral et au shell ([b74a3cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b74a3cc01255ee045304379cee0f9496bb44f02f))
* **okf:** prémisses, raisonnement Catala branché sur l'OKF, verify-graph ([f0f7c7c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f0f7c7c03347ec294524cc999a06ae2ef43ab803))
* **okf:** proposer les types de documents, contrôler les clés de l'ontologie ([febb0b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/febb0b18c9979e59aa0723f1ac4b3fb37ed4174c))
* **okf:** réunir les types, icônes et réglages du graphe ([c226a10](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c226a1096058fa152821bbf193953b7e82239dde))
* **okf:** une revue tabulaire liée établit une prémisse par ses lignes positives ([e1a9bab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e1a9babef1f4764c8665901c063c04d6b91bdd62))
* **orchestrateur:** état, service, minuteries et outils des MCP ([23a0088](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23a008816234daf97cb27211244c8fbda78db235))
* **orchestrateur:** modèle de données, prompts et spécification ([fc99cec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc99cec80900d8f2778bd15543234fc6d953cd0f))
* **orchestrateur:** onglet projet ([31e073c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31e073cfbf2bd43a7dd8f39879d8f3e5ec33fd92))
* **orchestrateur:** PieceMaker Agent dans le chat principal, fils en auto-approbation ([08cd674](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/08cd674d79c5bed7df2df42e1b8a82b99a734b46))
* **orchestrateur:** prompts génériques en anglais, règles chargées une seule fois ([904998d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/904998dd411bbaa53dfe817b1439ee43f1e9f8d2))
* **orchestrateur:** routes et câblage serveur ([fbf0d25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fbf0d256f993f286c1384b90100983a96ecb2e36))
* **orchestrateur:** serveurs mcp orchestrateur et fil ([4db4227](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4db4227b128006c9e30518d09f9fec8e80dff40b))
* **orchestrateur:** stabiliser le chat et recycler le contexte ([c9bf7f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c9bf7f63c556a60e0ab9ded83e6dca67cbae9215))
* **playbooks:** add protected contract reviews and Eigenpal revisions ([6002a88](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6002a887cc53938c0ac67b599387aa0630758ad9))
* **pm:** check numéroté par étape, okf verify unique, actes validés ([6551568](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6551568d9fb2044a47dc9779508e1268da5e3f67))
* **pm:** commande pm check, bilan court du dossier ([c6ad44e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6ad44ebc2b5a8bbc7f3bb3d8be4ada9488b3c3a))
* **pm:** commande pm dans le PATH de toutes les sessions (macOS et Windows) ([0771dec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0771decceacc81e2d888b1ec1b563ca581c16ba8))
* **pm:** pm dossier classer range un document dans un dossier de l'arborescence ([6bbabf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6bbabf601572cbf1ac72fc8e66b905c6a2ef5f42))
* **pm:** une commande par onglet ([4ddf6a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ddf6a940a88d30246a58265d37f815d53b7c7d1))
* **providers:** consommation 5 h et semaine, compteur Mistral sur la fenêtre de contexte ([f9a629b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f9a629b35be09aa02102aedcc90f42717f8b6681))
* **providers:** show installed CLI versions and update a CLI from Settings ([#1609](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1609)) ([bfb5319](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfb531973a00fb3b1b77db18d9fa07de36390811)), closes [#1529](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1529)
* **quota:** carte de limite atteinte, reprise automatique et chaîne de priorité ([9af9cd9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9af9cd9e2f7b3fd396d3cd73f4fb7b1d406ae45a))
* **sidebar:** aligner le bouton de l'agent central sur PieceMaker Agent ([3d0bf81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d0bf81523e3d09b48781568d9d14f916a81b8ea))
* **sidebar:** load older conversations on scroll ([#1784](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1784)) ([d18035f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d18035f4c1087d0e5de930a58ea06ac19b0353eb)), closes [#1735](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1735)
* **sidebar:** optionally remember expanded projects ([#1648](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1648)) ([97560f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/97560f12e4d2e62f9bb0bdbdc2884c7d960deecf))
* **sidebar:** regrouper les chats par état et faire clignoter le chat en cours ([fbbdfb7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fbbdfb7ae8346723c98a17fb809741e282e73b76))
* **sidebar:** rename sessions by double-clicking their title ([#1693](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1693)) ([fc2de9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc2de9ff5742865f0fc51d2dcebb44057120f58a))
* **sidebar:** separate Archive and Delete in the session menu ([#1758](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1758)) ([b994762](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b994762e09720bdfdac30d37766864bf69cb9ac2))
* **sidebar:** show forked sessions as a tree in Projects ([#1621](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1621)) ([9497bcb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9497bcb94a25ad44b379ec2f9fd9f5da36b7059e))
* **suivi:** nature, acte et objectifs sur les cartes, panneau complet ([6871bbb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6871bbbe0a74c81f4303573a81058541ae0e6de6))
* **suivi:** panneau du dossier commun au Tableau, aux Tâches et aux Échéances ([c5a23c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5a23c7dec7fa3a59d7f3229b121a93703d96261))
* **suivi:** préparation en deux étapes, Anonymisation et Index ([83a1d9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/83a1d9e07d51c50dd007f64c6e235c58a9d65b72))
* **suivi:** questions des tâches, skills de la Bibliothèque, mapping périmé ([ed7dd63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed7dd63ff960b2574017fa388b7cc5f71a91bd93))
* **suivi:** rédaction du document, document du tiers et validations bloquées ([58584a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58584a97e5d7745dd75ba274dd92387a16211532))
* **suivi:** relier le suivi des dossiers à Telegram depuis le téléphone ([1893076](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1893076ba3bca8bd6e4029fda37129b33d67c95d))
* **suivi:** tableau des étapes et file de tâches dans Suivi des dossiers ([e6ec762](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e6ec762feb41838bd01391025a1897d30b3b98b8))
* **suivi:** un but par colonne, l'action qui fait avancer la carte sur la carte et dans le panneau ([f675dd7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f675dd71e7cba6375a0cac84e2569623f1528345))
* **vibe:** hooks PieceMaker sous le CLI Mistral Vibe ([eff7ca8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eff7ca87839885e2e927f7b269622ab908f14408))

### Bug Fixes

* **agent-central:** donner au sous-agent l'identifiant de son dossier ([07bb72d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07bb72deef90d7e6a9eca4605eff85159514c0db))
* **agent:** bouton PieceMaker Agent introuvable dans le panneau gauche ([e809c9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e809c9a23620623e771495deb1d89147d9492b45))
* **agent:** en-tête du volet sur une ligne et texte à la taille du reste de l'interface ([c0fdc00](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0fdc00f997176beb01008298824c870a670c672))
* **agent:** let an API caller run Claude attended for MCP forms ([#1766](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1766)) ([8b46503](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8b46503e9a1e4c6aaa3e0d90110dc540ac8b5af5))
* **agent:** retirer l'import en double de WorkspaceMain ([f885538](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8855384a07abeeea9fe39232092a0b66d68e6fe))
* **agents:** deep-research-maker prépare la tabular review sans chercher lui-même ([1d16d5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d16d5c0f045f446f384d21ed16066b69b05fe77))
* **agents:** requête de deep-research-maker alignée sur le MCP legifrance ([edb2fd6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/edb2fd6911a4383d07e6266484bfc61dd55ac191))
* **agents:** research-maker suit les instructions du MCP legifrance ([ce0bfd8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce0bfd86ea0b429d845a4a8beea0d28007f4dafb))
* **anonymizer:** le nom d'outil d'une référence d'outil n'est plus pseudonymisé ([0e1a6e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e1a6e3a8506c16a19a6d582704aca832b4f6248))
* **anonymizer:** les noms d'outils et de serveurs MCP ne sont plus jamais pseudonymisés ([cd513c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cd513c6391834dddbba8b935e9766cccf00a2f83))
* **arborescence:** exclure .piecemaker et les pièces .md converties ([79afb3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79afb3b9b1d66e2f77675fa687c65edc059a6848))
* **artifacts:** rétablir le volet d’origine sans Plannotator ([3046d56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3046d56cff6b46294d11286b403d070229f5d650))
* **carte-outils:** afficher la cause d'un commit refusé par GitHub ([a2fa9f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2fa9f43511bab24b7da5cb85cc52d7e47f1f49c))
* **carte-outils:** appliquer la demande sur sa propre branche de PR ([d6cb809](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6cb809b86043fea8f617ad9539b6250836dcd4b))
* **carte-outils:** demander l'accès au connecteur GitHub avant le commit ([07ab57e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07ab57e67bf3d3f02eba1f83402beee2ba02b8ff))
* **carte-outils:** état git exact et libellés des sous-agents ([b3e75c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3e75c81d24105e93fc1d3d57e3c30d981e3c6e7))
* **carte-outils:** retrouver la version commitée avec l'ancre courante ([b779399](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b779399960e75467a619909a02dd41530f2f17f7))
* **carte-outils:** une ligne par morceau dans l'éditeur ([55ff604](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/55ff60445858619506281da83d7bbdcb3f40408f))
* **catala:** accorder le titre de la projection avec le raisonnement écrit ([d16657a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d16657ae9a974eb6490c7e1aa3f43fcc2a9f21c5))
* **catala:** afficher le commentaire des examens documentaires ([096ba6f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/096ba6f56d07aa9d280667f8e8d928249d4c2358))
* **catala:** afficher une carte pour l’état principal ([8d133ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d133ec533e23a4960eb7ded299de3c1134995be))
* **catala:** catleg contrôle les identifiants cités, date de vigueur automatique ([7e32d3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e32d3b842b439af85923b9d5026a5d01b377b31))
* **catala:** classes propres à la pastille du chat ([f7e95e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7e95e1558334a7dfd33c8ef5f03d6c60185b9db))
* **catala:** compiler Z3 sous Windows malgré flexlink ([ed427e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed427e30e6e2c7bcb764fed9345a58dc6d160be7))
* **catala:** conserver les modules Python et resoudre les imports des tests ([d4f8992](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d4f899222b91ed5b0140e7efb8f986bcc52adbce))
* **catala:** contrôler les sources et raccorder le lecteur de citations ([569d926](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/569d9260be2af612afc054f59e9bff47f2ebdf0f))
* **catala:** corriger la ponctuation des citations et nommer catleg absent ([ff44dfe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ff44dfe425018677cf3bdc0db8dd95cad903f637))
* **catala:** créer AppData dans le profil vide du contrôle Windows ([a85a75e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a85a75e0be3da88d3ca43239c0e8a131c7cfc2b7))
* **catala:** date de vigueur obligatoire, today ou AAAA-MM-JJ ([a763d5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a763d5c60830bd88bab8dcd7258176cbb65b72f6))
* **catala:** déployer les dépendances et préciser les alertes ([307b2c9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/307b2c9b61c7448c714e8e62404d849512c61303))
* **catala:** déployer les étapes appelées dans le graphe ([4a6f5bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a6f5bb548e38ab628db91cea8cb575eaf070d36))
* **catala:** fermer le détail au clic sur le fond ([be19d81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be19d81e6e74a18f694b34c87cce6e2ae5be4a2a))
* **catala:** intégrer les bilans aux étapes et ouvrir les références ([00bca2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/00bca2bca99a8664add62665fb83d3562fb76200))
* **catala:** l'explication donne la cause d'un plantage de catala explain ([89a03e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89a03e3ee0d68ae8c1c49c83bf0d460e221a368d))
* **catala:** la preuve donne la ligne et le contre-exemple de chaque défaut ([d6fc1fa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6fc1fa59e51f2a17ba20537ea3b74c7a24a1b5c))
* **catala:** la preuve réussit avec une variable non traduite par Z3 ([4c484aa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c484aa9a2bc557f6679417476e2217e2babba4a))
* **catala:** le typecheck donne le renommage du fichier quand le module ne correspond pas ([c22fa55](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c22fa5510e94ee1a850bab3860fb9f86f26666d9))
* **catala:** lire la citation sous l'occurrence du lien qui la porte ([a618c5a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a618c5ad55c4e6406d08ecfb56e025bb490f401d))
* **catala:** lire la version OCaml du switch par ocaml:version ([0e15bf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e15bf026edb1122850ec73b912e2a8db001a150))
* **catala:** ne plus exiger de lien pour un renvoi inclus dans le texte officiel recopié ([d10350c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d10350c02961f1ddc476e92fdb85ecabeaf61b42))
* **catala:** relancer une fois le prefetch topiary sous Windows ([a2ae8f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2ae8f12b6fb492125d57286af79e4f27a6e7eec))
* **catala:** relier les pièces et partager les branches du graphe ([2a7d06d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a7d06df0aaab5214d6a870f3a792de34f0c1925))
* **catala:** rétablir des cases reliées dans le graphe juridique ([3f06a76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f06a761bf34005e81191af108e4d9bd65e6970d))
* **catala:** retirer les données brutes du raisonnement ([b7bb09d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7bb09d5772b5a32e20ca09e0c48be37d22344dd))
* **catala:** squelette vérifié, refus du Hérisson guidé, nom de programme et maxTurns Mistral ([73db38a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73db38a59fc84f71ebe14af0f420c0ca79bfb8b9))
* **catala:** titre des cases dans #[doc] et contrôle du participe passé ([44abda5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44abda5ceb88b0ad990e1a4ea89cbc6bd0669ab6))
* **catala:** une condition de fait cite le document de la règle qui l'exige ([edab841](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/edab8415c7d265afda2bd06d882429b1a1becffa))
* **catala:** verifier bloque une prémisse OKF que aucune règle ne lit ([1d07993](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d07993108764b367b343f45e722746396028cc0))
* **chat:** afficher le bilan de conversion du vérificateur depuis son cache ([6adb827](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6adb827df19cbcafd46d0485d8aa1c8f43dead57))
* **chat:** afficher le tour qu'un message en file lance (upstream [#1559](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1559)) ([5e625ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e625ecb3580e9bd22fd4f2c0f0039c3ede88cee)), closes [#1498](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1498)
* **chat:** clean up only the chat a send came from ([#1775](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1775)) ([44fb09e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44fb09e6646b20a934924219861f8b9e96d75309)), closes [#1774](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1774)
* **chat:** clear a background task chip whose task already ended ([#1657](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1657)) ([3fe5aaa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3fe5aaa3e634da080cd3ffde670529b1f4ae7578)), closes [#1656](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1656)
* **chat:** decode Unicode file link paths before opening ([#1711](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1711)) ([58a28e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58a28e0445dbf194ada459cb5ccf0edb9f7631af))
* **chat:** dispatch a queued message as soon as the run it waited on settles ([#1697](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1697)) ([affe25d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/affe25d7a455052460e9c6bb9d9a6759847bb990)), closes [#1331](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1331) [#1331](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1331) [#1338](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1338) [#1763](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1763)
* **chat:** keep Enter a newline on on-screen keyboards ([#1602](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1602)) ([a11e469](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a11e469a56e143865de868ad46a1ce30152e7c14))
* **chat:** keep every follow-up queued while a turn runs ([#1634](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1634)) ([527d2ea](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/527d2ea8239b340ea396f90ad8e858f0eaed14f8)), closes [#1587](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1587) [#1587](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1587)
* **chat:** keep the composer buttons on one row as the token count grows ([#1683](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1683)) ([383e4f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/383e4f1a67dd41e25a434770278d7707622cf8b4))
* **chat:** keep token usage visible while the agent asks a question ([#1785](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1785)) ([a3a1d3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a3a1d3ab0f210649607c2291fd59a4a4ed1c5164))
* **chat:** masquer l’aide des raccourcis PieceMaker ([8e50670](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e5067009d07f1300eaed9c0838a4550c9238a93))
* **chat:** proposer la copie TXT ou MD au clic ([45b74e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45b74e9e7ccc42b9d2b0e9832f4e365e9830de82))
* **chat:** rendre au chat la police d'origine de CloudCLI ([34d94d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/34d94d9db064d6f4923db626c87aef5b2699bcf4))
* **chat:** report a background task stop that does not take ([#1762](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1762)) ([4e20c29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e20c29c313071baef2d973051e8ac272afb6b4a))
* **chat:** show MCP elicitation requests instead of declining them unseen ([#1725](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1725)) ([c6d6668](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6d6668d50b01bf12036ebfbb088aac8020b86da))
* **chat:** stop Escape in a rename or menu from aborting the running turn ([#1791](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1791)) ([e3980d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3980d60082c047292497ace1aceec3905f8389c))
* **chat:** supprimer l'action « Copier le message » au clic sur un message ([10429af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10429afc929527164c5b4a681db49cef8ba1980c))
* **citations:** ne citer que le droit et les pièces, taire les commandes ([9caa482](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9caa482da796531ca7768a3d1b5d42dfa37b42e4))
* clarify Fable naming convention ([0d94dcc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d94dcc616acbb6b307dec11d8245d9b785bcb78))
* **classement:** range la pièce dans le sous-dossier choisi ([788f131](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/788f1318d41a77ff038aae8c9d5ce636794798b8))
* **claude:** keep the Artifact tools in SDK-driven sessions ([#1647](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1647)) ([09e6106](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09e61067be9338efc7fc0b23f358414d3e47ca50))
* **claude:** label SDK sessions as claudecodeui ([#1677](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1677)) ([154b3b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/154b3b14d350a372dc085a62fa70f7e5e1810305))
* **claude:** type buildClaudeSdkEnv so the server build passes ([#1674](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1674)) ([cbdf8a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cbdf8a417527f2a73a687d133854bf7ec3c83180))
* **codex:** sous-agents lisibles, compteur de contexte juste, outils non doublés ([ad61b90](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad61b90b3df6da4a25a0f6ddef613603046f8f99))
* **desktop:** aligner les tests sur la barre de titre masquée sous macOS ([6980323](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6980323ab43479add964d819f08800ef0813bb96))
* **desktop:** marque PieceMaker pour le build Linux arrivé avec v1.37.9 ([e0e3c3d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0e3c3d110ea92a5cc6ac21bd733cfa475306cbc))
* **desktop:** masquer la barre de titre sur macOS seulement ([4543414](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/454341482d1c3cc5236fedba7fac148673d495d5))
* **desktop:** masquer les onglets Launcher et Local sur Windows ([b86b2cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b86b2cc59d3932cec2b0136b1dc30c2d773e56fe))
* **docx:** afficher le Markdown des commentaires ([7f36df9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f36df9e497583ca1df8d72627072d4ebea2b316))
* **docx:** alléger et préciser la question posée en commentaire ([7be2a35](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7be2a359d217a46340a53624eaac899006eb79d3))
* **docx:** atténuer le bleu et le rouge des révisions ([4c8e2b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c8e2b10e41a34a2f4dd5c794f53a38ba6dea7f9))
* **docx:** enregistrer les réponses dans un fil et les envoyer à l'assistant ([f9ef474](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f9ef4740ef21f98bd1d7d4bea35a755a70336490))
* **docx:** mettre à jour le document sur place et placer le bouton de commentaire sur la sélection ([bee6dad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bee6dad74f92d2776d76e065932ea1c776d553d7))
* **docx:** proposer l'envoi au fournisseur choisi même sans session ([571b54c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/571b54c882e713efc9f8bc38f892ced64e3e0778))
* **features:** schéma where lisible par Codex ([96e4b6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96e4b6cc32e99262c84406256f7a32f31f36f4f8))
* **file-tree:** fall back when Copy Path cannot use the Clipboard API ([#1719](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1719)) ([1e580f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e580f1e9f0431685d916657704985a6f238fd7a)), closes [#1642](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1642) [#1642](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1642)
* **file-tree:** let the viewer read any file under the workspace root ([#1622](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1622)) ([80fbeac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80fbeac124f917a9e67787777eb95a463582e62d))
* **garde:** guard-ontologie admet les lectures en boucle et en substitution de commande ([5dc82cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5dc82cc464baf79c36aede835e4a2d311bcf25b6))
* **guard-ontologie:** découper le shell en tenant compte des guillemets ([4f4e6e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f4e6e21e6343ae562edb3e9bd7ac00abd1a6ae7))
* **harness:** vérifier les citations de sortie de commande du tour ([b6201e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6201e9d62e9760820e7ee224cef51715db9f6cf))
* **hooks:** approbation Codex des hooks PieceMaker, verify-subagent dans le chat Mistral ([38452f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38452f5278befe31f3b350e82e92e83e2f2a9254))
* **integration:** conserver les preuves et les sorties du graphe Catala ([d6fe21c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6fe21c630db2b26c54a91902951b234c21c5af2))
* **knowledge:** typer l'amorce de mapping sans champ obligatoire ([72ee272](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72ee272b8b86784a5c2fe9d330110099440418ec))
* **legal-search:** hook réservé à research-maker et enregistré au démarrage ([ce1f088](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce1f0883a89560a82ac31470e4dec23cead18cc6))
* **library:** scope catalogue and collect Codex and Mistral skills ([b784007](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b784007895b13b1ded8d38169b0f01fc45392d21))
* **mcp:** OkfWrite reçoit l'ontologie scellée du serveur ([70d1901](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70d190131ce7e6efd0a0964fa7edf9ebf2c153b4))
* **mistral-sdk:** afficher et conserver l'erreur du fournisseur dans le chat ([3d245ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d245ab99709191dcc78f36cf511e34c9075b56d))
* **mistral-sdk:** aligner la fin de réponse sur Claude et tolérer la casse des outils ([b670b52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b670b52626b77452c793f88b9def39575a89bf43))
* **mistral-sdk:** approbation automatique de tous les outils hors mode plan ([a27eef3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a27eef3cea47ee906dea33386bade7c750e357df))
* **mistral-sdk:** résultats MCP en texte, arrêt d'outil propre, erreurs 400/403 lisibles ([8fb3318](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8fb3318c7bc2a2c33a2eecce375665f0f7b3eb57))
* **mistral:** limite de tours du chat portée de 30 à 200 appels du modèle ([26cb6fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/26cb6fd64fc5d25116e51c2af73ffb0341e7fafb))
* **okf:** dire comment qualifier une partie quand involves refuse la cible ([82ad760](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/82ad760f1c890e81d2afc79655dad7d8c1c8a425))
* **okf:** la qualification d'une partie attend l'avocat partout ([bfd20dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfd20dc1fd41b689bb1cd82a95a43c73afeedd06))
* **okf:** le manque involves sans partie qualifiée renvoie à l'avocat ([bd50522](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bd5052261b8ab61ace49edd4d38effcf71cb6d78))
* **okf:** nature « Type de pièce », refus sans fermer l'ontologie ([cd636ef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cd636ef8de7ff8451a5b6fa66a908219f5cbb241))
* **okf:** pm okf examinee clôt les pièces lues sans lien ; raisonnement renvoie vers Catala ([319faf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/319faf6eca89c4513f7292e71793b386407b848a))
* **okf:** reconstruit l'index après une mise à jour de la base du dossier ([93b15ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/93b15ce179deaad47c2fb306454c4e82cec59e65))
* **okf:** verify et lecture n'écrivent plus, citations et dates tolérantes ([ee28011](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee280119ae7a57813716d5ff992f60a423631de7))
* **opencode:** list the user's OpenCode models on slow or busy hosts ([#1724](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1724)) ([b28a767](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b28a767c1c2426b19b9536db1b2b68e52638a9f2)), closes [#1695](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1695)
* **opencode:** read only the requested page of a session's history ([#1722](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1722)) ([0bd1b79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0bd1b79b821b891f09e18b3ff4a88f9fda55e5f3)), closes [#1696](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1696) [#1696](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1696)
* **opencode:** read v2 `providers` config and JSONC for status and models ([#1783](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1783)) ([66c507a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66c507ae4eae1ac2c151a0581fcd022caebd270f)), closes [#1771](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1771)
* **orchestrateur:** attente sans provider et cache des statuts ([ce4a1cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce4a1cb552beb91c7ece57c5d5072b0c39f1628e))
* **orchestrateur:** le serveur ne plante plus au démarrage d'une installation neuve ([89c4788](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89c47886ee30af9a21a889376ddbec223b1c91ce))
* **orchestrateur:** les MCP visent le bon serveur et les modèles sont vérifiés ([aad3171](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aad317158cddd7734f33aaead68e9ea366cc2aa7))
* **orchestrateur:** ouvrir les fils dans le volet droit ([56ca49e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56ca49ecb507ec6832315dbf5d3674f302f452ec))
* **orchestrateur:** un provider connecté en cours de route est vu en quelques secondes ([9bbe6f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bbe6f19c01f5d5838f9fbe97d0d3500b11facda))
* **playbooks:** explain expired Claude authentication ([9742d7c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9742d7c8db4e0bf77f7a48d68ba335a03b1accd4))
* **pm:** attendre la conversion en cours, clarifier l'avancée, taire NO_COLOR ([a83ed9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a83ed9de9fdb858837547af3ea13fc191a6ac619))
* **pm:** le lanceur Python passe par le lanceur généré et ne déplace plus les données ([b4f28e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4f28e18fc5cf4a7e000f8eadb30f68506c0c9ef))
* **pm:** messages de preuve, de prémisses et de fiches qui nomment la cause et le remède ([7cfa1e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7cfa1e8ba05fe10b86ca5d90eacb50355a69482e))
* **pm:** pm check dit « en cours » pour l'anonymisation d'un dossier copié pendant le scan ([5400fb4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5400fb445b22efdb6d85ded017d87f33efed01c9))
* **pm:** pm check liste chaque condition Catala sans prémisse citée ([d5b95e5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d5b95e54484bc318de9e87a53cfd10725481e5d0))
* **pm:** pm check nomme chaque document sans type et dit comment lui en attribuer un ([cda74a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cda74a30029152cc8efa31b2750bbec446940f8b))
* **pm:** pm toujours dans le PATH, sans chemin de secours ([0fb0e68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0fb0e68c586a39e28577bb209766d7591e40df22))
* **pm:** taire NO_COLOR dès le lanceur et laisser lire par sed -n sous le garde ([5d40043](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d400431864ce4e179c1ae4061c3977e36673394))
* **protection:** demander la taille quand plusieurs fichiers ont le même nom masqué ([73218b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73218b046417ce6a1896786d5d912f09b3567354))
* **protection:** les commandes pm okf passent les hooks, segment par segment ([e42eabc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e42eabc92b8bed1e42a45a535dc1c6ba7e5c0a0a))
* **protection:** pm okf accepte le chemin pseudonymisé que l'agent recopie ([2ea127b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ea127bd1fb120e18c04c650c23afb4a4ce3bc8b))
* **protection:** pm okf link peut citer une pièce protégée ([2c3d2da](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c3d2da0041b6bf5801063510bab476a60c4edd4))
* **protection:** retrouver le fichier quand le nom contient une autre variante ([62c8819](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62c8819ec692d30f018833be276337fb40f04247))
* **scan:** réanalyser un dossier copié marqué analysé mais sans entité en base ([1d08d71](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d08d71e3ebf16e080d4a61815d5ba9e4f1f8551))
* **scheduled-messages:** stop one held-open turn from blocking every queued message ([#1763](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1763)) ([a306d01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a306d01cb7ebdad33317e84a8b73142283167dc9))
* **scheduled-messages:** take a sent message's banner down without a reload ([#1613](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1613)) ([4edd7e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4edd7e940fa90d52fb3588aea269511f6d64ca2d)), closes [#1546](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1546) [#1546](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1546)
* **sessions:** make the session watcher's ignore list take effect again ([#1638](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1638)) ([e66cafc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e66cafcb6129297060e612bcfccf867343828045)), closes [#1156](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1156)
* **sessions:** skip malformed JSONL lines instead of dropping the rest of the file ([#1643](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1643)) ([6780c08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6780c0845c924f664243782ffd703f5e4097a690))
* **side-questions:** keep reasoning out of answers and break between messages ([#1767](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1767)) ([fe5b2e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe5b2e71fce6e79b18f451f9bee026019bc719aa))
* **sidebar:** ajuster les raccourcis de session ([5a36703](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5a36703d93da51396477a1389756d2bb6ebb3134))
* **sidebar:** garder le clignotement du rond ambre « en attente » ([d6a74a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6a74a33c9e60a8949b036d8b08d8333c027e2d2))
* **sidebar:** le chat en cours prend le petit rond orange clignotant de CloudCLI ([1e94eb2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e94eb2093893f51d29be42a26573ae90b283833))
* **sidebar:** make "Load more sessions" fetch every time it is clicked ([#1629](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1629)) ([8d9bfbc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d9bfbcd0923019b53eedadf94567e3d79e21b9e)), closes [#1598](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1598) [#1598](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1598)
* **sidebar:** offer session forking in the mobile options sheet ([#1597](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1597)) ([3491cf9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3491cf9fa4262cf85bfffca4829d565ff959bcdf))
* **sql:** un homonyme garde dans son libellé le code de son identifiant ([23b9ef9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23b9ef96bac6c656f09662546b58a67f946bdc2f))
* **sql:** un prénom contenu dans un nom partagé ne fait plus choisir le code d'une autre personne ([903bb3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/903bb3a577e73e50fef081a98991e7f7247a4404))
* **suivi:** carte sans erreur ni attente, dernier état valide conservé ([c4b61cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4b61cb95dcf19edd3f96e0c53c4ee4374b0c99b))
* **suivi:** corriger les parcours et vérifier les dates ([1c008f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c008f8315f62950fb3421f448f173a402924932))
* **suivi:** la carte en préparation indique l’état de l’anonymisation et de l’index ([62cfd76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62cfd765086cf212492115a197cddb80c3fe3e5b))
* **suivi:** la préparation du dossier ne bloque plus les étapes suivantes ([4808c52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4808c526b426aab222804140f749fb2a876cd091))
* **suivi:** pastille d'anonymisation verte dès le mapping validé, sans attendre la conversion ([3b9e576](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b9e576d8e578726683ec2db981d55f1633a24e1))
* **suivi:** pastille d'anonymisation verte une fois les pièces protégées converties ([b180037](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b1800376f68a26fb27fab1264c64670c7d518fcb))
* **suivi:** préserver les versions et préparer tous les dossiers ([144efeb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/144efeb4b22ee33c2e9ecfffc374ea38bbc55fae))
* **suivi:** rétablir le Matter board dans Échéances et son code couleur ([019bff1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/019bff1404e36b0337f26e5ccc848165469b915f))
* **tests:** typer la recherche de l’aperçu Artéfacts ([500cd76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/500cd7614c15b3687ca10a9fd75f7f8af94877c7))
* **volets:** fermer une conversation annexe seule et fiabiliser le plein écran ([2b01794](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b017945496b8846cd2210e25508b29b8a2c8968))
* **volets:** garder le document agrandi quand le volet Fichiers l'accueille ([c644d08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c644d085c35755097e6312b77b2ff784462d8bf8))
* **volets:** nouveau volet au-dessus de l'Agent, fermeture du volet Fichiers avec ses documents ([d736c53](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d736c53e85f2ca3c8dff72c6557c65767dc51927))
* **volets:** pm n'attend plus le volet quand aucune interface n'est ouverte ([ed23707](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed237078ddad07c63c7dd040d0549d66f84052bf))

### Performance

* **agent-central:** arrêter la boucle TaskMaster du sous-agent ouvert ([b597e6f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b597e6feb225f08b78f50ff1bb4c72f5ad0d46c1))
* **catala:** citations déjà validées en cache, analyse du programme en temps linéaire ([a80bbf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a80bbf01b971a5053bb10118cff12a9c2dc5775c))
* **catala:** verifier calcule une fois dependances et exceptions ([a6b2c2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a6b2c2ddbe2b8bdb64cf54fdbf79e5b82824323d))
* **pieces:** partager la marche des pièces en cours et arrêter le parcours au plafond ([b4200ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4200ab94ab7e003767e616082f3dab53ccff61f))
* **pieces:** un seul parcours des pièces par aperçu et un realpath par fichier ([3506d23](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3506d23dcbc89951cd1cb88d7c47196ed6e9cfad))
* **scan:** segments GLiNER passés un par un au modèle, CPU divisé par 2,2 à 2,6 ([3f741fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f741fcd401c0a5beb0aa946252ae4ff479b121f))
* **suivi:** fiche légère dans le panneau du dossier, sans iframe du Matter board ([3401517](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3401517578396734c97d311d73f5fe78b0b6bad7))
* **suivi:** onglet Tâches affiché sans attendre le rafraîchissement du tableau ([52fe4f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52fe4f13bf42bdd2fdeaa0ad0ff0842439665348))
* **suivi:** tableau instantané, recalcul en arrière-plan, exclus ([d5e34c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d5e34c1d702ad15abde8e4267603baab0a74b42d))

### Refactoring

* **agents:** ne garder que le sous-agent research-maker ([479fafe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/479fafe0de33b6167fc6cce949ac73019b79347d))
* **auth:** un seul client authentifié pour l'application et les plugins ([2b18cfa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b18cfad567c4077430ca5016a47dd3f0b5a8144))
* **catala:** retrait du système de preuve des faits ([2cacd69](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cacd69ac6349b5db47ee8292ab0fea00d229cf0))
* **citations:** un seul cache, citation-sources ([51c48ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51c48ede4526a1b2dd8bb8278755dc5f0087fc0d))
* **claude:** migrate the runtime provider to TypeScript ([#1600](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1600)) ([7ccd6ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ccd6ab9a1829f7e82e55a1e2a49bc0c4bf5dc2f))
* **etapes:** retire preparationForcee, jamais lu ([bc4c2c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bc4c2c68ad88a7f8e29a85b7746478658df25051))
* **features:** open au sens d'Artifact, pages à lire sans champ quand ([5d5de5b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d5de5b5fe9caf8af92af233d64a48d1070207b7))
* **features:** reprendre les paramètres d'ArtifactData et ArtifactComments ([1367b48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1367b481e2dd6d143fdc53058e14bd437759ea17))
* **hooks:** fichiers du Hérisson renommés herisson ([fcf61ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fcf61ca34c677c2ebff0e2d87e816cc36bd4d5b4))
* **hooks:** raisonnement retiré du registre des features ([0ecd102](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ecd1022d327a7cecf0f0a8aca94ecf33eeaacd1))
* **okf:** liens et commandes en anglais ([65d2ff5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/65d2ff54bbeb9f3936df5d344379c92fe05e766c))
* **okf:** SQLite fait foi, les fiches sont des vues régénérées ([ace1628](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ace16281e461175eff73193b1bae586b0693f295))
* **ontologie:** l'arborescence rejoint ontologie.json, commune et scellée ([0ec736b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ec736b312495383345a608075c6c6892ad919d0))
* retirer le raisonnement YAML ([52b239a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52b239ab6bfbfb8bdbc39a1a5d64920d0ddf192f))
* **types:** arborescence.json seul porte les types de documents ([717f7ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/717f7ecff6bd3707966ae9245783b588be0f5496))

### Documentation

* **agents:** descriptions des sous-agents et commandes en anglais STE ([16efcec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16efcec5a1c593cde0cc74ead0a5761e47f50e96))
* **carte-outils:** commit en deux clics, PR ouverte par le workflow ([fa4ee45](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa4ee453c85c17be6152d151d63d64f0495e70da))
* **carte-outils:** garde de recherche Codex et délégation Mistral ([cfe98a7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cfe98a777ea995dab5e4088a481c0837c65f66bf))
* **carte:** hook verify-subagent dans la table des hooks ([8fe226e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8fe226eab93af1b97cdb1d7bd6a941306bfa3cb7))
* **catala:** carte des outils alignée sur --au obligatoire et les titres à l'infinitif ([03d87b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/03d87b01478a212b2aa3ee855f55c7a6ebab8988))
* **catala:** distinguer la rédaction native des ajouts PieceMaker ([19c3865](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/19c386595298aa3e2086843b93d20c609c2b6bb6))
* **catala:** fiche de syntaxe vérifiée et nouvelles commandes du skill ([5a3fd73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5a3fd73a0a55ff1879a15396e112d58362aad69b))
* **catala:** format des programmes aligné sur le livre Catala ([ab7e7a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ab7e7a4c46dbf5291790304121a0c0932d12e03e))
* **catala:** pièges du nom de module et des liens de citation ([f340f8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f340f8e5d49d194d3a36b68be830044c8e722d98))
* **catala:** préciser la provenance native des règles et conditions ([3eff83c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3eff83c0fd78cfcd0ca749e51031407cfe7ec983))
* **catala:** préciser les références et annotations natives ([9d138b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d138b2038c17b1ee125c8645c495faf9d823102))
* **catala:** skill reformaté sur le livre Catala, faits prouvés par une pièce ([8e16a5b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e16a5bac12f7c544ca2e6ef9d9b2ccb56c89de1))
* **catala:** types admis, énumération inter-module, date de vigueur, sources citées ([a906d62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a906d621e5dc19314c12e22007b5e5bc9af390eb))
* **features:** documenter le MCP features et les commentaires ancrés ([db246e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/db246e780aef042d1f7d811aef62af1c25b3f009))
* **herisson:** isoler Le Hérisson dans Le-Herisson.md avec le texte exact de ses messages ([150314b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/150314b0fd4a0a65d16a9bc81fc19f4ddc09eaec))
* **hooks:** la feature centrale s'appelle le Hérisson ([50c5a88](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50c5a880c380cd50be2f44a5d8732bd472a74bb3))
* **ocr:** consigner les mesures des seuils Small ([eb27a27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eb27a27241d3f94be3963a49a9e838a86ba86932))
* **okf:** mentions porte une citation, identités en clair, verify sans reconstruction ([90a0bcd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/90a0bcd765ffbc345d7b78bfff7bc395857ae5fc))
* **okf:** phrase OkfWrite ([66a2bc2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66a2bc280a8ad6ed9a55fe0a571bb63b5d2bc92c))
* **okf:** SQLite fait foi, la revue tabulaire ne pose plus de prémisse ([ab19451](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ab19451d08323c112c0846779743e0bc49a49a2e))
* **plugin:** les liens OKF passent par OkfWrite ou pm okf ([f1b916a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1b916a4255cd9967ca5d9c51a768fed7c58cfd3))
* **plugins:** list the ccx plugin ([#1718](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1718)) ([7c1a631](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c1a631f94ab321cbf057aca1db1e3f134bfff00)), closes [#1636](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1636)
* **premise-maker:** prémisses lues dans l'énumération Prémisse ([de52038](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de52038a17b86a4a63e5c2782bf76de7782915f1))

### Styling

* **suivi:** align date list and launch menus with deadlines ([94a0782](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94a0782be98a14a6612ce83acc0384f655c1cdd9))
* **suivi:** case des exclus à droite du titre, légende au survol ([d1b8c92](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1b8c92016abcfadeab981d176938866884149c9))
* **suivi:** panneau du dossier déployé comme celui du Matter board ([80b5765](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80b5765808e18e5088bcf2cf4c667fe543c97bf4))
* **suivi:** style du Matter board dans tout le panneau ([e18581c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e18581cefbd8db43cbd39230669a0cf73a19494e))
* **ui:** passer toute l'interface en police Inter ([fee8566](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fee8566ba17d0fea72808ef99e9d89f8f507b306))

### Maintenance

* **carte-outils:** instantané à jour ([4adcebf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4adcebf8b4fb21b69ae91e32f2db316ceeb14981))
* **carte-outils:** instantané à jour ([e1f46bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e1f46bb87a1c3b003b85bac4e0b5bf140b251169))
* **carte-outils:** instantané à jour ([bbd2227](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bbd2227442beed64fef584b3c32be9b0ef9cfccb))
* **carte-outils:** modifier des instructions depuis la carte ([0e9a039](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e9a039ea8b0c3c2caaa4b15d4f0c7633c5f46b6))
* **carte-outils:** modifier des instructions depuis la carte ([ba19e57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba19e57f7a884c2e08fb31e98c5fe6647e347b54))
* **catala:** épingler le pack catala-pack-v1.3.0 ([d945141](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d9451414fa180f2208680b5d89e02c754a313ff1))
* **deps:** upgrade Codex CLI and SDK to 0.166.0 ([#1738](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1738)) ([7288d19](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7288d194e33fd6e4bf07dabe593ceb3ebcebedf3))
* **ponytail:** update local Claude plugin weekly in background ([6b335e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b335e0aa0815ab92aff7fd4cff032f5876f827e))
* **release:** v1.37.6 ([c17c2f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c17c2f6d5f7e1e1d47fe37144ce0b2030002e331))
* **release:** v1.37.7 ([13e9ef6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/13e9ef64977d909eaf881eb83fec250c679f3d5c))
* **release:** v1.37.8 ([2053f3d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2053f3d7a086fd44f7fe373c913da487629b0a95))
* **release:** v1.37.9 ([f86543f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f86543fad81d5687bea98644b752fa08fa0da538))
* **release:** v2.3.0 ([72f475c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72f475c188d853269aabfa0d97477a920b5312e2))
* **release:** v2.3.0 ([67d9152](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67d91527644e356c93e458a5f81b4400ad57c535))

### Tests

* **agent:** vérifier les règles de cloisonnement Claude hors Windows ([f95a20a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f95a20aa1bdf42a5d4ac9fc887882e0a9421b63b))
* **anonymizer:** wip reproduction chemin recopié ([1a8a8f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1a8a8f9ff4cddfc90fa0ff0041b135e273676a79))
* **cloisonnement:** un usage CLI ordinaire reste libre ([7908de5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7908de5bbbf384a13c5893c3322202ec63fb880f))
* figer la date des tests de suivi et isoler le pont de l'éditeur ([2a32175](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a3217528196be7319ea4bbcbf2e08efd4008dd4))
* **pieces:** le test de renommage attend le champ protected des pièces ([93fe98b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/93fe98b5ad4094e86b6ba67f79ccb64c8f6e783d))
* réaccorder les tests serveur au comportement actuel ([b03d936](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b03d936a06d7a473416e2790125a0442381213fc))

## [2.2.2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.2.1...v2.2.2) (2026-11-13)

### Bug Fixes

* **libreoffice:** télécharger la 26.8.1.1 depuis l'archive permanente ([ad112b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad112b0e95c2c0dc31df112d68707bc13d0a0b5c))

## [2.2.1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.2.0...v2.2.1) (2026-11-13)

### New Features

* **desktop:** récupération locale du mot de passe par authentification système ([57485e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57485e8e855c77a848f125d69e5d1dba8c341d87))

### Bug Fixes

* **guard:** contrôler les auteurs et retirer les fichiers locaux du suivi ([8e5ec7d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e5ec7df223cf3042711eff4cc752ff53724e736))
* **library:** scope catalogue and collect Codex and Mistral skills ([f2c2ecf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2c2ecf58387a29c3018e515dccecd41d9b36007))

## [2.2.0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.1.0...v2.2.0) (2026-11-01)

### New Features

* **chat:** afficher les actions de sélection au survol ([5759aa5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5759aa58471fcbd21c6c9cc6e2a6bfe1c9f714f2))
* **chat:** anonymiser ou démarrer une conversation annexe depuis une sélection ([2e480db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e480db1b5636c584013d7b87963d685348f6867))
* **chat:** masquer l'historique copié dans le volet de conversation annexe ([0252521](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0252521e2fd3add2add005f817e6dee5ceed120d))
* **chat:** ouvrir la conversation annexe dans le volet latéral ([a60ea23](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a60ea23412b32dd7b55446cf4816ec78599ba8b8))
* **docx:** envoyer un commentaire au chat ouvert ([9793242](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9793242fccb8ee2f93c674ef2ff54cc51339b35a))
* **mistral:** forker une conversation du SDK ([cc8c528](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc8c528c1d4e873f54f25835e8d6061edbe163fd))
* **style-cabinet:** configurer le style Word et l'injecter dans LibreOffice ([ca4cfb5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca4cfb5e27069492ad0d8b9864bfcd3ed51287f9))
* **style-cabinet:** finaliser le skill et ses templates ([9ecf0b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9ecf0b2ffadce59ad4e8be30d320418664ceaec8))
* **style-cabinet:** remplacer le template de conclusions par celui d'assignation ([9c59155](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c591559ca95977cbe9f6b096ebb077dec94349d))

### Bug Fixes

* **desktop:** authentifier la recherche de Python dans la release Windows ([6719086](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6719086b984263a8dfffa9cd647999ab42419b31))
* **docx:** signaler les échecs des questions en commentaire ([dec0fef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dec0fef83247307c4c2f1feb90ec76187a6b5f90))
* **skills:** retirer de legal-code le renvoi au skill supprimé ([f8407c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8407c2da640ba8e1f0c975407ed9e24a5f5041a))

### Performance

* **ocr:** calibrer Small sur trois corpus à 300 DPI ([6b7311b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b7311b6789045d99019991f38f1c9c7c8d77678))

### Documentation

* interdire les captures d'écran pour tester ([bcb8358](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bcb8358c600c6d39ae5a9c4212181b229d34e296))
* **outils:** ajouter style-docx.py à la carte ([67a6614](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67a6614997c6e3a43b67124b0d20dce76fe5bde1))

### Maintenance

* **guard:** ajouter des termes à la liste hachée ([4ffd814](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ffd8140cb4b38699d534e0be41aca98a6d013d9))

## [2.1.0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.59...v2.1.0) (2026-11-01)

### New Features

* **arborescence:** sous-dossiers indentés et règles alignées sur arborescence.json ([5c1ef84](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c1ef847c554f17fbb12370d2b423ef51b8e2ae0))
* **bordereau:** commande pm bordereau, retrait du code mort du tampon ([6f3fd3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f3fd3bcb08df4564fa8ad4097c48e797b3a76ed))
* **dossier:** chronologie en tableau et ouverture en analyse tabulaire ([5d3bfba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d3bfba919b417a33918aa03fa913f3452d85754))
* **dossier:** nom figé à gauche et nature modifiable dans la chronologie ([aa24de8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aa24de8de2d1ca69d0762970b7c0f07e4e1d12bb))
* **index:** afficher l'index du dossier dans l'analyse tabulaire ([724e286](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/724e286d953e428cc75934c1e93de450177d51ff))
* **legifrance:** avertir au-delà de 500 résultats et guider la connexion PISTE ([50b6f9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50b6f9eef000eb35bdbce3da872b36d59b2ab9bf))
* **legifrance:** faire de Search_Jurisprudence le seul accès à la jurisprudence ([7fb18dd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7fb18dd88c222db15b4fcab6845e820dbd2af832))
* **legifrance:** unifier le cache des décisions et retirer la chaîne morte ([3b53f7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b53f7fb16f142834b3af1e1764d882a69c242d7))
* **ocr:** remplacer MinerU par PP-OCRv6 Small ([a1323e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a1323e4d2e5fa76001c2d200a4ccc58a8915d50a))
* **onglets:** renommer Échéances en Suivi des dossiers, masquer l'icône git ([e3775fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3775fd3bfcf67cdee13e1093bccebccddae20e7))
* **pieces:** retrouver par Git une pièce déplacée, trier l'index dès le classement ([d2fc3ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2fc3ee3fcd5607ef88f79b546cfb728e51cd7ca))
* **pm:** renommer le volet chronologie en index ([22420b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22420b8260f0ff35601981c11b0a9f5aae93a656))
* **raisonnement:** sortie de verifier au format ESLint, correction sur chaque ligne ([dd2eeda](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd2eeda80583fb714552086b99d67a5111f540be))
* **raisonnement:** un seul bouton Valider / Validé pour les pièces ([7a835a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a835a6c3642fa62107a8ca467e0953967e727dc))
* **raisonnement:** vérifier les citations avec le petit modèle choisi ([720e583](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/720e583ba5dc81ebb9b54ee6fda4347158188191))
* **skills:** renommer redaction-juridique en style-redaction-cabinet ([6f0189a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f0189a101d0d53760833bfc1dbf751b625fbcaa))
* **suivi:** le Matter board remplace le suivi des échéances ([febc647](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/febc6474b34b4c639b9f10c977bf283474f564ff))
* **suivi:** le tableau ne lit que les dossiers ayant un suivi ([0abb756](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0abb75611249393cf6e4578b22a8d87a87edfac7))
* **suivi:** plusieurs suivis par dossier et un seul tableau ([ca312f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca312f6a92282337a138b7cec8349cb0c0d4b0cf))
* **suivi:** proposer l'etat des dossiers depuis le volet ([0d01229](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d012299c3cba19097fd0d3f88ca085c73b8b46e))
* **tabular-review:** colonne Classement et arborescence du dossier ([6f2bc24](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f2bc2425885fb4733d172c2c05ca9ab4ce12f24))
* **tabular-review:** nommer Index l'analyse de toutes les pieces ([bc4d780](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bc4d780a568bf1a702e541a81263ff0326f2d94c))
* **tabular-review:** renommer la chronologie en inventaire integral ([1acf9eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1acf9eb2a1f5155db928af07c5b64a6e6afd44ae))
* **tabular-review:** une seule analyse pour la chronologie et le tri ([81b8700](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81b87006731970745b3e6b5872074ef8139d1598))

### Bug Fixes

* **index:** afficher l'index dans le volet Dossier seulement ([27f97b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27f97b1fb334696c671a942c8a67d0743815a4ee))
* **index:** rétablir le classement et le tri des colonnes ([7ccbe6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ccbe6c4ddd769c9e4158dbd5b3d0f7410d46502))
* **index:** rétablir le lancement et les colonnes de l’analyse ([eca7b5f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eca7b5fb73f651d9c149f9c280cfd28328dd2d41))
* **legifrance:** appliquer la limite de 500 aux décisions dédoublonnées ([3907b96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3907b96ad3e8da8824c98ed72f7a15ac4f754755))
* **tabular-review:** ne pas ajouter deux fois le même document ([68fd6bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68fd6bf92863dd0a395fc84fa0cc5b6b108fa3ed))

### Refactoring

* **index:** fusionner l'index dans tabular_review_index ([ff17281](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ff172812ec6abd07ace2cf9ad30f95cd80794caa))
* **index:** renommer pm chronologie et l'outil MCP en index ([02d90fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02d90fd1b120d2baafff536154b0c4b507b0f6c9))
* **skill:** découper le skill piecemaker en routeur et références ([8e4ea77](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e4ea773ec4b975cf3b44494c2b12a5d69826833))
* **skill:** retirer du skill piecemaker les règles déjà refusées ou non contrôlées ([ec112ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ec112ab0911b983dd2f358ba88f6bc64dcb1e21c))

### Documentation

* **outils:** aligner les skills et la doc sur les outils réels ([b7f11fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7f11fd4f36bd4f916adc9f367b9fa9643418670))
* **outils:** corriger le sens des skills et l'index dans l'inventaire ([8e016dd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e016ddb4d00ca4c3986bb6577e0eca07ad1a664))
* **outils:** enregistrer la carte des outils dans docs ([cf689c3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf689c3c04f524f535b8c3f51dc76abd2c99404c))
* **outils:** faire de la carte le seul inventaire des outils ([57db847](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57db84733abf9c143a35a3f2b6b4ae556a369cc6))
* **outils:** inventorier les MCP, skills et commandes de l'assistant ([dc5ef9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dc5ef9eb86945a62d7752005e2dab7ef5945b348))
* **outils:** passer la carte à docx 0.28.0 et resserrer le bloc des skills ([33f4ae5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33f4ae5af469827a1dafa6eb4c109e049bd14cdc))
* **outils:** placer pm docx dans la carte du skill docx-cli ([812eb9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/812eb9fbd7a2b1b06e5ce8037866287847565ba2))
* **outils:** regrouper chaque skill avec ses commandes dans la carte ([47ca2a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/47ca2a9349205d7b90fb20a0badf5f22e69a1dbf))
* **skills:** laisser pm docx dans piecemaker avec un renvoi depuis docx-cli ([bf4b8ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf4b8ffd944df9524cd0f1f92060463ada3ca3f4))

### Maintenance

* **agents:** supprimer le sous-agent jurisprudence-scanner ([8898388](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88983885b1ec385627bbf9f01e2788763d691734))
* **docx-cli:** mettre à jour le skill vers la version 0.28.0 ([be6ac13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be6ac1301c58731f7486569e38e894734f7b66ca))
* **raisonnement:** archiver pm docx et pm acte hors de main ([79add21](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79add21f79f8249a72fc65cf336e765d82510017))
* **raisonnement:** retirer la clé acte du moteur et de la documentation ([2cdaf83](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cdaf83609b8075de4fb69d03fe1e1a7826a3d63))
* **skills:** remplacer tamponnage par le fichier et le volet Bordereau ([1e02bf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e02bf009d493d628c27ac2c4b2c39e00b0cbd74))
* **skills:** retirer conversion-md et historique-dossier ([8f003fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f003fb3c7096c8bba67d6ace3da6f0f0a6b2094))
* **skills:** retirer le skill recherche-juridique ([73718b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73718b5d03b36380c3913287df91015cc8a2f7f5))

### Tests

* **historique:** begin et end rendent la main sans seuil de temps ([64c149d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64c149dd9a7b5dcf3738dd774b293e698b1308a6))

## [2.0.59](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.58...v2.0.59) (2026-10-29)

### New Features

* **piecemaker:** raisonnement accessible hors Legal Code ([d8a4152](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d8a4152f60ae7e3e7f2daf75dd0ef9c48ddfbb6b))
* **raisonnement:** bouton Ignorer au lieu d'Écarter, avec info-bulle ([6e42243](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e42243dc604731b8cb18faa4f56cea133404b16))
* **raisonnement:** carte de vérification interactive ([06c4023](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06c4023343b03de0aba4ebc231d50d9087993df7))
* **raisonnement:** cases du graphe numérotées comme les étapes du test ([2b41420](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b41420f4890b4f5e6cad13bbbbd9dc87836f0b0))
* **raisonnement:** chaque calcul du graphe montre sa règle de calcul et les faits qu'elle utilise ([97159ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/97159ca19b010f021237dbd89dac8b0ba53cffe7))
* **raisonnement:** contrôle version hors drafting, règle exigée pour décompte et formule ([41bc8fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41bc8fdf15c0b632ba822bb0f0ec2e37e3f27bcd))
* **raisonnement:** déplacement du graphe borné à l'organigramme et à sa vérification ([4078f2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4078f2de36085f91ee4caf83910d2dc54ff513ed))
* **raisonnement:** droit applicable et simulation dans l'organigramme ([236e1e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/236e1e1cedd7b07ec61208b1f9443a2afe8923ae))
* **raisonnement:** essai du test dans l'organigramme ([46370cf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46370cf177bd7f8953b1ea4fe30860ae4f9e38e0))
* **raisonnement:** étapes avec leur but, conditions du texte et faits à droite ([7b5eebe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b5eebe6ad71b744196b1a7ef3cfd1409267e6c7))
* **raisonnement:** étapes numérotées avec leurs conditions dans la vue Test ([156800d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/156800d4811edcb643e5be633089f2a7a7c9fe17))
* **raisonnement:** graphe en colonne d'étapes, faits à droite de leur étape ([0e351f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e351f618828bc1622606a6256113c29737820b1))
* **raisonnement:** le graphe dessine les calculs d'un objectif chiffré ([0abfe07](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0abfe079e4d27fc602c3229407ef88b21be357f6))
* **raisonnement:** organigramme droit, faits puis conclusion ([ea677f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea677f10976939da6687f2864bb8b613a695796c))
* **raisonnement:** organigramme lisible, sources en nom complet ([6c2e4d5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c2e4d5a380c32255a6ee96c0edd9d74175c42ef))
* **raisonnement:** pas de lien vers le graphe dans la carte de vérification ([5c5608c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c5608c5965b350b98db2e6b59825f9c12d57003))
* **raisonnement:** retirer l'en-tête et replier la légende ([8779554](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8779554ccacf71123b1fe27708341c14f517270d))
* **raisonnement:** retirer la simulation du volet ([2c0f374](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c0f374c6713c4a1d37cc7930030da64cff62a0f))
* **raisonnement:** sous-cartes par condition dans la carte d'un article ([da31d3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/da31d3c486805f91c4f0a9824073b31004367294))
* **raisonnement:** test déroulé élément par élément dans la vue écrite, sans toucher au graphe ([637533e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/637533e4049cb04af00895ff42a26b59f61cd37c))
* **raisonnement:** vérification par carte, test déroulé pas à pas, bascule graphe / vue écrite ([a029cd0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a029cd0b0d81dd3e115a0685ea2b4e40d93eaef1))
* **raisonnement:** volet réduit à l'organigramme et au test ([914d9c9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/914d9c917e178112e09415db4c4375de0900dec0))
* **raisonnement:** vue Test des faits vers la réponse ([c617a46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c617a4690df6a725bd7dda64df90ab8d5ae2ed48))
* **raisonnement:** vue Test organisée par étapes, avec droit et pièces ([950dd37](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/950dd378f9fd207aef8de69c90dbfd7f226b9832))

### Bug Fixes

* **legal-code:** donner à l'agent le chemin de pm du dossier ([084cd0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/084cd0e8077992c7aabd271d9d69fbc10cf53126))
* **raisonnement:** la conclusion n'est verte que si tout ce qui y mène est acquis ([8955399](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8955399be7e27af7e065ce2173c56c8d0230dd00))
* **raisonnement:** le bouton Ignorer écarte toutes les alertes au même texte ([60acc14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/60acc14e2c3d500b5a3e755788529a45e347640c))
* **raisonnement:** le graphe place les calculs après les étapes, chacun après ceux qu'il utilise ([e00b1b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e00b1b107cf3dc4fb95a40bfe21a28115f6c17b5))
* **raisonnement:** message du but non renseigné raccourci, phrases courtes ([b47f4e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b47f4e41b62af7c2d9e2b281e0113b21806e0058))
* **raisonnement:** sous-cartes détachées du bord bas de la carte d'un article ([7d4a507](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7d4a507559ffdefa5a61cde11c681e5344ad34fc))
* **raisonnement:** un but chiffré sans formule ni montant est signalé comme but non renseigné ([8279d0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8279d0d5832bbcce95f410527e2c8ac0d926a2d2))
* **raisonnement:** un clic sur une case citant une seule source ou pièce ouvre sa citation ([10a71ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10a71ee21daa4ad8e5daf088a59c437827b4391d))

### Styling

* **legal-code:** reprendre l'icône du Raisonnement ([5962fe4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5962fe4bcc775d17ffc9e485bc6799ff00c38498))

## [2.0.58](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.57...v2.0.58) (2026-10-29)

### Bug Fixes

* **desktop:** déclarer yaml dans les dépendances ([898d6e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/898d6e9f3bed86bfcc01d7c76b1e8254b4975c1b))

## [2.0.57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.56...v2.0.57) (2026-10-29)

### Bug Fixes

* **installation:** comparer les chemins Python sans casse sous Windows ([a93384a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a93384a730c2386afa8410b91b4ea1382cbcbc17))

## [2.0.56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.55...v2.0.56) (2026-10-28)

### Tests

* **desktop:** accepter l'arrêt Windows sans signal dans le test de mise à jour ([f052c41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f052c4183e6c1112383d2b719f88005dae60a4c0))

## [2.0.55](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.54...v2.0.55) (2026-10-28)

### New Features

* ajouter le programme executable du dossier ([77e6c84](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/77e6c8477620edda01a8ac789cabccf45a2300e9))
* **chat:** offer to queue a message behind a session's background work ([#1583](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1583)) ([82a2b62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/82a2b62a5e6085a41acb3ac908fa21e493ba43fd))
* compiler les theories juridiques et leurs tests ([70c03dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70c03dcee06d8ce322ff7966ff3f0e1cd3a6ee2a))
* **desktop:** share and verify Python on macOS arm64 ([2175031](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2175031b5f71cd546a364f9911560b06ff48b56f))
* **desktop:** share Windows Python and delegate uninstall to NSIS ([bf9b8b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf9b8b788756fb0ee8846069a166158fcf902fcc))
* **docx:** modèle de raisonnement lié en YAML ([9ec986d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9ec986d04f13ed7c1c93ae1a5685fb85ec16c2d1))
* **legal-code:** agent Legal Code (beta) sous Nouvelle session ([3f07efd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f07efd7233c82f481d374a0fbbc2fc4765ca91d))
* **legal-code:** instructions injectées au contexte, sans commande visible ([3060992](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3060992204d3043d25e1e84e011c5c1e7980aa06))
* **macos:** embarquer LibreOffice Apple Silicon et Intel dans le module existant ([bfb375d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfb375da12487692f2bbb1a36079140efbdc8da8))
* matrice des conditions, décisions de l'avocat et banc d'essai du raisonnement ([74aaf7a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74aaf7aa69e6fe92ac7861c78e1895f3bdafd781))
* **mistral:** add standalone SDK browser sign-in trial ([04c7805](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/04c7805a380614b28a1b35ee6cf153c7fd1e8cf1))
* **mistral:** connecter le SDK depuis les paramètres ([12b73f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/12b73f50c027f459412ce2e4f7641099553fd76d))
* **mistral:** package an independent Windows SDK trial ([c74930c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c74930ced7abbe5e5649e583ac772549ae255d92))
* **mistral:** remplacer Vibe par le SDK dans le chat et les revues ([d2418a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2418a1f85852e19a2b9a8ba470c3c3f4dc39529))
* **opencode:** show task calls as subagents ([#1443](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1443)) ([02e44b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02e44b016d43aadf3513ff2795e536df3817f4b4))
* **piecemaker:** construire un installateur Windows de test isolé ([262ac4b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/262ac4b7c7865c708c927598d7efe2ccd9a7695b))
* **piecemaker:** mises à jour continues de l’interface desktop ([bef2303](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bef23037570cbd28a1b9c2816b10904436ab789b))
* **piecemaker:** pm vise toujours le dossier de la session ([9c9d8aa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c9d8aa68b8aa7de537ade31ac4af85df2470310))
* **piecemaker:** préparer l'installation complète isolée avant le test de mise à jour ([6d8d37d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d8d37d681c1c7e402a2d643f28280986d39294a))
* **piecemaker:** préparer le canal distant isolé et le bouton bleu de test ([1c723c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c723c4b1cd3d6195ddb24c938f495b8cb1dfbd5))
* **piecemaker:** raisonnement en Catala complet, lecture en arbre et vue complète ([8b47bf9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8b47bf9d9a9b7639b91c7e2f209c6fef44e1c016))
* preuves attendues, charge de la preuve et bibliothèque de règles ([dbd2429](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dbd2429ff65a38ec766a47f0d3cca6fb355b2f6c))
* **providers:** let a provider list only its custom models ([#1561](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1561)) ([abc14eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/abc14eb27cc4b60b08535983953a9f6912205969)), closes [#1513](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1513)
* raisonnement en Catala, conditions fondées et faits prouvés par pièces ([6d2ae9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d2ae9d0bd3c9b6c7105fe6d9991bfacbdfbd90a))
* **raisonnement:** applicabilité d'un texte en sous-raisonnement ([3c30c05](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c30c05bb2545a8dd759a0fa97176d626fe0465f))
* **raisonnement:** applicabilité dans le temps rattachée à chaque texte ([5f31d6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5f31d6d0ec3dc21d28f37af5f1c1931508c0bf55))
* **raisonnement:** barre réglable entre graphe et détail, étapes, sources et pièces vérifiées ([f1af81b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1af81b1cad7ab9c2acf845aec1c065d6e95e34d))
* **raisonnement:** citation sur les faits, parties contrôlées au registre et au BODACC ([f5a58b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f5a58b5ea9d902776952df41d386d13df662ac16))
* **raisonnement:** conditions à valeur attendue et questions établies par fondements ([2d559d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d559d96e82ffde3e4e3e739705f3715416fc4a0))
* **raisonnement:** contrôler les DOCX liés après sauvegarde ([2f9fbc6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f9fbc68bc9dbfe331f52374bff284e7254e2a5d))
* **raisonnement:** contrôles préfixés et fichier renvoyé dans l'ordre canonique ([6717856](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/671785696ec00b12f6471ad9aabb91187598ab96))
* **raisonnement:** délais et montants calculés depuis des valeurs prouvées ([0b010ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0b010ab6b42f72081faa7eebcf5ce5c86c32e939))
* **raisonnement:** drafting — blancs, renvois déclarés, stipulations contradictoires, formules de montants ([7cc01cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7cc01cc25f838dae4d9d13641131ec6f868e2b66))
* **raisonnement:** élision dans les noms affichés ([7e462f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e462f36a90fcbe9f2f0a899f7c96120b34d4d01))
* **raisonnement:** en drafting, version des textes à la date du jour ([0387b43](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0387b430f8054c797f9f4f0cbee56cd4d3948870))
* **raisonnement:** exiger la version applicable et l'applicabilité de chaque article ([bf4bda9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf4bda990ea970bf5d139b71a9b2b36a25084640))
* **raisonnement:** graphe cliquable par branche et tests exécutables ([158a14d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/158a14d0267eaf196c071acd7510e3807c6933c5))
* **raisonnement:** graphe libre d'origine et panneau de détail simplifié ([7b0daff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b0dafff5945d5c69bb416d16cc5afef8719b508))
* **raisonnement:** graphe ou détail sur petit écran, deux colonnes égales au-delà ([6da7424](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6da742438c3929926d201f4b1439a286a6666f5c))
* **raisonnement:** identifiant officiel obligatoire et historique judiciaire des décisions ([bba9b1c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bba9b1cfce67776f19fc802b8278cd447090521c))
* **raisonnement:** journal du test en direct et style du plugin dossier ([74853b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74853b8f7a37e5c1d5c418431dac179065c5ab42))
* **raisonnement:** journal du test en question, droit, fait, conclusion ([3364db1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3364db1f1f8ff77bc0cb067388952159d08a45b7))
* **raisonnement:** l'acte rédigé vit dans le raisonnement, le DOCX en est l'impression ([90ec407](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/90ec4073c2bfb978cc85d8620b16e5e2c3178ac5))
* **raisonnement:** le raisonnement part des objectifs du client ; le vérificateur désigne ce qui leur fait obstacle ([ee63a89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee63a89e6ae834c0a665aa62fb9ecb1843d7005f))
* **raisonnement:** le test montre ses blocs un par un ([0c792a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0c792a5ca903ce79223ddef2afbe1c2909722a7a))
* **raisonnement:** le test se lit comme une démonstration ([6cef93d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6cef93dec5c3e0be54c633e6e10f1507eae8fb52))
* **raisonnement:** les essais deviennent des hypothèses ; en consultation, des hypothèses lèvent le manque d'une valeur ouverte ([d4a46f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d4a46f1bcf3e2f25ecf47f0399d7c98cb186f287))
* **raisonnement:** mode contractuel, essais sur les faits établis, fichier réécrit dans l'ordre canonique ([65007d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/65007d611d3e08ea8054ef387806b21901b740e5))
* **raisonnement:** noms en français courant, conseils d'écriture et consigne en style STE ([0770ea1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0770ea181d4c769cb9918a7d3c1d100e409d0a57))
* **raisonnement:** objectif du client, moyens et charge de la preuve ([d2a219a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2a219a0ecffd549ec7e2a1b8e7bb2aeb5204bfb))
* **raisonnement:** objet JS vérifié et testé à la place du Catala maison ([0dc2cdb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0dc2cdbf70fc863c9a60feb67f6a627be65d7596))
* **raisonnement:** outil à commandes et test sur tout le dossier ([28b2be9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28b2be99f159ebf17933cf2e16fd527431a042bf))
* **raisonnement:** ouvrir sources et pièces dans le volet de citations, passage surligné ([7f0840b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f0840b86187284857be12cf4940b64805d7b315))
* **raisonnement:** pièces dans le graphe, réponse allégée, termes accentués ([0f410f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f410f57f426e58e2b56d0f5f8aeb211a80685a1))
* **raisonnement:** plusieurs raisonnements par dossier, un fichier nommé chacun ([0022f28](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0022f2893d486061f42137f9abf62894c6664522))
* **raisonnement:** préparer les liens DOCX sans modifier le modèle ([a204d52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a204d529ec6f0b5ac2d68ad9ca7cf1c34a703e5a))
* **raisonnement:** qualification consultation, sur les règles du contentieux pour l'instant ([89cb456](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89cb45681276f63b5174a1e50e5ce0f9821f83b2))
* **raisonnement:** qualification contractuelle ou contentieuse ([a67390c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a67390cb1850dd5105fa03ece1ae9e712cd534c0))
* **raisonnement:** référencer le modèle du dossier depuis le DOCX ([3b189e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b189e86534c68d881731c8da34bee190cb876ee))
* **raisonnement:** regrouper les manques qui ont une même cause ([de0979c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de0979c7b967d8550d24544ffcb7bf9f1963dc03))
* **raisonnement:** retour au graphe libre d'origine, alternatives « l'une des » ([f413849](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f4138493e0862fa8d2122ded68488f4cde1d93b5))
* **raisonnement:** sources et pièces rattachées à leur élément dans le graphe ([8f78592](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f78592d9e57982cb1fd5ff5c9a0d882f03cd386))
* **raisonnement:** test au rythme des validations, texte source surligné, alertes lisibles par l'avocat ([e41e442](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e41e4421a1406939ecc75efabf7778977a3f374c))
* **raisonnement:** test en droit, en fait, conclusion ([3e6d46f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e6d46f4044fd99a279c5eb4f9eec7407506a1e5))
* **raisonnement:** tester le modèle embarqué depuis un DOCX ([ef63c0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef63c0eb8c21c167b4dfaa7d33aaedfc6924932c))
* **raisonnement:** variables et fiscalité — montants-réponses, barèmes, valeurs sourcées par un texte, simulation ([f8fea2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8fea2db99a738d3632c05f70845ccc4b1020064))
* **raisonnement:** verifier ne renvoie que les résultats du test ; validité des clauses, renvois à la loi, valeurs déclarées ([a636f68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a636f685bec2aa08173b9503066f83dd4d4e93c0))
* **raisonnement:** verifier se limite aux erreurs et manques, chacun localisé ([abc270d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/abc270d850d81906f594145611400bd622ce63f5))
* **raisonnement:** YAML seul format, fautes d'écriture diagnostiquées ([d1b4d31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1b4d31cb4997966dde7e53adae99e2d6b4d3bf9))
* **suivi:** suivi du dossier vérifié et onglet Échéances ([861bb62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/861bb62c1679e310bc89fad25177cfce4184c648))
* **windows:** embarquer LibreOffice depuis son étape existante ([a6e5fc8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a6e5fc88f43cb7d7cb4fa596ae8a49a07ada9adb))

### Bug Fixes

* améliorer la lisibilité du raisonnement ([14faa03](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/14faa03509107e61bfd4d26c3617d9fd86a104f9))
* **auth:** ignore auth headers replayed by cached responses ([#1549](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1549)) ([b26207a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b26207ac5edd10c7558cf9894d151810b998257a))
* **ci:** attendre la fin de l'activation du canal Windows ([b67df57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b67df5715aee5d763941f1910e2e1ec2c0c610c3))
* **ci:** calculer les empreintes Windows sans échappement des chemins ([e62790a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e62790a3d2d8806992b9e7d6e5f6c13794c86e69))
* **ci:** confirmer précisément le dialogue du certificat local Windows ([7c8f4ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c8f4ec508512b24d03343a390a73624da128d5a))
* **ci:** gérer aussi les confirmations Windows des certificats PieceMaker ([8bea280](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8bea280e84f90679ef4d1ae78c4048deeae6d8bd))
* **ci:** préautoriser les certificats sur le runner Windows sans session utilisateur ([8a91e7b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8a91e7bbaf9c3cbea54de2d51ba1f7bd802b96bf))
* **ci:** préparer les répertoires du runner Windows au démarrage ([8d69937](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d699370f1bad4050686eb496bb5aa2452c14b76))
* **ci:** utiliser le magasin machine du runner pour la confiance des certificats ([80391e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80391e1e25f68bbec7d06466038d579ec59a48e9))
* **claude:** measure the context window against the SDK-reported window ([#1557](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1557)) ([5d76a2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d76a2d85d957912e7e9c83a25731d86d48162a5)), closes [#1505](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1505)
* **codex:** read inherited history in reference-backed forks ([#1530](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1530)) ([92ccebc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/92ccebc660749e63ba8f2b51fac3e3ba2c8b7462))
* **commands:** keep multi-line slash command arguments in $ARGUMENTS ([#1581](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1581)) ([d1a4929](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1a49297dd3884c5c4299694d379e76be11be25f)), closes [#1523](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1523) [#1523](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1523) [#1523](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1523)
* **desktop:** clarify local macOS signing and consent ([bfc8faa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfc8faa07b733b5d1d012a06a5961b8ed034f89c))
* **desktop:** repair installation paths and remove unused bootstrap code ([c135310](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c135310e6c2c2e92f81f130197053b49a570730d))
* **desktop:** simplify CloudCLI integration and verify packaged runtimes ([cf4afa1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf4afa1dbbab54e62cab73f1c77df6c119f6f6fa))
* écarter seulement les propositions mal formées du raisonnement ([1cdf881](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1cdf8815c09c0e460f97d65be26bd01c91640f3f))
* **historique:** maintenance git au premier plan, test CLI sans dépendre du PATH ([2d7adfc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d7adfc12aca5a820fa85dce186229de8e671041))
* **installation:** retirer les anciennes versions, BODACC sur le Python commun ([64bd5cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64bd5cc8c354f0bf722a996577e2ad17fc5ac8b0))
* **legal-code:** encart d'accueil sous le choix de l'assistant ([04c2175](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/04c2175895eceaa5ea4600f6e70842ec4c048512))
* **legal-code:** ne plus planter hors du fournisseur de projet ([4923f56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4923f566429079538467ccd89aa9c5dfec5e65a4))
* **mistral:** display Vibe 3 plans in the shared viewer ([df2ca2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df2ca2bfb64286ae6e654ded77e1703b2e9d2af9))
* **mistral:** ouvrir directement la connexion HTTPS dans le navigateur ([6090ebc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6090ebcf7215be1481235b64e2195c7f06509b1d))
* **mistral:** support Vibe 3 sessions and read-only planning ([afd058d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/afd058d33e6701914130993e2075464d11f02342))
* **opencode:** discover models for connected providers ([#1578](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1578)) ([6c50659](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c506597d677988bcddf9b79bee982ef05d9cad9))
* **piecemaker:** comparer les clés de test indépendamment des fins de ligne Windows ([847fb09](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/847fb098b569606208a7c35cc0b3ba2508cb9856))
* **piecemaker:** conserver la fenêtre de préparation jusqu'au démarrage du bureau ([9e2db9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e2db9af875edb240fd99cb64274238db9a76824))
* **piecemaker:** isoler aussi la désinstallation Windows de validation ([9d47cca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d47cca41b14eb0d11dbeae10583ddae7c97b3ba))
* **piecemaker:** Legal Code vise le dossier de la session et ouvre le volet Raisonnement ([e36fb94](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e36fb9455bd4333728d51d296a03d30e8a720ed1))
* **piecemaker:** ouvrir le bureau même après une fenêtre sans pont local ([9a8004f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9a8004f685bf1b197f9d4090bdc1a65cc85e1254))
* **piecemaker:** pm refuse de tourner depuis le dossier de la skill ([6da8cf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6da8cf6810406f37714a37d903223802fdaaeab4))
* **piecemaker:** pm retrouve le dossier de la session par son identifiant, sur tous les OS ([e44e061](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e44e06141a0a48d6001361ee95891c3633cce17b))
* **piecemaker:** préserver les écritures natives de l'environnement avec le proxy actif ([eaa21fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eaa21fc0c0634421bd06ce91fd4df6978f03080f))
* **piecemaker:** préserver les saisies Word et fermer les connexions distantes ([e8fef9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e8fef9a2555341e72b842e2d497badf869937285))
* **piecemaker:** raisonnement lisible sans doublons ni faits inutiles ([cf4bbae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf4bbae421f5a064d47924c97054376862dabd7a))
* **piecemaker:** validate Word and macOS desktop lifecycle ([f6e4fa5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6e4fa5b7d2e1ed19e808140f0cf812f50c20c0f))
* **piecemaker:** valider les interfaces avant distribution ([a2ea7e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2ea7e1c278cc812eeaa52e496bda2f3cac70ec0))
* **plugins:** explain why a plugin git clone or pull failed ([#1562](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1562)) ([94da1c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94da1c221f15a377e9624753d8009ca35c3c06f7)), closes [#1511](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1511) [#1511](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1511)
* préserver le graphe en volet étroit ([4b16f97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4b16f97222722f4feb4f917bf0ecdcda29a15e1f))
* **python:** use the managed runtime for document scanning ([1771430](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17714305ef1224aa9ff46c20351876d0e91cc850))
* **raisonnement:** aucun élément ne déborde de sa carte ([1a52b96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1a52b969c9c018ff4eaa27ee17a2e69ec8920da7))
* **raisonnement:** commande pm raisonnement dans la skill piecemaker ([3630126](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36301267b67c75f488b71cb2715c6485c5e4ddda))
* **raisonnement:** conserver les liens DOCX après retouches manuelles ([e794435](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e7944352d457fe7321b2751fd7957e3757e595c5))
* **raisonnement:** consigne d'obstacle sans « cherche » répété ([c47e217](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c47e2170a20bcf85840830432f70ea22cbe30ca5))
* **raisonnement:** dates lisibles dans l'état renvoyé à l'agent ([3fde564](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3fde564e118b8f4fc8b1d6099f16fc39ab03fd7a))
* **raisonnement:** fiabiliser les retouches DOCX éprouvées par Luna ([2334092](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2334092596cee9e631612fe116fd0b12ff8e89b3))
* **raisonnement:** garder les majuscules des noms dans la réponse et les essais ([21bbbe4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21bbbe42fe6f77779850bb651d5a014c5574879b))
* **raisonnement:** la prescription n'est réclamée qu'en contentieux ; en consultation elle reste facultative ([494211e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/494211e2c05fd54b22aabb10863a3888a68b79ad))
* **raisonnement:** la vue état dit à l'agent comment la réponse se combine ([b78b6a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b78b6a98b59dca4ebf50e217ae86e757d5369bea))
* **raisonnement:** le test se déroule ligne par ligne ([92e1b09](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/92e1b0964c1fd9ac9440f62666b396c06d8de075))
* **raisonnement:** les essais et la simulation tranchent l'applicabilité des valeurs sourcées ; un régime en suspens laisse voir les valeurs dont dépend le montant ([6b6e581](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b6e581d690441897571fef276b3231a9144b02f))
* **raisonnement:** libellé de l'alerte d'applicabilité ([b72c074](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b72c0749b759016e5b6cf1c15c139816f2435dba))
* **raisonnement:** rédiger l'alerte d'applicabilité en français juridique ([e19a88c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e19a88c59fb32ca9a44dbfe2b31677275c947017))
* **raisonnement:** rétablit le test ligne par ligne et montre les alternatives par un nœud ou ([f0b3d63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f0b3d63505fa2b739813cac932a786e86ead630f))
* **raisonnement:** un fait sans pièce s'annonce « Aucune pièce citée » ([bd9d117](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bd9d11777cdf8b9203819f8e77eee494a6cf5404))
* **raisonnement:** un raisonnement à l'ancien format est traité comme vide ([8ac9177](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8ac917764417eafb88d9d2b117b9fc5fe26b1741))
* **raisonnement:** une boucle désigne la clé fautive, un fait décisif ouvert dit ce qui manque ([fabc335](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fabc335aad448d4f06f4f985163b974ece90fadb))
* **raisonnement:** une boucle sur un terme de contrôle dit quoi retirer ([d127706](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d12770605bf2a90639d68887b940f93a265dd451))
* **raisonnement:** une valeur sourcée non acquise est signalée par sa vigueur ou son applicabilité, pas comme une donnée à renseigner ([52f7755](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52f7755709fdc180a43ea1de783eac81e3c8782e))
* **raisonnement:** validité propre à chaque clause, sans boucle avec l'applicabilité ; une seule source d'instructions ([9e0c0f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e0c0f0bb981e221de48cce780283b93241546e9))
* **reasoning:** clarify supporting and opposing evidence ([cc77956](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc7795646064688466a00812fe9f6d061468b0f2))
* recover malformed CITATIONS JSON ([1eda4cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1eda4cb1043c2ba826fd9fcf908e8feda54d0476))
* refuser une fenêtre de preuve attendue vide ([108898f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/108898fc7c5397866c446d9a4b6958dadb793c76))
* **sessions:** show pasted text instead of raw <pasted_content> tags ([#1504](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1504)) ([0753fc6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0753fc6b3b9d46b243fdf5e8ada8a0a8932b3f7f))
* **sessions:** stop showing logged API requests as repeated messages ([#1596](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1596)) ([16311b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16311b635197bf8cff6a5ed7ceeeb9fba3a9960b))
* **suivi:** noms en français dans le suivi, consigne alignée sur la prescription ([43ee979](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/43ee9797d512a139cf206bffddf04fd76ee05f81))
* **windows:** empêcher le journal de bloquer le téléchargement GLiNER ([4855603](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/485560322025136da00e4dc2387301ff0d475cc0))
* **windows:** prepare current branch validation installer ([73483c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73483c1a47ba7296ba02561df0c3bd1d6ff71749))
* **windows:** préparer et fiabiliser le test du SDK Mistral ([7ba25e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ba25e4e6fef6ecd4e1d3a39cc1ff2b94b0c86a7))
* **windows:** préparer SQLite pour les tests Node avant Electron ([22b6f46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22b6f460dd07792bdd46b2dd004d9333c2864515))
* **windows:** rendre les contrôles SDK accessibles après installation ([86d9a6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/86d9a6cf8b124ece75ad4d971b2ff24e4271b7a7))
* **windows:** réserver le paquet de validation au test privé ([ef25206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef252061da8dd2dbf8d1eb33a95835e001fdc3a5))
* **windows:** utiliser le nom final du programme pour les serveurs de plugins ([9f67ec6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f67ec63261bd930d4fd68ee0a4b80dcfe3680cc))

### Refactoring

* **mistral:** retirer le code Vibe que le SDK a rendu inutile ([f977b96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f977b961eb091b205472370125ca3e667094de3d))
* **raisonnement:** drafting — plus de détection textuelle des blancs ([15a0c6f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15a0c6f946973036cee8c5a20e53be2e0a6c6c26))
* **raisonnement:** qualification drafting au lieu de contractuel ([dd8d1f7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd8d1f7d1ce7da8af489bcaab21669a1ced4c899))

### Documentation

* **desktop:** audit remaining installation simplification ([1c3b788](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c3b7887ff655077273497f0d9e8b94e2d523271))
* **macos:** consigner la validation native LibreOffice sur Intel ([2ca051d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ca051ddcf213c2bccc248416521b131518e9044))
* **mistral:** consigner les contrôles Windows du correctif navigateur ([6a5b574](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6a5b57436fad1164d80182d2c118a56fc76386fc))
* **piecemaker:** compare legal reasoning and drafting projects with Luna ([16b3e73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16b3e73f733686f67d3f26eaf0abd27278478505))
* **piecemaker:** consigner la limite de verrouillage Windows du banc de test ([d1eeb88](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1eeb88eac29ef2d9a65cc83ace5be7ae72ac1d3))
* **piecemaker:** consigner la validation complète de l'installation Windows ([9bba93d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bba93db59f33b22b77a82a2a031c724df426399))
* **plugins:** drop the Claude Watch plugin whose repository is gone ([#1577](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1577)) ([cfd2cc0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cfd2cc0218cc44a2c6be741e5582b0242215df30)), closes [#1510](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1510)
* **python:** verify shared Windows environment feasibility ([7e76c60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e76c601e30b560926049c767b9c35f3cf33c225))
* **python:** verify shared Windows environment feasibility ([3c7e0ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c7e0ce37d2b80dc307937a945addff5fc472911))
* **raisonnement:** auditer les modes et reproduire cinq défauts ([3a800b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3a800b698615816e7d39367a9e2fd9860516f466))
* **raisonnement:** compare memory projects with dedicated Luna agents ([e156dfd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e156dfd3701f3a10a66c6a99769b9618067f3fbb))
* **raisonnement:** imposer les essais Luna et consigner leur résultat ([9f9619b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f9619b5ed1696b27ffc76d339d169892fb672f4))
* **raisonnement:** instruction agent réduite à la règle de rédaction ([bdc89cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bdc89cbce2f23ebbe5fb70d563275168282a4f6a))
* **raisonnement:** placer chaque source selon son rôle ([60112b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/60112b8277667910696df05d66832f68caf2e4da))
* **raisonnement:** règle du manque systématique parmi les principes du skill ([ab2b579](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ab2b5795b18a974acf06089fbb1e1a999aeac533))
* **raisonnement:** skill de cadrage à la place de docs/raisonnement.md ([d26259f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d26259fa7ffc3a57b76ee6b074345ba5f22e5146))
* **reasoning:** distinguish exceptions from contradictions ([6f4f541](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f4f5410b9780fcfe40ef1e9366c84651f4bf7bd))
* record complete Windows installation delivery and UI checks ([9a644ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9a644ad82cd777d95ba6013fd46c2103c97b97fc))
* **suivi:** consignes de l'agent, règle 5 et corrections de l'onglet Échéances ([ba533d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba533d258eefe1909423872a93db0fcdc52057ed))
* **windows:** audit installation and component lifecycle ([0c323e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0c323e2458bc0c432757f50dc1de91acebb259d2))
* **windows:** audit installation and component lifecycle ([95e5ba9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/95e5ba912f591485de4e1b493b3089e25eb2f8bf))
* **windows:** consigner la conversion et le tamponnage avec LibreOffice embarqué ([797ce96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/797ce969e0ba267d3b3d7693fe510f080a5d283f))
* **windows:** consigner la validation privée du SDK Mistral ([951280c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/951280c267553ffb9ab5c6258e22bee50438588e))

### Maintenance

* **codex:** install project-scoped Ponytail plugin ([7d22a85](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7d22a857e700585a5b3406ba5fa6c5aaf8df6901))
* **piecemaker:** sauvegarder les changements locaux avant la remontée v1.37.5 ([0777966](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/077796673c34ed11c0cf9185667373e8ffb86ad1))
* **release:** v1.37.5 ([0ce5630](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ce5630f46c283653359820870df1afd67cb1cf5))
* **skills:** renommer raisonnement-verifie en verifieur-raisonnement ([c434aaf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c434aaf5747a81800e557f3c7473237a90086d14))

### CI/CD

* **piecemaker:** livrer uniquement l'installateur Windows intégralement validé ([fd4fde9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd4fde9c365d7fdcaeb6dbb00fdb12b0eb5cc8a5))

### Tests

* **desktop:** fix review checks and document branch validation ([96a9334](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96a9334ce33fb4b14a10d4b33dcfdf0fa76a762f))
* **desktop:** neutraliser LibreOffice dans le test SQLite du build ([f980606](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f980606f2cce25ed01667c05f04cd9dc30d22e8d))
* finish Windows verifier after persisted success report ([35ef32a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35ef32a509a77913ce03ffa371d82fbf61b28ecf))
* isolate Windows restart debugging ports ([7b2ade1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b2ade122d713d5544c9df3a6114533d8e9c4972))
* observe native uninstall after interface shutdown ([3d5e6ae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d5e6aedc44ed43cfb52d92f4f08e6c2110461ed))
* **piecemaker:** attendre l'interface utilisable de l'installateur publié ([40ac802](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40ac802c5c334b5000e77fec5bff0ed312e13a38))
* **piecemaker:** remettre la suite serveur au vert après la remontée v1.37.5 ([8a17684](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8a1768492a6bb365731ec8e5ebfae81703c48c9e))
* **piecemaker:** terminer le parcours initial avant de vérifier le bureau ([62263f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62263f8ea9661d50a21fd72e1bc69156150001ee))
* **reasoning:** archive Luna instruction correction trial ([cedd2b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cedd2b864f22dcccf301831202ae8dc878faef97))
* retain Windows interface diagnostics and bound debug commands ([ca38ef5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca38ef5aa7066b0cd00b155f5b4c01de909bf8ba))
* **tampon:** vérifier le tamponnage PDF sous Windows ([88ac6cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88ac6cbbd64848d76960eec79b20f087ffb86f21))
* **windows:** fermer le serveur MCP avant de nettoyer son dossier ([8cbf379](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8cbf3796017e8df375aa0ff31b7168b7baa04b35))
* **windows:** isoler le processus témoin du lanceur Node ([f126975](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f126975352906e56ed170bdcf876312fe2535774))
* **windows:** isoler le profil des tests du plugin ([eeb6b01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eeb6b014d908771eae78ddf949606d0f1ad26670))
* **windows:** lancer le contrôle SDK avec ses dépendances ([b7c4cb6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7c4cb68cafeebd40d9ab6c3c91b42b2a8f0ce7e))
* **windows:** require installed GLiNER and local inference ([fa28bfa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa28bfa98c8ad6e6255d7fbe5c3fb8e1844eadaf))
* **windows:** retain GLiNER installation failure diagnostics ([4dada97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4dada9790172aaa5dbafa4527d87eefc321072a2))

## [2.0.54](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.53...v2.0.54) (2026-10-19)

### Bug Fixes

* **mistral:** answer on Windows when Vibe was installed with uv ([dafb034](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dafb03474f94ca348a59acec065fce3babe1b636))
* **mistral:** never leave the Vibe install spinning forever ([b9d18ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9d18ce6c2c697eafc2c59ca85812d9820ef4bb0))

## [2.0.53](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.52...v2.0.53) (2026-10-17)

### New Features

* **mistral:** stream partial assistant text from Vibe ([b9bdb52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9bdb52256c47ab5dc13832c44a82ff1b832e0c7))

### Bug Fixes

* **mistral:** display reasoning while it streams ([88591b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88591b34e0ebfab60c55319d7bd7201c2567d9ff))
* **piecemaker:** preserve Windows shell arguments and recover citation blocks ([dede88d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dede88d120e3ef656c9aa12b5180bb783d020ab7))

## [2.0.52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.51...v2.0.52) (2026-10-17)

### Bug Fixes

* **installer:** give Windows PowerShell its own module path ([3a0c4af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3a0c4af2563424517ac4cbfa5e0520324953640f))
* **marketplace:** resolve claude in admin routes and auto-register catalogues ([6f563b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f563b53e6c31360c98fc67420f628d54cb3baf3))
* **mcp:** enforce UTF-8 at the Python entrypoint ([916ff8c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/916ff8ca211dc84ed3d2470415dccca6f2dd4fd5))
* **mistral:** force UTF-8 for Vibe and MCP subprocesses ([348ce1c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/348ce1c1e3c95a8da22680c5b845143190b5992c))

## [2.0.51](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.50...v2.0.51) (2026-10-17)

### New Features

* **pipeline:** flag pieces whose conversion failed ([e12b62a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e12b62a394f912bf784d8752bed35f4d2bdbbfcb))

### Bug Fixes

* **harness:** tighten citation instruction ([0ab391b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ab391b1f4020e6ad0a22c9b86e266789e39033e))
* **legifrance:** keep MCP launcher alive on Windows ([111f3e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/111f3e6effefd81b1d6158502e79edc00b1ef686))
* **library:** resolve Claude CLI for marketplace registration ([1d2404f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d2404f5020a298c5069ba01a7e7329db5f58491))
* **pipeline:** never abort the scan when a conversion fails ([2d2d7e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d2d7e0d6e6a1ca3adc73239a463db7abaca8532))

## [2.0.50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.49...v2.0.50) (2026-10-17)

### New Features

* **tabular-review:** default new tables to Mistral Small ([c2a6c66](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c2a6c667a4252881a34dfc6a4488d45cc6c91069))

### Bug Fixes

* **tabular-review:** find PieceMaker's Vibe install when vibe is not on PATH ([ee67f78](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee67f783a6c1259cee51ab4cb5e99aea01e7f60c))

## [2.0.49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.48...v2.0.49) (2026-10-17)

### New Features

* **desktop:** embed MinGit in the Windows app and put it on PATH ([f6bc6a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6bc6a540f1c06fd84a04b1066dee5bfe1217ee3))
* **desktop:** ship a node.cmd shim so plugin servers find node on Windows ([ea37700](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea37700b260f2220df8d6e874260ffe0953a43dc))

### Bug Fixes

* **desktop:** accept the npm-named Windows install folder for in-app uninstall (WIN-013) ([2868c06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2868c0631a13ae44bbb88835b34b24994c3e5db3))
* **desktop:** stop plugin servers for real when the node shim is killed ([0d672dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d672dc508d3734d4857663bf8adb06fc6b896ca))
* **harness:** ne jamais afficher le bloc CITATION_INSTRUCTION (Claude, Codex, Mistral) ([fc8ab57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc8ab575ee26cf6c4f1f0f0fd2dba0af692f8bb9))
* **installer:** only require a system Python when the GLiNER venv is missing ([e269a9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e269a9e0b5b6311467ef1087a5348b4f05edc341))
* **installer:** use the portable Windows Python for GLiNER and MinerU ([62d6a63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62d6a63fae6a279a918341498a5bf09dbe197b51))
* **knowledge:** use the portable Python from config.json for scans ([fb9a3bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb9a3bf84792d8508dea8bda6b1b7ef187620d76))
* **mistral:** give Vibe a readable theme in PieceMaker terminals on Windows ([2aedb90](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aedb90d209f4445275a3b9215c50ce265deffbe))
* **mistral:** name Mistral, not Claude, in the new-session picker and reply headers ([35e5340](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35e53400e39074b957596d087ebc16c69bc207fb))
* **originals:** count canonical Markdown names as converted (WIN-010) ([0dc8930](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0dc8930296265a1ad84d9b74f6ec339952df8b07))
* **pipeline:** detect the GLiNER worker READY line on Windows (WIN-007) ([a19e4d3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a19e4d39d0a9a3f14c3ee55f8ff0cfa198f070e5))
* **pipeline:** fall back to python instead of python3 on Windows (WIN-005) ([ae59fa8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ae59fa8ce4a1bbdac01b4b3dedfecb978fc9b679))
* **pipeline:** find suffixed Markdown of homonymous originals (WIN-008) ([3393b95](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3393b95fbf12e2d8cd0ea84d2f33d71f30393057))
* **pipeline:** force UTF-8 for the Python scan on Windows (WIN-006) ([b77a90b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b77a90b82fd5a40efb7aaab53c6a698894caef59))
* **pipeline:** give every converted piece a stable, collision-free Markdown name (WIN-008, WIN-011) ([8a76df7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8a76df7c9c96e22f7dd8422373fd8ea9b81afaf6))
* **pipeline:** keep homonymous documents from overwriting each other's Markdown (WIN-008) ([f718061](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f718061324e717ce599f2e8e49ade07497436db7))
* **pipeline:** send PDFs with any scanned page to the OCR engine (WIN-009) ([a7c10bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a7c10bf4b9fc8d53a5bc32f601ea2d8b75b31760))
* **plugins:** start plugin servers with the host runtime instead of node on PATH ([fd33ed6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd33ed603c86fd231c1a5e07f23be5b9d5327a34))
* **plugins:** stop plugins that were still starting at shutdown ([6aaaab8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6aaaab891dd805b3aa59a86383b802ecdd63dbe4))
* **tabular-review:** lancer les CLI npm sous Windows sans cmd.exe (WIN-004) ([9d3f4df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d3f4dff2e9a317e1a34ec6440cb9cc16bb3f5f7))
* **tabular-review:** resolve junctions before accepting a project or a document (WIN-012) ([80b8f8d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80b8f8d752f7031a43d68930c65080a0679103b6))

### Documentation

* **piecemaker:** centralize Windows installation and pipeline audit ([3615501](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/361550121d3160d3ac2f239709f2a4d216f4d5df))
* **piecemaker:** record which commit fixes each Windows audit bug ([67a16e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67a16e99dacc150265238f3bcec76b62d00067a7))
* **piecemaker:** verify audit fixes and record additional Windows bugs ([0fce6c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0fce6c21f2dbcd848d017a9a01a3a4be7b76b3a4))

### Maintenance

* drop code comments added in recent fixes ([630d359](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/630d35914091cc14242f7cace20f3c993dae7050))

## [2.0.48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.47...v2.0.48) (2026-10-17)

### Bug Fixes

* **anonymizer:** allow writes through session-scoped process.env proxy ([56de59f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56de59f106f16ac09b1f71c7a1d1afcfe7f4c5e7))
* **windows:** find the installed app where the installer actually put it ([4b3e3ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4b3e3ad9ce22bb2fb51526d91a5fb7ef94a55229))

## [2.0.47](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.45...v2.0.47) (2026-10-17)

### New Features

* **mistral:** install Vibe from the Mistral account panel ([38257b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38257b6d05a8b44bbe189294174532b4b5a5cd04))
* **pwa:** refresh phone interface without reinstalling ([609a630](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/609a6301a6362e8c2f88b7a2c9ea3b1b309fd6e0))

### Bug Fixes

* **mistral:** detect Vibe and its API key instead of the mistral CLI ([3f1de14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f1de140a820979dccc0bf91c69bb34470793336))
* **pwa:** clarify phone offline recovery steps ([ca3da4b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca3da4bef4592a80b174cb1f6829436823c98c47))
* **pwa:** remove obvious internet connection reminders ([15c0d05](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15c0d05a378615942c13495018c526ed81d8e163))
* **pwa:** remove redundant phone offline messages ([4e5bbb5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e5bbb55e223d2b446d7d5b78c3c388044386447))
* **pwa:** remove repeated Tailscale check ([d1b22ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1b22ee046357cb3fed449ceae9ffe9fc1248605))
* **pwa:** require both phone and computer connection checks ([eef1877](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eef18773cdcaf341f35f44fdb43960ec4e2a9ba4))
* **pwa:** simplify Tailscale connection instruction ([89ceb9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89ceb9f891657612af7b8955e40979a781519f8b))

## [2.0.45](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.44...v2.0.45) (2026-10-17)

### New Features

* **anonymisation:** codes uniques dans toute la base, variante partagée selon la session ([0f51233](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f512334c652c4151a84c1d9ef8b0423a8634672))
* **anonymisation:** fusionner les termes institutionnels par défaut ([3d2e1c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d2e1c1ded1477bfd3683977181e918ed4d2515f))
* mettre en pause la préparation de la pseudonymisation ([5f0fac8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5f0fac8cea60700b37538f9d8af09312d9927979))
* préparer automatiquement le système de pseudonymisation ([d18c179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d18c17925b16b1c5c707d83bdc073d51855743a6))

### Bug Fixes

* **anonymisation:** fusionner les doublons déjà en base sans réattribuer leur code ([6f81487](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f8148710fc028badbd366bf83fb82300efd2de5))
* **code-editor:** preview markdown files by default ([4009e18](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4009e185392074219fd5342716984abb0dab3e8f))
* keep expanded panels beside new panes ([17f9b70](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17f9b70cc296efc0a0da8e751edb78588831f2ee))
* place new workspace panels to the right ([d6029b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6029b836c36f43033aa0d2f2e143f0426ef9451))
* recover malformed CITATIONS JSON ([61a819c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/61a819cbd62baa1db7a9eaa45477f6988285b350))

### Documentation

* **anonymisation:** plus aucun mapping JSON écrit, document-index réécrit à chaque scan ([127bdfd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/127bdfd9a3ef896bdb9e12bb30a6f2bbf6d17734))

## [2.0.44](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.43...v2.0.44) (2026-10-17)

### New Features

* **desktop:** icône PieceMaker et guide d'installation allégé ([8e8792a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e8792a578b6b89026324d50cb202b53d3a3d91a))
* **desktop:** intégrer le guide Légifrance dans la fenêtre d'installation ([5b3ee45](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5b3ee45dec5bb9f6a9c52666228084435695792c))

### Bug Fixes

* **desktop:** nom d'application PISTE au choix dans le guide ([90b04e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/90b04e608e4ce9b32888be0d70091b89b8e5f65c))

## [2.0.43](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.42...v2.0.43) (2026-10-17)

### Bug Fixes

* copier gliner-checkpoint.json dans le test Python relocalisé ([3febb4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3febb4dfa51edc78134fb13eb788a3374a23c198))

## [2.0.42](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.41...v2.0.42) (2026-10-17)

### New Features

* add pinned GLiNER cache and improve DOCX review ([1c1dd20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c1dd20f42e6b7d13bff926363d0d6920e7b8e25))
* **piecemaker:** skill CLI POSIX à la place du MCP piecemaker ([535354d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/535354db9fc150b3ce88e97489d412ca7aad9d57))
* **piecemaker:** volets suivent le geste, lecture et fermeture ([efec220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/efec2206a5ff8a5f573e9053c288fe92a1dac809))
* **pwa:** relancer PieceMaker depuis la page de reconnexion ([0ab97d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ab97d9293e8bd26ba558e681a682119c7bb92e2))

### Bug Fixes

* **icons:** icônes desktop et PWA sans mode sombre ([4e30a33](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e30a3344f2ed73de874b786409763478132aadf))
* **piecemaker:** chaque mode de permission atteint le runtime ([923d2ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/923d2ca2a217a9c530ae87364f6774e0a5a49872)), closes [#1263](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1263) [#1417](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1417)
* **piecemaker:** citations .docx lues depuis le XML Word ([bc248a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bc248a02fbde4a7e47dc6a87ee19f40c5b1bfe13))
* **piecemaker:** citations de pièces ouvrent l’original, pas le Markdown ([7e550a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e550a4bca1bb9d2e9f12f677a3145128cd434f9))
* **piecemaker:** citations mal nommées vérifiées sur l’original ([ef4d9d3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef4d9d3f775399feefdb0c494419b3de04354ec5))
* **piecemaker:** citations SKILL.md lues et ouvertes dans l’éditeur ([5256617](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/525661798219b129402c0fbfd97aef6259c29972))
* **piecemaker:** codex ouvre les volets malgré le bac à sable ([fd2db3e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd2db3e5ad7e6f33757155799d4dedd2f5f2d582))
* **piecemaker:** contourner les permissions atteint les 3 agents ([716da3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/716da3cde2c2040e39854cb4e688def0040fff83))
* **piecemaker:** extraits llm toujours visibles si non retrouvés ([15f4c39](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15f4c394fbe7b1c203f1cd01ee77bfbbb31cbea9))
* **piecemaker:** le mode affiché est celui du runtime ([df90e79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df90e791b229173dc6864889e184ee29d9649151))
* **piecemaker:** pastille rouge petite, sur la mention introuvable ([f436d80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f436d805a9019497ae0a929ce2126e974d67fe93))
* **piecemaker:** surligne la citation dans le document original ([94bc1dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94bc1dc320949f97adbe84963fed241dc9f503fd))
* **piecemaker:** valider les citations proches et injecter l'extrait ([29025dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29025dcfefb27332199a07edafe51e4da215e234))
* resynchroniser package-lock.json pour npm ci ([9e6d469](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e6d4694b353d25d7913c492392812ee5a96835d))
* typer la config Codex pour la compilation serveur ([5222996](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5222996aba5b302a42f8cd953b0c70669900a39c))

### Documentation

* explorer la fiabilite du raisonnement juridique ([2d1a583](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d1a583c49903e42d6d58ed35b1df6ccc0c467ba))

## [2.0.41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.40...v2.0.41) (2026-10-15)

### Bug Fixes

* **desktop:** powerSaveBlocker Electron pour le maintien d'éveil ([88c4b9b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88c4b9b5ee7ca7844c7558a9db89d12ee78e29f5))
* **remote:** maintien d'éveil Windows via PowerCreateRequest ([f481a76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f481a76d318d1ff4ecd5942f748bc19f7e827de9))
* **remote:** typer la reponse keep-awake du bureau ([7b8c8bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b8c8bda0f95870134e229b8d2b71de4dd965d5a))

## [2.0.40](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.39...v2.0.40) (2026-10-15)

### Bug Fixes

* **desktop:** trust the PieceMaker publisher cert as Root on Windows ([f13304a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f13304acd24f0de69c35943c7574f167c55fac21))

## [2.0.39](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.38...v2.0.39) (2026-10-15)

### New Features

* **desktop:** sign the Windows installer and prefetch first-install assets ([301d252](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/301d252f41de8c54d54ecb54932bb8cd0409acec))
* **desktop:** sign Windows builds with a PieceMaker self-signed cert ([34630bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/34630bd0596823a6941dd9605567887b3b478867))

### Bug Fixes

* brand the Windows installer with the PieceMaker icon ([d797b4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d797b4d3364d3619a18ab9ec00eaacf5c008f956))
* **desktop:** read GitHub checksum files as bytes on Windows PowerShell ([ddb4579](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ddb45799daa8dae08ad628f0d51ce3f9f8a65aa8))

### CI/CD

* check the installer before native compilation ([cc1f7db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc1f7db900337517d23edb8442d42e817e6419c7))
* use Windows PowerShell modules for installer tests ([36effee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36effee8a7e3155948477f02d6cce80a34802942))
* use Windows tar for portable Python builds ([52f91d7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52f91d7d35f86653f0805c7e78114794159b30b2))

## [2.0.38](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.37...v2.0.38) (2026-10-15)

### Bug Fixes

* keep mime unpacked for Windows runtime ([e3a5531](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3a55310dc07b4de35b99869de3e957794302525))
* verify the packaged Windows interface and preserve runtime dependencies ([6f8d953](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f8d953b62d418484bb8dc5bcf11dff8eb40bcc2))

### Performance

* prebuild Windows first-install components and remove unused dependencies ([029012c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/029012ccc83887c7a6350047183d8d4b6162103b))

### Documentation

* keep GLiNER installation in the user interface ([42beb80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42beb80be5ae79a8f9c1d2162ba426bb2b0ebc31))
* record the successful local Windows installation ([2e4e303](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e4e30302f381de6d1867de424af6cf264b556e6))

## [2.0.37](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.36...v2.0.37) (2026-10-14)

## [2.0.36](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.35...v2.0.36) (2026-10-14)

### Bug Fixes

* **release:** verify registry visibility without stale responses ([fda1976](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fda1976715b5fe5c18b0ef0b3f63943df7a59df9))

## [2.0.35](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.34...v2.0.35) (2026-10-14)

### Performance

* **windows:** reuse runtime components and publish only ready installers ([ad12222](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad122227eeabc811d9f6276e3384f3b25d4cd660))

## [2.0.34](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.33...v2.0.34) (2026-10-14)

### Bug Fixes

* **desktop:** unblock Windows startup before Electron ready ([70024e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70024e2558c9efc1f1ab8556086243984e98e777))

## [2.0.33](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.32...v2.0.33) (2026-10-14)

### New Features

* **piecemaker:** centralise l’affichage des volets ([5e935cc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e935cc0110d5cda49f76fd4fd6b521e66fe5b6d))
* **piecemaker:** open panels from MCP requests ([b4b8746](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4b8746700717d408977b706d73610fd22b60093))

### Bug Fixes

* **piecemaker:** citations design ([d136b98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d136b98ffc5127c4f9180cc3679ded4130a051e2))
* **piecemaker:** citations design ([2c7c00e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c7c00ed7391184b2b9f463c7a3942c9d787d57b))
* **piecemaker:** clarifie le retour afficher ([4d08c17](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d08c17b782c8e4bb11e9fee8235c4ea40882e80))
* **piecemaker:** gitignore ([a77531f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a77531fb920c6f484dd42717855de82d084fdcde))
* **piecemaker:** gitignore ([fe68d25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe68d25aab2a0693041b97d1c0778252b055d7b3))
* **piecemaker:** raccorder les mises à jour Windows à NSIS ([98e130c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98e130c57e868addc3be194fb34755665c0f5869))

## [2.0.32](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.31...v2.0.32) (2026-10-14)

### New Features

* **piecemaker:** skill Skill-PieceMaker pour les outils MCP du dossier ([9c65636](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c65636f7d459b81e3fe0166a141edd6a6c4e3de))

### Bug Fixes

* **chat:** keep composer counters visible ([3deb45b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3deb45b9ca6ff64b6c260176e839f56b6bdc21e3))
* **chat:** scope compact composer layout to mobile ([06f6622](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06f662243d2399ca944445e10f606aed6796f48d))
* **config:** supprimer le MCP navigateur du projet ([85be4a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/85be4a197e13ca613ffd4f46adb2904c28ade976))
* **desktop:** restore CloudCLI title bar on Windows ([6de2544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6de2544029444966dc3bb04ec819165d4c7459e8))
* **piecemaker-dossier:** remove drag and drop hint ([4d9a4c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d9a4c11e896ebf5ea49e62042152ecd7b52092b))
* **piecemaker:** adjust citation viewer source link and footer ([31d942e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31d942eccbcbae5d09d4c482b3961fffdaa4179b))
* **piecemaker:** confirmer ouverture des volets avant succes ([c66e985](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c66e985154cecce7e21278d545f6a3f7bf86cc98))
* **piecemaker:** delegate scan formats to the converter ([2aaa2ef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aaa2ef32a1fbd85248315218bb6e01d416fec38))

## [2.0.31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.30...v2.0.31) (2026-10-14)

### Bug Fixes

* **desktop:** restore CloudCLI title bar on Windows ([a260d82](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a260d828b7e1e131bd52d6268f7e966997c4659b))
* **piecemaker:** delegate scan formats to the converter ([4ca35c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ca35c1343bcff67932413b4b71d7309470c52b2))

## [2.0.30](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.29...v2.0.30) (2026-10-13)

### Bug Fixes

* **desktop:** désinstallation Windows complète, depuis les Paramètres Windows ([91aefc8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91aefc8676ac7cc7881483a76e43e66a50865fb1))

## [2.0.29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.28...v2.0.29) (2026-10-13)

### Bug Fixes

* **desktop-update:** mise à jour intégrée sous Windows (ENOENT) ([8d12494](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d1249417a1cf289d87eb2387e7a0adfbdf81f6a))

## [2.0.28](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.27...v2.0.28) (2026-10-13)

### New Features

* **desktop-bootstrap:** application Windows précompilée à chaque release ([b18990f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b18990fa03ea51e18140774ed4ba7c3c3872122b))

## [2.0.27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.26...v2.0.27) (2026-10-13)

### Bug Fixes

* **desktop-bootstrap:** fenêtre PowerShell fermée en fin d'installation, signature Windows invalide ([2cb54ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cb54ac07cfa832e06a49ce2d7157e1d97345aa8))

## [2.0.26](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.25...v2.0.26) (2026-10-13)

### New Features

* **desktop-bootstrap:** ne plus installer GLiNER2 pendant l'installation Electron ([cd30935](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cd3093504302dd9f646643884174d3e45cbd67c9))

### Bug Fixes

* **desktop-bootstrap:** certificat Windows refusé en mode non interactif ([0e1111a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e1111a6342afb543ef645b19e7c273f6a35a5a5))

## [2.0.25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.24...v2.0.25) (2026-10-13)

### New Features

* **desktop-bootstrap:** proxy d'anonymisation précompilé pour Windows ([40e4ea6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40e4ea63815fdff355a3750501c89cbc1d697d38))

### Bug Fixes

* **ci:** compiler better-sqlite3 pour Electron via @electron/rebuild du dépôt ([d6bca58](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6bca58bfae4cf558c7b6c54cdbfd19abf6130ad))
* **desktop-bootstrap:** build Electron Windows sans Visual Studio ([d0494fa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0494fa41cd527276171b76eedece6af8822444c))
* **desktop-bootstrap:** installation Windows bloquée (spawn EINVAL, rustup, détection de Node) ([e848230](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e848230818f5f96b8e9a29dcdda14cb1b08be9c2))

## [2.0.24](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.23...v2.0.24) (2026-10-13)

### ⚠ BREAKING CHANGES

* **platform:** Development server ports have been changed from 3008/3009 to 3001/5173 to align with standard Vite/Express defaults

### New Features

* [Beta] Merging claudecode sessions on the sessions list  based on whether it's a continuation or not - Trying to bypass https://github.com/anthropics/claude-code/issues/2354 ([06bb5fe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06bb5feb091aa6ae23b12c5d9d07f408a08d24d0))
* **1188:** let the sidebar be resized ([#1189](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1189)) ([6c51fca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c51fcaa76c250af70561fad7312c5a7f841a733))
* Ability to add and control user level MCP Servers ([6c64ea7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c64ea75524bfe2405f3c14fc24d98ae484fcf57))
* add auto mode to claude code ([3f71d49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f71d4932b05dfedcdf816e2a3d7d0cd69c4f566))
* add Bash command approval handling in Claude tool permissions ([ef44942](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef449427677aab1e6c85ebc2d4dd1ed2aad98ca4))
* add branding, community links, GitHub star badge, and About settings tab ([2207d05](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2207d05c1ca229214aa9c2e2c9f4d0827d421574))
* add Claude and Codex effort controls ([#943](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/943)) ([d272922](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d272922d87e4ee74bf8b0fdeac83b2c1e77973f3))
* add clickable overlay buttons for CLI prompts in Shell terminal ([#480](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/480)) ([2444209](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2444209723701dda2b881cea2501b239e64e51c1)), closes [#427](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/427)
* add codeblock highlight in ChatInterface ([89c9aec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89c9aec5b7d0775e8e3c9291c275477c7786984a))
* add community button in the app ([84d4634](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84d4634735f9ee13ac1c20faa0e7e31f1b77cae8))
* add copy as text or markdown feature for assistant messages ([#519](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/519)) ([1dc2a20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1dc2a205dc2a3cbf960625d7669c7c63a2b6905f))
* add copy icon for user messages ([#449](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/449)) ([b359c51](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b359c515277b4266fde2fb9a29b5356949c07c4f))
* add ctrl+enter send option & fix IME problen ([#62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/62)) ([7f4feb1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f4feb182ea0a756abb17c8d6f68a29ca5b2bcb6))
* add custom port and database path options to CLI commands ([04efaa4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/04efaa41f62a8fad3f62fbace881b90e8a002659))
* add draggable Quick Settings sidebar handle ([4fe6cc4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4fe6cc4272a7e87cf37e4886a3eb54731e887766))
* add Electron desktop app ([97c9b67](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/97c9b67bfc2d803560cd1559a4e79eea9731c7b5))
* Add file metadata display with view modes ([1f3fe2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f3fe2df3ddc0a238588abe87e4aa539b9af11f0))
* add file tree upload progress ([c235b05](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c235b05e1d3b626667dba4043b685512e3cd3d5d))
* add folder browser to ProjectCreationWizard ([e1f2af1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e1f2af1a34b00ae38a55114a0e2f8365300ce4fb))
* add full Russian language support; update Readme.md files, and .gitignore update ([#514](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/514)) ([c7dcba8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c7dcba8d9117e84db8aac7d8a7bf6a3aa683e115))
* add full-text search across conversations ([#482](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/482)) ([3950c0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3950c0e47f41e93227af31494690818d45c8bc7a))
* add German (Deutsch) language support ([#525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/525)) ([a7299c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a7299c68237908c752d504c2e8eea91570a30203))
* add grant permission for Claude tools in ChatInterface ([7b63a68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b63a68e7e2a27c30d2015995ba183df00f343c0))
* add highlight for file mentions in chat input ([9da8e69](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9da8e69476a795ce70f0705d444208f5e77ad910))
* add HOST environment variable for configurable bind address ([#360](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/360)) ([cccd915](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cccd915c336192216b6e6f68e2b5f3ece0ccf966))
* add i18n translations for ThinkingModeSelector component ([a173817](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a173817d374ad215bb1270f9895f707116e661aa))
* Add image upload functionality with drag & drop, clipboard paste, and file picker ([#46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/46)) ([7feeebc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7feeebc2aedaaadc278dd28ba021ca8645ed47a1))
* add japanese readme ([e853d29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e853d29584661643b339f69f036a69c53a4fad31))
* add JSON import support for MCP server configuration in ToolsSettings ([99b204f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99b204f5bf55a068e46c9c8de8e52e2e9a6246b3))
* Add login to claude code and cursor CLI through the settings ([b349893](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3498932e1375af23cd04e54e94ca9ae7726046b))
* add opencode support ([#762](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/762)) ([374e9de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/374e9de71934c41ce2c19c796e35a19234b240ec))
* Add pagination support for session messages and enhance loading logic in ChatInterface ([4e5aa50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e5aa50505999be8955cf5c2f7902c5dfb545923))
* Add project search filter to sidebar  ([a56e063](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a56e06385d7f20524bd1d3d442b6d25086f23176))
* Add project sorting by date option ([122b757](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/122b757fa2db5cb8d878109c65e549a376733f12))
* Add provider logos for session indication in MainContent ([cd6e5be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cd6e5befb8d4299add6b8b3a93ca1d49f7a93744))
* add provider session ID copy actions ([#1040](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1040)) ([428b105](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/428b1052be3bb28611d2ef3fcd29cec5a9ca1397))
* add remark-gfm to render table. improved display of inline code. ([eb835d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eb835d21b2fdf0f677161db96bdcf3dcd13e77a6))
* Add search bar on file tree ([573a04d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/573a04d2e5dbe53d279533902d380d5df9b7b79d))
* add terminal shortcuts panel for mobile ([#411](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/411)) ([b0a3fdf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b0a3fdf95ffdb961261194d10400267251e42f17))
* Add thinking mode selector to chat interface ([1f6c0c3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f6c0c38996334cd2f670a4c17c9484bb4e0ed27))
* add update command to CLI for checking and installing the latest version ([8af982e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8af982e706616679bb5fc79a2666d84c88336995))
* add WebSocket proxy for plugin backends ([#553](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/553)) ([88c60b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88c60b70b031798d51ce26c8f080a0f64d824b05))
* adding docker sandbox environments ([13e97e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/13e97e2c71254de7a60afb5495b21064c4bc4241))
* adding Fable 5 in claude code ([ce327b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce327b6fa9329aa3e9a3a1da7225ca01d3b06ac5))
* adding session resume in the api ([8f1042c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f1042cf256be282f009adcceeb55ab2dddf3fba))
* Adding version information ([ad219c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad219c87160254deb55f9ca94e65e592357a1e36))
* Advanced file editor and file tree improvements ([#444](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/444)) ([9768958](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/97689588aa2e8240ba4373da5f42ab444c772e72))
* **agent:** add automated branch and PR creation ([8f3a97b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f3a97b8b0e77f2c958b5c96f8a60723b61b90e1))
* align local model settings copy ([fff9e13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fff9e13ae3b336c905a0aadcb59829ecdc1e17e2))
* allow deleting projects with sessions and add styled confirmation modal ([74640a7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74640a7f313065e24a86888c15dfce592b1452ae))
* announce releases on discord bot ([4da27ae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4da27ae5f19305d445118b7bd19d8c1844be23f2))
* **anonymisation:** dates de naissance détectées par GLiNER (NAISSANCE_NN) ([219742e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/219742e3d529f595e856dd1847a3fdd5ddc8f939))
* **anonymisation:** détection des numéros de téléphone français (TELEPHONE_NN) ([4520d63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4520d63e5cdc1777aa23119a9c684d5a8cfbfa25))
* **anonymisation:** détection des plaques d'immatriculation (IMMATRICULATION_NN) ([ecd5bbb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ecd5bbb2d9c5637ec194341dd2dc515a443142f5))
* **anonymisation:** détection des SIRET, SIREN (RCS) et numéros de TVA FR ([7edb87a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7edb87a90534b4b70da28ea2ec21a9172db21346))
* **anonymisation:** détection du NIR (numéro de sécurité sociale, NIR_NN) ([b1e5207](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b1e52073ea933afec321993f49fb495754a4a5af))
* **anonymisation:** never pseudonymise a French or European court ([58cc1e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58cc1e4333ccd1206d346817c1372f4f57a0c096))
* **anonymisation:** une même valeur écrite de plusieurs façons garde un seul code ([4969a8a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4969a8a48dd6c2629bc557a398fa79f49a45373e))
* **api:** add API for one-shot prompt generatio, key authentication system and git commit message generation ([eda89ef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eda89ef1472e1da4856bff3ddaf7418045454e58))
* Ask User Question implementation for Claude Code & upgrade claude agent sdk to 0.1.71 to support the tool ([42f13e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42f13e151cd83677e5a69303bafca665bb5481ef))
* **bibliothèque:** catalogue Mike cloné depuis GitHub et marketplaces collées ([9d9c103](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d9c10374b890cd93601101cab84879949c9dc68))
* **bibliothèque:** état des skills par dossier, masquage multi-provider et collecte élargie ([95aefcf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/95aefcfdf72a5cf1ba453f059b534fe563f5a934))
* **bibliothèque:** l'onglet Analyses tabulaires liste aussi les modèles existants ([35caedd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35caeddc2661114360bc3f98b6248be16c4be376))
* **bibliothèque:** modifier un modèle d'analyse tabulaire depuis la visionneuse ([f54ee1d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f54ee1dad5fe79f168d8711655badd2f7dd6ec53))
* **bibliothèque:** workflows Mike en skills et revues tabulaires en modèles ([465471b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/465471bcc9647f1b83eaabd8b817d068b78dc01b))
* Browser autofill support for login form ([#521](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/521)) ([72ff134](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72ff134b315b7a1d602f3cc7dd60d47c1c1c34af))
* **chat:** add CLAUDE.md support and fix scroll behavior ([d1733f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1733f34e0da88e9f62128646bd4e5773b93981a))
* **chat:** add CLAUDE.md support and fix scroll behavior ([#222](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/222)) ([b5d1fed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5d1fed354b0ebb92e28c8177611fe66a8802962))
* **chat:** add model selection for Claude and update to latest versinos of claude agent sdk and cursor cli ([d822a96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d822a968184c423c626298a70d7e779977a4fb93))
* **chat:** auto-detect text direction for RTL languages ([#729](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/729)) ([fa9eaf5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa9eaf5573a6f870a19fb62ab430ffd87c466582))
* **chat:** derive activity indicator from per-session state and unify provider lifecycle events ([afc717e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/afc717e69e67f53173c30d2230722236f9180d39))
* **chat:** label each assistant reply with the model that answered it ([#1391](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1391)) ([7f4eba7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f4eba78c4dc887df9ca2c640e4ac6555996a426)), closes [#1059](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1059)
* **chat:** open cost modal from token usage ([f238050](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f238050b85c3b99a702a8635059735e1a3b3a4f4))
* **chat:** open file paths inside Claude Bash commands ([b0cec10](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b0cec104bbbe8dd232bdec9e70febc08c65e4be5))
* **chat:** ouvrir dans la visionneuse les fichiers cités en code inline ([b0e9547](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b0e954777382bd3fd3328634e77023ecbbb9be26))
* **chat:** recall sent messages with arrow keys in the composer ([#1238](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1238)) ([8f9a2e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f9a2e43859821e9c41e4d90b8d16707f47927de))
* **chat:** render workspace image paths in markdown ([#1307](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1307)) ([4b98d2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4b98d2eaec077470b737790b32e896051c5ff5ba))
* **chat:** say a compaction out loud, as one row with its summary folded in ([#1295](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1295)) ([d450ed8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d450ed8521e71d731265021c75980656ab20c185)), closes [#1292](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1292)
* **chat:** unify provider workflows and improve transcript performance ([#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)) ([99ea052](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99ea05259554c166fccab9e20dcf902f435fa54d))
* **chat:** unify session gateway with stable IDs and a single WS protocol ([f5eac2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f5eac2ec12c8575bf80202fafe807d9e04720105))
* **citations:** harnais pour Mistral, diffusion progressive rétablie, code mort retiré ([b533a8b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b533a8ba4e64ced7b0a9321ce82f77bdb3042c06))
* **citations:** l'analyse tabulaire en mode recherche remplace Build_Research_Corpus ([72b85bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72b85bb95a356c4a5bab49b477e9960ae4c585a7))
* **citations:** liste des sources lisible, passage le plus proche, notes Word ([20b2398](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/20b23986b5fa74cbb326c7e78ecd0a61a0a844f2))
* **citations:** réponse délivrée une fois vérifiée, sans diffusion progressive ([d86247d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d86247df6668042b03bd1203b847a42ecd781549))
* **citations:** type article avec article_id pour citer un article de loi ([59274ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59274ffc16af0598654e07d8121d69497f5bfb26))
* clarify local model installation prompt ([907e701](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/907e701b0b4158cab355b16c7f8e2bcf5d2963b8))
* codeblock add copy button when hover. ([7460797](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74607971a2de90618e2e9102cb723fa28fbda2a6))
* **codex:** add GPT-6 Sol and GPT-6 Luna models ([#1435](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1435)) ([48c8ae4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/48c8ae4c55075325c2f5ca81664db7b21d23f432)), closes [#1415](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1415)
* **codex:** expose GPT-6 Astra model ([#1289](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1289)) ([4e1190c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e1190ccec899aebeac898409e5cbd32e0cde647))
* **codex:** mode Plan et /plan, plan rendu dans la visionneuse ([5dfb826](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5dfb826aa497a489fa2deeba0342c7f9bce735a2))
* compacte les descriptions de la bibliothèque ([9e1b96f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e1b96f2d24c905c928ab9dc47e23e5c8e971874))
* complete internationalization (i18n) for components ([0517ee6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0517ee609ee6d4568bbdcddb2c541addc7ec7670))
* Conditionally render Thinking Mode Selector for Claude provider ([e73960a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e73960ae783b9f087bef3ae5d8992a6d9eb09d10))
* deleting from sidebar will now ask whether to remove all data as well ([e9c7a50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9c7a5041c31a6f7b2032f06abe19c52d3d4cd8c))
* **desktop:** fenêtre d'installation WebKit/Edge et guide PISTE ([c15ebf4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c15ebf4a257526914174373e62e7213ad5a4a9c0))
* **desktop:** fenêtre de progression à l'installation ([24b11eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24b11ebb92d70b4d58856db65cd38335b2832f92))
* **desktop:** ouverture de PieceMaker proposée après le guide PISTE ([10c5468](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10c5468cbf23dee71e3b2f19bbcb6d57b6f04365))
* **docx:** volet commentaires fermé par défaut, pastille du nombre de commentaires ([0289282](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/028928223b3b3fc419b10488f511e1bb2a43353f))
* **dossier:** add profile address and separate anonymisation card ([29b0951](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29b0951205c05a62f47ff9d627e39a8258ce036f))
* **dossier:** add profile deletion with exclusion choices ([010aa41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/010aa410df1a0956f25e5902d24027facdba7d28))
* **dossier:** compact entity profiles and allow custom codes ([05609b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05609b555c5835c6a47b812ad5b6b42665ce1400))
* **dossier:** masque le champ URL GitHub dans l'assistant de création ([35a887e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35a887e3ac3b1477c0cf1cbc78f31c9f497b21f8))
* **dossier:** search company identities from profile viewer ([c9ab530](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c9ab5301603590617058d2681113b7e7e8e91a05))
* **dossier:** structure entity editor for light and dark themes ([e7e8e0f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e7e8e0fc1471a12321fbd9429779ac9dcf643c40))
* **editeur:** onglets dans l'éditeur latéral et visionneuses PieceMaker en split ([46dd90c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46dd90c0b87336b34a5ff1d657eda387e95f2d8b))
* **editor:** add sidebar mode to CodeEditor component ([36f8f50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36f8f50d6317a9f708a423823eab06e108d615cc))
* **editor:** Change Code Editor to show diffs in source control panel and during messaging. ([d2f0255](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2f02558a121df74d422da5cd75c45ab46b42439))
* **editor:** Move code editor preferences to settings and add option to expand editor ([fefcc0f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fefcc0f338b22efdd62d77935a7c0ab1c1427da2))
* **electron:** déclare le skill redaction-juridique dans chaque dossier ([93240b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/93240b22ff627994444224907b9b2fcea4723a38))
* **electron:** embarque le MCP Légifrance, retire skills et agents du catalogue ([a94c4c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a94c4c28ccbeb67cbc004b0bc4478b775d817a2c))
* **electron:** embarque le skill docx-cli dans chaque dossier ([a90f5a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a90f5a5242a31794a1cca5488979b817bc74d005))
* Enhance chat message handling by appending assistant messages and triggering project refresh on session updates ([50f6cdf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50f6cdfac9273256adea90db44b060abf48c7a8f))
* enhance MCP server management with config file support and improved CLI interactions ([21d9242](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21d9242d50664c7bf1076d70cbec6e94f3750ca1))
* enhance project creation wizard with folder creation and git clone progress ([6726e8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6726e8f44efcea0d512cbadcc688007b20c0f02a))
* Enhance session handling by adding cursor support and improving cursor messages order ([3e7e60a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e7e60a3a85f0fd3b4d51ecae33c18550301a6e6))
* Enhance session management and tool settings for Claude and Cursor ([cf6f0e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf6f0e7321a38b6b501ef187bd24f7504b78e7e7))
* Enhance session retrieval by implementing DAG structure for blob processing and improving JSON message extraction ([0f45472](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f4547240291685f55f17ea7d0e5ba82376cb95c))
* git panel redesign ([#535](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/535)) ([adb3a06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/adb3a06d7e66a6d2dbcdfb501615e617178314af))
* **git:** compare the working copy against any branch in Source Control ([#1369](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1369)) ([a2ed7f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2ed7f3c85b04da01c8376e7a295e7740e4fe00b)), closes [#298](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/298)
* Google's gemini-cli integration ([#422](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/422)) ([a367edd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a367edd51578608b3281373cb4a95169dbf17f89))
* **i18n:** add Brazilian Portuguese language support ([#1518](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1518)) ([6b2fdd8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b2fdd8ebd00474485bf3473135439a7772c9ca9))
* **i18n:** add complete Spanish (es) translation ([#1090](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1090)) ([5fa87dd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5fa87ddaf7c1c06c33c34f48a462743aa3877edf))
* **i18n:** add Czech language support ([#1384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1384)) ([7fb91f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7fb91f000ffc082f9eb73d5e49b80d80d830742c)), closes [#1328](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1328)
* **i18n:** add French (fr) locale ([#878](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/878)) ([f319d2c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f319d2cf8d61452deaf6adf345494dd3e6898284))
* **i18n:** add Hebrew language support ([#1509](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1509)) ([6f579b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f579b5c77a8baa1af6a740a9fc1fe720a9f4b86))
* **i18n:** add Indonesian language support ([#1328](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1328)) ([b8e572b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8e572bdf919752aa17b521a2784341b7665beca))
* **i18n:** add Italian language support ([#677](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/677)) ([86b6545](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/86b6545c3505475ac2de0cec75cc8f86ab22aceb))
* **i18n:** add Japanese language support [#384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/384) ([8723393](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8723393b660af17bd09dc99234b25764195b6691))
* **i18n:** add Korean language support ([#367](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/367)) ([cf3d23e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf3d23ee31fe56514aeb150428cf662d2d0f4b69))
* **i18n:** add Traditional Chinese (zh-TW) locale ([#773](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/773)) ([c21a9f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c21a9f45610eb1eeb650d8e6cf8650e798f77f6f))
* **i18n:** add Turkish (tr) language support ([#678](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/678)) ([89b754d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89b754d186b68f3df8aa439a2d535644406066f0)), closes [#384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/384) [#514](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/514) [#525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/525) [#534](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/534)
* **i18n:** complete Korean (ko) translation ([#997](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/997)) ([59472c0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59472c075eb2f28a48df9d9eff659ad823d31bd2))
* **i18n:** connect remaining hardcoded UI strings to translations ([#1192](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1192)) ([5af0990](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5af0990386953e00b71c72d326e25b874d30a800))
* **i18n:** localize plugin settings for all languages ([#515](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/515)) ([621853c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/621853cbfb4233b34cb8cc2e1ed10917ba424352))
* Implement Cursor session fetching and enhance message parsing in ChatInterface ([0a39079](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a39079c5c02ac7d9ceb238b4e37db45eed0a70e))
* implement install mode detection and update commands in version upgrade process ([f986004](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f986004319207b068431f9f6adf338a8ce8decfc))
* implement session rename with SQLite storage ([#413](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/413)) ([198e3da](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/198e3da89b353780f53a91888384da9118995e81)), closes [#72](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/72) [#358](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/358)
* Implement slash command menu with fixed positioning and dark mode ([#211](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/211)) ([44c88ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44c88ec15fd34007aeaf69e81a8fe2706f419310))
* improve conversation history loading for long sessions ([#371](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/371)) ([151e8ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/151e8ee8083ef5e6373382914e55a72583b79b3e))
* Improve the chat interface by grouping messages from AI ([1eba594](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1eba594418876c40f387a01793c491a34f229e17))
* Inform users about slash commands on chat interface ([9079326](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9079326ac53eba8c8139fa910ac8192dd8d0dfe7))
* introduce notification system and claude notifications ([#450](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/450)) ([45e71a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45e71a0e73b368309544165e4dcf8b7fd014e8dd))
* introduce opus 4.7 ([#682](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/682)) ([c5e55ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5e55adc89d0316675f90a927aa40d115958ae9f))
* Introducing Codex to the Claude code UI project. Improve the Settings and Onboarding UX to accomodate more agents. ([fbbf746](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fbbf7465fbe0ee96a9944d610a81f8661bf0cb48))
* is_platform changes ([23de8c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23de8c7863bb0012cbfe0c90ffcb394369069f9f))
* **legifrance:** retirer Build_Research_Corpus des outils MCP exposés ([50ce546](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50ce54658cf9a7dd4bb5f16839617fe119bd4320))
* load git config during onboarding ([33e70c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33e70c4b5572820fea170d3c85ecdd8e45b9124b))
* Make the login modal full screen for better visibility ([ed5374a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed5374a1bd6e1394c2a5f5a71c8cdeff22fed989))
* migrate legacy database to new location and improve last login update handling ([50e097d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50e097d4ac498aa9f1803ef3564843721833dc19))
* **mineru:** convertir page par page avec MinerU 4, plafonné à 35 % de la RAM ([55ed08d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/55ed08d594416b96634bb86ed2e2ba3eac74a7d6))
* **mistral:** /plan dans le message lance Vibe avec son agent plan ([bef0d92](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bef0d92bc816450913a106c5ada0e0e54c4b1697))
* **mistral:** mode Plan proposé dans le sélecteur, via l'agent plan de Vibe ([fe18c8a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe18c8a195e31f92ee25504bca74394833b03e56))
* **mistral:** ordonne les modèles Vibe, Large puis GLM puis Medium ([dbb363f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dbb363fbf844063705a7277d0a4ba18e628485c5))
* **mistral:** reload a Mistral session's history from the Vibe log ([2f1f17f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f1f17f296e80c3c80f6cc4650647c0da2e02247))
* **mistral:** show each reloaded Mistral message at its real time ([73bfdcb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73bfdcb2fcd88aea54d3277f62316f3be4176ada))
* **modeles:** installe GLiNER et MinerU à la demande ([2641703](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/26417036b174ea1b3ced86c9af194bf3fe154c84))
* **modeles:** ouvre Modèles locaux depuis l'onglet Dossier ([f4551fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f4551fb143e523de10d9265bfc8405a6748de2bc))
* moving new session button higher ([1628868](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16288684702dec894cf054291ca3d545ddb8214b))
* Multiple features, improvements, and bug fixes ([#208](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/208)) ([6dd303a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6dd303a321820ca0b55851131bc6bdad2722e3f1))
* new plugin system ([#489](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/489)) ([8afb46a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8afb46af2e5514c9284030367281793fbb014e4f))
* numerous bugfixes and features ([#1037](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1037)) ([06e7ee9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06e7ee9fb8c6afd1066566e8dc0e2c0c853a4990))
* onboarding page & adding git settings ([8c629a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8c629a1a050f93f49d027aa6e87043716aa3bab7))
* **onglets:** menu ⋮ toujours visible avec « Maintenir l'ordinateur actif » ([ada7115](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ada7115c25b176eab87f4b26cc55aa9d2266a7ad))
* Path suggestion when creating a project ([4ca78ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ca78ba69a872664b33d78bc374f884404c861e8))
* persist active tab across reloads via localStorage ([#414](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/414)) ([e3b6892](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3b689214f11d549ffe1b3a347476d58f25c5aca)), closes [#387](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/387)
* **piecemaker-dossier:** adapt tiers panel to viewport ([e789895](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e789895015c24431b4d98183d72d368abec1af38))
* **piecemaker-dossier:** ouvrir le mapping depuis le bouclier ([8a499eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8a499eb65f2caaf09b35ecc213b52b99ad2bb1c2))
* **piecemaker-dossier:** rendre le compteur cliquable ([c4c8563](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4c8563655acda7e3c03ea8871b0f25f90db1965))
* **piecemaker-dossier:** retire les compteurs de la chronologie ([e769323](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e769323ec7e524358c696f2f748ce1f2b3ad1b05))
* **piecemaker-dossier:** retirer les actions de la rangée ([1333890](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1333890104f6e22694e2bdb66fa1e3ef97a54370))
* **piecemaker-dossier:** signaler le mapping cliquable ([fa16e8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa16e8e71d3e2b52d5a13e1fac1d88971e678cf2))
* **piecemaker-dossier:** simplifie l’en-tete de la chronologie ([7c8d92b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c8d92bfd4773a0f5c55e29fe6fc43d691767ef6))
* **piecemaker-tampon:** mémoriser le dernier bordereau ([0eeb0a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0eeb0a2d7e8ed8fa9fca971a06ff9c993b62cb6e))
* **piecemaker:** boutons table des matières et commentaires dans l'éditeur Word ([f2a17db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2a17dbeb55f7778d7a71c03a8ad3cf12ed50cf4))
* **piecemaker:** commits du dossier signés par l'utilisateur ou l'agent ([c0ebfc7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0ebfc7cce7e0cd2714d591508198f54f2c4e1d2))
* **piecemaker:** commits en premier onglet du suivi des modifications ([6c4367f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c4367f5b500d5e2c93cc9240296517d45ab1b22))
* **piecemaker:** compact workspace tabs with automatic restoration ([70ba979](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70ba979416dcde9f75be60dba7762bfceabc78f7))
* **piecemaker:** deuxième question proposée pour la Bibliothèque ([2143333](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21433337767ec45a2c019a3f5c7270c37cfc32f5))
* **piecemaker:** dock workspace tools in resizable cards ([1c3f7a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c3f7a04afce6a2c042be2a714e4897df88c479c))
* **piecemaker:** données du dev séparées de l'app de bureau ([41e31e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41e31e0e1bacd874c0476f3f570bf44ea83c42ad))
* **piecemaker:** faire de CLAUDE.md un lien symbolique vers AGENTS.md ([6b2c2f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b2c2f650312cdf3eff99ba764a7924e16f94cf2))
* **piecemaker:** gabarit AGENTS.md avec les règles de l'assistant juridique ([084c016](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/084c016748422613db2e3f7acfa53e285e0d27ff))
* **piecemaker:** guide d'entretien initial installé dans ~/.piecemaker/custom pour perso.md ([7be4089](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7be40893f6a33388c1d8cdf606271456fca6305c))
* **piecemaker:** historique du dossier pour tous les providers ([e40bd5b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e40bd5b35034ab0360bd714890cb8499f1285c6e))
* **piecemaker:** historique Git local du dossier, commit par tour IA ([0c1c964](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0c1c964eedb8d03d54af6bb6cba516727a5a72ee))
* **piecemaker:** instructions d'agent par défaut, perso.md et suivi des projets ([6d1268d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d1268d1ec6cbc586312afc25920e477d2925d6d))
* **piecemaker:** libellé du tampon et bouton Tamponner au style du design ([53a67a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53a67a0e4181e7c5725ca735a372ac500dd98a27))
* **piecemaker:** logo PieceMaker sur l'écran de chargement et de connexion ([ef89ed8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef89ed89880e05bbc9a5cff886237be962a9d142))
* **piecemaker:** masquer l'arborescence de la carte Fichiers ([0f35fab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f35fabbbed2e6ea4ea0bc5ed5e0b39381d2b0ef))
* **piecemaker:** onglet « Suivi des modifications » rétabli dans la barre ([5d97a62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d97a62081b0de677d0680028b064c9cbbef816b))
* **piecemaker:** question proposée dans le chat selon le volet ouvert ([44c0801](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44c0801e82102390c14f56c3a9f29add05b0a74d))
* **piecemaker:** question proposée dans le texte d'attente du chat, Tab pour l'insérer ([5847ca8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5847ca8958f67617a53559457030a58bc3f33ea4))
* **piecemaker:** réordonne les onglets de l'espace de travail ([0d75587](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d75587a4f0ea10b246d16cabf5ceb1863302a9c))
* **piecemaker:** repli @AGENTS.md quand le lien symbolique est refusé ([6d9d928](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d9d92835a0f7cf8cd68f9c276368202a01d4b03))
* **piecemaker:** retire l'onglet TaskMaster des volets de l'espace de travail ([5ca7042](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ca7042d8e52b9a0d84a98c0b9524cd97694a05a))
* **piecemaker:** visionneuse intégrée à la carte Fichiers ([b233b55](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b233b55610f5be493e14446c6d410cd1cfc4b170))
* **platform:** improve cross-platform compatibility with Windows support ([2ff59bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ff59bd28c7404fc778f67da2ac55cc24acd9b70))
* play sound for pending tool requests ([#918](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/918)) ([c947eaa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c947eaaee5fbc959563efb917f4ec7c88847dd6b))
* **plugins:** recommend Agent Monitor plugin ([#1474](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1474)) ([dc94683](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dc9468300404aefd88734157f574f9d751f37d64))
* **plugins:** recommend Codex Usage plugin ([#1114](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1114)) ([ca92373](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca92373dfead92f7f777093e72e9a118a97ff97a))
* **plugins:** recommend GLM Usage plugin ([#1323](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1323)) ([f05ba1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f05ba1fd6c6fc8cd0da180cee079fec66531a9bf))
* **projects:** add project creation wizard with enhanced UX ([0181883](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0181883c8a5852ffa90d1743f780a5365fb393e1))
* **projects:** add workspace path security validation and align github credentials implementation across components ([255aed0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/255aed0b0198606021e2b4d26e11e6f58eed6b5c))
* **providers:** let custom models declare reasoning-effort levels ([#1418](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1418)) ([51fb575](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51fb575793f7f5f66131282e0a3eb46062fd79ef)), closes [#1294](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1294)
* Publish branch functionality ([#66](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/66)) ([33aea3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33aea3f7e8499a483d5108328e058c3c7128e108))
* **quick-settings:** add Settings/Commands tabs and pin-to-dock to the right panel ([#1371](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1371)) ([9212ee3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9212ee33618ad0daee9f3556b85c80f811637ffb)), closes [#508](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/508)
* **redesign:** skills and MCP action controls in settings ([#942](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/942)) ([41e0d30](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41e0d309e06edda14abc6912ade5c2f9d4a90984))
* **refactor:** move plugins to typescript ([#557](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/557)) ([612390d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/612390db536417e2f68c501329bfccf5c6795e45))
* Refine design language and use theme tokens across most pages. ([afe1be7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/afe1be7fca7bf88389982775cfb5e62bf465be20))
* **remote:** accès téléphone aux sessions via Tailscale Serve ([e832605](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e83260571beae57615c4153d1161de9e2aa19aad))
* render changelog as markdown in version upgrade modal ([6a53c31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6a53c31e907fffa79320997c27f99660c946b4a6))
* **scan:** read company forms after variant grouping ([024e175](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/024e1753b84ab968ce596c4ba8e2e7786fac1edc))
* **sessions:** report turns driven by the Claude CLI as running ([#1394](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1394)) ([3cc73ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cc73ede4cef51927de79d39b6e820e58cda050c))
* **settings:** close settings modal with escape and backdrop click ([#1164](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1164)) ([3ed3be5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ed3be5aa047b17ed1f6e591cfd3692eda2f1160))
* **settings:** let the theme follow the operating system appearance ([#1393](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1393)) ([87c44f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/87c44f58edb1f091e9e060d159838df7e7b5626c))
* **settings:** show the permission rules from Claude's settings files (read-only) ([#1492](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1492)) ([4567700](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4567700825e3c1fa99010bdd95b5f5c42272c7de)), closes [#109](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/109)
* setup canUseTool for claude messages ([64ebbaf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64ebbaf387964bd81714e415cb802acc5e6d89d0))
* setup TypeScript with configuration and type definitions ([86b421c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/86b421c790e88c2fbb5866bf5a43051213077cb3))
* show .env syntax highlighting and markdown viewer ([412102c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/412102c53128c8e2f1b084aee962ee678dcd95f3))
* show local model status check ([6eaac64](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6eaac64480228f7a7d311afc17fbcec6f219a538))
* **sidebar:** add recent conversation feed ([#1041](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1041)) ([015e892](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/015e892c75e29b1771399691dbca3c8b466fa0b1))
* **sidebar:** draw a Conversations row the way a Projects row is drawn ([#1157](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1157)) ([7015ffc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7015ffc8447b2de228f3d942585d29f4a9aeb955)), closes [#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)
* **sidebar:** improve running session state tracking ([591b18e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/591b18e9e343fda23affe100a53911f76aaa8f57))
* **sidebar:** pin expanded project header while sessions scroll ([#1312](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1312)) ([b028e0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b028e0d886c059e6c4c21137e8dbe05068c8877f))
* **sidebar:** select and delete several of a project's sessions at once ([#1404](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1404)) ([f34ac83](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f34ac8342e953aeb457b11431912c8d8301e4154)), closes [#814](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/814)
* **sidebar:** tooltip for the active-session indicator dot ([#782](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/782)) ([27e509a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27e509a9b8bb25c35ae0abbda44c536e15c332c8))
* signal when chat runs complete ([d70dc07](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d70dc077bfbbfcf2ff4fa5514fabf7b4485861fa))
* **skills:** add provider skill management ([#909](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/909)) ([c5fe127](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5fe127958d830eee19d008d8634c0e7d77fe1b9))
* subagent tool grouping ([#398](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/398)) ([0207a1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0207a1f3a3c87f1c6c1aee8213be999b23289386))
* support math rendering with KaTeX ([06d17eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/06d17eb22e2bed76b5426a497f9ccceb5e90f1c2))
* swap default code editor to sidebar and make the modal optional ([33b0ea4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33b0ea4c4adb726272ae8d1be112404b43663c26))
* **tabular-review:** ajout de documents depuis toutes les pièces, conversion auto ([b74286d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b74286dafecb20551d98ab88865cd402cb74fb62))
* **tabular-review:** ajouter les actions personnalisées ([18f97d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/18f97d64985d6637b400b4ad98765c4c60b3ca01))
* **tabular-review:** barre fixe en bas pour lancer l'analyse, au style du design ([b3332ea](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3332eae9b82b1ace95dca8fd484c66488989c36))
* **tabular-review:** compacter les modèles et expliquer les types ([2df9947](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2df9947816b098973650097628edd326f9a8ab24))
* **tabular-review:** édition directe de la page (questions, période, juridictions, mise à jour) ([2ff24f7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ff24f73cd8a44ec688d41d2ac7dbffcdb68e19e))
* **tabular-review:** effort faible pour les sessions Claude et Codex ([979fc24](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/979fc24fa6f8ad8d59b6237d8663812e0e76f9f9))
* **tabular-review:** historique en premier écran et panneaux latéraux ([6ee3120](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ee312066009814ee604755cf4df38d39511b5c8))
* **tabular-review:** libellés des panneaux et sélection de documents avec Maj ([3a22ed2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3a22ed252ce5b1f5ce38ffc72a712bc1e33713f4))
* **tabular-review:** outil de l'IA pour préparer, lancer et gérer les analyses tabulaires ([916a4cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/916a4cb0b9b0ec943b0594c082d177130d89152b))
* **tabular-review:** projets non lancés conservés dans l'historique ([f20baed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f20baed81623cdeace82c061685f69c4c35e21fc))
* **tabular-review:** question affichée sous le titre de chaque colonne ([3a58281](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3a58281b3a83e678e7569717445981905a265ab9))
* **tabular-review:** raisonnement activé pour Mistral et GLM via Vibe ([bee963e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bee963eacde48d1489f5b7235750a00536edeb27))
* **tabular-review:** relance en barre fixe, export en menu, sous-titre de recherche ([75c1dec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/75c1dec532e09bba5373a160215d723db9c5d4a4))
* **tabular-review:** titre facultatif au-dessus de chaque question ([4fcfef9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4fcfef9a147110c61a2ff91cacc35b25d1584c2f))
* **terminal:** add clickable web links support ([e952cf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e952cf0a424f8d068439c8f6549f9711246aa78c))
* UI updates to ChatInterface component and global styles. Changing how tools look like ([da6f35a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/da6f35adc90848fed03f1d31a6d8dd731c8d851a))
* **ui:** add collapsible sidebar functionality ([4e14222](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e1422248737ec03c61ebcf9fd6493e5abd325df))
* unified message architecture with provider adapters and session store ([#558](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/558)) ([a4632dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a4632dc4cec228a8febb7c5bae4807c358963678))
* update document title based on selected project ([#448](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/448)) ([9e22f42](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e22f42a3d3a781f448ddac9d133292fe103bb8c))
* Update message count retrieval to count only JSON blobs in sessions ([cdce59e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cdce59edb49db87dc88a4ea629dc91f979d82d09))
* Update README to include Cursor CLI support and enhance chat message handling with streaming improvements ([db7ce4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/db7ce4dd74386eebfe66308ee044a9f7c8fb994d))
* update version to 1.6.0 and enhance ToolsSettings component with loading from json and adding project MCP servers ([6d17e6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d17e6db8103fa9d3c98d0d3d2092fa23e4f75bc))
* Update version to 1.7.0 and enhance usage limit message formatting in ChatInterface ([24815d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24815d68944a69268adbdf04da7841d7c656b087))
* **updates:** add system update endpoint and UI ([64e2909](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64e2909f0f9342be0eb8c573d9643cf7e496ed46))
* use theme-aware PieceMaker macOS icon ([2d14738](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d14738f2d2702bdeeb7fdade2dd71f4857adf93))
* **version:** warn when the server was updated but not restarted ([#898](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/898)) ([f6326c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6326c8082dfbe8a65dcdb836d3e71c635594c26))
* **volets:** ouvrir le volet utile quand l'IA appelle un outil ([65fed88](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/65fed885d8c1b4659ca47d2b5cdeefe47a38cbd4))
* **workspace:** rename a session by double-clicking its title in the chat header ([#1374](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1374)) ([09892b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09892b575bd1c85caf041fb86aa2b846df797c9b)), closes [#512](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/512) [#512](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/512)

### Bug Fixes

*  login for unauthenticated users would not work ([520e3f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/520e3f22800baa324d1d7b53fe2ab250ef8cb409))
* **/status:** use CLAUDE_MODELS.DEFAULT instead of stale 'claude-sonnet-4.5' fallback ([#723](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/723)) ([b4a39c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4a39c729710a6294c62eb742e99e05f3e3914e9))
* A bug where creation error when there is no .claude directory ([59e4c11](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59e4c11a67917efddb6880ba9eb9a86f719d5ca0))
* **accessibility:** Use buttons for modal backdrops ([2a5d27f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a5d27ffc05bdc4bde4df321b10f10a4208f540e))
* add clarification on auto mode ([392c73b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/392c73b6933600ea8a589c5d4eff5f7b830f99c5))
* add error handling and cleanup for draggable handle ([ea33810](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea33810a4fd5325c8903273a32b848ac12af9775))
* add latest tag to docker npx command and change the detach mode to work without spawn ([4a56972](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a569725dae320a505753359d8edfd8ca79f0fd7))
* add missing translation ([9cd0cfc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9cd0cfc88f20a10e8db1c7c7edb26243b161ad34))
* add missing translation ([e85cc74](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e85cc746b1289a71be6dc025334cf6304b102c67))
* add prepublishOnly script to build before publishing ([82efac4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/82efac4704cab11ed8d1a05fe84f41312140b223))
* add support for Codex in the shell ([#424](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/424)) ([23801e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23801e9cc15d2b8d1bfc6e39aee2fae93226d1ad))
* added webfetch and websearch to plan mode tools ([7a17307](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a173071f1ee90fd17d7453420496305b0e1d59d))
* adding shared folder to npm build ([724cb5b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/724cb5bb5ce4358bf6529c8d78a74df903c4e7f3))
* address CodeRabbit review comments ([ab50c5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ab50c5c1a87ba04c4a8d4ceee432d073fa9e9379))
* Address coderabbitai feedback ([e5a05d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e5a05d98651aa9c3f70871d130eaac489fe35f40))
* address notification review feedback ([602e6ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/602e6ad4acba612a7ea66fb3bc7485054f5675ee))
* Address project sorting feedback ([02a2967](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02a296739d6d8f0bdda0254c2b4f2ee030acc4c2))
* **agent:** improve branch name and URL parsing ([5045417](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50454175c98b03afc6c2c154ed272bb0819130e4))
* **agent:** read the model catalog's own shape, not a wrapper ([#1159](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1159)) ([25ddd76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25ddd76820b5147a46d5b08d53f5d1f31e14d35a))
* align prism plugin name and id with manifest.json ([ca8fd0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca8fd0ee235b6a3210157bd0d9af83024d4a2248))
* **anonymisation:** exclure du scan GLiNER les variantes supprimées dans l'interface ([41c816d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41c816dbe7c78f0205098f94afab1131798705c5))
* **anonymisation:** le compteur des codes société ne saute plus de numéro ([64d41db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64d41dba406b3af3c4d80105774a893ce147bb68))
* **anonymisation:** ne jamais réattribuer un code fusionné, purger ses lignes SQLite ([0d8cc50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d8cc5013ecb07e01598ab1313f721c41d19b5a6))
* **anonymisation:** reconnaître toutes les civilités en comparant les noms ([a48e54c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a48e54cc7f771005320767a4a937fa16a2bc88ff))
* **anonymisation:** une seule règle de tri des personnes détectées par GLiNER ([a271ea7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a271ea7e289862255b7a9290e3ac056656be916d))
* **anonymisation:** une seule règle de tri des sociétés, forme sociale prioritaire ([eaaea12](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eaaea1250ed1aae2a0a139bc531fd3aba86137aa))
* **anonymizer:** restore codes on text shown to the user ([83f6aa6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/83f6aa66c65fa65b44d198d7a7b54307802e2c84))
* API would be stringified twice. That is now fixed. ([babe96e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/babe96eedd4c2c55cfc0a784da9d6072df324c5e))
* **App:** wrap session handlers in useCallback to avoid warnings on depth ([53c1af3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53c1af33fa1cbcc784e43891592e822316ca47b4))
* **auth:** render the message of a structured error envelope ([#1425](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1425)) ([f24fa19](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f24fa191504fc0bade5e2607b79249738aa198e5)), closes [#1300](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1300)
* **auth:** stop token refreshes and language changes from remounting the app ([#1408](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1408)) ([dc7cb6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dc7cb6c6dcd22988f3241e10303298046ead351e)), closes [#1269](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1269)
* **bibliothèque:** ouvrir un skill dans la visionneuse sans « fichier disparu » ([15b1ae2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15b1ae2d68cd86d58390aadf35885d84d8e8a850))
* bump @openai/codex-sdk to ^0.144.0 to support newer Codex models ([#1001](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1001)) ([038d960](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/038d960c75b547f111751a39f28689ac66fca76d))
* bump codex sdk to latest version ([658421c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/658421c1c44ec4eb58b69ec7b1844a9fba11a3f3))
* change agent mode for platform ([1f4cd16](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f4cd16b89814b15617130b3e6894477735091c2))
* change claude login order and command ([53224e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53224e47b6e0e47688426d5b7d711d5e3e03283e))
* change codex login for platform mode ([b066ec4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b066ec4c0114f1ff333a83848794bc38087a2ccb))
* change SW cache mechanism ([17d6ec5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17d6ec54af18d333c8b04d2ffc64793e688d996e))
* changes provider logos to svg for fast load ([7bed675](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7bed675ad5fd1ecf7912d1a04afe9db5b1032823))
* **chat:** défilement sans sauts sur Safari iOS ([b8484b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8484b7c3bc1df0922ad551a73356fab40dfce63))
* **chat:** Enter that confirms an IME candidate must not send on Safari ([#1332](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1332)) ([fd424f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd424f3fcd739371daeb6b173167e61f95270670))
* **chat:** finalize terminal lifecycle to prevent stuck processing/thinking UI ([#483](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/483)) ([0590c5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0590c5c178f4791e2b039d525ecca4d220c3dcae))
* **chat:** keep a queued message waiting while background work runs ([#1434](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1434)) ([80dd5c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80dd5c299e6f33c1a8b52761c00d418e6bfadfe7)), closes [#1334](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1334)
* **chat:** keep an option label containing ", " as one answer ([#1249](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1249)) ([61af329](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/61af3295441581ecc7be70579af95fc046931a68))
* **chat:** laisser Safari 27 ancrer le défilement lui-même ([cc35516](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc355162d0e2bd2e8147d67f7f4239e4bdde6557))
* **chat:** make in-chat file references land where they point ([#1256](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1256)) ([580be52](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/580be52dacd3538f1b0ec6fee56aa02d793cd21a))
* **chat:** prevent chat interface crash on malformed AskUserQuestion payload ([#920](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/920)) ([ed4ae31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed4ae3114aafc1d4ecb0b621eaf9d3b26dbca5b1))
* **chat:** prevent double send on mobile by removing redundant submit handlers ([#719](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/719)) ([dbc41dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dbc41dc91dbf1fb54f92f5536d64646b4e924f31))
* **chat:** prevent normalizeInlineCodeFences from breaking adjacent fenced code blocks ([#903](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/903)) ([4712431](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4712431be81718dfb559ef43d7d7d5315bf4e01a))
* **chat:** re-anchor initial scroll across lazy content reflow ([33a4e72](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33a4e72ca4f84df60aadfc4ff3f3467d6f5ae948))
* **chat:** refetch the @ file list each time the dropdown opens ([#1411](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1411)) ([fce5c2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fce5c2e73f9d29d0afca5a490dfaf827f9bdbba7)), closes [#1367](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1367) [#1367](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1367)
* **chat:** remontée sans sauts ni trous sur iPhone, ouverture au dernier message ([31a920c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31a920cb1518b6a45c8baa5e03079592eeffee88))
* **chat:** render LaTeX \(…\) and \[…\] math in assistant messages ([#1385](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1385)) ([de0908b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de0908b079cfe9bf07a0247211dcf144cc850e4c)), closes [#1123](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1123)
* **chat:** send a new chat's first message to one session only ([#1420](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1420)) ([bb81d0b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bb81d0b039b9e13fca49cda4f495c6736f79779f)), closes [#1306](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1306)
* **chat:** show what a Bash command changed under its command row ([#1483](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1483)) ([d392d9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d392d9eba24f82f60a3e08946ed036d65a263e3c)), closes [#1455](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1455) [#1455](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1455)
* **chat:** show when the chat connection is lost ([#1485](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1485)) ([d4dd34d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d4dd34da1fcab568afefc257e40c14771f076322)), closes [#582](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/582)
* **chat:** sort messages appropriately ([123ae31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/123ae310207fe5969c3b313f62b9dee27e5d7489))
* **chat:** stop lazy transcript rows flickering at the band edge ([#1421](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1421)) ([6c8e8be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c8e8be7f0e9610f47c5a341107d111204ead02e)), closes [#1357](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1357)
* **chat:** Tab completes a slash command instead of running it ([#1380](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1380)) ([eef9791](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eef9791ea34d69c8f88121f52162755fcbe78ee5))
* check CLAUDE_CODE_OAUTH_TOKEN in checkCredentials() ([#979](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/979)) ([75ff8a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/75ff8a5dcd0d63dced4c662bbf9433d7515d09da))
* **citations:** au plus 3 citations par document, une phrase au plus par citation ([3fbf40c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3fbf40c0a0d6aabc91de2bb35ec60a0611156363))
* **citations:** réponse Codex affichée une seule fois avec ses sources ([a8e46f6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8e46f6e200798c095d7b884714630765536155f))
* **citations:** une seule réponse finale, sans message intermédiaire ([c8f49d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c8f49d93180d1e8abdaa9255aea00d859443412e))
* claude auth changes and adding copy on mobile ([a41d2c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a41d2c713e87d56f23d5884585b4bb43c43a250a))
* claude code login issues ([#375](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/375)) ([c1e025b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1e025b6658e9d3bcc1c6bc03b1766e7e94d572f))
* **claude-sync:** skip subagent transcripts to prevent main session corruption ([#854](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/854)) ([a12ca8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a12ca8eed373ef56cd37fbdd097845eaab34dee9))
* **claude:** correct project encoded path ([#451](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/451)) ([9c0e864](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c0e864532dcc5ce7ee890d3b4db722872db2b54)), closes [#447](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/447)
* **claude:** hold the CLI open for backgrounded agents and workflows ([#1291](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1291)) ([208c715](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/208c71560278f7f9607847c0595803a683de2864)), closes [#1113](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1113) [#1268](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1268)
* **claude:** ignore <synthetic> model placeholder when resolving session model ([#1207](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1207)) ([7b52e3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b52e3ce1c8f0069f3f501bf56ad73b55f9bc7da))
* **claude:** move model usage log to result message only ([#454](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/454)) ([506d431](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/506d43144b3ec3155c3e589e7e803862c4a8f83a))
* **claude:** remove dead CLAUDE_CODE_STREAM_CLOSE_TIMEOUT workaround ([#1115](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1115)) ([ef3f798](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef3f7980db15c89761c3a1aad8b608fff33789ad))
* **claude:** show session titles instead of prompts in the sidebar ([#1258](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1258)) ([7704a90](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7704a90523ec6fb9514b2d251db1b18046517f2e))
* **claude:** stop a held run's background tasks before a new turn takes over ([#1395](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1395)) ([b9d3d12](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9d3d1299ae946c11e75d06db7409e9e4d402e49)), closes [#884](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/884)
* cleanup settings ([98c8b14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98c8b14b4feacf085ce9f3cd87760d8ca9ce37b3))
* **code-editor:** confirm before discarding unsaved changes ([#1409](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1409)) ([05b6306](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05b6306015bcaa1fd7f583b00a458f78082d1655)), closes [#870](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/870)
* codeql user value provided path validation ([aaa14b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aaa14b9fc0b9b51c4fb9d1dba40fada7cbbe0356))
* codex subagents should not appear in the sidebar ([283b558](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/283b5586d2a6704d93ab7d0627ee947f8fef9809))
* **codex-history:** prevent AGENTS.md/internal prompt leakage when reloading Codex sessions ([#488](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/488)) ([64a96b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/64a96b24f853acb802f700810b302f0f5cf00898))
* **codex:** autoriser d'office les outils piecemaker et legifrance déclarés dans le dossier ([925bfe4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/925bfe4cd6f41a9ed0b7a41f7add510b1d905b21))
* **codex:** restore user prompts from canonical typed rollout rows ([#1277](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1277)) ([5ce8ed4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ce8ed4537eb71397885a8a180e1d5090aa3bc2d))
* **codex:** support image-only prompts ([#1346](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1346)) ([a6d50c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a6d50c84ca5f16872c4166fc4772af2dc8687e6b))
* correct notification session id ([881e72d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/881e72d4a00ec9c1a5e1ae4799bffa900f27c1f8))
* correct spelling of "claude code" and update license to GPL-3.0 ([216932e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/216932e7f9c7bf8cd9bc8b3b53a9d218ff0629a4))
* corrupted binary downloads ([#634](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/634)) ([e61f8a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e61f8a543d63fe7c24a04b3d2186085a06dcbcdb))
* create one unified function for frontend session processing ([677d330](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/677d330981ef29a856f09e62b9f69bac0fa580d4))
* **cursor:** stop reporting fresh logins as "Command timeout" ([#1494](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1494)) ([272a108](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/272a10884a5a11e30667888318439b324895549b)), closes [#551](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/551) [#551](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/551)
* **deps:** resynchroniser package-lock.json pour npm ci (encoding, iconv-lite) ([69eb934](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/69eb9345007335dbe85d03f1b7433f32d6d5c4e2))
* **desktop:** keep the app view sized to the window after maximize ([#1405](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1405)) ([4cd470f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4cd470fac4d011dacab2a564272a0f72927396dc)), closes [#1194](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1194)
* detect Claude auth from settings env ([#527](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/527)) ([95bcee0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/95bcee0ec459f186d52aeffe100ac1a024e92909))
* do not show model description in chat view ([d638a89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d638a8982c7f75b08fc7f65f01d6d54989c790d1))
* **docx:** carte du nouveau commentaire alignée sur la ligne quand le zoom n'est pas à 100 % ([da9c499](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/da9c49972b2d7867f3d8b4a1a9c16e9584b5c291))
* **docx:** commentaires — barre réduite, scroll gardé au zoom, fond clair, auteur ([0a43684](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a43684a8d3cb03468db234d2bee579e86ad63b9))
* **docx:** plan de la visionneuse ouvert sans animation de glissement ([9c8ba82](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c8ba8240984ef805f39a1f367724c28f990e9f7))
* **docx:** position de lecture conservée après le zoom à l'ouverture des commentaires ([b668c85](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b668c851b3ffd1216c03755895cad36e96b10ab9))
* don't recurse into system directories when building file trees ([#1074](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1074)) ([753a8c0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/753a8c0422685bafd4e878c44726f727357a3fb5))
* don't stream response to another session ([b3c6e95](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3c6e95971dcc5c5d74c2d832b135c289a9ce927))
* **dossier:** container query placée en fin de feuille pour primer sur les règles de base ([faf80a7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/faf80a73dfaf622a963fa94d866c969d0be957a9))
* **dossier:** derive procedural position codes from stored data ([fd69aee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd69aeef508fcf6a6d447adaa94e9e006d874d57))
* **dossier:** isolate link removal and open edits in viewer ([e71c413](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e71c413742fdb1fcee469aa0421bcb3438833f3b))
* **dossier:** largeur fixe du volet, seule la barre du haut défile horizontalement ([6078ddb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6078ddb7db4432fa283bd4b123b0cff1c1edb759))
* **dossier:** mergeScan applique les renameNode des codes fusionnés ([34ef4eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/34ef4eb6c59ad0eed51fb6f86ac3182fcab664c5))
* **dossier:** parties empilées quand le volet est étroit (container query) ([40c0d8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40c0d8e5d21bb7676276535c5af05b9de11e2acf))
* **dossier:** preserve variants during inline editing ([eef8d47](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eef8d479101fa36bbc03c2f654eca5828c0bdb51))
* **dossier:** remove profile back and search controls ([88a66b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88a66b9c6a9f65d166053f042a8a3a3e8ce92b55))
* **dossier:** resolve registry legal forms from Insee codes ([e9829f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9829f3c1d0f9e3107f1c378cc843e0979256c65))
* **dossier:** synchronize positions with anonymised party codes ([27b5dd7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27b5dd7cce81e7008fdd316178c5115bc26aceac))
* editor toolbar mobile visibility ([374fe35](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/374fe35915f6bb744c49877d210e1bf200d1a0dd))
* **editor:** syntax highlighting for .mts, .cts, .mjs and .cjs ([#1223](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1223)) ([aa2755b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aa2755b852965b27e764f42120062966f9916502))
* encode Windows paths correctly in addProjectManually ([36094fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36094fb73f241557a51f63c2868f4d989d0a0c08))
* enforce WORKSPACES_ROOT in folder browser and folder creation ([bbb51db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bbb51dbf99055de79a39f52dcfe394a4efbdf8d4))
* Enhance project sorting in sidebar ([ad0bcba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad0bcba11772ab2457cffb909aeefb59dfa8cbe4))
* enhance regex to correctly parse wrapper file paths for claude.exe ([#741](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/741)) ([beb0a50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/beb0a50413beddfb16f6b49103e1b6b80567cb90))
* file tree concurrency ([#828](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/828)) ([ebb0e59](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ebb0e59e8023c0a8040d168a5adffb7102e80561))
* filter VCS directories from file autocomplete ([66e85fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66e85fb2c154e81b3b06c91080ba491815c31516)), closes [#290](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/290)
* fix image viewer return 401 error ([b2c1600](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b2c16002e49056a154ff6c67ac342d686705f870))
* fix the violation by moving useState to the top ([a39a5fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a39a5fdd97cbeea21052ca82b92ca2d52c755ebe))
* fixing claude and cursor login defaulting to the previously opened shell ([6bf3696](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6bf36969910350e4292c3e36ffd77a0c8984cedf))
* fixing deprecated apple-mobile-web-app-capable ([a8c141c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8c141cb8ec289e772052374105ab1e6573e564e))
* fixing the default port for shell on vite config ([02c13b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02c13b0794e632049a2feb0ca77e63090ab65819))
* folder browser navigation issues ([07f89e5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07f89e5240d5d1c09383442c524c253526e7a20e))
* force newer node-gyp dependency ([2e75676](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e75676b58debd58d509f70b6c977af9b7d1d26d))
* get codex sessions in windows; improve message counting logic; fix session navigation in ChatInterface ([9efe433](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9efe433d99215838f6bbe9f796959c0066121f72))
* **git:** prevent shell injection in git routes ([86c33c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/86c33c1c0cb34176725a38f46960213714fc3e04))
* handle EEXIST race and prevent data loss on clone ([5782865](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57828653bf0d3a47aaf9243b4895397276b98b76))
* handleSubmit useCalback add thinkingMode to dependencies ([cf0f60b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf0f60bc48fa334c38607c87995d070e2b914801))
* harden docker cloudcli install ([123d244](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/123d244a5143c3954d2f1c54240a5e683ca74a4e))
* hide session badge and icon on hover to show action buttons ([515ad3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/515ad3b3369a74db01cd0893cce2b88b56f27115))
* **i18n:** add missing delete-dialog archive keys to all locales ([#1162](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1162)) ([1c61dc3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c61dc302ed556b5455255e6e1726eb2ab12e853))
* **i18n:** add missing sidebar message keys to all locales ([#896](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/896)) ([7ca3556](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ca355651f0a805965bc27af3d75def626c5fb96))
* improve chat view and resolve bandwidth issue ([#1153](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1153)) ([0a2ad34](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a2ad34365b7f01dcd01b87fe3f856844c0dc531))
* improve error handling and response structure in MCP CLI routes for codex ([4c40a33](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c40a332557203860556abb70b0030a956eb7e3e))
* improve i18n translation strings based on code review ([73375d7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73375d76536436821a13128443ac54257630ef2f))
* include Claude cache tokens in usage ([ed9cdf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed9cdf01145fa0d063580bb76d30cfa7ee67af86))
* initial commit error ([544c724](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/544c72434a951fcafa5e6eceda92feb67d9d8ea7))
* introduce fallback for update build failures ([0d51774](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d5177491215c1c2a53ad23a30f7deec8de2e1af))
* iOS PWA status bar overlap issue on mobile devices ([975e4b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/975e4b04a6d2db7b2b80b142a97be035561428c8))
* iOS scrolling main chat area ([3969135](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3969135bd427fbf48f29bb3dbfedb47791ca78dc))
* keep editor toolbar in view on long unwrapped lines ([beae8c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/beae8c6513daa7518b9de40d8bfde3bf08e7bc87))
* keep running-session polling active ([39b0473](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/39b0473e38201c29ff1e5388946452d2eed44527))
* **legifrance:** annoter les outils MCP pour que Codex ne les refuse plus ([17a596d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17a596d44ea6383c5fb66a5fbc624cc56fa1cbba))
* **library:** ne pas injecter les instructions de la bibliothèque dans une commande slash ([e3c39a8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3c39a82f7c6ad6433fd1cf09c94d4ca4e491a04))
* **library:** ne plus joindre d'instructions aux messages ([d29c81f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d29c81f2e9b49c7b6f01743bbad6af6ec37f89bc))
* load claude models directly from provider ([cdcac18](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cdcac182d458a24908777568979c8e756f94428c))
* localize delete confirmation modal strings ([8cb34a7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8cb34a73b5755cf2693d99974029a1443424d938))
* **macos:** fix node-pty posix_spawnp error with postinstall script ([#347](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/347)) ([38a593c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38a593c97fdb2bb7f051e09e8e99c16035448655)), closes [#284](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/284)
* making code block render properly in light mode. ([a2eb2c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2eb2c4bea00753e9d290ea4f555b18477d257e3))
* match tabular review button styling ([071760d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/071760d7d27b9a6cd4aa6c696edf7522dcbda095))
* migrate PlanDisplay raw params from native details to Collapsible primitive ([fc3504e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc3504eaed8ca7ed9214838d148ea385b8352c31))
* migrations for new sqlite schema ([0753c04](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0753c047837dab17b86ae4453027e30b465870f8))
* missing translation label ([855e22f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/855e22f9176a71daa51de716370af7f19d55bfb4))
* **mistral:** stop replaying the past conversation on resume, add Mistral Large 4 ([01ce369](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/01ce369ec46a088883bb1ba7f76fe06119ad9aef))
* **mobile:** la fiche d'une entité identifiée s'ouvre en plein écran sur téléphone ([5ff6c0a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ff6c0a0eb2f74e32ea4babfa6fe6e2593c9572f))
* **mobile:** onglets sur la ligne du titre, badge des commandes entier ([8f96e48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f96e48b4f5878c572ea1dcde69bd33309ac5d64))
* **mobile:** onglets, scan, Analyse Tabulaire et barre de chat sur téléphone ([c35d287](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c35d2870050a8609d64c61eae3c04edf45ca5ade))
* move safeJsonParse function to utils.js ([b707282](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b70728254b182e028e736a785c030215e3df5f9e))
* navigate to the correct session ID when updating session state ([ba70ad8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba70ad8e81443916224f9808c50cd29bf283c4e1))
* no-session-persistence removal ([55caaf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/55caaf060c5b5182a471a6b38e57d666cb617389))
* normalize file path handling and improve scroll position restoration in ChatInterface ([0050331](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/005033136b86123182b4c8dde0a350c5bcb75471))
* normalize project session payloads ([d0adddb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0adddbbdafecfd5713a8ac5b95c87a8f7fc54f8))
* npm release it and README ([d27062e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d27062ed2927d048195b88fa5bf54dc520bba49c))
* npm release-it and README ([125a293](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/125a293f2a9315e1e60cc8805fa4d007fee7f7d7))
* numerous bugs ([#528](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/528)) ([a77f213](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a77f213dd5d0b2538dea091ab8da6e55d2002f2f))
* **onglets:** un nouveau clic sur l'icône d'un volet ouvert le referme ([4e7f07c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e7f07c38ca78e6ac5af4003759b8cce7482cc6a))
* **opencode:** bind watcher sessions to app rows early ([5b9adbb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5b9adbbdee8561439a27ad90744388225823427b))
* **opencode:** compose the provider prefix into session model ids ([#1333](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1333)) ([544baff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/544baffe3c02106abb443f5c5f0b2b3d2bdc7b6b))
* **opencode:** hide child sessions ([#1344](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1344)) ([ed3f0bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed3f0bfc0a45ee0b3aaddfd04de241c29335ff42))
* **opencode:** list OpenCode Go models with reasoning variants ([#1265](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1265)) ([b7320c9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7320c91d197ef64d505312797cd5f7b21f5d705)), closes [#840](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/840)
* **opencode:** pass workspace dir explicitly ([416a737](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/416a737d76e654d2fc649206c2b921a7db150775))
* parse serialized JSON content in subagent Task results ([29b80b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29b80b1905987093dc7ffb7b26b1f55f0183e7d5))
* **parties:** « Aucune » et « Tiers » ne font qu'un dans l'éditeur de profil ([66d51eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66d51eb5a52dc0f8d86006eb9a80b296d740fce5))
* **parties:** retirer la désignation de partie rend un pseudonyme neutre ([5d585e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d585e3ea4f6d416817af3fa1db3c7ac51dafbc3))
* **parties:** retirer la partie cliente/adverse efface aussi sa position ([fa345d0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa345d05e757d913b740d7c77ebb3419cd57856f))
* pass model parameter to Claude and Codex SDKs ([60c8bda](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/60c8bda7552021541d6147c4fea85b73c6a30cf6))
* pass pathToClaudeCodeExecutable to SDK when CLAUDE_CLI_PATH is set ([4c106a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c106a5083d90989bbeedaefdbb68f5b3fa6fd58)), closes [#468](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/468)
* path improvement of projects added via config. ([8186c40](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8186c4039f9a2db23e31e1c306fe66fca83dd774))
* **piecemaker-dossier:** afficher le volet tiers en pleine largeur sur mobile ([e0e9da6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0e9da63b31161d6018c43fdf9038a3087ed4010))
* **piecemaker-dossier:** contraindre le header mobile sur deux lignes ([ce7648b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce7648b5e70bf71e9919faf9a5817989cc36173c))
* **piecemaker-library:** l'onglet Découvrir s'ouvre aussitôt avec un spinner ([9ad3d0c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9ad3d0c33447b9db1d17c772e25561ba40d5dc27))
* **piecemaker-tampon:** adapte le panneau des pièces ([8663320](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8663320970d5cfcc5512668a3877750756f839d8))
* **piecemaker-tampon:** aligne le dossier et le tampon ([ac76045](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ac76045d1e2d0430740b264cfa5ada02219fa00a))
* **piecemaker-tampon:** améliore thème et débordements ([6485313](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6485313660559e52549829ad72cc14acfd8d04e3))
* **piecemaker-tampon:** conserve le défilement des listes ([a9a33c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a9a33c8b8bb0150453d34802ca141da6a5b4ab0a))
* **piecemaker-tampon:** contraste des pièces sélectionnées ([9496ee0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9496ee0b25defce6231a6dbd92de685ff651bd29))
* **piecemaker-tampon:** étend la pile et ajuste l’icône ([2aa03df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aa03dfb8311cada8b87cd0e49ce6295c4da3d1b))
* **piecemaker-tampon:** étire les listes du panneau ([422266a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/422266a7bd8738e868f608153d48cfedff87c36f))
* **piecemaker:** align resize hit areas with card borders ([712b99c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/712b99c6c0bfe7a0ac5b9450ec7094a6b2182c1e))
* **piecemaker:** allow independent workspace card widths ([55838df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/55838dfff9a1655f6727b8cb8c56b30d864b8450))
* **piecemaker:** bibliothèque lisible en mode sombre ([6837c74](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6837c74de09a788faa7ab9ac1e906fe0df381f11))
* **piecemaker:** bouton Tamponner en noir selon le design ([1985eac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1985eac17b203c8f4b2a0f0eabb6bc77964033e9))
* **piecemaker:** colonnes alignées dans les sous-dossiers de la carte Fichiers ([80ad769](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80ad7694ea9af7844fd3c1fb3a0dbc4e8f3c572f))
* **piecemaker:** consignes partagées importées par CLAUDE.md seul ([dbbdd3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dbbdd3c444b81b54113b4ffc3555bfc420a8d45d))
* **piecemaker:** dedicate a full column to the document viewer ([af75c9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/af75c9e8a9b4add02f958675a317e3fe8c3f39e1))
* **piecemaker:** distinguish registry legal forms from names ([55ab9ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/55ab9ce454e5f283ac71d722bf4382cb3e1f1e5d))
* **piecemaker:** icônes des onglets plugin visibles dans le menu de débordement ([f061f20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f061f2078d9c52a085a65fc7d4c2a43ee65ce302))
* **piecemaker:** isoler le thème du terminal et confirmer les modifications perdues en card ([a0cbf57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0cbf57c59395479545ee47a486f3dbf041c8cf7))
* **piecemaker:** keep resizing cards anchored to the right ([832110c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/832110ca0f8ffb8ffb0770eb0985ba4235b8f836))
* **piecemaker:** le MCP navigateur ne relance plus l'app de bureau ([d3c87a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3c87a39311e5555af3cf30cd27db22d4b0e4562))
* **piecemaker:** liens de fichiers du chat vérifiés avant affichage ([5227e0f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5227e0f95943e6f213c1286229bc21ae3a19123e))
* **piecemaker:** page Word ajustée à la largeur, plan et commentaires en volets ([d242987](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d242987767c411bcdce3f548aa61be586c3ba940))
* **piecemaker:** plugins arrêtés avec le serveur de dev, interface vue sur Vite seulement ([f8290a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8290a5310f609a52c568822fd13a9ec33b0a1c8))
* **piecemaker:** questions proposées affichées en entier, sur plusieurs lignes au besoin ([a5e7e36](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a5e7e360c18a3ff4bf22389dc28d0a821146df60))
* **piecemaker:** resize workspace tools by columns and rows ([89c4d53](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89c4d538efba986b9d026f8cb90793f3b240bee4))
* **piecemaker:** restore original workspace tab styling ([aee02b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aee02b5ba5ec262e8904bb3b4bc8b96386bcbdad))
* plugin svg icon sanitization ([#817](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/817)) ([d9e9df1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d9e9df183f462c88c3b60975eb8254faa9168717))
* precise Claude SDK denial message detection in deriveToolStatus ([09dcea0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09dcea05fbc8c208d931aa1f08618f0e8087392f))
* preserve pending permission requests across WebSocket reconnections ([#462](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/462)) ([4ee88f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ee88f0eb0c648b54b05f006c6796fb7b09b0fae))
* preserve WebSocket frame type in plugin proxy ([#594](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/594)) ([36b860e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/36b860e322454df62ebf5309018590b596e6b913)), closes [CoderLuii/HolyClaude#11](https://github.com/CoderLuii/HolyClaude/issues/11)
* prevent codex spawn error when codex CLI is not installed ([dab089b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dab089b29f2e6bbabe961744e4e6bee1426fa175))
* Prevent race condition in user registration ([23e5f7a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23e5f7ac2daed918aca8c054c7b53e2a7ef941ae))
* prevent React 18 batching from losing messages during session sync ([#461](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/461)) ([688d734](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/688d73477a50773e43c85addc96212aa6290aea5))
* prevent split on undefined（[#491](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/491)） ([#563](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/563)) ([b54cdf8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b54cdf8168fc224e9907796e4229ae8ed34e6885))
* preview video on new tab ([#933](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/933)) ([2ebe64f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ebe64f21874f45f6c8747310be874ae7342c61c))
* protect LaTeX formulas when unescaping JSONL escape sequences ([a100aa5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a100aa598cc3e44097b75bae50062bc23772b6a9))
* **providers:** strip ANSI escapes from OpenCode and Cursor stderr ([#1303](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1303)) ([f362080](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f36208036efd5aef8dbfd92d3f0db18986f45530))
* pwa mode and mobile safe area padding ([07f1d9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07f1d9a4a8dbb9770535e415de8230f6ec309061))
* recognize claude auth token env ([#818](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/818)) ([43c33d5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/43c33d5cb1b41835dfe3bccd450c5a9c2441509b))
* recover background-agent results and status, read-only temp browsing, clone-token redaction ([#1347](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1347)) ([557109a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/557109a2e98e833ad9cb6659ec89e97ccacdd024))
* recover pending permission requests ([56b2e14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56b2e1405967c50301d0c773567349763edc8560))
* redact websocket auth token in logs ([#827](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/827)) ([14ddbc7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/14ddbc7c57a01da9fb65fd87d8588532b11833fa))
* reduce size of permission mode button tap target and provider selector on  mobile ([457ca0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/457ca0daabcaa8397f4375ee8aa2671336b648ff))
* refine token usage reporting ([#807](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/807)) ([38bf21d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38bf21ddf554ed28676d86b5221c25adf6f07afd))
* refresh Claude auth status after login flow ([#617](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/617)) ([1e125f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e125f3db5248399cd50dc3d40b1f8f44cf7ccb6))
* release it script ([dcea8a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dcea8a329c7d68437e1e72c8c766cf33c74637e9))
* **release:** expose npm publish failures ([#1271](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1271)) ([46973fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46973fc962e63ed31983689e50fe75f921745cda))
* **remote:** précise le compte Tailscale attendu pour le lien de consentement ([4c2d5f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c2d5f54a389217b4c6413c7680612a954374940))
* **remote:** publication en attente de consentement reconnue comme celle de PieceMaker ([137a7f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/137a7f9bbeec07abe00ba9581c8758d81e531e72))
* remove /exit command from claude login flow during onboarding ([#552](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/552)) ([4de8b78](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4de8b78c6db5d8c2c402afce0f0b4cc16d5b6496))
* remove node_env from electron ([f2a95d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2a95d64982c3372abfb9ff144244c2383476bd3))
* remove obsolete semantic helper release jobs ([1e16f1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e16f1f0854e347aa333434638d64f2b167d9a9d))
* remove provider specific token usage calculator ([2abb456](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2abb45636b5e1109733cfa58c8ab92fd4c812165))
* remove regex for tool permission extraction ([3f66179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f66179e72852dc4c259f3148034cec8c5023be0))
* remove thinking mode ([#835](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/835)) ([2149b87](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2149b8776b7ebfec0eace413f4fc527ccb2324c0))
* replace getDatabase with better-sqlite3 db in getGithubTokenById ([#501](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/501)) ([cb4fd79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb4fd795c938b1cc86d47f401973bfccdd68fdee))
* replace HOME env variable with os.homedir() to support windows ([b315360](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b315360f8a1e78f9cdcf7c8540c7cb99b2905326))
* resolve @/ path aliases so the server test suite can load ([#1084](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1084)) ([74d3f8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74d3f8ffff6f315d2f2ceb240512aeb2d8b40464))
* resolve duplicate key issue when rendering model options ([#520](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/520)) ([9bceab9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bceab9e1a6e063b0b4f934ed2d9f854fcc9c6a4))
* resolve issue with redirecting to original session after response completion ([ddb26c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ddb26c76526881ef623d18013e47a854c4b1ec30))
* resolve mobile shell issues ([#923](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/923)) ([b6cf333](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6cf33308da996f8169580a4b5b74e3c5f38e447))
* resolve React errors and localStorage quota issues ([9cf0173](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9cf0173bc9d074f2ae087d4a3ae9e9c568105dd0))
* resolve session provider on backend reads ([9fb2d91](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9fb2d91b26bef9579337d953a29718802c466fed))
* **sandbox:** prevent server SIGHUP on sbx exec exit ([#792](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/792)) ([f4a1614](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f4a1614a0a4ab4b65e8368d5e4221f015cb7555d)), closes [#791](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/791)
* **sandbox:** use backgrounded sbx run to keep sandbox  alive ([9b11c03](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b11c034d9a19710a23b56c62dcf07c21a17bd97))
* **scan:** ask GLiNER for the remaining PII labels ([2b7f2b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b7f2b5edf0911d4fafc68c821da811353bede42))
* **scan:** date a piece from its dating formula, never from a purchase ([30c00a8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/30c00a880e270cda782e24e3e5d88f5270ec5fec))
* **scan:** detect the birth date with GLiNER ([c7ee1e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c7ee1e6cd695309b817fdad32a82d609e3a479e2))
* **scan:** give a longer company name its own code ([25fbd69](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25fbd693d1948b6d4d28e9c92cabcc43248e4dce))
* **scan:** keep a plain date next to the five official ones ([f8cfb58](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8cfb587c6b2e618cecab961a4c084ca703ec758))
* **scan:** keep every city, postal code, region and country readable ([bf196d5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf196d5a75fe133f4ca76e3279a57a539deeedde))
* **scan:** mask passwords, secrets and access tokens found in evidence ([e069667](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e069667f1ee50b9410546c4e967c522012b23426))
* **scan:** request every GLiNER date label ([a908db8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a908db8837c8657df7fe0b465f524425052de95c))
* **scan:** store case dates for the chronology without masking them ([d813e4c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d813e4cbffdb443095701e8efd5e5e743a7aa73a))
* **scheduled-messages:** interrupt a busy run instead of failing to send ([#1239](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1239)) ([c1be241](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1be241bc41586478f3d15f4dc6a5a6399d40aa1))
* **search:** match Claude transcripts by provider_session_id ([#1078](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1078)) ([9507694](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/95076941533dc14f04d83917e1e7c04229e664c1))
* **security:** disable executable gray-matter frontmatter in commands ([b9c902b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9c902b016f411a942c8707dd07d32b60bad087c))
* **server:** change default PORT from 3000 to 3001 ([42a8074](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42a80748aff38a00f6d56f5b2f5f2acc5355f402))
* session reconnect catch-up, always-on input, frozen session recovery ([#524](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/524)) ([4d8fb6e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d8fb6e30aa03d7cdb92bd62b7709422f9d08e32))
* **sessions:** canonicalize sidebar ids and timestamps ([3bbb42c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3bbb42c23324c3cbb5587f2bcab09b1dc23086a8))
* **sessions:** keep an archived session archived across a rescan ([#1220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1220)) ([bfe7c49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfe7c495792b21f027f057f555c39e2edb24d095))
* **sessions:** show the Claude branch a resume will replay ([#1148](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1148)) ([#1378](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1378)) ([d1b0933](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1b093303755236d48a3bd2402e24862413c39ef))
* settings api calls that would fail. ([f91f9f7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f91f9f702dbd9dfc807b96e7b21c18b52df77ba0))
* **settings:** warn when an api key is bypassing the claude subscription login ([#1375](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1375)) ([c6468e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6468e1311057cff3fb879dbad6376429f4338ed))
* **shell:** disconnect and restart buttons ([#831](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/831)) ([ef2fd48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef2fd48b46452d4b9e2bf1f5e3c30fafe19f27f2))
* **shell:** make the shell tab follow the light/dark theme ([#1428](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1428)) ([6828313](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6828313154523b5de9e2d37227189319f9281c04)), closes [#1335](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1335) [#1335](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1335)
* **shell:** prioritize user npm binaries ([#913](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/913)) ([4a503b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a503b1dc87ff58821670c8bfb1d8a8c1dab2bcf))
* **shell:** use correct session id ([89f0524](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89f05247eddec4fe53bd1616c6a5563e3ae2427a))
* show Claude tool result errors ([bb8db58](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bb8db5815c2d20ee4fbfa02d14c886a56ef352e0))
* **sidebar:** align session status controls across layouts ([1b336e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1b336e9aa9d2cccf0676d852815d9ba613ac04d2))
* **sidebar:** display only folder name instead of full path in project list ([7fd63d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7fd63d83ac536d27f6b20fdfb1bbb0a0ca7b2d9b))
* **sidebar:** keep session rename input visible while editing ([#781](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/781)) ([951f587](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/951f58751c152fbbb3f8b3ce3c814c06c061de18))
* **sidebar:** let Running collapse project groups ([#1166](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1166)) ([7090a5d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7090a5dbfdee7f0fae5fb17232300148c1963b94))
* **Sidebar:** The undefined setShowSuggestions method has been removed. ([c875907](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c875907f55b1382061841bacab009658c5ac57f5))
* simplify project wizard labels for clarity ([ede56ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ede56ad81bc081f6022e1919b42dd49951e04255))
* **skills:** a plugin that ships commands keeps its skills too ([#1274](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1274)) ([b6083e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6083e0bc84ea5d8063191a057c52b0f4b0088c9)), closes [#1273](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1273)
* slash command suggestions trigger at any / in input, not only at start ([#843](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/843)) ([f7c0024](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7c0024fe15057ad049c71e15e88adb482a4497f))
* slash commands with arguments bypass command execution ([#392](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/392)) ([597e9c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/597e9c54b76e7c6cd1947299c668c78d24019cab))
* small mobile respnosive fixes ([25820ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25820ed995c1b813b1f9ed073097b08eb1d902ec))
* small mobile respnosive fixes ([c471b5d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c471b5d3fa6ce1968adb4cf87a15ac0e18febd20))
* small rebrand fixes ([c55e996](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c55e996f3a114cd556883e25022838b1f1a639f9))
* switch login mechanism for claude code ([477bc40](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/477bc404b092a1920f14cb9e2da10a2043efd5c4))
* **tabular-review:** bouton « Nouvelle analyse » à la place de « Nouveau tableau » ([b2060ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b2060cabbabb1281863683ca77c6f6dc483f48fc))
* **tabular-review:** bouton « Nouvelle recherche » en noir ([74fe458](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74fe458755f0a6fcda6eb99581de84af68bdc7da))
* **tabular-review:** bouton Relancer toujours présent dans la barre du bas ([c18a7f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c18a7f1ec36273b04c83755741f20f69a85fa6ea))
* **tabular-review:** boutons de la barre du bas empilés quand le panneau est étroit ([142d6de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/142d6dec5fe5d2e7a497d94c9fac4bfbcf467db2))
* **tabular-review:** l'ouverture automatique de l'onglet n'ouvre plus la fenêtre de nouveau tableau ([23168f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23168f85897b0f13ec6f47f3a33b7b58152dba19))
* **tabular-review:** titres des analyses en gras noir, sans soulignement ([7b1f674](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b1f6745bc49c4d7a97c643270aa372df5cb0f24))
* **taskmaster:** restore tab title ([fdf9256](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fdf9256b6e9108f97f153ffec96fecf9129e07de))
* text selection on login for claude ([c7b9976](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c7b99769861ab8731452964419d14f0efdf0adae))
* **thinking-mode:** fix dropdown positioning ([#646](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/646)) ([c7a5baf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c7a5baf1479404bd40e23aa58bd9f677df9a04c6))
* tolerate client clock skew before treating an auth token as expired ([#1085](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1085)) ([f0dca2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f0dca2d5e79c225f599e697bf9b55e839b152b78))
* **types:** erreurs tsc du serveur qui bloquaient la release ([c02984c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c02984ce67dd3abc2757de05521f27f2fef226e4))
* UI fixes for mobile ([cab13a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cab13a1534c26faecb2fa209d1f583011b9dc2e6))
* UI issues ([771f7e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/771f7e4d7b2d4fb597c942debe25da8da04cafc0))
* **ui:** remove mobile bottom nav, unify processing indicator, and improve tooltip behavior on mobile ([#632](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/632)) ([a8dab0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8dab0edcf949ae610820bae9500c433781f7c73))
* **ui:** stabilize token rate calculation in status component ([1bc2cf4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1bc2cf49ecc128beee37f58ce2e854dd78df9f14))
* update codex sdk and add codex model IDs ([#385](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/385)) ([2cfcae0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cfcae049b66447466cb97421493a85f4393c755))
* update i18n translations for clone progress and SSH detection ([8ef0951](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8ef09519018c870a3327f0934734856667ee2e18))
* update naming convention ([3cd8995](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cd89956ba06f0fc3e17d349b0c50baab4012658))
* update node-pty to latest version ([6a13e17](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6a13e1773b145049ade512aa6e5cac21c2e5c4de))
* update stale Sonnet 4.6 labels to Sonnet 5 in the Claude model picker ([#1036](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1036)) ([c2408f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c2408f0fc331fb267fdc9def954e55f71d019302))
* upgrade gemini logo ([9cb2afd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9cb2afd67eb25a4f869b88abcf86f7748b2b6d71))
* upstream electron build bug ([5e73a49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e73a49b89b4f13766fc2e22723297a36e7dcef2))
* use i18next v4+ pluralization format and add sessionTitle fallback ([9f534ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f534ce15b837377a2bd2e416fd3965d299f5ee3))
* use messageContent instead of `input` for Claude command messages ([79f7bf9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79f7bf9a6315f47481c25395b671feeae156598e))
* use resolved path from API in folder browser ([8a675a7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8a675a713bbe4c00af91e6832789560794d45303))
* validate X-Refreshed-Token before storing it as the auth token ([#971](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/971)) ([5884573](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5884573a6975f53381759a28280afd9c8bb332c4))
* **version-upgrade-modal:** implement reload countdown and update UI messages ([#655](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/655)) ([6413042](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/641304242d7705b54aab65faa4a7673438c92c60))
* **vite:** proxy /plugin-ws WebSocket requests to the backend in dev ([#757](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/757)) ([96b16b4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96b16b42e4f807d04ec743a5a4117a37a3f5e0d9))
* voice tts format settings ([#919](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/919)) ([591e8e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/591e8e7642589b0584f9b29b46b881aaab54624e))
* **websocket:** add 30s server-side heartbeat to prevent proxy idle disconnects ([#770](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/770)) ([2edfef2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2edfef2e3f4271c29ae8670df9dd382a9eef7c3c)), closes [#769](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/769)
* **websocket:** reset unmountedRef on each effect re-run so token refresh reconnects ([#721](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/721)) ([f082cdc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f082cdc63bd0de90f8b3da1df6071e91ab545831))

### Performance

* **chat:** keep collapsed tool groups memoized across stream ticks ([#1386](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1386)) ([3576232](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3576232e03e7cd6f7097a045b9b9fa196c90d31d)), closes [#1050](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1050)

### Refactoring

* add primitives, plan mode display, and new session model selector ([7763e60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7763e60fb32e34742058c055c57664a503a34d1d))
* **anonymisation:** détecteurs regex sans Presidio ([53318ef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53318ef9cfcfa31436ee51d8986ec57724da0631))
* **anonymisation:** GLiNER appelé directement, Presidio et spaCy retirés ([b2fe400](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b2fe40017d0047015a4658e8e9f7aa30ae085dcb))
* chat composer new design ([5758bee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5758bee8a038ed50073dba882108617959dda82c))
* Create useLocalStorage hook to reduce code duplication ([2d6c3b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d6c3b57554cea15019f831f7fe34c56b29fe161))
* **harness:** consignes de citation réduites à une règle sous QUOTE_INSTRUCTION ([80b9480](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80b9480ecc042bcc6a00bd99cadc5bc02c915fa8))
* **harness:** préciser l'identifiant attendu pour citer un article ([c477906](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4779069452225fad974474296fdca373e4ea131))
* **harness:** renommer le bloc en CITATION_INSTRUCTION et couvrir les textes de loi ([57979ea](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57979ea636e4579f03d970c077091a4e362a0361))
* Improve session message handling and enhance loading logic in ChatInterface ([28e27ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28e27ed2fb214ac789a358e8de757e87e0a3b1ee))
* improve shell performance, fix bugs on the git tab and promote login to a standalone component ([521fce3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/521fce32d0520604024229c2f314f798e18f8bd9))
* new settings page design and new pill component ([8ddeeb0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8ddeeb0ce8d0642560bd3fa149236011dc6e3707))
* **piecemaker-tampon:** bordereau simplifié et utilisable sur téléphone ([8f26932](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f2693274f0f06464e94278c11ee7bfb3c980f1b))
* **piecemaker:** importer AGENTS.md depuis CLAUDE.md au lieu d'un lien ou d'une copie ([2bd084a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2bd084a9cf348b6f48fd3d8f9bcd395e2401ff8a))
* queue primitive, tool status badges, and tool display cleanup ([ec0ff97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ec0ff974cba213a1100b2a071b8ba533e812fe82))
* **releases:** Create a contributing guide and proper release notes using a release-it plugin ([fc369d0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc369d047e13cba9443fe36c0b6bb2ce3beaf61c))
* remove the sqlite3 dependency ([2895208](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/289520814cf3ca36403056739ef22021f78c6033))
* Remove unecessary websocket calls for taskmaster ([2815e20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2815e206dc2f74eec2b83f5d54b6589b165a0ca4))
* remove unnecessary project fetching in ToolsSettings component that introduced a bug in saving the settings ([e28d989](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e28d989bee464c28f16664b4ecf91358d5e0d20b))
* remove unused /api/config endpoint and update WebSocket connection logic ([ed65399](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed65399dfbec93ae324edbdcf91ea1865667586a))
* remove unused whispher transcribe logic ([#637](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/637)) ([590dd42](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/590dd42649424ab990353fcf59ce0965036d3d25))
* **server:** extract URL detection and color utils from index.js ([#657](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/657)) ([63e996b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63e996bb77cfa97b1f55f6bdccc50161a75a3eee))
* Simplify input area layout and remove unused provider selection components in ChatInterface ([003e8f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/003e8f4be33f0b1eea6ae6d8b67e9c9b354fb2df))
* simplify version information display in CredentialsSettings component ([05b2b59](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05b2b59e234bad2df8b9d9e27bd1047d9448c576))
* **tabular-review:** accueil sans onglets, barre d'actions fixe en bas ([a747bee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a747bee3f246f1fa6a1256663deb4760b2b5904f))
* **tabular-review:** interface épurée, édition directe dans le tableau ([491b08a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/491b08a344156a649535cd58c637dab530531939))

### Documentation

* **acces-telephone:** lien d'installation Tailscale par OS et étape HTTPS ([31d5fd8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31d5fd8111f837c91c80de501deabfa09cb09f83))
* add German language link to all README files ([#534](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/534)) ([1d31c3e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d31c3ec8309b433a041f3099955addc8c136c35))
* add Indonesian README ([#1468](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1468)) ([5fd3de6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5fd3de63573ce5e50496da177bdfff5b9110d945))
* add nginx subpath deployment template ([#820](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/820)) ([3ec76b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ec76b5bb15a13cec41056f4c9b9c425195022fa))
* **docx-cli:** modifier un .docx existant en suivi des modifications par défaut ([05c5e91](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05c5e9137a8368fa77234e7c2da7f8a5e4d9bafe))
* **installation:** le venv n'installe plus Presidio ni spaCy ([22fb592](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22fb592162ad2d544cd6df31b93e293c8dbdc794))
* **readme:** hotfix and improve for README.jp.md ([#550](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/550)) ([7413c2c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7413c2c78422c308ac949e6a83c3e9216b24b649))
* **README:** update translations with CloudCLI branding and feature restructuring ([#544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/544)) ([14aef73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/14aef73cc6085fbb519fe64aea7cac80b7d51285))
* **recherche-juridique:** documenter la forme article de citation ([5333097](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/533309716f91c6d7f006ce8c6f762fd6fb6ca08d))
* rendre AGENTS.md autonome avec les instructions du projet ([ea0d38c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea0d38cefe2ea0cd8bfb69cc5b9ba50e7b04d199))
* update available plugin readmes ([f549bd9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f549bd99e7106362a27cf4ccee6e9d434b8b5363))
* update installation and CLI documentation ([1c95c59](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c95c598eb3ec811a2058b3529f1e127264a6dd8))
* update session activity guard comment ([e23e6af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e23e6af06a44cc4b016df5778984602d49e52629))

### Styling

* fix project star button location by replacing folder icon ([#793](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/793)) ([295bad9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/295bad9c006b669878cbf52940794f29f7370178))
* improve UI for processing banner ([#477](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/477)) ([2320e1d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2320e1d74b59c65b5b7fc4fa8b05fd9208f4898c))
* **piecemaker-dossier:** retirer le soulignement du compteur ([a1e9b53](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a1e9b53cee16a0f698c5e030931db91140b23707))
* **piecemaker-tampon:** augmente l’espacement des lignes ([40d1a7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40d1a7f8f3e2e25944d2c753f2dcc3ebb57cae26))
* **piecemaker-tampon:** espace légèrement les lignes ([ac192d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ac192d4ee84d6f86c3fd2491752c47750a403a76))
* remove revert rule causing unexpected transparency in modal overlays ([46d1196](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46d119685d33b5dab8faf1d235ffd5a6a55cdb05))
* standardize mobile navigation spacing with Tailwind utility ([1e50cfd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e50cfdad6a5e2e63ee78d5acd4329b14ac3d7bf))
* **ui:** improve mobile responsiveness of status and navigation components ([5143183](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51431832d825a8de366955f41ba8eb11555cb1f0))
* **ui:** remove inline styles in favor of Tailwind classes ([69b7b59](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/69b7b59f003a168fcf9cf8a8ed8c70d1ac13c0ee))

### Maintenance

* add docker sandbox action ([fa5a238](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa5a23897c086bcacf1cf5d926c650f98a0f2222))
* add Gemini-CLI support to README ([#453](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/453)) ([503c384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/503c3846850fb843781979b0c0e10a24b07e1a4b))
* add github issues board plugin ([21b0f14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21b0f14e7a86f257c65484742c43b9f85152b32c))
* add more plugins list ([bc34085](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bc34085af9912da8d8592881a5845cff84a53f7d))
* add plugins section in readme ([e581a0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e581a0e1ccd59fd7ec7306ca76a13e73d7c674c1))
* add prism plugin ([01dbe2a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/01dbe2a8bfcb3b265995f01f905b218d5f576f7b))
* add release-it github action ([42a1313](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42a131389a6954df0d2c3bedd2cb6d3406c5ebc1))
* add terminal plugin in the plugins list ([004135e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/004135ef0187023e1da29c4a7137a28a42ebf9af))
* changing package name to @cloudcli-ai/cloudcli ([ef51de2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef51de259ea2b963bc15f058b084e11220bc216a))
* **codex:** monter Codex embarqué en 0.162.1 et le suivre chaque semaine ([ad1ae99](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad1ae9981fb172e94e16b25812833292cbd6706b))
* **deps:** synchroniser package-lock.json ([1c300ae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c300ae487393dbb7ffd5dfc09e374f2f136bf61))
* move tests to appropriate folder ([d7a38a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d7a38a567a5e9039935353a886310b3c32b25a79))
* move tests to appropriate folder ([c6c153e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6c153e7f2a60572b08d687b59f010b4ad4f5d72))
* **piecemaker:** traduire Tabular Review en Analyse Tabulaire ([26d5f63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/26d5f63ce6adc8c83ee17a5ab75310b688f334c5))
* **plugins:** supprime le plugin Telegram (onglet et installation Electron) ([4c69ef2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c69ef2c98887df8d32130e58ced9ccd9bb42a95))
* refresh better-sqlite3 lock ([#1027](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1027)) ([31645e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31645e3fdc63857d9970eae8abef8ecbc5122796))
* release tokens ([f1063fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1063fd33964ccb517f5ebcdd14526ed162e1138))
* **release:** v1.23.2 ([d299ab8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d299ab88a0a2ef84f792706e0c1d26d24f45ac3e))
* **release:** v1.24.0 ([bc16414](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bc164140e031f8010a4e672ac8bc20b61e84701a))
* **release:** v1.25.0 ([8af7257](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8af72570b3cda78a2e39ac2494df6010dbc00605))
* **release:** v1.25.2 ([4b1e17e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4b1e17ea3874bc7ad10f8284da67652a580ebfcd))
* **release:** v1.26.0 ([08a6653](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/08a6653b3813c4626fd89bcb2104fbe65013f740))
* **release:** v1.26.2 ([6d87cc5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d87cc5566abf2ea6e817de1e86a7647f389b616))
* **release:** v1.26.3 ([ebd1c0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ebd1c0db92b43975167c51ba97aa06952fa51904))
* **release:** v1.27.1 ([051a6b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/051a6b1e74893e6bbb77f7e7b7516a910a0bd546))
* **release:** v1.28.0 ([388134c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/388134c7a5f1a2741931d47c4a1f89aae31d4292))
* **release:** v1.28.1 ([9552577](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9552577e941272bd994be314f54422e47109596d))
* **release:** v1.29.0 ([6ce3306](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ce3306947d40014e4df2463de04916a4f107404))
* **release:** v1.29.1 ([b6d1920](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6d19201b6ee86975b4abdb40a3b22b494b0127e))
* **release:** v1.29.2 ([c3599cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3599cd2c48048c969a10bcefcb16c4caf20c57b))
* **release:** v1.29.3 ([fbad3a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fbad3a90f83ef0353c030cbde7d254174ea87983))
* **release:** v1.29.4 ([6102b74](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6102b74455a0c76fa165fc1b292da893358ca97a))
* **release:** v1.29.5 ([25b00b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25b00b58de907142408da292b9640dcdf7746242))
* **release:** v1.30.0 ([f6200e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6200e3e95b2f281c08277d5813a0bc7a59a145c))
* **release:** v1.31.0 ([ccb8b83](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ccb8b83692889430a5fedbff85c1e722ea179889))
* **release:** v1.31.2 ([df3d5de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df3d5de8c152a194a4460da7eb21f5e0dd821bf7))
* **release:** v1.31.3 ([881465a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/881465aa71e5ef671a97021b180356b48da22000))
* **release:** v1.31.4 ([80561ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80561ee9e9680141d2a0edf6d2ee7685b781742e))
* **release:** v1.31.5 ([5e7c4c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e7c4c5f8c8c1b3373f66b8258d04a5438c3dc5d))
* **release:** v1.32.0 ([10f721c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10f721cf1412661dc5109e6b500eecf7e9e406da))
* **release:** v1.33.0 ([b988e0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b988e0da51f2520a3b2bd2bffe5bfcc69225a994))
* **release:** v1.33.1 ([beaa2d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/beaa2d25336796104b80b0cd3391682e939a0643))
* **release:** v1.33.2 ([dd77649](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd77649053769b91886897ec64fbd1c15e7a7a75))
* **release:** v1.33.3 ([2766390](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/276639099ba5d527e68f97211efaeac30f166280))
* **release:** v1.34.0 ([b6a45b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6a45b3183c9b4b79544aabd46f1e7f32d827154))
* **release:** v1.35.0 ([35da5d0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35da5d090d584255e0c9d79f29313389ec36f174))
* **release:** v1.35.1 ([d8dfb2c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d8dfb2cbb65ee7ba8937c96384ad9c397ce1d3d4))
* **release:** v1.36.0 ([25d264d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25d264d8d85623770be6538f70052dcd5c679224))
* **release:** v1.36.1 ([4fff0ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4fff0ff95f6f5a122126858168b2f2215dae7bfc))
* **release:** v1.36.2 ([615e2ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/615e2ca2926a68e6e3336d49b592616654a69424))
* **release:** v1.36.3 ([27eaf01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27eaf0146a46aa8a55178f3d394360ff7465420f))
* **release:** v1.37.0 ([264e094](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/264e0946d2a168c281b85807cd1183130f40b090))
* **release:** v1.37.1 ([9c48092](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c48092a1c6d92392a7358b54c38e1c3152b663c))
* **release:** v1.37.2 ([677b7ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/677b7ba43695d5624d1a981c62f87fa086187991))
* **release:** v1.37.3 ([70e5785](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70e57859b6224ff0eb0539fcde7d13a3186c9c93))
* **release:** v1.37.4 ([7c3049f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c3049fe8e157f12b7add3e496d8d2fe6fa5c014))
* relicense to AGPL-3.0-or-later ([27cd124](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27cd12432b7d3237981f86acd9cc99532d843d4a))
* remove a log ([00e526b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/00e526b6e90ee0baf09ebf48873bc10824ab80ba))
* remove computer use ([6761f31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6761f31a56fe82d82c7e0c079b4891e7d5a81817))
* remove logging of received WebSocket messages in production ([#487](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/487)) ([9193feb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9193feb6dc83041f3c365204648a88468bdc001b))
* remove unused modelConstants from the project ([92de0ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/92de0ed6137bf4571056deb3b930cc9fd22e2a08))
* remove unused route (migrated to providers already) ([31f28a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31f28a2c183f6ead50941027632d7ab64b7bb2d4))
* update @anthropic-ai/claude-agent-sdk to version 0.1.77 in package-lock.json ([#410](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/410)) ([7ccbc8d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ccbc8d92d440e18c157b656c9ea2635044a64f6))
* update Claude fallback models ([94785bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94785bfa579d1f39a2bee0f9dd0f09fd0243bc79))
* update package-lock.json ([c90b341](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c90b34108e86a3effdb5c6979ea7b1692d2b9da0))
* update release flow node version ([e2459cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2459cb0f8b35f54827778a7b444e6c3ca326506))
* update version to 1.16.0 and comment out checkJs in tsconfig ([88bda6e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88bda6e5c0bd6e8451c136e269ec1edccd6b4e0e))
* upgrade @anthropic-ai/claude-agent-sdk to version 0.2.59 and add model usage logging ([#446](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/446)) ([917c353](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/917c353115653ee288bf97be01f62fad24123cbc))
* upgrade better-sqlite to latest version to support node 25 ([#445](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/445)) ([4ab94fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ab94fce4257e1e20370fa83fa4c0f6fadbb8a2b))
* upgrade commit lint to 20.5.0 ([0948601](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09486016e67d97358c228ebc6eb4502ccb0012e4))
* upgrade gemini models ([3d94821](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d948217ef3084e764171ebc5dda55f663150b2c))

### Tests

* **harness:** couvrir une décision Judilibre lue par consulter_decision ([a651c8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a651c8ff0578b50b9680baccf554c1c41798c4b3))
* **piecemaker:** garder l'anglais par défaut sous Vitest ([fe935fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe935fd51beb3faf446deb0689b0e8620c26c5dd))
* **piecemaker:** nombre d'onglets aligné sur la nouvelle barre ([b11ccb0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b11ccb027f7f1deb76d0f2023cf81ddd07fe245b))
* **scan:** lock the mapping sent before the database ([a88879a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a88879a2b07616ea1dfe161f4d91d05776ae2009))
* **scan:** run one page of mixed entities ([09cc4cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09cc4cb7d4a64c299763549be0aeee658711bb61))

## [2.0.23](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.22...v2.0.23) (2026-10-05)

### Bug Fixes

* **mcp:** embarquer le SDK MCP dans l'app de bureau ([fe5080f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe5080ffee4fc0da1acaf5f6f33db34c03c569fe))

## [2.0.22](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.21...v2.0.22) (2026-10-05)

### New Features

* **anonymisation:** conserver les termes institutionnels dans la base SQLite ([ee23510](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee235102056c87dc83168dc38f7718cabbc2253a))
* **dossier:** catégoriser une sélection de la pièce par clic droit ([c582747](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c582747aa6a200485ba91b6197528b644278fbb4))
* **dossier:** citations, exclusions et rafraîchissement dans l'onglet Dossier ([4673c1e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4673c1e421dbd86e8eaf52edfb11ea9c6a3ec00a))
* **dossier:** date en colonne, citations des liens, scan qui ne fait qu'ajouter ([01562f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/01562f1f6538e8edecb12c5651eda26a08d9db75))
* **dossier:** exclusions par dossier et citations extraites par le scan ([476f830](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/476f8302ff75fafee782036ba4dec2fb340ba937))
* **dossier:** ouvrir les annonces BODACC dans la visionneuse au lieu de l'accordéon ([aa97a32](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aa97a3232e7f8436788b127bdac49c3a0e94687d))
* **dossier:** proposer de ne plus jamais pseudonymiser une entité à sa suppression ([46397a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46397a4bce3f57523d32b655503d59fecab38e04))
* **dossier:** renommer les pièces et trier le dossier depuis l’Analyse Tabulaire ([efa9586](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/efa958607c06f19ea5758ffd5dab926c96ce91e4))
* **dossier:** saisir directement un type de pièce personnalisé ([c681005](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6810059344f50a7c72987f258b6ab9cf5c72124))
* **dossier:** surlignage pastel des pièces selon le camp et le type ([fecf9e6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fecf9e60dc46afe3fcb0a5c4f675285e1f765ca6))
* **dossier:** teintes pastel pour client, partie adverse et tiers ([11f6d1c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/11f6d1c99ba66aa2708466647d4bb3172392da9a))
* **knowledge:** moteur de l'outil sql ([3abbac0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3abbac0890de6ec76d57059c7634e1bd3b057e87))
* **mcp:** outil sql pour Claude, Codex et Vibe ([eb7ec99](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eb7ec99119af2818618dbefa05feced794590ddd))
* **tabular-review:** supprimer une review de l'historique et choisir le modèle des relances ([78dbdd4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78dbdd450870e30820dab69a4459a24619c6cae6))

### Bug Fixes

* **anonymisation:** ne jamais pseudonymiser « Serveur MCP » ([c3fc5ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3fc5acecf47fd6d00e335d61a6dee8c1c61b2c2))
* **anonymisation:** retirer trois termes trop larges de la liste institutionnelle par défaut ([879e564](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/879e5642d437983cda749b141bc97915ead5cfea))
* **anonymizer:** garder la bannière GLiNER2-PII hors du protocole du worker ([49d01a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/49d01a2bbc300b716ce1c1b3be878e6d7f86177b))
* **dossier:** n'afficher que les personnes citées dans la pièce ([265f166](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/265f1668244cf605f8d02becd4d42f7e4a9e7b70))
* **dossier:** texte principal clair en thème sombre ([c04f777](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c04f77707bb9ef9f650320e7397f46e82557e897))
* **dossier:** trier alphabétiquement la liste des types de pièce ([0d881b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d881b2576960710622132bf544d662ac0de6743))
* **guard:** scanner une seule fois les commits de tous les refs poussés ([cc066b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cc066b73cce314f2a75b97d154111bb2b03622c4))
* **timesheet:** eclaircit le texte du mode sombre ([5e9dbe9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e9dbe948379b99653930f405fde4e45ed06d8bf))

### Refactoring

* **dossier:** corrections uniquement en base, retrait des vestiges document-index ([e7a5bf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e7a5bf6218df39941822f96960f3fc098a455d3a))

### Documentation

* **sql:** documenter l'outil sql, les citations et le scan additif ([6b1c964](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b1c9645b03a56a7a42b5f405b4fcacbffc7775f))

### Styling

* **dossier:** ne colorer que le liseré latéral des cartes de parties ([6ebd91b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ebd91bbed605cc1c6767668171ccb0ba3851d2e))

### Maintenance

* **anonymisation:** retirer le code mort autour des termes institutionnels et du worker ([ec2220e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ec2220e20e46d44cbc60ab5df894189e837acb9f))
* ne plus suivre les fichiers .pyc ([302a576](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/302a576dc03bee44002bb3031312ce68e862270d))
* retirer les fichiers .pyc du dépôt ([d7b94e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d7b94e4d64c79094e1fcb0d9d027b0647a52246d))

## [2.0.21](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.20...v2.0.21) (2026-10-03)

## [2.0.20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.19...v2.0.20) (2026-10-03)

### New Features

* **anonymisation:** livrer une liste par défaut de termes institutionnels ([6d7712e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d7712e12367aefc53eae03db764e795bcef6dd2))
* **anonymizer:** remplacer GLiNER2.5 multi par GLiNER2-PII multi ([766ab76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/766ab7656e76876510cfd852100251faf55a71d5))
* **guard:** interdire toute donnée réelle dans le dépôt et son historique ([3cd20b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cd20b0675171a23dfe22319c981171420cf9de7))

### Maintenance

* reorg md & tests files ([4bf1db1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4bf1db11a53632497f4fd769820fef96ba98a943))
* **tabular-review:** retirer le banc d'essai GLiNER2.5-multi-Decide ([ca24332](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca243324b48a2537641df8ab92fc5e921f4d6dff))

### Tests

* **tabular-review:** banc d'essai GLiNER2.5-multi-Decide contre Luna ([c8f0e5a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c8f0e5abdba6df2fc89b9cb0d3311ac51834039d))
* **tabular-review:** essai de Decide sans découpage et jeu révocation de dirigeant ([7c6152e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c6152e019d027ab1515911f38faa9050f6487c0))

## [2.0.19](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.18...v2.0.19) (2026-10-01)

### New Features

* **library:** active d'office les skills et agents PieceMaker dans un nouveau dossier ([3d9d9cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d9d9cb53bf512106e54f662725335114375fc33))
* **library:** agents et MCP natifs pour Mistral Vibe dans le dossier ([020ef66](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/020ef665378c01db69386ad99166ba5038d4ee1b))
* **library:** matérialise les composants dans le dossier, avec manifeste ([369a0ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/369a0adf6c1221c56efbd53a2f96ce8a791169ca))
* **library:** plugins Claude complets par dossier, et état global visible ([71757ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/71757ffaa74a60aad22c3e7d46a510a511eb5e6b))
* **piecemaker-library:** interrupteur global des plugins et signalement de l'actif partout ([6fd36f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6fd36f953adba3849ae8db7a0dc29cb1bd647820))
* **tabular-review:** indiquer ce qui manque pour lancer la revue et estomper les placeholders ([e47e7bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e47e7bd91d5034d937030f099c8e2f8ed85fe475))
* **tabular-review:** ouvrir les décisions de la recherche dans la visionneuse ([4dd2d56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4dd2d56a0aabf8786da15b272301f5a93d7eea6e))
* **tabular-review:** proposer Mistral (Vibe) comme troisième IA ([ea69de8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea69de8129e2051c97a426e8eef9e7efd5130d9b))
* **tabular-review:** signaler en rouge les champs manquants au clic sur Lancer la revue ([a3ea5ad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a3ea5ad346ebdd1594d6a381f81404d9c98157c1))

### Bug Fixes

* **desktop:** la désinstallation conserve la Bibliothèque ([d877d0c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d877d0cdca741895545ac7e1d391271bd1fa1b60))
* **library:** ne retire plus les skills et agents personnels des providers ([6fa83d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6fa83d1de8fc9e1e9c6fbb02a6985b3727439ddb))
* **tabular-review:** afficher le nombre de décisions Judilibre vérifiées en fin de recherche ([0f4da9c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f4da9c6df3dbf2074c2df4ea68195ae5519cbb7))
* **tabular-review:** ne plus afficher les résultats Judilibre écartés ([c3f3106](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3f3106f9d8f9b7620306ae14b734b38022d419e))
* **tabular-review:** transmettre USER aux sessions Claude ([72bb717](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72bb717290607812464b67c65608863915b85a0c))

## [2.0.18](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.17...v2.0.18) (2026-10-01)

## [2.0.17](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.16...v2.0.17) (2026-10-01)

### Bug Fixes

* **desktop:** embarquer les plugins PieceMaker dans l'application Electron ([58d035e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58d035e1ad6d77a64944af3c11367946597d46e3))
* **desktop:** ne pas fermer l'application pendant sa mise à jour intégrée ([881009e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/881009eb5054d6532b758dfeb9d2d423e0d9b4ee))
* **plugins:** installer les plugins PieceMaker avant le démarrage et sans liste figée ([bb744d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bb744d926522cb90e0c5414d692055a0d7d67604))

### Refactoring

* **plugins:** un seul contrat, une seule chaîne d'installation ([fb71f3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb71f3f41d035a087b7e91bb67d859d89cd8d384))

## [2.0.16](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.15...v2.0.16) (2026-10-01)

### New Features

* **anonymisation:** proposer MinerU devant une pièce scannée, sinon continuer sans OCR ([2f49279](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f49279639851d0b2a7f1a96486d2eb56791f351))
* **tabular-review:** ajouter le mode recherche juridique Légifrance ([f210137](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f210137f1533c1dae8d1301e97af816c71009820))
* **tabular-review:** annuler et mettre à jour une recherche juridique ([edc3b73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/edc3b73aa702ab05dde7b0df094da08f7397509d))
* **tabular-review:** fusionner Judilibre à la recherche juridique et utiliser ses zones ([93f3179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/93f3179bf77db2f0d8aef369b1be5fefea22999d))
* **tabular-review:** vérifier les citations et relancer la session ([908a6e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/908a6e32cbd7f5fd009e09912d1ee6489594d270))

### Bug Fixes

* **desktop:** lancer la mise à jour hors du dossier de l'app remplacée ([de4b30d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de4b30df3728cb3beac59f6dc61b2ccc1314db21))
* **desktop:** ne plus dépendre du dossier courant ni d'un remplacement destructif ([0eba78f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0eba78f361e4fcad9bb99d3765ed6472a5fc8ffb))
* **legifrance:** installer le vrai plugin MCP et suivre sa recherche unique Légifrance + Judilibre ([1bf1872](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1bf18726f4370fa188f8f6715fe9fe6bd35f045f))
* **tabular-review:** ne plus confier les expressions exactes aux guillemets de Judilibre ([9bed528](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bed528f429ffd6e4fff9212b383fda5dfa48f79))

## [2.0.15](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.14...v2.0.15) (2026-09-30)

## [2.0.14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.13...v2.0.14) (2026-09-30)

### New Features

* **tabular-review:** amorcer le plugin piecemaker-tabular-review (WIP) ([7bcad80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7bcad804ef6c006147070b15cfa641ea2b2af7fa))
* **tabular-review:** lancer une cellule ou une colonne sans reposer les cellules remplies ([a8bb778](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8bb7784086a2200cc5626dae2c2257aca99c606))
* **tabular-review:** terminer les onglets et le bouton de la barre latérale ([f85ee4f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f85ee4f6d829f6c91f1dce9c089c318385538e33))

### Bug Fixes

* **docx:** ouvrir les liens encodés du chat ([79d186c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79d186c94d510b20fd27072936f0864e2c54a429))

### Maintenance

* **debug:** tracer le chargement de l'historique des sessions ([dffdcf1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dffdcf1461b78f9ec40ff72160fc07ecad026532))

## [2.0.13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.12...v2.0.13) (2026-09-28)

### Bug Fixes

* **desktop:** annoncer la recompilation native avant l'installation ([51bdf06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51bdf061add5a141cd08614fbc686a9b0bdbe3af))
* **piecemaker:** fiabiliser la mise à jour de l'app de bureau ([e3cc47d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3cc47d1d956a30f3bdb080d7ebb5ceb9fc833c2))

## [2.0.12](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.11...v2.0.12) (2026-09-28)

### New Features

* **anonymisation:** les sessions Mistral (Vibe) passent par le proxy d'anonymisation ([be3d52d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be3d52dc1857898b5be223db080a4627b5e8a07e))
* **conversion:** le Markdown d'une pièce suit le renommage de son PDF ([3f55c9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f55c9fd1be88062c401dea530b4f50742534063))
* **desktop:** installer les plugins PieceMaker ([c51bffd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c51bffd88a9bf2c987c125c9eeff20ec88ebaf29))
* **protection:** le garde-fou n'agit que sous un bouclier vert ([2e8104d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e8104d57f0296148e3b48a85e4f0a707a4fb191))

### Bug Fixes

* **anonymisation:** restituer aussi les événements finaux des flux Codex et Claude ([d91c81b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d91c81bc511cd499b913d35de1f8d508d78a8f1e))
* **anonymisation:** tout nom titré a aussi sa variante sans civilité ([097d571](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/097d5719063a8c543ee0a1117c3f9b6b675f1396))
* **anonymisation:** un code n'appartient qu'à un seul dossier, sans fichier de mapping ([283fbe7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/283fbe76e23cea56d1f9c529e9b5e77572e08530))
* **conversion:** les .docx ne sont jamais convertis en Markdown ([8405783](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84057839c4a9e6c56dc2e7e8b55b6da073364657))
* **telegram:** lancer le serveur avec le Node du plugin ([527b049](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/527b04914bc6c4d9adf8038281c5311384c8d1f7))

### Refactoring

* **anonymisation:** supprimer le code mort du mapping JSON ([dabd59d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dabd59d5fdcb27191711f6b62453d91fd9e57bec))
* **piecemaker:** un seul outil MCP (conversion), hooks sans facturation ni commit de tour ([c1b6fcb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1b6fcb813933e8d29e1f3f44c0ef85fab11faab))

## [2.0.11](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.10...v2.0.11) (2026-09-27)

### New Features

* **desktop:** tester le proxy d'anonymisation en bac à sable avant d'installer ([16d8b16](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16d8b1664ac154adc53da8ad8c9ebadde6c97705))
* **dossier:** le bouton Agents.md crée CLAUDE.md et AGENTS.md en miroir ([6f38f6e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f38f6e2eace2ecad26f0353961dd2cbecfd839e))
* **telegram:** ajouter un onglet et des bots par dossier ([4e2483d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e2483d8e1e01ed9420d8f0316f6dc6afa3b3b65))

### Bug Fixes

* **anonymizer:** ne plus couper les réponses en flux de plus de 5 minutes ([3bb24e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3bb24e82aa9ce752f07fd959998f744e45609dfc))
* **desktop:** exporter la clé de l'autorité locale sous Windows, en PEM ([f1588bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1588bfa805c07e4646c37df446199c6659ad606))
* **desktop:** l'app n'adopte plus le serveur de dev, la mise à jour réinstalle le bundle ([4e60109](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e601096322f1c24e1c2dcb535546113318a750c))
* **installer:** installer les dépendances à la racine du dépôt, pas dans vendor/ ([28c0967](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28c0967a94ac7b465f13885b08bc15252dced5dd))

### Performance

* **anonymizer:** 780 → 20 ms par requête ; refuser l'envoi si le dictionnaire est illisible ([f926302](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f926302fc365b4be71eeecfbc72c1f7093173d21))
* **anonymizer:** anonymiser 12× plus vite, hors de la boucle du serveur ([2ddb9a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ddb9a3f5573e7e0767d5c40736e97f2e8cb1c5f))

### Refactoring

* **piecemaker:** ne plus créer l'arborescence 00_ADMINISTRATIF_ET_FACTURATION…05_PROCEDURE ([708733e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/708733e38032b5f952988819497ec92d06987cbb))
* **telegram:** ranger le plugin avec les extensions PieceMaker ([c99e5b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c99e5b33645482a7cd7c4a4196c6bf7d6d5b3686))

### Documentation

* **skill:** ajout-de-fonctionnalites ne fait plus créer CLAUDE.md/AGENTS.md dans un dossier ([1eba343](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1eba343e32e8b95a9672091ac7c808cfe5cd587c))
* **skill:** rétablir la création du wrapper CLAUDE.md/AGENTS.md d'un dossier ([5ff2cce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ff2ccea5e9fd3f98e6503bea732176e92efe8fd))

### Styling

* **telegram:** aligner l’onglet sur les plugins PieceMaker ([80b5604](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80b5604cfabdc738ab0b0be816861513d143f1f7))

## [2.0.10](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.9...v2.0.10) (2026-09-26)

### New Features

* **dossier:** interrupteur de levée de protection, avec confirmation ([5492296](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/549229617710b58a3bd195b8f9bcca77bfb7550c))
* **mistral:** les modèles GLM 5.3 et 5.2 arrivent dans Vibe, avec un effort réel sur Medium 3.5 ([0cea9bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0cea9bfbfc4a737318305819cf35c57546c9a1fd))
* **modeles:** les catalogues Codex et Mistral sont lus depuis leur CLI ([5960978](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5960978a8808ded612e830ace736563a41104916))
* **piecemaker:** ouvrir et éditer les .docx dans la visionneuse ([2c098e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c098e88ab6160ea015ddc4810eaeebfc80b2ebb))
* **piecemaker:** tout projet CloudCLI est un dossier juridique ([dd3a068](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd3a068b5808f06b138b8174a11a4f0d2d6054a8))
* **protection:** lever la protection d'un dossier depuis son bouclier dans la barre latérale ([5fc9e19](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5fc9e19c1269269a7add2596b0836ae71c0084a5))

### Bug Fixes

* **anonymizer:** le proxy PII hudsucker naît et meurt avec PieceMaker ([7f29092](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f29092cfd2beb70ec3fbf969ccf4ab9ac6b5a00))
* **audit:** typecheck et lint au vert, .docx chargé à la demande, tests hors de l'app ([d6fa805](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6fa805019d54dde6cf2f599ac29b52115fd3020))
* **desktop:** la désinstallation retire tout sauf auth.db ([0a4f150](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a4f150a4a402863b504a0c41173f6c5a4595b7b))
* **garde-secrets:** protéger auth.db à la place de central-mapping.json ([460b1e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/460b1e9df1cfdf7548400ab62903bcb36ea8f2b9))
* **protection:** écrire protection.json de façon atomique sous verrou, ne classer que PDF et images ([7a93afa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a93afaedae10d515bae0db84c2a7b339a5907f5))
* **protection:** un projet sans mapping n'est plus bloqué en lecture ([26b54a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/26b54a97274c9e1924efccd3a8afce9f4578be4f))

### Refactoring

* **anonymizer:** supprimer central-mapping.json ([2ca9abb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ca9abb345a83f5799f28705308b6ba10a6b61d9))
* **dossier:** retirer les sections orphelines de l'ancien onglet Dossier ([5d1f405](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d1f4050478ab9a2f8bc2bffbe70d278a931fed9))
* **installer:** retirer Telegram, case-instructions et les clés de configuration mortes ([586504c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/586504c10d35fdad15dbdce61d212eaffb1e7ca4))
* **piecemaker:** retirer telegram-admin, sans appelant côté interface ([bdda340](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bdda340a83b181cb3cb7335ce8243c8d62760ce3))

### Maintenance

* **gitignore:** garder docs/docx.md hors du dépôt, comme CLAUDE.md ([2cf95d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cf95d6706f80af7ecbde5fe06084b0aa1613da9))
* **gitignore:** ignorer les liens de skills générés par la bibliothèque PieceMaker ([0df1627](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0df1627e44f0449acd10cc657edab071e75b947d))
* **gitignore:** sortir .piecemaker/ du dépôt et dédoublonner ses règles ([6748aeb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6748aeb276772e9d6d42d5e4ac373ccb475b2731))
* **gitignore:** sortir tout docs/ du dépôt ([0480652](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0480652428b564ab064af9c9461c650f1893b8c9))
* **gitignore:** sortir tout docs/ du dépôt ([58c7d57](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58c7d577e2838365562df225156797bc12df0d6f))

## [2.0.9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.8...v2.0.9) (2026-09-26)

### Bug Fixes

* **anonymizer:** le scanner GLiNER démarre de nouveau derrière le proxy PII ([b48e066](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b48e066574b77bc0c6fe9c2d8a0e58ac9847b76a))
* **desktop:** la mise à jour intégrée retrouve product.config.json une fois compilée ([e72f997](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e72f997817ea869c5eec6c90a942240f55432b4f))

## [2.0.8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.7...v2.0.8) (2026-09-26)

### Bug Fixes

* **desktop:** le serveur de l'app reprend l'environnement du terminal ([9c1bfdc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c1bfdc72c830bdd38e75d8a7b53d59c55576ca7))

## [2.0.7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.6...v2.0.7) (2026-09-26)

## [2.0.6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.5...v2.0.6) (2026-09-26)

### Bug Fixes

* **anonymizer:** le proxy PII ne bloque plus les sessions Codex ([a201bdf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a201bdfeb2b89b3f49afb5ea76aa569297e1507b))
* **desktop:** l'app de bureau lancée depuis le Finder démarre Claude ([2777f47](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2777f47860e490009d0a0b685484e391b46aa231))
* **plugins:** les onglets de plugins apparaissent dès la connexion ([e3f5331](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3f53317101ea9e8b3a8bb666ec999ccf3c40f84))
* **sidebar:** le bouclier vert apparaît dès la fin de l'analyse ([3373f8b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3373f8be3f6131a31d4f293cd0b55a1f3aae8e9f))

## [2.0.5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.4...v2.0.5) (2026-09-26)

### Bug Fixes

* **desktop:** la mise à jour intégrée télécharge et installe la nouvelle version ([2400e78](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2400e7807ca9f17358ff077c3cc479e25d09e271))
* **données:** une seule base pour l'app de bureau et la commande piecemaker ([9d733d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d733d6b301802184885ab68fe805f9d8a58095e))

## [2.0.4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.3...v2.0.4) (2026-09-26)

### Bug Fixes

* **anonymisation:** débloque le scan resté à 0 % ([eca1e25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eca1e254b0c71a301f807f70f9ee851c1e91bfa6))

## [2.0.3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.2...v2.0.3) (2026-09-25)

### Bug Fixes

* **desktop:** restaure le runtime PieceMaker empaqueté ([527d64b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/527d64bf2876fa6d01a025f4499d84312d7ac45f))

## [2.0.2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v2.0.1...v2.0.2) (2026-09-24)

### New Features

* **citations:** aligne la visionneuse sur les balises Légifrance ([8fcb75f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8fcb75f545678b228de65f6947cffd9e504446b1))
* **desktop:** retire les composants à la désinstallation ([9d54517](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d5451791ed8f416be803770c0dc6ecbf8a71dd6))

## [2.0.1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.0.8...v2.0.1) (2026-09-24)

### New Features

* **anonymizer:** embarque hudsucker dans l'install Electron ([d703c16](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d703c168a779e674032b8dab8e5093e038a92946))
* **anonymizer:** remplace le proxy PII par hudsucker ([3d9589b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3d9589b5d77a81998a3a7475a288ebbc9e8265f1))
* **citations:** compose les décisions en alinéas dans la visionneuse ([3bfbd3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3bfbd3b57cc50f625a8e8964322c1cb3a9b398da))
* **desktop:** applique la marque PieceMaker à l'icône et à la barre de fenêtre ([f49eeea](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f49eeead29ad5369bb23b139762185aa24fc879c))
* **desktop:** désinstallation et versions PieceMaker ([af163e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/af163e7d388eadd14847423d7f704f3c01a0db90))
* **desktop:** installe GLiNER, MarkItDown et MinerU ([d7c41c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d7c41c15f12f90a180bed52fc993f320566762b4))
* **desktop:** masque la barre de titre héritée sans toucher aux commandes ([9bd1262](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bd126278be7659e0c9f971ee86d498fc70d3745))
* **desktop:** remplace les libellés CloudCLI résiduels du launcher par la marque PieceMaker ([17d2bff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17d2bffa77afdb7295a02e66c3a736a2b9441e3a))
* **desktop:** retire le cloud CloudCLI de l'application ([d32f4c9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d32f4c914bb21f98c9a9742b0469f15776c12d27))
* **desktop:** supprime la barre de titre héritée et assainit la ligne de versions ([08527e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/08527e12db314820b90378eaecc3021a714b4c17))
* **launcher:** applique la marque PieceMaker dans la source du launcher ([60723fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/60723fd556fcaeded73de9cff6014c65750e131e))
* **library:** nomme les composants installés d'après leur nom de skill ([73e5473](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73e54734025e40319f9146db60eba15312f38f89))
* **library:** sert le catalogue sur le serveur CloudCLI ([edb5518](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/edb5518f413e7d78a88276bd6d601a22f6223989))
* **sidebar:** retire le logo et le titre de l'en-tête de la barre latérale ([9ceefe3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9ceefe3b7cdf93d37c554bf5838cf90204c3f28a))

### Bug Fixes

* **conversion:** vise le serveur applicatif et non le port 43098 ([c759386](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c759386d4af413c758255bc4c55c97848a8bf1a3))
* **desktop:** reprend le port du proxy quel que soit le processus qui le tient ([d0ea3c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0ea3c5ee35df84b918e28e9d56cec635642e48f))
* **desktop:** rétablit la barre de titre dont dépendent les commandes du haut ([c429b38](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c429b380ab08559d646e965a26ebdf4c504ebd8b))
* **library:** rétablit le proxy du plugin sous le Node système ([27149ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27149edc9580f4cccfa94a8ba7896c316d2facb5))
* **release:** aligne le lockfile sur le npm 11 de la CI ([4a93b32](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a93b32d8c2c5786b8aed1f1f0e43234b75ef830))
* **release:** supprime la double publication npm qui laissait la version en attente ([4e3e9bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e3e9bfc27cc5f6e0837003a7874b282fb888c83))
* **release:** verrouille npm 11.20 pour npm ci ([625a78b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/625a78b296531010baac60a9f6f9c4b96f04b979))
* **timesheet:** filtre les entrées par chemin de dossier ([95d74ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/95d74ed70aa1f2fc7c3370c76877fa3dcf2ca03c))

### Refactoring

* **anonymisation:** remplace les modèles spaCy par un tokeniseur vierge ([a310e5f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a310e5f096d10ef5239970c36982f44314991d8d))
* **cli:** supprime le serveur HTTPS 43098 mort et ses commandes ([7773caa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7773caa51a329e0afd7b055eda3c83ca96b055fd))
* **conversion:** une seule porte pour la conversion et l'anonymisation ([5ddbee2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ddbee2a57dfc3e68c032d83cd6927a62781bd5b))
* **installer:** supprime la génération du CLAUDE.md racine ([bcc4641](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bcc46410d96bc2a06106dfdd571a17937f8bfaa8))
* **installer:** supprime les étapes mortes et purge les hooks hérités ([f8b094a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8b094af2dbdf8103ea74642acd5b355025bb67f))

### Maintenance

* **installer:** retire la référence à un test absent ([7760101](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/77601018c701aa22a12774a3a727f01c696043ff))

## 1.0.8 (2026-09-20)

### New Features

* **cli:** arrête l'application à la fermeture de sa fenêtre ([f04304a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f04304a1a0fe55335a4f880cbb480e9fa6935764))
* **cli:** lie le cycle de vie du serveur à la fenêtre PieceMaker ([45820f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45820f4eb6f2705582cb06209e1d7ac0f1f83047))
* **desktop-bootstrap:** enregistre le certificat sans privilège administrateur ([68a1b9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68a1b9fce6e96896d51c8c169880bc34e0325e48)), closes [PKCS#12](https://github.com/PieceMaker-Legal/PKCS/issues/12)
* **desktop-bootstrap:** ouvre l'app installée sur l'interface PieceMaker ([492058e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/492058ed3c76e73c25e574defb08a6bb841adf44))
* **desktop:** installe l'app Electron par une commande curl avec certificat local ([e50c12c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e50c12c6d528e8ba34efd6c9287da1b145aa431e))
* **desktop:** libère le port du proxy PII au lancement et applique la marque PieceMaker ([e9f92d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9f92d127ff8992d96a89a6116a3f292d0e20665))

### Bug Fixes

* **desktop-bootstrap:** complète l'arbre de dépendances du stage avant l'empaquetage ([82f6d2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/82f6d2e45d98d93dbe37481c63cfe0fe4261fad8))
* **desktop-bootstrap:** poursuit l'installation quand l'enregistrement du certificat échoue ([772b447](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/772b447e9da16f386a5d06b696338d146963ff71))

### Maintenance

* **release:** v1.0.8 ([c5e6577](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5e657762bcde83428a32adfec679da2d44f8561))

## 1.0.7 (2026-09-19)

### New Features

* ajoute la recherche Registre Public des personnes morales ([c61ac0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c61ac0e66a497447d5fdc2673344bcd7987b30b9))
* **cli:** installer les plugins PieceMaker ([d2d5955](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2d59556571b00b64b0e5bfccbfeb4b3bf22c470))
* **dossier:** accepter le dépôt de profils adverses ([310b0aa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/310b0aaf40a412086ad14c83f11ef656d03bf557))
* **dossier:** afficher les tiers en accordéon ([38313b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38313b00e26af883815f86131c5c86aa2b33dd61))
* **dossier:** ajouter le scan Bodacc ([1a50f1c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1a50f1ce2d7da3cd741752897c012e2167ebdd7a))
* **dossier:** détailler les relations des éléments ([8b57d96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8b57d96a98b558afab7e50dd8e2cc496283a4498))
* **dossier:** écarter les termes institutionnels du mapping ([07c8bd4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07c8bd4a0d16240138d89efa7f38921d9a3d04b8))
* **dossier:** éditer les termes institutionnels en pastilles ([6d477b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d477b0f9392ab26af1f8da05d4503127b666f7a))
* **dossier:** masquer les exclusions du mapping ([66e6779](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66e67797d1852189df31e483bc81761af513c050))
* **dossier:** menu trois points sur les lignes de mapping ([4077983](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40779835029c80f8c70e1e3508c34d4308613594))
* **dossier:** renommer l onglet parties ([514e569](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/514e56974adce0065723fe6fe17ec0e314b2d04c))
* **dossier:** renommer le pseudonyme selon la qualité et arrêter le scan ([cb45504](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb45504d32fc59071ced0d47e94a13467b44f4c5))
* **dossier:** retirer la désignation de partie depuis le badge ([845b268](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/845b268d353ada1da03a3471ba0c2065877a4578))
* **dossier:** suivre l'avancement du scan dans le plugin et la sidebar ([4c0437e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c0437ec3e522c6088b06ef51aab9fb569675248))
* **dossier:** supprimer la vue graphe ([2aa79fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aa79fc2c85341ff9f73706998164285c5c1850a))
* **piecemaker-dossier:** ajoute le filtrage des familles BODACC ([80f317c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80f317cf2c98abb7b1f17727e251bfb63488c9fa))
* **piecemaker:** recréer les assets logo ([42f6fe6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42f6fe64ee7846a1071c90dc46560f612ea25178))

### Bug Fixes

* active skills, agents et MCP Grok dans le dossier ([28ef426](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28ef426d90d4155ff686b8e50a6878448ce41c90))
* affiche le nom réel de la personne morale ([25d62d0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25d62d0d9c65dd76144da386c14717039aca7fe4))
* affiche toutes les écritures GLiNER et simplifie le mapping ([541b719](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/541b719062c5576a3c504301d0e46b7b47dc5dac))
* allège la ligne de projet de la sidebar ([d6878a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6878a384a4e51b5629713a1ee12b1bc45573459))
* **anonymizer:** réparer le bloc PII Codex si le marqueur de fin manque ([fdb42a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fdb42a1411e013ccf8e2e89ffb7cc26b4e7991eb))
* branche le badge d anonymisation sur SQLite ([49d3d7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/49d3d7f3cc47a086086481e175d7f981ec06782d))
* centralise la bibliothèque et active tous les providers dans le dossier ([1af3a4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1af3a4d49a1f59a98c8af4ae7dd01b6ced0e9285))
* **cli:** lancer le serveur piecemaker sans tuer un process sain ([ef51833](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef51833377d5909cd18f6374b58cf6a4a94ba6b6))
* **cli:** reset propre de piecemaker, commande et icône Bureau ([a0cebb2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0cebb26d4fbff78b89a369d48e1ad1b9b941031))
* **dossier:** alléger les cartes des profils ([8495c61](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8495c6185219881cb9b184d2a4f5de4157ab2f4d))
* **dossier:** dimensionner l icone du bouton des termes institutionnels ([98eaa0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98eaa0ddeca544d6c617abc4aa14c01d0017fc1c))
* **dossier:** enable client party drag and drop ([5373b96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5373b9651d1a3f41856d1b1a7ca16c134eb45a9a))
* **dossier:** fiabiliser l'enregistrement des pièces ([4308f17](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4308f17c996a42faefcb8807a34f81cdd5bbbd06))
* **dossier:** garder l'ajout des parties visible ([f417479](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f417479304f618c38d96472667b4158dc569cdd4))
* **dossier:** garder les actions de la pièce visibles ([a80f3c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a80f3c1a39128e8d8b4b1e572cb80f81ee2ff9de))
* **dossier:** laisser respirer les cartes de parties ([a8444e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8444e294e9cc0f2892aa3313ae8861d37b862ed))
* **dossier:** prevent tiers cards from shrinking ([e08db7a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e08db7a1c61bdb4f868f20727646ae8d7a59558c))
* **dossier:** rendre les actions de mapping visibles ([2e87e24](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e87e24da3b0eb326865486ba829f8ad32a4a8d6))
* **dossier:** restaurer les styles des parties et compacter les cartes tiers ([7b81415](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b814154b9641e01291676f71aa9607dba3a192a))
* empêche le bandeau Dossiers/Conversations de déborder ([281e402](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/281e4029c9b6f113617bfeafaf7abea5f20c9316))
* fusionne le BODACC dans Parties et nettoie l'onglet Dossier ([4cf83ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4cf83edf9f26d6e988ceab587eb9ae5bf4842115))
* **library:** synchroniser les composants par dossier ([46be598](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46be598044dbd36e61c6189841598958aab6e02b))
* masque Annonces BODACC tant que le SIREN n'est pas connu ([81138a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81138a4b1777fa079a49ad54b2c6abc82b31f8a8))
* parse Registre Public company search responses ([44eb60d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44eb60ded98609eeccfa137e44a7b738ce93f748))
* persist anonymization completion in SQLite ([e93f9fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e93f9fb00c46f882fece02a7422880734a5a878a))
* **piecemaker-dossier:** reserve company search for public register ([df9c53b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df9c53b701c02fb215502af969cc14471d93c34d))
* **piecemaker:** afficher le logo noir dans la sidebar ([604b618](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/604b618413aba45ed06d504af124d073e1db2199))
* **piecemaker:** alléger les réponses du graphe ([3f5a037](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f5a037f8df6a785e5c49e480aafecc752abc514))
* **piecemaker:** desactiver les plugins Claude geres ([e449bc0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e449bc03452191f63182cce4eb507ed8351bb7d2))
* **piecemaker:** exclure le corpus d'évaluation GLiNER du paquet npm ([0319651](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/031965110def840f98bcd246e3c15aeab6419ec8))
* **piecemaker:** flush final GLiNER progress before advancing ([53c84cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53c84cd29a96d6eb5def1e4b10b7535f877d872d))
* **piecemaker:** forcer le logo noir de la sidebar ([9c0ab96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c0ab9699096cb68ff66eafc8e978087a480491a))
* **piecemaker:** propager la suppression d'un variant vers sqlite ([6fe3860](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6fe3860dd52f1018ea5a3597dcbdfe6ef1eb1fed))
* **piecemaker:** rendre le logo transparent et pleine taille ([d99eb9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d99eb9ac23cbd05df7d6e18f530b67a9dc27e102))
* **piecemaker:** report GLiNER chunk progress ([ef938c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef938c2af9fa62410312fcbd8d7918d90d9ec11a))
* **piecemaker:** restyle tiers column heading ([e4d8f2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e4d8f2d38a27a0bc981cf945adbd73ce9bb73341))
* **piecemaker:** retirer l’ancienne bibliothèque du dossier ([d3658ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3658ee006bc4c6793b7df40a1ef6174a317de49))
* **piecemaker:** reuse stored identity mappings ([7ae6e79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ae6e792a8ea3c1de64df502084d31ba6b05af48))
* **piecemaker:** synchroniser le mapping final avec sqlite ([da1e765](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/da1e7651f37109935750f4c4fcb76141d5f4c60d))
* **piecemaker:** un seul chemin d'anonymisation, inférence GLiNER PyTorch ([244dc96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/244dc96558aed4b9f7c5ca9fc2df39df8f59b4ea))
* réduit le logo pour afficher PieceMaker sans ellipse ([23304b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23304b06a370a3f0787257a0d3821477a9136ae4))
* regenerate package-lock with Node 22 ([30dbb80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/30dbb80fc57a6a20f8a076bdf7754837c9f59238))
* remplace les popups navigateur par des dialogues PieceMaker ([5639fc8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5639fc85037558d5806d764094d288ac137f0830))
* restaure le titre du header sans déplacer les onglets ([6e75b94](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e75b9477e22ae3612dc4f3eeb450536869313fc))
* **sidebar:** afficher le bouclier vert après un scan GLiNER ([9d9483f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d9483f145fd9d090861e7fd3ac0e57c748545e1))
* **theme:** remettre les onglets principaux à droite du titre ([5e69b3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e69b3ccfb238b8bf68ed9a22351c6be92ac0907))

### Performance

* **plugins:** ouverture instantanée des onglets PieceMaker ([963a240](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/963a24024e61d78c757af081bc989466c90a21c9))

### Refactoring

* **dossier:** n'afficher que le pourcentage sur les barres de scan ([4f588e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f588e24d1e454dc862f11740864a7ac82309e5b))

### Styling

* branche les 4 plugins sur le CSS PieceMaker ([f64d641](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f64d641b1b8931e1e5aa62ce5a69ac91ad463124))
* calme l'onglet Dossier sur la règle de design PieceMaker ([5cdc35c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5cdc35c7cfdf28b03711ea39ba8ae0fc07fdbd03))
* **dossier:** nettoyer la liste des tiers ([cbba259](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cbba2591bab9189b88d3dc478b90a9d950b5edd7))
* overlay Mike minimaliste dans un CSS unique prioritaire ([d59bc81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d59bc81632a61856853c5ae0350ccb4b3af9fa79))
* renomme les tokens Mike en PieceMaker ([24e6f6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24e6f6c143d327ad32faa7919af51e2afeb8811e))
* retire les titres d'onglets déjà affichés dans le header ([6660c2a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6660c2ac9bc1123b82cba50f85537c1c138266ca))

### Maintenance

* met à jour les métadonnées du dossier PieceMaker ([f8bc793](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8bc7931db2ff9125a29c76d4dbbbdec14a14346))
* **piecemaker:** ignorer le corpus d'évaluation GLiNER ([931221f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/931221f7ebd3f5133ab78db133c6730dc7233f8b))
* **release:** v1.0.7 ([fec6666](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fec6666615a392f2bd5c88c8a822a0759955f56e))

## 1.0.6 (2026-09-16)

### New Features

* **cli:** install Bordereau plugin in main interface ([0be3c8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0be3c8e3bbe8dd3f7bb07d2adbd848c9f1b09a06))
* **dossier:** open chronology cards in piece editor ([7afefb4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7afefb4aeee277bb053408d71e4e973a7e3858a3))
* **dossier:** restaurer les exclusions et la vue générale ([570002e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/570002e13c268d664ee402b2a6779c15186ca55d))
* **dossier:** retirer l'onglet Dossier et son ouverture au clic sur un dossier ([e0d7bb5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0d7bb5ba48710dce0ab10ea4af54a50e9b14651))
* **piecemaker:** afficher les tiers du dossier ([a2fb6e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2fb6e022f62c6f0c81dc9c307540dccd0fd38f4))
* **piecemaker:** ajouter l’interface du graphe dossier ([b6e91e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6e91e815d097b9770a969fad4573cdca82f73b7))
* **piecemaker:** consolider les personnes morales et les civilites ([9c3859a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c3859ab2b73a3fe7ba273df39852860cead800b))
* **piecemaker:** exposer le graphe sur le serveur ([898d6f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/898d6f8cf8901a924a27095e5f78ce556dfad9d5))
* **piecemaker:** lire le mapping du proxy depuis sqlite ([bf4c44f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf4c44f7cf591ce4f1da49845f94a6349a907643))
* **piecemaker:** proposer un choix au clic sur Relancer ([e2e08fa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2e08fad74923d4fb3dad5f228716a2621c5cb86))
* **piecemaker:** reserver les cartes aux parties et rouvrir le mapping ([de18eed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de18eed0afdf1e406ad54c84a90c93cc649acc64))
* **piecemaker:** stocker le graphe dossier dans sqlite ([3ace2d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ace2d13aad16dc011221caef45b14d449ad3a0a))
* **piecemaker:** trier chaque rubrique du mapping par variant principal ([7c531c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c531c861ff97a02076d4accb06d2925028fa3c5))
* **plugin:** add stamping and pieces plugin ([23251a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23251a90f4d3b1987220faf3026e7bb13ca26b0f))
* **plugin:** aligner l'interface dossier ([be6df2f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be6df2f6e1334701eb1ed2a6a6b849af4ed611e3))
* **plugin:** reconstruire Bordereau en plugin React bundlé ([56892e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56892e789b40ea7384d009ea76bcdaaeb410ed84))

### Bug Fixes

* **anonymizer:** ne pas substituer dans les champs protocolaires ([2d23c4c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d23c4c103c58d626283d3461143433599f2164f))
* **anonymizer:** préserver les contrats d’outils ([1e68e3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e68e3fe646862e8df517eaba043f3794ba73d37))
* **anonymizer:** restreindre le surlignage des pseudonymes au chat ([d1fa7cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1fa7cd23683df0853cd8275ad060892ac596f7f))
* **dossier:** charger le Markdown dans la visionneuse ([0291afd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0291afd0aea2a0a9bc66154270c4b9d95a8ead44))
* **dossier:** ouvrir AGENTS.md dans l'éditeur CloudCLI ([f900251](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f90025100f0abf0200e54674062c51440db66948))
* **dossier:** surligner les dates repérées en bleu ([d0b37ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0b37baa900ae6ec39ba296dc99906ac7c598655))
* **dossier:** surligner toutes les valeurs du mapping ([ff339b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ff339b35f3190e28ae7d2942035a4713992e304a))
* **piecemaker:** n'afficher la barre d'anonymisation que pendant le traitement ([9a055b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9a055b39e3f09a35d48fe3e203dee0928f43d29d))
* **piecemaker:** ne plus enregistrer chaque projet comme dossier juridique ([40378de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40378def90e35b5f09c73d3bebfd1db7967b83cf))
* **piecemaker:** refuser un gliner2 incapable de charger GLiNER2.5 ([6761b67](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6761b670975adca150e74141cf764722ce17093a))
* **piecemaker:** relancer réellement le pipeline sur un dossier déjà anonymisé ([24b7a21](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24b7a21f9f5c5ae0b4eb71756f36a2db338c6a60))
* **piecemaker:** rendre GLiNER obligatoire et lancer le scan dans le venv ([aba8cbd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aba8cbdae89007b5f8c56e936138a73d5ac16b80))
* **piecemaker:** réparer la lecture de chronologie et ajouter les corrections manuelles ([b9c98d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9c98d4c895c38bb8e52f34adf3433ec6d26e496))
* **piecemaker:** retire les graphes de la chronologie ([050b05b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/050b05b5f13a535fddb3f6c55f42bd2e3ace1c50))
* **piecemaker:** retirer l'appel au graphe resté dans PUT /mapping ([8d107bc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d107bcfa7b4b81c8b436d937446d38cc19178f6))
* **piecemaker:** typer les profils selon la catégorie GLiNER ([b3c15d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3c15d27f925de277dc41a18cf1cb5f7800fbfb0))
* **piecPERS_MORALE_7ker:** afficher la progression des relances dans la barre latérale ([40f864c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40f864c680062a0b603079664a309c25e71b0600))
* **plugin:** use the original Stamp tab icon ([99eb4a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99eb4a6afba52983b9eba3c0942aabfbc24fa9a6))

### Refactoring

* **piecemaker:** alléger l'enregistrement d'un dossier juridique ([3e2aad4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e2aad4594c7e4ce0f68e56c06d43edb539aed8e))
* **plugin:** rename stamping tab to Bordereau ([91c2146](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91c2146e8e5975e28cd55c60cb4c18140ae3230e))

### Documentation

* **piecemaker:** mesurer les onglets fichiers et dossier ([63ba35f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63ba35ff0e576f6a057bea9755a21a8aeafaa52e))

### Styling

* **dossier:** aligner les onglets sur le design des onglets CloudCLI ([51e36ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51e36ab744601aca829d8c637057456f43ddd922))
* **dossier:** hover neutre sur les boutons ([d3556ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3556caa24b10fa62b4547f85b53d31352745eb3))

### Maintenance

* **piecemaker:** sortir les tests PieceMaker du suivi git ([b54f264](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b54f26464bf1e305f75ba8df59bd2ba183799e63))
* **release:** v1.0.6 ([0d53f6a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d53f6af09fa4954f5edbfc31ce119a70b78208d))

### Tests

* **anonymizer:** remplacer les noms réels par des noms fictifs ([5a9c936](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5a9c93660913790311432c205bf4d06c7fe77315))

### Build

* **dossier:** déclarer les dépendances vis-network ([29b67c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29b67c629c5770f022886e6b3888b315d922e065))

## 1.0.5 (2026-09-14)

### New Features

* **piecemaker-library:** bouton de création de skill/agent avec popup ([02fa0e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02fa0e49dd74c2491428eb8e1336d261602be2f4))
* **piecemaker:** affiner la sélection d’anonymisation ([0e4fc12](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e4fc1266027ce38690b7d4f3935ae8f23fa4080))
* **piecemaker:** bouton Agents.md à côté de l'onglet Chronologie ([564d8e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/564d8e12c5c8c3d1c7478f4712bcb57d177b3559))
* **piecemaker:** bouton de création de skill dans la Bibliothèque ([341a13f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/341a13fba5b149efff3b5cf87648f85f3dbc33a6))
* **piecemaker:** lanceur d'anonymisation en barre latérale et retouches UI du dossier ([a8661f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8661f5d8728869beb03416c33616a7a3602351b))
* **piecemaker:** propose les types de pièce connus ([d567139](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d567139dcdebd865e7af05aa9da1bd01de2d6429))
* **timesheet:** export monthly history ([28e97a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28e97a1faa22b267d588554697110e87ff181358))
* **timesheet:** rapatrier la source du plugin et l'installer automatiquement ([a1c9154](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a1c915423e7933c7f859457fabd437773c84fc4c))

### Bug Fixes

* **build:** compléter le verrou avec les pairs optionnels manquants ([38d3f60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38d3f60ff3c88cefb71b26fdf3d4e7bf9fa75e9c))
* **library:** classer les MCP de plugins comme connecteurs ([f1ff6b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1ff6b78fccb236ddc344a76d64d28a440e976cd))
* **library:** keep glass effect on tab groups ([77c3ffb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/77c3ffb0a32bff53f05cee4ac847054ce1b75e3e))
* **library:** match primary and secondary tab styles ([c55df4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c55df4ac7d0408942fddad36be54a64b281e7e83))
* **library:** preserve scroll position on toggle switch click ([87418fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/87418fd5f5062b529067417abb48503b4692a356))
* **library:** shrink-wrap primary tab navigation ([c999d8b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c999d8b5127e108292a2b3195b9cf8d88d442ac5))
* **library:** stack tab groups vertically ([8faadce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8faadcee2c862163f66156f8712fc0e8ac6cc9b2))
* **piecemaker:** ajouter le rendu des commandes de skill ([aab0a9c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aab0a9c5386682cecde57cc423b5f59c41180a3c))
* **piecemaker:** garder le dossier sélectionné et peindre l'onglet Dossier de suite ([790dff6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/790dff648c5b9165b48ac5f46cef67a1e066f3ec))
* **piecemaker:** masque le surlignage dans la chronologie ([4dc8d5b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4dc8d5b46a087662957d69a664df1c633d3dc984))
* **piecemaker:** rendre la reprise du pipeline convert+scan durable après un crash ([2cfb741](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cfb741d903922c7fbc85d7c13f18ca7ba34b770))
* **piecemaker:** skip unused Graphify viewer render on chronology GET ([c653120](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c653120d7744f8e18f39d15c8eebbd464d3ff575))
* **piecemaker:** stop redundant Dossier tab fetches on load and tab switch ([75f4e9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/75f4e9a01e33edac12249d26d2645ba393147a4f))
* **piecemaker:** trier les personnes citées ([79bc5ec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79bc5ec35f273c392b5369c09a6652fee959285f))
* rebrand release name and changelog header from CloudCLI UI to PieceMaker ([8108883](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8108883786091128eb8c0b278d4b9688657d30a6))
* **release:** restaurer le passage du jeton npm perdu au merge CloudCLI ([7013580](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70135809d78910c7286aaf075a44cc9726e7bd14))
* **settings:** remove about navigation button ([21351ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21351ff066bd15c61dc69c9758b03bb47beaa138))
* **timesheet:** add first column padding ([367de2a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/367de2af5c2243712a3963170fb94192b38acc58))
* **timesheet:** add table edge padding ([8fe99d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8fe99d21f6e0a3f71a689b43035a762049f9c1fe))
* **timesheet:** align table cell spacing ([d463079](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d463079763e706d1e07fb77ca4aed6c125b3fa36))
* **timesheet:** download monthly pdf directly ([88d1327](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88d13271658f982dd9f4604447fa36a25c4817ca))
* **timesheet:** force pdf text black ([689153b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/689153b62e834615ceddadfb9045801fa4f359f0))
* **timesheet:** render pdf as monthly table ([9480397](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/94803978fafe5468e992ca5922373cda88f48f0a))
* upstream electron build bug ([d0083ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0083ab1dbb3ce565a79d32312860c7b25dc4e5c))

### Performance

* **piecemaker:** parallelize independent I/O in GET /repository/case ([743d1a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/743d1a6a012df8ac07a8c801d9247738965ad04e))

### Documentation

* **piecemaker:** procédure de remontée upstream et règle de survie du proxy ([a4bab7b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a4bab7b8852b0315a1aa480c81b9da75343e6e00))

### Styling

* **piecemaker:** alléger la fenêtre d’anonymisation ([d6368ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6368cebb99b309765e3e03a35e092dc6bda51d1))
* **piecemaker:** apply Mike design rules ([be48b34](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be48b34fd630ca255602394452739a878d66816d))
* **piecemaker:** increase interface font size ([1f115f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f115f2b4101ca8085117d033e69b15a02bbaa26))
* **piecemaker:** increase text utility sizes ([9fdc0b5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9fdc0b5fbd184d9f03fa9d12afe80cc9840850cd))
* **piecemaker:** normalize hover palette ([9faa507](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9faa50787f55d2dd89966bc33254a195aee108de))
* **piecemaker:** refine left pane surface ([6e748c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e748c6ea8f4ee7d99da7eb9fa94ad7cc566f381))
* **piecemaker:** unify plugin surfaces ([a9f5f7e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a9f5f7ed9e4bbaedf193b0accae662ca81faaa2d))
* **piecemaker:** use Garamond interface type ([5e982cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e982cbb9a05caafbd152ae706f07b687c7f8dad))
* **timesheet:** match library icon design ([0b6b97d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0b6b97dca147fe11a12e92576f59eeaab066dccb))
* **timesheet:** mirror library styling ([30d8bf1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/30d8bf1d0c1a7277ab5637ba6f8d081296fc54a4))
* **timesheet:** remove blue from icon ([4ed0923](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ed0923c4ec85311b2f587059872cae060d8e61f))

### Maintenance

* **dossier:** régénérer le graphe juridique Graphify ([53922a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53922a2fafa5d10af8d4b4e99af5166b5cc81cd4))
* **piecemaker:** régénérer les overrides i18n et le verrou après la remontée ([23214f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23214f0fdfee16b2cee7fd4f4d06012e570eff89))
* **piecemaker:** supprimer les sauvegardes mortes suivies par git ([6c98872](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c9887206ca687e79ea4c2bbd056795ac2879e94))
* **release:** v1.0.4 ([7f14fae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f14faef8cc81c50e8561fdddb68afde87544b11))
* **release:** v1.0.5 ([6c0ab8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c0ab8e6dc8ff378ff737627a4fbce352a307e5d))

### Tests

* **piecemaker:** garde-fou contre la perte du correctif d'amorçage au merge ([f7d7da4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7d7da49deee8868088b2b348f0c2bba2dcd069e))

## 1.37.3 (2026-09-08)

### New Features

* **chat:** recall sent messages with arrow keys in the composer ([#1238](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1238)) ([ad8ed49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad8ed49d08d53b3601299a6386815f31642e6108))
* **codex:** expose GPT-6 Astra model ([#1289](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1289)) ([503a8bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/503a8bff08f37fd8fd17eee33d68b75e70dc3214))
* **i18n:** connect remaining hardcoded UI strings to translations ([#1192](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1192)) ([74829fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74829fbc0bf65de1acc7175faf56641f1c2c2432))
* **sidebar:** draw a Conversations row the way a Projects row is drawn ([#1157](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1157)) ([84ed0c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84ed0c52e941eeb1f591704d8c1604287e8cb0ef)), closes [#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)

### Bug Fixes

* **agent:** read the model catalog's own shape, not a wrapper ([#1159](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1159)) ([7207745](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/720774516f22bc3bfd7bf5a568af9c691a41f21a))
* **chat:** keep an option label containing ", " as one answer ([#1249](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1249)) ([e01cd06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e01cd06b14a38263998accb0f38f8f412c1f50fb))
* **claude:** ignore <synthetic> model placeholder when resolving session model ([#1207](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1207)) ([eff5611](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eff56110ebdd3223e04f3bb38ab88bf40986eb04))
* **editor:** syntax highlighting for .mts, .cts, .mjs and .cjs ([#1223](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1223)) ([e4af56a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e4af56a297da3e73182311b5bb2780acd63633f4))
* **i18n:** add missing delete-dialog archive keys to all locales ([#1162](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1162)) ([602a394](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/602a394de64dd9087f856f3fcb8ff9c1dba3aeed))
* npm release it and README ([10027f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10027f800d36b708af60d8b1f3f811db660cda6f))
* npm release-it and README ([ea88062](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea88062149cfb8253792e45047d14ce2a980e41f))
* **opencode:** list OpenCode Go models with reasoning variants ([#1265](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1265)) ([542fe4f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/542fe4f3382a0bd83f77998b02869dc4fecc3569)), closes [#840](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/840)
* **release:** expose npm publish failures ([#1271](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1271)) ([6b38e6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b38e6dcb8fd3aa5166b63d2b87f3fbee5ceab35))
* **sessions:** keep an archived session archived across a rescan ([#1220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1220)) ([49dbf27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/49dbf27e3341bb6f52c4f9e8fe4077fa70a605a1))
* **skills:** a plugin that ships commands keeps its skills too ([#1274](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1274)) ([807e914](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/807e91460c74decde1b5755d6db6dfc10da1f1ef)), closes [#1273](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1273)

### Maintenance

* **release:** v1.37.3 ([dd59c8b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd59c8b703683cc949dc2979eb3020de34b3a2d9))

## 1.0.3 (2026-09-14)

### New Features

* add Mistral AI provider backend support ([5644142](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5644142e49c0353d5ccefbb95cf16de78b7ea667))
* add Mistral AI provider support ([48fae2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/48fae2e6e866f0a5aa0d7327b60e6872ab731d97))
* **citations:** titrer et vérifier aussi les articles de code ([added08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/added085c2da12e31ac27116d10320e706f58e5a))
* **citations:** titrer la visionneuse avec le titre de la décision ([42734a8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42734a8fc0611ed6cb70dcd8d0c4c00a0719743f))
* display MCP Legifrance name ([79ebe3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79ebe3aa414371c0fb017c87b0f5b04ce0d89375))
* **dossier:** enrichit les profils de sociétés ([a3058df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a3058dfffd7acd2a96060b85058279212eb71cad))
* **dossier:** présente le mapping sous forme de profils ([b1042dd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b1042dda449fd35b173614e7898bf2909246042a))
* **dossier:** promote Chronologie to a top-level tab, minimal mapping badge ([37b1732](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/37b1732c4540d5d1199a318fb19e02f5cbe30f20))
* **graphify:** expose le chemin des pièces ([7d2732c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7d2732c8a65911b6feda2396d86d0c74c28c6028))
* **library:** add centralized catalog with editable native sidebar ([ad21de0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad21de02df9890ddd82e6449412c48a0646ac54f))
* **library:** manage plugins with skills ([eb848be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eb848bed25d2a45ff42077b8c076e19e8e4eadab))
* **mike:** brancher le catalogue d'add-ons et le dépôt claude-for-legal-fr ([84e3ffd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84e3ffd3d61b147d60dbb04b366720c10602493e))
* name Legifrance MCP plugin ([5dbda29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5dbda2922199b5269100e8ba1158d5340fda87d7))
* **piecemaker:** absorber le socle PieceMaker-Installer dans ce dépôt ([b532312](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5323128c3ced9392ec0587dd1ed90d07e6bfa7c))
* **piecemaker:** activation par dossier des MCP, plugins, skills et agents ([2480d51](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2480d5188d71b704f88eb90e03ad46c40fd29f30))
* **piecemaker:** add multi-provider library skills ([f8e1343](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8e134381bb5ca915ec509ed65acf57e0f17725c))
* **piecemaker:** add timesheet backend ([0a179a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a179a0033aaff30366b5d14c956f55be0e9b1ff))
* **piecemaker:** affiche les personnes comme boutons ([9176622](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91766222858d881b30c557559bd5bb0d24ac0c4c))
* **piecemaker:** ajoute le mapping et les parties dans Général ([41be532](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41be532ba767146a3123414bdc6fbb57b9c15fdf))
* **piecemaker:** brancher le harnais de citations sur le proxy PII ([c875fb9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c875fb9ff4457e03598cd342899c1fa1c821f7e9))
* **piecemaker:** commande unique piecemaker qui installe, met à jour et lance ([a11983e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a11983e279a3bb5dc53b173714aa5dbe4ec916ad))
* **piecemaker:** enregistrer le dossier sélectionné dans la barre latérale ([c11e381](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c11e3814f99095478037c2fc1b0e02f028012277))
* **piecemaker:** fork CloudCLI et anonymisation PII par proxy local ([96283ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96283ba11310e3bc18dc40db32c8cd8782483bc3))
* **piecemaker:** guide la création du mapping ([714b4d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/714b4d86c3b2cbd7226afc71dd27cb41317be1e2))
* **piecemaker:** installer les composants du socle nécessaires au dépôt ([8fdcf3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8fdcf3a2e1cc85abb6e768fddf511a018b525423))
* **piecemaker:** intégrer les citations vérifiées et leur visionneuse ([d6a3276](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6a3276657c14202cb9a3034fabd3501bc8f4e38))
* **piecemaker:** intégrer MikeSidebarNav, MikeViewer et MikeWelcomeViewer ([3c3bee6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c3bee6592af9268b225da94408db675f6860dd0))
* **piecemaker:** launch cli in pwa window ([be5f0ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be5f0ac25ac86acd75a7922960411ed71ce3cfc8))
* **piecemaker:** lever la protection au niveau du dossier, pas pièce par pièce ([d83b970](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d83b97055da27ae8287bc4ebc9c355d3ff9341c1))
* **piecemaker:** lever la protection d'un dossier depuis l'onglet Dossier ([ef7415f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef7415fc25739084618f9961889b524f0557439f))
* **piecemaker:** mike integration ([cdcd180](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cdcd1804a4ec90216ffb9b3c424fdf134e7ad326))
* **piecemaker:** monter la visionneuse Mike dans l'arbre React de CloudCLI ([cf191f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf191f8fa7784381d064c48c7befb446ba44ce0e))
* **piecemaker:** monter les entrées Mike dans le pied de la barre latérale ([6838959](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68389597af82d4ea73bcb36c473693205384b07c))
* **piecemaker:** poser une icône PWA vérifiée sur le Bureau macOS et Windows ([585a96b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/585a96b6d971ab02d4bd4cc56f447348aa699098))
* **piecemaker:** remplacer les iframes Mike par des pages natives CloudCLI ([a1e34e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a1e34e47453e6d59f2de23cc0a51c54249b736f5))
* **piecemaker:** reorder workspace tabs ([513aa2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/513aa2e0f8a2f289ee05df3ddbdb555076fa3494))
* **pieces:** pipeline d'anonymisation étendu à tout le dossier, progression en pourcentage ([f6c694b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6c694b5ab55544329aa0cd22bca6fe6b52014dc))
* **protection:** ne protéger que les PDF et les images, refuser les secrets d'environnement ([c26053a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c26053a91e910c8ad09b12073b6f54bd67b658fb))
* rename Légifrance MCP display name ([1943aef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1943aefebbdcc88deda545c124f3cd7dcaaf4c50))
* replace Mistral logo with gradient SVG icon ([c6fa797](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c6fa797d57e534c7ffdb7128bfb1c6c210636f43))
* **sidebar:** cache anonymization status instead of polling ([21c5aa6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/21c5aa61dfa6f877c4702e220be637d953cf01e2))

### Bug Fixes

* **anonymizer:** aligner le surlignage sur ce que le proxy code réellement ([703999f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/703999f44c1654a6ce31deb14c0be0480eaff1f5))
* **anonymizer:** surligner les identités sans tenir compte de la casse ([0f928c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f928c28f18a121e985c414aff900dfb5d9a458a))
* **anonymizer:** surligner toutes les orthographes d'une même identité ([98e4c78](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98e4c78f3cd20585015c678431cf52e0ea77ce37))
* **chat:** refresh skills when reopening tab ([1912ef6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1912ef616b2630f2437f943c2d0d66a661a92638))
* **commits:** ne plus bloquer un commit faute d'identité utilisateur ([4a2482b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a2482b807be6832f31380501762e18ff335d37f))
* **dossier:** keep dragged profile links after save ([50c4285](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50c4285323c575d0d806af441e5c995a2ff8bfdb))
* **dossier:** persist profile edits ([d3ccf89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3ccf893be0d7551ea796db655c5d614e43255a4))
* **dossier:** retirer l'onglet Pièces de la vue dossier ([a87f4ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a87f4ced8a20820a061446394a1af8078956ed22))
* fully regenerate package-lock.json from scratch (missing nested deps) ([b8a72a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8a72a275fd4d727cb26951c5fc6d2c8d2a1984c))
* honor connector display names ([30c2387](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/30c2387694ae709ecc4ecff2740097ba68dd4eca))
* keep Mistral text label in agent selector button ([8707612](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8707612b4577362af9b8feb95a1fa64d0d547896))
* **mike:** rendre les espaces Mike indépendants du dossier sélectionné ([b8d4175](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8d417561dfd23362138f590c452533747f511c4))
* mistral-sessions ([c99cf5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c99cf5c2677f7d8c032826f096956f989c2152d3))
* **mistral:** use OAuth CLI login ([3cd363a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cd363a116a28d70ae5f3fcca1bbc05d567c779e))
* **piecemaker:** ancrer durablement la navigation Mike en bas de la barre latérale ([81193ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81193ed2004f680dd392e4896db760149935b8df))
* **piecemaker:** clarify chronology labels ([1484e12](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1484e12936fac5d76b15d7938c5ea1f6d8ded5c1))
* **piecemaker:** edit chronology people ([574c360](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/574c360ebb3dac467f0c666b308f616c06c58aab))
* **piecemaker:** harden timesheet extraction ([0ad2df3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ad2df38aa4d7c4355b42d283efe04fbddf6058e))
* **piecemaker:** hide timesheet internals on refresh ([851354e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/851354ef3f0dccfdcca614faf656e128d20d9991))
* **piecemaker:** install workspace skills and subagents on activation ([91947ef](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91947ef545ab631580bbfa6ae4bb07e88d7826e4))
* **piecemaker:** intégrer la sélection des dossiers ([1f6f36b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f6f36b912cb611dd1de2927275ac30e159c8744))
* **piecemaker:** monter la racine Mike sous ThemeProvider ([1013010](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1013010c4f1c785ee0c857558845aeed863cb97c))
* **piecemaker:** open chat when selecting a session ([38e3d2f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38e3d2f8468709760c2022f1c2a421bff6646819))
* **piecemaker:** ouvrir le dossier depuis la barre latérale ([fbcb5f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fbcb5f88af17f579eb5274157614e19b507a520e))
* **piecemaker:** place library before browser ([0fbd2a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0fbd2a063448ba4394f3c5d23d5919de53062626))
* **piecemaker:** refermer la visionneuse de citations quand on change de dossier ([6be53cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6be53cde93330b44d4c6798a16fb5718c2601db4))
* **piecemaker:** refuser l'installation de LiteLLM, qui doublerait le proxy PII ([f7e0894](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7e0894e0c501d0cdaca6002c2261b1edf991a1f))
* **piecemaker:** rename document index fields ([0f4f91f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f4f91f93c92338fa8ce1e4e75ef84e1a360b7fc))
* **piecemaker:** restaure le timeout GLiNER à 500s avec une relance avant fallback ([065b168](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/065b16885624f70eda66f44bd1aec6085f2839b0))
* **piecemaker:** restaure les personnes indexées ([291dfb8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/291dfb8f6fce1a452eb8f436b89fb4396a30d533))
* **piecemaker:** retirer l'injection de paragraphe CLAUDE.md et ajouter l'amorce Windows ([9b24dfa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b24dfab7dd5f313f046015c6c4b310e30125302))
* **piecemaker:** ship the library plugin SVG icon ([e43f436](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e43f43638d38e79c64c7f60c56ac7b3bbb441f9f))
* **piecemaker:** show indexed people in chronology ([8d44e2f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d44e2fc60aefad993840b36197cb6d527bfa002))
* **piecemaker:** suivre les releases du produit ([154fdf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/154fdf064f8878e114210773a1624717dafe4fd9))
* **piecemaker:** supprime le timeout de 300s sur le chargement de GLiNER ([0a8337b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a8337ba99eb3dc8fabf75bf68872e6152dce724))
* **piecemaker:** un seul proxy PII, sur un port qui ne dérive plus ([25a3cb7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25a3cb77e9783cc224f82cb1929467a75d19e06a))
* **piecemaker:** use sidebar selection for dossier ([a7e7bd4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a7e7bd446dee133f2c79dfd0fd45a44f1a1ac42d))
* **pieces:** pourcentage continu markitdown→GLiNER au sein d'un groupe ([6e7c76b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e7c76bd4415b829d94f213f0d04553cdab00e9c))
* **pieces:** retirer le plafond de 200 pièces par traitement ([33734c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/33734c58572f6e2f8447bfcabcbeed66dfc71f74))
* **pwa:** retirer crossorigin=use-credentials du lien manifest ([9dd8d4f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9dd8d4fa71a88eca60c1ebf8ec5b8b716d22c242))
* regenerate package-lock.json to match package.json dependencies ([e29f9bc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e29f9bc9eda2be0cbc8797d48e2f9cc38adcbb82))
* regenerate package-lock.json with npm 10 (Linux) for CI compatibility ([31ebdf3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/31ebdf3def85b0e7b8b0fdcc2b4876f258ab7628))
* regenerate package-lock.json with npm 10.9.8 (matches CI Node 22) ([15a5ffe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15a5ffe8d099ea29594da7a150dd65977383ce7a))
* restore Legifrance MCP display name ([fb31f1b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb31f1b8d61abe4ab3ee7d39bd375f6b48417728))

### Performance

* **dossier:** précharge les vues juridiques ([a4eec9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a4eec9d0450e9f103cd9263effe68dc316218e57))
* **piecemaker:** mettre en cache et paginer les pièces ([bbc7a03](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bbc7a0394a5fee991ac04c562f9eb64f48fdb62e))

### Refactoring

* **addons:** de-brand mike/ to addons/ and externalize its strings to i18n ([791b9d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/791b9d6ad202e936444d50e2802db39448560bd8))
* **mike:** aligner la structure native sur celle de Mike ([f0bbdd2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f0bbdd20d1d65f6fff05c001134b36f5c6618177))
* **piecemaker:** remove retired Mike tabs and iframe integration ([7844f64](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7844f64708813582a41df9168d836292d5b07d19))
* **piecemaker:** retirer l'ancien proxy PII Python externe ([d0643a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0643a5cba63db914c8cf1dcbc3397f0eab90834))
* **piecemaker:** retirer la dernière mention de l'ancien proxy Python ([43b79c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/43b79c43aa8c5ad26cf699b565bed290bb56974a))
* **piecemaker:** retirer LiteLLM, tout passe par le proxy PII local ([f5923f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f5923f90c3ff4f012d0422083da0efc8119a6f12))

### Documentation

* adopt release.yml as the single release pipeline (npm + GitHub Release) ([f713820](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f713820f53d5e673e6c36959877a63bb6c08e434))
* documenter les releases PieceMaker et CloudCLI ([0c9b0a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0c9b0a45cc23a685825f3cbd9c1e53d75af6b0b2))
* **piecemaker:** ajouter un README dédié avec les commandes d'installation ([fd74d28](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd74d283e9c508dd8e8aab991487375fa5fb1ab4))
* **piecemaker:** décrire les trois couches de protection des pièces ([46cebf1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46cebf1b2c5fc6f66a4a582a451bc5f578bd82ca))
* **piecemaker:** lier agents.md à claude.md et n'installer qu'une commande ([e7cf5ae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e7cf5ae2d3b8906bc8da5714b04db84fc32600ce))
* replace npm install with universal bootstrap one-liners ([3b8e2b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b8e2b836e997d3743691522499f937f882846b3))

### Maintenance

* bump version to 1.0.1, document npm publish process ([d5aac62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d5aac62f16197540819415a9211ba2bf63668c6e))
* **piecemaker:** masquer le badge GitHub star via product.config.json ([ff004df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ff004df496a8a2b27d2db3dacac29485a913002c))
* **piecemaker:** retirer la logique d'arrêt du LiteLLM résiduel ([51c6682](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51c668262403845aaf80aedb29784609c2da962a))
* **piecemaker:** retirer le bloc d'instructions de dossier juridique du dépôt de code ([62c29a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62c29a0f44d47775b0f07e52563e0150159555ae))
* **piecemaker:** retirer le script de réinitialisation du mot de passe ([d90f888](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d90f8887c00ce28c7de1dc7c6d94067067945e22))
* **release:** v1.0.3 ([50fb91a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50fb91af910ee7faf22660986728bd327a70c051))
* separate user mapping changes ([5306c48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5306c482c1ef8e9e74f572ae8e9e95a355b0c98b))
* set initial npm publish version to 1.0.0 ([726cf7b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/726cf7b7aa62d46eedbb77e973330225de39d0d6))
* sync package-lock.json with package.json ([3e9ec36](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e9ec36ced2fb94d54b6ab608d224400d0203847))
* sync package.json to already-published npm version 1.0.2 ([73f881a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73f881a9f98d7bd375478f80c821e35d58784dc2))
* sync pending changes ([5821a7b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5821a7badb19fec4e8675979e2c55b0e96aa4ade))
* untrack CLAUDE.md, keep it local-only via .gitignore ([f032a82](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f032a8272550728b890ec920a368123b1f8e41fa))
* update PieceMaker case metadata ([e840dbe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e840dbe88a1063fec7a567f4f139ef6192a8f9ba))

### CI/CD

* **piecemaker:** add public github package release ([7a32fb4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a32fb440c7a043a4eee714c76dba65387cac267))
* publish package to npmjs.org instead of GitHub Packages ([eca9e50](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eca9e5064e068cfa3f7d2b1a99f458fe28f20886))

### Tests

* **piecemaker:** couvrir les routes de levée de protection ([52de29a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52de29a47d61e51638545f8549a10195d9d18e62))
* **piecemaker:** rendre le test du sélecteur de workflows indépendant du minutage ([941e2f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/941e2f193a849c2ab6430928aaef597dbd9ae6cd))

### Build

* library plugin ([7da5c33](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7da5c33437a9e88b10e1405d4504efa8770ae100))

## 1.37.3 (2026-09-08)

### New Features

* **chat:** recall sent messages with arrow keys in the composer ([#1238](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1238)) ([ad8ed49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad8ed49d08d53b3601299a6386815f31642e6108))
* **chat:** unify provider workflows and improve transcript performance ([#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)) ([0008914](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0008914b97af7dec4e76685a7f21336b6673ed69))
* **codex:** expose GPT-6 Astra model ([#1289](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1289)) ([503a8bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/503a8bff08f37fd8fd17eee33d68b75e70dc3214))
* **i18n:** connect remaining hardcoded UI strings to translations ([#1192](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1192)) ([74829fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/74829fbc0bf65de1acc7175faf56641f1c2c2432))
* **sidebar:** draw a Conversations row the way a Projects row is drawn ([#1157](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1157)) ([84ed0c5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84ed0c52e941eeb1f591704d8c1604287e8cb0ef)), closes [#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)

### Bug Fixes

* **agent:** read the model catalog's own shape, not a wrapper ([#1159](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1159)) ([7207745](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/720774516f22bc3bfd7bf5a568af9c691a41f21a))
* **chat:** keep an option label containing ", " as one answer ([#1249](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1249)) ([e01cd06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e01cd06b14a38263998accb0f38f8f412c1f50fb))
* **claude:** ignore <synthetic> model placeholder when resolving session model ([#1207](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1207)) ([eff5611](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eff56110ebdd3223e04f3bb38ab88bf40986eb04))
* **editor:** syntax highlighting for .mts, .cts, .mjs and .cjs ([#1223](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1223)) ([e4af56a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e4af56a297da3e73182311b5bb2780acd63633f4))
* **i18n:** add missing delete-dialog archive keys to all locales ([#1162](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1162)) ([602a394](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/602a394de64dd9087f856f3fcb8ff9c1dba3aeed))
* npm release it and README ([10027f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10027f800d36b708af60d8b1f3f811db660cda6f))
* npm release-it and README ([ea88062](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ea88062149cfb8253792e45047d14ce2a980e41f))
* **opencode:** list OpenCode Go models with reasoning variants ([#1265](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1265)) ([542fe4f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/542fe4f3382a0bd83f77998b02869dc4fecc3569)), closes [#840](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/840)
* **release:** expose npm publish failures ([#1271](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1271)) ([6b38e6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6b38e6dcb8fd3aa5166b63d2b87f3fbee5ceab35))
* **scheduled-messages:** interrupt a busy run instead of failing to send ([#1239](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1239)) ([4d4631c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d4631c019e8fe61ac462832167a8b1f6175cea0))
* **sessions:** keep an archived session archived across a rescan ([#1220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1220)) ([49dbf27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/49dbf27e3341bb6f52c4f9e8fe4077fa70a605a1))
* **skills:** a plugin that ships commands keeps its skills too ([#1274](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1274)) ([807e914](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/807e91460c74decde1b5755d6db6dfc10da1f1ef)), closes [#1273](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1273)

### Maintenance

* **release:** v1.37.3 ([dd59c8b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd59c8b703683cc949dc2979eb3020de34b3a2d9))

## 1.37.2 (2026-08-18)

### Bug Fixes

* improve chat view and resolve bandwidth issue ([#1153](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1153)) ([d8f7b13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d8f7b1344e5e52a47d97045f26c0e4b842e8d51e))
* introduce fallback for update build failures ([28a4736](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28a4736bcc7546210b655af66c09d066a7e3a20c))

### Maintenance

* **release:** v1.37.2 ([4a05ee6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4a05ee67fd2f27e99bc325ca9449e5ed76272c27))

## 1.37.1 (2026-08-13)

### New Features

* add provider session ID copy actions ([#1040](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1040)) ([4fb7183](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4fb7183ace42dc08d0031316afd89bad28bda11e))
* **i18n:** add complete Spanish (es) translation ([#1090](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1090)) ([61badd5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/61badd58c266a4a914cb45b75e0426a0333560b4))
* **i18n:** complete Korean (ko) translation ([#997](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/997)) ([1f13ffc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f13ffc8371d458388cb72c947c52e8eb9f9bb7a))
* **plugins:** recommend Codex Usage plugin ([#1114](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1114)) ([02302f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/02302f5d0c0487ef4b540c8a7c709333f248c3c4))
* **sidebar:** add recent conversation feed ([#1041](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1041)) ([4ab7051](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ab7051e0da72dad6c3ee65103874fc762eee92e))

### Bug Fixes

* **claude:** remove dead CLAUDE_CODE_STREAM_CLOSE_TIMEOUT workaround ([#1115](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1115)) ([7cea80e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7cea80ecb8975cf49497cc62f95920e8047b214a))
* don't recurse into system directories when building file trees ([#1074](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1074)) ([f1a0e23](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f1a0e23251c80c233cf52c4805cee6e03e3eca85))
* resolve @/ path aliases so the server test suite can load ([#1084](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1084)) ([96edbda](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96edbda5176efba1a60ff4ada2c04d8f2ca3f1a2))
* **search:** match Claude transcripts by provider_session_id ([#1078](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1078)) ([b419601](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b419601d5a124a90f2cf1ccc872b3e3359d49d2a))
* tolerate client clock skew before treating an auth token as expired ([#1085](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1085)) ([a9ad30f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a9ad30f25bcc918ed7aa32223fc2ca8eebf0e0a5))
* update stale Sonnet 4.6 labels to Sonnet 5 in the Claude model picker ([#1036](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1036)) ([c48cad0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c48cad0d2d7e5e9116f144d2587ecf4d37a0e8d5))

### Maintenance

* **release:** v1.37.1 ([f02ab39](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f02ab39d9a26c2c8d121dee5531a33c3a51c2db2))

## 1.37.0 (2026-07-29)

### New Features

* numerous bugfixes and features ([#1037](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1037)) ([973c118](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/973c1183992dc4c53e4d2c17248cb1e729e95a32))

### Bug Fixes

* check CLAUDE_CODE_OAUTH_TOKEN in checkCredentials() ([#979](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/979)) ([2763a69](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2763a694f473aa55134571fa98c2be545760d1f9))

### Maintenance

* **release:** v1.37.0 ([b42a91e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b42a91ec7e0c2b80256327d9c42e3935acc2cbf3))

## 1.36.3 (2026-07-15)

### Bug Fixes

* codex subagents should not appear in the sidebar ([619b591](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/619b591c24cd2d07e83a9c9ea06340b0609ab598))
* remove node_env from electron ([5441bcf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5441bcf7a1087d4e27f825f7f078c618a881563d))

### Maintenance

* refresh better-sqlite3 lock ([#1027](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1027)) ([d025671](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d02567102ac4b8125d3168cdeff5734443444db5))
* **release:** v1.36.3 ([05c7b81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05c7b81e1456dfa95ccbe6afe3c6fdcf30f5699f))

## 1.36.2 (2026-07-14)

### Bug Fixes

* bump @openai/codex-sdk to ^0.144.0 to support newer Codex models ([#1001](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1001)) ([3ad7269](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ad726996c3552e3c68970014914cf0108ee09aa))
* harden docker cloudcli install ([cf95f91](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf95f9142e6293106d2fc6672498abd126d72952))
* validate X-Refreshed-Token before storing it as the auth token ([#971](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/971)) ([574ac30](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/574ac304c292d2b382ac94331b3daf4551f9d27e))

### Maintenance

* **release:** v1.36.2 ([84241b2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/84241b22d95c6b3eaade9e26ba88a91fd77ef6e0))

## 1.36.1 (2026-07-08)

### New Features

* **redesign:** skills and MCP action controls in settings ([#942](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/942)) ([5ea548f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5ea548f678a6958870d3052613445f80a4875243))

### Maintenance

* **release:** v1.36.1 ([5de9022](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5de90223276bd93be4bb8573e553fc93801d0486))

## 1.36.0 (2026-07-03)

### New Features

* add Claude and Codex effort controls ([#943](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/943)) ([adcf3b8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/adcf3b8d8f14737f96eddca36945a3b0b5c5b144))

### Maintenance

* **release:** v1.36.0 ([900895d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/900895d03d3b2513509250a7011ac57ea0265e48))

## 1.35.1 (2026-07-01)

### Bug Fixes

* preview video on new tab ([#933](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/933)) ([208ddf0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/208ddf09d6d36f2fa59fde8b30b1bf360fbc6220))
* remove obsolete semantic helper release jobs ([51fa983](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51fa98372d65af3e9428f84db80b6a12a787693c))
* resolve mobile shell issues ([#923](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/923)) ([46415c7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46415c71146b7accfa0b5e62576084fddfd71d95))

### Maintenance

* **release:** v1.35.1 ([2f29096](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f290967927f5f5da45a4baaee42245bbf7a2832))
* remove computer use ([e0d150c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0d150c704f3a16a9164859559a968e3b823e23f))

## 1.35.0 (2026-06-29)

### New Features

* add Electron desktop app ([7f36926](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f369263d2b4e9c84d00065b9dd5bdeb631d4dd4))
* **chat:** derive activity indicator from per-session state and unify provider lifecycle events ([58c3878](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58c38781ccaee6b239bf3c77f544dcb563d4c74e))
* **chat:** unify session gateway with stable IDs and a single WS protocol ([e744d1a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e744d1ad15e972f3bc155ac5db4a3810d0f3863a))
* **i18n:** add French (fr) locale ([#878](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/878)) ([3b5fe56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b5fe567c9c10d778178f41f9994aa410de6e2b1))
* play sound for pending tool requests ([#918](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/918)) ([fcdd65d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fcdd65d91a1b8d473ad871f7fe89ea4634b26059))
* render changelog as markdown in version upgrade modal ([a444848](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a44484896dea8c617f30f0ad14e02ddc3edcfaab))
* **sidebar:** improve running session state tracking ([328eef1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/328eef1075a31e7376371dc5f31bffe168ae0955))
* **skills:** add provider skill management ([#909](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/909)) ([e146e25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e146e250f0ac29259c1bea03ac3e4b8b32c9ce1c))
* **version:** warn when the server was updated but not restarted ([#898](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/898)) ([4740414](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4740414b11dabd8b44968b81377b5108ff95626f))

### Bug Fixes

* changes provider logos to svg for fast load ([69df888](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/69df888c9d0d6a32405834b2e638cbd9bb7ef79f))
* **chat:** prevent chat interface crash on malformed AskUserQuestion payload ([#920](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/920)) ([9558c32](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9558c32453b87c6d0ebb13d3be41c3360a1c7bee))
* **chat:** prevent normalizeInlineCodeFences from breaking adjacent fenced code blocks ([#903](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/903)) ([b8fda9c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b8fda9c398cdcb9adb57d1019ec1f43911a9a268))
* **chat:** sort messages appropriately ([a155b0b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a155b0ba27457ba6160a82d4b04a47c462aae53d))
* **claude-sync:** skip subagent transcripts to prevent main session corruption ([#854](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/854)) ([1e8ed2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e8ed2df4ecc785c35efb8302944de1e5cc93fd9))
* correct notification session id ([2b34c27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b34c279c0b0ecb8850b81bd554a82ef4c9f60f6))
* create one unified function for frontend session processing ([0300bd8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0300bd8f868abf43051ea2cbabdcbacf21c4fdb6))
* **i18n:** add missing sidebar message keys to all locales ([#896](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/896)) ([b10a676](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b10a6764d821548c6108f7b1ce67ed475f0aee1e))
* keep running-session polling active ([ed7e44e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ed7e44e0838f02ea72aa271c8f9be6b6506e93fd))
* normalize project session payloads ([8e07bc9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e07bc9a067e45d424ed28758caf9c9249816b18))
* **opencode:** bind watcher sessions to app rows early ([b80ced9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b80ced9031f0f003dac95a44ad017d0bb0cff9ea))
* **opencode:** pass workspace dir explicitly ([a7ca1e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a7ca1e21016e534844b10b2ce5f9d6aa413cfc7c))
* recover pending permission requests ([fae98c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fae98c22beb8b9be8f3285a4077a115e0db66dbd))
* remove provider specific token usage calculator ([87bec3d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/87bec3dd952c436b527ac0cce8b6fb4e62a87173))
* resolve session provider on backend reads ([b21070c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b21070c274dba6451e9587f39bda7aa4f2b1fbfd))
* **sessions:** canonicalize sidebar ids and timestamps ([ca37bdb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ca37bdb0dfc11626da2627d522830da227ee6074))
* **shell:** prioritize user npm binaries ([#913](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/913)) ([129f7f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/129f7f42f1c8b80d9cf40d0229db7ee21b79d39b))
* **shell:** use correct session id ([8052895](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/805289545e00edc39ce3feb749e7e65a623e9267))
* **sidebar:** align session status controls across layouts ([aaf3530](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aaf3530075475fedc7ee55c2fd56eef32788b27a))
* upgrade gemini logo ([6f7856d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f7856df149f62c0e4e2369cd66f56b68776b99b))
* voice tts format settings ([#919](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/919)) ([8d1f7de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d1f7de3362c721b188694a1f7a38ea440d3bfa8))

### Documentation

* update available plugin readmes ([11e16e3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/11e16e3af16eb617f19b7356a6b680b23a7f2f9e))
* update session activity guard comment ([428d49d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/428d49db5e4fe60e5f5210c3746296caefac3af4))

### Maintenance

* add github issues board plugin ([d5effb1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d5effb193ef5ccbf74d5d3f9d6ab33352002522e))
* add more plugins list ([3e02b5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e02b5c3a8eb045bade7152ac0f675299874b687))
* move tests to appropriate folder ([d347001](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d34700165b9187dd8be5f6b1009a8db48aa2f82f))
* move tests to appropriate folder ([b995f4f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b995f4f7c7ca7a78907534ebc4cb1b202a389a54))
* **release:** v1.35.0 ([10096ff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/10096ff88bb2780bad0084f336b943ed3786f984))
* remove a log ([163a914](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/163a91446b5f3d77c2241f6af6e0bd9f19945df7))
* remove unused modelConstants from the project ([b2878c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b2878c4dc36f04de3d79453cffb34f9bacfb8fae))
* upgrade gemini models ([ee77d30](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee77d30dd13ae00c9aab0b7e307e3c0612506f06))

## 1.34.0 (2026-06-09)

### New Features

* adding Fable 5 in claude code ([a0123a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0123a628319e104f0c037701df7a8d5b5f76754))

### Maintenance

* **release:** v1.34.0 ([63dbeb1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63dbeb18b8f60164992d29c3f4813d9f4c751872))

## 1.33.3 (2026-06-09)

### New Features

* add file tree upload progress ([c02f8cf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c02f8cf0b45863ad50cf0dbe5b1e98742752f2e2))
* signal when chat runs complete ([29a2481](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29a24818af1e7f60d6657faa0a2bcea197ed5381))

### Bug Fixes

* address notification review feedback ([fc8cc5a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc8cc5a025a5e1c5a60fd5e6ff0ef6de788f047b))
* align prism plugin name and id with manifest.json ([de05828](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de05828946cbbe7d7b892ea040eec135d7d8eb6d))
* **chat:** re-anchor initial scroll across lazy content reflow ([1450486](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/145048688da0574a93b61f315af7880088544f05))
* keep editor toolbar in view on long unwrapped lines ([7b72d04](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b72d044229e71dfdf4aaa8fc666fc65621cce5e))
* **sandbox:** prevent server SIGHUP on sbx exec exit ([#792](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/792)) ([cb16540](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb16540db8cd14fe04e1f9f6c6c7667f6f9c2cde)), closes [#791](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/791)
* slash command suggestions trigger at any / in input, not only at start ([#843](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/843)) ([d3fab00](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3fab00b354cb8452da2068b1c2962d841299f0d))
* update naming convention ([68f8945](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68f89458e549031f09915ed5d33cbebed224141a))

### Maintenance

* add prism plugin ([1abaf25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1abaf25099463333a99df8ee7a528979456a63c8))
* **release:** v1.33.3 ([c870be1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c870be1249a52c7ce62e13dbca6f7cf3dc995259))

## 1.33.2 (2026-06-08)

### New Features

* **chat:** open cost modal from token usage ([b5b1cac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5b1caca26c3be3c0f5d9d29c16d6b13ac035c38))
* **i18n:** add Traditional Chinese (zh-TW) locale ([#773](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/773)) ([b0a4138](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b0a41382ffb2a415c56e140a326ce52773faa997))

### Bug Fixes

* do not show model description in chat view ([3495d79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3495d796565f916a66d320327f5555a6f8a158f8))
* include Claude cache tokens in usage ([f6340dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f6340dcdaae5fc3d764b8bbfb7b6f4f207136bab))

### Maintenance

* **release:** v1.33.2 ([fcd835f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fcd835f32159941c2c13291a629545d367124adf))

## 1.33.1 (2026-06-05)

### New Features

* **chat:** auto-detect text direction for RTL languages ([#729](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/729)) ([7db5524](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7db55241f1057cf2bc05d590e8ab0ed4c15a2767))

### Bug Fixes

* file tree concurrency ([#828](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/828)) ([9b69f3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b69f3c60b0b373dfc70d297f937a4aa6b860f84))
* load claude models directly from provider ([98093cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98093cdba6b5bb4d865e8b5d9148a8bb94446d29))
* plugin svg icon sanitization ([#817](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/817)) ([2e67e39](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e67e3956e5bba795f9245f76e7514d835920348))
* recognize claude auth token env ([#818](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/818)) ([2d2c05a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d2c05ad6de6e6c30022e828c784b9a3d046cbc2))
* redact websocket auth token in logs ([#827](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/827)) ([68b4898](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68b489883515a3ded5d0c3b1895fd4525752b4f1))
* remove thinking mode ([#835](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/835)) ([66c13c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66c13c84863cf86eb0df055bced9a60b507c65c4))
* **shell:** disconnect and restart buttons ([#831](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/831)) ([3696e02](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3696e02693ffa808144b1a40fa6d148449f35206))
* show Claude tool result errors ([23e7b4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23e7b4a5333c881cafb92f20815c548a80ea3043))
* **vite:** proxy /plugin-ws WebSocket requests to the backend in dev ([#757](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/757)) ([435e021](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/435e021062d77c838a63560fe5b50f55d98ce258))
* **websocket:** add 30s server-side heartbeat to prevent proxy idle disconnects ([#770](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/770)) ([c0c6821](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0c682150893691735d7100afa0937bed57fa6a2)), closes [#769](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/769)
* **websocket:** reset unmountedRef on each effect re-run so token refresh reconnects ([#721](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/721)) ([2aaadd3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aaadd33ab8058bf210c34df0c44f9473097f2f2))

### Documentation

* add nginx subpath deployment template ([#820](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/820)) ([824c8f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/824c8f4a3810124b5c6117ae71fefe83379f6c27))

### Maintenance

* **release:** v1.33.1 ([026a4a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/026a4a404cf3e3ef6aa6a5f1c09cfa304d7a5ba0))
* update Claude fallback models ([27b7d62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/27b7d62bfc2122d92ecee3e97b2f3fc198706313))
* update package-lock.json ([ae0d686](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ae0d686084a08fe2345c0392c5a4f8c8cb24bc4f))

## 1.33.0 (2026-06-01)

### New Features

* add opencode support ([#762](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/762)) ([cbd9b73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cbd9b73513931b74ef0afd050de0c0354be87669))
* **sidebar:** tooltip for the active-session indicator dot ([#782](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/782)) ([c076416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0764162e75ec46562b22cf6e6e3f596f6212417))

### Bug Fixes

* **chat:** prevent double send on mobile by removing redundant submit handlers ([#719](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/719)) ([abc60f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/abc60f934b09a159e97aeb0d546f6025ee75c746))
* preserve WebSocket frame type in plugin proxy ([#594](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/594)) ([a5331f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a5331f9026a06daeaaa752a9f274e552b4340197)), closes [CoderLuii/HolyClaude#11](https://github.com/CoderLuii/HolyClaude/issues/11)
* refine token usage reporting ([#807](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/807)) ([a318999](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a318999375901dc6d35df9c236bbbcca779d5bc4))
* refresh Claude auth status after login flow ([#617](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/617)) ([1aee381](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1aee3814ce2f31f878a36cbec83cda06e3727158))
* **sidebar:** keep session rename input visible while editing ([#781](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/781)) ([cbe5b11](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cbe5b11f9edf0877406854fdbbe14653476bbcfe))

### Styling

* fix project star button location by replacing folder icon ([#793](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/793)) ([d602524](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6025248d5cc65af287dc69dc2246e94ad5895d2))

### Maintenance

* **release:** v1.33.0 ([22b7f6b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22b7f6b9026355ba3059f3cd15f27ede5e688b19))

## 1.32.0 (2026-05-13)

### Bug Fixes

* add clarification on auto mode ([ce6c59f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ce6c59f4dafbe3d9d0dbf66e4cc29d5881bc9f98))
* enhance regex to correctly parse wrapper file paths for claude.exe ([#741](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/741)) ([c182370](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c18237035487435fd21f24b17bf193f13ba12e51))

### Maintenance

* **release:** v1.32.0 ([f7b4d69](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7b4d69fd183ae0c6c4fb7d568b284271d07f8be))

## 1.31.5 (2026-04-30)

### New Features

* add auto mode to claude code ([2ba1ecc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ba1ecc46edecb74a5b485872b158e37130670c0))

### Maintenance

* **release:** v1.31.5 ([c874d01](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c874d010f9557a576b88f105be15bc2e1bdb9c8e))

## 1.31.4 (2026-04-30)

### Bug Fixes

* bump codex sdk to latest version ([c1125d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1125d195ab234bc97ce94f5ff17a4b039b22b5b))

### Maintenance

* **release:** v1.31.4 ([c9451af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c9451af9cfa2a1afa5aa76df38db299a06539922))

## 1.31.3 (2026-04-30)

### Maintenance

* **release:** v1.31.3 ([ae87043](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ae8704301ff813b3d48bbd9fb08e91276a54995d))

## 1.31.2 (2026-04-30)

### Bug Fixes

* migrations for new sqlite schema ([664f032](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/664f032e94a1927cb2b57223e91db672e59eb896))

### Maintenance

* **release:** v1.31.2 ([57eaea0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57eaea031b169c147b7ca50afdcb3d8bded79320))

## 1.31.0 (2026-04-30)

### Bug Fixes

* **/status:** use CLAUDE_MODELS.DEFAULT instead of stale 'claude-sonnet-4.5' fallback ([#723](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/723)) ([1d0e645](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1d0e6458fd9c8ae0cfbb0418a3aac9dbdde277ce))

### Maintenance

* **release:** v1.31.0 ([56c18f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56c18f4329863c9ba89a415cad6cf15ae6ff111f))

## 1.30.0 (2026-04-21)

### New Features

* **i18n:** add Italian language support ([#677](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/677)) ([b6b934c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6b934c0cf8cc951fa4f2b6a29dd53a4fb2e46a9))
* **i18n:** add Turkish (tr) language support ([#678](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/678)) ([e4ae8a0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e4ae8a02af396e3e70038fd52d38d5733ef1d2fa)), closes [#384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/384) [#514](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/514) [#525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/525) [#534](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/534)
* introduce opus 4.7 ([#682](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/682)) ([653e9b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/653e9b9f3afbe11653dfb973248f1cda132c5a12))

### Bug Fixes

* iOS scrolling main chat area ([c0fe5c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0fe5c633536ceb5fa757f152763b8e72f989cd5))
* migrate PlanDisplay raw params from native details to Collapsible primitive ([1eec963](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1eec9630893e56c8467b1b5a3488d835de600413))
* precise Claude SDK denial message detection in deriveToolStatus ([73b7b42](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/73b7b422eb1e48fac8e552159864ffe987067f93))
* reduce size of permission mode button tap target and provider selector on  mobile ([7314824](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/731482410ee7ad4431c1350ca04497e68083858c))
* small mobile respnosive fixes ([a3a5515](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a3a5515ff220cc3ca3a25bb14754ff3bab1b7763))
* small mobile respnosive fixes ([7a5c34d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a5c34d0d0858da3780fd1eea3d903da34374240))

### Refactoring

* add primitives, plan mode display, and new session model selector ([a90a4a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a90a4a6595b117ea8dc1b8fadc5de56d5421f111))
* chat composer new design ([9f1ab41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f1ab41ced85b2120811c636bf1276ab3830a737))
* queue primitive, tool status badges, and tool display cleanup ([23c1ab6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23c1ab65c79bde73b3901ce6c7ed0f905d6819a2))

### Maintenance

* add docker sandbox action ([c12cfba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c12cfbaffec19e61e653c7efc3e6037fb286c0ae))
* **release:** v1.30.0 ([7a51009](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7a510091e11b08855c1043485817b5a04936832f))

## 1.29.5 (2026-04-16)

### Bug Fixes

* update node-pty to latest version ([24a84d9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24a84d90e4861f2c15c0e98fac531384aa8c2f30))

### Maintenance

* **release:** v1.29.5 ([72686fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72686fd6e8c3eaef919f572e02ba55dfe7787f6c))

## 1.29.4 (2026-04-16)

### New Features

* deleting from sidebar will now ask whether to remove all data as well ([253d5a5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/253d5a5e21fefbad61db880f80b554ce217438d9))

### Bug Fixes

* pass pathToClaudeCodeExecutable to SDK when CLAUDE_CLI_PATH is set ([2a8ef20](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a8ef20e56bc4cbec2a64de063afc72f8bcb2d0d)), closes [#468](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/468)

### Refactoring

* remove the sqlite3 dependency ([50eb6f3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/50eb6f36dff88663e4e45bdcde2b28bc315f074e))
* **server:** extract URL detection and color utils from index.js ([#657](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/657)) ([15bbf5c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/15bbf5c507a8f7f511ac25f3a00850e51bb0db21))

### Maintenance

* **release:** v1.29.4 ([22f7713](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22f7713cb7705b334a5427c8f895a6168aac92aa))
* upgrade commit lint to 20.5.0 ([c68272c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c68272c27e3e601524922bc4c186212018ed816b))

## 1.29.3 (2026-04-15)

### Bug Fixes

* **version-upgrade-modal:** implement reload countdown and update UI messages ([#655](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/655)) ([e36b2e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e36b2e28cff56b6c28707c59d7cac1da3259e028))

### Maintenance

* **release:** v1.29.3 ([185428f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/185428f5fff0f1ba65a6fdc30b73a8a4c128fd56))
* remove unused route (migrated to providers already) ([7e84432](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e8443201f9e9dea22f479b7fdf1d54d48677400))

## 1.29.2 (2026-04-14)

### Bug Fixes

* **sandbox:** use backgrounded sbx run to keep sandbox  alive ([0d8b400](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d8b400f6d2271386702654b9e2c1a4619b195ef))

### Maintenance

* **release:** v1.29.2 ([2ed6d90](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ed6d90cada4b651989a5a1168e9e793f1179790))

## 1.29.1 (2026-04-14)

### Bug Fixes

* add latest tag to docker npx command and change the detach mode to work without spawn ([257ccc3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/257ccc33fd575416229bf35e2fe826076411b6bd))

### Maintenance

* **release:** v1.29.1 ([e2219de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2219dec4d5de64a36ecb0958a2472fa762d7861))

## 1.29.0 (2026-04-14)

### New Features

* adding docker sandbox environments ([4d4b82e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d4b82e12f95af198d1a780929e91cea2abaa2cd))

### Bug Fixes

* **thinking-mode:** fix dropdown positioning ([#646](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/646)) ([ec09d64](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ec09d64c37c9b338be362dce65521b22a7f46b0f))

### Maintenance

* **release:** v1.29.0 ([980e011](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/980e01151c0c5a02dfdfc4fab74da00d01c98364))
* update release flow node version ([e093c68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e093c688dc1cbb4de5bd93e529b8a02ca49e6baf))

## 1.28.1 (2026-04-10)

### New Features

* add branding, community links, GitHub star badge, and About settings tab ([9d8a5de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d8a5de2f479f5a6988906b96e95551f8e1522f1))

### Bug Fixes

* corrupted binary downloads ([#634](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/634)) ([791ba4b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/791ba4beda940ec400270d48099b5e4fffbf1a47))
* **ui:** remove mobile bottom nav, unify processing indicator, and improve tooltip behavior on mobile ([#632](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/632)) ([4014cd6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4014cd65da899c82cbd12d2eb3da16c0e4be6f37))

### Refactoring

* remove unused whispher transcribe logic ([#637](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/637)) ([62da03b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/62da03b5881e138e7c8c66f85c6d5dc651807421))

### Maintenance

* **release:** v1.28.1 ([c102272](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c102272bc4aed5532e27e67006a3e0b6df50f27a))

## 1.28.0 (2026-04-03)

### New Features

* adding session resume in the api ([d097a89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d097a89e88060d87e36f3768d121194b35470fc7))
* moving new session button higher ([4c751ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c751ee451ef972700a721b1a71c3e101514fd93))

### Maintenance

* changing package name to @cloudcli-ai/cloudcli ([56d71be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56d71beea60e0e9c9a63bb89584be2d2ca8216ee))
* **release:** v1.28.0 ([b9f8cde](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9f8cdeebe6f94eab3c8c330c794a388c57178de))

## 1.27.1 (2026-03-29)

### Bug Fixes

* prevent split on undefined（[#491](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/491)） ([#563](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/563)) ([fc99c6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc99c6df113ddf0142b61028b4cc478fe6b5560d))

### Maintenance

* add release-it github action ([b191fad](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b191fade87894917cd60f9b4281a6d601b62cfb2))
* add terminal plugin in the plugins list ([37a32e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/37a32e939ad9d02411a76f96ada7ec0c5c4abc1c))
* release tokens ([4c70024](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c7002428745ecd592a0b58a82bce2c8bb721393))
* **release:** v1.27.1 ([d1e3051](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1e305142b190db0b0badae13a7473dd1a0aaa8c))
* relicense to AGPL-3.0-or-later ([650fede](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/650fedea07009798cc18fc5bb81242a5b08e15e9))

## 1.26.3 (2026-03-22)

### Maintenance

* **release:** v1.26.3 ([2572bd1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2572bd1ecc1aff22bf28d56f7e2d5c374c0308e3))

## 1.26.2 (2026-03-21)

### Bug Fixes

* change SW cache mechanism ([c013116](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c01311652b6fe8db8f2635b85b0593eb50ccd717))
* claude auth changes and adding copy on mobile ([508b1be](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/508b1be70a45108fc3b70855c95785414966c6d9))

### Maintenance

* **release:** v1.26.2 ([6d0d1f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d0d1f5523bdce2dcbe206d8bba4728ed7b72dcf))

## 1.26.0 (2026-03-20)

### New Features

* add German (Deutsch) language support ([#525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/525)) ([404f302](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/404f3020b313fdf47d76d9c0b06180b2601060e8))
* add WebSocket proxy for plugin backends ([#553](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/553)) ([325668a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/325668af93a2973086a7becf205f462dc2f84f63))
* Browser autofill support for login form ([#521](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/521)) ([7c017fd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c017fd3020dd55ba63680ae5d1b5d6bec240725))
* git panel redesign ([#535](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/535)) ([c3f4573](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3f45737815b89aef626f0fc88d9e497e701b28d))
* introduce notification system and claude notifications ([#450](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/450)) ([1088c89](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1088c899c9559b4c72dea662f65027f47d5157fb))
* **refactor:** move plugins to typescript ([#557](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/557)) ([ec1aab6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ec1aab641b95a214648d7c93eb3e1b6c8f0409d5))
* unified message architecture with provider adapters and session store ([#558](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/558)) ([d97db0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d97db0ed6f29c2ec9d30a80c5b69aa97b92ce413))

### Bug Fixes

* detect Claude auth from settings env ([#527](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/527)) ([d049656](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0496567f58c3948fcffabd6dccec13756d6274f))
* remove /exit command from claude login flow during onboarding ([#552](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/552)) ([35e735c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35e735c6c11cc330be5c68e2df6f4d8136ec4717))

### Documentation

* add German language link to all README files ([#534](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/534)) ([dd18a77](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd18a7774118862ba59c3fbff23391eb87da51d5))
* **readme:** hotfix and improve for README.jp.md ([#550](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/550)) ([0ca9e0b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ca9e0b4f6861072f7398769e754923fcaf867e8))
* **README:** update translations with CloudCLI branding and feature restructuring ([#544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/544)) ([24df179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24df1796214403527fb4dc995e177dc3cb4cd86f))

### Maintenance

* **release:** v1.26.0 ([78dba4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78dba4a9785fcc0d164c39fca5871ee041f6eeb3))

## 1.25.2 (2026-03-11)

### New Features

* **i18n:** localize plugin settings for all languages ([#515](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/515)) ([760db68](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/760db68a79b134fec49d4c45809493efffbf7ab4))

### Bug Fixes

* codeql user value provided path validation ([4d17d56](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4d17d56ad1cbd54876f1440870940e0ea6946fc5))
* numerous bugs ([#528](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/528)) ([f9e0886](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f9e08861493eb441aafa32f54de04bb92bd90600))
* **security:** disable executable gray-matter frontmatter in commands ([cf4d101](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf4d1011d4bf1e6708be8326d7cc816753bb9e31))
* session reconnect catch-up, always-on input, frozen session recovery ([#524](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/524)) ([41ca13f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41ca13f87aef464a30a581b5e261cb743f5047ce))

### Refactoring

* new settings page design and new pill component ([a540443](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a54044300ba5d79c088105aaa31739da228ec0cc))

### Maintenance

* **release:** v1.25.2 ([136d320](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/136d320baab0004bf6fc8cad1677f89f25c20160))

## 1.25.0 (2026-03-10)

### New Features

* add copy as text or markdown feature for assistant messages ([#519](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/519)) ([8bbb4b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8bbb4b7f79a442b1ea0321caadd356eea739c181))
* add full Russian language support; update Readme.md files, and .gitignore update ([#514](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/514)) ([d595f65](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d595f65b670e654b60a7ccb9864b2facdf6ef868))
* new plugin system ([#489](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/489)) ([6ceceae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ceceaeba6cd8a5c62e1dfcfe8a1a79726408a7b))

### Bug Fixes

* resolve duplicate key issue when rendering model options ([#520](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/520)) ([91db0d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91db0d2859ad4b88fbe1624010a9bb9f28ea5a44))

### Maintenance

* add plugins section in readme ([2f655d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f655d8b9c2744927bae30c51ee530652130109a))
* **release:** v1.25.0 ([3c67463](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c67463bc7f96dc9b0a6496f08e8b488e47f571e))

## 1.24.0 (2026-03-09)

### New Features

* add full-text search across conversations ([#482](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/482)) ([9f4105c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f4105c3e30d0b95a137f2b9b471e5988f6e66df))

### Bug Fixes

* **git:** prevent shell injection in git routes ([9015945](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9015945af09ce852eea50955b65fcee4fe8985d0))
* replace getDatabase with better-sqlite3 db in getGithubTokenById ([#501](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/501)) ([57126a2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57126a261777fa24f0a05cc62993557b09e0da48))

### Maintenance

* **release:** v1.24.0 ([0d42a9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d42a9f83486694418a531ca44114659754911f8))

## 1.23.2 (2026-03-06)

### New Features

* add clickable overlay buttons for CLI prompts in Shell terminal ([#480](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/480)) ([e0aca84](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0aca8424422954035fc3fbf002a3ea20531d8aa)), closes [#427](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/427)
* add terminal shortcuts panel for mobile ([#411](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/411)) ([99c51c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99c51c6af021fc17dec70f25326e66e3ede071c9))
* implement session rename with SQLite storage ([#413](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/413)) ([88f7a06](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/88f7a06b3f3492bd3c822a349cb728daf7e7ade6)), closes [#72](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/72) [#358](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/358)

### Bug Fixes

* **chat:** finalize terminal lifecycle to prevent stuck processing/thinking UI ([#483](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/483)) ([40e3a29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40e3a290b49d1f8cccce6ea576d739e685da185d))
* **codex-history:** prevent AGENTS.md/internal prompt leakage when reloading Codex sessions ([#488](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/488)) ([4c841db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c841dbd892b7cf2923df40a97bc18022d99945e))
* preserve pending permission requests across WebSocket reconnections ([#462](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/462)) ([6ad0098](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ad00981a3e1b059f6469f0bef5a6402565e3570))
* prevent React 18 batching from losing messages during session sync ([#461](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/461)) ([245da0c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/245da0c8b2b49bde95cdb9d63504ae1a1174ee3d))
* release it script ([7b77a25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b77a2596a3534f28b587811d7f96ff8f362c0a3))

### Styling

* improve UI for processing banner ([#477](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/477)) ([52640cf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52640cf193dae4401d9b4821c0ceeb52a6d219d1))

### Maintenance

* **release:** v1.23.2 ([05ffb63](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05ffb6358665e0ff9d2d9deecd9cc2dfd0bf7856))
* remove logging of received WebSocket messages in production ([#487](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/487)) ([457fa9e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/457fa9e27650110b5ab740d586edaaf4182388e6))

## 1.22.1 (2026-03-03)

### New Features

* announce releases on discord bot ([eec713d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eec713daac8bbe6b6f007670d6a8f0468590084f))

## 1.22.0 (2026-03-03)

### New Features

* add community button in the app ([90a037a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/90a037a23136abe3c1875361818eabfdd0e20abe))
* Advanced file editor and file tree improvements ([#444](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/444)) ([8b5d2f5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8b5d2f51a10e5fe413b15fb31f15e593fbd320af))
* update document title based on selected project ([#448](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/448)) ([b04fae7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b04fae7eb942af114ca0789260c0c8372b19b4a2))

### Bug Fixes

* **claude:** correct project encoded path ([#451](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/451)) ([e892809](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e892809c987060f2e02b1edb7dcf9e082415e962)), closes [#447](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/447)
* **claude:** move model usage log to result message only ([#454](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/454)) ([d38c2bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d38c2bb886171b449e9acebdf9991dc929236cc0))
* missing translation label ([b5e2871](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5e2871f0a2f8574a4377c39c774c69c9b62d3bd))

### Maintenance

* add Gemini-CLI support to README ([#453](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/453)) ([dd0b3c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd0b3c1f251f1b7cbb2a554cbf8549eb3f453269))

## 1.21.0 (2026-02-27)

### New Features

* add copy icon for user messages ([#449](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/449)) ([3708a34](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3708a343601663f651bca502775723f1b1c964aa))
* Google's gemini-cli integration ([#422](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/422)) ([277f02c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/277f02cb09205cd67ce9bc04ccfef0f663b48b9d))
* persist active tab across reloads via localStorage ([#414](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/414)) ([228a16d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/228a16d3b91126a0045af699a0ae571054a32ae4)), closes [#387](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/387)

### Bug Fixes

* add support for Codex in the shell ([#424](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/424)) ([24c1cdf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24c1cdfb2b0f9d4950fbab2423ab19659edda72f))

### Maintenance

* upgrade @anthropic-ai/claude-agent-sdk to version 0.2.59 and add model usage logging ([#446](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/446)) ([b46f231](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b46f231c5cf1d5e6925d25da8e515072428439fd))
* upgrade better-sqlite to latest version to support node 25 ([#445](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/445)) ([8af6d97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8af6d973d5d94a168c89f09e1020a7b723c55afb))

## 1.20.1 (2026-02-23)

### New Features

* implement install mode detection and update commands in version upgrade process ([6c933ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6c933ce72e7ab341421f1c14f05ae2e1054a9fb5))
* migrate legacy database to new location and improve last login update handling ([3c2f701](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3c2f70132935a1c6544d59b60ee55e8f7179056d))

## 1.19.1 (2026-02-23)

### Bug Fixes

* add prepublishOnly script to build before publishing ([f304154](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f304154d015a745c3d4867b7f9d96f621e9f775b))

## 1.19.0 (2026-02-23)

### New Features

* add HOST environment variable for configurable bind address ([#360](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/360)) ([559619f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/559619faf8fb1ee3b402bcdaf522525da11f78f1))
* subagent tool grouping ([#398](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/398)) ([86d0888](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/86d088844e34f8e82c168ffa972ba6e4444050a0))

### Bug Fixes

* **macos:** fix node-pty posix_spawnp error with postinstall script ([#347](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/347)) ([17bacdb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/17bacdb945bef5829efbb8886cf370820fcc72b2)), closes [#284](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/284)
* slash commands with arguments bypass command execution ([#392](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/392)) ([4dab2bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4dab2bfa8e46df9efecebd3d4a4b9e65082f32dc))

### Refactoring

* **releases:** Create a contributing guide and proper release notes using a release-it plugin ([78d07ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78d07ee2027c35a3079e2a0b8eeb169d34b08c5f))

### Maintenance

* update @anthropic-ai/claude-agent-sdk to version 0.1.77 in package-lock.json ([#410](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/410)) ([fa4f653](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fa4f653da5d3ab5e67487d3e0bb99ed7b3e65e09))

## 1.18.2 (2026-02-18)

### New Features

* add japanese readme ([9d56312](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d56312469a84e654c5b6783770669958c4da1f4))

### Bug Fixes

* pwa mode and mobile safe area padding ([fb0a7bf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb0a7bf01a425def44ad4ee782120869d566bdda))

## 1.18.1 (2026-02-17)

### New Features

* **i18n:** add Japanese language support [#384](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/384) ([096cd10](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/096cd102a6817df10325362edbceff01a4fa2ceb))
* improve conversation history loading for long sessions ([#371](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/371)) ([a30281e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a30281e60ce67e93440f3ffc7e949cdcd1881376))

### Bug Fixes

*  login for unauthenticated users would not work ([df0e09e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df0e09e868475de0771feb4a04113dcecb03334e))
* parse serialized JSON content in subagent Task results ([b4d06f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b4d06f445c7ff33202aa76383a1294e5289a3579))
* small rebrand fixes ([39099cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/39099cde32ad439a946047d6b5fa7de0726a55a2))
* update codex sdk and add codex model IDs ([#385](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/385)) ([cb6ad73](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb6ad731c8de77dbfaa2925ba41e4b8110d017c5))

## 1.18.0 (2026-02-16)

### New Features

* Ask User Question implementation for Claude Code & upgrade claude agent sdk to 0.1.71 to support the tool ([8e18646](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e186467176a6649e72683faf3dd25ff5289a0ca))
* Refine design language and use theme tokens across most pages. ([4f51de7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f51de77f24667891f089aa7ba17af3244a3ffa7))
* show .env syntax highlighting and markdown viewer ([fd8c8f7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd8c8f7e03ead436cfe5b3f2e16acd0aaba061a5))
* swap default code editor to sidebar and make the modal optional ([72af433](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72af433c3663ba5ef09a272f0a743ae6220655c7))

### Bug Fixes

* editor toolbar mobile visibility ([eb1050e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eb1050ede38c890c866238167e5bd7e38030d2d0))

## 1.17.1 (2026-02-13)

## 1.16.4 (2026-02-11)

### New Features

* **i18n:** add Korean language support ([#367](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/367)) ([1971743](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1971743fe085f5b6f94ae747f181800d3e057bb1))

### Bug Fixes

* claude code login issues ([#375](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/375)) ([9b0f397](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b0f3971c20400a9d0199d87bb4cd8c426d871f8))
* correct spelling of "claude code" and update license to GPL-3.0 ([3ad8533](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ad8533f513e7d51a9c216d5bb6505c9df6e5160))

## 1.16.3 (2026-01-30)

### Bug Fixes

* no-session-persistence removal ([97bebf6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/97bebf69ebc84936fc7f7159e1ac050dc736aebf))

## 1.16.2 (2026-01-30)

### New Features

* setup TypeScript with configuration and type definitions ([58bf8c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58bf8c4f3f0abe2d03edaf5d58966162de6df13e))

### Bug Fixes

* change claude login order and command ([6cb35e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6cb35e877d72896f60e5d3064d30759c9ccb6729))
* enforce WORKSPACES_ROOT in folder browser and folder creation ([0f86545](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f8654503b7253a28709b183c8f7a1e01441475e))

### Maintenance

* update version to 1.16.0 and comment out checkJs in tsconfig ([8dd0899](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8dd08992551fcde84571e290468d19b1e2d2645a))

## 1.15.0 (2026-01-28)

### New Features

* enhance project creation wizard with folder creation and git clone progress ([a83d6c3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a83d6c3bd4fc07e1a595c734ee3dbe1c1dc53f2d))

### Bug Fixes

* address CodeRabbit review comments ([723a36c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/723a36cce171eedab6f05f31880b7bb5747d6d72))
* encode Windows paths correctly in addProjectManually ([df362b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df362b93732963dd174df4d2e2c597178044ba61))
* folder browser navigation issues ([806c4eb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/806c4eb29a2be4036ee1dda124b9e014742f4dec))
* handle EEXIST race and prevent data loss on clone ([b7d77bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7d77bd6188806778dd046e9cf42ea55592d95f3))
* simplify project wizard labels for clarity ([effd31d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/effd31d616f66aedd54c96cdb4d74312222dabcb))
* text selection on login for claude ([c947ee5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c947ee51053333892a04283cb2105eeb7d7a70cf))
* update i18n translations for clone progress and SSH detection ([810e97e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/810e97ecd450e3c191df7b5edf37659debfa4a54))
* use resolved path from API in folder browser ([901c920](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/901c920245d1f4c7950ef5769e4185783499c2af))

## 1.14.0 (2026-01-26)

### New Features

* add Bash command approval handling in Claude tool permissions ([f370208](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f370208b0273d26fc7747b7ec5b69fbb03752b8b))
* add codeblock highlight in ChatInterface ([177b1b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/177b1b332e8d6096493c7b20b6192b5623270559))
* add draggable Quick Settings sidebar handle ([d2e5417](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2e54178a8654e3a49b4773f0a66685bc11b8a29))
* add folder browser to ProjectCreationWizard ([46de877](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46de87791d32276dd6ac4c2e66cfcc11c4530ee7))
* add grant permission for Claude tools in ChatInterface ([1ab4150](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1ab4150658b5a059477cb0d78738e70e78cf931e))
* add highlight for file mentions in chat input ([2c74848](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c7484883f65fb81e0cd03981ec67e7e25e3bee5))
* add i18n translations for ThinkingModeSelector component ([b2d75e5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b2d75e5baa9dde56d4eed3f7b9c857ec054d0e5c))
* Add thinking mode selector to chat interface ([d990469](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d99046951903a3794fb386febf9613802f6b362d))
* allow deleting projects with sessions and add styled confirmation modal ([1380ff6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1380ff6ab481ad23acb784d175297c3d645d668a))
* complete internationalization (i18n) for components ([2d4614c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d4614c6448baf4455ca41300e20ebc180827509))
* Conditionally render Thinking Mode Selector for Claude provider ([dd71fbe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd71fbed0a14345588d09fe93140f08f84a63389))
* setup canUseTool for claude messages ([b9dc781](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9dc781b9c6c486dd60fa40dd90c448cf5aa89fc))

### Bug Fixes

* add error handling and cleanup for draggable handle ([f410d1d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f410d1d4c63e8fdb325de4a4b6c11dbc1e8ae2dd))
* add missing translation ([f2b37f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2b37f9ff62723f426723b89c3feb9f434fbe715))
* add missing translation ([22f8392](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22f8392755911fcf0cf8145d376c1692fe8da415))
* change codex login for platform mode ([567e072](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/567e072538e03fc7c67827a5ae583dfd8a6c3195))
* don't stream response to another session ([bf7b2a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf7b2a16df812b27b79937db2b1220acee7a4edc))
* filter VCS directories from file autocomplete ([d021e6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d021e6c686f6ef28b9a2d4c32b70c183bd65153f)), closes [#290](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/290)
* get codex sessions in windows; improve message counting logic; fix session navigation in ChatInterface ([dea2d4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dea2d4ab24f964506c5e55d92785ec3b5aacdaa5))
* handleSubmit useCalback add thinkingMode to dependencies ([605fceb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/605fcebd4c4477b304dec21f9d4b73e14af56845))
* hide session badge and icon on hover to show action buttons ([d740016](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d7400164c8a6a903dbfe3d7cd8a4ef5cbcc14c63))
* improve error handling and response structure in MCP CLI routes for codex ([726fa70](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/726fa706f1d879f3c22310b9189ae3323d1df738))
* improve i18n translation strings based on code review ([6178769](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6178769cd3ef517874805dcd12d15a6f839e6b89))
* localize delete confirmation modal strings ([39966d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/39966d876b94df0d7e6792453fbbcf48de013306))
* move safeJsonParse function to utils.js ([d68cb9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d68cb9f52ab12d574c12475b9ff2157cb813079c))
* navigate to the correct session ID when updating session state ([8f2218e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f2218ebe3706b35d04ed4a0483e5ea9de1f564c))
* normalize file path handling and improve scroll position restoration in ChatInterface ([9bfea0b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bfea0b3ce4b45f00fd0bac233122213a6d7a336))
* prevent codex spawn error when codex CLI is not installed ([ee9050d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee9050ddeb6f3a7fd20a6001a7ccaa44e11a5414))
* remove regex for tool permission extraction ([c0f0fe7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0f0fe763a0c70999001043816622d5a794002c7))
* resolve issue with redirecting to original session after response completion ([699e70b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/699e70b57ce38c4ad7fc2eb366f6adbeed26e4ec))
* switch login mechanism for claude code ([9730ed4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9730ed4a64f159a5fc2b1a33ea63c2397d90f26f))
* use i18next v4+ pluralization format and add sessionTitle fallback ([8d7bb4b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d7bb4b0394f42ce11d2df0cbd03f289603b0eae))
* use messageContent instead of `input` for Claude command messages ([dd38c98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dd38c9892c7cde6128e1019edffa97346f1ab7f8))

## 1.13.6 (2025-12-31)

### New Features

* add update command to CLI for checking and installing the latest version ([a12b7d5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a12b7d5523bb159391b0a18fddcc24555619a1ad))

## 1.13.5 (2025-12-31)

### New Features

* add custom port and database path options to CLI commands ([d0597c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0597c2da3f660cd9fe95674e14457f16c6aa6d5))

## 1.13.3 (2025-12-31)

### Bug Fixes

* adding shared folder to npm build ([a235e37](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a235e370856fbb3170f375052dbcefe3176688be))

## 1.13.2 (2025-12-30)

### Bug Fixes

* replace HOME env variable with os.homedir() to support windows ([24eae71](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24eae719daf9803c34a88189551b8299475cb022))

## 1.13.1 (2025-12-30)

### Bug Fixes

* API would be stringified twice. That is now fixed. ([96f3b67](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96f3b673fbea41e44e9fc943e553584240ec5b05))
* pass model parameter to Claude and Codex SDKs ([0d0e225](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d0e22505280545df996b805ed5acfe9d646cd52))

## 1.13.0 (2025-12-29)

### New Features

* **chat:** add model selection for Claude and update to latest versinos of claude agent sdk and cursor cli ([0f1d4ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f1d4ace30cbc87273fe0b1d9af8e62f1246add3))
* Introducing Codex to the Claude code UI project. Improve the Settings and Onboarding UX to accomodate more agents. ([6ba123b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ba123b8af2928d0feb92888a1c6dadb7869834b))
* load git config during onboarding ([16777b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/16777b0157aeffc8b3b8f117a05e7df8eb6be852))
* onboarding page & adding git settings ([dec4772](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dec47722b65cff2643b1747453b435ce68462a96))
* **terminal:** add clickable web links support ([35afc30](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35afc3094d9690fa5c41763a4325cd2ac017f794))

### Bug Fixes

* added webfetch and websearch to plan mode tools ([058dfa2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/058dfa2520d2d251dfd1b1ca2bf7355a86ba1c52))
* change agent mode for platform ([bfb5e6f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfb5e6fcb64a974faf18bb8392c764f325680fd1))
* cleanup settings ([d27bd33](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d27bd33b9429cdb0c951f38bf62d6bbccf71fb62))
* fixing claude and cursor login defaulting to the previously opened shell ([f243c6f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f243c6fa801f2ac64b79dce6d97a3feb7a15596a))
* fixing deprecated apple-mobile-web-app-capable ([f2073bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2073bb2138daa18cbb184fa5048bd79cf745b3f))
* fixing the default port for shell on vite config ([8789e27](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8789e278cfbb6815bab10271f8ee16a12f69564e))
* initial commit error ([132f32a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/132f32a08831dd6a5235f3a142037d532963b023))
* path improvement of projects added via config. ([e3dffde](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3dffde4af9b78edc1046ef308d57c3ee660ebd6))
* settings api calls that would fail. ([c4d7d76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4d7d76e9c8a58aaf1968aac3d7f1be45e31cca3))

### Refactoring

* improve shell performance, fix bugs on the git tab and promote login to a standalone component ([52bccc7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52bccc757fbc075ff9a572a05f610b9ffa9e0651))
* Remove unecessary websocket calls for taskmaster ([57ce708](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/57ce708975780cab79bc9cf7694aae339a1be2aa))

## 1.12.0 (2025-11-14)

### New Features

* Adding version information ([6be9a71](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6be9a710d091dadff6e5e50557213e495ad643b4))
* is_platform changes ([cf9fd48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cf9fd4847637fba9cfe59c431e9b9dcc2a0f18b4))
* **projects:** add project creation wizard with enhanced UX ([e642b3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e642b3a48ea89dbc3ac67359c14ab51abdfc8ce4))
* **projects:** add workspace path security validation and align github credentials implementation across components ([d92007f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d92007f61354f7104c860f7c8aca40d2997079be))
* support math rendering with KaTeX ([dfe690c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dfe690c08cfa87791b0aeeb176c5cea22d6210a9))

### Bug Fixes

* fix image viewer return 401 error ([78e681c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78e681c91aac19ce9502e9726fffbdf6cb9f109f))
* protect LaTeX formulas when unescaping JSONL escape sequences ([89ed9ea](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/89ed9ea644437fcabbbc6368b35d50a693e84803))
* **Sidebar:** The undefined setShowSuggestions method has been removed. ([2369dc9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2369dc968c0d37782226d04c495f857bd57f86e3))

### Refactoring

* remove unused /api/config endpoint and update WebSocket connection logic ([8aba601](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8aba601f016d60b1f40e8eef2721187d5b3445f7))
* simplify version information display in CredentialsSettings component ([0cc032b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0cc032bfda829e4ce09d3ace19ce7715c3b39d32))

### Styling

* standardize mobile navigation spacing with Tailwind utility ([586f8cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/586f8cb55628acb422e66becfda6784a457b3449))
* **ui:** improve mobile responsiveness of status and navigation components ([e435416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e43541630af71bd017c6a64b1d2e27e2f80de658))
* **ui:** remove inline styles in favor of Tailwind classes ([38d2dd5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38d2dd5a4f2bdb3c9aac1b757136c8a061dea05d))

## 1.11.0 (2025-11-02)

### New Features

* **chat:** add CLAUDE.md support and fix scroll behavior ([ba83834](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba83834c92a220d36080dbe425a85213516632a5))

### Documentation

* update installation and CLI documentation ([f7dc481](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7dc4816b6e3ce1bbd601c3f9ef17e03386132bc))

## 1.10.5 (2025-11-01)

### New Features

* **chat:** add CLAUDE.md support and fix scroll behavior ([#222](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/222)) ([a873de3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a873de3d21597962fce4b770874225fa47a44e68))
* **editor:** add sidebar mode to CodeEditor component ([4f2dbcd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f2dbcdf03d94a68b1e2b1bc525791b997813eb2))
* **editor:** Move code editor preferences to settings and add option to expand editor ([2f5dd88](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2f5dd881ae3f5ef06c024a0f689d1d371bfab35e))
* **ui:** add collapsible sidebar functionality ([2daa1ae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2daa1ae03f1e8dcd515e169c12c32e3a3f216ee6))

## 1.10.4 (2025-10-31)

### New Features

* **updates:** add system update endpoint and UI ([a9d7f31](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a9d7f3187717b6baa7b54378d42a5cef3c38497c))

## 1.10.3 (2025-10-31)

### Bug Fixes

* **agent:** improve branch name and URL parsing ([9bf5e54](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9bf5e54fbb15b55c028502b2158596cf0357c51e))

## 1.10.2 (2025-10-31)

## 1.10.1 (2025-10-31)

## 1.10.0 (2025-10-31)

### New Features

* add remark-gfm to render table. improved display of inline code. ([fd5fe0c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fd5fe0c44ec2a7f1129d4684b0e624119505c461))
* **agent:** add automated branch and PR creation ([ac79e4a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ac79e4abfd0fcc88c0e56d2144e21fed520cb6dc))
* **api:** add API for one-shot prompt generatio, key authentication system and git commit message generation ([e9232e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9232e72a99661312adeff9bb8eb9915aab40cd9))
* codeblock add copy button when hover. ([a0026bc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0026bc2b4f4466fbd4f1250f0cf50540e24e516))
* **editor:** Change Code Editor to show diffs in source control panel and during messaging. ([77bd1a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/77bd1a320d587f6dc9db1a038d7a5b4f5659f301))
* Inform users about slash commands on chat interface ([d395f1e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d395f1ec7655a62958bc488184366fa3fceafdd9))
* UI updates to ChatInterface component and global styles. Changing how tools look like ([012b60e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/012b60e9564902277f92bb86b4d7a5ca432ebd46))

### Bug Fixes

* **App:** wrap session handlers in useCallback to avoid warnings on depth ([3253b8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3253b8faa362f33c7229276b18e1b790236677a8))
* fix the violation by moving useState to the top ([9f9b986](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9f9b986a79dc1d2d8dec0348de409e6c5ceb9b77))
* **ui:** stabilize token rate calculation in status component ([8dfc576](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8dfc5760b00085e9c22de35354f68ee393161a72))

## 1.9.1 (2025-10-30)

## 1.9.0 (2025-10-30)

### New Features

* Implement slash command menu with fixed positioning and dark mode ([#211](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/211)) ([59ae106](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59ae106380395f96bc02397da209f9a8119115bd))
* Multiple features, improvements, and bug fixes ([#208](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/208)) ([178a60a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/178a60a01e878b4f9c3eb2bc33a89e7e2d9ee9f6))

## 1.8.12 (2025-10-08)

### Bug Fixes

* **accessibility:** Use buttons for modal backdrops ([1712699](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1712699e50dfdc2a30464e9f2c5abf233d8be6ce))
* Address coderabbitai feedback ([5d55544](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5d55544967746ae60e8e589d75f8e8740042ac43))

### Refactoring

* Create useLocalStorage hook to reduce code duplication ([8e15031](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e15031aa97623b49eb87e0bcb8f5a77129a574e))

## 1.8.10 (2025-09-23)

## 1.8.9 (2025-09-23)

## 1.8.8 (2025-09-23)

## 1.8.6 (2025-09-23)

## 1.8.5 (2025-09-23)

## 1.8.4 (2025-09-23)

## 1.8.3 (2025-09-22)

## 1.8.2 (2025-09-22)

### New Features

* Add search bar on file tree ([b1729ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b1729ab66ed101ebb5163ed0a36f77c4ef7d0a5a))
* Improve the chat interface by grouping messages from AI ([b84106d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b84106de6b385aa604750eaf1cbba1aedf77992f))
* Make the login modal full screen for better visibility ([be5fffc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be5fffc075fb38f2426055cc63dfa8b444fdd570))

### Bug Fixes

* iOS PWA status bar overlap issue on mobile devices ([38477b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38477b00c8ca1e6c753cde32b2aea2152979104e))
* UI fixes for mobile ([67fd373](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67fd3734269bc4cb3ad3d943d7569e2bdd6c3b22))
* UI issues ([613f87f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/613f87fe19ef9e79c4c1064ab670729b280a36c8))

## 1.8.1 (2025-09-15)

### ⚠ BREAKING CHANGES

* **platform:** Development server ports have been changed from 3008/3009 to 3001/5173 to align with standard Vite/Express defaults

### New Features

* [Beta] Merging claudecode sessions on the sessions list  based on whether it's a continuation or not - Trying to bypass https://github.com/anthropics/claude-code/issues/2354 ([7d65f3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7d65f3f5eaa6ee28e340a6c8ab264c1995e25bb0))
* add ctrl+enter send option & fix IME problen ([#62](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/62)) ([78fe198](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78fe1984462e1103c84ca0674cde05d208e99ae6))
* add JSON import support for MCP server configuration in ToolsSettings ([2c470db](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2c470dbfddf39a89736bbd09cdca74293352f447))
* Add login to claude code and cursor CLI through the settings ([b5d4109](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5d410984cff7f89ee86cd2e7faa79642ffc0656))
* Add pagination support for session messages and enhance loading logic in ChatInterface ([ebac333](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ebac3331a0613416b4860ac4c3260bcadcf47184))
* Add provider logos for session indication in MainContent ([fc26f0a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fc26f0ad2e03e64f7a163c8b071f363ced5db5ad))
* Enhance chat message handling by appending assistant messages and triggering project refresh on session updates ([2a567c4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2a567c48b70f8db2fde32b5a5745713c63010136))
* enhance MCP server management with config file support and improved CLI interactions ([e9ba83f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9ba83f3b4914505b9f348db9adb756f7d1ff013))
* Enhance session handling by adding cursor support and improving cursor messages order ([c343987](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c34398732796006e74276ecdc4d46ae8196fb8f4))
* Enhance session management and tool settings for Claude and Cursor ([ad25de6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ad25de6b6bb0f8cb43865f9beda0140d0a04535c))
* Enhance session retrieval by implementing DAG structure for blob processing and improving JSON message extraction ([a74a300](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a74a300bd0d3e8c503f2eceebd7900531b5367e5))
* Implement Cursor session fetching and enhance message parsing in ChatInterface ([e7bd5bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e7bd5bdcdd21aaa991098706d4e10a6caffa8d9f))
* Path suggestion when creating a project ([c05d2ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c05d2bae86611400bf08482f992d9fa860bfe8d0))
* **platform:** improve cross-platform compatibility with Windows support ([8f00293](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f002936195440f4f0284db9e6bba523224a2042))
* Publish branch functionality ([#66](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/66)) ([2be33d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2be33d4cc4d85cd8cb35f2242c6c417e86fa9804))
* Update message count retrieval to count only JSON blobs in sessions ([ba9ba00](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ba9ba009840dcbafa9a41b49138217fc0a854f7e))
* Update README to include Cursor CLI support and enhance chat message handling with streaming improvements ([3e5494b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e5494b7b9a0840f8b84e8583c4a00e00383d741))
* update version to 1.6.0 and enhance ToolsSettings component with loading from json and adding project MCP servers ([7050e1b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7050e1b257b703125ae6ec6504f52b744b8a9454))
* Update version to 1.7.0 and enhance usage limit message formatting in ChatInterface ([52df05b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/52df05b07d70d980ff9f7cf6d76af0917e9aaeb4))

### Bug Fixes

* A bug where creation error when there is no .claude directory ([28a2e08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28a2e083de7dbcda0662910eded983a71c98ef84))
* force newer node-gyp dependency ([1e7452e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e7452ea0dd9595fd162d58e75903e61b06266dc))
* making code block render properly in light mode. ([05d8b91](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05d8b917e2565b05fe5fa8d925ff9824ca9a74da))
* Prevent race condition in user registration ([22eb3d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/22eb3d4ccb7b01e30ce032568ecf3464733e638c))
* resolve React errors and localStorage quota issues ([67b0154](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67b01543b5aa71e31f533e3a2b7aa304b9d117c2))
* **server:** change default PORT from 3000 to 3001 ([e68a159](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e68a159f519de50a7667065b1529f69f044cb44f))
* **sidebar:** display only folder name instead of full path in project list ([47534bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/47534bd77e1dbc40d6d6661b13030c00c352c10e))

### Refactoring

* Improve session message handling and enhance loading logic in ChatInterface ([b5f8171](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b5f8171dbfc89b8ae53d0f94c4693483391d6297))
* remove unnecessary project fetching in ToolsSettings component that introduced a bug in saving the settings ([4ca4c43](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ca4c434c8c855e411a43a9e1582146724c123d7))
* Simplify input area layout and remove unused provider selection components in ChatInterface ([4068e3d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4068e3d4cace22706a08c06fa90cf1f377bdbada))

### Styling

* remove revert rule causing unexpected transparency in modal overlays ([113ac48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/113ac4861138ae3725105e2596690e5146aeb125))

## 1.5.0 (2025-07-13)

### New Features

* Ability to add and control user level MCP Servers ([d4dbda9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d4dbda978e9ee6b716c0e06051d778d0ffdbdcdb))

## 1.4.0 (2025-07-13)

## 1.3.0 (2025-07-12)

### New Features

* Add file metadata display with view modes ([c310dbc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c310dbc0aa0b99dda990fe33b4e76d761c45f13b))
* Add image upload functionality with drag & drop, clipboard paste, and file picker ([#46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/46)) ([e86efae](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e86efae8543f10cef1aae4a2ef266e5fc56a4254))
* Add project search filter to sidebar  ([501729f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/501729f18bc1a6c83282709e83fb281c3b607e3f))
* Add project sorting by date option ([05c8d29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05c8d29cee78eef25522e51bb8d42e576b15f260))

### Bug Fixes

* Address project sorting feedback ([398e10e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/398e10e9e1c2666b5e90add5f92b19ce04c49ca9))
* Enhance project sorting in sidebar ([07922f1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07922f1c5b23aeb68ba55ba2ab9df1dc7ac0e8b0))

## 1.1.3 (2025-07-08)

## 1.1.2 (2025-07-08)

## 1.1.1 (2025-07-08)

## [1.0.8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.0.7...v1.0.8) (2026-09-20)

### New Features

* **cli:** arrête l'application à la fermeture de sa fenêtre ([f04304a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f04304a1a0fe55335a4f880cbb480e9fa6935764))
* **cli:** lie le cycle de vie du serveur à la fenêtre PieceMaker ([45820f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45820f4eb6f2705582cb06209e1d7ac0f1f83047))
* **desktop-bootstrap:** enregistre le certificat sans privilège administrateur ([68a1b9f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/68a1b9fce6e96896d51c8c169880bc34e0325e48)), closes [PKCS#12](https://github.com/PieceMaker-Legal/PKCS/issues/12)
* **desktop-bootstrap:** ouvre l'app installée sur l'interface PieceMaker ([492058e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/492058ed3c76e73c25e574defb08a6bb841adf44))
* **desktop:** installe l'app Electron par une commande curl avec certificat local ([e50c12c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e50c12c6d528e8ba34efd6c9287da1b145aa431e))
* **desktop:** libère le port du proxy PII au lancement et applique la marque PieceMaker ([e9f92d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9f92d127ff8992d96a89a6116a3f292d0e20665))

### Bug Fixes

* **desktop-bootstrap:** complète l'arbre de dépendances du stage avant l'empaquetage ([82f6d2e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/82f6d2e45d98d93dbe37481c63cfe0fe4261fad8))
* **desktop-bootstrap:** poursuit l'installation quand l'enregistrement du certificat échoue ([772b447](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/772b447e9da16f386a5d06b696338d146963ff71))

## [1.0.7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.0.6...v1.0.7) (2026-09-19)

### New Features

* ajoute la recherche Registre Public des personnes morales ([c61ac0e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c61ac0e66a497447d5fdc2673344bcd7987b30b9))
* **cli:** installer les plugins PieceMaker ([d2d5955](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d2d59556571b00b64b0e5bfccbfeb4b3bf22c470))
* **dossier:** accepter le dépôt de profils adverses ([310b0aa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/310b0aaf40a412086ad14c83f11ef656d03bf557))
* **dossier:** afficher les tiers en accordéon ([38313b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/38313b00e26af883815f86131c5c86aa2b33dd61))
* **dossier:** ajouter le scan Bodacc ([1a50f1c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1a50f1ce2d7da3cd741752897c012e2167ebdd7a))
* **dossier:** détailler les relations des éléments ([8b57d96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8b57d96a98b558afab7e50dd8e2cc496283a4498))
* **dossier:** écarter les termes institutionnels du mapping ([07c8bd4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/07c8bd4a0d16240138d89efa7f38921d9a3d04b8))
* **dossier:** éditer les termes institutionnels en pastilles ([6d477b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6d477b0f9392ab26af1f8da05d4503127b666f7a))
* **dossier:** masquer les exclusions du mapping ([66e6779](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66e67797d1852189df31e483bc81761af513c050))
* **dossier:** menu trois points sur les lignes de mapping ([4077983](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40779835029c80f8c70e1e3508c34d4308613594))
* **dossier:** renommer l onglet parties ([514e569](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/514e56974adce0065723fe6fe17ec0e314b2d04c))
* **dossier:** renommer le pseudonyme selon la qualité et arrêter le scan ([cb45504](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb45504d32fc59071ced0d47e94a13467b44f4c5))
* **dossier:** retirer la désignation de partie depuis le badge ([845b268](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/845b268d353ada1da03a3471ba0c2065877a4578))
* **dossier:** suivre l'avancement du scan dans le plugin et la sidebar ([4c0437e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c0437ec3e522c6088b06ef51aab9fb569675248))
* **dossier:** supprimer la vue graphe ([2aa79fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2aa79fc2c85341ff9f73706998164285c5c1850a))
* **piecemaker-dossier:** ajoute le filtrage des familles BODACC ([80f317c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/80f317cf2c98abb7b1f17727e251bfb63488c9fa))
* **piecemaker:** recréer les assets logo ([42f6fe6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/42f6fe64ee7846a1071c90dc46560f612ea25178))

### Bug Fixes

* active skills, agents et MCP Grok dans le dossier ([28ef426](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/28ef426d90d4155ff686b8e50a6878448ce41c90))
* affiche le nom réel de la personne morale ([25d62d0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25d62d0d9c65dd76144da386c14717039aca7fe4))
* affiche toutes les écritures GLiNER et simplifie le mapping ([541b719](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/541b719062c5576a3c504301d0e46b7b47dc5dac))
* allège la ligne de projet de la sidebar ([d6878a3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d6878a384a4e51b5629713a1ee12b1bc45573459))
* **anonymizer:** réparer le bloc PII Codex si le marqueur de fin manque ([fdb42a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fdb42a1411e013ccf8e2e89ffb7cc26b4e7991eb))
* branche le badge d anonymisation sur SQLite ([49d3d7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/49d3d7f3cc47a086086481e175d7f981ec06782d))
* centralise la bibliothèque et active tous les providers dans le dossier ([1af3a4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1af3a4d49a1f59a98c8af4ae7dd01b6ced0e9285))
* **cli:** lancer le serveur piecemaker sans tuer un process sain ([ef51833](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef51833377d5909cd18f6374b58cf6a4a94ba6b6))
* **cli:** reset propre de piecemaker, commande et icône Bureau ([a0cebb2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a0cebb26d4fbff78b89a369d48e1ad1b9b941031))
* **dossier:** alléger les cartes des profils ([8495c61](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8495c6185219881cb9b184d2a4f5de4157ab2f4d))
* **dossier:** dimensionner l icone du bouton des termes institutionnels ([98eaa0d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/98eaa0ddeca544d6c617abc4aa14c01d0017fc1c))
* **dossier:** enable client party drag and drop ([5373b96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5373b9651d1a3f41856d1b1a7ca16c134eb45a9a))
* **dossier:** fiabiliser l'enregistrement des pièces ([4308f17](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4308f17c996a42faefcb8807a34f81cdd5bbbd06))
* **dossier:** garder l'ajout des parties visible ([f417479](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f417479304f618c38d96472667b4158dc569cdd4))
* **dossier:** garder les actions de la pièce visibles ([a80f3c1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a80f3c1a39128e8d8b4b1e572cb80f81ee2ff9de))
* **dossier:** laisser respirer les cartes de parties ([a8444e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a8444e294e9cc0f2892aa3313ae8861d37b862ed))
* **dossier:** prevent tiers cards from shrinking ([e08db7a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e08db7a1c61bdb4f868f20727646ae8d7a59558c))
* **dossier:** rendre les actions de mapping visibles ([2e87e24](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2e87e24da3b0eb326865486ba829f8ad32a4a8d6))
* **dossier:** restaurer les styles des parties et compacter les cartes tiers ([7b81415](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b814154b9641e01291676f71aa9607dba3a192a))
* empêche le bandeau Dossiers/Conversations de déborder ([281e402](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/281e4029c9b6f113617bfeafaf7abea5f20c9316))
* fusionne le BODACC dans Parties et nettoie l'onglet Dossier ([4cf83ed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4cf83edf9f26d6e988ceab587eb9ae5bf4842115))
* **library:** synchroniser les composants par dossier ([46be598](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46be598044dbd36e61c6189841598958aab6e02b))
* masque Annonces BODACC tant que le SIREN n'est pas connu ([81138a4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81138a4b1777fa079a49ad54b2c6abc82b31f8a8))
* parse Registre Public company search responses ([44eb60d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/44eb60ded98609eeccfa137e44a7b738ce93f748))
* persist anonymization completion in SQLite ([e93f9fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e93f9fb00c46f882fece02a7422880734a5a878a))
* **piecemaker-dossier:** reserve company search for public register ([df9c53b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/df9c53b701c02fb215502af969cc14471d93c34d))
* **piecemaker:** afficher le logo noir dans la sidebar ([604b618](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/604b618413aba45ed06d504af124d073e1db2199))
* **piecemaker:** alléger les réponses du graphe ([3f5a037](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f5a037f8df6a785e5c49e480aafecc752abc514))
* **piecemaker:** desactiver les plugins Claude geres ([e449bc0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e449bc03452191f63182cce4eb507ed8351bb7d2))
* **piecemaker:** exclure le corpus d'évaluation GLiNER du paquet npm ([0319651](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/031965110def840f98bcd246e3c15aeab6419ec8))
* **piecemaker:** flush final GLiNER progress before advancing ([53c84cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/53c84cd29a96d6eb5def1e4b10b7535f877d872d))
* **piecemaker:** forcer le logo noir de la sidebar ([9c0ab96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c0ab9699096cb68ff66eafc8e978087a480491a))
* **piecemaker:** propager la suppression d'un variant vers sqlite ([6fe3860](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6fe3860dd52f1018ea5a3597dcbdfe6ef1eb1fed))
* **piecemaker:** rendre le logo transparent et pleine taille ([d99eb9a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d99eb9ac23cbd05df7d6e18f530b67a9dc27e102))
* **piecemaker:** report GLiNER chunk progress ([ef938c2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ef938c2af9fa62410312fcbd8d7918d90d9ec11a))
* **piecemaker:** restyle tiers column heading ([e4d8f2d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e4d8f2d38a27a0bc981cf945adbd73ce9bb73341))
* **piecemaker:** retirer l’ancienne bibliothèque du dossier ([d3658ee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3658ee006bc4c6793b7df40a1ef6174a317de49))
* **piecemaker:** reuse stored identity mappings ([7ae6e79](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ae6e792a8ea3c1de64df502084d31ba6b05af48))
* **piecemaker:** synchroniser le mapping final avec sqlite ([da1e765](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/da1e7651f37109935750f4c4fcb76141d5f4c60d))
* **piecemaker:** un seul chemin d'anonymisation, inférence GLiNER PyTorch ([244dc96](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/244dc96558aed4b9f7c5ca9fc2df39df8f59b4ea))
* réduit le logo pour afficher PieceMaker sans ellipse ([23304b0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23304b06a370a3f0787257a0d3821477a9136ae4))
* regenerate package-lock with Node 22 ([30dbb80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/30dbb80fc57a6a20f8a076bdf7754837c9f59238))
* remplace les popups navigateur par des dialogues PieceMaker ([5639fc8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5639fc85037558d5806d764094d288ac137f0830))
* restaure le titre du header sans déplacer les onglets ([6e75b94](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6e75b9477e22ae3612dc4f3eeb450536869313fc))
* **sidebar:** afficher le bouclier vert après un scan GLiNER ([9d9483f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d9483f145fd9d090861e7fd3ac0e57c748545e1))
* **theme:** remettre les onglets principaux à droite du titre ([5e69b3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e69b3ccfb238b8bf68ed9a22351c6be92ac0907))

### Performance

* **plugins:** ouverture instantanée des onglets PieceMaker ([963a240](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/963a24024e61d78c757af081bc989466c90a21c9))

### Refactoring

* **dossier:** n'afficher que le pourcentage sur les barres de scan ([4f588e2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f588e24d1e454dc862f11740864a7ac82309e5b))

### Styling

* branche les 4 plugins sur le CSS PieceMaker ([f64d641](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f64d641b1b8931e1e5aa62ce5a69ac91ad463124))
* calme l'onglet Dossier sur la règle de design PieceMaker ([5cdc35c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5cdc35c7cfdf28b03711ea39ba8ae0fc07fdbd03))
* **dossier:** nettoyer la liste des tiers ([cbba259](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cbba2591bab9189b88d3dc478b90a9d950b5edd7))
* overlay Mike minimaliste dans un CSS unique prioritaire ([d59bc81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d59bc81632a61856853c5ae0350ccb4b3af9fa79))
* renomme les tokens Mike en PieceMaker ([24e6f6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24e6f6c143d327ad32faa7919af51e2afeb8811e))
* retire les titres d'onglets déjà affichés dans le header ([6660c2a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6660c2ac9bc1123b82cba50f85537c1c138266ca))

### Maintenance

* met à jour les métadonnées du dossier PieceMaker ([f8bc793](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8bc7931db2ff9125a29c76d4dbbbdec14a14346))
* **piecemaker:** ignorer le corpus d'évaluation GLiNER ([931221f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/931221f7ebd3f5133ab78db133c6730dc7233f8b))

## [1.0.6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.0.5...v1.0.6) (2026-09-16)

### New Features

* **cli:** install Bordereau plugin in main interface ([0be3c8e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0be3c8e3bbe8dd3f7bb07d2adbd848c9f1b09a06))
* **dossier:** open chronology cards in piece editor ([7afefb4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7afefb4aeee277bb053408d71e4e973a7e3858a3))
* **dossier:** restaurer les exclusions et la vue générale ([570002e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/570002e13c268d664ee402b2a6779c15186ca55d))
* **dossier:** retirer l'onglet Dossier et son ouverture au clic sur un dossier ([e0d7bb5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0d7bb5ba48710dce0ab10ea4af54a50e9b14651))
* **piecemaker:** afficher les tiers du dossier ([a2fb6e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a2fb6e022f62c6f0c81dc9c307540dccd0fd38f4))
* **piecemaker:** ajouter l’interface du graphe dossier ([b6e91e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6e91e815d097b9770a969fad4573cdca82f73b7))
* **piecemaker:** consolider les personnes morales et les civilites ([9c3859a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9c3859ab2b73a3fe7ba273df39852860cead800b))
* **piecemaker:** exposer le graphe sur le serveur ([898d6f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/898d6f8cf8901a924a27095e5f78ce556dfad9d5))
* **piecemaker:** lire le mapping du proxy depuis sqlite ([bf4c44f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bf4c44f7cf591ce4f1da49845f94a6349a907643))
* **piecemaker:** proposer un choix au clic sur Relancer ([e2e08fa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2e08fad74923d4fb3dad5f228716a2621c5cb86))
* **piecemaker:** reserver les cartes aux parties et rouvrir le mapping ([de18eed](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/de18eed0afdf1e406ad54c84a90c93cc649acc64))
* **piecemaker:** stocker le graphe dossier dans sqlite ([3ace2d1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ace2d13aad16dc011221caef45b14d449ad3a0a))
* **piecemaker:** trier chaque rubrique du mapping par variant principal ([7c531c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c531c861ff97a02076d4accb06d2925028fa3c5))
* **plugin:** add stamping and pieces plugin ([23251a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/23251a90f4d3b1987220faf3026e7bb13ca26b0f))
* **plugin:** aligner l'interface dossier ([be6df2f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/be6df2f6e1334701eb1ed2a6a6b849af4ed611e3))
* **plugin:** reconstruire Bordereau en plugin React bundlé ([56892e7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/56892e789b40ea7384d009ea76bcdaaeb410ed84))

### Bug Fixes

* **anonymizer:** ne pas substituer dans les champs protocolaires ([2d23c4c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2d23c4c103c58d626283d3461143433599f2164f))
* **anonymizer:** préserver les contrats d’outils ([1e68e3f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1e68e3fe646862e8df517eaba043f3794ba73d37))
* **anonymizer:** restreindre le surlignage des pseudonymes au chat ([d1fa7cd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d1fa7cd23683df0853cd8275ad060892ac596f7f))
* **dossier:** charger le Markdown dans la visionneuse ([0291afd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0291afd0aea2a0a9bc66154270c4b9d95a8ead44))
* **dossier:** ouvrir AGENTS.md dans l'éditeur CloudCLI ([f900251](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f90025100f0abf0200e54674062c51440db66948))
* **dossier:** surligner les dates repérées en bleu ([d0b37ba](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d0b37baa900ae6ec39ba296dc99906ac7c598655))
* **dossier:** surligner toutes les valeurs du mapping ([ff339b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ff339b35f3190e28ae7d2942035a4713992e304a))
* **piecemaker:** n'afficher la barre d'anonymisation que pendant le traitement ([9a055b3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9a055b39e3f09a35d48fe3e203dee0928f43d29d))
* **piecemaker:** ne plus enregistrer chaque projet comme dossier juridique ([40378de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40378def90e35b5f09c73d3bebfd1db7967b83cf))
* **piecemaker:** refuser un gliner2 incapable de charger GLiNER2.5 ([6761b67](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6761b670975adca150e74141cf764722ce17093a))
* **piecemaker:** relancer réellement le pipeline sur un dossier déjà anonymisé ([24b7a21](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/24b7a21f9f5c5ae0b4eb71756f36a2db338c6a60))
* **piecemaker:** rendre GLiNER obligatoire et lancer le scan dans le venv ([aba8cbd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aba8cbdae89007b5f8c56e936138a73d5ac16b80))
* **piecemaker:** réparer la lecture de chronologie et ajouter les corrections manuelles ([b9c98d4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b9c98d4c895c38bb8e52f34adf3433ec6d26e496))
* **piecemaker:** retire les graphes de la chronologie ([050b05b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/050b05b5f13a535fddb3f6c55f42bd2e3ace1c50))
* **piecemaker:** retirer l'appel au graphe resté dans PUT /mapping ([8d107bc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8d107bcfa7b4b81c8b436d937446d38cc19178f6))
* **piecemaker:** typer les profils selon la catégorie GLiNER ([b3c15d2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b3c15d27f925de277dc41a18cf1cb5f7800fbfb0))
* **piecPERS_MORALE_7ker:** afficher la progression des relances dans la barre latérale ([40f864c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/40f864c680062a0b603079664a309c25e71b0600))
* **plugin:** use the original Stamp tab icon ([99eb4a6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99eb4a6afba52983b9eba3c0942aabfbc24fa9a6))

### Refactoring

* **piecemaker:** alléger l'enregistrement d'un dossier juridique ([3e2aad4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3e2aad4594c7e4ce0f68e56c06d43edb539aed8e))
* **plugin:** rename stamping tab to Bordereau ([91c2146](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91c2146e8e5975e28cd55c60cb4c18140ae3230e))

### Documentation

* **piecemaker:** mesurer les onglets fichiers et dossier ([63ba35f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63ba35ff0e576f6a057bea9755a21a8aeafaa52e))

### Styling

* **dossier:** aligner les onglets sur le design des onglets CloudCLI ([51e36ab](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/51e36ab744601aca829d8c637057456f43ddd922))
* **dossier:** hover neutre sur les boutons ([d3556ca](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3556caa24b10fa62b4547f85b53d31352745eb3))

### Maintenance

* **piecemaker:** sortir les tests PieceMaker du suivi git ([b54f264](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b54f26464bf1e305f75ba8df59bd2ba183799e63))

### Tests

* **anonymizer:** remplacer les noms réels par des noms fictifs ([5a9c936](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5a9c93660913790311432c205bf4d06c7fe77315))

### Build

* **dossier:** déclarer les dépendances vis-network ([29b67c6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/29b67c629c5770f022886e6b3888b315d922e065))

## [1.0.5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.37.2...v1.0.5) (2026-09-14)

### New Features

* add Mistral AI provider backend support ([a84db9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a84db9d11fa4f76b67903fbd312f807ba1080809))
* add Mistral AI provider support ([9b2e13e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b2e13e0d1ff06778e16c627e6fcbc3a187b96b2))
* **chat:** recall sent messages with arrow keys in the composer ([#1238](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1238)) ([8f9a2e4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f9a2e43859821e9c41e4d90b8d16707f47927de))
* **chat:** unify provider workflows and improve transcript performance ([#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)) ([99ea052](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99ea05259554c166fccab9e20dcf902f435fa54d))
* **citations:** titrer et vérifier aussi les articles de code ([3f26efe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f26efefead75c445ab7159bb0c0a303da41ae99))
* **citations:** titrer la visionneuse avec le titre de la décision ([733a2af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/733a2afb0279ba9f0dd9c44f0950fcf28c0b002a))
* **codex:** expose GPT-6 Astra model ([#1289](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1289)) ([4e1190c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4e1190ccec899aebeac898409e5cbd32e0cde647))
* display MCP Legifrance name ([122ad40](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/122ad40edc0cb1d5fee8c8fd187a8501690fb9e0))
* **dossier:** enrichit les profils de sociétés ([b558a92](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b558a92fcca423cafe41c8e2ae07bacd0fd0bd4d))
* **dossier:** présente le mapping sous forme de profils ([2570a1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2570a1f3dae0e56b7a3ca8004c019d8ae4a136b9))
* **dossier:** promote Chronologie to a top-level tab, minimal mapping badge ([fb86f81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb86f81498de474c6bfbbd74ada2579a901981aa))
* **graphify:** expose le chemin des pièces ([ee39226](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee39226332ce77b613006b9f2e3cc86456a026e0))
* **i18n:** connect remaining hardcoded UI strings to translations ([#1192](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1192)) ([5af0990](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5af0990386953e00b71c72d326e25b874d30a800))
* **library:** add centralized catalog with editable native sidebar ([05967bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05967bdc8c679cfb3a2274de65220c53772504f4))
* **library:** manage plugins with skills ([784af29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/784af297d39a9db00b669f94cc308c8bdf37b1af))
* **mike:** brancher le catalogue d'add-ons et le dépôt claude-for-legal-fr ([5211bc4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5211bc4b50456b9c34c9cf837c834c22391b5069))
* name Legifrance MCP plugin ([ebfe599](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ebfe5997070b1d9dcc72784251445c09f795dc68))
* **piecemaker-library:** bouton de création de skill/agent avec popup ([d16da00](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d16da00b71246346ba70a167c4319a2fed126d37))
* **piecemaker:** absorber le socle PieceMaker-Installer dans ce dépôt ([1f2f7e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f2f7e18d2acfa4d7fdd294aae1eced3b6e6a5f5))
* **piecemaker:** activation par dossier des MCP, plugins, skills et agents ([87746df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/87746df75d96e51a0b7542864b5c7e744480572a))
* **piecemaker:** add multi-provider library skills ([106debe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/106debea31a647a83cdf79e853042108d47c008b))
* **piecemaker:** add timesheet backend ([c3ea244](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3ea244d25f9a3acbe8519785334c8925007485a))
* **piecemaker:** affiche les personnes comme boutons ([e325b98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e325b98ffee92431fdceaa9b74f336d3dccf9d3a))
* **piecemaker:** affiner la sélection d’anonymisation ([ae053de](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ae053de8178b6c802d32b28a0a8b56d4a7ac6e14))
* **piecemaker:** ajoute le mapping et les parties dans Général ([710e275](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/710e27530f0c105a9921622bb175f1500779d7a2))
* **piecemaker:** bouton Agents.md à côté de l'onglet Chronologie ([b53ddd2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b53ddd24520075cce379b6674d54d67eed20aeea))
* **piecemaker:** bouton de création de skill dans la Bibliothèque ([8eca3f4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8eca3f412dbccb87f363dda320ad09bbba5cfabf))
* **piecemaker:** brancher le harnais de citations sur le proxy PII ([9aca9d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9aca9d66f1174e08cac2f193976fae43fdbd6505))
* **piecemaker:** commande unique piecemaker qui installe, met à jour et lance ([a10137c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a10137c6d32caeb5b4286e4be4470b3a234bbc64))
* **piecemaker:** enregistrer le dossier sélectionné dans la barre latérale ([295a766](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/295a766d9eeb5b0d3a351f5751cf78f64fc8f580))
* **piecemaker:** fork CloudCLI et anonymisation PII par proxy local ([8e4dd13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e4dd1399caddc648d95287150c960fb91d30dcb))
* **piecemaker:** guide la création du mapping ([b37213d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b37213d3bb81896ec1571ee564386f99bcdb63fd))
* **piecemaker:** installer les composants du socle nécessaires au dépôt ([a58ee3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a58ee3bfe8b90d4829069dd5868bbea0e2dc29cb))
* **piecemaker:** intégrer les citations vérifiées et leur visionneuse ([66110b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66110b7571aa3426113b3dcdccb47da9f9997530))
* **piecemaker:** intégrer MikeSidebarNav, MikeViewer et MikeWelcomeViewer ([442ed98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/442ed98174a67ceeaeec02bd30f4d4851c0b930d))
* **piecemaker:** lanceur d'anonymisation en barre latérale et retouches UI du dossier ([2b560a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2b560a1db965dae057e9d1a67dc53a1a54f504cd))
* **piecemaker:** launch cli in pwa window ([7f39ded](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f39ded6cc7b0d1ec7202dee02fc0baf84b22a21))
* **piecemaker:** lever la protection au niveau du dossier, pas pièce par pièce ([abcfc97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/abcfc97662e34f3a527044ce5c152b39174fa69e))
* **piecemaker:** lever la protection d'un dossier depuis l'onglet Dossier ([e251949](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2519498d3f94879ea34263cbf7270b5dd684a94))
* **piecemaker:** mike integration ([a5f440b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a5f440b1f5d3d2261492937a36032a6e8429ef03))
* **piecemaker:** monter la visionneuse Mike dans l'arbre React de CloudCLI ([fff3179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fff3179c0bf8b9660b6f6d6489333f98a828b39e))
* **piecemaker:** monter les entrées Mike dans le pied de la barre latérale ([7e32e3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e32e3a7e962991bf8f72695faaafca22a7d67b7))
* **piecemaker:** poser une icône PWA vérifiée sur le Bureau macOS et Windows ([9d82a80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d82a806bb7e431b7296bfcc13974b3f22410f8f))
* **piecemaker:** propose les types de pièce connus ([4b96c36](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4b96c364cc16a77e728ab574aa878d1925ce35de))
* **piecemaker:** remplacer les iframes Mike par des pages natives CloudCLI ([9b53b26](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b53b263c0e0c2f4c3ed299dc2c9b8a42797ae2f))
* **piecemaker:** reorder workspace tabs ([c4a9d14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4a9d14a9b3eaef07f7b39f2c5f6e8ddf8b14a21))
* **pieces:** pipeline d'anonymisation étendu à tout le dossier, progression en pourcentage ([81fdceb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81fdcebede298dec24a6ddd9fbddd795cb648751))
* **protection:** ne protéger que les PDF et les images, refuser les secrets d'environnement ([79879ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79879ce839d2d6de39f3ae0c975f773314a1d549))
* rename Légifrance MCP display name ([db255f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/db255f8600e728454129aa86b172830c49939124))
* replace Mistral logo with gradient SVG icon ([651d4f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/651d4f99e01aca90b1f83d61083af4015ad4167e))
* **sidebar:** cache anonymization status instead of polling ([a393ca0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a393ca0a9531fe0ff54bca17723696cdc512e54a))
* **sidebar:** draw a Conversations row the way a Projects row is drawn ([#1157](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1157)) ([7015ffc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7015ffc8447b2de228f3d942585d29f4a9aeb955)), closes [#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)
* **timesheet:** export monthly history ([20177b6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/20177b6c260e472065ed42f2b1568524839d5094))
* **timesheet:** rapatrier la source du plugin et l'installer automatiquement ([0ba996d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0ba996d08d2e9ee972fa5da34b9b9af96af1019b))

### Bug Fixes

* **agent:** read the model catalog's own shape, not a wrapper ([#1159](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1159)) ([25ddd76](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/25ddd76820b5147a46d5b08d53f5d1f31e14d35a))
* **anonymizer:** aligner le surlignage sur ce que le proxy code réellement ([3cdcb28](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cdcb2863738adc8bedf6bdedfcc610d408276a1))
* **anonymizer:** surligner les identités sans tenir compte de la casse ([904e220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/904e220b1ce5b1f37ff550196c908b6e7a203339))
* **anonymizer:** surligner toutes les orthographes d'une même identité ([f531d60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f531d609956af70ea58481e5cb9abf39ba89ff83))
* **build:** compléter le verrou avec les pairs optionnels manquants ([eae8459](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eae84591f9662cc5f9efaa4306e42cf9cc12c486))
* **chat:** keep an option label containing ", " as one answer ([#1249](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1249)) ([61af329](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/61af3295441581ecc7be70579af95fc046931a68))
* **chat:** refresh skills when reopening tab ([45096bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45096bbf77d1430eb3cebb6b8e644f9199050a3e))
* **claude:** ignore <synthetic> model placeholder when resolving session model ([#1207](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1207)) ([7b52e3c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7b52e3ce1c8f0069f3f501bf56ad73b55f9bc7da))
* **commits:** ne plus bloquer un commit faute d'identité utilisateur ([cb56502](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb565025b7e48b2e01129920f7f28d8e9c931983))
* **dossier:** keep dragged profile links after save ([928a819](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/928a8197a7bb1724885e8c425034e9b8f217aab0))
* **dossier:** persist profile edits ([5851b6a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5851b6a00190a9c752a08eaacfa26ab196d13205))
* **dossier:** retirer l'onglet Pièces de la vue dossier ([3b3a38c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b3a38c60f5b148b880bd22e011c715b9ec5e5c7))
* **editor:** syntax highlighting for .mts, .cts, .mjs and .cjs ([#1223](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1223)) ([aa2755b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/aa2755b852965b27e764f42120062966f9916502))
* fully regenerate package-lock.json from scratch (missing nested deps) ([e9c5a8c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9c5a8c247ed573337074b185a0994de57c9d649))
* honor connector display names ([2ad2e0f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ad2e0fc4e8511aeaf16f79f21465fcc76d056ba))
* **i18n:** add missing delete-dialog archive keys to all locales ([#1162](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1162)) ([1c61dc3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1c61dc302ed556b5455255e6e1726eb2ab12e853))
* keep Mistral text label in agent selector button ([4eb290b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4eb290b95358d854ada41bcef54e1e91929f6aa0))
* **library:** classer les MCP de plugins comme connecteurs ([257e9a1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/257e9a1f740495717720b4d2ac9cba59d12ff872))
* **library:** keep glass effect on tab groups ([fe79a25](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fe79a25d5c0067a08e1ff500b8e83cd3f1f75fad))
* **library:** match primary and secondary tab styles ([5055b1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5055b1f04d43879f93d5d539c42e224e6db5b862))
* **library:** preserve scroll position on toggle switch click ([35ff814](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/35ff814e1b79c8ce56292016489690d31beb54e2))
* **library:** shrink-wrap primary tab navigation ([c0b271a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c0b271a3a987cbe6f81e99f1b707a3b4165ea3b8))
* **library:** stack tab groups vertically ([a194ed4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a194ed4add0a1ed0c894183975fbea62a193406e))
* **mike:** rendre les espaces Mike indépendants du dossier sélectionné ([78f4828](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78f4828183660dc1b9f9076c5ac3700e1f7e4926))
* mistral-sessions ([5c5d525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c5d525940a80c0127eafa9ae664b5a98f2c4e6f))
* **mistral:** use OAuth CLI login ([cb33777](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb337774e98d45931d661604b47f390be0ef6ded))
* npm release it and README ([d27062e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d27062ed2927d048195b88fa5bf54dc520bba49c))
* npm release-it and README ([125a293](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/125a293f2a9315e1e60cc8805fa4d007fee7f7d7))
* **opencode:** list OpenCode Go models with reasoning variants ([#1265](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1265)) ([b7320c9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b7320c91d197ef64d505312797cd5f7b21f5d705)), closes [#840](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/840)
* **piecemaker:** ajouter le rendu des commandes de skill ([8f3cb5f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8f3cb5f005eccd9e0a0f1c07417c78165b522b00))
* **piecemaker:** ancrer durablement la navigation Mike en bas de la barre latérale ([67bba7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67bba7fe6b69f2277dba0a005f17d5c414ff7835))
* **piecemaker:** clarify chronology labels ([4ef44c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ef44c82ffe2abf022dcbcb2eff848921ed551cc))
* **piecemaker:** edit chronology people ([406139f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/406139fb18548a26c87b3a6b42389f9a3675ab5d))
* **piecemaker:** garder le dossier sélectionné et peindre l'onglet Dossier de suite ([59e7824](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/59e78244ec0b29bf72d9d1412aeca9551099c30c))
* **piecemaker:** harden timesheet extraction ([41e4ef5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41e4ef5ce310f2a331b4d13ffb527cd0e9de129f))
* **piecemaker:** hide timesheet internals on refresh ([f07183f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f07183f55e445d4defa40af695abc14c149b870f))
* **piecemaker:** install workspace skills and subagents on activation ([590b1d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/590b1d8f4043c7e0ab1a6f47f593cebd57e4d807))
* **piecemaker:** intégrer la sélection des dossiers ([47bd05d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/47bd05d628088862e6ab6e4a49b729c730010613))
* **piecemaker:** masque le surlignage dans la chronologie ([c442e46](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c442e46e1dba3f5114ba555e3e4ee0d4858c8474))
* **piecemaker:** monter la racine Mike sous ThemeProvider ([791ac6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/791ac6cb31c2a4f31feb9cfda9d531eb0cdec599))
* **piecemaker:** open chat when selecting a session ([b31ef14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b31ef14730de3187cddaf0823df5a1471e8ae3af))
* **piecemaker:** ouvrir le dossier depuis la barre latérale ([c5d28b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5d28b9f2a9ba52db9fa22339ccf56ab6b000281))
* **piecemaker:** place library before browser ([4c9bea2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c9bea25c8be53ef7699d39bd7febcfb9f288b9c))
* **piecemaker:** refermer la visionneuse de citations quand on change de dossier ([fdb3c08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fdb3c08dbafc2ed76a8efa12a8a4ce6175a4aa8b))
* **piecemaker:** refuser l'installation de LiteLLM, qui doublerait le proxy PII ([7c71bec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c71becf99646240d5498a431dd0c982e94d92c2))
* **piecemaker:** rename document index fields ([5838855](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58388559fa5f839aa4dd2228012910ea83e0f522))
* **piecemaker:** rendre la reprise du pipeline convert+scan durable après un crash ([dedf440](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dedf440c52bfe6416b5b722d20767b47bd482259))
* **piecemaker:** restaure le timeout GLiNER à 500s avec une relance avant fallback ([027ebf9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/027ebf91fa51d1ba70470af1813bda146cb35b86))
* **piecemaker:** restaure les personnes indexées ([e39541e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e39541e5d7bb13a1988288a07ecb7dc899e6f6f8))
* **piecemaker:** retirer l'injection de paragraphe CLAUDE.md et ajouter l'amorce Windows ([d090218](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d090218d9cd8d984a2b888e9e3a09bfa08c715f1))
* **piecemaker:** ship the library plugin SVG icon ([eaa04dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eaa04dcc81862855eb5957b522cbcceb887ca5e8))
* **piecemaker:** show indexed people in chronology ([650a24a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/650a24a317341518b82ccba4aa022b56654654d9))
* **piecemaker:** skip unused Graphify viewer render on chronology GET ([4671420](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4671420505ed7bfb4680da57447a1b883a8dc28d))
* **piecemaker:** stop redundant Dossier tab fetches on load and tab switch ([7ca4039](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7ca4039b405ee4bc51fe1daa82275fefa825e581))
* **piecemaker:** suivre les releases du produit ([72d347e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72d347e42a6095081a5ca5b2a67080346c3bf94d))
* **piecemaker:** supprime le timeout de 300s sur le chargement de GLiNER ([fee2fbd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fee2fbd09cfc8fa698080029cce3e69b3d66219f))
* **piecemaker:** trier les personnes citées ([b012bc3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b012bc31b657b334fe9e6257aca5bcab3f406117))
* **piecemaker:** un seul proxy PII, sur un port qui ne dérive plus ([2172416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2172416637f96d239971436d972856998b457880))
* **piecemaker:** use sidebar selection for dossier ([1af2eb7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1af2eb7bb9ecff514cc8098334f50b4bc1c11294))
* **pieces:** pourcentage continu markitdown→GLiNER au sein d'un groupe ([7157ed7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7157ed7ed4dca13c54c99d2c13ca7cf1bb61d97d))
* **pieces:** retirer le plafond de 200 pièces par traitement ([5c6cd41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c6cd411d670a99777154c5c6632a53c3253ce8a))
* **pwa:** retirer crossorigin=use-credentials du lien manifest ([4080085](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4080085d80cdd52412856698a3a8b32bf73698dd))
* rebrand release name and changelog header from CloudCLI UI to PieceMaker ([4027dbb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4027dbb5baeb978c1a31560bb2b7238808a4f0a1))
* regenerate package-lock.json to match package.json dependencies ([0d450f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d450f291f73aeb700761eee73c9d643da1f0036))
* regenerate package-lock.json with npm 10 (Linux) for CI compatibility ([e8a8888](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e8a8888e0fcc6e82572f90256ffd6c7ec9f23934))
* regenerate package-lock.json with npm 10.9.8 (matches CI Node 22) ([7bfcc1a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7bfcc1a9da474f148abec3da37f8b4e99d123f27))
* **release:** expose npm publish failures ([#1271](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1271)) ([46973fc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/46973fc962e63ed31983689e50fe75f921745cda))
* **release:** restaurer le passage du jeton npm perdu au merge CloudCLI ([eea8fe8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eea8fe8a23ba5d7e98a638acc60253bd821ac982))
* restore Legifrance MCP display name ([0a0458d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a0458d8273f09b1e78ffc6a935faf484714950e))
* **scheduled-messages:** interrupt a busy run instead of failing to send ([#1239](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1239)) ([c1be241](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1be241bc41586478f3d15f4dc6a5a6399d40aa1))
* **sessions:** keep an archived session archived across a rescan ([#1220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1220)) ([bfe7c49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bfe7c495792b21f027f057f555c39e2edb24d095))
* **settings:** remove about navigation button ([6980de8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6980de85c89ad36167d1af36dc8466e6fdd57074))
* **skills:** a plugin that ships commands keeps its skills too ([#1274](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1274)) ([b6083e0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b6083e0bc84ea5d8063191a057c52b0f4b0088c9)), closes [#1273](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1273)
* **timesheet:** add first column padding ([4f912e8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4f912e8d593361ab8e855bddab2a67466471cf88))
* **timesheet:** add table edge padding ([18d8643](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/18d86438d38f39cef261c910c8a0f025df5a7f5d))
* **timesheet:** align table cell spacing ([f38a01f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f38a01fffd48514c4ee63869e4769a41b2f9ec3f))
* **timesheet:** download monthly pdf directly ([879bdd5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/879bdd59781434c9be9f2538c81478344903f8d2))
* **timesheet:** force pdf text black ([170c9fe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/170c9feb9bec2661ed538d5b1808fd8ecdd1870d))
* **timesheet:** render pdf as monthly table ([14f18fb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/14f18fb9a3516a3e08311f2fbcb7f05731623934))
* upstream electron build bug ([5e73a49](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5e73a49b89b4f13766fc2e22723297a36e7dcef2))

### Performance

* **dossier:** précharge les vues juridiques ([0e3518c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e3518c46fbc4f424862c703b40623c98da3fe44))
* **piecemaker:** mettre en cache et paginer les pièces ([d279b6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d279b6d0dd20ce2a08ad0e6258cddc4ed2113f26))
* **piecemaker:** parallelize independent I/O in GET /repository/case ([d5c1974](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d5c197421ba1b6d021252a7c7fec7acd97f64295))

### Refactoring

* **addons:** de-brand mike/ to addons/ and externalize its strings to i18n ([9213cff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9213cff858feff263d77541c00353c8e91787367))
* **mike:** aligner la structure native sur celle de Mike ([5261982](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5261982cd53e474132074a407fcfb27456a39d83))
* **piecemaker:** remove retired Mike tabs and iframe integration ([f2edeee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2edeeeb6b6b43ec0cb14f66390e03386306960c))
* **piecemaker:** retirer l'ancien proxy PII Python externe ([2cdc416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cdc41697bca11d8513b52437ef76976f5f83704))
* **piecemaker:** retirer la dernière mention de l'ancien proxy Python ([63ccb13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63ccb13acda30f6da4036d19bbfb32f715c2adcf))
* **piecemaker:** retirer LiteLLM, tout passe par le proxy PII local ([f7d77ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7d77ac7194b6da32e709d6d3a4e80ebe6dab692))

### Documentation

* adopt release.yml as the single release pipeline (npm + GitHub Release) ([631ffcb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/631ffcbae0dffa12d7129084d636dbc355ed53f9))
* documenter les releases PieceMaker et CloudCLI ([988f606](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/988f606414a4ab08f26205702bc396d64435ee9e))
* **piecemaker:** ajouter un README dédié avec les commandes d'installation ([1029a81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1029a8154695945c545c6fe7c0fc7a91eb16aa5a))
* **piecemaker:** décrire les trois couches de protection des pièces ([316f320](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/316f320b691cce4e1d59e293e812a183d5c94e6c))
* **piecemaker:** lier agents.md à claude.md et n'installer qu'une commande ([9d46770](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d46770eca079304b4b9f3732ed65b97b6eeaa32))
* **piecemaker:** procédure de remontée upstream et règle de survie du proxy ([7688090](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/76880902e573a7ea42abde1f5958b20101565e85))
* replace npm install with universal bootstrap one-liners ([939ed5e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/939ed5ed766dfa06bbc7e7b728f606bf01993828))

### Styling

* **piecemaker:** alléger la fenêtre d’anonymisation ([0b5cdaf](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0b5cdafd12b85e676520320f4a963d4d866b4ec8))
* **piecemaker:** apply Mike design rules ([3f634f0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f634f0de92d99e62b86f19823858862e550927a))
* **piecemaker:** increase interface font size ([b798b95](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b798b953b83c64446728e9a5cb0b259e660c7a41))
* **piecemaker:** increase text utility sizes ([0dd9baa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0dd9baa1584fe174cbe6687867f813a913b3abaf))
* **piecemaker:** normalize hover palette ([786c272](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/786c272e71c8a0b0185257189f39874221e593f7))
* **piecemaker:** refine left pane surface ([dca3769](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/dca376954f140081fd3b51ffef498680728e3208))
* **piecemaker:** unify plugin surfaces ([91cc661](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/91cc661f56fc3f1ad462a95fc959396062d14289))
* **piecemaker:** use Garamond interface type ([210d23d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/210d23dfc54b328906280ea5bb5a5b1fb7740cee))
* **timesheet:** match library icon design ([b62f568](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b62f568a9812a996857b57af850cb9cf3ac5fcdb))
* **timesheet:** mirror library styling ([96265d7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/96265d7447e70b2154694793417d227f9660cf41))
* **timesheet:** remove blue from icon ([c7c2be1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c7c2be1c495cfdb0d631d128fe30b99fd3a20a74))

### Maintenance

* bump version to 1.0.1, document npm publish process ([543cfaa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/543cfaa39404d6aabede77bab5ab10375a518f63))
* **dossier:** régénérer le graphe juridique Graphify ([a1bb98c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a1bb98c418fe439f246992c40c91fd527863c761))
* **piecemaker:** masquer le badge GitHub star via product.config.json ([e3c7c8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3c7c8f6ee622889a35cd511c7a3320ea735d701))
* **piecemaker:** régénérer les overrides i18n et le verrou après la remontée ([9e4e5a9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9e4e5a9da3467717974d9868212c66c23d5c036e))
* **piecemaker:** retirer la logique d'arrêt du LiteLLM résiduel ([f2b5b2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2b5b2bb9cab58c7e5f3d12c2b28bcab8d6adc4f))
* **piecemaker:** retirer le bloc d'instructions de dossier juridique du dépôt de code ([870af2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/870af2b57c807abe3861f5e38a8b7953afe633cd))
* **piecemaker:** retirer le script de réinitialisation du mot de passe ([63a1800](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63a1800db1a5e0ea964056a8bb35d229937f2334))
* **piecemaker:** supprimer les sauvegardes mortes suivies par git ([18b0827](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/18b0827ade2a49b0a279e70a4707e5c7730b5fc5))
* **release:** v1.0.3 ([0f7f8e9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0f7f8e9863fbdcc47db383076caceece6766f21a))
* **release:** v1.0.4 ([3ee99b4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3ee99b4733ea3b6e3e907b3a13655b24b58c0583))
* **release:** v1.37.3 ([70e5785](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/70e57859b6224ff0eb0539fcde7d13a3186c9c93))
* separate user mapping changes ([bff9e48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bff9e48861981ac4a30ed3a3c112795c5e30e44e))
* set initial npm publish version to 1.0.0 ([e0af968](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0af9682eb0b24b9c4ba54bba8c01762f99664d0))
* sync package-lock.json with package.json ([d3bb715](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3bb715804810a016ff0687dd886a44bc9274e38))
* sync package.json to already-published npm version 1.0.2 ([ddfbb8c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ddfbb8cbd409df94d665926ed3978a2f2006fe2b))
* sync pending changes ([09664cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09664cb9517751158fdd3583e407bf9762ef41de))
* untrack CLAUDE.md, keep it local-only via .gitignore ([6f94a4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f94a4d31733aeec5a93505820e1e77e8294ddab))
* update PieceMaker case metadata ([e2ec5b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2ec5b109e52b884c12a1900d2dee2b31992c50c))

### CI/CD

* **piecemaker:** add public github package release ([776a72e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/776a72e18fc671c4f23ac2871237be938b6a6c36))
* publish package to npmjs.org instead of GitHub Packages ([f8b8247](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8b8247669ecab771519f38c476ce3ca5ac0718f))

### Tests

* **piecemaker:** couvrir les routes de levée de protection ([71fc0f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/71fc0f26831536d70a658f3daf02ea539bee2e08))
* **piecemaker:** garde-fou contre la perte du correctif d'amorçage au merge ([562c6e5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/562c6e5bfccf830a78eb3d8b842f72b029820991))
* **piecemaker:** rendre le test du sélecteur de workflows indépendant du minutage ([166a927](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/166a927d093708b525d4e6749cb9aac49e3e11b1))

### Build

* library plugin ([6ed7533](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ed7533b40b351a8d19b830532dd9ea36199929d))

## [1.0.4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.0.3...v1.0.4) (2026-09-14)

### Bug Fixes

* rebrand release name and changelog header from CloudCLI UI to PieceMaker ([4027dbb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4027dbb5baeb978c1a31560bb2b7238808a4f0a1))

# Changelog

All notable changes to CloudCLI UI will be documented in this file.


## [1.37.13](https://github.com/siteboon/claudecodeui/compare/v1.37.12...v1.37.13) (2026-12-10)

### New Features

* **chat:** quote part of a reply into the composer or a new session ([#1966](https://github.com/siteboon/claudecodeui/issues/1966)) ([438cdbe](https://github.com/siteboon/claudecodeui/commit/438cdbe6f30e29e7c877f4b5a97a09882f975d77))
* **i18n:** complete Japanese translation and add Japanese git namespace ([#1943](https://github.com/siteboon/claudecodeui/issues/1943)) ([29736fb](https://github.com/siteboon/claudecodeui/commit/29736fbb2002655a1cfc6a367a962e87ce3ac28f)), closes [#1768](https://github.com/siteboon/claudecodeui/issues/1768)
* **opencode:** add MiniMax M4 to the OpenCode Go catalog ([#1933](https://github.com/siteboon/claudecodeui/issues/1933)) ([c975dbd](https://github.com/siteboon/claudecodeui/commit/c975dbd57731179caac8cc0862862328cca7ce50))
* **providers:** list Amazon Bedrock's models in the Claude and Codex pickers ([#1930](https://github.com/siteboon/claudecodeui/issues/1930)) ([92add90](https://github.com/siteboon/claudecodeui/commit/92add9091948d9b1b91f7d6b781f83673ef20714))

### Bug Fixes

* **chat:** display text from wrapped MCP results ([#1938](https://github.com/siteboon/claudecodeui/issues/1938)) ([34348f9](https://github.com/siteboon/claudecodeui/commit/34348f94e44d7701a8fae6654a6db9df51f8e09b))
* **chat:** move a Claude session to its new transcript after a first-prompt edit ([#1956](https://github.com/siteboon/claudecodeui/issues/1956)) ([3371f03](https://github.com/siteboon/claudecodeui/commit/3371f0307976412dc3e6f7430499554b2aa30091))
* **chat:** show AskUserQuestion answers as they arrive ([#1947](https://github.com/siteboon/claudecodeui/issues/1947)) ([724671c](https://github.com/siteboon/claudecodeui/commit/724671cb22c7b310a6b13e88ea23915a5144555a))
* **version:** ignore pre-release suffixes when checking for updates ([#1927](https://github.com/siteboon/claudecodeui/issues/1927)) ([0872dda](https://github.com/siteboon/claudecodeui/commit/0872dda7c20bb1b0f77f2a88a400d572e2149095))

## [1.37.12](https://github.com/siteboon/claudecodeui/compare/v1.37.11...v1.37.12) (2026-12-07)

### New Features

* **notifications:** say the project and session name after the sound ([#1892](https://github.com/siteboon/claudecodeui/issues/1892)) ([e2f59c2](https://github.com/siteboon/claudecodeui/commit/e2f59c293672c894c835c4ec0d01070a2a0983c3)), closes [#1891](https://github.com/siteboon/claudecodeui/issues/1891)
* **opencode:** add MiniMax M3.1 Flash to the OpenCode Go catalog ([#1883](https://github.com/siteboon/claudecodeui/issues/1883)) ([f000b29](https://github.com/siteboon/claudecodeui/commit/f000b29932ba039d01acf824f2a94bd2bea2420f))
* **plugins:** let plugin UIs archive or delete projects and sessions ([#1880](https://github.com/siteboon/claudecodeui/issues/1880)) ([64d2c97](https://github.com/siteboon/claudecodeui/commit/64d2c973ebef9f7061b2d9ff6ab96f04e6f02ac6))
* **shell:** keep a detached PTY alive while it is producing output ([#1912](https://github.com/siteboon/claudecodeui/issues/1912)) ([a96c00a](https://github.com/siteboon/claudecodeui/commit/a96c00a165ebc91e4da36ff8781c0db3fc95c91d)), closes [#1904](https://github.com/siteboon/claudecodeui/issues/1904)
* **sidebar:** collapse projects in the archive ([#1909](https://github.com/siteboon/claudecodeui/issues/1909)) ([5a789ef](https://github.com/siteboon/claudecodeui/commit/5a789ef47de2b4691531ca143cbc09345b8af08b))

### Bug Fixes

* **chat:** refuse to send while the routed session is unresolved ([#1932](https://github.com/siteboon/claudecodeui/issues/1932)) ([747a8e2](https://github.com/siteboon/claudecodeui/commit/747a8e2fd219ca9c0baa576e710577f2056dabd2)), closes [#1847](https://github.com/siteboon/claudecodeui/issues/1847)
* **chat:** stop the transcript jumping while scrolling up ([#1931](https://github.com/siteboon/claudecodeui/issues/1931)) ([21fe7cd](https://github.com/siteboon/claudecodeui/commit/21fe7cdfdb64cb20c6693c39659d60d8ef2c721e))
* **i18n:** fill Korean translation gaps and localize plugin labels ([#1903](https://github.com/siteboon/claudecodeui/issues/1903)) ([7f8c8fc](https://github.com/siteboon/claudecodeui/commit/7f8c8fc4beca442ce08a0fb05fff4f39a871b496))
* **sidebar:** keep project session row heights stable ([#1900](https://github.com/siteboon/claudecodeui/issues/1900)) ([06a6fe7](https://github.com/siteboon/claudecodeui/commit/06a6fe73c092272f13e116f05103829456697964))

### Documentation

* **plugins:** list the Bedrock Usage plugin ([#1910](https://github.com/siteboon/claudecodeui/issues/1910)) ([f66351f](https://github.com/siteboon/claudecodeui/commit/f66351fa10360921234dac2efa6605602cd54a6d)), closes [#1907](https://github.com/siteboon/claudecodeui/issues/1907)
* **plugins:** list the CoAgent plugin ([#1885](https://github.com/siteboon/claudecodeui/issues/1885)) ([0aa1a35](https://github.com/siteboon/claudecodeui/commit/0aa1a35f2216939eeb40b8117626c6bee0e77b9b)), closes [#1862](https://github.com/siteboon/claudecodeui/issues/1862) [#1863](https://github.com/siteboon/claudecodeui/issues/1863)

## [1.37.11](https://github.com/siteboon/claudecodeui/compare/v1.37.10...v1.37.11) (2026-11-27)

### New Features

* **agent-api:** permission mode per run, capabilities and session status ([#1863](https://github.com/siteboon/claudecodeui/issues/1863)) ([06eb312](https://github.com/siteboon/claudecodeui/commit/06eb312a371b7da839aa08b4182e87c4ba414ffe))
* **chat:** remember the permission mode per session and start new chats from the project's last selection ([#1850](https://github.com/siteboon/claudecodeui/issues/1850)) ([1e9558d](https://github.com/siteboon/claudecodeui/commit/1e9558dc0dd29f1f9f4d10fc9fbf92a420507210)), closes [#1740](https://github.com/siteboon/claudecodeui/issues/1740)
* **plugins:** let plugins render the chat rows of their tools ([#1862](https://github.com/siteboon/claudecodeui/issues/1862)) ([8026251](https://github.com/siteboon/claudecodeui/commit/802625193deb419055eba6a7bd54deb0cfd677c6))
* **sidebar:** pin sessions from conversation search results ([#1865](https://github.com/siteboon/claudecodeui/issues/1865)) ([12af41e](https://github.com/siteboon/claudecodeui/commit/12af41eb90094346f20f0a21dc7f1dcd6cadecdd))

### Bug Fixes

* **chat:** restore full-width composer on narrow panes and align activity tabs ([#1876](https://github.com/siteboon/claudecodeui/issues/1876)) ([a2b8d44](https://github.com/siteboon/claudecodeui/commit/a2b8d4489cc2be4e27e3ceb176f9649a9db2c8b5)), closes [#1830](https://github.com/siteboon/claudecodeui/issues/1830) [pre-#1830](https://github.com/siteboon/pre-/issues/1830)

## [1.37.10](https://github.com/siteboon/claudecodeui/compare/v1.37.9...v1.37.10) (2026-11-25)

### New Features

* **chat:** scale transcript and composer width with the pane ([#1830](https://github.com/siteboon/claudecodeui/issues/1830)) ([b1d5fb2](https://github.com/siteboon/claudecodeui/commit/b1d5fb298dcc1426a048b7d0e7ab1593ae57fe0a))
* **codex:** update the Codex CLI from Settings without rebuilding CloudCLI ([#1802](https://github.com/siteboon/claudecodeui/issues/1802)) ([4dcbb71](https://github.com/siteboon/claudecodeui/commit/4dcbb7145fc4afd5119ca7cfff9d9ff1ec59fba7))
* **sidebar:** pin sessions while preserving fork trees ([#1812](https://github.com/siteboon/claudecodeui/issues/1812)) ([53dea39](https://github.com/siteboon/claudecodeui/commit/53dea39fab9e98d23252276c09b32e328f4f558d))

### Bug Fixes

* **assets:** report and correlate attachment upload failures ([#1814](https://github.com/siteboon/claudecodeui/issues/1814)) ([16defeb](https://github.com/siteboon/claudecodeui/commit/16defeb6d83841dbef5c4f19972eabafc8605a11))
* **auth:** compare API_KEY and Browser MCP token in constant time ([#1804](https://github.com/siteboon/claudecodeui/issues/1804)) ([b695914](https://github.com/siteboon/claudecodeui/commit/b6959148ec006f258d737e72bb630ff2e5e84672))
* **chat:** improve markdown table column sizing and line breaks ([#1825](https://github.com/siteboon/claudecodeui/issues/1825)) ([d0604e2](https://github.com/siteboon/claudecodeui/commit/d0604e2cc350cc345dd6a6b8d14223ff119b5555))
* **chat:** name attachments refused for size or count instead of dropping them ([#1801](https://github.com/siteboon/claudecodeui/issues/1801)) ([d17b8a9](https://github.com/siteboon/claudecodeui/commit/d17b8a97d2ba66daa6a97e21b464f3cf5aab2506))
* **editor:** stop the docked editor from snapping width when the resize handle is pressed ([#1799](https://github.com/siteboon/claudecodeui/issues/1799)) ([3aa4645](https://github.com/siteboon/claudecodeui/commit/3aa464521a3881d454dc2a34354d6904fcc51116))
* keep optional web fonts from blocking startup ([#1815](https://github.com/siteboon/claudecodeui/issues/1815)) ([09ff15b](https://github.com/siteboon/claudecodeui/commit/09ff15bd6680edb6f230cee9d8e27041d5a577dd))
* **models:** keep a provider-reported session model that equals the built-in default ([#1813](https://github.com/siteboon/claudecodeui/issues/1813)) ([43e57ec](https://github.com/siteboon/claudecodeui/commit/43e57ecf2f712ff533e5b3f51536fb675d8861f1))
* **server:** parse request bodies only after authentication ([#1805](https://github.com/siteboon/claudecodeui/issues/1805)) ([d3d8741](https://github.com/siteboon/claudecodeui/commit/d3d87414d64c6367ed0c85f5a6015e9a12793475))

## [1.37.9](https://github.com/siteboon/claudecodeui/compare/v1.37.8...v1.37.9) (2026-11-16)

### New Features

* **claude:** offer pinned model versions in the Claude model picker ([#1790](https://github.com/siteboon/claudecodeui/issues/1790)) ([5bf1e91](https://github.com/siteboon/claudecodeui/commit/5bf1e91da160cffdd0767b5cbe6c17da4d9395b1))
* **desktop:** add Linux .deb build ([#1092](https://github.com/siteboon/claudecodeui/issues/1092)) ([a8c7813](https://github.com/siteboon/claudecodeui/commit/a8c781397e38bde5f9020d4605bcfc382350c4e1)), closes [#1066](https://github.com/siteboon/claudecodeui/issues/1066)
* **i18n:** complete Turkish translation and add Turkish git namespace ([#1768](https://github.com/siteboon/claudecodeui/issues/1768)) ([62cfa8e](https://github.com/siteboon/claudecodeui/commit/62cfa8e526051ceff52a3b50d755b3598d2364fc))
* **sidebar:** load older conversations on scroll ([#1784](https://github.com/siteboon/claudecodeui/issues/1784)) ([d18035f](https://github.com/siteboon/claudecodeui/commit/d18035f4c1087d0e5de930a58ea06ac19b0353eb)), closes [#1735](https://github.com/siteboon/claudecodeui/issues/1735)
* **sidebar:** show forked sessions as a tree in Projects ([#1621](https://github.com/siteboon/claudecodeui/issues/1621)) ([9497bcb](https://github.com/siteboon/claudecodeui/commit/9497bcb94a25ad44b379ec2f9fd9f5da36b7059e))

### Bug Fixes

* **agent:** let an API caller run Claude attended for MCP forms ([#1766](https://github.com/siteboon/claudecodeui/issues/1766)) ([8b46503](https://github.com/siteboon/claudecodeui/commit/8b46503e9a1e4c6aaa3e0d90110dc540ac8b5af5))
* **chat:** clean up only the chat a send came from ([#1775](https://github.com/siteboon/claudecodeui/issues/1775)) ([44fb09e](https://github.com/siteboon/claudecodeui/commit/44fb09e6646b20a934924219861f8b9e96d75309)), closes [#1774](https://github.com/siteboon/claudecodeui/issues/1774)
* **chat:** dispatch a queued message as soon as the run it waited on settles ([#1697](https://github.com/siteboon/claudecodeui/issues/1697)) ([affe25d](https://github.com/siteboon/claudecodeui/commit/affe25d7a455052460e9c6bb9d9a6759847bb990)), closes [#1331](https://github.com/siteboon/claudecodeui/issues/1331) [#1331](https://github.com/siteboon/claudecodeui/issues/1331) [#1338](https://github.com/siteboon/claudecodeui/issues/1338) [#1763](https://github.com/siteboon/claudecodeui/issues/1763)
* **chat:** keep token usage visible while the agent asks a question ([#1785](https://github.com/siteboon/claudecodeui/issues/1785)) ([a3a1d3a](https://github.com/siteboon/claudecodeui/commit/a3a1d3ab0f210649607c2291fd59a4a4ed1c5164))
* **chat:** report a background task stop that does not take ([#1762](https://github.com/siteboon/claudecodeui/issues/1762)) ([4e20c29](https://github.com/siteboon/claudecodeui/commit/4e20c29c313071baef2d973051e8ac272afb6b4a))
* **chat:** stop Escape in a rename or menu from aborting the running turn ([#1791](https://github.com/siteboon/claudecodeui/issues/1791)) ([e3980d6](https://github.com/siteboon/claudecodeui/commit/e3980d60082c047292497ace1aceec3905f8389c))
* clarify Fable naming convention ([0d94dcc](https://github.com/siteboon/claudecodeui/commit/0d94dcc616acbb6b307dec11d8245d9b785bcb78))
* **opencode:** read v2 `providers` config and JSONC for status and models ([#1783](https://github.com/siteboon/claudecodeui/issues/1783)) ([66c507a](https://github.com/siteboon/claudecodeui/commit/66c507ae4eae1ac2c151a0581fcd022caebd270f)), closes [#1771](https://github.com/siteboon/claudecodeui/issues/1771)
* **scheduled-messages:** stop one held-open turn from blocking every queued message ([#1763](https://github.com/siteboon/claudecodeui/issues/1763)) ([a306d01](https://github.com/siteboon/claudecodeui/commit/a306d01cb7ebdad33317e84a8b73142283167dc9))
* **side-questions:** keep reasoning out of answers and break between messages ([#1767](https://github.com/siteboon/claudecodeui/issues/1767)) ([fe5b2e7](https://github.com/siteboon/claudecodeui/commit/fe5b2e71fce6e79b18f451f9bee026019bc719aa))

## [1.37.8](https://github.com/siteboon/claudecodeui/compare/v1.37.7...v1.37.8) (2026-11-07)

### New Features

* **browser-use:** add browser_upload_file MCP tool ([#1704](https://github.com/siteboon/claudecodeui/issues/1704)) ([2c49a4a](https://github.com/siteboon/claudecodeui/commit/2c49a4a178b47bf90a27f405fb7692d9c528b70b))
* **chat:** side questions answered by each provider's own session ([#1673](https://github.com/siteboon/claudecodeui/issues/1673)) ([dcc0bfb](https://github.com/siteboon/claudecodeui/commit/dcc0bfbce58142ca41c526d13c83b7e5a9b4cf3e)), closes [#N](https://github.com/siteboon/claudecodeui/issues/N) [#1698](https://github.com/siteboon/claudecodeui/issues/1698)
* **chat:** steer a message into the running Claude turn at its next tool call ([#1760](https://github.com/siteboon/claudecodeui/issues/1760)) ([624da21](https://github.com/siteboon/claudecodeui/commit/624da21b795e90d1bdaa18c947d1868391dbe9fc))
* **code-editor:** download the original file from the binary viewer ([#1759](https://github.com/siteboon/claudecodeui/issues/1759)) ([ca95ec4](https://github.com/siteboon/claudecodeui/commit/ca95ec4ce50bd165d296484206dcf9b450b0add0)), closes [#1692](https://github.com/siteboon/claudecodeui/issues/1692)
* **notifications:** add an opt-in webhook channel for run lifecycle events ([#1714](https://github.com/siteboon/claudecodeui/issues/1714)) ([0b581d4](https://github.com/siteboon/claudecodeui/commit/0b581d4c19566988236699b6f72b2d99efeb0e29)), closes [#1586](https://github.com/siteboon/claudecodeui/issues/1586)
* **sidebar:** separate Archive and Delete in the session menu ([#1758](https://github.com/siteboon/claudecodeui/issues/1758)) ([b994762](https://github.com/siteboon/claudecodeui/commit/b994762e09720bdfdac30d37766864bf69cb9ac2))

### Bug Fixes

* **chat:** decode Unicode file link paths before opening ([#1711](https://github.com/siteboon/claudecodeui/issues/1711)) ([58a28e0](https://github.com/siteboon/claudecodeui/commit/58a28e0445dbf194ada459cb5ccf0edb9f7631af))
* **chat:** show MCP elicitation requests instead of declining them unseen ([#1725](https://github.com/siteboon/claudecodeui/issues/1725)) ([c6d6668](https://github.com/siteboon/claudecodeui/commit/c6d6668d50b01bf12036ebfbb088aac8020b86da))
* **file-tree:** fall back when Copy Path cannot use the Clipboard API ([#1719](https://github.com/siteboon/claudecodeui/issues/1719)) ([1e580f1](https://github.com/siteboon/claudecodeui/commit/1e580f1e9f0431685d916657704985a6f238fd7a)), closes [#1642](https://github.com/siteboon/claudecodeui/issues/1642) [#1642](https://github.com/siteboon/claudecodeui/issues/1642)
* **opencode:** list the user's OpenCode models on slow or busy hosts ([#1724](https://github.com/siteboon/claudecodeui/issues/1724)) ([b28a767](https://github.com/siteboon/claudecodeui/commit/b28a767c1c2426b19b9536db1b2b68e52638a9f2)), closes [#1695](https://github.com/siteboon/claudecodeui/issues/1695)
* **opencode:** read only the requested page of a session's history ([#1722](https://github.com/siteboon/claudecodeui/issues/1722)) ([0bd1b79](https://github.com/siteboon/claudecodeui/commit/0bd1b79b821b891f09e18b3ff4a88f9fda55e5f3)), closes [#1696](https://github.com/siteboon/claudecodeui/issues/1696) [#1696](https://github.com/siteboon/claudecodeui/issues/1696)

### Documentation

* **plugins:** list the ccx plugin ([#1718](https://github.com/siteboon/claudecodeui/issues/1718)) ([7c1a631](https://github.com/siteboon/claudecodeui/commit/7c1a631f94ab321cbf057aca1db1e3f134bfff00)), closes [#1636](https://github.com/siteboon/claudecodeui/issues/1636)

### Maintenance

* **deps:** upgrade Codex CLI and SDK to 0.166.0 ([#1738](https://github.com/siteboon/claudecodeui/issues/1738)) ([7288d19](https://github.com/siteboon/claudecodeui/commit/7288d194e33fd6e4bf07dabe593ceb3ebcebedf3))

## [1.37.7](https://github.com/siteboon/claudecodeui/compare/v1.37.6...v1.37.7) (2026-10-31)

### New Features

* **browser-use:** let the user click and type in the Browser panel ([#1571](https://github.com/siteboon/claudecodeui/issues/1571)) ([a3a51d9](https://github.com/siteboon/claudecodeui/commit/a3a51d906ffb0906428f2fdbd13e2657441e96eb)), closes [#1570](https://github.com/siteboon/claudecodeui/issues/1570)
* **sidebar:** rename sessions by double-clicking their title ([#1693](https://github.com/siteboon/claudecodeui/issues/1693)) ([fc2de9f](https://github.com/siteboon/claudecodeui/commit/fc2de9ff5742865f0fc51d2dcebb44057120f58a))

### Bug Fixes

* **chat:** keep Enter a newline on on-screen keyboards ([#1602](https://github.com/siteboon/claudecodeui/issues/1602)) ([a11e469](https://github.com/siteboon/claudecodeui/commit/a11e469a56e143865de868ad46a1ce30152e7c14))
* **chat:** keep the composer buttons on one row as the token count grows ([#1683](https://github.com/siteboon/claudecodeui/issues/1683)) ([383e4f1](https://github.com/siteboon/claudecodeui/commit/383e4f1a67dd41e25a434770278d7707622cf8b4))
* **claude:** label SDK sessions as claudecodeui ([#1677](https://github.com/siteboon/claudecodeui/issues/1677)) ([154b3b1](https://github.com/siteboon/claudecodeui/commit/154b3b14d350a372dc085a62fa70f7e5e1810305))
* **sidebar:** offer session forking in the mobile options sheet ([#1597](https://github.com/siteboon/claudecodeui/issues/1597)) ([3491cf9](https://github.com/siteboon/claudecodeui/commit/3491cf9fa4262cf85bfffca4829d565ff959bcdf))

## [1.37.6](https://github.com/siteboon/claudecodeui/compare/v1.37.5...v1.37.6) (2026-10-27)

### New Features

* **chat:** name the permission mode in the composer ([#1631](https://github.com/siteboon/claudecodeui/issues/1631)) ([a82918c](https://github.com/siteboon/claudecodeui/commit/a82918cac9cde8bee79173b193002efdbe1f7a30)), closes [#1593](https://github.com/siteboon/claudecodeui/issues/1593)
* **i18n:** add Simplified and Traditional Chinese Git namespace ([#1653](https://github.com/siteboon/claudecodeui/issues/1653)) ([ba51f62](https://github.com/siteboon/claudecodeui/commit/ba51f627813fcf79c11ce9ec76782401d76f5b20))
* **i18n:** complete Spanish translations ([#1624](https://github.com/siteboon/claudecodeui/issues/1624)) ([7238368](https://github.com/siteboon/claudecodeui/commit/7238368fca24e90938e9a6736d38af8b86575eb9))
* **providers:** show installed CLI versions and update a CLI from Settings ([#1609](https://github.com/siteboon/claudecodeui/issues/1609)) ([bfb5319](https://github.com/siteboon/claudecodeui/commit/bfb531973a00fb3b1b77db18d9fa07de36390811)), closes [#1529](https://github.com/siteboon/claudecodeui/issues/1529)
* **sidebar:** optionally remember expanded projects ([#1648](https://github.com/siteboon/claudecodeui/issues/1648)) ([97560f1](https://github.com/siteboon/claudecodeui/commit/97560f12e4d2e62f9bb0bdbdc2884c7d960deecf))

### Bug Fixes

* **chat:** clear a background task chip whose task already ended ([#1657](https://github.com/siteboon/claudecodeui/issues/1657)) ([3fe5aaa](https://github.com/siteboon/claudecodeui/commit/3fe5aaa3e634da080cd3ffde670529b1f4ae7578)), closes [#1656](https://github.com/siteboon/claudecodeui/issues/1656)
* **chat:** keep every follow-up queued while a turn runs ([#1634](https://github.com/siteboon/claudecodeui/issues/1634)) ([527d2ea](https://github.com/siteboon/claudecodeui/commit/527d2ea8239b340ea396f90ad8e858f0eaed14f8)), closes [#1587](https://github.com/siteboon/claudecodeui/issues/1587) [#1587](https://github.com/siteboon/claudecodeui/issues/1587)
* **claude:** keep the Artifact tools in SDK-driven sessions ([#1647](https://github.com/siteboon/claudecodeui/issues/1647)) ([09e6106](https://github.com/siteboon/claudecodeui/commit/09e61067be9338efc7fc0b23f358414d3e47ca50))
* **claude:** type buildClaudeSdkEnv so the server build passes ([#1674](https://github.com/siteboon/claudecodeui/issues/1674)) ([cbdf8a4](https://github.com/siteboon/claudecodeui/commit/cbdf8a417527f2a73a687d133854bf7ec3c83180))
* **file-tree:** let the viewer read any file under the workspace root ([#1622](https://github.com/siteboon/claudecodeui/issues/1622)) ([80fbeac](https://github.com/siteboon/claudecodeui/commit/80fbeac124f917a9e67787777eb95a463582e62d))
* **scheduled-messages:** take a sent message's banner down without a reload ([#1613](https://github.com/siteboon/claudecodeui/issues/1613)) ([4edd7e9](https://github.com/siteboon/claudecodeui/commit/4edd7e940fa90d52fb3588aea269511f6d64ca2d)), closes [#1546](https://github.com/siteboon/claudecodeui/issues/1546) [#1546](https://github.com/siteboon/claudecodeui/issues/1546)
* **sessions:** make the session watcher's ignore list take effect again ([#1638](https://github.com/siteboon/claudecodeui/issues/1638)) ([e66cafc](https://github.com/siteboon/claudecodeui/commit/e66cafcb6129297060e612bcfccf867343828045)), closes [#1156](https://github.com/siteboon/claudecodeui/issues/1156)
* **sessions:** skip malformed JSONL lines instead of dropping the rest of the file ([#1643](https://github.com/siteboon/claudecodeui/issues/1643)) ([6780c08](https://github.com/siteboon/claudecodeui/commit/6780c0845c924f664243782ffd703f5e4097a690))
* **sidebar:** make "Load more sessions" fetch every time it is clicked ([#1629](https://github.com/siteboon/claudecodeui/issues/1629)) ([8d9bfbc](https://github.com/siteboon/claudecodeui/commit/8d9bfbcd0923019b53eedadf94567e3d79e21b9e)), closes [#1598](https://github.com/siteboon/claudecodeui/issues/1598) [#1598](https://github.com/siteboon/claudecodeui/issues/1598)

### Refactoring

* **claude:** migrate the runtime provider to TypeScript ([#1600](https://github.com/siteboon/claudecodeui/issues/1600)) ([7ccd6ab](https://github.com/siteboon/claudecodeui/commit/7ccd6ab9a1829f7e82e55a1e2a49bc0c4bf5dc2f))

## [1.37.5](https://github.com/siteboon/claudecodeui/compare/v1.37.4...v1.37.5) (2026-10-17)

### New Features

* **chat:** offer to queue a message behind a session's background work ([#1583](https://github.com/siteboon/claudecodeui/issues/1583)) ([82a2b62](https://github.com/siteboon/claudecodeui/commit/82a2b62a5e6085a41acb3ac908fa21e493ba43fd))
* **opencode:** show task calls as subagents ([#1443](https://github.com/siteboon/claudecodeui/issues/1443)) ([02e44b0](https://github.com/siteboon/claudecodeui/commit/02e44b016d43aadf3513ff2795e536df3817f4b4))
* **providers:** let a provider list only its custom models ([#1561](https://github.com/siteboon/claudecodeui/issues/1561)) ([abc14eb](https://github.com/siteboon/claudecodeui/commit/abc14eb27cc4b60b08535983953a9f6912205969)), closes [#1513](https://github.com/siteboon/claudecodeui/issues/1513)

### Bug Fixes

* **auth:** ignore auth headers replayed by cached responses ([#1549](https://github.com/siteboon/claudecodeui/issues/1549)) ([b26207a](https://github.com/siteboon/claudecodeui/commit/b26207ac5edd10c7558cf9894d151810b998257a))
* **claude:** measure the context window against the SDK-reported window ([#1557](https://github.com/siteboon/claudecodeui/issues/1557)) ([5d76a2d](https://github.com/siteboon/claudecodeui/commit/5d76a2d85d957912e7e9c83a25731d86d48162a5)), closes [#1505](https://github.com/siteboon/claudecodeui/issues/1505)
* **codex:** read inherited history in reference-backed forks ([#1530](https://github.com/siteboon/claudecodeui/issues/1530)) ([92ccebc](https://github.com/siteboon/claudecodeui/commit/92ccebc660749e63ba8f2b51fac3e3ba2c8b7462))
* **commands:** keep multi-line slash command arguments in $ARGUMENTS ([#1581](https://github.com/siteboon/claudecodeui/issues/1581)) ([d1a4929](https://github.com/siteboon/claudecodeui/commit/d1a49297dd3884c5c4299694d379e76be11be25f)), closes [#1523](https://github.com/siteboon/claudecodeui/issues/1523) [#1523](https://github.com/siteboon/claudecodeui/issues/1523) [#1523](https://github.com/siteboon/claudecodeui/issues/1523)
* **opencode:** discover models for connected providers ([#1578](https://github.com/siteboon/claudecodeui/issues/1578)) ([6c50659](https://github.com/siteboon/claudecodeui/commit/6c506597d677988bcddf9b79bee982ef05d9cad9))
* **plugins:** explain why a plugin git clone or pull failed ([#1562](https://github.com/siteboon/claudecodeui/issues/1562)) ([94da1c2](https://github.com/siteboon/claudecodeui/commit/94da1c221f15a377e9624753d8009ca35c3c06f7)), closes [#1511](https://github.com/siteboon/claudecodeui/issues/1511) [#1511](https://github.com/siteboon/claudecodeui/issues/1511)
* **sessions:** show pasted text instead of raw <pasted_content> tags ([#1504](https://github.com/siteboon/claudecodeui/issues/1504)) ([0753fc6](https://github.com/siteboon/claudecodeui/commit/0753fc6b3b9d46b243fdf5e8ada8a0a8932b3f7f))
* **sessions:** stop showing logged API requests as repeated messages ([#1596](https://github.com/siteboon/claudecodeui/issues/1596)) ([16311b6](https://github.com/siteboon/claudecodeui/commit/16311b635197bf8cff6a5ed7ceeeb9fba3a9960b))

### Documentation

* **plugins:** drop the Claude Watch plugin whose repository is gone ([#1577](https://github.com/siteboon/claudecodeui/issues/1577)) ([cfd2cc0](https://github.com/siteboon/claudecodeui/commit/cfd2cc0218cc44a2c6be741e5582b0242215df30)), closes [#1510](https://github.com/siteboon/claudecodeui/issues/1510)

## [1.37.4](https://github.com/siteboon/claudecodeui/compare/v1.37.3...v1.37.4) (2026-10-09)

### New Features

* **1188:** let the sidebar be resized ([#1189](https://github.com/siteboon/claudecodeui/issues/1189)) ([6c51fca](https://github.com/siteboon/claudecodeui/commit/6c51fcaa76c250af70561fad7312c5a7f841a733))
* **chat:** label each assistant reply with the model that answered it ([#1391](https://github.com/siteboon/claudecodeui/issues/1391)) ([7f4eba7](https://github.com/siteboon/claudecodeui/commit/7f4eba78c4dc887df9ca2c640e4ac6555996a426)), closes [#1059](https://github.com/siteboon/claudecodeui/issues/1059)
* **chat:** render workspace image paths in markdown ([#1307](https://github.com/siteboon/claudecodeui/issues/1307)) ([4b98d2e](https://github.com/siteboon/claudecodeui/commit/4b98d2eaec077470b737790b32e896051c5ff5ba))
* **chat:** say a compaction out loud, as one row with its summary folded in ([#1295](https://github.com/siteboon/claudecodeui/issues/1295)) ([d450ed8](https://github.com/siteboon/claudecodeui/commit/d450ed8521e71d731265021c75980656ab20c185)), closes [#1292](https://github.com/siteboon/claudecodeui/issues/1292)
* **codex:** add GPT-6 Sol and GPT-6 Luna models ([#1435](https://github.com/siteboon/claudecodeui/issues/1435)) ([48c8ae4](https://github.com/siteboon/claudecodeui/commit/48c8ae4c55075325c2f5ca81664db7b21d23f432)), closes [#1415](https://github.com/siteboon/claudecodeui/issues/1415)
* **git:** compare the working copy against any branch in Source Control ([#1369](https://github.com/siteboon/claudecodeui/issues/1369)) ([a2ed7f3](https://github.com/siteboon/claudecodeui/commit/a2ed7f3c85b04da01c8376e7a295e7740e4fe00b)), closes [#298](https://github.com/siteboon/claudecodeui/issues/298)
* **i18n:** add Brazilian Portuguese language support ([#1518](https://github.com/siteboon/claudecodeui/issues/1518)) ([6b2fdd8](https://github.com/siteboon/claudecodeui/commit/6b2fdd8ebd00474485bf3473135439a7772c9ca9))
* **i18n:** add Czech language support ([#1384](https://github.com/siteboon/claudecodeui/issues/1384)) ([7fb91f0](https://github.com/siteboon/claudecodeui/commit/7fb91f000ffc082f9eb73d5e49b80d80d830742c)), closes [#1328](https://github.com/siteboon/claudecodeui/issues/1328)
* **i18n:** add Hebrew language support ([#1509](https://github.com/siteboon/claudecodeui/issues/1509)) ([6f579b5](https://github.com/siteboon/claudecodeui/commit/6f579b5c77a8baa1af6a740a9fc1fe720a9f4b86))
* **i18n:** add Indonesian language support ([#1328](https://github.com/siteboon/claudecodeui/issues/1328)) ([b8e572b](https://github.com/siteboon/claudecodeui/commit/b8e572bdf919752aa17b521a2784341b7665beca))
* **plugins:** recommend Agent Monitor plugin ([#1474](https://github.com/siteboon/claudecodeui/issues/1474)) ([dc94683](https://github.com/siteboon/claudecodeui/commit/dc9468300404aefd88734157f574f9d751f37d64))
* **plugins:** recommend GLM Usage plugin ([#1323](https://github.com/siteboon/claudecodeui/issues/1323)) ([f05ba1f](https://github.com/siteboon/claudecodeui/commit/f05ba1fd6c6fc8cd0da180cee079fec66531a9bf))
* **providers:** let custom models declare reasoning-effort levels ([#1418](https://github.com/siteboon/claudecodeui/issues/1418)) ([51fb575](https://github.com/siteboon/claudecodeui/commit/51fb575793f7f5f66131282e0a3eb46062fd79ef)), closes [#1294](https://github.com/siteboon/claudecodeui/issues/1294)
* **quick-settings:** add Settings/Commands tabs and pin-to-dock to the right panel ([#1371](https://github.com/siteboon/claudecodeui/issues/1371)) ([9212ee3](https://github.com/siteboon/claudecodeui/commit/9212ee33618ad0daee9f3556b85c80f811637ffb)), closes [#508](https://github.com/siteboon/claudecodeui/issues/508)
* **sessions:** report turns driven by the Claude CLI as running ([#1394](https://github.com/siteboon/claudecodeui/issues/1394)) ([3cc73ed](https://github.com/siteboon/claudecodeui/commit/3cc73ede4cef51927de79d39b6e820e58cda050c))
* **settings:** close settings modal with escape and backdrop click ([#1164](https://github.com/siteboon/claudecodeui/issues/1164)) ([3ed3be5](https://github.com/siteboon/claudecodeui/commit/3ed3be5aa047b17ed1f6e591cfd3692eda2f1160))
* **settings:** let the theme follow the operating system appearance ([#1393](https://github.com/siteboon/claudecodeui/issues/1393)) ([87c44f5](https://github.com/siteboon/claudecodeui/commit/87c44f58edb1f091e9e060d159838df7e7b5626c))
* **settings:** show the permission rules from Claude's settings files (read-only) ([#1492](https://github.com/siteboon/claudecodeui/issues/1492)) ([4567700](https://github.com/siteboon/claudecodeui/commit/4567700825e3c1fa99010bdd95b5f5c42272c7de)), closes [#109](https://github.com/siteboon/claudecodeui/issues/109)
* **sidebar:** pin expanded project header while sessions scroll ([#1312](https://github.com/siteboon/claudecodeui/issues/1312)) ([b028e0d](https://github.com/siteboon/claudecodeui/commit/b028e0d886c059e6c4c21137e8dbe05068c8877f))
* **sidebar:** select and delete several of a project's sessions at once ([#1404](https://github.com/siteboon/claudecodeui/issues/1404)) ([f34ac83](https://github.com/siteboon/claudecodeui/commit/f34ac8342e953aeb457b11431912c8d8301e4154)), closes [#814](https://github.com/siteboon/claudecodeui/issues/814)
* **workspace:** rename a session by double-clicking its title in the chat header ([#1374](https://github.com/siteboon/claudecodeui/issues/1374)) ([09892b5](https://github.com/siteboon/claudecodeui/commit/09892b575bd1c85caf041fb86aa2b846df797c9b)), closes [#512](https://github.com/siteboon/claudecodeui/issues/512) [#512](https://github.com/siteboon/claudecodeui/issues/512)

### Bug Fixes

* **auth:** render the message of a structured error envelope ([#1425](https://github.com/siteboon/claudecodeui/issues/1425)) ([f24fa19](https://github.com/siteboon/claudecodeui/commit/f24fa191504fc0bade5e2607b79249738aa198e5)), closes [#1300](https://github.com/siteboon/claudecodeui/issues/1300)
* **auth:** stop token refreshes and language changes from remounting the app ([#1408](https://github.com/siteboon/claudecodeui/issues/1408)) ([dc7cb6c](https://github.com/siteboon/claudecodeui/commit/dc7cb6c6dcd22988f3241e10303298046ead351e)), closes [#1269](https://github.com/siteboon/claudecodeui/issues/1269)
* **chat:** Enter that confirms an IME candidate must not send on Safari ([#1332](https://github.com/siteboon/claudecodeui/issues/1332)) ([fd424f3](https://github.com/siteboon/claudecodeui/commit/fd424f3fcd739371daeb6b173167e61f95270670))
* **chat:** keep a queued message waiting while background work runs ([#1434](https://github.com/siteboon/claudecodeui/issues/1434)) ([80dd5c2](https://github.com/siteboon/claudecodeui/commit/80dd5c299e6f33c1a8b52761c00d418e6bfadfe7)), closes [#1334](https://github.com/siteboon/claudecodeui/issues/1334)
* **chat:** make in-chat file references land where they point ([#1256](https://github.com/siteboon/claudecodeui/issues/1256)) ([580be52](https://github.com/siteboon/claudecodeui/commit/580be52dacd3538f1b0ec6fee56aa02d793cd21a))
* **chat:** refetch the @ file list each time the dropdown opens ([#1411](https://github.com/siteboon/claudecodeui/issues/1411)) ([fce5c2e](https://github.com/siteboon/claudecodeui/commit/fce5c2e73f9d29d0afca5a490dfaf827f9bdbba7)), closes [#1367](https://github.com/siteboon/claudecodeui/issues/1367) [#1367](https://github.com/siteboon/claudecodeui/issues/1367)
* **chat:** render LaTeX \(…\) and \[…\] math in assistant messages ([#1385](https://github.com/siteboon/claudecodeui/issues/1385)) ([de0908b](https://github.com/siteboon/claudecodeui/commit/de0908b079cfe9bf07a0247211dcf144cc850e4c)), closes [#1123](https://github.com/siteboon/claudecodeui/issues/1123)
* **chat:** send a new chat's first message to one session only ([#1420](https://github.com/siteboon/claudecodeui/issues/1420)) ([bb81d0b](https://github.com/siteboon/claudecodeui/commit/bb81d0b039b9e13fca49cda4f495c6736f79779f)), closes [#1306](https://github.com/siteboon/claudecodeui/issues/1306)
* **chat:** show what a Bash command changed under its command row ([#1483](https://github.com/siteboon/claudecodeui/issues/1483)) ([d392d9e](https://github.com/siteboon/claudecodeui/commit/d392d9eba24f82f60a3e08946ed036d65a263e3c)), closes [#1455](https://github.com/siteboon/claudecodeui/issues/1455) [#1455](https://github.com/siteboon/claudecodeui/issues/1455)
* **chat:** show when the chat connection is lost ([#1485](https://github.com/siteboon/claudecodeui/issues/1485)) ([d4dd34d](https://github.com/siteboon/claudecodeui/commit/d4dd34da1fcab568afefc257e40c14771f076322)), closes [#582](https://github.com/siteboon/claudecodeui/issues/582)
* **chat:** stop lazy transcript rows flickering at the band edge ([#1421](https://github.com/siteboon/claudecodeui/issues/1421)) ([6c8e8be](https://github.com/siteboon/claudecodeui/commit/6c8e8be7f0e9610f47c5a341107d111204ead02e)), closes [#1357](https://github.com/siteboon/claudecodeui/issues/1357)
* **chat:** Tab completes a slash command instead of running it ([#1380](https://github.com/siteboon/claudecodeui/issues/1380)) ([eef9791](https://github.com/siteboon/claudecodeui/commit/eef9791ea34d69c8f88121f52162755fcbe78ee5))
* **claude:** hold the CLI open for backgrounded agents and workflows ([#1291](https://github.com/siteboon/claudecodeui/issues/1291)) ([208c715](https://github.com/siteboon/claudecodeui/commit/208c71560278f7f9607847c0595803a683de2864)), closes [#1113](https://github.com/siteboon/claudecodeui/issues/1113) [#1268](https://github.com/siteboon/claudecodeui/issues/1268)
* **claude:** show session titles instead of prompts in the sidebar ([#1258](https://github.com/siteboon/claudecodeui/issues/1258)) ([7704a90](https://github.com/siteboon/claudecodeui/commit/7704a90523ec6fb9514b2d251db1b18046517f2e))
* **claude:** stop a held run's background tasks before a new turn takes over ([#1395](https://github.com/siteboon/claudecodeui/issues/1395)) ([b9d3d12](https://github.com/siteboon/claudecodeui/commit/b9d3d1299ae946c11e75d06db7409e9e4d402e49)), closes [#884](https://github.com/siteboon/claudecodeui/issues/884)
* **code-editor:** confirm before discarding unsaved changes ([#1409](https://github.com/siteboon/claudecodeui/issues/1409)) ([05b6306](https://github.com/siteboon/claudecodeui/commit/05b6306015bcaa1fd7f583b00a458f78082d1655)), closes [#870](https://github.com/siteboon/claudecodeui/issues/870)
* **codex:** restore user prompts from canonical typed rollout rows ([#1277](https://github.com/siteboon/claudecodeui/issues/1277)) ([5ce8ed4](https://github.com/siteboon/claudecodeui/commit/5ce8ed4537eb71397885a8a180e1d5090aa3bc2d))
* **codex:** support image-only prompts ([#1346](https://github.com/siteboon/claudecodeui/issues/1346)) ([a6d50c8](https://github.com/siteboon/claudecodeui/commit/a6d50c84ca5f16872c4166fc4772af2dc8687e6b))
* **cursor:** stop reporting fresh logins as "Command timeout" ([#1494](https://github.com/siteboon/claudecodeui/issues/1494)) ([272a108](https://github.com/siteboon/claudecodeui/commit/272a10884a5a11e30667888318439b324895549b)), closes [#551](https://github.com/siteboon/claudecodeui/issues/551) [#551](https://github.com/siteboon/claudecodeui/issues/551)
* **desktop:** keep the app view sized to the window after maximize ([#1405](https://github.com/siteboon/claudecodeui/issues/1405)) ([4cd470f](https://github.com/siteboon/claudecodeui/commit/4cd470fac4d011dacab2a564272a0f72927396dc)), closes [#1194](https://github.com/siteboon/claudecodeui/issues/1194)
* **opencode:** compose the provider prefix into session model ids ([#1333](https://github.com/siteboon/claudecodeui/issues/1333)) ([544baff](https://github.com/siteboon/claudecodeui/commit/544baffe3c02106abb443f5c5f0b2b3d2bdc7b6b))
* **opencode:** hide child sessions ([#1344](https://github.com/siteboon/claudecodeui/issues/1344)) ([ed3f0bf](https://github.com/siteboon/claudecodeui/commit/ed3f0bfc0a45ee0b3aaddfd04de241c29335ff42))
* **providers:** strip ANSI escapes from OpenCode and Cursor stderr ([#1303](https://github.com/siteboon/claudecodeui/issues/1303)) ([f362080](https://github.com/siteboon/claudecodeui/commit/f36208036efd5aef8dbfd92d3f0db18986f45530))
* recover background-agent results and status, read-only temp browsing, clone-token redaction ([#1347](https://github.com/siteboon/claudecodeui/issues/1347)) ([557109a](https://github.com/siteboon/claudecodeui/commit/557109a2e98e833ad9cb6659ec89e97ccacdd024))
* **sessions:** show the Claude branch a resume will replay ([#1148](https://github.com/siteboon/claudecodeui/issues/1148)) ([#1378](https://github.com/siteboon/claudecodeui/issues/1378)) ([d1b0933](https://github.com/siteboon/claudecodeui/commit/d1b093303755236d48a3bd2402e24862413c39ef))
* **settings:** warn when an api key is bypassing the claude subscription login ([#1375](https://github.com/siteboon/claudecodeui/issues/1375)) ([c6468e1](https://github.com/siteboon/claudecodeui/commit/c6468e1311057cff3fb879dbad6376429f4338ed))
* **shell:** make the shell tab follow the light/dark theme ([#1428](https://github.com/siteboon/claudecodeui/issues/1428)) ([6828313](https://github.com/siteboon/claudecodeui/commit/6828313154523b5de9e2d37227189319f9281c04)), closes [#1335](https://github.com/siteboon/claudecodeui/issues/1335) [#1335](https://github.com/siteboon/claudecodeui/issues/1335)
* **sidebar:** let Running collapse project groups ([#1166](https://github.com/siteboon/claudecodeui/issues/1166)) ([7090a5d](https://github.com/siteboon/claudecodeui/commit/7090a5dbfdee7f0fae5fb17232300148c1963b94))
* upstream electron build bug ([5e73a49](https://github.com/siteboon/claudecodeui/commit/5e73a49b89b4f13766fc2e22723297a36e7dcef2))

### Performance

* **chat:** keep collapsed tool groups memoized across stream ticks ([#1386](https://github.com/siteboon/claudecodeui/issues/1386)) ([3576232](https://github.com/siteboon/claudecodeui/commit/3576232e03e7cd6f7097a045b9b9fa196c90d31d)), closes [#1050](https://github.com/siteboon/claudecodeui/issues/1050)

### Documentation

* add Indonesian README ([#1468](https://github.com/siteboon/claudecodeui/issues/1468)) ([5fd3de6](https://github.com/siteboon/claudecodeui/commit/5fd3de63573ce5e50496da177bdfff5b9110d945))

## [1.0.3](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/compare/v1.37.2...v1.0.3) (2026-09-14)

### New Features

* add Mistral AI provider backend support ([a84db9d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a84db9d11fa4f76b67903fbd312f807ba1080809))
* add Mistral AI provider support ([9b2e13e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b2e13e0d1ff06778e16c627e6fcbc3a187b96b2))
* **chat:** unify provider workflows and improve transcript performance ([#1206](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1206)) ([99ea052](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/99ea05259554c166fccab9e20dcf902f435fa54d))
* **citations:** titrer et vérifier aussi les articles de code ([3f26efe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3f26efefead75c445ab7159bb0c0a303da41ae99))
* **citations:** titrer la visionneuse avec le titre de la décision ([733a2af](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/733a2afb0279ba9f0dd9c44f0950fcf28c0b002a))
* display MCP Legifrance name ([122ad40](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/122ad40edc0cb1d5fee8c8fd187a8501690fb9e0))
* **dossier:** enrichit les profils de sociétés ([b558a92](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b558a92fcca423cafe41c8e2ae07bacd0fd0bd4d))
* **dossier:** présente le mapping sous forme de profils ([2570a1f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2570a1f3dae0e56b7a3ca8004c019d8ae4a136b9))
* **dossier:** promote Chronologie to a top-level tab, minimal mapping badge ([fb86f81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fb86f81498de474c6bfbbd74ada2579a901981aa))
* **graphify:** expose le chemin des pièces ([ee39226](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ee39226332ce77b613006b9f2e3cc86456a026e0))
* **library:** add centralized catalog with editable native sidebar ([05967bd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/05967bdc8c679cfb3a2274de65220c53772504f4))
* **library:** manage plugins with skills ([784af29](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/784af297d39a9db00b669f94cc308c8bdf37b1af))
* **mike:** brancher le catalogue d'add-ons et le dépôt claude-for-legal-fr ([5211bc4](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5211bc4b50456b9c34c9cf837c834c22391b5069))
* name Legifrance MCP plugin ([ebfe599](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ebfe5997070b1d9dcc72784251445c09f795dc68))
* **piecemaker:** absorber le socle PieceMaker-Installer dans ce dépôt ([1f2f7e1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1f2f7e18d2acfa4d7fdd294aae1eced3b6e6a5f5))
* **piecemaker:** activation par dossier des MCP, plugins, skills et agents ([87746df](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/87746df75d96e51a0b7542864b5c7e744480572a))
* **piecemaker:** add multi-provider library skills ([106debe](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/106debea31a647a83cdf79e853042108d47c008b))
* **piecemaker:** add timesheet backend ([c3ea244](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c3ea244d25f9a3acbe8519785334c8925007485a))
* **piecemaker:** affiche les personnes comme boutons ([e325b98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e325b98ffee92431fdceaa9b74f336d3dccf9d3a))
* **piecemaker:** ajoute le mapping et les parties dans Général ([710e275](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/710e27530f0c105a9921622bb175f1500779d7a2))
* **piecemaker:** brancher le harnais de citations sur le proxy PII ([9aca9d6](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9aca9d66f1174e08cac2f193976fae43fdbd6505))
* **piecemaker:** commande unique piecemaker qui installe, met à jour et lance ([a10137c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a10137c6d32caeb5b4286e4be4470b3a234bbc64))
* **piecemaker:** enregistrer le dossier sélectionné dans la barre latérale ([295a766](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/295a766d9eeb5b0d3a351f5751cf78f64fc8f580))
* **piecemaker:** fork CloudCLI et anonymisation PII par proxy local ([8e4dd13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/8e4dd1399caddc648d95287150c960fb91d30dcb))
* **piecemaker:** guide la création du mapping ([b37213d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b37213d3bb81896ec1571ee564386f99bcdb63fd))
* **piecemaker:** installer les composants du socle nécessaires au dépôt ([a58ee3b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a58ee3bfe8b90d4829069dd5868bbea0e2dc29cb))
* **piecemaker:** intégrer les citations vérifiées et leur visionneuse ([66110b7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/66110b7571aa3426113b3dcdccb47da9f9997530))
* **piecemaker:** intégrer MikeSidebarNav, MikeViewer et MikeWelcomeViewer ([442ed98](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/442ed98174a67ceeaeec02bd30f4d4851c0b930d))
* **piecemaker:** launch cli in pwa window ([7f39ded](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7f39ded6cc7b0d1ec7202dee02fc0baf84b22a21))
* **piecemaker:** lever la protection au niveau du dossier, pas pièce par pièce ([abcfc97](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/abcfc97662e34f3a527044ce5c152b39174fa69e))
* **piecemaker:** lever la protection d'un dossier depuis l'onglet Dossier ([e251949](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2519498d3f94879ea34263cbf7270b5dd684a94))
* **piecemaker:** mike integration ([a5f440b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a5f440b1f5d3d2261492937a36032a6e8429ef03))
* **piecemaker:** monter la visionneuse Mike dans l'arbre React de CloudCLI ([fff3179](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fff3179c0bf8b9660b6f6d6489333f98a828b39e))
* **piecemaker:** monter les entrées Mike dans le pied de la barre latérale ([7e32e3a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7e32e3a7e962991bf8f72695faaafca22a7d67b7))
* **piecemaker:** poser une icône PWA vérifiée sur le Bureau macOS et Windows ([9d82a80](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d82a806bb7e431b7296bfcc13974b3f22410f8f))
* **piecemaker:** remplacer les iframes Mike par des pages natives CloudCLI ([9b53b26](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9b53b263c0e0c2f4c3ed299dc2c9b8a42797ae2f))
* **piecemaker:** reorder workspace tabs ([c4a9d14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c4a9d14a9b3eaef07f7b39f2c5f6e8ddf8b14a21))
* **pieces:** pipeline d'anonymisation étendu à tout le dossier, progression en pourcentage ([81fdceb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/81fdcebede298dec24a6ddd9fbddd795cb648751))
* **protection:** ne protéger que les PDF et les images, refuser les secrets d'environnement ([79879ce](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/79879ce839d2d6de39f3ae0c975f773314a1d549))
* rename Légifrance MCP display name ([db255f8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/db255f8600e728454129aa86b172830c49939124))
* replace Mistral logo with gradient SVG icon ([651d4f9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/651d4f99e01aca90b1f83d61083af4015ad4167e))
* **sidebar:** cache anonymization status instead of polling ([a393ca0](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/a393ca0a9531fe0ff54bca17723696cdc512e54a))

### Bug Fixes

* **anonymizer:** aligner le surlignage sur ce que le proxy code réellement ([3cdcb28](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3cdcb2863738adc8bedf6bdedfcc610d408276a1))
* **anonymizer:** surligner les identités sans tenir compte de la casse ([904e220](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/904e220b1ce5b1f37ff550196c908b6e7a203339))
* **anonymizer:** surligner toutes les orthographes d'une même identité ([f531d60](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f531d609956af70ea58481e5cb9abf39ba89ff83))
* **chat:** refresh skills when reopening tab ([45096bb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/45096bbf77d1430eb3cebb6b8e644f9199050a3e))
* **commits:** ne plus bloquer un commit faute d'identité utilisateur ([cb56502](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb565025b7e48b2e01129920f7f28d8e9c931983))
* **dossier:** keep dragged profile links after save ([928a819](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/928a8197a7bb1724885e8c425034e9b8f217aab0))
* **dossier:** persist profile edits ([5851b6a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5851b6a00190a9c752a08eaacfa26ab196d13205))
* **dossier:** retirer l'onglet Pièces de la vue dossier ([3b3a38c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/3b3a38c60f5b148b880bd22e011c715b9ec5e5c7))
* fully regenerate package-lock.json from scratch (missing nested deps) ([e9c5a8c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e9c5a8c247ed573337074b185a0994de57c9d649))
* honor connector display names ([2ad2e0f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2ad2e0fc4e8511aeaf16f79f21465fcc76d056ba))
* keep Mistral text label in agent selector button ([4eb290b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4eb290b95358d854ada41bcef54e1e91929f6aa0))
* **mike:** rendre les espaces Mike indépendants du dossier sélectionné ([78f4828](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/78f4828183660dc1b9f9076c5ac3700e1f7e4926))
* mistral-sessions ([5c5d525](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c5d525940a80c0127eafa9ae664b5a98f2c4e6f))
* **mistral:** use OAuth CLI login ([cb33777](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/cb337774e98d45931d661604b47f390be0ef6ded))
* **piecemaker:** ancrer durablement la navigation Mike en bas de la barre latérale ([67bba7f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/67bba7fe6b69f2277dba0a005f17d5c414ff7835))
* **piecemaker:** clarify chronology labels ([4ef44c8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4ef44c82ffe2abf022dcbcb2eff848921ed551cc))
* **piecemaker:** edit chronology people ([406139f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/406139fb18548a26c87b3a6b42389f9a3675ab5d))
* **piecemaker:** harden timesheet extraction ([41e4ef5](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/41e4ef5ce310f2a331b4d13ffb527cd0e9de129f))
* **piecemaker:** hide timesheet internals on refresh ([f07183f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f07183f55e445d4defa40af695abc14c149b870f))
* **piecemaker:** install workspace skills and subagents on activation ([590b1d8](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/590b1d8f4043c7e0ab1a6f47f593cebd57e4d807))
* **piecemaker:** intégrer la sélection des dossiers ([47bd05d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/47bd05d628088862e6ab6e4a49b729c730010613))
* **piecemaker:** monter la racine Mike sous ThemeProvider ([791ac6c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/791ac6cb31c2a4f31feb9cfda9d531eb0cdec599))
* **piecemaker:** open chat when selecting a session ([b31ef14](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/b31ef14730de3187cddaf0823df5a1471e8ae3af))
* **piecemaker:** ouvrir le dossier depuis la barre latérale ([c5d28b9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c5d28b9f2a9ba52db9fa22339ccf56ab6b000281))
* **piecemaker:** place library before browser ([4c9bea2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4c9bea25c8be53ef7699d39bd7febcfb9f288b9c))
* **piecemaker:** refermer la visionneuse de citations quand on change de dossier ([fdb3c08](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fdb3c08dbafc2ed76a8efa12a8a4ce6175a4aa8b))
* **piecemaker:** refuser l'installation de LiteLLM, qui doublerait le proxy PII ([7c71bec](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7c71becf99646240d5498a431dd0c982e94d92c2))
* **piecemaker:** rename document index fields ([5838855](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/58388559fa5f839aa4dd2228012910ea83e0f522))
* **piecemaker:** restaure le timeout GLiNER à 500s avec une relance avant fallback ([027ebf9](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/027ebf91fa51d1ba70470af1813bda146cb35b86))
* **piecemaker:** restaure les personnes indexées ([e39541e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e39541e5d7bb13a1988288a07ecb7dc899e6f6f8))
* **piecemaker:** retirer l'injection de paragraphe CLAUDE.md et ajouter l'amorce Windows ([d090218](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d090218d9cd8d984a2b888e9e3a09bfa08c715f1))
* **piecemaker:** ship the library plugin SVG icon ([eaa04dc](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/eaa04dcc81862855eb5957b522cbcceb887ca5e8))
* **piecemaker:** show indexed people in chronology ([650a24a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/650a24a317341518b82ccba4aa022b56654654d9))
* **piecemaker:** suivre les releases du produit ([72d347e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/72d347e42a6095081a5ca5b2a67080346c3bf94d))
* **piecemaker:** supprime le timeout de 300s sur le chargement de GLiNER ([fee2fbd](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/fee2fbd09cfc8fa698080029cce3e69b3d66219f))
* **piecemaker:** un seul proxy PII, sur un port qui ne dérive plus ([2172416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2172416637f96d239971436d972856998b457880))
* **piecemaker:** use sidebar selection for dossier ([1af2eb7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1af2eb7bb9ecff514cc8098334f50b4bc1c11294))
* **pieces:** pourcentage continu markitdown→GLiNER au sein d'un groupe ([7157ed7](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7157ed7ed4dca13c54c99d2c13ca7cf1bb61d97d))
* **pieces:** retirer le plafond de 200 pièces par traitement ([5c6cd41](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5c6cd411d670a99777154c5c6632a53c3253ce8a))
* **pwa:** retirer crossorigin=use-credentials du lien manifest ([4080085](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/4080085d80cdd52412856698a3a8b32bf73698dd))
* regenerate package-lock.json to match package.json dependencies ([0d450f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0d450f291f73aeb700761eee73c9d643da1f0036))
* regenerate package-lock.json with npm 10 (Linux) for CI compatibility ([e8a8888](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e8a8888e0fcc6e82572f90256ffd6c7ec9f23934))
* regenerate package-lock.json with npm 10.9.8 (matches CI Node 22) ([7bfcc1a](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/7bfcc1a9da474f148abec3da37f8b4e99d123f27))
* restore Legifrance MCP display name ([0a0458d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0a0458d8273f09b1e78ffc6a935faf484714950e))
* **scheduled-messages:** interrupt a busy run instead of failing to send ([#1239](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/issues/1239)) ([c1be241](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/c1be241bc41586478f3d15f4dc6a5a6399d40aa1))

### Performance

* **dossier:** précharge les vues juridiques ([0e3518c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/0e3518c46fbc4f424862c703b40623c98da3fe44))
* **piecemaker:** mettre en cache et paginer les pièces ([d279b6d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d279b6d0dd20ce2a08ad0e6258cddc4ed2113f26))

### Refactoring

* **addons:** de-brand mike/ to addons/ and externalize its strings to i18n ([9213cff](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9213cff858feff263d77541c00353c8e91787367))
* **mike:** aligner la structure native sur celle de Mike ([5261982](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/5261982cd53e474132074a407fcfb27456a39d83))
* **piecemaker:** remove retired Mike tabs and iframe integration ([f2edeee](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2edeeeb6b6b43ec0cb14f66390e03386306960c))
* **piecemaker:** retirer l'ancien proxy PII Python externe ([2cdc416](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/2cdc41697bca11d8513b52437ef76976f5f83704))
* **piecemaker:** retirer la dernière mention de l'ancien proxy Python ([63ccb13](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63ccb13acda30f6da4036d19bbfb32f715c2adcf))
* **piecemaker:** retirer LiteLLM, tout passe par le proxy PII local ([f7d77ac](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f7d77ac7194b6da32e709d6d3a4e80ebe6dab692))

### Documentation

* adopt release.yml as the single release pipeline (npm + GitHub Release) ([631ffcb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/631ffcbae0dffa12d7129084d636dbc355ed53f9))
* documenter les releases PieceMaker et CloudCLI ([988f606](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/988f606414a4ab08f26205702bc396d64435ee9e))
* **piecemaker:** ajouter un README dédié avec les commandes d'installation ([1029a81](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/1029a8154695945c545c6fe7c0fc7a91eb16aa5a))
* **piecemaker:** décrire les trois couches de protection des pièces ([316f320](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/316f320b691cce4e1d59e293e812a183d5c94e6c))
* **piecemaker:** lier agents.md à claude.md et n'installer qu'une commande ([9d46770](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/9d46770eca079304b4b9f3732ed65b97b6eeaa32))
* replace npm install with universal bootstrap one-liners ([939ed5e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/939ed5ed766dfa06bbc7e7b728f606bf01993828))

### Maintenance

* bump version to 1.0.1, document npm publish process ([543cfaa](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/543cfaa39404d6aabede77bab5ab10375a518f63))
* **piecemaker:** masquer le badge GitHub star via product.config.json ([e3c7c8f](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e3c7c8f6ee622889a35cd511c7a3320ea735d701))
* **piecemaker:** retirer la logique d'arrêt du LiteLLM résiduel ([f2b5b2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f2b5b2bb9cab58c7e5f3d12c2b28bcab8d6adc4f))
* **piecemaker:** retirer le bloc d'instructions de dossier juridique du dépôt de code ([870af2b](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/870af2b57c807abe3861f5e38a8b7953afe633cd))
* **piecemaker:** retirer le script de réinitialisation du mot de passe ([63a1800](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/63a1800db1a5e0ea964056a8bb35d229937f2334))
* separate user mapping changes ([bff9e48](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/bff9e48861981ac4a30ed3a3c112795c5e30e44e))
* set initial npm publish version to 1.0.0 ([e0af968](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e0af9682eb0b24b9c4ba54bba8c01762f99664d0))
* sync package-lock.json with package.json ([d3bb715](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/d3bb715804810a016ff0687dd886a44bc9274e38))
* sync package.json to already-published npm version 1.0.2 ([ddfbb8c](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/ddfbb8cbd409df94d665926ed3978a2f2006fe2b))
* sync pending changes ([09664cb](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/09664cb9517751158fdd3583e407bf9762ef41de))
* untrack CLAUDE.md, keep it local-only via .gitignore ([6f94a4d](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6f94a4d31733aeec5a93505820e1e77e8294ddab))
* update PieceMaker case metadata ([e2ec5b1](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/e2ec5b109e52b884c12a1900d2dee2b31992c50c))

### CI/CD

* **piecemaker:** add public github package release ([776a72e](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/776a72e18fc671c4f23ac2871237be938b6a6c36))
* publish package to npmjs.org instead of GitHub Packages ([f8b8247](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/f8b8247669ecab771519f38c476ce3ca5ac0718f))

### Tests

* **piecemaker:** couvrir les routes de levée de protection ([71fc0f2](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/71fc0f26831536d70a658f3daf02ea539bee2e08))
* **piecemaker:** rendre le test du sélecteur de workflows indépendant du minutage ([166a927](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/166a927d093708b525d4e6749cb9aac49e3e11b1))

### Build

* library plugin ([6ed7533](https://github.com/PieceMaker-Legal/piecemaker-droit-francais/commit/6ed7533b40b351a8d19b830532dd9ea36199929d))
## [1.37.3](https://github.com/siteboon/claudecodeui/compare/v1.37.2...v1.37.3) (2026-09-08)

### New Features

* **chat:** recall sent messages with arrow keys in the composer ([#1238](https://github.com/siteboon/claudecodeui/issues/1238)) ([8f9a2e4](https://github.com/siteboon/claudecodeui/commit/8f9a2e43859821e9c41e4d90b8d16707f47927de))
* **chat:** unify provider workflows and improve transcript performance ([#1206](https://github.com/siteboon/claudecodeui/issues/1206)) ([99ea052](https://github.com/siteboon/claudecodeui/commit/99ea05259554c166fccab9e20dcf902f435fa54d))
* **codex:** expose GPT-6 Astra model ([#1289](https://github.com/siteboon/claudecodeui/issues/1289)) ([4e1190c](https://github.com/siteboon/claudecodeui/commit/4e1190ccec899aebeac898409e5cbd32e0cde647))
* **i18n:** connect remaining hardcoded UI strings to translations ([#1192](https://github.com/siteboon/claudecodeui/issues/1192)) ([5af0990](https://github.com/siteboon/claudecodeui/commit/5af0990386953e00b71c72d326e25b874d30a800))
* **sidebar:** draw a Conversations row the way a Projects row is drawn ([#1157](https://github.com/siteboon/claudecodeui/issues/1157)) ([7015ffc](https://github.com/siteboon/claudecodeui/commit/7015ffc8447b2de228f3d942585d29f4a9aeb955)), closes [#1206](https://github.com/siteboon/claudecodeui/issues/1206)

### Bug Fixes

* **agent:** read the model catalog's own shape, not a wrapper ([#1159](https://github.com/siteboon/claudecodeui/issues/1159)) ([25ddd76](https://github.com/siteboon/claudecodeui/commit/25ddd76820b5147a46d5b08d53f5d1f31e14d35a))
* **chat:** keep an option label containing ", " as one answer ([#1249](https://github.com/siteboon/claudecodeui/issues/1249)) ([61af329](https://github.com/siteboon/claudecodeui/commit/61af3295441581ecc7be70579af95fc046931a68))
* **claude:** ignore <synthetic> model placeholder when resolving session model ([#1207](https://github.com/siteboon/claudecodeui/issues/1207)) ([7b52e3c](https://github.com/siteboon/claudecodeui/commit/7b52e3ce1c8f0069f3f501bf56ad73b55f9bc7da))
* **editor:** syntax highlighting for .mts, .cts, .mjs and .cjs ([#1223](https://github.com/siteboon/claudecodeui/issues/1223)) ([aa2755b](https://github.com/siteboon/claudecodeui/commit/aa2755b852965b27e764f42120062966f9916502))
* **i18n:** add missing delete-dialog archive keys to all locales ([#1162](https://github.com/siteboon/claudecodeui/issues/1162)) ([1c61dc3](https://github.com/siteboon/claudecodeui/commit/1c61dc302ed556b5455255e6e1726eb2ab12e853))
* npm release it and README ([d27062e](https://github.com/siteboon/claudecodeui/commit/d27062ed2927d048195b88fa5bf54dc520bba49c))
* npm release-it and README ([125a293](https://github.com/siteboon/claudecodeui/commit/125a293f2a9315e1e60cc8805fa4d007fee7f7d7))
* **opencode:** list OpenCode Go models with reasoning variants ([#1265](https://github.com/siteboon/claudecodeui/issues/1265)) ([b7320c9](https://github.com/siteboon/claudecodeui/commit/b7320c91d197ef64d505312797cd5f7b21f5d705)), closes [#840](https://github.com/siteboon/claudecodeui/issues/840)
* **release:** expose npm publish failures ([#1271](https://github.com/siteboon/claudecodeui/issues/1271)) ([46973fc](https://github.com/siteboon/claudecodeui/commit/46973fc962e63ed31983689e50fe75f921745cda))
* **scheduled-messages:** interrupt a busy run instead of failing to send ([#1239](https://github.com/siteboon/claudecodeui/issues/1239)) ([c1be241](https://github.com/siteboon/claudecodeui/commit/c1be241bc41586478f3d15f4dc6a5a6399d40aa1))
* **sessions:** keep an archived session archived across a rescan ([#1220](https://github.com/siteboon/claudecodeui/issues/1220)) ([bfe7c49](https://github.com/siteboon/claudecodeui/commit/bfe7c495792b21f027f057f555c39e2edb24d095))
* **skills:** a plugin that ships commands keeps its skills too ([#1274](https://github.com/siteboon/claudecodeui/issues/1274)) ([b6083e0](https://github.com/siteboon/claudecodeui/commit/b6083e0bc84ea5d8063191a057c52b0f4b0088c9)), closes [#1273](https://github.com/siteboon/claudecodeui/issues/1273)

## [1.37.2](https://github.com/siteboon/claudecodeui/compare/v1.37.1...v1.37.2) (2026-08-18)

### Bug Fixes

* improve chat view and resolve bandwidth issue ([#1153](https://github.com/siteboon/claudecodeui/issues/1153)) ([0a2ad34](https://github.com/siteboon/claudecodeui/commit/0a2ad34365b7f01dcd01b87fe3f856844c0dc531))
* introduce fallback for update build failures ([0d51774](https://github.com/siteboon/claudecodeui/commit/0d5177491215c1c2a53ad23a30f7deec8de2e1af))

## [1.37.1](https://github.com/siteboon/claudecodeui/compare/v1.37.0...v1.37.1) (2026-08-13)

### New Features

* add provider session ID copy actions ([#1040](https://github.com/siteboon/claudecodeui/issues/1040)) ([428b105](https://github.com/siteboon/claudecodeui/commit/428b1052be3bb28611d2ef3fcd29cec5a9ca1397))
* **i18n:** add complete Spanish (es) translation ([#1090](https://github.com/siteboon/claudecodeui/issues/1090)) ([5fa87dd](https://github.com/siteboon/claudecodeui/commit/5fa87ddaf7c1c06c33c34f48a462743aa3877edf))
* **i18n:** complete Korean (ko) translation ([#997](https://github.com/siteboon/claudecodeui/issues/997)) ([59472c0](https://github.com/siteboon/claudecodeui/commit/59472c075eb2f28a48df9d9eff659ad823d31bd2))
* **plugins:** recommend Codex Usage plugin ([#1114](https://github.com/siteboon/claudecodeui/issues/1114)) ([ca92373](https://github.com/siteboon/claudecodeui/commit/ca92373dfead92f7f777093e72e9a118a97ff97a))
* **sidebar:** add recent conversation feed ([#1041](https://github.com/siteboon/claudecodeui/issues/1041)) ([015e892](https://github.com/siteboon/claudecodeui/commit/015e892c75e29b1771399691dbca3c8b466fa0b1))

### Bug Fixes

* **claude:** remove dead CLAUDE_CODE_STREAM_CLOSE_TIMEOUT workaround ([#1115](https://github.com/siteboon/claudecodeui/issues/1115)) ([ef3f798](https://github.com/siteboon/claudecodeui/commit/ef3f7980db15c89761c3a1aad8b608fff33789ad))
* don't recurse into system directories when building file trees ([#1074](https://github.com/siteboon/claudecodeui/issues/1074)) ([753a8c0](https://github.com/siteboon/claudecodeui/commit/753a8c0422685bafd4e878c44726f727357a3fb5))
* resolve @/ path aliases so the server test suite can load ([#1084](https://github.com/siteboon/claudecodeui/issues/1084)) ([74d3f8f](https://github.com/siteboon/claudecodeui/commit/74d3f8ffff6f315d2f2ceb240512aeb2d8b40464))
* **search:** match Claude transcripts by provider_session_id ([#1078](https://github.com/siteboon/claudecodeui/issues/1078)) ([9507694](https://github.com/siteboon/claudecodeui/commit/95076941533dc14f04d83917e1e7c04229e664c1))
* tolerate client clock skew before treating an auth token as expired ([#1085](https://github.com/siteboon/claudecodeui/issues/1085)) ([f0dca2d](https://github.com/siteboon/claudecodeui/commit/f0dca2d5e79c225f599e697bf9b55e839b152b78))
* update stale Sonnet 4.6 labels to Sonnet 5 in the Claude model picker ([#1036](https://github.com/siteboon/claudecodeui/issues/1036)) ([c2408f0](https://github.com/siteboon/claudecodeui/commit/c2408f0fc331fb267fdc9def954e55f71d019302))

## [1.37.0](https://github.com/siteboon/claudecodeui/compare/v1.36.3...v1.37.0) (2026-07-29)

### New Features

* numerous bugfixes and features ([#1037](https://github.com/siteboon/claudecodeui/issues/1037)) ([06e7ee9](https://github.com/siteboon/claudecodeui/commit/06e7ee9fb8c6afd1066566e8dc0e2c0c853a4990))

### Bug Fixes

* check CLAUDE_CODE_OAUTH_TOKEN in checkCredentials() ([#979](https://github.com/siteboon/claudecodeui/issues/979)) ([75ff8a5](https://github.com/siteboon/claudecodeui/commit/75ff8a5dcd0d63dced4c662bbf9433d7515d09da))

## [1.36.3](https://github.com/siteboon/claudecodeui/compare/v1.36.2...v1.36.3) (2026-07-15)

### Bug Fixes

* codex subagents should not appear in the sidebar ([283b558](https://github.com/siteboon/claudecodeui/commit/283b5586d2a6704d93ab7d0627ee947f8fef9809))
* remove node_env from electron ([f2a95d6](https://github.com/siteboon/claudecodeui/commit/f2a95d64982c3372abfb9ff144244c2383476bd3))

### Maintenance

* refresh better-sqlite3 lock ([#1027](https://github.com/siteboon/claudecodeui/issues/1027)) ([31645e3](https://github.com/siteboon/claudecodeui/commit/31645e3fdc63857d9970eae8abef8ecbc5122796))

## [1.36.2](https://github.com/siteboon/claudecodeui/compare/v1.36.1...v1.36.2) (2026-07-14)

### Bug Fixes

* bump @openai/codex-sdk to ^0.144.0 to support newer Codex models ([#1001](https://github.com/siteboon/claudecodeui/issues/1001)) ([038d960](https://github.com/siteboon/claudecodeui/commit/038d960c75b547f111751a39f28689ac66fca76d))
* harden docker cloudcli install ([123d244](https://github.com/siteboon/claudecodeui/commit/123d244a5143c3954d2f1c54240a5e683ca74a4e))
* validate X-Refreshed-Token before storing it as the auth token ([#971](https://github.com/siteboon/claudecodeui/issues/971)) ([5884573](https://github.com/siteboon/claudecodeui/commit/5884573a6975f53381759a28280afd9c8bb332c4))

## [1.36.1](https://github.com/siteboon/claudecodeui/compare/v1.36.0...v1.36.1) (2026-07-08)

### New Features

* **redesign:** skills and MCP action controls in settings ([#942](https://github.com/siteboon/claudecodeui/issues/942)) ([41e0d30](https://github.com/siteboon/claudecodeui/commit/41e0d309e06edda14abc6912ade5c2f9d4a90984))

## [](https://github.com/siteboon/claudecodeui/compare/v1.35.1...vnull) (2026-07-03)

### New Features

* add Claude and Codex effort controls ([#943](https://github.com/siteboon/claudecodeui/issues/943)) ([d272922](https://github.com/siteboon/claudecodeui/commit/d272922d87e4ee74bf8b0fdeac83b2c1e77973f3))

## [1.35.1](https://github.com/siteboon/claudecodeui/compare/v1.35.0...v1.35.1) (2026-07-01)

### Bug Fixes

* preview video on new tab ([#933](https://github.com/siteboon/claudecodeui/issues/933)) ([2ebe64f](https://github.com/siteboon/claudecodeui/commit/2ebe64f21874f45f6c8747310be874ae7342c61c))
* remove obsolete semantic helper release jobs ([1e16f1f](https://github.com/siteboon/claudecodeui/commit/1e16f1f0854e347aa333434638d64f2b167d9a9d))
* resolve mobile shell issues ([#923](https://github.com/siteboon/claudecodeui/issues/923)) ([b6cf333](https://github.com/siteboon/claudecodeui/commit/b6cf33308da996f8169580a4b5b74e3c5f38e447))

### Maintenance

* remove computer use ([6761f31](https://github.com/siteboon/claudecodeui/commit/6761f31a56fe82d82c7e0c079b4891e7d5a81817))

## [1.35.0](https://github.com/siteboon/claudecodeui/compare/v1.34.0...v1.35.0) (2026-06-29)

### New Features

* add Electron desktop app ([97c9b67](https://github.com/siteboon/claudecodeui/commit/97c9b67bfc2d803560cd1559a4e79eea9731c7b5))
* **chat:** derive activity indicator from per-session state and unify provider lifecycle events ([afc717e](https://github.com/siteboon/claudecodeui/commit/afc717e69e67f53173c30d2230722236f9180d39))
* **chat:** unify session gateway with stable IDs and a single WS protocol ([f5eac2e](https://github.com/siteboon/claudecodeui/commit/f5eac2ec12c8575bf80202fafe807d9e04720105))
* **i18n:** add French (fr) locale ([#878](https://github.com/siteboon/claudecodeui/issues/878)) ([f319d2c](https://github.com/siteboon/claudecodeui/commit/f319d2cf8d61452deaf6adf345494dd3e6898284))
* play sound for pending tool requests ([#918](https://github.com/siteboon/claudecodeui/issues/918)) ([c947eaa](https://github.com/siteboon/claudecodeui/commit/c947eaaee5fbc959563efb917f4ec7c88847dd6b))
* render changelog as markdown in version upgrade modal ([6a53c31](https://github.com/siteboon/claudecodeui/commit/6a53c31e907fffa79320997c27f99660c946b4a6))
* **sidebar:** improve running session state tracking ([591b18e](https://github.com/siteboon/claudecodeui/commit/591b18e9e343fda23affe100a53911f76aaa8f57))
* **skills:** add provider skill management ([#909](https://github.com/siteboon/claudecodeui/issues/909)) ([c5fe127](https://github.com/siteboon/claudecodeui/commit/c5fe127958d830eee19d008d8634c0e7d77fe1b9))
* **version:** warn when the server was updated but not restarted ([#898](https://github.com/siteboon/claudecodeui/issues/898)) ([f6326c8](https://github.com/siteboon/claudecodeui/commit/f6326c8082dfbe8a65dcdb836d3e71c635594c26))

### Bug Fixes

* changes provider logos to svg for fast load ([7bed675](https://github.com/siteboon/claudecodeui/commit/7bed675ad5fd1ecf7912d1a04afe9db5b1032823))
* **chat:** prevent chat interface crash on malformed AskUserQuestion payload ([#920](https://github.com/siteboon/claudecodeui/issues/920)) ([ed4ae31](https://github.com/siteboon/claudecodeui/commit/ed4ae3114aafc1d4ecb0b621eaf9d3b26dbca5b1))
* **chat:** prevent normalizeInlineCodeFences from breaking adjacent fenced code blocks ([#903](https://github.com/siteboon/claudecodeui/issues/903)) ([4712431](https://github.com/siteboon/claudecodeui/commit/4712431be81718dfb559ef43d7d7d5315bf4e01a))
* **chat:** sort messages appropriately ([123ae31](https://github.com/siteboon/claudecodeui/commit/123ae310207fe5969c3b313f62b9dee27e5d7489))
* **claude-sync:** skip subagent transcripts to prevent main session corruption ([#854](https://github.com/siteboon/claudecodeui/issues/854)) ([a12ca8e](https://github.com/siteboon/claudecodeui/commit/a12ca8eed373ef56cd37fbdd097845eaab34dee9))
* correct notification session id ([881e72d](https://github.com/siteboon/claudecodeui/commit/881e72d4a00ec9c1a5e1ae4799bffa900f27c1f8))
* create one unified function for frontend session processing ([677d330](https://github.com/siteboon/claudecodeui/commit/677d330981ef29a856f09e62b9f69bac0fa580d4))
* **i18n:** add missing sidebar message keys to all locales ([#896](https://github.com/siteboon/claudecodeui/issues/896)) ([7ca3556](https://github.com/siteboon/claudecodeui/commit/7ca355651f0a805965bc27af3d75def626c5fb96))
* keep running-session polling active ([39b0473](https://github.com/siteboon/claudecodeui/commit/39b0473e38201c29ff1e5388946452d2eed44527))
* normalize project session payloads ([d0adddb](https://github.com/siteboon/claudecodeui/commit/d0adddbbdafecfd5713a8ac5b95c87a8f7fc54f8))
* **opencode:** bind watcher sessions to app rows early ([5b9adbb](https://github.com/siteboon/claudecodeui/commit/5b9adbbdee8561439a27ad90744388225823427b))
* **opencode:** pass workspace dir explicitly ([416a737](https://github.com/siteboon/claudecodeui/commit/416a737d76e654d2fc649206c2b921a7db150775))
* recover pending permission requests ([56b2e14](https://github.com/siteboon/claudecodeui/commit/56b2e1405967c50301d0c773567349763edc8560))
* remove provider specific token usage calculator ([2abb456](https://github.com/siteboon/claudecodeui/commit/2abb45636b5e1109733cfa58c8ab92fd4c812165))
* resolve session provider on backend reads ([9fb2d91](https://github.com/siteboon/claudecodeui/commit/9fb2d91b26bef9579337d953a29718802c466fed))
* **sessions:** canonicalize sidebar ids and timestamps ([3bbb42c](https://github.com/siteboon/claudecodeui/commit/3bbb42c23324c3cbb5587f2bcab09b1dc23086a8))
* **shell:** prioritize user npm binaries ([#913](https://github.com/siteboon/claudecodeui/issues/913)) ([4a503b1](https://github.com/siteboon/claudecodeui/commit/4a503b1dc87ff58821670c8bfb1d8a8c1dab2bcf))
* **shell:** use correct session id ([89f0524](https://github.com/siteboon/claudecodeui/commit/89f05247eddec4fe53bd1616c6a5563e3ae2427a))
* **sidebar:** align session status controls across layouts ([1b336e9](https://github.com/siteboon/claudecodeui/commit/1b336e9aa9d2cccf0676d852815d9ba613ac04d2))
* upgrade gemini logo ([9cb2afd](https://github.com/siteboon/claudecodeui/commit/9cb2afd67eb25a4f869b88abcf86f7748b2b6d71))
* voice tts format settings ([#919](https://github.com/siteboon/claudecodeui/issues/919)) ([591e8e7](https://github.com/siteboon/claudecodeui/commit/591e8e7642589b0584f9b29b46b881aaab54624e))

### Documentation

* update available plugin readmes ([f549bd9](https://github.com/siteboon/claudecodeui/commit/f549bd99e7106362a27cf4ccee6e9d434b8b5363))
* update session activity guard comment ([e23e6af](https://github.com/siteboon/claudecodeui/commit/e23e6af06a44cc4b016df5778984602d49e52629))

### Maintenance

* add github issues board plugin ([21b0f14](https://github.com/siteboon/claudecodeui/commit/21b0f14e7a86f257c65484742c43b9f85152b32c))
* add more plugins list ([bc34085](https://github.com/siteboon/claudecodeui/commit/bc34085af9912da8d8592881a5845cff84a53f7d))
* move tests to appropriate folder ([d7a38a5](https://github.com/siteboon/claudecodeui/commit/d7a38a567a5e9039935353a886310b3c32b25a79))
* move tests to appropriate folder ([c6c153e](https://github.com/siteboon/claudecodeui/commit/c6c153e7f2a60572b08d687b59f010b4ad4f5d72))
* remove a log ([00e526b](https://github.com/siteboon/claudecodeui/commit/00e526b6e90ee0baf09ebf48873bc10824ab80ba))
* remove unused modelConstants from the project ([92de0ed](https://github.com/siteboon/claudecodeui/commit/92de0ed6137bf4571056deb3b930cc9fd22e2a08))
* upgrade gemini models ([3d94821](https://github.com/siteboon/claudecodeui/commit/3d948217ef3084e764171ebc5dda55f663150b2c))

## [](https://github.com/siteboon/claudecodeui/compare/v1.33.3...vnull) (2026-06-09)

### New Features

* adding Fable 5 in claude code ([ce327b6](https://github.com/siteboon/claudecodeui/commit/ce327b6fa9329aa3e9a3a1da7225ca01d3b06ac5))

## [1.33.3](https://github.com/siteboon/claudecodeui/compare/v1.33.2...v1.33.3) (2026-06-09)

### New Features

* add file tree upload progress ([c235b05](https://github.com/siteboon/claudecodeui/commit/c235b05e1d3b626667dba4043b685512e3cd3d5d))
* signal when chat runs complete ([d70dc07](https://github.com/siteboon/claudecodeui/commit/d70dc077bfbbfcf2ff4fa5514fabf7b4485861fa))

### Bug Fixes

* address notification review feedback ([602e6ad](https://github.com/siteboon/claudecodeui/commit/602e6ad4acba612a7ea66fb3bc7485054f5675ee))
* align prism plugin name and id with manifest.json ([ca8fd0e](https://github.com/siteboon/claudecodeui/commit/ca8fd0ee235b6a3210157bd0d9af83024d4a2248))
* **chat:** re-anchor initial scroll across lazy content reflow ([33a4e72](https://github.com/siteboon/claudecodeui/commit/33a4e72ca4f84df60aadfc4ff3f3467d6f5ae948))
* keep editor toolbar in view on long unwrapped lines ([beae8c6](https://github.com/siteboon/claudecodeui/commit/beae8c6513daa7518b9de40d8bfde3bf08e7bc87))
* **sandbox:** prevent server SIGHUP on sbx exec exit ([#792](https://github.com/siteboon/claudecodeui/issues/792)) ([f4a1614](https://github.com/siteboon/claudecodeui/commit/f4a1614a0a4ab4b65e8368d5e4221f015cb7555d)), closes [#791](https://github.com/siteboon/claudecodeui/issues/791)
* slash command suggestions trigger at any / in input, not only at start ([#843](https://github.com/siteboon/claudecodeui/issues/843)) ([f7c0024](https://github.com/siteboon/claudecodeui/commit/f7c0024fe15057ad049c71e15e88adb482a4497f))
* update naming convention ([3cd8995](https://github.com/siteboon/claudecodeui/commit/3cd89956ba06f0fc3e17d349b0c50baab4012658))

### Maintenance

* add prism plugin ([01dbe2a](https://github.com/siteboon/claudecodeui/commit/01dbe2a8bfcb3b265995f01f905b218d5f576f7b))

## [1.33.2](https://github.com/siteboon/claudecodeui/compare/v1.33.1...v1.33.2) (2026-06-08)

### New Features

* **chat:** open cost modal from token usage ([f238050](https://github.com/siteboon/claudecodeui/commit/f238050b85c3b99a702a8635059735e1a3b3a4f4))
* **i18n:** add Traditional Chinese (zh-TW) locale ([#773](https://github.com/siteboon/claudecodeui/issues/773)) ([c21a9f4](https://github.com/siteboon/claudecodeui/commit/c21a9f45610eb1eeb650d8e6cf8650e798f77f6f))

### Bug Fixes

* do not show model description in chat view ([d638a89](https://github.com/siteboon/claudecodeui/commit/d638a8982c7f75b08fc7f65f01d6d54989c790d1))
* include Claude cache tokens in usage ([ed9cdf0](https://github.com/siteboon/claudecodeui/commit/ed9cdf01145fa0d063580bb76d30cfa7ee67af86))

## [1.33.1](https://github.com/siteboon/claudecodeui/compare/v1.33.0...v1.33.1) (2026-06-05)

### New Features

* **chat:** auto-detect text direction for RTL languages ([#729](https://github.com/siteboon/claudecodeui/issues/729)) ([fa9eaf5](https://github.com/siteboon/claudecodeui/commit/fa9eaf5573a6f870a19fb62ab430ffd87c466582))

### Bug Fixes

* file tree concurrency ([#828](https://github.com/siteboon/claudecodeui/issues/828)) ([ebb0e59](https://github.com/siteboon/claudecodeui/commit/ebb0e59e8023c0a8040d168a5adffb7102e80561))
* load claude models directly from provider ([cdcac18](https://github.com/siteboon/claudecodeui/commit/cdcac182d458a24908777568979c8e756f94428c))
* plugin svg icon sanitization ([#817](https://github.com/siteboon/claudecodeui/issues/817)) ([d9e9df1](https://github.com/siteboon/claudecodeui/commit/d9e9df183f462c88c3b60975eb8254faa9168717))
* recognize claude auth token env ([#818](https://github.com/siteboon/claudecodeui/issues/818)) ([43c33d5](https://github.com/siteboon/claudecodeui/commit/43c33d5cb1b41835dfe3bccd450c5a9c2441509b))
* redact websocket auth token in logs ([#827](https://github.com/siteboon/claudecodeui/issues/827)) ([14ddbc7](https://github.com/siteboon/claudecodeui/commit/14ddbc7c57a01da9fb65fd87d8588532b11833fa))
* remove thinking mode ([#835](https://github.com/siteboon/claudecodeui/issues/835)) ([2149b87](https://github.com/siteboon/claudecodeui/commit/2149b8776b7ebfec0eace413f4fc527ccb2324c0))
* **shell:** disconnect and restart buttons ([#831](https://github.com/siteboon/claudecodeui/issues/831)) ([ef2fd48](https://github.com/siteboon/claudecodeui/commit/ef2fd48b46452d4b9e2bf1f5e3c30fafe19f27f2))
* show Claude tool result errors ([bb8db58](https://github.com/siteboon/claudecodeui/commit/bb8db5815c2d20ee4fbfa02d14c886a56ef352e0))
* **vite:** proxy /plugin-ws WebSocket requests to the backend in dev ([#757](https://github.com/siteboon/claudecodeui/issues/757)) ([96b16b4](https://github.com/siteboon/claudecodeui/commit/96b16b42e4f807d04ec743a5a4117a37a3f5e0d9))
* **websocket:** add 30s server-side heartbeat to prevent proxy idle disconnects ([#770](https://github.com/siteboon/claudecodeui/issues/770)) ([2edfef2](https://github.com/siteboon/claudecodeui/commit/2edfef2e3f4271c29ae8670df9dd382a9eef7c3c)), closes [#769](https://github.com/siteboon/claudecodeui/issues/769)
* **websocket:** reset unmountedRef on each effect re-run so token refresh reconnects ([#721](https://github.com/siteboon/claudecodeui/issues/721)) ([f082cdc](https://github.com/siteboon/claudecodeui/commit/f082cdc63bd0de90f8b3da1df6071e91ab545831))

### Documentation

* add nginx subpath deployment template ([#820](https://github.com/siteboon/claudecodeui/issues/820)) ([3ec76b5](https://github.com/siteboon/claudecodeui/commit/3ec76b5bb15a13cec41056f4c9b9c425195022fa))

### Maintenance

* update Claude fallback models ([94785bf](https://github.com/siteboon/claudecodeui/commit/94785bfa579d1f39a2bee0f9dd0f09fd0243bc79))
* update package-lock.json ([c90b341](https://github.com/siteboon/claudecodeui/commit/c90b34108e86a3effdb5c6979ea7b1692d2b9da0))

## [](https://github.com/siteboon/claudecodeui/compare/v1.32.0...vnull) (2026-06-01)

### New Features

* add opencode support ([#762](https://github.com/siteboon/claudecodeui/issues/762)) ([374e9de](https://github.com/siteboon/claudecodeui/commit/374e9de71934c41ce2c19c796e35a19234b240ec))
* **sidebar:** tooltip for the active-session indicator dot ([#782](https://github.com/siteboon/claudecodeui/issues/782)) ([27e509a](https://github.com/siteboon/claudecodeui/commit/27e509a9b8bb25c35ae0abbda44c536e15c332c8))

### Bug Fixes

* **chat:** prevent double send on mobile by removing redundant submit handlers ([#719](https://github.com/siteboon/claudecodeui/issues/719)) ([dbc41dc](https://github.com/siteboon/claudecodeui/commit/dbc41dc91dbf1fb54f92f5536d64646b4e924f31))
* preserve WebSocket frame type in plugin proxy ([#594](https://github.com/siteboon/claudecodeui/issues/594)) ([36b860e](https://github.com/siteboon/claudecodeui/commit/36b860e322454df62ebf5309018590b596e6b913)), closes [CoderLuii/HolyClaude#11](https://github.com/CoderLuii/HolyClaude/issues/11)
* refine token usage reporting ([#807](https://github.com/siteboon/claudecodeui/issues/807)) ([38bf21d](https://github.com/siteboon/claudecodeui/commit/38bf21ddf554ed28676d86b5221c25adf6f07afd))
* refresh Claude auth status after login flow ([#617](https://github.com/siteboon/claudecodeui/issues/617)) ([1e125f3](https://github.com/siteboon/claudecodeui/commit/1e125f3db5248399cd50dc3d40b1f8f44cf7ccb6))
* **sidebar:** keep session rename input visible while editing ([#781](https://github.com/siteboon/claudecodeui/issues/781)) ([951f587](https://github.com/siteboon/claudecodeui/commit/951f58751c152fbbb3f8b3ce3c814c06c061de18))

### Styling

* fix project star button location by replacing folder icon ([#793](https://github.com/siteboon/claudecodeui/issues/793)) ([295bad9](https://github.com/siteboon/claudecodeui/commit/295bad9c006b669878cbf52940794f29f7370178))

## [1.32.0](https://github.com/siteboon/claudecodeui/compare/v1.31.5...v1.32.0) (2026-05-13)

### Bug Fixes

* add clarification on auto mode ([392c73b](https://github.com/siteboon/claudecodeui/commit/392c73b6933600ea8a589c5d4eff5f7b830f99c5))
* enhance regex to correctly parse wrapper file paths for claude.exe ([#741](https://github.com/siteboon/claudecodeui/issues/741)) ([beb0a50](https://github.com/siteboon/claudecodeui/commit/beb0a50413beddfb16f6b49103e1b6b80567cb90))

## [1.31.5](https://github.com/siteboon/claudecodeui/compare/v1.31.4...v1.31.5) (2026-04-30)

### New Features

* add auto mode to claude code ([3f71d49](https://github.com/siteboon/claudecodeui/commit/3f71d4932b05dfedcdf816e2a3d7d0cd69c4f566))

## [1.31.4](https://github.com/siteboon/claudecodeui/compare/v1.31.3...v1.31.4) (2026-04-30)

### Bug Fixes

* bump codex sdk to latest version ([658421c](https://github.com/siteboon/claudecodeui/commit/658421c1c44ec4eb58b69ec7b1844a9fba11a3f3))

## [1.31.3](https://github.com/siteboon/claudecodeui/compare/v1.31.2...v1.31.3) (2026-04-30)

## [1.31.2](https://github.com/siteboon/claudecodeui/compare/v1.31.0...v1.31.2) (2026-04-30)

### Bug Fixes

* migrations for new sqlite schema ([0753c04](https://github.com/siteboon/claudecodeui/commit/0753c047837dab17b86ae4453027e30b465870f8))

## [1.31.0](https://github.com/siteboon/claudecodeui/compare/v1.30.0...v1.31.0) (2026-04-30)

### Bug Fixes

* **/status:** use CLAUDE_MODELS.DEFAULT instead of stale 'claude-sonnet-4.5' fallback ([#723](https://github.com/siteboon/claudecodeui/issues/723)) ([b4a39c7](https://github.com/siteboon/claudecodeui/commit/b4a39c729710a6294c62eb742e99e05f3e3914e9))

## [1.30.0](https://github.com/siteboon/claudecodeui/compare/v1.29.5...v1.30.0) (2026-04-21)

### New Features

* **i18n:** add Italian language support ([#677](https://github.com/siteboon/claudecodeui/issues/677)) ([86b6545](https://github.com/siteboon/claudecodeui/commit/86b6545c3505475ac2de0cec75cc8f86ab22aceb))
* **i18n:** add Turkish (tr) language support ([#678](https://github.com/siteboon/claudecodeui/issues/678)) ([89b754d](https://github.com/siteboon/claudecodeui/commit/89b754d186b68f3df8aa439a2d535644406066f0)), closes [#384](https://github.com/siteboon/claudecodeui/issues/384) [#514](https://github.com/siteboon/claudecodeui/issues/514) [#525](https://github.com/siteboon/claudecodeui/issues/525) [#534](https://github.com/siteboon/claudecodeui/issues/534)
* introduce opus 4.7 ([#682](https://github.com/siteboon/claudecodeui/issues/682)) ([c5e55ad](https://github.com/siteboon/claudecodeui/commit/c5e55adc89d0316675f90a927aa40d115958ae9f))

### Bug Fixes

* iOS scrolling main chat area ([3969135](https://github.com/siteboon/claudecodeui/commit/3969135bd427fbf48f29bb3dbfedb47791ca78dc))
* migrate PlanDisplay raw params from native details to Collapsible primitive ([fc3504e](https://github.com/siteboon/claudecodeui/commit/fc3504eaed8ca7ed9214838d148ea385b8352c31))
* precise Claude SDK denial message detection in deriveToolStatus ([09dcea0](https://github.com/siteboon/claudecodeui/commit/09dcea05fbc8c208d931aa1f08618f0e8087392f))
* reduce size of permission mode button tap target and provider selector on  mobile ([457ca0d](https://github.com/siteboon/claudecodeui/commit/457ca0daabcaa8397f4375ee8aa2671336b648ff))
* small mobile respnosive fixes ([25820ed](https://github.com/siteboon/claudecodeui/commit/25820ed995c1b813b1f9ed073097b08eb1d902ec))
* small mobile respnosive fixes ([c471b5d](https://github.com/siteboon/claudecodeui/commit/c471b5d3fa6ce1968adb4cf87a15ac0e18febd20))

### Refactoring

* add primitives, plan mode display, and new session model selector ([7763e60](https://github.com/siteboon/claudecodeui/commit/7763e60fb32e34742058c055c57664a503a34d1d))
* chat composer new design ([5758bee](https://github.com/siteboon/claudecodeui/commit/5758bee8a038ed50073dba882108617959dda82c))
* queue primitive, tool status badges, and tool display cleanup ([ec0ff97](https://github.com/siteboon/claudecodeui/commit/ec0ff974cba213a1100b2a071b8ba533e812fe82))

### Maintenance

* add docker sandbox action ([fa5a238](https://github.com/siteboon/claudecodeui/commit/fa5a23897c086bcacf1cf5d926c650f98a0f2222))

## [1.29.5](https://github.com/siteboon/claudecodeui/compare/v1.29.4...v1.29.5) (2026-04-16)

### Bug Fixes

* update node-pty to latest version ([6a13e17](https://github.com/siteboon/claudecodeui/commit/6a13e1773b145049ade512aa6e5cac21c2e5c4de))

## [1.29.4](https://github.com/siteboon/claudecodeui/compare/v1.29.3...v1.29.4) (2026-04-16)

### New Features

* deleting from sidebar will now ask whether to remove all data as well ([e9c7a50](https://github.com/siteboon/claudecodeui/commit/e9c7a5041c31a6f7b2032f06abe19c52d3d4cd8c))

### Bug Fixes

* pass pathToClaudeCodeExecutable to SDK when CLAUDE_CLI_PATH is set ([4c106a5](https://github.com/siteboon/claudecodeui/commit/4c106a5083d90989bbeedaefdbb68f5b3fa6fd58)), closes [#468](https://github.com/siteboon/claudecodeui/issues/468)

### Refactoring

* remove the sqlite3 dependency ([2895208](https://github.com/siteboon/claudecodeui/commit/289520814cf3ca36403056739ef22021f78c6033))
* **server:** extract URL detection and color utils from index.js ([#657](https://github.com/siteboon/claudecodeui/issues/657)) ([63e996b](https://github.com/siteboon/claudecodeui/commit/63e996bb77cfa97b1f55f6bdccc50161a75a3eee))

### Maintenance

* upgrade commit lint to 20.5.0 ([0948601](https://github.com/siteboon/claudecodeui/commit/09486016e67d97358c228ebc6eb4502ccb0012e4))

## [1.29.3](https://github.com/siteboon/claudecodeui/compare/v1.29.2...v1.29.3) (2026-04-15)

### Bug Fixes

* **version-upgrade-modal:** implement reload countdown and update UI messages ([#655](https://github.com/siteboon/claudecodeui/issues/655)) ([6413042](https://github.com/siteboon/claudecodeui/commit/641304242d7705b54aab65faa4a7673438c92c60))

### Maintenance

* remove unused route (migrated to providers already) ([31f28a2](https://github.com/siteboon/claudecodeui/commit/31f28a2c183f6ead50941027632d7ab64b7bb2d4))

## [1.29.2](https://github.com/siteboon/claudecodeui/compare/v1.29.1...v1.29.2) (2026-04-14)

### Bug Fixes

* **sandbox:** use backgrounded sbx run to keep sandbox  alive ([9b11c03](https://github.com/siteboon/claudecodeui/commit/9b11c034d9a19710a23b56c62dcf07c21a17bd97))

## [1.29.1](https://github.com/siteboon/claudecodeui/compare/v1.29.0...v1.29.1) (2026-04-14)

### Bug Fixes

* add latest tag to docker npx command and change the detach mode to work without spawn ([4a56972](https://github.com/siteboon/claudecodeui/commit/4a569725dae320a505753359d8edfd8ca79f0fd7))

## [1.29.0](https://github.com/siteboon/claudecodeui/compare/v1.28.1...v1.29.0) (2026-04-14)

### New Features

* adding docker sandbox environments ([13e97e2](https://github.com/siteboon/claudecodeui/commit/13e97e2c71254de7a60afb5495b21064c4bc4241))

### Bug Fixes

* **thinking-mode:** fix dropdown positioning ([#646](https://github.com/siteboon/claudecodeui/issues/646)) ([c7a5baf](https://github.com/siteboon/claudecodeui/commit/c7a5baf1479404bd40e23aa58bd9f677df9a04c6))

### Maintenance

* update release flow node version ([e2459cb](https://github.com/siteboon/claudecodeui/commit/e2459cb0f8b35f54827778a7b444e6c3ca326506))

## [1.28.1](https://github.com/siteboon/claudecodeui/compare/v1.28.0...v1.28.1) (2026-04-10)

### New Features

* add branding, community links, GitHub star badge, and About settings tab ([2207d05](https://github.com/siteboon/claudecodeui/commit/2207d05c1ca229214aa9c2e2c9f4d0827d421574))

### Bug Fixes

* corrupted binary downloads ([#634](https://github.com/siteboon/claudecodeui/issues/634)) ([e61f8a5](https://github.com/siteboon/claudecodeui/commit/e61f8a543d63fe7c24a04b3d2186085a06dcbcdb))
* **ui:** remove mobile bottom nav, unify processing indicator, and improve tooltip behavior on mobile ([#632](https://github.com/siteboon/claudecodeui/issues/632)) ([a8dab0e](https://github.com/siteboon/claudecodeui/commit/a8dab0edcf949ae610820bae9500c433781f7c73))

### Refactoring

* remove unused whispher transcribe logic ([#637](https://github.com/siteboon/claudecodeui/issues/637)) ([590dd42](https://github.com/siteboon/claudecodeui/commit/590dd42649424ab990353fcf59ce0965036d3d25))

## [1.28.0](https://github.com/siteboon/claudecodeui/compare/v1.27.1...v1.28.0) (2026-04-03)

### New Features

* adding session resume in the api ([8f1042c](https://github.com/siteboon/claudecodeui/commit/8f1042cf256be282f009adcceeb55ab2dddf3fba))
* moving new session button higher ([1628868](https://github.com/siteboon/claudecodeui/commit/16288684702dec894cf054291ca3d545ddb8214b))

### Maintenance

* changing package name to @cloudcli-ai/cloudcli ([ef51de2](https://github.com/siteboon/claudecodeui/commit/ef51de259ea2b963bc15f058b084e11220bc216a))

## [1.27.1](https://github.com/siteboon/claudecodeui/compare/v1.26.3...v1.27.1) (2026-03-29)

### Bug Fixes

* prevent split on undefined（[#491](https://github.com/siteboon/claudecodeui/issues/491)） ([#563](https://github.com/siteboon/claudecodeui/issues/563)) ([b54cdf8](https://github.com/siteboon/claudecodeui/commit/b54cdf8168fc224e9907796e4229ae8ed34e6885))

### Maintenance

* add release-it github action ([42a1313](https://github.com/siteboon/claudecodeui/commit/42a131389a6954df0d2c3bedd2cb6d3406c5ebc1))
* add terminal plugin in the plugins list ([004135e](https://github.com/siteboon/claudecodeui/commit/004135ef0187023e1da29c4a7137a28a42ebf9af))
* release tokens ([f1063fd](https://github.com/siteboon/claudecodeui/commit/f1063fd33964ccb517f5ebcdd14526ed162e1138))
* relicense to AGPL-3.0-or-later ([27cd124](https://github.com/siteboon/claudecodeui/commit/27cd12432b7d3237981f86acd9cc99532d843d4a))

## [1.26.3](https://github.com/siteboon/claudecodeui/compare/v1.26.2...v1.26.3) (2026-03-22)

## [1.26.2](https://github.com/siteboon/claudecodeui/compare/v1.26.0...v1.26.2) (2026-03-21)

### Bug Fixes

* change SW cache mechanism ([17d6ec5](https://github.com/siteboon/claudecodeui/commit/17d6ec54af18d333c8b04d2ffc64793e688d996e))
* claude auth changes and adding copy on mobile ([a41d2c7](https://github.com/siteboon/claudecodeui/commit/a41d2c713e87d56f23d5884585b4bb43c43a250a))

## [1.26.0](https://github.com/siteboon/claudecodeui/compare/v1.25.2...v1.26.0) (2026-03-20)

### New Features

* add German (Deutsch) language support ([#525](https://github.com/siteboon/claudecodeui/issues/525)) ([a7299c6](https://github.com/siteboon/claudecodeui/commit/a7299c68237908c752d504c2e8eea91570a30203))
* add WebSocket proxy for plugin backends ([#553](https://github.com/siteboon/claudecodeui/issues/553)) ([88c60b7](https://github.com/siteboon/claudecodeui/commit/88c60b70b031798d51ce26c8f080a0f64d824b05))
* Browser autofill support for login form ([#521](https://github.com/siteboon/claudecodeui/issues/521)) ([72ff134](https://github.com/siteboon/claudecodeui/commit/72ff134b315b7a1d602f3cc7dd60d47c1c1c34af))
* git panel redesign ([#535](https://github.com/siteboon/claudecodeui/issues/535)) ([adb3a06](https://github.com/siteboon/claudecodeui/commit/adb3a06d7e66a6d2dbcdfb501615e617178314af))
* introduce notification system and claude notifications ([#450](https://github.com/siteboon/claudecodeui/issues/450)) ([45e71a0](https://github.com/siteboon/claudecodeui/commit/45e71a0e73b368309544165e4dcf8b7fd014e8dd))
* **refactor:** move plugins to typescript ([#557](https://github.com/siteboon/claudecodeui/issues/557)) ([612390d](https://github.com/siteboon/claudecodeui/commit/612390db536417e2f68c501329bfccf5c6795e45))
* unified message architecture with provider adapters and session store ([#558](https://github.com/siteboon/claudecodeui/issues/558)) ([a4632dc](https://github.com/siteboon/claudecodeui/commit/a4632dc4cec228a8febb7c5bae4807c358963678))

### Bug Fixes

* detect Claude auth from settings env ([#527](https://github.com/siteboon/claudecodeui/issues/527)) ([95bcee0](https://github.com/siteboon/claudecodeui/commit/95bcee0ec459f186d52aeffe100ac1a024e92909))
* remove /exit command from claude login flow during onboarding ([#552](https://github.com/siteboon/claudecodeui/issues/552)) ([4de8b78](https://github.com/siteboon/claudecodeui/commit/4de8b78c6db5d8c2c402afce0f0b4cc16d5b6496))

### Documentation

* add German language link to all README files ([#534](https://github.com/siteboon/claudecodeui/issues/534)) ([1d31c3e](https://github.com/siteboon/claudecodeui/commit/1d31c3ec8309b433a041f3099955addc8c136c35))
* **readme:** hotfix and improve for README.jp.md ([#550](https://github.com/siteboon/claudecodeui/issues/550)) ([7413c2c](https://github.com/siteboon/claudecodeui/commit/7413c2c78422c308ac949e6a83c3e9216b24b649))
* **README:** update translations with CloudCLI branding and feature restructuring ([#544](https://github.com/siteboon/claudecodeui/issues/544)) ([14aef73](https://github.com/siteboon/claudecodeui/commit/14aef73cc6085fbb519fe64aea7cac80b7d51285))

## [1.25.2](https://github.com/siteboon/claudecodeui/compare/v1.25.0...v1.25.2) (2026-03-11)

### New Features

* **i18n:** localize plugin settings for all languages ([#515](https://github.com/siteboon/claudecodeui/issues/515)) ([621853c](https://github.com/siteboon/claudecodeui/commit/621853cbfb4233b34cb8cc2e1ed10917ba424352))

### Bug Fixes

* codeql user value provided path validation ([aaa14b9](https://github.com/siteboon/claudecodeui/commit/aaa14b9fc0b9b51c4fb9d1dba40fada7cbbe0356))
* numerous bugs ([#528](https://github.com/siteboon/claudecodeui/issues/528)) ([a77f213](https://github.com/siteboon/claudecodeui/commit/a77f213dd5d0b2538dea091ab8da6e55d2002f2f))
* **security:** disable executable gray-matter frontmatter in commands ([b9c902b](https://github.com/siteboon/claudecodeui/commit/b9c902b016f411a942c8707dd07d32b60bad087c))
* session reconnect catch-up, always-on input, frozen session recovery ([#524](https://github.com/siteboon/claudecodeui/issues/524)) ([4d8fb6e](https://github.com/siteboon/claudecodeui/commit/4d8fb6e30aa03d7cdb92bd62b7709422f9d08e32))

### Refactoring

* new settings page design and new pill component ([8ddeeb0](https://github.com/siteboon/claudecodeui/commit/8ddeeb0ce8d0642560bd3fa149236011dc6e3707))

## [1.25.0](https://github.com/siteboon/claudecodeui/compare/v1.24.0...v1.25.0) (2026-03-10)

### New Features

* add copy as text or markdown feature for assistant messages ([#519](https://github.com/siteboon/claudecodeui/issues/519)) ([1dc2a20](https://github.com/siteboon/claudecodeui/commit/1dc2a205dc2a3cbf960625d7669c7c63a2b6905f))
* add full Russian language support; update Readme.md files, and .gitignore update ([#514](https://github.com/siteboon/claudecodeui/issues/514)) ([c7dcba8](https://github.com/siteboon/claudecodeui/commit/c7dcba8d9117e84db8aac7d8a7bf6a3aa683e115))
* new plugin system ([#489](https://github.com/siteboon/claudecodeui/issues/489)) ([8afb46a](https://github.com/siteboon/claudecodeui/commit/8afb46af2e5514c9284030367281793fbb014e4f))

### Bug Fixes

* resolve duplicate key issue when rendering model options ([#520](https://github.com/siteboon/claudecodeui/issues/520)) ([9bceab9](https://github.com/siteboon/claudecodeui/commit/9bceab9e1a6e063b0b4f934ed2d9f854fcc9c6a4))

### Maintenance

* add plugins section in readme ([e581a0e](https://github.com/siteboon/claudecodeui/commit/e581a0e1ccd59fd7ec7306ca76a13e73d7c674c1))

## [1.24.0](https://github.com/siteboon/claudecodeui/compare/v1.23.2...v1.24.0) (2026-03-09)

### New Features

* add full-text search across conversations ([#482](https://github.com/siteboon/claudecodeui/issues/482)) ([3950c0e](https://github.com/siteboon/claudecodeui/commit/3950c0e47f41e93227af31494690818d45c8bc7a))

### Bug Fixes

* **git:** prevent shell injection in git routes ([86c33c1](https://github.com/siteboon/claudecodeui/commit/86c33c1c0cb34176725a38f46960213714fc3e04))
* replace getDatabase with better-sqlite3 db in getGithubTokenById ([#501](https://github.com/siteboon/claudecodeui/issues/501)) ([cb4fd79](https://github.com/siteboon/claudecodeui/commit/cb4fd795c938b1cc86d47f401973bfccdd68fdee))

## [1.23.2](https://github.com/siteboon/claudecodeui/compare/v1.22.1...v1.23.2) (2026-03-06)

### New Features

* add clickable overlay buttons for CLI prompts in Shell terminal ([#480](https://github.com/siteboon/claudecodeui/issues/480)) ([2444209](https://github.com/siteboon/claudecodeui/commit/2444209723701dda2b881cea2501b239e64e51c1)), closes [#427](https://github.com/siteboon/claudecodeui/issues/427)
* add terminal shortcuts panel for mobile ([#411](https://github.com/siteboon/claudecodeui/issues/411)) ([b0a3fdf](https://github.com/siteboon/claudecodeui/commit/b0a3fdf95ffdb961261194d10400267251e42f17))
* implement session rename with SQLite storage ([#413](https://github.com/siteboon/claudecodeui/issues/413)) ([198e3da](https://github.com/siteboon/claudecodeui/commit/198e3da89b353780f53a91888384da9118995e81)), closes [#72](https://github.com/siteboon/claudecodeui/issues/72) [#358](https://github.com/siteboon/claudecodeui/issues/358)

### Bug Fixes

* **chat:** finalize terminal lifecycle to prevent stuck processing/thinking UI ([#483](https://github.com/siteboon/claudecodeui/issues/483)) ([0590c5c](https://github.com/siteboon/claudecodeui/commit/0590c5c178f4791e2b039d525ecca4d220c3dcae))
* **codex-history:** prevent AGENTS.md/internal prompt leakage when reloading Codex sessions ([#488](https://github.com/siteboon/claudecodeui/issues/488)) ([64a96b2](https://github.com/siteboon/claudecodeui/commit/64a96b24f853acb802f700810b302f0f5cf00898))
* preserve pending permission requests across WebSocket reconnections ([#462](https://github.com/siteboon/claudecodeui/issues/462)) ([4ee88f0](https://github.com/siteboon/claudecodeui/commit/4ee88f0eb0c648b54b05f006c6796fb7b09b0fae))
* prevent React 18 batching from losing messages during session sync ([#461](https://github.com/siteboon/claudecodeui/issues/461)) ([688d734](https://github.com/siteboon/claudecodeui/commit/688d73477a50773e43c85addc96212aa6290aea5))
* release it script ([dcea8a3](https://github.com/siteboon/claudecodeui/commit/dcea8a329c7d68437e1e72c8c766cf33c74637e9))

### Styling

* improve UI for processing banner ([#477](https://github.com/siteboon/claudecodeui/issues/477)) ([2320e1d](https://github.com/siteboon/claudecodeui/commit/2320e1d74b59c65b5b7fc4fa8b05fd9208f4898c))

### Maintenance

* remove logging of received WebSocket messages in production ([#487](https://github.com/siteboon/claudecodeui/issues/487)) ([9193feb](https://github.com/siteboon/claudecodeui/commit/9193feb6dc83041f3c365204648a88468bdc001b))

## [1.22.0](https://github.com/siteboon/claudecodeui/compare/v1.21.0...v1.22.0) (2026-03-03)

### New Features

* add community button in the app ([84d4634](https://github.com/siteboon/claudecodeui/commit/84d4634735f9ee13ac1c20faa0e7e31f1b77cae8))
* Advanced file editor and file tree improvements ([#444](https://github.com/siteboon/claudecodeui/issues/444)) ([9768958](https://github.com/siteboon/claudecodeui/commit/97689588aa2e8240ba4373da5f42ab444c772e72))
* update document title based on selected project ([#448](https://github.com/siteboon/claudecodeui/issues/448)) ([9e22f42](https://github.com/siteboon/claudecodeui/commit/9e22f42a3d3a781f448ddac9d133292fe103bb8c))

### Bug Fixes

* **claude:** correct project encoded path ([#451](https://github.com/siteboon/claudecodeui/issues/451)) ([9c0e864](https://github.com/siteboon/claudecodeui/commit/9c0e864532dcc5ce7ee890d3b4db722872db2b54)), closes [#447](https://github.com/siteboon/claudecodeui/issues/447)
* **claude:** move model usage log to result message only ([#454](https://github.com/siteboon/claudecodeui/issues/454)) ([506d431](https://github.com/siteboon/claudecodeui/commit/506d43144b3ec3155c3e589e7e803862c4a8f83a))
* missing translation label ([855e22f](https://github.com/siteboon/claudecodeui/commit/855e22f9176a71daa51de716370af7f19d55bfb4))

### Maintenance

* add Gemini-CLI support to README ([#453](https://github.com/siteboon/claudecodeui/issues/453)) ([503c384](https://github.com/siteboon/claudecodeui/commit/503c3846850fb843781979b0c0e10a24b07e1a4b))

## [1.21.0](https://github.com/siteboon/claudecodeui/compare/v1.20.1...v1.21.0) (2026-02-27)

### New Features

* add copy icon for user messages ([#449](https://github.com/siteboon/claudecodeui/issues/449)) ([b359c51](https://github.com/siteboon/claudecodeui/commit/b359c515277b4266fde2fb9a29b5356949c07c4f))
* Google's gemini-cli integration ([#422](https://github.com/siteboon/claudecodeui/issues/422)) ([a367edd](https://github.com/siteboon/claudecodeui/commit/a367edd51578608b3281373cb4a95169dbf17f89))
* persist active tab across reloads via localStorage ([#414](https://github.com/siteboon/claudecodeui/issues/414)) ([e3b6892](https://github.com/siteboon/claudecodeui/commit/e3b689214f11d549ffe1b3a347476d58f25c5aca)), closes [#387](https://github.com/siteboon/claudecodeui/issues/387)

### Bug Fixes

* add support for Codex in the shell ([#424](https://github.com/siteboon/claudecodeui/issues/424)) ([23801e9](https://github.com/siteboon/claudecodeui/commit/23801e9cc15d2b8d1bfc6e39aee2fae93226d1ad))

### Maintenance

* upgrade @anthropic-ai/claude-agent-sdk to version 0.2.59 and add model usage logging ([#446](https://github.com/siteboon/claudecodeui/issues/446)) ([917c353](https://github.com/siteboon/claudecodeui/commit/917c353115653ee288bf97be01f62fad24123cbc))
* upgrade better-sqlite to latest version to support node 25 ([#445](https://github.com/siteboon/claudecodeui/issues/445)) ([4ab94fc](https://github.com/siteboon/claudecodeui/commit/4ab94fce4257e1e20370fa83fa4c0f6fadbb8a2b))

## [1.20.1](https://github.com/siteboon/claudecodeui/compare/v1.19.1...v1.20.1) (2026-02-23)

### New Features

* implement install mode detection and update commands in version upgrade process ([f986004](https://github.com/siteboon/claudecodeui/commit/f986004319207b068431f9f6adf338a8ce8decfc))
* migrate legacy database to new location and improve last login update handling ([50e097d](https://github.com/siteboon/claudecodeui/commit/50e097d4ac498aa9f1803ef3564843721833dc19))

## [1.19.1](https://github.com/siteboon/claudecodeui/compare/v1.19.0...v1.19.1) (2026-02-23)

### Bug Fixes

* add prepublishOnly script to build before publishing ([82efac4](https://github.com/siteboon/claudecodeui/commit/82efac4704cab11ed8d1a05fe84f41312140b223))

## [1.19.0](https://github.com/siteboon/claudecodeui/compare/v1.18.2...v1.19.0) (2026-02-23)

### New Features

* add HOST environment variable for configurable bind address ([#360](https://github.com/siteboon/claudecodeui/issues/360)) ([cccd915](https://github.com/siteboon/claudecodeui/commit/cccd915c336192216b6e6f68e2b5f3ece0ccf966))
* subagent tool grouping ([#398](https://github.com/siteboon/claudecodeui/issues/398)) ([0207a1f](https://github.com/siteboon/claudecodeui/commit/0207a1f3a3c87f1c6c1aee8213be999b23289386))

### Bug Fixes

* **macos:** fix node-pty posix_spawnp error with postinstall script ([#347](https://github.com/siteboon/claudecodeui/issues/347)) ([38a593c](https://github.com/siteboon/claudecodeui/commit/38a593c97fdb2bb7f051e09e8e99c16035448655)), closes [#284](https://github.com/siteboon/claudecodeui/issues/284)
* slash commands with arguments bypass command execution ([#392](https://github.com/siteboon/claudecodeui/issues/392)) ([597e9c5](https://github.com/siteboon/claudecodeui/commit/597e9c54b76e7c6cd1947299c668c78d24019cab))

### Refactoring

* **releases:** Create a contributing guide and proper release notes using a release-it plugin ([fc369d0](https://github.com/siteboon/claudecodeui/commit/fc369d047e13cba9443fe36c0b6bb2ce3beaf61c))

### Maintenance

* update @anthropic-ai/claude-agent-sdk to version 0.1.77 in package-lock.json ([#410](https://github.com/siteboon/claudecodeui/issues/410)) ([7ccbc8d](https://github.com/siteboon/claudecodeui/commit/7ccbc8d92d440e18c157b656c9ea2635044a64f6))
