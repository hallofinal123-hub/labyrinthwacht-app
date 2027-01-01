// Schmuck der Heldenbauten ab Rang IV. Jeder Rang fügt etwas Sichtbares hinzu, in der Farbe des Baus.
import { kegel, kugel, rundum, teil, zacke, GOLD } from './baukasten.js';
import { leib } from './figur.js';
import { reifen } from './tuerme3d.js';

/** IV Pfeiler, V vier schwebende Kristalle, VI ein goldener Reif, VII acht Kristalle, VIII Stern, IX Strahlenkrone. `rang` zählt ab 0. */
export function heldenzier(rang, farbe, hoch) {
  const n = rang - 2, h = Math.max(0.34, hoch * (0.34 + n * 0.05)), stein = (r, o, s) => teil(zacke(r), 'kristall', farbe, o, { s, hell: 2, flach: true });
  return {
    fest: [
      ...rundum(4, (x, z) => [teil(leib([[0, 0.12, 0.12], [0.08, 0.085, 0.085], [h * 0.8, 0.06, 0.06], [h * 0.88, 0.11, 0.11], [h * 0.94, 0.11, 0.11]], 8, { fein: 1 }), 'platte', GOLD, [x * 0.63, 0, z * 0.63]), stein(0.14, [x * 0.63, h + 0.16, z * 0.63], [0.7, 1.8, 0.7])], Math.PI / 4),
      ...(n > 1 ? [reifen(0.6, 0.026, 0.05, farbe, 'glatt', 2)] : []),
      ...(n > 4 ? rundum(4, (x, z) => [teil(kugel(0.06, 10), 'gold', GOLD, [x * 0.6, 0.1, z * 0.6], { hell: 1.5 })]) : []),
    ],
    kreis: n > 1 && [...(n > 2 ? [reifen(0.7, 0.022, 0, GOLD, 'gold', 1.4)] : []), ...rundum(n > 3 ? 8 : 4, (x, z) => [stein(0.11, [x * 0.7, 0, z * 0.7], [0.6, 2, 0.6])])],
    stern: n > 4 && [stein(0.17, [0, 0, 0], [0.7, 1.6, 0.7]), ...(n > 5 ? [reifen(0.3, 0.02, 0, GOLD, 'gold', 1.5), ...rundum(8, (x, z) => [teil(kegel(0.045, 0.28, 4), 'gold', GOLD, [x * 0.36, 0, z * 0.36], { r: [z * Math.PI / 2, 0, -x * Math.PI / 2], hell: 1.6 })])] : [])],
  };
}
