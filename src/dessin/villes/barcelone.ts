import type { Crayon } from './crayon';

const GRES = '#5C4A86';
const GRES_CLAIR = '#8F78B8';
const OR = '#F6C65B';

export function lointain(c: Crayon) {
  const { ombre, corps, clair, toit } = c.tons;
  // La sierra de Collserola et le Tibidabo.
  c.svg('M-350 0V-84C-300 -92 -270 -118 -226 -124C-180 -128 -140 -98 -80 -88C0 -76 90 -84 140 -62C170 -48 190 -30 206 0Z', ombre);
  // Le temple du Sacré-Cœur, au sommet.
  c.bloc(-242, -118, 30, 20);
  c.fenetres(-240, -120, 28, 14, 4, 1, { cintree: true, l: 3, h: 8, chance: 1 });
  for (const x of [-239, -215]) c.fleche(x, -138, 6, 13);
  c.bloc(-233, -136, 12, 18);
  c.fleche(-227, -154, 12, 14);
  c.statue(-227, -166, 11, clair);
  // La tour de Collserola et ses plates-formes.
  c.rect(-162, -196, 2.4, 92, corps);
  c.rect(-167, -178, 12.4, 14, toit);
  for (const y of [-176, -171, -166]) c.rect(-168, y, 14.4, 1.4, clair);
  c.trait('M-160.8 -196V-216', clair, 1.2);
  c.lampe(-160.8, -218, 8, '#E4572E');
  c.toitsLointains(0, 26, 52, 186);
  // La mer, puis l'hôtel en forme de voile au bout de la plage.
  c.rect(214, -60, 136, 60, '#1B2A5C');
  c.rect(214, -30, 136, 30, '#33477F');
  for (const [x, y, l] of [[222, -25, 18], [250, -21, 26], [296, -26, 20], [322, -19, 22], [232, -14, 30], [286, -11, 34]] as const) c.trait(`M${x} ${y}H${x + l}`, '#8FA3D9', 1.2);
  c.svg('M262 -8V-128C286 -116 300 -72 302 -8Z', corps);
  c.svg('M262 -8V-128C270 -116 274 -72 274 -8Z', toit);
  for (let i = 0; i < 10; i += 1) for (let j = 0; j < 4; j += 1) if (277 + j * 6 < 298 - (9 - i) * 1.9) c.fenetre(277 + j * 6, -104 + i * 9.6, 3.4, 4, false, 0.6);
  c.rect(246, -9, 70, 9, ombre);
}

interface Fuseau {
  x: number;
  base: number;
  l: number;
  h: number;
}
/** Demi-largeur d'un fuseau à la fraction `t` de sa hauteur. */
const galbe = (l: number, t: number) => (l / 2) * (1 - Math.max(0, t) ** 2.6);

/** Vrai si le point est caché : les fenêtres s'allument par-dessus tout leur plan, on ne perce donc que ce qui se voit. */
type Cache = (x: number, y: number) => boolean;
const derriere = ({ x, base, l, h }: Fuseau): Cache => (px, py) => {
  const t = (base - py) / h;
  return t < 1 && Math.abs(px - x) < galbe(l, t) + 2.4;
};

/** Une tour de la Sagrada Família : un long fuseau ajouré. */
function fuseau(c: Crayon, { x, base, l, h }: Fuseau, colonnes: number, caches: readonly Cache[]) {
  const profil = (de: number, a: number, cote: number, retrait = 0) =>
    Array.from({ length: 13 }, (_, i): [number, number] => {
      const t = de + ((a - de) * i) / 12;
      return [x + cote * (galbe(l, t) - retrait), base - h * t];
    });
  c.forme([...profil(0, 0.97, -1), ...profil(0.97, 0, 1)], GRES);
  c.forme([[x + l * 0.17, base], [x, base - h * 0.96], ...profil(0.96, 0, 1)], c.tons.ombre);
  c.trait(profil(0.1, 0.9, -1, 0.6).map(([px, py], i) => `${i ? 'L' : 'M'}${px} ${py}`).join(''), GRES_CLAIR, 1.2);
  // Les ouïes, étage par étage.
  for (let y = h * 0.1; y < h * 0.88; y += 9) {
    const demi = galbe(l, y / h) * 0.74;
    const pas = (demi * 2) / colonnes;
    if (pas < 1.6) break;
    for (let i = 0; i < colonnes; i += 1) {
      const px = x - demi + pas * (i + 0.5);
      if (!caches.some((cache) => cache(px, base - y))) c.fenetre(px - pas * 0.3, base - y - 6, pas * 0.6, 5.6, false, 0.82);
    }
  }
}

