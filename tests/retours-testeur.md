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


## Avis UX/UI de Gérard – v1.0.7 (21/12, sans chercher de bugs)
Mesures sur l'appli en ligne, iPhone 13 simulé (écran utile 390 × 664 px).

**Ce qu'il aime**
- « Ça fait sérieux, ça fait garage. » Le noir, le beige, le laiton : propre, pas gadget. Le sombre est agréable en atelier.
- Gros boutons partout (44 à 56 px), rien de minuscule à viser. Les pilules à cocher se lisent bien.
- Le total toujours visible en bas : « je sais où j'en suis sans chercher ».
- Toucher la porte sur le dessin pour l'ajouter : il a compris tout seul.

**Ce qui le gêne, du plus gênant au moins gênant**
1. **Trop de défilement sur Carrosserie.** Avec un seul élément, la page fait 2 400 px, soit 3,6 écrans. Quand il touche la porte, la carte à régler est 1,9 écran plus bas : il voit « ✓ Ajouté » mais pas la carte. La liste des 17 pilules sous la voiture fait doublon avec le dessin et rallonge tout.
2. **Onglet Devis à l'envers.** En haut, « Taux et tarifs », qu'il ne touche presque jamais ; tout en bas, « Copier » et « Partager », qu'il utilise à chaque devis. Il doit faire défiler 2,5 écrans pour envoyer le devis au client.
3. **Peu de place utile.** L'en-tête, les onglets et la barre du total prennent environ 40 % de l'écran (664 px). Sur un petit iPhone, ça devient serré.
4. **Bords serrés.** Les cartes sont à 10 px du bord de l'écran, les pilules aussi. Le texte dans les cartes est à 22 px, ce qui va, mais l'ensemble paraît collé au bord. La norme iPhone tourne autour de 16 px.
5. **Petits libellés gris.** « T1 dépose / repose », « TAILLE », « OPÉRATION » sont en 13 px gris. Avec ses lunettes ça passe, sans elles non.
6. **Les messages « ✓ Ajouté » traînent.** Le message reste quand il change d'onglet (vu sur DSP) et couvre le bas de l'écran.
7. **Le chiffre du stepper.** Le « 2 » souligné en pointillés se touche pour taper une valeur : il ne l'a pas deviné.
8. **Le charabia de l'export.** Le long code `VZDEVIS1:…` lui fait peur (« j'ai cassé quelque chose ? »). Il n'a besoin que du bouton « Envoyer ».
9. **Détails.** Le champ « Pièce » coupe le texte (« Pare-chocs AV neu… »). Sur DSP, « Emplacement » s'affiche en 2 + 1 boutons alors qu'ailleurs tout est bien aligné. Le bouton « Devis → » du bas ne sert à rien quand on est déjà sur l'onglet Devis.

**Son verdict** : « C'est beau et ça calcule juste, mais je scrolle trop. Si la carte de la porte s'ouvrait juste sous la voiture et si “Envoyer au client” était en haut de l'onglet Devis, je l'utiliserais tous les jours. »

## Tour 10 – v1.0.8 (corrections de l'avis UX)
- Carrosserie : la carte de l'élément touché s'affiche juste sous la voiture et l'écran y descend tout seul ; la liste des 17 boutons est repliée dans « Choisir dans une liste ».
- Onglet Devis : Client, puis « Envoyer au client » et « Copier le récap », puis le récap, le statut, « Envoyer à un autre téléphone », et « Taux et tarifs » tout en bas. Sur cet onglet, le bouton du bas devient « Envoyer ↗ ».
- Marges de 16 px, petits titres en 14 px, barre du bas plus fine (74 px), plus de message « Ajouté » qui traîne.
- « Heures · touche le chiffre pour le taper ». Export : seulement « Envoyer », le code est caché sous « Voir le texte envoyé ». Champ Pièce plus large, emplacements DSP sur 3 colonnes égales.
- Résultat : 10 parcours sur 10 bons, clair et sombre, 0 problème. Gérard : « Là je touche la porte, je règle, j'envoie. Je ne cherche plus. »

