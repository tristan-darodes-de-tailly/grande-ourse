import { cielALaMinute } from '@/domaine/voyage';

/** Teintes du ciel, du zénith à l'horizon. */
export const CIELS = {
  crepuscule: ['#1B2A5C', '#4A3568', '#A8566F', '#F29A7A'],
  nuit: ['#070B1D', '#0B1026', '#141D47', '#26316A'],
  aube: ['#2C3A78', '#7A5E93', '#F2A7A0', '#FFD9A8'],
  jour: ['#6FA3DC', '#A6C8EA', '#F7DDD0', '#FFE9C9'],
} as const;

/** Opacité des calques posés l'un sur l'autre : jour (plein), aube, crépuscule, puis nuit par-dessus. */
export function calques(minute: number): { nuit: number; aube: number; crepuscule: number; clarte: number } {
  'worklet';
  const ciel = cielALaMinute(minute);
  // Ce que la nuit laisse voir : les calques du dessous se partagent ce reste.
  const reste = 1 - ciel.nuit;
  const part = (poids: number) => {
    'worklet';
    return reste > 0.001 ? Math.min(1, poids / reste) : 0;
  };
  return { nuit: ciel.nuit, aube: part(ciel.aube), crepuscule: part(ciel.crepuscule), clarte: 1 - ciel.nuit - ciel.aube * 0.45 - ciel.crepuscule * 0.8 };
}

const enNombres = (couleur: string) => [1, 3, 5].map((i) => parseInt(couleur.slice(i, i + 2), 16));

/** La teinte dominante du ciel à une minute donnée, pour peindre la réglette. */
export function teinteDuCiel(minute: number): string {
  const { nuit, aube, crepuscule } = cielALaMinute(minute);
  const poids = [
    [CIELS.nuit[2], nuit],
    [CIELS.aube[2], aube],
    [CIELS.crepuscule[2], crepuscule],
    [CIELS.jour[1], Math.max(0, 1 - nuit - aube - crepuscule)],
  ] as const;
  const melange = [0, 1, 2].map((c) => Math.round(poids.reduce((s, [couleur, p]) => s + (enNombres(couleur)[c] ?? 0) * p, 0)));
  return `#${melange.map((v) => Math.min(255, v).toString(16).padStart(2, '0')).join('')}`;
}
