// Die großen Bosse des Endlosspiels und die Brut der Brutmutter. Eigene Umrisse, damit man sie sofort unterscheidet:
// breit und achtbeinig, hoch mit Blitzkrone, kastig mit Schloten, schwebend mit Schleier.
import { kasten, teil, rundum, augen, zweibeiner, zacke, brocken, EISEN, GOLD } from './baukasten.js';
import { schlauch, leib, platte, beide, kugel, kegel, rohr } from './figur.js';

const PI = Math.PI;
/** Spinnenbein: vom Leib hoch zum Knie und steil hinab. `z` legt die Richtung nach vorn oder hinten fest. */
const spinnbein = (v, z, g, farbe, spitze) => [teil(schlauch([[0, 0, 0, 0.05 * g], [v * 0.2 * g, 0.2 * g, z * 0.12 * g, 0.042 * g], [v * 0.42 * g, 0.12 * g, z * 0.26 * g, 0.032 * g], [v * 0.56 * g, -0.3 * g, z * 0.34 * g, 0.012 * g]], 7), 'haut', farbe), teil(kugel(0.045 * g, 6), 'glatt', spitze, [v * 0.22 * g, 0.21 * g, z * 0.13 * g])];
const beine = (g, hoch, farbe, spitze) => [-1.5, -0.5, 0.5, 1.5].flatMap((z, i) => [-1, 1].map((v) => [spinnbein(v, z, g, farbe, spitze), [v * 0.12 * g, hoch, z * 0.1 * g], 'bein', i * PI / 2 + (v > 0 ? PI : 0)]));

