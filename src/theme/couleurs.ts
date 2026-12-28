export const couleurs = {
  nuit: '#0B1026',
  indigo: '#1B2A5C',
  prune: '#3A2A55',
  aube: '#F2A7A0',
  or: '#F6C65B',
  creme: '#F7EFDD',
  acier: '#8FA3D9',
  signal: '#E4572E',
  /** Or très clair : cœur des étoiles et des lampes. */
  lueur: '#FFF3CF',
  /** Encre du papier crème : titres, puis texte secondaire. */
  encre: '#1A2148',
  encrePale: '#5B618A',
} as const;

/** Même couleur, avec une opacité entre 0 et 1. */
export function voile(couleur: string, opacite: number): string {
  const alpha = Math.round(Math.min(1, Math.max(0, opacite)) * 255);
  return `${couleur.slice(0, 7)}${alpha.toString(16).padStart(2, '0')}`;
}
