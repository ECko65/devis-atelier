# Retours de Gérard (testeur fictif)
Le plus récent en haut. Types : **bloquant** · **ralentit** · **mal lisible**.

## Tours 2 à 6 – v1.0.1 → v1.0.5 (2026-12-20/21, nuit)
Captures : `tests/captures/v2/` à `v6/`. Les 8 passages (4 scénarios × clair/sombre) sont justes à chaque tour, au centime.

- Tour 2 (v1.0.1) – corrigé : textes à 13 px minimum, voiture moins haute (on la voit en entier avec le total), plus de saut de page en touchant une pièce, « Opération » et tailles de bosse sur des colonnes égales, « Rétro » ne dépasse plus.
  Gérard : **ralentit**, le message vert « Porte AVD ajouté… » est énorme et couvre les portes 3 secondes : je touche dessus et rien ne se passe. (Et « ajouté » pour une porte, ça sonne faux.)
- Tour 3 (v1.0.2) – corrigé : message court (« ✓ Ajouté : Porte AVD »), qui laisse passer le doigt.
  Gérard : **ralentit**, les portes sur le dessin sont étroites (39 px), je touche parfois le bas de caisse à côté.
- Tour 4 (v1.0.3) – corrigé : côtés de la voiture élargis (portes ≈ 44 px).
  Gérard : **mal lisible**, quand j'ouvre « Exporter », le vieux message « Ajouté : Aile ARD » reste par-dessus les boutons.
- Tour 5 (v1.0.4) – corrigé : les messages se ferment quand une fenêtre s'ouvre. Mise à jour testée : bandeau « Nouvelle version disponible – Mettre à jour », le devis en cours est gardé.
  Gérard : « Refusé » tout seul sur sa ligne dans Statut, ça fait bizarre.
- Tour 6 (v1.0.5) – statuts sur 2 colonnes. **Plus aucun point bloquant ni ralentissant relevé.**

Ce qui reste à surveiller (pas bloquant pour Gérard) :
- Le mot « Rétro » sur la voiture est petit (cases étroites) ; les pilules en dessous font le relais.
- La saisie au clavier (nom du client, pièces) reste la partie lente avec des gants : c'est normal, tout le reste se fait aux boutons.
- Gérard n'a testé que dans Chromium en émulation iPhone : à revérifier sur un vrai iPhone (Safari), surtout le copier-coller et « Partager ».

## Tour 1 – v1.0.0 (2026-12-20, nuit)
Émulation iPhone 13 (Chromium : le WebKit de Playwright plante sur ce Mac), clair et sombre. Captures : `tests/captures/v1/`.

Résultats chiffrés :
- S1 porte AVD réparation moyen + 2 bosses moyennes : **5 touchers** après « Nouveau devis », ~2 s en automatique. Total 777,60 € = prototype avec les mêmes taux. ✅
- S2 pare-chocs AV échange + pièce 250 € + 2 forfaits + remise 10 % : 667,44 € (attendu 667,44 €). ✅
- S3 export A → import B (B a d'autres taux) : 978,98 € des deux côtés. Doublon : « Garder les deux » crée 2026-001-GR-B. ✅
- S4 mode avion : l'appli s'ouvre, le devis créé hors ligne est retrouvé après rechargement, polices OK. ✅

Ce que dit Gérard :
- **Bloquant** (trouvé avant ce tour, déjà corrigé) : au tout premier lancement, l'écran se rechargeait tout seul pendant que je tapais mes initiales. J'ai dû recommencer.
- **Ralentit** : la voiture prend tout l'écran. Quand je touche la porte, la page saute vers le bas, je ne vois plus la voiture et je dois remonter pour toucher une autre pièce.
- **Ralentit** : dans « Opération », « Peinture seule » part à la ligne : 3 boutons de tailles différentes, je dois chercher.
- **Ralentit** : tailles de bosse : « Très grande » tout seul sur une 2e ligne, sur 3 lignes de texte.
- **Mal lisible** : les petits titres au-dessus des champs (NOM, VÉHICULE, IMMAT…), le n° de devis, « Brouillon », « Total TTC » : trop petits (11–12 px) sans mes lunettes.
- **Mal lisible** : sur la voiture, « RÉTRO » dépasse de sa case des deux côtés.
- Bien : le total en bas, toujours visible et gros. Les gros boutons − / +. Le récap clair. L'import avec aperçu avant d'ajouter me rassure.

## Tours 8 et 9 – v1.0.7 (réparer ou changer, partage des réglages)
- Tour 8 : tout passe, mais Gérard grogne. Les 4 gros boutons « type de véhicule » en haut repoussent la voiture : il doit faire défiler avant de toucher une porte. Dans le conseil d'échange, les prix sont en rouge : « on dirait que c'est une erreur ». Le message « ✓ Ajouté » cache un instant « Passer en échange ».
- Corrigé : une seule ligne « Véhicule : Compacte › » qui ouvre une petite feuille avec des exemples de modèles ; prix du conseil en couleur normale ; le message « Ajouté » disparaît dès qu'il touche le niveau de dégât.
- Tour 9 : 10 parcours sur 10 bons (clair et sombre), 0 problème. Gérard : « Là c'est clair : il me dit combien coûte chaque option et c'est moi qui choisis. »

