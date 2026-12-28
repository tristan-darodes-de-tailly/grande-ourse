import { Skia, type SkImage, type SkPicture } from '@shopify/react-native-skia';
import { Platform } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';

const SUR_LE_WEB = Platform.OS === 'web';

function peindre(cible: SharedValue<SkImage | null>, dessin: SkPicture, largeur: number, hauteur: number) {
  'worklet';
  // Dans un navigateur, chaque surface graphique hors écran garde un contexte WebGL : au bout de seize, la carte disparaissait.
  const surface = SUR_LE_WEB ? Skia.Surface.Make(largeur, hauteur) : Skia.Surface.MakeOffscreen(largeur, hauteur);
  if (!surface) return;
  surface.getCanvas().drawPicture(dessin);
  surface.flush();
  const image = surface.makeImageSnapshot();
  // Chaque toile y a son propre contexte : l'image doit rester en mémoire ordinaire pour que toutes la lisent.
  cible.set(SUR_LE_WEB ? image.makeNonTextureImage() : image);
}

/** Enregistre un dessin lourd et fixe dans une image, fabriquée là où elle sera affichée. */
export function mettreEnImage(cible: SharedValue<SkImage | null>, dessin: SkPicture, largeur: number, hauteur: number) {
  scheduleOnUI(peindre, cible, dessin, Math.ceil(largeur), Math.ceil(hauteur));
}

/** Rend la mémoire d'une image que plus rien n'affiche. */
export function libererImage(cible: SharedValue<SkImage | null>) {
  scheduleOnUI(() => {
    'worklet';
    const image = cible.get();
    cible.set(null);
    image?.dispose();
  });
}