/** Pinacle de mosaïque : un disque coloré et ses boules blanches. */
function pinacle(c: Crayon, x: number, y: number, u: number, couleur: string) {
  c.forme([[x - 1.6 * u, y + 5 * u], [x - 0.9 * u, y - 3 * u], [x + 0.9 * u, y - 3 * u], [x + 1.6 * u, y + 5 * u]], couleur);
  c.trait(`M${x - 2.4 * u} ${y - 6.4 * u}L${x + 2.4 * u} ${y - 1.6 * u}M${x + 2.4 * u} ${y - 6.4 * u}L${x - 2.4 * u} ${y - 1.6 * u}`, '#F7EFDD', 1.1 * u);
  c.rond(x, y - 4 * u, 1.9 * u, couleur);
}

function grue(c: Crayon, x: number, h: number, sens: 1 | -1, fleche: number) {
  const acier = '#C98A4A';
  c.rect(x - 2.4, -h, 1.2, h, acier);
  c.rect(x + 1.2, -h, 1.2, h, acier);
  let treillis = '';
  for (let y = 0; y < h - 6; y += 6) treillis += `M${x - 2} ${-y}L${x + 2} ${-y - 6}`;
  c.trait(treillis, acier, 0.7);
  c.trait(`M${x - sens * 24} ${-h}H${x + sens * fleche}M${x} ${-h - 16}L${x + sens * fleche * 0.75} ${-h}M${x} ${-h - 16}L${x - sens * 22} ${-h}M${x} ${-h}V${-h - 16}`, acier, 1.3);
  c.rect(x - sens * 21 - 5, -h, 10, 7, acier);
  c.rect(x - 3.4, -h, 6.8, 6, '#F7EFDD');
  c.trait(`M${x + sens * fleche * 0.8} ${-h}v26`, acier, 0.8);
  c.lampe(x, -h - 18, 8, '#E4572E');
}

/** Sagrada Família : quatre clochers de façade devant les tours des évangélistes et celle de Jésus. */
function sagrada(c: Crayon, x: number) {
  const { corps, ombre } = c.tons;
  grue(c, x + 82, 206, 1, 62);
  grue(c, x - 80, 168, -1, 48);
  // Nef et chevet.
  c.bloc(x - 76, 0, 152, 92, 0.2);
  for (let i = 0; i < 8; i += 1) c.fleche(x - 66.5 + i * 19, -91, 19, 18, GRES);
  for (const d of [-70, 70]) for (const y of [-80, -42]) c.fenetre(x + d - 3.5, y, 7, 26, true, 1);
  const portails = [[-42, 38, 78], [42, 38, 78], [0, 48, 112]] as const;
  const devant: Cache[] = portails.map(([d, l, h]) => (px, py) => -py < h + 5 && Math.abs(px - x - d) < (l / 2) * Math.max(0, 1 + py / h) ** 0.6 + 3);
  // Le cyprès de céramique, au-dessus du portail du milieu.
  devant.push((px, py) => Math.abs(px - x) < 12 && py > -134);
  const clochers = ([[-52, 200], [52, 200], [-19, 222], [19, 222]] as const).map(([d, h]): Fuseau => ({ x: x + d, base: 0, l: 27, h }));
  const jesus: Fuseau = { x, base: -80, l: 36, h: 218 };
  // Tours centrales : deux évangélistes, puis Jésus-Christ et sa croix lumineuse.
  for (const f of [-1, 1]) {
    fuseau(c, { x: x + f * 33, base: -80, l: 27, h: 176 }, 3, [...clochers, jesus].map(derriere));
    c.lampe(x + f * 33, -254, 14);
  }
  fuseau(c, jesus, 4, [...clochers.map(derriere), ...devant]);
  c.halo(x, -309, 30, '#FFF3CF');
  c.rect(x - 2.6, -322, 5.2, 30, '#FFF3CF');
  c.rect(x - 9, -314, 18, 5.2, '#FFF3CF');
  // Les quatre clochers de la façade.
  clochers.forEach((clocher, i) => {
    fuseau(c, clocher, 3, devant);
    pinacle(c, clocher.x, -clocher.h + 2, 1.7, i < 2 ? '#E0913F' : '#D9543C');
  });
  // Portails en gâbles paraboliques.
  c.halo(x, -30, 58);
  for (const [d, l, h] of portails) {
    const p = x + d;
    c.svg(`M${p - l / 2} 0C${p - l * 0.46} ${-h * 0.5} ${p - l * 0.16} ${-h * 0.8} ${p} ${-h}C${p + l * 0.16} ${-h * 0.8} ${p + l * 0.46} ${-h * 0.5} ${p + l / 2} 0Z`, corps);
    c.trait(`M${p - l / 2} 0C${p - l * 0.46} ${-h * 0.5} ${p - l * 0.16} ${-h * 0.8} ${p} ${-h}C${p + l * 0.16} ${-h * 0.8} ${p + l * 0.46} ${-h * 0.5} ${p + l / 2} 0`, GRES_CLAIR, 2);
    c.fenetre(p - l * 0.24, -h * 0.42, l * 0.2, h * 0.42, true, 1);
    c.fenetre(p + l * 0.04, -h * 0.42, l * 0.2, h * 0.42, true, 1);
    c.rond(p, -h * 0.58, l * 0.13, ombre);
    c.rond(p, -h * 0.58, l * 0.09, OR);
  }
  c.svg(`M${x} -128c-7 9 -9 14 -6 18h12c3 -4 1 -9 -6 -18Z`, '#3E7F84');
}

