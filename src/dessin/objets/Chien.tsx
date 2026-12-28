import { Group, Oval, Picture } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { doux, melanger, partie, rebond } from '../calculs';
import { enregistrer } from '../train/pinceau';
import { dessinerChienCouche, dessinerChienDebout, dessinerPanier, dessinerPatte, dessinerQueue, dessinerTeteCouchee } from './dessins';
import { PANIER, type Pose } from './lieux';
import { LOIN, present, type Objet } from './temps';

const OSIER = enregistrer(-66, -52, 132, 106, dessinerPanier);
const DEBOUT = enregistrer(-66, -26, 110, 52, dessinerChienDebout);
const PATTE = enregistrer(-9, -6, 18, 12, dessinerPatte);
const COUCHE = enregistrer(-42, -34, 88, 68, dessinerChienCouche);
const TETE = enregistrer(-34, -30, 68, 60, dessinerTeteCouchee);
const QUEUE = enregistrer(-6, -12, 50, 24, dessinerQueue);
const ECHELLE = PANIER.rx / 63;
/** Le chien debout est dessiné un peu plus grand : il est plus près de nous que couché. */
const ALLURE = 0.36;

/** Moments de l'arrivée : le panier se pose, le chien trotte, tourne sur lui-même, puis se couche. */
const TROT = [0.12, 0.56] as const;
const TOUR = [0.54, 0.76] as const;
const COUCHER = 0.7;

export function Chien({ objet: { arrive, part, sursaut }, pose, horloge }: { objet: Objet; pose: Pose; horloge: SharedValue<number> }) {
  const { x, y, porte } = pose;
  const longueur = Math.hypot(porte.x - x, porte.y - y);
  // Le dessin regarde à gauche : l'angle le tourne vers le panier.
  const cap = Math.atan2(y - porte.y, x - porte.x) - Math.PI;

  const panier = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (!present(a, p)) return [{ translateX: LOIN }];
    const fuite = partie(p, 0.45, 1);
    const loin = 1 - rebond(partie(a, 0, 0.2), 1.1) + fuite * fuite;
    // Il cède un peu quand le chien s'y couche.
    const poids = Math.sin(Math.PI * partie(a, COUCHER, COUCHER + 0.14));
    return [{ translateX: x + (porte.x - x) * loin }, { translateY: y + (porte.y - y) * loin }, { rotate: 3 * loin }, { scaleX: ECHELLE * (1 + 0.1 * poids) }, { scaleY: ECHELLE * (1 - 0.08 * poids) }];
  });

  /** Chemin parcouru depuis la porte, de 0 à 1 ; il recule quand le chien s'en va. */
  const chemin = useDerivedValue(() => {
    const t = partie(arrive.get(), TROT[0], TROT[1]);
    return (1 - (1 - t) ** 1.5) * (1 - partie(part.get(), 0.14, 0.8) ** 1.3);
  });
  const debout = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (!present(a, p) || a < 0.1 || (p === 0 && a >= COUCHER)) return [{ translateX: LOIN }];
    const f = chemin.get();
    const tour = p > 0 ? Math.PI * doux(partie(p, 0, 0.16)) : -2 * Math.PI * doux(partie(a, TOUR[0], TOUR[1]));
    const trot = Math.sin(f * longueur * 0.42);
    const bond = p > 0 ? Math.sin(Math.PI * partie(p, 0, 0.2)) : Math.sin(Math.PI * partie(a, 0.44, 0.58));
    return [{ translateX: melanger(porte.x, x, f) }, { translateY: melanger(porte.y, y, f) - 0.7 * Math.abs(trot) }, { rotate: cap + tour + 0.05 * trot }, { scale: ALLURE * (1 + 0.3 * bond) }];
  });
  const pasA = useDerivedValue(() => 7 * Math.sin(chemin.get() * longueur * 0.42));
  const pasB = useDerivedValue(() => -pasA.get());

  const couche = useDerivedValue(() => {
    const [a, p] = [arrive.get(), part.get()];
    if (p > 0 || a < COUCHER) return [{ translateX: LOIN }];
    const t = partie(a, COUCHER, 0.9);
    const souffle = 0.012 * Math.sin(horloge.get() * 2.2);
    const g = ECHELLE * (1.25 - 0.25 * rebond(t, 2) + souffle + 0.12 * sursaut.get());
    return [{ translateX: x }, { translateY: y }, { rotate: 1.5 * (1 - rebond(t, 1.2)) }, { scale: g }];
  });
  const tete = useDerivedValue(() => {
    const s = sursaut.get();
    return [{ translateX: -24 - 6 * s }, { translateY: 10 - 4 * s }, { rotate: 0.3 + 0.03 * Math.sin(horloge.get() * 2.2) - 0.5 * s }];
  });
  // Deux coups de queue par seconde ; bien plus vite quand on le caresse ou qu'il arrive.
  const bat = useDerivedValue(() => {
    if (!present(arrive.get(), part.get())) return 0;
    const content = arrive.get() < 1 || part.get() > 0 ? 20 : 13;
    return Math.sin(horloge.get() * content);
  });
  const queueCouchee = useDerivedValue(() => [{ translateX: 31 }, { translateY: -13 }, { rotate: -0.5 + 0.6 * bat.get() }, { scale: 1.15 }]);
  const queueDebout = useDerivedValue(() => [{ translateX: 36 }, { rotate: 0.55 * bat.get() }]);

  return (
    <>
      <Group transform={panier}>
        <Oval x={-60} y={-38} width={132} height={102} color="#0B102680" />
        <Picture picture={OSIER} />
      </Group>
      <Group transform={couche}>
        <Group transform={queueCouchee}>
          <Picture picture={QUEUE} />
        </Group>
        <Picture picture={COUCHE} />
        <Group transform={tete}>
          <Picture picture={TETE} />
        </Group>
      </Group>
      <Group transform={debout}>
        <Oval x={-48} y={-10} width={92} height={36} color="#0B102670" />
        <Patte x={-15} y={13} pas={pasA} />
        <Patte x={-15} y={-13} pas={pasB} />
        <Patte x={26} y={13} pas={pasB} />
        <Patte x={26} y={-13} pas={pasA} />
        <Group transform={queueDebout}>
          <Picture picture={QUEUE} />
        </Group>
        <Picture picture={DEBOUT} />
      </Group>
    </>
  );
}

function Patte({ x, y, pas }: { x: number; y: number; pas: SharedValue<number> }) {
  const lieu = useDerivedValue(() => [{ translateX: x + pas.get() }, { translateY: y }]);
  return (
    <Group transform={lieu}>
      <Picture picture={PATTE} />
    </Group>
  );
}