## Tour 11 – v1.0.9 (accueil et haut d'écran, demandé par Corentin)
- Sur son iPhone, l'en-tête collait sous l'heure et se mélangeait au fondu de la barre d'état : 10 px d'air en plus sous la zone de l'heure.
- Accueil : 4 cases Brouillons / Envoyés / Acceptés / Refusés (touchables pour filtrer la liste, retouchables pour tout revoir), puis « En décembre : N devis · X € acceptés ». Sans aucun devis : un guide « Ton premier devis » en 4 étapes.
- Gérard : « Je vois tout de suite ce qui reste à envoyer. » 10 parcours sur 10, 0 problème. Non testé : le rendu réel sous l'encoche de l'iPhone (l'émulateur n'a pas de zone d'encoche).

## Tour 12 – v1.0.10 (bords de l'écran, demandé par Corentin)
- Le bandeau du haut monte maintenant jusqu'au bord de l'écran, derrière l'heure, sur une bande sombre texturée fixe : plus de flou sur le haut du bandeau, ni sur les onglets quand on fait défiler.
- La barre du total et « Nouveau devis » sont collées en bas de l'écran (coins arrondis seulement en haut), sans vide sous elles.
- Menu ☰ et flèche retour redessinés : traits plus épais, bien centrés, rond de 48 px.
- Vérifié en simulant un iPhone à encoche (zone du haut 47 px, barre du bas 34 px), clair et sombre. Gérard : 10 parcours sur 10, 0 problème.

## Tour 13 – v1.0.11 (sélection multiple et animations, demandé par Corentin)
- Toucher un élément sur la voiture ne fait plus descendre l'écran : on en touche plusieurs d'affilée (vérifié : défilement 0 après 3 éléments), puis on règle les détails dans les cartes en dessous. L'élément touché se remplit en noir avec une animation douce ; plus de message qui cache l'arrière de la voiture. Toucher un élément déjà choisi ouvre sa carte.
- Animations lentes et fluides (0,35 à 0,55 s, courbe douce) : fenêtres du bas qui montent et redescendent, cartes qui se déplient, fondu entre les écrans et les onglets (la barre du total reste en place), total qui glisse vers sa nouvelle valeur, boutons qui s'enfoncent légèrement, interrupteurs plus doux. Coupées si le téléphone demande « réduire les animations ».
- 10 parcours sur 10, 0 problème.

## Tour 14 – v1.0.12 (haut et bas d'écran sur le vrai iPhone 13 de Corentin)
- Capture de Corentin : sous l'heure, l'iPhone ajoute son propre fondu, qu'on ne peut pas couper, et il délavait le bandeau pleine largeur. En bas, une bande claire restait sous la barre noire (le vrai iPhone n'agit pas comme le simulateur).
- Correction : bandeau en bloc arrondi (comme avant), placé 18 px sous la zone de l'heure, donc le fondu ne tombe que sur le fond. Une bande couleur fond fixe sous l'heure masque ce qui défile dessous. Le fond de la page est noir derrière la barre du bas, et la barre se prolonge vers le bas : plus de bande claire. « GARAGE VILLAGOMEZ » tient sur une ligne.
- Simulation iPhone à encoche avec fondu, en clair et en sombre : bon. Gérard : 10 parcours sur 10, 0 problème. À confirmer sur le vrai téléphone.

## Tour 15 – v1.0.13 (prix moyens des pièces)
- Les 44 prix de `donnees/prix-pieces.md` (prix publics constructeur, pièce neuve nue, € HT) sont les valeurs par défaut. Rétro = « coque seule ». Les devis et réglages déjà enregistrés avec des cases vides reprennent ces prix tout seuls.
- Conseil d'échange avec une réparation lourde, au taux par défaut de 60 €/h et au seuil de 80 % : il apparaît pour les ailes AV, les rétros et les bas de caisse, ainsi que pour le pare-chocs AR d'un utilitaire. Il n'apparaît pas pour les portes, le capot, le hayon, les ailes AR, le pavillon ni le pare-chocs AV. Exemple : une porte AV de citadine coûte 690 € à réparer contre 1 250 € à changer (pièce à 800 €).
- 10 parcours sur 10, 0 problème.

## Tour 16 – v1.0.14 (le beige remplace le jaune moutarde, demandé par Corentin)
- Sur fond noir et en mode sombre : numéros, montants et filets en beige #EAE1CF. Sur fond clair, le beige est illisible en texte : montants en noir, et beige en fond (pastille du numéro de devis, encadré « Échange conseillé »).
- Trouvé et corrigé avant publication : texte invisible sur « Passer en échange » en mode sombre ; numéro de devis trop petit (12 px, remis à 13).
- 10 parcours sur 10, 0 problème.

## Tour 17 – v1.0.15 (heures ajustées sur des temps d'expertise)
- Porte en échange : dépose/repose 3 h au lieu de 1,5 h (dégarnir et regarnir compris). Dépose ajoutée aussi en réparation (0,5 à 1 h). Peinture un peu réduite sur portes et ailes AR. Pare-chocs, rétros et échange de bas de caisse ajustés.
- Les totaux attendus des parcours ont été recalculés à la main (741,60 € et 712,80 €). L'écart signalé avec le prototype est normal : ses heures ne servent plus de référence.
- 10 parcours sur 10, aucun problème bloquant.

## Tour 18 – v1.0.16
- « Garage Villagomez » et le numéro de devis sont un peu plus gras dans le bandeau, accordés au cadre du logo. 10 parcours sur 10, aucun problème bloquant.

## Tour 19 – v1.0.17
- Porte en échange : dépose/repose ramenée à 1,5 h (usage du métier). Les autres heures de la v1.0.15 sont gardées. 10 parcours sur 10, aucun problème bloquant.
