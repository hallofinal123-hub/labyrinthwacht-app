// Himmelsfeuer: Raketengestell gegen Flieger, samt Meisterwegen und Rakete. Aufbau wie in bosstuerme3d.js.
import { wulst, kasten, rohr, kegel, kugel, zacke, teil, rundum, DUNKELHOLZ, EISEN, GOLD } from './baukasten.js';
import { schlauch, leib, platte, beide } from './figur.js';
import { sockel, reifen, wimpel } from './tuerme3d.js';
import { ELEMENT } from '../farben.js';

const PI = Math.PI, HOCH = 0.62, ROT = '#d8402e', liegt = [PI / 2, 0, 0], SCHIEF = [PI / 2 - HOCH, 0, 0], KIPP = [-HOCH, 0, 0], C = Math.cos(HOCH), S = Math.sin(HOCH);
/** Punkt im schräg gestellten Gestell: x quer, h über dem Boden des Gestells, l entlang der Schussrichtung. */
const im = (x, h, l, y0 = 0.16) => [x, y0 + h * C + l * S, -h * S + l * C];
const raster = (sp, ze, dx, dh) => Array.from({ length: sp * ze }, (_, i) => [(i % sp - (sp - 1) / 2) * dx, (Math.floor(i / sp) - (ze - 1) / 2) * dh]);
const lafette = (b, farbe = '#5a5660') => [...beide((v) => [teil(platte([[-0.16, 0], [0.16, 0], [0.07, 0.34], [-0.07, 0.34]], 0.04, 0.006), 'platte', farbe, [v * b, -0.04, 0], { r: [0, PI / 2, 0] }), teil(rohr(0.055, 0.055, 0.07, 12), 'gold', GOLD, [v * (b + 0.02), 0.2, 0], { r: [0, 0, PI / 2] })]), teil(rohr(0.24, 0.27, 0.07, 18), 'platte', '#4e4a52', [0, -0.03, 0])];
const LADUNG = [raster(3, 1, 0.2, 0), raster(3, 2, 0.2, 0.17), raster(4, 2, 0.155, 0.17)];
/** Offene Startschiene: Holzbohle mit zwei Eisenkanten, auf der die Rakete liegt. */
const schiene = (x, h, l) => [teil(kasten(0.1, 0.035, l), 'holz', '#a8683a', im(x, h - 0.065, 0), { r: KIPP }), ...beide((v) => teil(kasten(0.014, 0.05, l), 'platte', '#a8a4b0', im(x + v * 0.05, h - 0.045, 0), { r: KIPP })), teil(kasten(0.12, 0.07, 0.03), 'platte', EISEN, im(x, h - 0.03, -l / 2), { r: KIPP })];
/** Ganze Rakete, die offen auf ihrer Schiene liegt. */
const rakete = (x, h, g = 1, farbe = ROT) => [teil(rohr(0.044 * g, 0.044 * g, 0.36 * g, 9), 'platte', '#f0e4c8', im(x, h, 0), { r: SCHIEF }), ...[-0.1, 0.1].map((q) => teil(rohr(0.047 * g, 0.047 * g, 0.03, 9), 'platte', farbe, im(x, h, q * g), { r: SCHIEF })), teil(kegel(0.058 * g, 0.15 * g, 9), 'platte', farbe, im(x, h, 0.25 * g), { r: SCHIEF, hell: 1.35 }), ...beide((v) => teil(kasten(0.07 * g, 0.012, 0.1 * g), 'platte', farbe, im(x + v * 0.055 * g, h, -0.15 * g), { r: KIPP })), teil(kasten(0.012, 0.075 * g, 0.1 * g), 'platte', farbe, im(x, h + 0.055 * g, -0.15 * g), { r: KIPP })];

