// Acht weitere Türme und die vier Kombi-Türme. Aufbau wie in tuerme3d.js: fest, dreh, kopf, muendung, wehen.
import * as T from '../../lib/three.min.js';
import { wulst, kasten, rohr, kegel, kugel, zacke, brocken, teil, rundum, STEIN, HOLZ, DUNKELHOLZ, EISEN, GOLD, EIS } from './baukasten.js';
import { ELEMENT } from '../farben.js';
import { schlauch, leib, platte, setz, beide } from './figur.js';

const PI = Math.PI;
const ring = (r, d, feld, farbe, ort, dreh = [0, 0, 0], hell = 1) => teil(wulst(r, d, 8, 26), feld, farbe, ort, { r: dreh, hell });
const liegt = [PI / 2, 0, 0];
/** Kette aus einzelnen Gliedern zwischen zwei Punkten, in der Mitte durchhängend. */
const kette = (a, b, n, farbe, hang = 0.08) => Array.from({ length: n }, (_, i) => { const q = (i + 0.5) / n; return ring(0.026, 0.008, 'platte', farbe, [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - Math.sin(q * PI) * hang, a[2] + (b[2] - a[2]) * q], [i % 2 ? PI / 2 : 0, Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2, 0]); });

/** `sockel`, `reifen`, `wimpel` kommen von tuerme3d.js, damit alle Türme denselben Unterbau haben. */
export const neueTuerme = ({ sockel, reifen, wimpel }) => ({
  // Dreibein mit Winde, darauf eine schwere Harpune mit Widerhaken
  harpune: (st) => ({
    kopf: 0.74, muendung: 0.86, hoehe: 1.15, vor: 0.55, fest: [
      ...sockel(st, ELEMENT.harpune, '#8fa0a4'), ...rundum(3, (x, z) => teil(schlauch([[x * 0.38, 0.18, z * 0.38, 0.055], [x * 0.2, 0.48, z * 0.2, 0.05], [x * 0.04, 0.7, z * 0.04, 0.06]], 8), 'holz', '#8a5a34'), 0.5), ...rundum(3, (x, z) => teil(kugel(0.065, 9), 'platte', EISEN, [x * 0.38, 0.2, z * 0.38]), 0.5), reifen(0.2, 0.025, 0.45, EISEN, 'platte'), teil(rohr(0.1, 0.12, 0.08, 12), 'platte', '#5a6672', [0, 0.7, 0]),
      ...(st > 0 ? kette([0.38, 0.24, 0.3], [-0.38, 0.24, 0.3], 11, '#b8c4d0', 0.02) : []),
    ], dreh: [
      teil(kasten(0.17, 0.13, 0.62), 'holz', '#a06a3c', [0, 0.09, -0.02]), teil(kasten(0.12, 0.05, 0.66), 'platte', '#5a6672', [0, 0.17, 0]), ...beide((s) => [ring(0.12, 0.028, 'platte', '#7d8a98', [s * 0.13, 0.06, -0.2], [0, PI / 2, 0]), teil(rohr(0.02, 0.02, 0.1, 7), 'gold', GOLD, [s * 0.16, 0.06, -0.2], { r: [0, 0, PI / 2] }), teil(schlauch([[s * 0.07, 0.13, 0.2, 0.03], [s * 0.28, 0.15, 0.13, 0.024], [s * 0.4, 0.17, -0.06, 0.01]], 7), 'platte', '#8d99a8')]), teil(rohr(0.085, 0.085, 0.2, 12), 'fell', '#d8c498', [0, 0.06, -0.2], { r: [0, 0, PI / 2] }),
      teil(rohr(0.022, 0.022, 0.8, 8), 'platte', '#c8d4e0', [0, 0.23, 0.12], { r: liegt }), teil(kegel(0.055 + st * 0.006, 0.2, 4), 'platte', '#eef4fa', [0, 0.23, 0.6], { r: liegt, hell: 1.2 }), ...beide((s) => [teil(schlauch([[s * 0.02, 0.23, 0.56, 0.018], [s * 0.1, 0.23, 0.47, 0.012], [s * 0.12, 0.23, 0.39, 0.001]], 6), 'platte', '#dfe8f2')]), teil(zacke(0.045), 'kristall', ELEMENT.harpune, [0, 0.3, -0.16], { hell: 1.8, flach: true }),
    ],
  }),
  // flache Eisenplatte im Weg, aus der beim Auslösen Stacheln fahren
  falle: (st) => ({
    kopf: -0.2, hoehe: 0.3, falle: true, fest: [
      teil(kasten(0.86, 0.035, 0.86), 'fels', '#6a645c', [0, 0.018, 0]), teil(rohr(0.36, 0.38, 0.03, 24), 'platte', '#59636e', [0, 0.045, 0]), ring(0.345, 0.018, 'platte', st > 1 ? GOLD : '#98a4b0', [0, 0.06, 0], liegt), ring(0.21, 0.01, 'glatt', ELEMENT.falle, [0, 0.063, 0], liegt, 1.5 + st * 0.2),
      ...rundum(8, (x, z) => teil(kugel(0.02, 7), 'platte', '#c8d2dc', [x * 0.29, 0.062, z * 0.29])), ...rundum(4, (x, z, a) => teil(kasten(0.14, 0.03, 0.09), 'platte', '#7a8490', [x * 0.46, 0.045, z * 0.46], { r: [0, PI / 2 - a, 0] }), PI / 4),
      ...Array.from({ length: st + 1 }, (_, i) => teil(kasten(0.03, 0.02, 0.07), 'glatt', '#ffe08a', [(i - st / 2) * 0.06, 0.05, 0.4], { hell: 1.7 })),
    ], dreh: [teil(kegel(0.06, 0.34 + st * 0.04, 6), 'platte', '#e8eef6', [0, 0.17, 0]), ...rundum(6 + st, (x, z) => teil(kegel(0.042, 0.28 + st * 0.03, 6), 'platte', '#d4dce6', [x * 0.24, 0.14, z * 0.24], { r: [z * 0.2, 0, -x * 0.2] }))],
  }),
  // Messinggestell mit großer Linse, die das Licht eines Kristalls bündelt
  linse: (st) => ({
    kopf: 0.84, muendung: 1.08, hoehe: 1.4, vor: 0.24, glanz: 1.1, fest: [
      ...sockel(st, ELEMENT.linse, '#d8cdb8'), teil(leib([[0.19, 0.3, 0.3], [0.26, 0.28, 0.28], [0.34, 0.14, 0.14], [0.66, 0.1, 0.1], [0.74, 0.17, 0.17], [0.8, 0.19, 0.19]], 14, { fein: 2 }), 'gold', '#d8a24a'), reifen(0.15, 0.02, 0.36, '#fff0c0'), reifen(0.12, 0.018, 0.62, '#fff0c0'), ...rundum(4, (x, z) => teil(schlauch([[x * 0.34, 0.2, z * 0.34, 0.035], [x * 0.26, 0.42, z * 0.26, 0.025], [x * 0.11, 0.56, z * 0.11, 0.018]], 7), 'gold', '#b8843a'), PI / 4),
    ], dreh: [
      ring(0.235, 0.032, 'gold', GOLD, [0, 0.26, 0.09]), teil(kugel(0.215, 16), 'kristall', '#bfefff', [0, 0.26, 0.09], { s: [1, 1, 0.3], hell: 1.5 }), teil(kugel(0.1, 12), 'glatt', '#ffffff', [0, 0.26, 0.13], { s: [1, 1, 0.35], hell: 1.9 }), ...beide((s) => [teil(schlauch([[s * 0.1, 0.0, 0, 0.03], [s * 0.27, 0.1, 0.03, 0.026], [s * 0.255, 0.26, 0.09, 0.03]], 8), 'gold', '#c8923e')]),
      teil(zacke(0.1 + st * 0.012), 'kristall', ELEMENT.linse, [0, 0.27, -0.17], { s: [0.8, 1.3, 0.8], hell: 1.9, flach: true }), ...(st > 0 ? [ring(0.15, 0.014, 'gold', '#fff0c0', [0, 0.26, 0.25])] : []), ...(st > 1 ? [ring(0.1, 0.012, 'gold', '#fff0c0', [0, 0.26, 0.34]), ...rundum(6, (x, y) => teil(zacke(0.03), 'kristall', ELEMENT.linse, [x * 0.29, 0.26 + y * 0.29, 0.09], { hell: 1.9, flach: true }))] : []),
    ],
  }),
  // schwarzer Obelisk in Ketten, darüber ein geschlossenes Siegel
  bann: (st) => ({
    kopf: 1.2, muendung: 1.2, hoehe: 1.55, schwebt: true, funken: '#e0b0ff', glanz: 1.2, fest: [
      ...sockel(st, ELEMENT.bann, '#7a7088'), teil(leib([[0.19, 0.25, 0.25], [0.26, 0.2, 0.2], [0.9, 0.12, 0.12], [1.06, 0.002, 0.002]], 4, { fein: 1, eckig: 4 }), 'fels', '#4a4060'), ...[0.4, 0.56, 0.72].map((y, i) => teil(platte([[-0.05, 0], [0, 0.05], [0.05, 0], [0, -0.05]], 0.02, 0), 'glatt', ELEMENT.bann, [0, y, 0.2 - i * 0.022], { hell: 1.9 })),
      ...rundum(4, (x, z) => [teil(rohr(0.04, 0.055, 0.42, 6), 'platte', '#5a5470', [x * 0.52, 0.38, z * 0.52]), teil(kugel(0.055, 9), 'gold', GOLD, [x * 0.52, 0.61, z * 0.52]), ...kette([x * 0.52, 0.56, z * 0.52], [x * 0.14, 0.82, z * 0.14], 7, '#c8b8e0', 0.05)], PI / 4),
    ], dreh: [ring(0.2, 0.024, 'gold', '#f0d8ff', [0, 0.12, 0], [0, 0, 0], 1.4), ring(0.2, 0.018, 'gold', '#f0d8ff', [0, 0.12, 0], [0, PI / 2, 0], 1.4), teil(kugel(0.1 + st * 0.012, 12), 'glatt', ELEMENT.bann, [0, 0.12, 0], { hell: 1.9 }), ...rundum(4 + st, (x, z) => teil(zacke(0.032), 'kristall', '#f0d8ff', [x * 0.26, 0.12, z * 0.26], { s: [0.7, 1.7, 0.7], hell: 1.8, flach: true }))],
  }),
  // drehbarer Silberspiegel in Löwenpranken
  spiegel: (st) => ({
    kopf: 0.62, muendung: 0.98, hoehe: 1.4, vor: 0.12, glanz: 0.98, fest: [
      ...sockel(st, ELEMENT.spiegel, '#dfe4ec'), teil(leib([[0.19, 0.33, 0.33], [0.25, 0.32, 0.32], [0.32, 0.2, 0.2], [0.5, 0.14, 0.14], [0.6, 0.2, 0.2]], 16, { fein: 2 }), 'glatt', '#f2f4f8'), reifen(0.21, 0.022, 0.32, '#c8d4e4', 'platte'), ...rundum(4, (x, z) => [teil(kugel(0.07, 9), 'platte', '#b8c6d8', [x * 0.3, 0.24, z * 0.3], { s: [1.2, 0.8, 1.2] })]),
    ], dreh: [
      ...beide((s) => [teil(schlauch([[s * 0.06, 0.0, 0, 0.045], [s * 0.3, 0.12, 0, 0.036], [s * 0.35, 0.38, 0, 0.022], [s * 0.3, 0.6, 0.02, 0.002]], 8, { fein: 3 }), 'platte', '#a8b8cc')]), teil(kugel(0.275, 20), 'kristall', '#e8f6ff', [0, 0.36, 0], { s: [1, 1.12, 0.1], hell: 1.35 }), teil(kugel(0.2, 16), 'glatt', '#ffffff', [-0.03, 0.4, 0.02], { s: [0.75, 0.9, 0.09], hell: 1.6 }),
      teil(wulst(0.285, 0.03, 9, 30), 'gold', st > 1 ? GOLD : '#d8dee8', [0, 0.36, 0], { s: [1, 1.12, 1] }), teil(zacke(0.06), 'kristall', ELEMENT.spiegel, [0, 0.72, 0], { s: [0.8, 1.4, 0.8], hell: 1.8, flach: true }), ...(st > 0 ? rundum(6, (x, y) => teil(kugel(0.024, 7), 'glatt', ELEMENT.spiegel, [x * 0.285, 0.36 + y * 0.32, 0.03], { hell: 1.8 })) : []),
    ],
  }),
  // kleines Fachwerkhaus mit Schranke und großer Münze
  zoll: (st) => ({
    kopf: 1.02, hoehe: 1.35, steht: true, wehen: [wimpel('#2f9a5a', GOLD, 0.66), [0.3, 1.34, -0.2]], fest: [
      ...sockel(st, ELEMENT.zoll, '#cbb894'), teil(kasten(0.54, 0.4, 0.46), 'ziegel', '#efe2c4', [0, 0.4, -0.06]), ...beide((s) => [teil(kasten(0.045, 0.42, 0.045), 'holz', DUNKELHOLZ, [s * 0.265, 0.41, 0.17]), teil(kasten(0.045, 0.42, 0.045), 'holz', DUNKELHOLZ, [s * 0.265, 0.41, -0.28]), teil(kasten(0.44, 0.035, 0.68), 'schindel', '#b8502e', [s * 0.17, 0.72, -0.06], { r: [0, 0, -s * 0.72] })]), teil(kasten(0.56, 0.045, 0.045), 'holz', DUNKELHOLZ, [0, 0.6, 0.175]), teil(kasten(0.17, 0.26, 0.03), 'holz', '#7a4a28', [-0.1, 0.33, 0.18]), teil(kasten(0.12, 0.12, 0.03), 'glatt', '#ffd87a', [0.13, 0.43, 0.18], { hell: 1.7 }),
      teil(rohr(0.028, 0.032, 0.42, 7), 'holz', DUNKELHOLZ, [0.4, 0.4, 0.38]), teil(rohr(0.022, 0.026, 0.72, 7), 'holz', '#f4f0e4', [0.06, 0.52, 0.4], { r: [0, 0, PI / 2 + 0.14] }), ...[-0.18, 0.02, 0.22].map((x) => teil(rohr(0.028, 0.028, 0.08, 7), 'glatt', '#d8402e', [x, 0.52 - (x - 0.06) * 0.14 - 0.0, 0.4], { r: [0, 0, PI / 2 + 0.14] })), teil(rohr(0.016, 0.018, 0.5, 6), 'holz', DUNKELHOLZ, [0.3, 1.1, -0.2]),
      ...Array.from({ length: 2 + st * 2 }, (_, i) => teil(rohr(0.055, 0.055, 0.02, 12), 'gold', GOLD, [-0.38 + (i % 2) * 0.02, 0.22 + i * 0.022, 0.3], { hell: 1.2 })),
    ], dreh: [teil(rohr(0.155 + st * 0.015, 0.155 + st * 0.015, 0.045, 22), 'gold', GOLD, [0, 0.12, 0], { r: liegt, hell: 1.25 }), ring(0.12, 0.012, 'gold', '#fff0b0', [0, 0.12, 0.026], [0, 0, 0], 1.4), teil(zacke(0.06), 'gold', '#fff0b0', [0, 0.12, 0.03], { s: [1, 1, 0.4], hell: 1.5 })],
  }),
  // Wachhaus mit Zinnen, Schilden und offenem Tor. Die Wachen selbst laufen frei.
  posten: (st) => ({
    hoehe: 1.15, wehen: [wimpel('#2f62d8', GOLD, 0.7 + st * 0.1), [0, 1.5, -0.1]], fest: [
      ...sockel(st, ELEMENT.posten, '#a8a49c'), teil(kasten(0.6, 0.62, 0.5), 'ziegel', '#b4aea2', [0, 0.5, -0.06]), teil(kasten(0.7, 0.07, 0.6), 'fels', '#8f887c', [0, 0.83, -0.06]), ...[-0.28, 0, 0.28].flatMap((x) => [-0.31, 0.19].map((z) => teil(kasten(0.13, 0.13, 0.11), 'fels', '#b8b1a4', [x, 0.92, z]))), teil(platte([[-0.12, 0], [0.12, 0], [0.12, 0.24], [0, 0.36], [-0.12, 0.24]], 0.03, 0), 'glatt', '#1a1614', [0, 0.2, 0.2]),
      ...[-0.07, 0, 0.07].map((x) => teil(rohr(0.01, 0.01, 0.16, 5), 'platte', '#8d96a3', [x, 0.47, 0.225])), ...beide((s) => [teil(platte([[-0.075, 0.08], [0.075, 0.08], [0.075, -0.02], [0, -0.11], [-0.075, -0.02]], 0.025, 0.008), 'platte', st > 1 ? GOLD : '#4a74d8', [s * 0.21, 0.56, 0.205]), teil(zacke(0.03), 'gold', GOLD, [s * 0.21, 0.55, 0.235], { s: [1, 1.2, 0.5], hell: 1.4 }), teil(rohr(0.016, 0.016, 0.62, 6), 'holz', HOLZ, [s * 0.36, 0.5, 0.2], { r: [0, 0, -s * 0.12] }), teil(kegel(0.034, 0.12, 4), 'platte', '#e8eef6', [s * 0.4, 0.86, 0.2], { r: [0, 0, -s * 0.12] })]), teil(rohr(0.018, 0.022, 0.68, 6), 'holz', DUNKELHOLZ, [0, 1.2, -0.1]),
    ],
  }),
  // zwei Menhire tragen einen Bogen, darin dreht sich ein Wirbel
  tor: (st) => ({
    kopf: 0.68, muendung: 0.7, hoehe: 1.4, wirbelt: true, glanz: 0.7, fest: [
      ...sockel(st, ELEMENT.tor, '#8c98a8'), ...beide((s) => [teil(leib([[0.18, 0.13, 0.15], [0.5, 0.11, 0.13], [0.96, 0.09, 0.11], [1.02, 0.1, 0.12]], 6, { fein: 2 }), 'fels', '#7e8a9c', [s * 0.36, 0, 0], { flach: true }), ...[0.36, 0.56, 0.76].map((y) => teil(kasten(0.05, 0.1, 0.02), 'glatt', ELEMENT.tor, [s * 0.36, y, 0.13 - y * 0.02], { hell: 1.8 }))]),
      teil(leib([[-0.52, 0.09, 0.12], [-0.3, 0.11, 0.13], [0.3, 0.11, 0.13], [0.52, 0.09, 0.12]], 6, { fein: 2 }), 'fels', '#8a96a8', [0, 1.09, 0], { r: [0, 0, PI / 2], flach: true }), teil(zacke(0.09 + st * 0.015), 'kristall', ELEMENT.tor, [0, 1.27, 0], { s: [0.8, 1.5, 0.8], hell: 1.9, flach: true }), ...(st > 0 ? beide((s) => [teil(zacke(0.055), 'kristall', ELEMENT.tor, [s * 0.38, 1.22, 0], { s: [0.8, 1.6, 0.8], hell: 1.8, flach: true })]) : []),
    ], dreh: [teil(kugel(0.24, 18), 'glatt', '#2a5ae0', [0, 0, 0], { s: [1, 1.25, 0.1], hell: 1.4 }), ...[0, 1, 2].map((i) => teil(schlauch(Array.from({ length: 6 }, (_, k) => { const a = i * 2.094 + k * 0.6, r = 0.05 + k * 0.038; return [Math.cos(a) * r, Math.sin(a) * r, 0.03, 0.018 - k * 0.002]; }), 6), 'glatt', '#d8f0ff', [0, 0, 0], { hell: 2 })), teil(kugel(0.05, 9), 'glatt', '#ffffff', [0, 0, 0.03], { hell: 2 })],
  }),

  // ---------- Kombi-Türme ----------
  // Eisnadel im Kupferring, Blitze laufen am Eis hinauf
  polarsturm: () => ({
    kopf: 1.05, muendung: 1.25, hoehe: 1.6, schwebt: true, funken: '#c8f0ff', sinkt: true, glanz: 1.2, fest: [
      ...sockel(2, ELEMENT.polarsturm, '#dbe8f6'), teil(leib([[0.19, 0.36, 0.36], [0.3, 0.28, 0.28], [0.7, 0.17, 0.17], [0.86, 0.26, 0.26], [0.92, 0.2, 0.2]], 8, { fein: 2 }), 'kristall', '#bfe8ff', [0, 0, 0], { hell: 1.2, flach: true }), ...[0.36, 0.46, 0.56, 0.66].map((y, i) => ring(0.29 - i * 0.03, 0.028, 'platte', '#f0a060', [0, y, 0], liegt)),
      ...rundum(6, (x, z, a, i) => teil(leib([[0, 0.075, 0.07], [0.32, 0.07, 0.06], [0.56 + (i % 2) * 0.14, 0.002, 0.002]], 6, { fein: 1 }), 'kristall', EIS, [x * 0.38, 0.18, z * 0.38], { r: [z * 0.3, 0, -x * 0.3], hell: 1.4, flach: true })), ...rundum(4, (x, z) => [teil(rohr(0.03, 0.04, 0.56, 7), 'platte', '#59607a', [x * 0.56, 0.42, z * 0.56]), teil(kugel(0.07, 10), 'kristall', '#a8a4ff', [x * 0.56, 0.74, z * 0.56], { hell: 1.9 })], PI / 4),
    ], dreh: [teil(leib([[-0.16, 0.002, 0.002], [0.1, 0.19, 0.18], [0.3, 0.16, 0.16], [0.78, 0.002, 0.002]], 6, { fein: 1 }), 'kristall', '#c8f4ff', [0, 0, 0], { hell: 1.7, flach: true }), ring(0.3, 0.028, 'platte', '#f0a060', [0, 0.16, 0], [PI / 2 - 0.3, 0, 0]), ring(0.36, 0.018, 'glatt', '#a8a4ff', [0, 0.16, 0], [PI / 2 + 0.4, 0, 0], 1.9), ...rundum(5, (x, z) => teil(zacke(0.055), 'kristall', '#a8a4ff', [x * 0.36, 0.16 + x * 0.12, z * 0.36], { hell: 1.9, flach: true }))],
  }),
  // dickbäuchiger Mörser auf Giftfässern
  seuchenmoerser: () => ({
    kopf: 0.54, muendung: 0.95, hoehe: 1.25, blubb: '#9dff4a', glanz: 0.7, vorn: 0, vor: 0.3, fest: [
      ...sockel(2, ELEMENT.seuchenmoerser, '#7c8470'), teil(rohr(0.4, 0.44, 0.3, 16), 'ziegel', '#5f6a54', [0, 0.34, 0]), reifen(0.41, 0.03, 0.48, '#b8863a'), ...rundum(8, (x, z, a) => teil(kasten(0.09, 0.12, 0.03), 'glatt', '#9dff4a', [x * 0.42, 0.34, z * 0.42], { r: [0, PI / 2 - a, 0], hell: 1.8 })),
      ...rundum(4, (x, z) => [teil(leib([[0.1, 0.09, 0.09], [0.24, 0.12, 0.12], [0.38, 0.09, 0.09]], 12, { fein: 2 }), 'holz', '#7a5230', [x * 0.62, 0, z * 0.62]), reifen(0.11, 0.012, 0.3, EISEN, 'platte').translate(x * 0.62, 0, z * 0.62), teil(rohr(0.08, 0.08, 0.02, 12), 'glatt', '#9dff4a', [x * 0.62, 0.385, z * 0.62], { hell: 1.9 })], PI / 4),
    ], dreh: [
      ...beide((s) => [teil(platte([[-0.2, 0], [0.2, 0], [0.12, 0.3], [-0.08, 0.3]], 0.06, 0.012), 'platte', '#6a5a44', [s * 0.27, 0, 0], { r: [0, PI / 2, 0] }), teil(kugel(0.055, 9), 'gold', GOLD, [s * 0.31, 0.22, 0])]),
      ...setz([teil(leib([[-0.3, 0.02, 0.02], [-0.27, 0.17, 0.17], [-0.12, 0.25, 0.25], [0.06, 0.23, 0.23], [0.26, 0.19, 0.19], [0.32, 0.25, 0.25], [0.4, 0.25, 0.25], [0.405, 0.17, 0.17]], 20, { fein: 2 }), 'platte', '#5a7a4a'), ...[-0.1, 0.1].map((y) => ring(0.235, 0.022, 'gold', GOLD, [0, y, 0], liegt)), teil(rohr(0.165, 0.165, 0.02, 18), 'glatt', '#b8ff5a', [0, 0.4, 0], { hell: 2 }), ...rundum(3, (x, z) => teil(schlauch([[x * 0.2, 0.38, z * 0.2, 0.028], [x * 0.25, 0.24, z * 0.25, 0.026], [x * 0.24, 0.12, z * 0.24, 0.02]], 6), 'glatt', '#8dff3a', [0, 0, 0], { hell: 1.7 }))], [0, 0.26, 0.02], [0.72, 0, 0]),
    ],
  }),
  // große Bronzeglocke im schwarzen Joch
  grabesglocke: () => ({
    kopf: 0.82, muendung: 0.4, hoehe: 1.45, stampft: true, tief: 0.2, glanz: 0.35, fest: [
      ...sockel(2, ELEMENT.grabesglocke, '#6e6478'), teil(rohr(0.36, 0.4, 0.05, 20), 'platte', '#4a4256', [0, 0.23, 0]), ring(0.28, 0.022, 'glatt', '#c878ff', [0, 0.262, 0], liegt, 1.9), ...beide((s) => [teil(schlauch([[s * 0.44, 0.18, 0, 0.1, 0.12], [s * 0.42, 0.6, 0, 0.075, 0.1], [s * 0.4, 1.12, 0, 0.07, 0.09], [s * 0.2, 1.36, 0, 0.06, 0.08], [0, 1.42, 0, 0.055, 0.075]], 9, { fein: 4 }), 'fels', '#4e465e'), teil(kegel(0.055, 0.26, 6), 'platte', '#2f2a3a', [s * 0.36, 1.42, 0], { r: [0, 0, -s * 0.5] }), teil(zacke(0.05), 'kristall', '#c878ff', [s * 0.44, 0.72, 0.1], { s: [0.8, 1.6, 0.6], hell: 1.9, flach: true })]), teil(kugel(0.09, 11), 'glatt', '#efe6cf', [0, 1.46, 0.07], { s: [1, 1.05, 0.9] }), ...beide((s) => [teil(kugel(0.022, 7), 'glatt', '#c878ff', [s * 0.035, 1.47, 0.148], { hell: 2.2 })]),
    ], dreh: [teil(leib([[-0.36, 0.33, 0.33], [-0.31, 0.29, 0.29], [-0.16, 0.22, 0.22], [0.06, 0.18, 0.18], [0.18, 0.13, 0.13], [0.22, 0.03, 0.03]], 22, { fein: 3 }), 'gold', '#c8924a'), ...[[-0.3, 0.3], [-0.12, 0.215], [0.08, 0.18]].map(([y, r]) => ring(r, 0.016, 'gold', '#ffe0a0', [0, y, 0], liegt)), ...rundum(6, (x, z) => teil(zacke(0.03), 'glatt', '#c878ff', [x * 0.25, -0.21, z * 0.25], { hell: 2 })), teil(rohr(0.02, 0.02, 0.3, 6), 'platte', '#6a6476', [0, 0.36, 0]), teil(kugel(0.075, 10), 'platte', '#6a6476', [0, -0.38, 0])],
  }),
  // hoher Fels mit Nest, obenauf ein goldener Adler
  adlerhorst: () => ({
    kopf: 1.22, muendung: 1.5, hoehe: 1.75, vor: 0.2, glanz: 1.45, wehen: [wimpel('#1f9a6a', GOLD, 0.95), [-0.34, 1.66, -0.24]], fest: [
      ...sockel(2, ELEMENT.adlerhorst, '#c8bfa8'), teil(leib([[0.18, 0.36, 0.34], [0.5, 0.25, 0.24], [0.86, 0.2, 0.19], [1.04, 0.29, 0.28], [1.1, 0.26, 0.26]], 9, { fein: 2 }), 'fels', '#a89c84', [0, 0, 0], { flach: true }), ...rundum(3, (x, z, a) => teil(brocken(0.14), 'fels', '#94886e', [x * 0.36, 0.24, z * 0.36], { flach: true })), ...rundum(14, (x, z, a, i) => teil(rohr(0.014, 0.018, 0.34, 5), 'holz', i % 2 ? '#c08a4a' : '#8a5a30', [x * 0.29, 1.12 + (i % 3) * 0.02, z * 0.29], { r: [0.25 * z, -a + PI / 2, PI / 2 + 0.2 - (i % 2) * 0.4] })), teil(rohr(0.26, 0.2, 0.06, 14), 'fell', '#e0c890', [0, 1.12, 0]),
      ...rundum(3, (x, z) => teil(kasten(0.13, 0.03, 0.13), 'holz', HOLZ, [x * 0.27, 0.4 + (x + 1) * 0.16, z * 0.27])), teil(rohr(0.016, 0.02, 0.62, 6), 'holz', DUNKELHOLZ, [-0.34, 1.38, -0.24]), teil(zacke(0.04), 'gold', GOLD, [-0.34, 1.72, -0.24], { s: [0.8, 1.5, 0.8] }),
    ], dreh: [
      teil(kugel(0.15, 13), 'feder', '#e8b84a', [0, 0.16, -0.02], { s: [0.9, 1.15, 1.05], hell: 1.1 }), teil(kugel(0.1, 12), 'feder', '#fff6e0', [0, 0.35, 0.07], { hell: 1.15 }), teil(schlauch([[0, 0.36, 0.14, 0.036], [0, 0.35, 0.22, 0.026], [0, 0.3, 0.255, 0.002]], 7), 'glatt', '#ff9a2e'), ...beide((s) => [teil(kugel(0.018, 7), 'glatt', '#1ee6a0', [s * 0.055, 0.38, 0.145], { hell: 2.1 }), ...[0, 1, 2, 3].map((i) => teil(platte([[-0.045, 0], [0.045, 0], [0.05, 0.3], [0, 0.42 - i * 0.05], [-0.05, 0.3]], 0.018, 0.005), 'feder', i % 2 ? '#c8923a' : '#f0c860', [s * (0.1 + i * 0.03), 0.18 - i * 0.03, -0.04 - i * 0.02], { r: [-0.35, 0, -s * (0.7 + i * 0.28)] }))]), ...[-0.06, 0, 0.06].map((x) => teil(kasten(0.05, 0.016, 0.26), 'feder', '#c8923a', [x, 0.06, -0.24], { r: [0.3, x * 3, 0] })),
    ],
  }),
});

