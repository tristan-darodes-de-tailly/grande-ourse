// Petites fonctions de mouvement, utilisables dans le fil d'affichage comme dans les tests.

export function borner(v: number, min = 0, max = 1): number {
  'worklet';
  return v < min ? min : v > max ? max : v;
}

/** Avancement, entre 0 et 1, d'une partie [debut, fin] d'une progression. */
export function partie(p: number, debut: number, fin: number): number {
  'worklet';
  return borner((p - debut) / (fin - debut));
}

export function melanger(a: number, b: number, t: number): number {
  'worklet';
  return a + (b - a) * t;
}

export function doux(t: number): number {
  'worklet';
  return t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
}

export function sortieDouce(t: number): number {
  'worklet';
  return 1 - (1 - t) ** 3;
}

/** Arrive, dépasse un peu, puis se pose. */
export function rebond(t: number, elan = 1.4): number {
  'worklet';
  const u = t - 1;
  return 1 + (elan + 1) * u * u * u + elan * u * u;
}

/** Suite pseudo-aléatoire reproductible : un décor reste le même d'un lancement à l'autre. */
export function hasard(graine: number): () => number {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = etat;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
