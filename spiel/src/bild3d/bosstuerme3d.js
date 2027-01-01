// Die beiden teuren Türme gegen Bosse: Drachenbaliste und Seelenbrecher, samt Meisterwegen und Geschossen. Aufbau wie in tuerme3d.js und meister3d.js.
import { wulst, kasten, rohr, kegel, kugel, zacke, teil, rundum, HOLZ, DUNKELHOLZ, EISEN, GOLD } from './baukasten.js';
import { schlauch, leib, platte, beide } from './figur.js';
import { sockel, reifen, wimpel } from './tuerme3d.js';
import { ELEMENT } from '../farben.js';

const PI = Math.PI, liegt = [PI / 2, 0, 0], SILBER = '#dbe6f2', BEIN = '#efe4c8', NACHT = '#2c2438';
const ring = (r, d, ort, farbe, dreh = [0, 0, 0], hell = 1, feld = 'gold') => teil(wulst(r, d, 8, 26), feld, farbe, ort, { r: dreh, hell });
/** Zwei schwere Wurfarme mit Sehne. */
const arme = (weite, z, y, farbe, dick = 0.055) => beide((v) => [teil(schlauch([[v * 0.06, y, z, dick], [v * weite * 0.5, y + 0.02, z + 0.05, dick * 0.85], [v * weite * 0.85, y + 0.02, z - 0.09, dick * 0.6], [v * weite, y + 0.04, z - 0.2, dick * 0.3]], 9, { fein: 4 }), 'holz', farbe), teil(rohr(dick * 0.95, dick * 0.95, 0.06, 10), 'platte', EISEN, [v * weite * 0.36, y + 0.02, z + 0.035], { r: [0, 0, PI / 2] }), teil(kasten(0.016, 0.016, Math.hypot(weite, 0.24)), 'glatt', '#fff0d0', [v * weite * 0.5, y + 0.04, z - 0.32], { r: [0, v * Math.atan2(weite, 0.24), 0] })]);
const bolzen = (l, spitze, farbe) => [teil(rohr(0.032, 0.032, l, 8), 'holz', '#d8b884', [0, 0, 0], { r: liegt }), teil(kegel(0.085, 0.26, 4), 'platte', spitze, [0, 0, l / 2 + 0.1], { r: liegt, hell: 1.4 }), ...[0, PI / 2].map((q) => teil(platte([[-0.075, 0], [0.075, 0], [0.055, 0.17], [-0.055, 0.17]], 0.012, 0), 'feder', farbe, [0, 0, -l / 2], { r: [PI / 2, 0, q] }))];
/** Drachenschädel, Blick nach vorn. */
const schaedel = (y, z, g = 1, auge = '#ff5a2a') => [teil(kugel(0.13 * g, 14), 'glatt', BEIN, [0, y, z], { s: [0.95, 0.8, 1.05] }), teil(leib([[-0.02, 0.1 * g, 0.075 * g], [0.14 * g, 0.075 * g, 0.055 * g], [0.25 * g, 0.045 * g, 0.035 * g]], 10, { fein: 2 }), 'glatt', '#e4d8b8', [0, y - 0.03, z + 0.05], { r: liegt }), ...beide((v) => [teil(kugel(0.032 * g, 8), 'glatt', auge, [v * 0.07 * g, y + 0.03, z + 0.1 * g], { hell: 2.1 }), teil(schlauch([[v * 0.08 * g, y + 0.07 * g, z - 0.05, 0.035 * g], [v * 0.19 * g, y + 0.15 * g, z - 0.14, 0.024 * g], [v * 0.2 * g, y + 0.27 * g, z - 0.2, 0.002]], 7, { fein: 3 }), 'glatt', '#c8b48a'), ...[0.1, 0.17, 0.23].map((q) => teil(kegel(0.014 * g, 0.06 * g, 5), 'glatt', '#fffaf0', [v * 0.05 * g, y - 0.09 * g, z + 0.05 + q * g], { r: [PI, 0, 0] }))])];