/** Geschosse der neuen Türme. */
export const NEUGESCHOSS = {
  harpune: () => [teil(rohr(0.022, 0.022, 0.6, 7), 'platte', '#c8d4e0', [0, 0, 0], { r: liegt }), teil(kegel(0.065, 0.2, 4), 'platte', '#ffffff', [0, 0, 0.36], { r: liegt, hell: 1.4 }), ...beide((s) => [teil(schlauch([[s * 0.02, 0, 0.32, 0.018], [s * 0.11, 0, 0.2, 0.002]], 5), 'platte', '#dfe8f2')])],
  seuchenmoerser: () => [teil(kugel(0.15, 10), 'platte', '#5a7a4a'), ring(0.15, 0.02, 'gold', GOLD, [0, 0, 0]), teil(kugel(0.1, 9), 'glatt', '#b8ff5a', [0, 0.08, 0], { hell: 2 })],
  adlerhorst: () => [teil(platte([[-0.05, -0.2], [0.05, -0.2], [0.03, 0.12], [0, 0.26], [-0.03, 0.12]], 0.02, 0.004), 'feder', '#ffd86a', [0, 0, 0], { r: liegt, hell: 1.7 }), teil(zacke(0.05), 'kristall', '#5affc8', [0, 0, 0.18], { s: [0.8, 0.8, 1.8], hell: 2, flach: true })],
};