export const BOSSE3D = {
  spinnling: () => ({ hoehe: 0.36, gang: 'trippelt', rumpf: [
    teil(kugel(0.12, 8), 'haut', '#7a9a3a', [0, 0.2, -0.13], { s: [1, 0.9, 1.15] }), teil(kugel(0.085, 8), 'haut', '#4a3a5a', [0, 0.18, 0.05]), ...augen(0.03, 0.21, 0.12, '#d8ff5a', 0.018), teil(zacke(0.04), 'kristall', '#b8ff5a', [0, 0.3, -0.14], { hell: 1.8, flach: true }),
  ], glieder: beine(0.42, 0.18, '#4a3a5a', '#b8ff5a') }),

  // Praller Hinterleib voller leuchtender Eier, acht hohe Beine, Zangen.
  brutmutter: () => ({ hoehe: 1.3, gang: 'schief', rumpf: [
    teil(kugel(0.44, 14), 'haut', '#5a3a6a', [0, 0.78, -0.42], { s: [1.05, 0.92, 1.2], r: [-0.25, 0, 0] }), teil(kugel(0.26, 12), 'haut', '#46305a', [0, 0.62, 0.14], { s: [1, 0.85, 1.1] }), teil(kugel(0.17, 11), 'haut', '#5a3a6a', [0, 0.62, 0.42]),
    ...[[-0.2, 1.06, -0.3], [0.2, 1.08, -0.36], [0, 1.18, -0.5], [-0.26, 0.96, -0.62], [0.27, 0.94, -0.64], [0, 1.0, -0.8], [-0.08, 1.14, -0.24]].map(([x, y, z], i) => teil(kugel(0.1 - (i % 3) * 0.015, 8), 'glatt', '#c8ff6a', [x, y, z], { hell: 1.7 })),
    ...[0, 1, 2].map((i) => teil(platte([[-0.16 + i * 0.03, 0], [0, 0.05], [0.16 - i * 0.03, 0], [0, -0.05]], 0.02, 0.006), 'glatt', '#f0c060', [0, 0.87 - i * 0.02, 0.02 + i * 0.12], { r: [-PI / 2 + 0.1, 0, 0] })),
    ...augen(0.06, 0.68, 0.56, '#d8ff5a', 0.034), ...augen(0.12, 0.72, 0.5, '#d8ff5a', 0.022), ...beide((v) => teil(schlauch([[v * 0.07, 0.54, 0.52, 0.035], [v * 0.13, 0.46, 0.66, 0.03], [v * 0.04, 0.4, 0.74, 0.002]], 7), 'glatt', '#f4e8c8')),
  ], glieder: beine(1.25, 0.66, '#46305a', '#b8ff5a') }),

  // Schlank und hoch, offene Rüstung mit Blitzkern, Krone aus Zacken, Speer.
  sturmherr: () => ({ hoehe: 1.75, gang: 'stapft', rumpf: [
    teil(leib([[0.5, 0.26, 0.2], [0.72, 0.2, 0.16], [0.98, 0.34, 0.22], [1.16, 0.22, 0.17]], 14, { eckig: 2.6 }), 'platte', '#2f5a9a'), teil(leib([[0.2, 0.36, 0.3], [0.4, 0.29, 0.24], [0.54, 0.24, 0.19]], 14, { falten: 0.12 }), 'stoff', '#1f2f5e'), teil(leib([[0.52, 0.255, 0.205], [0.58, 0.25, 0.2]], 14), 'gold', GOLD),
    teil(zacke(0.15), 'kristall', '#8ae8ff', [0, 0.92, 0.2], { s: [0.8, 1.4, 0.5], hell: 2.2, flach: true }), teil(kugel(0.155, 12), 'platte', '#4a7ac0', [0, 1.32, 0.03], { s: [1, 1.15, 1.05] }), teil(kasten(0.2, 0.03, 0.04), 'glatt', '#c8f8ff', [0, 1.33, 0.185], { hell: 2.3 }),
    ...[-2, -1, 0, 1, 2].map((i) => teil(zacke(0.07), 'kristall', '#9af0ff', [i * 0.085, 1.54 - Math.abs(i) * 0.04, -0.02], { s: [0.6, 2.5 - Math.abs(i) * 0.4, 0.6], r: [-0.12, 0, -i * 0.28], hell: 2, flach: true })),
    ...beide((v) => [teil(platte([[-0.2, -0.1], [0.12, -0.14], [0.26, 0.04], [0.06, 0.2], [-0.16, 0.12]], 0.07, 0.02), 'gold', GOLD, [v * 0.4, 1.12, 0], { r: [0, v > 0 ? 0 : PI, 0] }), teil(schlauch([[v * 0.24, 1.05, -0.16, 0.12, 0.02], [v * 0.34, 0.7, -0.3, 0.15, 0.018], [v * 0.42, 0.25, -0.42, 0.12, 0.012]], 8), 'stoff', '#3a6ac8')]),
  ], glieder: [...zweibeiner({ bein: 0.5, beinF: '#2a4a80', beinT: 'platte', armF: '#3a68aa', armT: 'platte', breit: 0.38, hoch: 1.06, arm: 0.46, dick: 0.085, rechts: [teil(rohr(0.022, 0.022, 1.5, 7), 'gold', GOLD, [0.04, -0.4, 0.2], { r: [PI / 2, 0, 0] }), teil(zacke(0.12), 'kristall', '#9af0ff', [0.04, -0.4, 1.02], { s: [0.7, 0.7, 2.6], hell: 2.2, flach: true })] })] }),

  // Laufender Hochofen: kastiger Leib, Schlote, glühendes Rost, riesige Fäuste.
  eisenkoloss: () => ({ hoehe: 1.6, gang: 'stapft', rumpf: [
    teil(kasten(0.82, 0.62, 0.6), 'platte', '#59606c', [0, 0.92, 0]), teil(kasten(0.6, 0.24, 0.46), 'platte', '#434954', [0, 0.52, 0]), teil(kasten(0.9, 0.09, 0.68), 'metall', EISEN, [0, 1.24, 0]), teil(kasten(0.9, 0.07, 0.68), 'metall', EISEN, [0, 0.64, 0]),
    ...[-2, -1, 0, 1, 2].map((i) => teil(kasten(0.05, 0.3, 0.04), 'glatt', '#ff8a2e', [i * 0.1, 0.92, 0.315], { hell: 2 })), ...[-1, 0, 1].map((i) => teil(kasten(0.5, 0.035, 0.05), 'metall', '#3a3f48', [0, 0.92 + i * 0.13, 0.33])),
    teil(kasten(0.3, 0.2, 0.28), 'platte', '#6a727f', [0, 1.38, 0.12]), teil(kasten(0.22, 0.05, 0.04), 'glatt', '#ffb84a', [0, 1.4, 0.27], { hell: 2.3 }), ...beide((v) => [teil(rohr(0.085, 0.1, 0.42, 9), 'metall', '#3f444e', [v * 0.25, 1.48, -0.18]), teil(rohr(0.105, 0.105, 0.06, 9), 'gold', '#d08a3a', [v * 0.25, 1.68, -0.18]), teil(kugel(0.07, 7), 'glatt', '#ff7a2e', [v * 0.25, 1.7, -0.18], { hell: 2 }), teil(kugel(0.2, 10), 'platte', '#6a727f', [v * 0.52, 1.12, 0])]),
    ...rundum(8, (x, z) => teil(kugel(0.03, 5), 'gold', '#d8a860', [x * 0.4, 1.24, z * 0.33])),
  ], glieder: [...zweibeiner({ bein: 0.46, beinF: '#4a515c', beinT: 'platte', armF: '#59606c', armT: 'platte', breit: 0.54, hoch: 1.08, arm: 0.5, dick: 0.13, links: [teil(kasten(0.3, 0.3, 0.32), 'platte', '#3f444e', [-0.05, -0.56, 0.02])], rechts: [teil(kasten(0.3, 0.3, 0.32), 'platte', '#3f444e', [0.05, -0.56, 0.02])] }),
    [[[-0.2, 1.05, 0.5], [0.22, 0.8, -0.6], [-0.05, 0.75, 0.2], [0.12, 1.1, -0.3]].map(([x, y, r]) => teil(kasten(0.28, 0.03, 0.05), 'glatt', '#ffd24a', [x, y, 0.31], { r: [0, 0, r], hell: 2.2 })), [0, 0, 0], 'risse', 0]] }),

  // Schwebt ohne Beine: langes Kleid aus Schleiern, Geweih aus Mondsicheln, vier Lichter.
  nebelkoenigin: () => ({ hoehe: 1.65, gang: 'schleicht', rumpf: [
    teil(leib([[0.12, 0.1, 0.1], [0.25, 0.36, 0.34], [0.6, 0.24, 0.21], [0.86, 0.15, 0.12], [1.06, 0.2, 0.14], [1.16, 0.08, 0.08]], 16, { falten: 0.16 }), 'stoff', '#5a4a9a'), teil(leib([[0.24, 0.37, 0.35], [0.32, 0.35, 0.33]], 16, { falten: 0.16 }), 'stoff', '#d8c8ff'), teil(kugel(0.125, 12), 'haut', '#d8d0f0', [0, 1.3, 0.04], { s: [0.92, 1.15, 1] }), ...augen(0.045, 1.31, 0.155, '#c89aff', 0.024),
    teil(schlauch([[0, 1.44, 0.02, 0.1], [0, 1.4, -0.1, 0.15, 0.09], [0, 1.1, -0.2, 0.16, 0.06], [0, 0.7, -0.3, 0.1, 0.02]], 10), 'feder', '#e8e0ff'), teil(zacke(0.05), 'kristall', '#d8a0ff', [0, 1.42, 0.13], { s: [0.8, 1.5, 0.5], hell: 2.1, flach: true }),
    ...beide((v) => [teil(schlauch([[v * 0.07, 1.42, 0, 0.03], [v * 0.26, 1.5, -0.02, 0.028], [v * 0.33, 1.7, 0, 0.018], [v * 0.24, 1.86, 0.02, 0.002]], 7), 'glatt', '#f0e8ff'), teil(schlauch([[v * 0.17, 1.02, -0.06, 0.12, 0.016], [v * 0.42, 0.8, -0.2, 0.17, 0.014], [v * 0.56, 0.42, -0.28, 0.1, 0.008]], 8), 'stoff', '#8a78d0')]),
    ...rundum(4, (x, z) => teil(kugel(0.055, 7), 'glatt', '#c8b0ff', [x * 0.52, 0.85 + x * 0.1, z * 0.52], { hell: 2 })),
  ], glieder: [...zweibeiner({ bein: 0.1, beinF: '#5a4a9a', beinT: 'stoff', armF: '#c8c0e8', armT: 'haut', breit: 0.22, hoch: 1.06, arm: 0.36, dick: 0.042, rechts: [teil(kugel(0.09, 9), 'glatt', '#d0b8ff', [0.04, -0.42, 0.08], { hell: 2 })] }).filter((_, i) => i % 2)] }),
};