export const HIMMELSTURM = {
  himmel: (st) => ({
    kopf: 0.62, muendung: 1.15, hoehe: 1.4, vor: 0.4, wehen: [wimpel('#c8401e', GOLD, 0.62), [-0.37, 1.14, -0.32]], fest: [
      ...sockel(st, ELEMENT.himmel, '#a09484'),
      // Holzbock: vier schräge Beine mit Streben, darauf der Drehkranz
      ...rundum(4, (x, z) => [teil(schlauch([[x * 0.42, 0.17, z * 0.42, 0.05], [x * 0.2, 0.57, z * 0.2, 0.044]], 6, { fein: 1, eckig: 4 }), 'holz', '#8a5630'), teil(kasten(0.13, 0.05, 0.13), 'platte', EISEN, [x * 0.42, 0.2, z * 0.42], { r: [0, PI / 4, 0] })], PI / 4), ...rundum(4, (x, z, a) => teil(kasten(0.46, 0.045, 0.04), 'holz', DUNKELHOLZ, [x * 0.24, 0.32, z * 0.24], { r: [0, PI / 2 - a, 0] })), teil(rohr(0.25, 0.28, 0.06, 12), 'bretter', '#a8683a', [0, 0.57, 0]), reifen(0.265, 0.018, 0.57, '#a8a4b0', 'platte'),
      teil(rohr(0.016, 0.02, 0.85, 6), 'holz', DUNKELHOLZ, [-0.37, 0.78, -0.32]), ...[0, 1, 2].slice(0, 1 + st).map((i) => teil(rohr(0.036, 0.036, 0.24, 8), 'platte', i % 2 ? ROT : '#f0e4c8', [0.4 - i * 0.09, 0.31, 0.38], { r: [-0.15, 0, -0.12] })),
      ...(st > 1 ? [teil(kasten(0.3, 0.2, 0.24), 'holz', '#7a4628', [0.02, 0.28, 0.43]), ...[-0.1, 0.1].map((x) => teil(kasten(0.035, 0.22, 0.26), 'platte', EISEN, [0.02 + x, 0.28, 0.43])), teil(kasten(0.1, 0.07, 0.02), 'glatt', '#ffb04a', [0.02, 0.29, 0.555], { hell: 2 }), teil(schlauch([[0.02, 0.38, 0.4, 0.016], [0.1, 0.5, 0.34, 0.014], [0.05, 0.62, 0.24, 0.012]], 5), 'seil', '#e2c48c')] : []), // Zündkasten
    ], dreh: [...lafette(0.3 + st * 0.02), ...[...new Set(LADUNG[st].map(([x]) => x))].flatMap((x) => [...new Set(LADUNG[st].map(([, h]) => h))].flatMap((h) => schiene(x, h, 0.72))), ...[-0.26, 0.22].flatMap((q) => [teil(kasten(0.56 + st * 0.03, 0.045, 0.05), 'holz', DUNKELHOLZ, im(0, LADUNG[st][0][1] - 0.1, q), { r: KIPP })]),
      ...(st > 0 ? beide((v) => [teil(kasten(0.045, 0.4, 0.06), 'holz', '#8a5630', im(v * 0.31, 0, -0.26), { r: KIPP }), teil(kasten(0.045, 0.4, 0.06), 'holz', '#8a5630', im(v * 0.31, 0, 0.22), { r: KIPP }), ...Array.from({ length: 7 }, (_, i) => { const a = -0.5 + i * 0.28; return teil(kasten(0.03, 0.05, 0.05), 'gold', GOLD, [v * 0.345, 0.2 - Math.cos(a) * 0.2, Math.sin(a) * 0.2], { r: [-a, 0, 0] }); }), teil(schlauch([-0.5, 0, 0.5, 1.2].map((a) => [v * 0.34, 0.2 - Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0.02]), 6), 'platte', '#a8a4b0')]) : []), // Neigebock mit Zahnbogen
      ...(st > 1 ? [teil(kasten(0.66, 0.1, 0.12), 'platte', '#4e4a52', im(0, 0.02, -0.42), { r: KIPP }), ...LADUNG[2].map(([x, h]) => teil(schlauch([[...im(x, 0.05, -0.4), 0.012], [...im(x * 1.02, h * 1.3, -0.46), 0.012], [...im(x, h, -0.34), 0.01]], 5), 'glatt', '#ffb04a', [0, 0, 0], { hell: 1.6 }))] : [])],
    werke: [{ teile: LADUNG[st].flatMap(([x, h]) => rakete(x, h, st > 1 ? 0.92 : 1)), ort: [0, 0, 0], art: 'schub', weit: 0.2, amKopf: true }],
  }),
};