export const BOSSTURM = {
  // schweres Belagerungsgeschütz auf Balkenlafette, vorn ein Drachenschädel
  baliste: (st) => ({
    kopf: 0.62, muendung: 1.0, hoehe: 1.35, vor: 0.75, wehen: [wimpel('#a01a34', GOLD, 0.62), [-0.36, 1.12, -0.3]], fest: [
      ...sockel(st, ELEMENT.baliste, '#9a8c80'), ...rundum(4, (x, z) => teil(schlauch([[x * 0.42, 0.18, z * 0.42, 0.06], [x * 0.24, 0.42, z * 0.24, 0.055], [x * 0.1, 0.58, z * 0.1, 0.06]], 8), 'holz', '#7a4a2c'), PI / 4), ...rundum(4, (x, z) => teil(kasten(0.13, 0.1, 0.13), 'platte', EISEN, [x * 0.41, 0.21, z * 0.41]), PI / 4), teil(rohr(0.2, 0.24, 0.08, 14), 'platte', '#4e4a52', [0, 0.58, 0]), reifen(0.21, 0.025, 0.55, GOLD), teil(rohr(0.016, 0.02, 0.8, 6), 'holz', DUNKELHOLZ, [-0.36, 0.8, -0.3]),
    ], dreh: [
      teil(kasten(0.2, 0.12, 0.98), 'holz', '#8a5232', [0, 0.09, 0.05]), ...beide((v) => [teil(kasten(0.045, 0.16, 1.0), 'platte', '#5a5660', [v * 0.115, 0.11, 0.05]), ring(0.13, 0.026, [v * 0.16, 0.06, -0.34], '#8d8a96', [0, PI / 2, 0], 1, 'platte'), teil(rohr(0.022, 0.022, 0.1, 7), 'gold', GOLD, [v * 0.19, 0.06, -0.34], { r: [0, 0, PI / 2] })]), ...[-0.18, 0.12, 0.42].map((z) => teil(kasten(0.27, 0.05, 0.06), 'gold', GOLD, [0, 0.17, z])),
      ...arme(0.52 + st * 0.03, 0.4, 0.2, st > 1 ? '#a8323e' : '#94603a'), ...schaedel(0.12, 0.56, 0.9 + st * 0.08), ...(st > 0 ? beide((v) => [teil(kegel(0.03, 0.2, 5), 'glatt', BEIN, [v * 0.17, 0.2, 0.2], { r: [0, 0, -v * 0.9] })]) : []),
    ], werke: [{ teile: bolzen(0.72 + st * 0.05, '#fff4e0', '#c82a44'), ort: [0, 0.27, 0.24], art: 'schub', weit: 0.34, amKopf: true }],
  }),
  // schwarze Säule, deren Klauen einen gefangenen Seelenstein halten
  seelenbrecher: (st) => ({
    kopf: 1.02, muendung: 1.15, hoehe: 1.6, schwebt: true, funken: '#ff9ae8', glanz: 1.15, fest: [
      ...sockel(st, ELEMENT.seelenbrecher, '#6a5a74'), teil(leib([[0.19, 0.32, 0.32], [0.28, 0.24, 0.24], [0.5, 0.15, 0.15], [0.72, 0.18, 0.18], [0.78, 0.24, 0.24], [0.82, 0.18, 0.18]], 6, { fein: 2 }), 'fels', NACHT, [0, 0, 0], { flach: true }), ...[0.34, 0.5, 0.66].map((y, i) => ring(0.235 - i * 0.03, 0.014, [0, y, 0], ELEMENT.seelenbrecher, liegt, 1.8, 'glatt')),
      ...rundum(4, (x, z) => [teil(schlauch([[x * 0.2, 0.72, z * 0.2, 0.06], [x * 0.4, 0.92, z * 0.4, 0.05], [x * 0.38, 1.18, z * 0.38, 0.036], [x * 0.17, 1.4 + st * 0.03, z * 0.17, 0.002]], 9, { fein: 4 }), 'platte', '#4a3c5c'), teil(kugel(0.045, 8), 'gold', GOLD, [x * 0.4, 0.93, z * 0.4])], PI / 4), ...(st > 0 ? rundum(4, (x, z) => teil(zacke(0.055), 'kristall', ELEMENT.seelenbrecher, [x * 0.42, 0.3, z * 0.42], { s: [0.8, 1.9, 0.8], hell: 1.8, flach: true })) : []),
    ], dreh: [
      teil(zacke(0.17 + st * 0.02), 'kristall', '#ff7ade', [0, 0.08, 0], { s: [0.8, 1.35, 0.8], hell: 1.8, flach: true }), teil(kugel(0.09, 12), 'glatt', '#ffffff', [0, 0.08, 0], { hell: 2 }), ...(st > 1 ? rundum(3, (x, z) => teil(zacke(0.045), 'kristall', '#ffd0f4', [x * 0.24, 0.1, z * 0.24], { s: [0.7, 1.6, 0.7], hell: 2, flach: true })) : []),
    ],
  }),
};