/** Tour Glòries : un obus de verre, pixels rouges et bleus. */
function glories(c: Crayon, x: number) {
  const h = 196;
  const r = 24;
  c.svg(`M${x - r} 0V${-h * 0.62}C${x - r} ${-h * 0.86} ${x - r * 0.55} ${-h} ${x} ${-h}C${x + r * 0.55} ${-h} ${x + r} ${-h * 0.86} ${x + r} ${-h * 0.62}V0Z`, '#33336F');
  const teintes = ['#C9473F', '#E0713F', '#8C4F9E', '#4E6AC4', '#5F8FD8'];
  for (let y = 6; y < h - 4; y += 6.2) {
    const t = Math.max(0, (y - h * 0.62) / (h * 0.38));
    const demi = r * Math.sqrt(Math.max(0, 1 - t * t)) - 2.4;
    for (let d = -20; d <= 20; d += 5) {
      if (Math.abs(d) + 1.7 > demi) continue;
      // Le rouge au pied, le bleu au sommet, mêlés au hasard.
      const rang = Math.min(4, Math.max(0, Math.floor((y / h) * 4 + c.tirer() * 2.2 - 0.6)));
      const tirage = c.tirer();
      if (tirage > 0.9) c.fenetre(x + d - 1.7, -y - 4, 3.4, 4, false, 1);
      else if (tirage > 0.12) c.rect(x + d - 1.7, -y - 4, 3.4, 4, `${teintes[rang]}${d > 8 ? '99' : 'EE'}`);
    }
  }
  c.trait(`M${x - r + 1.5} -10V${-h * 0.62}C${x - r + 1.5} ${-h * 0.84} ${x - r * 0.5} ${-h * 0.97} ${x} ${-h + 1}`, c.tons.clair, 1.4);
}

export function milieu(c: Crayon) {
  for (const [x, l, h] of [[-350, 44, 62], [-306, 52, 74], [-254, 40, 56], [-214, 48, 70], [-166, 38, 60], [-128, 36, 78], [66, 48, 54], [168, 38, 58]] as const) c.immeuble(x, 0, l, h, 'plat');
  glories(c, 142);
  sagrada(c, -12);
}