/** Wache des Wachpostens. */
export const WACHE = () => ({ hoehe: 0.8, rumpf: [
  teil(leib([[0.3, 0.13, 0.1], [0.42, 0.14, 0.11], [0.56, 0.17, 0.12], [0.64, 0.12, 0.1]], 12, { fein: 2 }), 'platte', '#b8c4d4'), teil(kasten(0.2, 0.26, 0.02), 'stoff', '#2f62d8', [0, 0.42, 0.115]), teil(kugel(0.1, 12), 'haut', '#e8b88a', [0, 0.74, 0.01]), teil(leib([[0.73, 0.115, 0.115], [0.8, 0.11, 0.11], [0.87, 0.05, 0.05], [0.9, 0.005, 0.005]], 14, { fein: 2 }), 'platte', '#d4dce8'), teil(kasten(0.02, 0.1, 0.16), 'feder', '#d83a2e', [0, 0.92, -0.02]), teil(kasten(0.03, 0.09, 0.03), 'platte', '#d4dce8', [0, 0.72, 0.11]),
], glieder: [-1, 1].flatMap((v) => [
  [[teil(rohr(0.05, 0.045, 0.28, 8), 'leder', '#5a4030', [0, -0.14, 0]), teil(kasten(0.09, 0.06, 0.15), 'platte', '#8d99a8', [0, -0.28, 0.03])], [v * 0.075, 0.31, 0], 'bein', v > 0 ? 0 : PI],
  [[teil(rohr(0.045, 0.04, 0.26, 8), 'platte', '#98a6b8', [v * 0.02, -0.12, 0.02]), teil(kugel(0.07, 10), 'platte', GOLD, [0, 0.01, 0]), ...(v < 0 ? [teil(rohr(0.15, 0.15, 0.03, 18), 'platte', '#2f62d8', [-0.03, -0.18, 0.12], { r: liegt }), ring(0.15, 0.014, 'gold', GOLD, [-0.03, -0.18, 0.137]), teil(zacke(0.04), 'gold', GOLD, [-0.03, -0.18, 0.14], { hell: 1.3 })] : [teil(rohr(0.014, 0.014, 0.8, 6), 'holz', HOLZ, [0.03, -0.12, 0.12], { r: [0.1, 0, 0] }), teil(kegel(0.035, 0.15, 4), 'platte', '#f0f6ff', [0.03, 0.34, 0.165], { r: [0.1, 0, 0], hell: 1.3 })])], [v * 0.19, 0.6, 0], v < 0 ? 'halten' : 'arm', 0],
]) });