export const BOSSWEG = {
  baliste: [
    // Königsjäger: überschwere Sehne, gekrönter Schädel
    (s) => ({ dreh: [
      teil(kasten(0.26, 0.14, 1.12), 'holz', '#5a2c24', [0, 0.09, 0.08]), ...beide((v) => [teil(kasten(0.05, 0.2, 1.14), 'platte', '#6a6070', [v * 0.15, 0.12, 0.08]), ring(0.16, 0.034, [v * 0.21, 0.08, -0.38], GOLD, [0, PI / 2, 0]), teil(kegel(0.04, 0.24, 5), 'gold', GOLD, [v * 0.22, 0.24, 0.28], { r: [0, 0, -v * 0.9] })]), ...arme(0.64 + s * 0.03, 0.42, 0.24, '#b8303e', 0.075), ...arme(0.46, 0.62, 0.2, '#7a2430', 0.05), ...schaedel(0.14, 0.72, 1.15 + s * 0.08, '#ffd24a'),
      ...rundum(5 + s, (x, z) => teil(kegel(0.03, 0.15, 4), 'gold', GOLD, [x * 0.12, 0.34, 0.68 + z * 0.12], { hell: 1.3 })), ...(s > 1 ? [ring(0.13, 0.02, [0, 0.27, 0.68], GOLD, liegt, 1.3)] : []),
    ], werke: [{ teile: bolzen(0.95, '#ffe08a', '#ffd24a'), ort: [0, 0.32, 0.26], art: 'schub', weit: 0.38, amKopf: true }, ...(s > 0 ? [{ teile: [teil(rohr(0.07, 0.07, 0.07, 10), 'gold', GOLD, [0, 0, 0], { r: [0, 0, PI / 2] }), teil(rohr(0.016, 0.016, 0.24, 6), 'platte', EISEN, [0.06, 0.09, 0])], ort: [0.2, 0.12, -0.42], art: 'schlag', weit: 2.4, amKopf: true }] : [])] }),
    // Himmelsspeer: schlank und steil, Schwingen statt Schädel
    (s) => ({ muendung: 1.3, hoehe: 1.6, dreh: [
      teil(kasten(0.12, 0.09, 1.25), 'holz', '#8a6a4a', [0, 0.2, 0.12], { r: [-0.28, 0, 0] }), teil(kasten(0.07, 0.04, 1.3), 'platte', SILBER, [0, 0.26, 0.13], { r: [-0.28, 0, 0] }), ...arme(0.5 + s * 0.03, 0.52, 0.34, '#d8e4f0', 0.045), teil(rohr(0.1, 0.16, 0.18, 12), 'platte', '#5a6474', [0, 0.06, -0.06]),
      ...beide((v) => [0, 1, 2, ...(s > 0 ? [3] : [])].map((i) => teil(platte([[-0.05, 0], [0.05, 0], [0.055, 0.34], [0, 0.48 - i * 0.05], [-0.05, 0.32]], 0.02, 0.005), 'feder', i % 2 ? '#ff9aa8' : '#fff4f0', [v * (0.12 + i * 0.02), 0.2 - i * 0.02, -0.18 - i * 0.03], { r: [-0.45, 0, -v * (0.6 + i * 0.27)] }))), ...(s > 1 ? [teil(zacke(0.075), 'kristall', '#ff6a7a', [0, 0.5, -0.1], { s: [0.8, 1.6, 0.8], hell: 1.9, flach: true })] : []),
    ], werke: [{ teile: bolzen(0.85, '#e8f6ff', '#ffffff'), ort: [0, 0.38, 0.3], dreh: [-0.28, 0, 0], art: 'schub', weit: 0.3, amKopf: true }] }),
  ],
  seelenbrecher: [
    // Seelenfresser: ein Rachen um den Stein
    (s) => ({ hoehe: 1.95, dreh: [
      teil(kugel(0.2, 16), 'glatt', '#ff4ac8', [0, 0.1, 0], { hell: 1.7 }), teil(kugel(0.1, 12), 'glatt', '#14060f', [0, 0.1, 0.12]), ...rundum(8 + s * 2, (x, y) => teil(kegel(0.035, 0.18, 5), 'glatt', BEIN, [x * 0.23, 0.1 + y * 0.23, 0.12], { r: [0.5 * -y + PI / 2, 0, x * 0.5] })), ring(0.25, 0.045, [0, 0.1, 0.06], NACHT, [0, 0, 0], 1, 'platte'), ...beide((v) => [teil(schlauch([[v * 0.2, 0.24, 0, 0.05], [v * 0.4, 0.38, -0.04, 0.036], [v * 0.42, 0.62 + s * 0.05, 0.04, 0.002]], 8, { fein: 4 }), 'platte', '#4a3c5c')]),
    ], werke: s > 0 ? [{ teile: rundum(5, (x, z) => teil(zacke(0.045), 'kristall', '#ff9ae8', [x * 0.42, 0, z * 0.42], { s: [0.8, 1.6, 0.8], hell: 1.9, flach: true })), ort: [0, 0.62, 0], art: 'kreisel', tempo: 0.8 }] : [] }),
    // Königssiegel: gebrochene Krone über einem Siegelring
    (s) => ({ hoehe: 1.95, dreh: [
      teil(zacke(0.16), 'kristall', '#ff7ade', [0, 0.02, 0], { s: [0.8, 1.2, 0.8], hell: 1.8, flach: true }), ring(0.24, 0.036, [0, 0.36, 0], GOLD, liegt), ...rundum(5 + s, (x, z) => [teil(kegel(0.05, 0.2 + s * 0.03, 4), 'gold', GOLD, [x * 0.24, 0.48, z * 0.24], { hell: 1.2 }), teil(kugel(0.032, 7), 'glatt', '#ff5ad0', [x * 0.24, 0.6 + s * 0.02, z * 0.24], { hell: 2 })]), ...(s > 1 ? [ring(0.34, 0.016, [0, 0.3, 0], '#ff9ae8', liegt, 1.9, 'glatt')] : []),
    ], werke: [{ teile: [ring(0.4, 0.02, [0, 0, 0], GOLD, liegt, 1.2), ...rundum(6, (x, z) => teil(kasten(0.07, 0.03, 0.07), 'glatt', '#ff9ae8', [x * 0.4, 0, z * 0.4], { hell: 1.9 }))], ort: [0, 0.6, 0], art: 'schweb', tempo: 0.6 }] }),
  ],
};

export const BOSSGESCHOSS = {
  baliste: () => bolzen(0.85, '#ffffff', '#ff5a6a'),
  seelenbrecher: () => [teil(zacke(0.11), 'kristall', '#ff7ade', [0, 0, 0], { s: [0.8, 0.8, 2], hell: 2, flach: true }), teil(kugel(0.06, 8), 'glatt', '#ffffff', [0, 0, 0.05], { hell: 2.1 })],
};
