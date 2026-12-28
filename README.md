# Grande Ourse

Réserver un train de nuit au départ de Paris, de la carte au billet : une application de démonstration où chaque geste déclenche une scène dessinée.

La compagnie est fictive. Les villes sont réelles, les horaires et les prix sont inventés. Rien n'est vendu, le paiement est simulé, aucune carte n'est demandée.

## Le parcours

La carte de l'Europe, la ville qui se lève à l'horizon, le quai et la date, la voiture vue de dessus et ses places, la cabine et ses options, le billet à tirer dans le composteur, puis la nuit à la fenêtre du train. Deux pages à côté : « Mes billets » et « Le carnet », où chaque nuit réservée allume une étoile de la Grande Ourse.

## Lancer

Il faut Node.js et, pour le téléphone, l'application Expo Go (SDK 58).

```sh
npm install
npm start            # puis scanner le code avec Expo Go
npm run web          # dans un navigateur, en développement
npm run export:web   # le site prêt à publier, dans dist/
```

`dist/` est une application à page unique : l'hébergeur doit rendre `index.html` pour toute adresse inconnue. Sur un écran large, l'application s'y présente dans un téléphone dessiné ; sur un téléphone, elle occupe tout l'écran.

`vercel.json` règle la publication sur Vercel : la commande d'export, le renvoi de toute adresse vers `index.html`, et la consigne de ne pas indexer. La compagnie est fictive, le site demande donc aux moteurs de recherche de ne pas le référencer (balise dans `public/index.html`, en-tête dans `vercel.json`) ; retirer les deux pour le rouvrir.

Chaque étape s'ouvre par son adresse, avec ce qui a été choisi avant elle :

```
/?etape=voiture&ville=vienne&nuit=2027-01-08&voyageurs=2&confort=couchette
/?etape=compostage&ville=rome&confort=siege&options=velo
/billets
/carnet
```

## Comment c'est construit

Expo et Expo Router, React Native Skia pour le dessin, Reanimated et Gesture Handler pour le mouvement, Zustand pour l'état. Pas de 3D ni d'images toutes faites : les décors sont tracés par le code.

- `src/scenes/` : une scène par étape. Elle reçoit son avancement d'entrée et de sortie et ne connaît pas ses voisines.
- `src/scenes/Scenographe.tsx` : le chef de scène. Une seule valeur dit où l'on est dans le parcours ; revenir, c'est la faire reculer.
- `src/dessin/` : les villes, le train, la voiture, la gare et le paysage.
- `src/domaine/` : le métier (calendrier, prix, places libres, lune, billets, étoiles), sans React, testé avec Vitest.
- `src/etat/` : la réservation en cours, et les billets, seule chose enregistrée sur l'appareil. Aucun appel à un service extérieur.
- `src/web/` : le téléphone dessiné et le texte qui l'accompagne dans un navigateur.

Ce que chaque scène doit faire est décrit dans [docs/experience.md](docs/experience.md), les règles d'écriture dans [docs/regles-techniques.md](docs/regles-techniques.md).

## Outils

```sh
npm test             # le métier et les mises en page
npm run types
npm run lint
npm run appareil     # piloter un appareil Android virtuel : captures, films, journal
VILLE=rome npm run ville   # dessiner une ville dans .expo/rendu/rome.png, sans téléphone
npm run icones       # redessiner les icônes de l'application dans assets/
```

`npm run appareil` demande le SDK Android et un appareil virtuel ; les commandes sont décrites en tête de `scripts/appareil.mjs`. `npm run appareil taille 390 844` donne à l'écran les dimensions d'un autre téléphone.

## Limites connues

- Pensée pour un téléphone tenu droit, de 320 à 430 points de large. Pas de mise en page pour tablette.
- Sur le web, le moteur de dessin pèse environ 8 Mo avant compression : la première ouverture prend un moment.
- Sur le web, les étapes de la réservation ne sont pas des pages : le bouton « précédent » du navigateur quitte le parcours, c'est la flèche de l'application qui recule. La carte ne se parcourt pas au clavier.
- « Mes billets » montre les sept derniers billets.
