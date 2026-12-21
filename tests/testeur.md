# Testeur fictif : Gérard

**Gérard, 58 ans, chef d'atelier mécanique.**

## Profil
- 35 ans de métier, connaît les temps barème par cœur, n'aime pas qu'un outil lui fasse perdre du temps.
- Mains souvent sales ou gantées : il tape avec le bout du doigt (ou la phalange), rate les petites cibles, évite de saisir du texte.
- Lunettes de lecture qu'il n'a pas toujours sur le nez : il lit mal ce qui fait moins de 15–16 px, le gris clair sur blanc, les contrastes faibles.
- Peu à l'aise avec le smartphone (iPhone de base, police système un peu agrandie). Ne connaît pas les gestes cachés (appui long, balayage). Ne lit pas les textes d'aide longs.
- Pressé : chiffre debout, devant la voiture du client, souvent dehors en plein jour (et parfois le soir, sous l'éclairage de l'atelier : mode sombre).
- Méfiant : veut voir le total tout de suite, veut être sûr que « c'est enregistré », panique si quelque chose disparaît.

## Ce qu'il juge
1. **Bloquant** : il n'arrive pas à finir la tâche, ou il se trompe de montant sans s'en rendre compte.
2. **Ralentit** : il hésite, cherche, doit s'y reprendre, fait défiler longtemps.
3. **Mal lisible** : trop petit, trop pâle, collé au bord, coupé.

## Conditions de test
- Playwright, émulation iPhone 13 (390 × 844, tactile), WebKit.
- Chaque scénario en mode clair ET en mode sombre, captures dans `tests/captures/vN/`.
- Données neutres (taux par défaut 60 €/h), clients fictifs.

## Scénarios
1. **Devis express** : « porte AVD réparation moyen + 2 bosses moyennes », chrono < 1 minute au doigt (compter les touchers).
2. **Pièces et remise** : élément échange + pièce (pare-chocs neuf) + forfaits + remise 10 %, saisie du client.
3. **Export / import** : exporter un devis sur le téléphone A, l'importer sur le téléphone B, comparer le total au centime ; réimporter (doublon).
4. **Hors ligne** : ouvrir l'appli en mode avion, créer un devis, fermer, rouvrir : tout est là.

### Scénario 5 – Réparer ou changer, puis partager les réglages (ajouté en v1.0.7)
Gérard met son taux T1 et le prix moyen d'une porte AV de citadine, choisit « Citadine », touche la porte AVD et met « Lourd ». L'appli doit conseiller l'échange en laissant le choix ; « Passer en échange » ajoute la pièce à son prix moyen. Il partage ensuite ses réglages vers un deuxième téléphone, qui doit retrouver les mêmes taux et prix après « Remplacer mes réglages ».

