# Grande Ourse : l'expérience

Application de démonstration : réserver un train de nuit au départ de Paris. La compagnie est fictive, les villes sont réelles, les horaires et les prix sont inventés, le paiement est simulé.

## Ce que la démonstration doit prouver

Un visiteur qui ne connaît rien au développement doit se dire, en moins de dix secondes : « je ne savais pas qu'une application pouvait faire ça ».

Trois règles en découlent, et elles priment sur tout le reste :

1. **Chaque geste déclenche une réaction visible et dessinée.** Un toucher, un choix ou un glissement fait bouger la scène : la caméra voyage, un décor se lève, un objet arrive. Une réaction qu'il faut chercher du regard ne compte pas.
2. **Rien à apprendre.** Les commandes sont celles de toute application : des boutons, des cartes à faire défiler, des choses à toucher. Le spectacle est dans ce que la scène répond, pas dans une navigation à deviner.
3. **Fluide sur un vrai téléphone.** Une scène superbe qui saccade est un échec. On retire un effet plutôt que de livrer une saccade.

Pas de 3D. Tout est dessiné en 2D par le code.

## Le fil

Le réseau de la compagnie compte sept destinations, comme la Grande Ourse compte sept étoiles : la carte du réseau est une constellation, chaque ville est une étoile, chaque nuit voyagée en allume une dans le carnet du voyageur.

Le parcours est un seul plan-séquence, de la carte au billet :

| Étape | Ce qu'on fait | Ce que la scène répond |
| --- | --- | --- |
| Ouverture | rien | sept étoiles s'allument, se relient, puis glissent chacune vers sa ville pendant que l'Europe apparaît |
| 1. La carte | on fait défiler les destinations | la caméra vole de ville en ville le long des lignes |
| 2. La destination | on touche une ville | la caméra plonge, la ville se lève à l'horizon, ses fenêtres s'allument |
| 3. La nuit | on choisit la date et les voyageurs | le tableau des départs claque, la lune change, des voyageurs arrivent sur le quai |
| 4. La voiture | on choisit sa place | le train entre en gare, la voiture s'ouvre vue de dessus, la caméra zoome sur la place |
| 5. La cabine | on ajoute des options | chaque option arrive dans la cabine : plateau, vélo, chien, valise |
| 6. Le compostage | on glisse le billet dans le composteur | la machine claque, le billet est poinçonné et tamponné |
| 7. Le voyage | on fait glisser l'heure | le paysage défile à la fenêtre, la nuit passe, le jour se lève sur la ville d'arrivée |

Deux pages annexes : **Mes billets** et **Le carnet** (les sept étoiles).

## Direction artistique

- **Couleurs** : nuit `#0B1026`, indigo `#1B2A5C`, prune du crépuscule `#3A2A55`, rose de l'aube `#F2A7A0`, or des lampes `#F6C65B` (fenêtres, étoiles, lignes), crème du papier `#F7EFDD` (billets, texte), bleu acier `#8FA3D9` (texte secondaire), rouge signal `#E4572E` (rare : tampon, composteur).
- **Dessin** : silhouettes à plat en deux ou trois tons, petites lumières chaudes, traits d'or fins pour le réseau. Les halos sont des dégradés, pas des flous.
- **Lettres** : une sérif de caractère pour les noms de villes et les titres, une linéale simple pour l'interface, une chasse fixe pour ce qui est imprimé (billet, tableau des départs). Trois familles, pas une de plus.
- **Ton des textes** : court, concret, en français. On s'adresse au voyageur.

## Les scènes, une par une

Pour chaque scène : ce qui est à l'écran, ce que chaque geste déclenche, et l'ampleur minimale du mouvement. Les durées sont des ordres de grandeur ; l'ampleur, elle, est un plancher.

### Ouverture

- Ciel de nuit. Sept étoiles s'allument l'une après l'autre (80 ms d'écart) dans la forme de la Grande Ourse, des traits d'or les relient.
- Les sept étoiles glissent ensuite, chacune vers la position de sa ville, pendant que le contour de l'Europe monte du noir et que les lignes du réseau se tracent depuis Paris.
- Le titre « Grande Ourse » et « trains de nuit » s'installent, puis laissent la place à la carte.
- 2,5 s au plus, un toucher la saute, elle ne se joue qu'au lancement.

### 1. La carte

