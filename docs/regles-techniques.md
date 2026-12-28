# Règles techniques

Ces règles viennent d'échecs réels : une application qui marchait dans un navigateur et pas sur un téléphone. Elles ne se discutent pas en cours de route ; si l'une gêne, on le dit et on la change ici d'abord.

## 1. On regarde l'application là où elle tourne

La cible est **Expo Go, en mode développement, sur un téléphone**. Un navigateur ne montre ni les fils d'exécution du téléphone, ni sa mise en page, ni ses gestes.

- Toute scène se regarde sur l'appareil Android virtuel, avec `npm run appareil` (voir `scripts/appareil.mjs`) : capture, film du geste, planche d'images, journal, statistiques d'images.
- Une scène n'est pas finie tant que, sur l'appareil virtuel :
  - le journal rend **zéro erreur et zéro avertissement** (`npm run appareil journal`) ;
  - la planche du film montre la réaction attendue, à l'ampleur demandée par `docs/experience.md` ;
  - la première image qui bouge arrive dans les 100 ms après le toucher (trois images d'un film à 30 images par seconde), et aucune image ne reste figée plus de 100 ms pendant un passage.
- La version web se vérifie ensuite, par l'export (`npm run export:web`) : c'est une deuxième cible, pas un raccourci.
- L'iPhone ne peut pas être simulé sur cette machine. La section 5 liste ce qu'on s'interdit pour ne pas le découvrir trop tard.

## 2. Le mouvement vit dans le fil d'affichage

- Une animation est une valeur partagée (`useSharedValue`) qui pilote des propriétés du dessin ou des styles animés. Pendant qu'une chose bouge, **aucun `setState`, aucun rendu React**.
- L'état React ne change qu'à des moments discrets : changement d'étape, choix d'une ville, d'une place, d'une option.
- Une scène lourde se monte en quelques temps prévus d'avance pendant son entrée (`useMontage`, dans `src/scenes/commun`) : c'est la seule exception. Chaque temps tombe pendant qu'autre chose bouge déjà à l'écran, jamais en réponse à un doigt qui glisse.
- Du fil d'affichage vers React : `scheduleOnRN` (de `react-native-worklets`). De React vers le fil d'affichage : écrire dans une valeur partagée.

## 3. Ce qu'une fonction du fil d'affichage a le droit de capturer

Une fonction exécutée dans le fil d'affichage (style animé, valeur dérivée, rappel de geste) reçoit une **copie figée** de tout objet ordinaire qu'elle capture. Modifier cet objet ensuite côté React ne change rien pour elle, et le téléphone le signale à chaque image.

Elle ne capture donc que :

- des valeurs partagées ;
- des nombres, chaînes et booléens ;
- des objets construits une fois et **jamais modifiés** ensuite (constantes de module, résultat d'un `useMemo`).

Interdits : un objet ordinaire qui sert de boîte à drapeaux entre React et les animations ; une référence (`useRef().current`) lue dans une telle fonction ; une variable nommée `global` (en développement, elle masque l'objet global dont ces fonctions ont besoin).

## 4. Dessin (React Native Skia 2.14)

- L'interface a changé depuis les versions 1 : **lire les types dans `node_modules/@shopify/react-native-skia/src`** avant d'écrire, ne pas se fier à sa mémoire. Un tracé est immuable : on le construit avec `Skia.PathBuilder` ou `Skia.Path.MakeFromSVGString`.
- Ce qui ne change pas de forme se construit **une fois** (constante de module ou `useMemo`) : contours, silhouettes, plans de voiture. Ce qui est lourd et fixe (la carte, une ville) s'enregistre dans une image ou un `Picture` hors écran, qu'on dessine ensuite d'un bloc. On anime des transformations, des opacités, des couleurs, le début et la fin d'un trait ; on ne reconstruit pas un tracé à chaque image.
- Les halos sont des dégradés radiaux. Un flou (`Blur`, `BlurMask`) ne couvre jamais une grande surface.
- La taille de la toile vient de la toile elle-même (`onSize` ou `useCanvasSize`), jamais de `useWindowDimensions` : sur Android, la hauteur de la fenêtre n'inclut pas la zone des boutons du système.
- Bornes par scène : 150 éléments animés au plus, 60 particules au plus. Les boucles d'ambiance s'arrêtent quand leur scène n'est pas à l'écran.
- Le texte courant reste en composants `Text` au-dessus de la toile. Le texte dessiné dans la toile est réservé à ce qui bouge avec le dessin.
- Une toile dont le dessin ne bouge pas passe par `ToileFixe` (`src/dessin`) : sans cela, il arrive qu'elle reste vide à son premier affichage sur un téléphone.
- Dans un navigateur, une toile arrête les clics, même réglée pour les laisser passer. Une toile posée au-dessus de boutons s'entoure d'une vue `pointerEvents="none"`.

## 5. Mise en page : ce qu'on s'interdit pour l'iPhone

- Chaque `Text` porte une hauteur de ligne explicite, d'au moins 1,25 fois le corps. Aucune hauteur fixe sur un conteneur de texte. Pas de `adjustsFontSizeToFit`.
- Un titre en sérif garde au moins 4 points de marge à gauche et à droite : sans elle, l'iPhone rogne les débords des lettres.
- Les zones du système (encoche, barre du bas) se lisent avec `useSafeAreaInsets`, partout, y compris pour ce qui est posé en position absolue.
- La mise en page tient de 320 à 430 points de large. Elle se vérifie sur l'appareil virtuel en 411 points, puis aux dimensions d'un iPhone (`npm run appareil taille 390 844`, puis `taille 375 667`), et sur le web en 320 et 390.
- Les libellés denses (tableau des départs, billet) plafonnent l'agrandissement des caractères avec `maxFontSizeMultiplier`.
- Une cible tactile fait au moins 44 points de côté.
- Un bouton ne vit jamais à l'intérieur d'un détecteur de glissement : un doigt qui dérive de quelques points annulerait l'appui. Un toucher simulé, parfaitement immobile, ne le montre pas.
- Un toucher porte une distance maximale (`maxDistance`) dès qu'un balayage peut commencer au même endroit.

## 6. Structure

- Expo Router. Le parcours de réservation tient sur **une seule adresse** ; ses étapes sont un état, pas des pages. « Mes billets » et « Le carnet » sont deux pages ordinaires.
- Une scène par fichier dans `src/scenes/`. Une scène reçoit ses valeurs partagées d'entrée et de sortie et ne connaît pas ses voisines. Un chef de scène (`src/scenes/Scenographe.tsx`) monte la scène courante et celle vers laquelle on passe, et rien d'autre.
- Le contrat d'une scène est dans `src/scenes/contrat.ts` :
  - `entree` va de 0 à 1 pendant qu'on arrive sur la scène, `sortie` de 0 à 1 pendant que la suivante arrive ; au retour, elles reculent. Les deux avancent à vitesse constante : la scène y applique ses propres courbes.
  - le fichier de la scène exporte aussi `PASSAGE` : la durée de son arrivée (`aller`) et de son départ en arrière (`retour`), en secondes. `src/scenes/registre.ts` relie étapes, scènes et durées.
  - `continuer` passe à l'étape suivante. C'est une fonction du fil d'affichage : un geste l'appelle directement, un bouton React écrit `scheduleOnUI(continuer)`. `revenir` est une fonction React ordinaire.
- Ce que le voyageur a choisi vit dans `src/etat/parcours.ts` (`useParcours`) : ville, nuit, voyageurs, confort, places, options, billet. Une scène lit ce dont elle a besoin par sélecteur (`useParcours((p) => p.voyageurs)`) et n'écrit que par les actions du magasin. `prixDe` rend le prix de la réservation en cours.
- Chaque étape s'ouvre directement par une adresse, avec ce qui a été choisi avant elle, pour pouvoir la filmer sans rejouer tout le parcours : `/?etape=cabine&ville=vienne&nuit=2027-01-08&voyageurs=2&confort=couchette&places=23,24&options=velo,animal`.
- Une vibration passe par `vibrer` (`src/composants/vibrer.ts`), muette sur le web.
- Un dessin fixe et lourd (une ville) se regarde aussi sans téléphone : `VILLE=rome npm run ville` l'écrit dans `.expo/rendu/rome.png`.
- Le métier (prix, horaires, phases de la lune, places libres) vit dans `src/domaine/`, sans dépendance à React, et se teste avec Vitest.
- Les billets sont enregistrés sur l'appareil (AsyncStorage) avec un numéro de version et une fonction qui remet d'aplomb des données abîmées. Rien d'autre n'est enregistré. Aucun appel réseau.
- Le retour (bouton ou geste du système) rejoue le passage à l'envers.
- Si le système demande de réduire les animations, les grands déplacements de caméra deviennent des fondus. Le reste ne change pas.

## 7. Dépendances

Celles d'Expo Go pour ce SDK, et rien qui demande un module natif en plus : `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics`, `expo-font`, `zustand`, AsyncStorage, des polices `@expo-google-fonts/*`, `uqr` (calcule en JavaScript les cases du code à scanner du billet). Pas de bibliothèque 3D. Toute autre dépendance se justifie par écrit dans le message du commit qui l'ajoute.

## 8. Contenu

Compagnie fictive, dite comme telle dans « À propos » et sur le billet. Villes réelles, horaires et prix inventés. Aucun nom ni logo de compagnie réelle, aucun avis ni chiffre inventé, aucun formulaire de carte bancaire.
