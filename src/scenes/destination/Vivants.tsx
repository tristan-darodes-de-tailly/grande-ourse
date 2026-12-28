import { Circle, Group, Path, RadialGradient, Skia, vec } from '@shopify/react-native-skia';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import { LARGE } from '@/dessin/villes/crayon';
import { BALISE, VIADUC } from '@/dessin/villes/berlin';
import { ROUE } from '@/dessin/villes/vienne';
import { couleurs, voile } from '@/theme/couleurs';

type Horloge = { horloge: SharedValue<number> };

const CABINES = 14;
const roue = (() => {
  const jante = Skia.PathBuilder.Make().addCircle(0, 0, ROUE.r).addCircle(0, 0, ROUE.r - 7).addCircle(0, 0, 9);
  const cabines = Skia.PathBuilder.Make();
  for (let i = 0; i < CABINES; i += 1) {
    const a = (i / CABINES) * Math.PI * 2;
    const [c, si] = [Math.cos(a), Math.sin(a)];
    jante.moveTo(c * 9, si * 9).lineTo(c * ROUE.r, si * ROUE.r);
    cabines.addCircle(c * (ROUE.r + 1), si * (ROUE.r + 1), 5.2);
  }
  return { jante: jante.build(), cabines: cabines.build() };
})();

/** La grande roue de Vienne tourne pour de bon. */
export function GrandeRoue({ horloge }: Horloge) {
  const tour = useDerivedValue(() => [{ translateX: ROUE.x }, { translateY: ROUE.y }, { rotate: horloge.get() * 0.22 }]);
  return (
    <Group transform={tour}>
      <Path path={roue.jante} style="stroke" strokeWidth={1.7} color="#8D83CC" />
      <Path path={roue.cabines} color="#E9785A" />
      <Path path={roue.cabines} style="stroke" strokeWidth={1.6} color={couleurs.or} />
    </Group>
  );
}

function rame(voitures: number, longueur: number, hauteur: number) {
  const caisse = Skia.PathBuilder.Make();
  const vitres = Skia.PathBuilder.Make();
  for (let v = 0; v < voitures; v += 1) {
    const x = v * (longueur + 2);
    caisse.addRRect(Skia.RRectXY(Skia.XYWHRect(x, -hauteur, longueur, hauteur - 1.5), 3, 3));
    for (let i = 0; i < Math.floor(longueur / 8); i += 1) vitres.addRect(Skia.XYWHRect(x + 3.5 + i * 8, -hauteur + 3, 5.2, hauteur * 0.4));
  }
  return { caisse: caisse.build(), vitres: vitres.build(), total: voitures * (longueur + 2) };
}
const TRAM = rame(2, 44, 17);
const METRO = rame(4, 42, 15);

/** Un tramway ou un train urbain traverse le décor, puis revient dans l'autre sens. */
export function Convoi({ horloge, sorte }: Horloge & { sorte: 'tram' | 'metro' }) {
  const { caisse, vitres, total } = sorte === 'tram' ? TRAM : METRO;
  const y = sorte === 'tram' ? -7 : VIADUC;
  const periode = sorte === 'tram' ? 16 : 11;
  const lieu = useDerivedValue(() => {
    const t = ((horloge.get() + periode * 0.22) / periode) % 2;
    const f = t < 1 ? t : 2 - t;
    return [{ translateX: -LARGE - total + f * (2 * LARGE + total) }, { translateY: y }];
  });
  return (
    <Group transform={lieu}>
      <Path path={caisse} color={sorte === 'tram' ? '#C4412F' : '#E8B53C'} />
      <Path path={vitres} color={couleurs.lueur} />
    </Group>
  );
}

export function Balise({ horloge }: Horloge) {
  const eclat = useDerivedValue(() => Math.max(0.12, Math.sin(horloge.get() * 3.2)) ** 0.6);
  return (
    <Group opacity={eclat}>
      <Circle cx={BALISE.x} cy={BALISE.y} r={20}>
        <RadialGradient c={vec(BALISE.x, BALISE.y)} r={20} colors={[voile(couleurs.signal, 0.9), voile(couleurs.signal, 0)]} />
      </Circle>
      <Circle cx={BALISE.x} cy={BALISE.y} r={2.6} color="#FFD2C4" />
    </Group>
  );
}

const trace = (svg: string) => Skia.Path.MakeFromSVGString(svg) ?? Skia.Path.Make();
const COQUE = trace('M-58 -13C-54 -4 -40 3 -20 4H26C44 3 54 -4 60 -20L63 -21C61 -8 52 6 30 9H-22C-46 8 -58 0 -62 -14Z');
const FER = trace('M60 -20L64 -30L70 -29L66 -26H70L66 -23H69L64 -18Z');
const SIEGES = trace('M-14 4L-10 -5H12L16 4Z');
const GONDOLIER = trace('M-40 -1L-39 -15L-41 -28C-41 -32 -33 -32 -33 -28L-34 -15L-32 -1Z');
const TETE = trace('M-41 -36a4 4 0 1 1 8 0a4 4 0 1 1 -8 0Z');
const CHAPEAU = trace('M-44 -38H-30V-39.6H-33.5V-42.4H-40.5V-39.6H-44Z');
const RAME = trace('M-34 -25L-20 12');

/** Une gondole : elle avance doucement et danse sur l'eau. */
export function Gondole({ horloge, depart, y, taille, sens }: Horloge & { depart: number; y: number; taille: number; sens: 1 | -1 }) {
  const lieu = useDerivedValue(() => {
    const course = 2 * LARGE + 160;
    const x = (((depart + sens * horloge.get() * 9 + LARGE + 80) % course) + course) % course;
    const h = horloge.get();
    return [{ translateX: x - LARGE - 80 }, { translateY: y + 2.2 * Math.sin(h * 1.5 + depart) }, { rotate: 0.03 * Math.sin(h * 1.1 + depart) }, { scaleX: taille * sens }, { scaleY: taille }];
  });
  return (
    <Group transform={lieu}>
      <Path path={RAME} style="stroke" strokeWidth={1.6} color="#8A6A4A" />
      <Path path={COQUE} color="#05070F" />
      <Path path={COQUE} style="stroke" strokeWidth={0.9} color={voile(couleurs.acier, 0.7)} />
      <Path path={FER} color="#C9D2F0" />
      <Path path={SIEGES} color="#A83A2C" />
      <Path path={GONDOLIER} color={couleurs.creme} />
      <Path path={TETE} color="#D9A07E" />
      <Path path={CHAPEAU} color={couleurs.or} />
      <Circle cx={52} cy={-20} r={16}>
        <RadialGradient c={vec(52, -20)} r={16} colors={[voile(couleurs.or, 0.8), voile(couleurs.or, 0)]} />
      </Circle>
    </Group>
  );
}