- **À l'écran** : l'Europe de nuit (terres un ton au-dessus de la mer, vrai contour), Paris en lanterne, sept villes en étoiles qui palpitent, les lignes en or. De petits trains lumineux parcourent les lignes en continu. En bas, un rang de cartes, une par destination (ville, durée de la nuit, « dès 59 € »). En haut, le nom de la compagnie et l'accès à « Mes billets ».
- **Faire défiler les cartes** : la caméra vole vers la ville de la carte au centre, en suivant le doigt (elle ne saute pas à la fin du geste). La ligne de cette ville s'illumine, son étoile grossit, un train la parcourt. Entre deux villes, la caméra se déplace d'au moins un tiers de la largeur de l'écran.
- **Toucher une étoile** : même effet que d'amener sa carte au centre.
- **Toucher la carte centrale** : passage à la destination.

### 2. La destination

- **Passage** : la caméra plonge sur la ville (grossissement d'au moins ×5, 900 ms) ; la carte s'assombrit ; une ligne d'horizon apparaît ; la ville se lève en trois plans décalés (lointain, milieu, premier plan) avec un léger rebond ; ses fenêtres s'allument une à une ; la lune monte.
- **À l'écran** : la silhouette reconnaissable de la ville (deux ou trois monuments par ville), son nom en très grand, lettre après lettre ; « Paris 19 h 52 → Vienne 9 h 32 · 13 h 40 de nuit » ; la ligne et ses arrêts qui s'allument en chaîne ; trois vignettes « à l'arrivée ».
- **Glisser le doigt sur la ville** : les trois plans se décalent (parallaxe nette : le premier plan bouge trois fois plus que le lointain).
- **Faire monter la fiche** : le décor recule, les étoiles filent, les vignettes arrivent en cascade.
- **Bouton « Choisir ma nuit »** : passage à la nuit. **Retour** : la ville redescend, la caméra remonte sur la carte.

### 3. La nuit

- **Passage** : la ville s'efface vers la gauche comme un décor de théâtre ; le quai de départ entre : marquise de gare, grande horloge, lampadaires, ciel de fin d'après-midi.
- **Le tableau des départs** : un tableau à palettes en haut de l'écran. À l'arrivée, il claque lettre par lettre jusqu'à « VIENNE · 19:52 · VOIE 7 ». Chaque changement de date ou de nombre de voyageurs fait claquer les palettes concernées.
- **La réglette des dates** (quatorze nuits à venir) : on la fait glisser. La lune du ciel prend la phase réelle de la nuit choisie et se déplace ; le prix change sur le tableau ; les nuits de vendredi et samedi coûtent plus cher.
- **Les voyageurs** (1 à 4) : chaque « + » fait entrer une silhouette depuis la gauche, qui marche jusqu'à sa place sur le quai et pose sa valise (quatre silhouettes différentes) ; chaque « − » en fait repartir une.
- **Bouton « Monter à bord »** : le jour tombe en une seconde et demie (le ciel passe au crépuscule puis à la nuit, les étoiles sortent, les lampadaires s'allument un à un, les aiguilles de l'horloge filent jusqu'à l'heure du départ), puis passage à la voiture.

### 4. La voiture

- **Passage** : le train entre en gare par la droite, locomotive puis voitures, freine et s'arrête avec un léger tangage (1,4 s). Le toit de la voiture s'ouvre : on la voit maintenant de dessus, en coupe.
- **Le confort** : trois choix, « Siège », « Couchette », « Cabine privée », chacun dans sa voiture. Changer de confort fait défiler le train sous la caméra jusqu'à la bonne voiture (déplacement d'une voiture entière, bien visible).
- **Le plan** : les compartiments vus de dessus, les places libres cerclées d'or, les places prises grisées avec un dormeur.
- **Toucher une place libre** : la caméra zoome sur son compartiment (au moins ×2,5, 600 ms) ; la place s'éclaire ; la couette se déroule, l'oreiller se gonfle, la liseuse s'allume. Le libellé s'écrit : « Voiture 14 · Couchette 23 · en bas ». Avec plusieurs voyageurs, on choisit autant de places ; la caméra recadre pour les montrer toutes.
- **Toucher une place choisie** : elle se libère, la couette se replie.
- **Bouton « Préparer ma nuit »** : passage à la cabine.

### 5. La cabine