export const HIMMELSWEG = {
  himmel: [
    // Sternenhagel: Fächer aus einzelnen Röhren, je Stufe eine Reihe mehr
    (s) => { const reihen = [7, 6, 6].slice(0, s + 1), da = reihen.flatMap((n, r) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) / (n - 1) * 1.15, r])), rohrort = ([a, r]) => [Math.sin(a) * 0.36, 0.13 * r - 0.02 - Math.abs(a) * 0.05, a]; return { hoehe: 1.6, dreh: [
      ...lafette(0.3), teil(platte([[-0.12, -0.2], [0.12, -0.2], [0.4, 0.14], [0.3, 0.2], [-0.3, 0.2], [-0.4, 0.14]], 0.05, 0.01), 'holz', '#8a5232', im(0, -0.1, 0), { r: SCHIEF }), ...da.flatMap((o) => { const [x, h, a] = rohrort(o), q = [teil(rohr(0.046, 0.05, 0.52, 9), 'platte', o[1] % 2 ? '#8a3a28' : '#6a3428'), teil(wulst(0.048, 0.011, 5, 12), 'gold', GOLD, [0, 0.25, 0], { r: liegt }), teil(wulst(0.052, 0.01, 5, 12), 'platte', '#a8a4b0', [0, -0.12, 0], { r: liegt })]; return q.map((t) => t.rotateZ(-a * 0.75).rotateX(SCHIEF[0]).translate(...im(x, h, 0.04))); }),
      ...(s > 1 ? beide((v) => [teil(schlauch([[...im(v * 0.3, 0.1, -0.2), 0.04], [...im(v * 0.52, 0.26, 0), 0.03], [...im(v * 0.6, 0.44, 0.3), 0.003]], 6, { eckig: 3 }), 'gold', GOLD)]) : []),
    ], werke: [{ teile: da.flatMap((o) => { const [x, h, a] = rohrort(o); return [teil(rohr(0.034, 0.034, 0.1, 8), 'platte', '#f0e4c8', [0, 0.27, 0]), teil(kegel(0.046, 0.12, 8), 'platte', '#ff8a2a', [0, 0.37, 0], { hell: 1.35 })].map((t) => t.rotateZ(-a * 0.75).rotateX(SCHIEF[0]).translate(...im(x, h, 0.04))); }), ort: [0, 0, 0], art: 'schub', weit: 0.16, amKopf: true }] }; },
    // Wurmtöter: eine einzige gerippte Lanze im Stützjoch
    (s) => { const l = 1.0 + s * 0.1, g = 0.12 + s * 0.012; return { hoehe: 1.7, dreh: [
      ...lafette(0.32, '#4a4450'), ...beide((v) => [teil(schlauch([[v * 0.3, 0.05, -0.1, 0.06], [...im(v * 0.3, 0.02, 0.1), 0.05], [...im(v * 0.2, 0.26, 0.16), 0.03]], 6, { fein: 2, eckig: 4 }), 'platte', '#5a5462')]), teil(leib([[-l * 0.42, 0.18, 0.09], [l * 0.2, 0.2, 0.09]], 6, { fein: 1 }), 'holz', '#5a3a30', im(0, -0.14, 0), { r: SCHIEF }), ...[-0.22, 0.14].map((q) => teil(wulst(g + 0.03, 0.026, 6, 18, PI), 'gold', GOLD, im(0, 0.03, q), { r: KIPP })),
      ...(s > 1 ? [teil(kugel(0.09, 12), 'glatt', '#efe4c8', im(0, 0.27, -0.1), { s: [0.95, 0.8, 1.1] }), ...beide((v) => [teil(kugel(0.026, 8), 'glatt', '#ff5a2a', im(v * 0.05, 0.3, -0.02), { hell: 2.1 }), teil(schlauch([[...im(v * 0.05, 0.31, -0.14), 0.03], [...im(v * 0.17, 0.42, -0.2), 0.02], [...im(v * 0.2, 0.62, -0.16), 0.002]], 7, { fein: 3 }), 'glatt', '#c8b48a')])] : []),
    ], werke: [{ teile: [teil(leib([[-l * 0.45, g * 0.7, g * 0.7], [-l * 0.4, g, g], [l * 0.3, g, g], [l * 0.36, g * 1.12, g * 1.12], [l * 0.44, g * 0.95, g * 0.95], [l * 0.72, 0.004, 0.004]], 14, { fein: 2 }), 'platte', '#c82a44', im(0, 0.03, 0), { r: SCHIEF }), ...Array.from({ length: 5 + s }, (_, i) => teil(wulst(g + 0.006, 0.02, 6, 18), 'platte', '#dbe6f2', im(0, 0.03, -l * 0.34 + i * l * 0.62 / (4 + s)), { r: KIPP })), ...rundum(4, (x, y, a) => teil(platte([[0, 0], [0.13, -0.06], [0.13, 0.08], [0, 0.2]], 0.022, 0.004), 'platte', '#8a1c30').rotateY(-a).translate(x * g, -l * 0.44, y * g).rotateX(SCHIEF[0]).translate(...im(0, 0.03, 0)), PI / 4)], ort: [0, 0, 0], art: 'schub', weit: 0.3, amKopf: true }] }; },
  ],
};

export const HIMMELSRAKETE = { himmel: () => [teil(rohr(0.045, 0.045, 0.3, 9), 'platte', '#f6ead0', [0, 0, 0], { r: liegt }), teil(kegel(0.06, 0.16, 9), 'platte', '#ff5a3a', [0, 0, 0.22], { r: liegt, hell: 1.6 }), ...rundum(3, (x, y, a) => teil(kasten(0.012, 0.08, 0.1), 'platte', ROT, [x * 0.06, y * 0.06, -0.12], { r: [0, 0, a + PI / 2] })), teil(zacke(0.05), 'glatt', '#ffd86a', [0, 0, -0.2], { s: [0.9, 0.9, 2.2], hell: 2.3 })] };
