import { PileDeBillets } from '@/scenes/billets/PileDeBillets';
import { Page } from '@/scenes/commun/Page';

/** « Mes billets », posés sur la carte. */
export default function MesBillets() {
  return <Page>{(largeur, hauteur) => <PileDeBillets largeur={largeur} hauteur={hauteur} />}</Page>;
}