/** Cheminée de la Casa Milà : un guerrier de pierre, torsadé et casqué. */
function guerrier(c: Crayon, x: number, base: number, h: number) {
  const { clair, toit, ombre } = c.tons;
  const u = h / 30;
  c.svg(`M${x - 5 * u} ${base}C${x - 5 * u} ${base - 8 * u} ${x - 2.6 * u} ${base - 12 * u} ${x - 3 * u} ${base - 17 * u}H${x + 3 * u}C${x + 2.6 * u} ${base - 12 * u} ${x + 5 * u} ${base - 8 * u} ${x + 5 * u} ${base}Z`, toit);
  for (let i = 0; i < 3; i += 1) c.trait(`M${x - (3.8 - i * 0.5) * u} ${base - (4 + i * 4.6) * u}L${x + (3.4 - i * 0.4) * u} ${base - (7 + i * 4.6) * u}`, clair, 1.1);
  c.svg(`M${x - 4.4 * u} ${base - 16 * u}C${x - 5.4 * u} ${base - 24 * u} ${x - 2 * u} ${base - 27 * u} ${x} ${base - 30 * u}C${x + 2 * u} ${base - 27 * u} ${x + 5.4 * u} ${base - 24 * u} ${x + 4.4 * u} ${base - 16 * u}L${x} ${base - 18.4 * u}Z`, clair);
  c.rond(x - 1.7 * u, base - 21.6 * u, 1.15 * u, ombre);
  c.rond(x + 1.7 * u, base - 21.6 * u, 1.15 * u, ombre);
}

/** Casa Milà : une façade de pierre qui ondule, et ses cheminées sur le toit. */
function casaMila(c: Crayon, x: number, l: number, h: number) {
  const { corps, clair, toit, ombre } = c.tons;
  const vague = (y: number, a: number) => {
    let trace = `M${x} ${y}`;
    for (let i = 0; i < 4; i += 1) trace += `q${l / 16} ${-a} ${l / 8} 0t${l / 8} 0`;
    return trace;
  };
  for (const [f, t] of [[0.1, 30], [0.27, 24], [0.45, 34], [0.62, 26], [0.8, 32], [0.93, 22]] as const) guerrier(c, x + l * f, -h - 5, t);
  c.svg(`${vague(-h - 6, 6)}V-${h - 10}H${x}Z`, toit);
  c.svg(`${vague(-h + 5, 7)}V0H${x}Z`, corps);
  const colonnes = Math.round(l / 17);
  for (let j = 0; j < 3; j += 1) {
    const y = -h + 13 + j * 20;
    for (let i = 0; i < colonnes; i += 1) c.fenetre(x + 5 + i * ((l - 4) / colonnes), y - (i % 2 ? 1.5 : 0), 9, 11, true, 0.72);
    c.trait(vague(y + 14, 5), clair, 2);
    c.trait(vague(y + 11.4, 5), ombre, 1);
  }
}

function palmier(c: Crayon, x: number, h: number, r: number) {
  const feuille = '#1B4A56';
  c.trait(`M${x} -4Q${x + 4} ${-h * 0.5} ${x + 1} ${-h}`, '#3B3564', 3.4);
  for (const [dx, dy, creux] of [[-1, 0.42, 0.62], [-1.04, -0.02, 0.5], [-0.72, -0.44, 0.4], [-0.2, -0.66, 0.2], [0.34, -0.62, 0.2], [0.8, -0.36, 0.4], [1.04, 0.04, 0.5], [0.94, 0.46, 0.62]] as const) {
    const [fx, fy] = [x + 1 + dx * r, -h + dy * r];
    c.svg(`M${x + 1} ${-h}Q${x + 1 + dx * r * 0.45} ${-h + dy * r - r * creux} ${fx} ${fy}Q${x + 1 + dx * r * 0.5} ${-h + dy * r - r * creux * 0.36} ${x + 1} ${-h + 3}Z`, feuille);
  }
  c.rond(x, -h + 2, 2.6, '#C98A4A');
}

export function premier(c: Crayon) {
  const { corps } = c.tons;
  c.immeuble(-350, 0, 46, 82, 'plat');
  c.immeuble(-304, 0, 48, 64, 'plat');
  casaMila(c, -254, 164, 74);
  c.immeuble(306, 0, 44, 56, 'plat');
  for (const [x, h, r] of [[-262, 96, 22], [-76, 74, 24], [66, 62, 21], [96, 90, 26], [186, 78, 24], [214, 104, 28], [248, 70, 22]] as const) palmier(c, x, h, r);
  c.rect(-350, -7, 700, 9, corps);
  c.filet(-350, -7, 700, 1.4);
  for (const x of [-300, -94, -44, 24, 80, 150, 200, 268, 334]) c.reverbere(x, -4, 28);
}
