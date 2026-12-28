import type { SkFont } from '@shopify/react-native-skia';

import type { Confort } from '@/domaine/destinations';
import { planDeVoiture } from '@/domaine/voitures';

import { CONFORTS, LONG, PAS, SOUFFLET, cadreDeCompartiment } from '../voiture/geometrie';
import { LOCO } from '../voiture/plan';
import type { Pinceau } from './pinceau';

/**
 * Le train vu du quai. Même longueur que vu de dessus : l'abscisse d'ici est l'ordonnée de là-bas, si bien que la
 * bascule d'une vue à l'autre ne déplace rien. L'ordonnée descend du bord du toit (0) aux rails (HAUTEUR).
 */
export const HAUTEUR = 192;
const BAS_DE_CAISSE = 164;
/** Abscisse, dans la voiture, du milieu de la porte par où l'on monte. */
export const PORTE = 594;

const C = { caisse: '#1D3A7A', haut: '#2C478F', bas: '#16264F', or: '#F6C65B', vitre: '#FFDD93', vitreHaut: '#FFF0C4', noir: '#0A0F24', rideau: '#B9525C' } as const;

function roues(p: Pinceau, x: number) {
  p.boite(x - 46, BAS_DE_CAISSE + 1, 92, 11, 4, '#151B3A');
  for (const dx of [-28, 28]) {
    p.rond(x + dx, HAUTEUR - 14, 14, '#0A0F24');
    p.rond(x + dx, HAUTEUR - 14, 9.5, '#4A5586');
    p.rond(x + dx, HAUTEUR - 14, 3.4, '#0A0F24');
  }
}

function porte(p: Pinceau, x: number) {
  p.boite(x - 25, 26, 50, BAS_DE_CAISSE - 28, 6, C.noir);
  p.boite(x - 22, 29, 44, BAS_DE_CAISSE - 31, 5, '#FFD98A');
  p.boite(x - 22, 29, 44, 44, 5, C.vitreHaut);
  p.rect(x - 22, BAS_DE_CAISSE - 8, 44, 6, C.or);
}

function voiture(p: Pinceau, confort: Confort, police: SkFont | null) {
  const plan = planDeVoiture(confort);
  p.rect(20, BAS_DE_CAISSE, LONG - 40, 9, '#0F1530');
  p.boite(0, 0, LONG, BAS_DE_CAISSE, 12, C.caisse);
  p.boite(0, 0, LONG, 20, 10, C.haut);
  p.rect(0, 118, LONG, BAS_DE_CAISSE - 128, C.bas);
  p.rect(0, 114, LONG, 4, C.or);
  p.rect(0, BAS_DE_CAISSE - 14, LONG, 2, C.or);
  for (const { numero } of plan.compartiments) {
    const c = cadreDeCompartiment(confort, numero);
    const l = Math.min(66, c.h - 20);
    const x = c.y + c.h / 2 - l / 2;
    if (x + l > PORTE - 30) continue;
    p.boite(x - 4, 32, l + 8, 68, 9, C.noir);
    p.boite(x, 36, l, 60, 6, C.vitre);
    p.boite(x, 36, l, 24, 6, C.vitreHaut);
    if (confort !== 'siege') {
      p.svg(`M${x} 36h13c1 24 -4 42 -13 54Z`, C.rideau);
      p.svg(`M${x + l} 36h-13c-1 24 4 42 13 54Z`, C.rideau);
    }
    // Quelques voyageurs déjà installés, en ombre chinoise.
    if ((numero * 7 + plan.voiture) % 3 !== 0) {
      p.rond(x + l * 0.5, 70, 9, '#7A4A3E');
      p.svg(`M${x + l * 0.5 - 17} 96c1 -12 8 -17 17 -17s16 5 17 17Z`, '#7A4A3E');
    }
  }
  porte(p, PORTE);
  roues(p, 90);
  roues(p, LONG - 90);
  if (police) p.mot(String(plan.voiture), PORTE - 46, 146, police, C.or);
}

function locomotive(p: Pinceau) {
  p.svg(`M${LOCO} 0H150C92 2 48 52 12 112C2 130 2 ${BAS_DE_CAISSE} 14 ${BAS_DE_CAISSE}H${LOCO}Z`, C.caisse);
  p.svg(`M${LOCO} 0H150C132 1 116 6 100 16H${LOCO}Z`, C.haut);
  p.svg(`M12 112C2 130 2 ${BAS_DE_CAISSE} 14 ${BAS_DE_CAISSE}H${LOCO}V118H9Z`, '#E4572E');
  p.svg(`M9.4 117H${LOCO}V113H11.6Z`, C.or);
  p.svg('M146 18H186V62H92C108 42 126 24 146 18Z', C.noir);
  p.svg('M148 24H180V56H105C118 41 132 29 148 24Z', '#9FC3FF');
  p.boite(200, 26, 34, 88, 6, C.noir);
  p.boite(204, 30, 26, 40, 5, C.vitre);
  for (let i = 0; i < 4; i += 1) p.boite(262 + i * 48, 34, 36, 40, 6, C.bas);
  for (let i = 0; i < 4; i += 1) for (let j = 0; j < 4; j += 1) p.rect(267 + i * 48, 41 + j * 8, 26, 3, '#4A6BBE');
  p.rect(20, BAS_DE_CAISSE, LOCO - 34, 9, '#0F1530');
  roues(p, 96);
  roues(p, LOCO - 90);
  p.rond(24, 134, 9, '#FFF3CF');
}

/** Abscisse du nez de la locomotive et de la queue du train, dans le repère du train. */
export const NEZ = -LOCO - SOUFFLET;
export const QUEUE = 2 * PAS + LONG;

/** Tout le train, voiture 12 à l'abscisse zéro. */
export function dessinerProfil(p: Pinceau, police: SkFont | null) {
  p.dans(NEZ, 0, 0, 1, 1, () => locomotive(p));
  CONFORTS.forEach((confort, i) => {
    p.rect(i * PAS - SOUFFLET - 4, 14, SOUFFLET + 8, BAS_DE_CAISSE - 24, C.noir);
    for (let x = 3; x < SOUFFLET; x += 7) p.rect(i * PAS - SOUFFLET + x, 14, 3, BAS_DE_CAISSE - 24, '#2B3566');
    p.dans(i * PAS, 0, 0, 1, 1, () => voiture(p, confort, police));
  });
  p.boite(QUEUE - 4, 128, 8, 14, 3, '#E4572E');
}