/** Bodenzeichen der neuen Fähigkeiten. */
export const NEUNATUR = {
  wall: () => rundum(7, (x, z, a, i) => { const p = platte([[-0.2, 0], [0.2, 0], [0.2, 0.42], [0, 0.6], [-0.2, 0.42]], 0.045, 0.012).rotateY(PI / 2 - a); return [teil(p.translate(x * 1.05, 0, z * 1.05), 'gold', i % 2 ? '#ffe9a0' : '#fff6d8', [0, 0, 0], { hell: 1.25 }), teil(zacke(0.08), 'kristall', '#ffd84a', [x * 1.11, 0.32, z * 1.11], { s: [0.8, 1.6, 0.8], hell: 2, flach: true })]; }),
  dickicht: () => Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, r = 1.35 * Math.sqrt((i + 0.6) / 11), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.5 + (i % 4) * 0.12; return [teil(schlauch([[x, 0, z, 0.075], [x + 0.14, h * 0.5, z - 0.06, 0.06], [x - 0.02, h * 0.9, z + 0.1, 0.035], [x + 0.2, h * 1.1, z + 0.05, 0.002]], 7), 'rinde', '#5a7a3a'), ...[0.35, 0.65, 0.95].map((q, k) => teil(brocken(0.1 - k * 0.018), 'laub', ['#4fa83a', '#7cdd45', '#3a8a30'][(i + k) % 3], [x + 0.08 - k * 0.03, h * q, z + 0.03 * k], { s: [1.3, 0.7, 1.1] })), teil(kegel(0.022, 0.13, 5), 'glatt', '#e8d8b0', [x + 0.17, h * 0.55, z], { r: [0, 0, -1] })]; }).flat(),
  knochen: () => rundum(10, (x, z, a, i) => { const r = 0.95 + (i % 2) * 0.16, h = 0.62 + (i % 3) * 0.14; return [teil(schlauch([[x * r, 0, z * r, 0.075], [x * r * 1.12, h * 0.5, z * r * 1.12, 0.06], [x * r * 0.98, h * 0.85, z * r * 0.98, 0.045], [x * r * 0.7, h * 1.05, z * r * 0.7, 0.002]], 7), 'glatt', i % 2 ? '#efe6cf' : '#d8ceb4'), ...(i % 5 === 0 ? [teil(kugel(0.12, 10), 'glatt', '#efe6cf', [x * r * 1.05, 0.14, z * r * 1.05]), ...beide((s) => [teil(kugel(0.026, 6), 'glatt', '#5affc0', [x * r * 1.05 - z * s * 0.045 + x * 0.1, 0.16, z * r * 1.05 + x * s * 0.045 + z * 0.1], { hell: 2.2 })])] : [])]; }),
};
