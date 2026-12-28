import { Skia, type SkPath } from '@shopify/react-native-skia';

/** La partie éclairée du disque, centré en zéro : un demi-cercle fermé par le bord de l'ombre. */
export function croissantDeLune(age: number, rayon: number): SkPath {
  // À la nouvelle lune, on garde un fil de lumière : un disque tout noir ne se lirait pas comme une lune.
  const tour = Math.min(0.94, Math.max(0.06, age / 29.530588853));
  const croissante = tour < 0.5;
  // Une lune décroissante est l'image en miroir d'une lune croissante.
  const x = rayon * Math.cos(2 * Math.PI * (croissante ? tour : 1 - tour));
  const cote = croissante ? 1 : -1;
  const trace = `M0 ${-rayon}A${rayon} ${rayon} 0 0 ${croissante ? 1 : 0} 0 ${rayon}A${Math.max(0.01, Math.abs(x))} ${rayon} 0 0 ${x * cote > 0 ? 0 : 1} 0 ${-rayon}Z`;
  return Skia.Path.MakeFromSVGString(trace) ?? Skia.Path.Circle(0, 0, rayon);
}
