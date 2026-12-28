import { memo } from 'react';

import { hasard } from '@/dessin/calculs';
import { CONSTELLATION, LIENS } from '@/scenes/carte/constellation';
import { couleurs } from '@/theme/couleurs';

/** Le ciel et l'horizon derrière le téléphone. En SVG : une toile de plus prendrait un contexte graphique à l'application. */
const ETOILES = (() => {
  const tirer = hasard(11);
  return Array.from({ length: 130 }, (_, i) => ({ x: tirer() * 100, y: tirer() ** 1.3 * 82, r: 0.5 + tirer() * 1.1, clair: 0.25 + tirer() * 0.6, lot: i % 3 }));
})();

const SAPINS = (() => {
  const tirer = hasard(4);
  let t = '';
  for (let x = -10; x < 2010; x += 9 + tirer() * 34) {
    const h = 12 + tirer() * 26;
    t += `M${(x - h * 0.26).toFixed(1)} 232L${x.toFixed(1)} ${(232 - h).toFixed(1)}L${(x + h * 0.26).toFixed(1)} 232Z`;
  }
  return t;
})();

const MOUVEMENTS = `
@keyframes go-train { from { transform: translateX(-420px) } to { transform: translateX(100vw) } }
@keyframes go-scintille { 0%, 100% { opacity: 1 } 50% { opacity: .45 } }
.go-train { animation: go-train 40s linear -9s infinite; will-change: transform }
.go-lot { animation: go-scintille 5s ease-in-out infinite; will-change: opacity }
@media (prefers-reduced-motion: reduce) { .go-train, .go-lot { animation: none } .go-train { transform: translateX(300px) } }
.go-geste { transition: background-color .18s, border-color .18s, transform .18s }
.go-geste:hover { background-color: rgba(246,198,91,.12) !important; border-color: rgba(246,198,91,.75) !important; transform: translateX(6px) }
.go-geste:focus-visible { outline: 2px solid ${couleurs.or}; outline-offset: 3px }
`;

/** Large d'au moins 2000 points et toujours de la même hauteur : sur un écran plus large, seules les collines s'étirent. */
const horizon = { position: 'absolute', left: '50%', bottom: 0, width: 'max(100%, 2000px)', height: 250, transform: 'translateX(-50%)' } as const;
const plein = { position: 'absolute', inset: 0, width: '100%', height: '100%' } as const;

export const Decor = memo(function Decor() {
  return (
    <div style={{ ...plein, background: `linear-gradient(180deg, #070B1B 0%, ${couleurs.nuit} 34%, #141B45 68%, #3A2A55 100%)`, pointerEvents: 'none' }} aria-hidden>
      <style>{MOUVEMENTS}</style>
      {/* Chaque chose qui bouge a son propre calque : le navigateur la déplace sans rien redessiner, et l'application garde ses images. */}
      {[0, 1, 2].map((lot) => (
        <svg key={lot} className="go-lot" style={{ ...plein, animationDelay: `${-1.7 * lot}s` }}>
          {ETOILES.filter((e) => e.lot === lot).map((e, i) => (
            <circle key={i} cx={`${e.x}%`} cy={`${e.y}%`} r={e.r} fill={i % 4 ? couleurs.creme : couleurs.acier} opacity={e.clair} />
          ))}
        </svg>
      ))}
      <svg style={horizon} viewBox="0 0 2000 250" preserveAspectRatio="none">
        <path d="M0 150C220 60 380 120 560 140S900 40 1120 96 1500 176 1680 110 1900 90 2000 130V250H0Z" fill="#2A2458" />
        <path d="M0 196C200 140 420 190 640 182S1040 120 1300 168 1720 200 2000 160V250H0Z" fill="#1A1C48" />
      </svg>
      <svg className="go-train" style={{ position: 'absolute', left: 0, bottom: 0, width: 420, height: 120 }}>
        <defs>
          <radialGradient id="go-lueur">
            <stop offset="0" stopColor={couleurs.or} stopOpacity=".38" />
            <stop offset="1" stopColor={couleurs.or} stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="210" cy="86" rx="190" ry="70" fill="url(#go-lueur)" />
        {[0, 1, 2, 3, 4].map((v) => (
          <g key={v} transform={`translate(${98 + v * 45} 77)`}>
            <path d={v === 4 ? 'M3 0H22Q38 3 42 17H3Z' : 'M3 0H40Q43 0 43 3V17H0V3Q0 0 3 0Z'} fill="#3F529C" />
            {(v === 4 ? [6, 15, 24] : [5, 14, 23, 32]).map((x) => (
              <rect key={x} x={x} y="4.5" width="6" height="6" rx="1" fill={couleurs.or} />
            ))}
          </g>
        ))}
      </svg>
      <svg style={horizon} viewBox="0 0 2000 250" preserveAspectRatio="none">
        <path d={SAPINS} fill="#080C1E" />
        <rect y="231" width="2000" height="20" fill="#080C1E" />
      </svg>
    </div>
  );
});

/** La Grande Ourse, en or. */
export function Embleme({ largeur }: { largeur: number }) {
  const e = largeur - 16;
  const [x, y] = [(v: number) => 8 + v * e, (v: number) => 8 + (v + 0.2) * e];
  return (
    <svg width={largeur} height={16 + 0.5 * e} aria-hidden style={{ display: 'block' }}>
      {LIENS.map(([a, b]) => {
        const [p, q] = [CONSTELLATION[a], CONSTELLATION[b]];
        return p && q ? <line key={`${a}-${b}`} x1={x(p.x)} y1={y(p.y)} x2={x(q.x)} y2={y(q.y)} stroke={couleurs.or} strokeOpacity=".6" strokeWidth="1.4" /> : null;
      })}
      {CONSTELLATION.map((p) => (
        <path key={p.ville} transform={`translate(${x(p.x)} ${y(p.y)}) scale(7.5)`} d="M0-1Q.12-.12 1 0 .12 .12 0 1-.12 .12-1 0-.12-.12 0-1Z" fill={couleurs.lueur} />
      ))}
    </svg>
  );
}