- **À l'écran** : on reste zoomé sur le compartiment choisi. En bas, les options : petit-déjeuner, kit nuit, vélo, animal, grand bagage, chacune avec son prix.
- **Activer une option** fait arriver son objet dans le dessin :
  - petit-déjeuner : un plateau glisse sur la tablette, la tasse fume ;
  - kit nuit : un masque et des bouchons tombent sur l'oreiller et rebondissent ;
  - vélo : la caméra file au bout de la voiture, un vélo se suspend au râtelier, la caméra revient ;
  - animal : un chien se couche dans un panier au pied de la couchette, sa queue bat ;
  - grand bagage : une valise glisse sous la couchette.
- **Désactiver** : l'objet repart.
- **Le prix** : un compteur à chiffres roulants, qui tourne à chaque changement.
- **Bouton « Composter mon billet · 127 € »** : passage au compostage.

### 6. Le compostage

- **Passage** : la cabine descend hors champ ; un billet crème s'imprime par le haut, ligne après ligne (trajet, date, voiture et place, options, total).
- **Le geste** : sous le billet, la fente d'un composteur rouge. On tire le billet vers le bas jusque dans la fente ; il suit le doigt ; lâché trop tôt, il remonte.
- **Dans la fente** : la machine claque et tremble, un trou de poinçon et un tampon dateur apparaissent sur le billet, des confettis de papier s'envolent, le téléphone vibre. Le billet ressort validé, avec son code à scanner.
- Mention visible : « Paiement simulé : démonstration, aucune carte demandée ».
- **Bouton « Suivre mon train »** : passage au voyage. Le billet est rangé dans « Mes billets ».

### 7. Le voyage

- **À l'écran** : en haut, la fenêtre du train et son cadre ; dedans, le paysage défile sur trois plans (poteaux proches, arbres, collines et lumières lointaines). En dessous, la ligne avec ses arrêts et un petit train. En bas, une réglette de l'heure, du départ à l'arrivée.
- **Faire glisser l'heure** : le train avance sur la ligne, le paysage défile à la vitesse du doigt, le ciel passe du crépuscule à la nuit noire (étoiles, lune) puis à l'aube ; les arrêts s'allument quand on les dépasse, leur nom s'affiche.
- **Au bout** : le jour se lève, la silhouette de la ville d'arrivée entre dans la fenêtre aux couleurs du matin, « Bonjour Vienne ».
- Sans toucher, le voyage se joue seul, lentement.

### Mes billets

- Les billets empilés ; en toucher un le sort de la pile et le retourne (recto : le trajet et le code ; verso : le détail). On peut l'incliner du doigt : un reflet le parcourt.
- Un billet à venir propose « Suivre mon train ».

### Le carnet

- La Grande Ourse sur fond de nuit. Chaque nuit voyagée allume une étoile et écrit le nom de la ville à côté. La démonstration commence avec trois étoiles allumées.
- Après une réservation, la nouvelle étoile s'allume sous les yeux du voyageur. Sept étoiles : « une nuit offerte ».
- En bas : « À propos » (compagnie fictive, démonstration, rien n'est vendu).

## Données

Sept destinations au départ de Paris. Horaires et prix inventés, plausibles :

| Ville | Départ | Arrivée | Durée | Siège dès | Couchette dès | Cabine dès |
| --- | --- | --- | --- | --- | --- | --- |
| Vienne | 19 h 52 | 9 h 32 | 13 h 40 | 59 € | 89 € | 169 € |
| Berlin | 20 h 18 | 8 h 26 | 12 h 08 | 55 € | 85 € | 159 € |
| Venise | 19 h 24 | 9 h 05 | 13 h 41 | 65 € | 95 € | 179 € |
| Rome | 18 h 46 | 10 h 12 | 15 h 26 | 75 € | 109 € | 199 € |
| Barcelone | 21 h 08 | 8 h 40 | 11 h 32 | 49 € | 79 € | 149 € |
| Copenhague | 18 h 30 | 9 h 48 | 15 h 18 | 69 € | 99 € | 189 € |
| Prague | 19 h 05 | 8 h 55 | 13 h 50 | 59 € | 89 € | 169 € |

- Trois ou quatre arrêts plausibles par ligne.
- Vendredi et samedi : + 20 %. Options : petit-déjeuner 9 €, kit nuit 6 €, vélo 15 €, animal 20 €, grand bagage 12 €.
- Aucun nom ni logo de compagnie réelle. Aucun avis, aucune note, aucun chiffre de fréquentation.

## Sur le web

La même application, exportée pour le navigateur. Sur un écran large, elle se présente dans un cadre de téléphone, avec à côté un court texte : ce qu'est cette démonstration, et trois gestes à essayer.
