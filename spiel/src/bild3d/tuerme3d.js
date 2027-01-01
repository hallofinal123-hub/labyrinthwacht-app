// Die zehn Türme. Jede Art hat ihr eigenes Material und eine eigene Silhouette, dazu Sockel, Stufenzeichen und Meisterwege.
import * as T from '../../lib/three.min.js';
import { wulst, kasten, rohr, kegel, kugel, zacke, brocken, teil, rundum, STEIN, HOLZ, DUNKELHOLZ, EISEN, GOLD, EIS } from './baukasten.js';
import { ELEMENT } from '../farben.js';
import { schlauch, leib, platte, setz, beide } from './figur.js';
import { neueTuerme } from './neutuerme3d.js';

const PI = Math.PI;
export { ELEMENT };
/** Heller oder dunkler Ton einer Farbe, damit Steine nicht alle gleich aussehen. */
export const ton = (farbe, v) => '#' + new T.Color(farbe).multiplyScalar(v).getHexString();
export const reifen = (r, d, y, farbe, feld = 'gold', hell = 1) => teil(wulst(r, d, 7, 22), feld, farbe, [0, y, 0], { r: [PI / 2, 0, 0], hell });
export const seiten = (f) => [0, 1, 2, 3].flatMap((i) => f(i).map((t) => t.rotateY(i * PI / 2)));

/** Gemauerter Sockel: Randsteine, Pflaster, ein leuchtendes Band in der Elementfarbe. Eckpfosten zeigen Stufe II und III. */
let ersatz = null;
/** Der Sockel aus Blender, solange ein Turm zusammengesetzt wird. */
export const setzeTurmsockel = (f) => { ersatz = f; };
export const sockel = (st, farbe, stein = STEIN) => (ersatz && st > 1 ? ersatz(st, farbe, stein) : [
  teil(kasten(0.94, 0.1, 0.94), 'fels', '#5f5b56', [0, 0.05, 0]), teil(kasten(0.74, 0.06, 0.74), 'ziegel', stein, [0, 0.17, 0]),
  ...seiten((s) => [-0.345, -0.115, 0.115, 0.345].map((x, i) => teil(kasten(0.215, 0.1 + ((i + s) % 2) * 0.02, 0.13), 'fels', ton(stein, [0.92, 1.05, 0.98, 0.86][(i + s) % 4]), [x, 0.15, 0.4]))),
  ...seiten(() => [teil(kasten(0.66, 0.02, 0.035), 'glatt', farbe, [0, 0.203, 0.312], { hell: st > 0 ? 1.55 : 1.31 })]), teil(kasten(0.46, 0.17, 0.04), 'metall', '#2c3036', [0, 0.115, 0.47]),
  ...(st > 0 ? rundum(4, (x, z) => [teil(leib([[0.02, 0.1, 0.1], [0.14, 0.075, 0.075], [0.26, 0.07, 0.07], [0.3, 0.095, 0.095], [0.35, 0.09, 0.09]], 8, { fein: 1 }), 'platte', st > 1 ? GOLD : EISEN, [x * 0.57, 0, z * 0.57]), teil(st > 1 ? zacke(0.085) : kegel(0.08, 0.15, 8), st > 1 ? 'kristall' : 'platte', st > 1 ? farbe : '#b4bdca', [x * 0.57, st > 1 ? 0.48 : 0.42, z * 0.57], { s: st > 1 ? [0.8, 1.5, 0.8] : [1, 1, 1], hell: st > 1 ? 1.6 : 1, flach: st > 1 })], PI / 4) : []),
]);
/** Wehende Fahne an einer Stange. Das Tuch ist ein eigenes Teil, Drehpunkt an der Stange. */
export const stange = (x, z, unten, oben, metall = GOLD) => [teil(rohr(0.014, 0.018, oben - unten, 6), 'holz', DUNKELHOLZ, [x, (oben + unten) / 2, z]), teil(zacke(0.035), 'gold', metall, [x, oben + 0.03, z], { s: [0.8, 1.5, 0.8] })];
export const wimpel = (farbe, saum, k = 1) => [teil(platte([[0, 0], [0.4 * k, -0.05 * k], [0.29 * k, -0.12 * k], [0.4 * k, -0.2 * k], [0, -0.26 * k]], 0.01, 0.003), 'stoff', farbe), teil(platte([[0, 0], [0.06 * k, -0.008 * k], [0.06 * k, -0.252 * k], [0, -0.26 * k]], 0.018, 0.002), 'gold', saum)];

/** Am Sockel stehen die Stufen als Striche: I bis VI. Ab IV leuchten sie in der Farbe des Meisterwegs. */
const WEGFARBE = ['#ffb52e', '#6fd8ff'];
export const WEGMETALL = [GOLD, '#dbe6f2'];
export const marken = (stufe, weg) => Array.from({ length: stufe + 1 }, (_, i) => teil(kasten(0.036, 0.12, 0.03), 'glatt', weg === null ? '#ffe08a' : WEGFARBE[weg], [(i - stufe / 2) * 0.07, 0.115, 0.49], { hell: 1.7 }));

/** Ab Stufe IV wächst der Sockel zur Festung: Hörner (Weg 1) oder Zinnen mit Kugeln (Weg 2), dazu Banner, bei VI Strebepfeiler. */
export const festung = (stufe, weg, farbe) => [
  ...rundum(4, (x, z) => { const u = [x * 0.6, z * 0.6], h = 0.12 + (stufe - 3) * 0.07; return weg === 0
    ? [teil(leib([[0.02, 0.13, 0.13], [0.16, 0.1, 0.1], [0.2, 0.115, 0.115]], 9, { fein: 1 }), 'platte', ton(WEGMETALL[0], 0.8), [u[0], 0, u[1]]), teil(schlauch([[u[0], 0.18, u[1], 0.085], [u[0] * 1.12, 0.3 + h * 0.5, u[1] * 1.12, 0.07], [u[0] * 1.1, 0.32 + h, u[1] * 1.1, 0.05], [u[0] * 0.92, 0.6 + h * 1.15, u[1] * 0.92, 0.003]], 9, { fein: 4 }), 'gold', '#ffd45a'), teil(wulst(0.078, 0.016, 6, 14), 'gold', WEGMETALL[0], [u[0] * 1.09, 0.3 + h * 0.4, u[1] * 1.09], { r: [PI / 2, 0, 0] })]
    : [teil(kasten(0.15, 0.2, 0.15), 'platte', ton(WEGMETALL[1], 0.8), [u[0], 0.12, u[1]]), teil(leib([[0.2, 0.062, 0.062], [0.28 + h, 0.05, 0.05]], 8, { fein: 1 }), 'platte', WEGMETALL[1], [u[0], 0, u[1]]), teil(leib([[0.26 + h, 0.05, 0.05], [0.3 + h, 0.1, 0.1], [0.34 + h, 0.1, 0.1]], 8, { fein: 1 }), 'platte', '#8fa4b8', [u[0], 0, u[1]]), teil(kugel(0.078, 12), 'glatt', farbe, [u[0], 0.42 + h, u[1]], { hell: 1.8 }), ...rundum(3, (c, s) => teil(kegel(0.014, 0.13, 5), 'platte', WEGMETALL[1], [u[0] + c * 0.075, 0.41 + h, u[1] + s * 0.075], { r: [-s * 0.3, 0, c * 0.3] }))]; }, PI / 4),
  teil(platte([[-0.15, 0.17], [0.15, 0.17], [0.15, -0.12], [0, -0.2], [-0.15, -0.12]], 0.014, 0.004), 'stoff', farbe, [0, 0.43, 0.5], { r: [-0.08, 0, 0] }), teil(rohr(0.02, 0.02, 0.38, 7), 'gold', WEGMETALL[weg], [0, 0.6, 0.49], { r: [0, 0, PI / 2] }), teil(zacke(0.06), 'gold', WEGMETALL[weg], [0, 0.44, 0.515], { s: [1, 1.4, 0.4], hell: 1.3 }),
  ...(stufe > 4 ? rundum(4, (x, z) => [teil(kasten(Math.abs(z) > 0.5 ? 0.2 : 0.1, 0.3, Math.abs(x) > 0.5 ? 0.2 : 0.1), 'gold', WEGMETALL[weg], [x * 0.5, 0.3, z * -0.5]), teil(zacke(0.07), 'kristall', farbe, [x * 0.5, 0.54, z * -0.5], { s: [0.8, 1.6, 0.8], hell: 1.8, flach: true })]) : []),
];
/** Ab Stufe V schwebt ein Ring um den Turm, bei VI krönt ihn ein großer Kristall. */
export const krone = (stufe, weg, farbe) => [
  reifen(0.52, 0.02, 0, WEGMETALL[weg], 'gold', 1.25), ...rundum(stufe > 4 ? 6 : 4, (x, z) => (weg === 0 ? teil(zacke(0.065), 'kristall', farbe, [x * 0.52, 0, z * 0.52], { s: [0.7, 2.1, 0.7], hell: 1.8, flach: true }) : teil(kugel(0.055, 8), 'glatt', farbe, [x * 0.52, 0, z * 0.52], { hell: 1.9 }))),
  ...(stufe > 4 ? rundum(6, (x, z) => teil(kegel(0.025, 0.14, 4), 'gold', WEGMETALL[weg], [x * 0.6, 0, z * 0.6], { r: [z * PI / 2, 0, -x * PI / 2] }), 0.52) : []),
];
/** Stufen VII bis IX: Pfeiler mit Klingen (Aufgabe 1) oder Lampen (Aufgabe 2), ab VIII kreisen Splitter, auf IX trägt der Turm einen Stern. Farbe und Form unterscheiden sich, damit man beides auch ohne Farbe erkennt. */
export const SPEZFARBE = ['#ff8a3a', '#5ff0ff'];
export const zier = (stufe, spez, hoch) => {
  const f = SPEZFARBE[spez], n = stufe - 5, h = Math.max(0.32, hoch * (0.5 + n * 0.1)), metall = spez ? '#cfe6f2' : '#ffd45a';
  return {
    fest: [
      ...rundum(4, (x, z) => { const u = [x * 0.66, z * 0.66]; return [teil(leib([[0, 0.1, 0.1], [0.08, 0.07, 0.07], [h * 0.8, 0.045, 0.045], [h * 0.86, 0.09, 0.09], [h * 0.92, 0.09, 0.09]], 8, { fein: 1 }), 'platte', metall, [u[0], 0, u[1]]), spez ? teil(kugel(0.115, 12), 'glatt', f, [u[0], h + 0.06, u[1]], { hell: 2 }) : teil(zacke(0.12), 'kristall', f, [u[0], h + 0.16, u[1]], { s: [0.55, 2.4, 0.55], hell: 2, flach: true })]; }, PI / 4),
      ...Array.from({ length: n }, (_, i) => teil(zacke(0.085), 'kristall', f, [(i - (n - 1) / 2) * 0.2, 0.14, 0.56], { s: [1, 1.3, 0.6], hell: 2, flach: true })),
    ],
    kreis: n > 1 && [reifen(0.74, 0.018, 0, metall, 'gold', 1.4), ...rundum(n > 2 ? 8 : 4, (x, z) => (spez ? teil(kugel(0.075, 10), 'glatt', f, [x * 0.74, 0, z * 0.74], { hell: 2 }) : teil(zacke(0.085), 'kristall', f, [x * 0.74, 0, z * 0.74], { s: [0.6, 2, 0.6], hell: 2, flach: true })))],
    stern: n > 2 && [teil(zacke(0.2), 'kristall', '#fff2c0', [0, 0, 0], { s: [0.7, 1.6, 0.7], hell: 2.2, flach: true }), ...rundum(6, (x, z) => teil(kegel(0.045, 0.3, 4), 'gold', metall, [x * 0.24, 0, z * 0.24], { r: [z * PI / 2, 0, -x * PI / 2], hell: 1.5 }))],
  };
};
export const meisterfahne = (weg, farbe) => ({ fest: stange(-0.42, -0.42, 0.25, 1.62, WEGMETALL[weg]), wehen: [wimpel(farbe, WEGMETALL[weg], 0.95), [-0.42, 1.58, -0.42]] });

// fest = Sockel, dreh = zielender Aufbau ab Höhe `kopf`, muendung = Abschusshöhe, wehen = Tuch im Wind mit Drehpunkt
export const TURM = {
  // flache Steinsperre mit Eisenbändern und angespitzten Pfählen
  barrikade: () => ({
    hoehe: 0.5, zusatz: [ // Hirnholz an den Balkenenden, Keile in den Fugen, frische Spitzen an den Pfählen
      ...beide((v) => [teil(rohr(0.058, 0.058, 0.03, 10), 'glatt', '#dcb27c', [v * 0.5, 0.45, 0], { r: [0, 0, PI / 2] }), ...[0.04, 0.022].map((r) => teil(wulst(r, 0.005, 4, 10), 'glatt', '#9a6a3a', [v * 0.517, 0.45, 0], { r: [0, PI / 2, 0] }))]),
      ...[-0.158, 0.158].flatMap((x) => beide((s) => [teil(platte([[-0.05, 0], [0.05, 0], [0.018, -0.26], [-0.018, -0.26]], 0.07, 0.008), 'holz', '#7a4e2a', [x, 0.46, s * 0.4]), teil(kasten(0.108, 0.022, 0.085), 'glatt', '#cfa06a', [x, 0.468, s * 0.4])])),
      ...[-0.36, -0.12, 0.12, 0.36].flatMap((x, i) => beide((s) => teil(kegel(0.021, 0.09, 6), 'glatt', '#ecd0a0', [x, 0.61 + (i % 2) * 0.05, s * 0.315], { r: [s * 0.85, 0, 0] }))),
    ], fest: [
      teil(kasten(0.96, 0.1, 0.96), 'fels', '#625e58', [0, 0.05, 0]),
      ...[-0.315, 0, 0.315].flatMap((x, i) => [-0.235, 0.235].map((z, j) => { const h = 0.26 + ((i + j) % 2) * 0.05; return teil(kasten(0.3, h, 0.45), 'fels', ['#aaa498', '#98928a', '#b8b1a4'][(i + j * 2) % 3], [x, 0.1 + h / 2, z], { r: [0, ((i * 2 + j) % 3 - 1) * 0.05, 0] }); })),
      ...[-0.3, 0.3].flatMap((x) => [teil(kasten(0.1, 0.03, 0.98), 'platte', '#4e545e', [x, 0.42, 0]), ...beide((s) => [teil(kasten(0.1, 0.32, 0.03), 'platte', '#4e545e', [x, 0.27, s * 0.48]), ...[0.18, 0.34].map((y) => teil(kugel(0.022, 7), 'platte', '#c4ccd8', [x, y, s * 0.5]))])]), teil(rohr(0.055, 0.065, 1.0, 8), 'rinde', '#8a5c36', [0, 0.45, 0], { r: [0, 0, PI / 2] }),
      ...[-0.36, -0.12, 0.12, 0.36].flatMap((x, i) => beide((s) => [teil(schlauch([[x, 0.36, s * 0.02, 0.034], [x + 0.02, 0.5, s * 0.16, 0.032], [x, 0.56 + (i % 2) * 0.05, s * 0.26, 0.022], [x, 0.62 + (i % 2) * 0.05, s * 0.33, 0.001]], 7, { fein: 2 }), 'holz', i % 2 ? '#c89458' : '#b07a42')])),
    ],
  }),
  // schmaler, hoher Holzturm mit Schindelrand und Wimpel
  pfeil: (st) => ({
    kopf: 1.08, muendung: 1.22, hoehe: 1.5, wehen: [wimpel(st > 1 ? '#2f62d8' : '#d8483a', GOLD, 0.8 + st * 0.12), [-0.24, 1.62 + st * 0.08, -0.24]], fest: [
      ...sockel(st, ELEMENT.pfeil), ...rundum(4, (x, z) => [teil(rohr(0.042, 0.055, 0.88, 7), 'holz', '#c08a4a', [x * 0.33, 0.62, z * 0.33], { r: [z * -0.17, 0, x * 0.17] })], PI / 4),
      ...[[0.36, 0.44], [0.62, 0.38]].flatMap(([y, b]) => seiten((i) => [teil(kasten(b, 0.045, 0.045), 'holz', HOLZ, [0, y + (i % 2) * 0.03, b * 0.52], { r: [0, 0, i % 2 ? 0.42 : -0.42] })])), teil(rohr(0.06, 0.08, 0.85, 7), 'holz', DUNKELHOLZ, [0, 0.62, 0]),
      ...[-0.05, 0.05].map((x) => teil(rohr(0.009, 0.009, 0.72, 5), 'holz', '#e8c080', [x, 0.56, 0.31], { r: [-0.13, 0, 0] })), ...[0, 1, 2, 3, 4].map((i) => teil(rohr(0.008, 0.008, 0.1, 5), 'holz', '#e8c080', [0, 0.28 + i * 0.13, 0.345 - i * 0.017], { r: [0, 0, PI / 2] })),
      teil(rohr(0.27, 0.5, 0.17, 4), 'schindel', st > 1 ? '#4a72c8' : '#c4523a', [0, 0.9, 0], { r: [0, PI / 4, 0], flach: true }), teil(kasten(0.54, 0.06, 0.54), 'holz', '#c08a4a', [0, 1.02, 0]), ...seiten(() => [-0.2, 0, 0.2].map((x) => teil(platte([[-0.07, 0], [0.07, 0], [0.07, 0.1], [0, 0.16], [-0.07, 0.1]], 0.02, 0.006), 'holz', x ? '#b07a42' : '#d09a58', [x, 1.03, 0.27]))), ...stange(-0.24, -0.24, 1.0, 1.62 + st * 0.08),
      ...(st > 0 ? seiten(() => [teil(rohr(0.075, 0.075, 0.03, 14), 'platte', GOLD, [0, 1.12, 0.3], { r: [PI / 2, 0, 0] }), teil(kugel(0.03, 8), 'platte', '#fff0c0', [0, 1.12, 0.32])]) : []),
    ], dreh: [
      teil(rohr(0.05, 0.09, 0.14, 10), 'platte', EISEN, [0, 0.06, 0]), teil(kasten(0.1, 0.08, 0.64), 'holz', DUNKELHOLZ, [0, 0.15, 0.02]), teil(kasten(0.13, 0.03, 0.12), 'platte', GOLD, [0, 0.2, 0.24]),
      ...beide((v) => [teil(schlauch([[0, 0.17, 0.24, 0.045], [v * 0.16, 0.18, 0.27, 0.036], [v * 0.29, 0.18, 0.16, 0.026], [v * 0.36, 0.19, 0.1, 0.014]], 8, { fein: 4 }), st > 0 ? 'gold' : 'holz', st > 0 ? GOLD : '#e0a552')]),
    ],
    sehne: [-1, 1].map((v) => teil(kasten(0.016, 0.016, Math.hypot(0.32, 1)), 'glatt', '#fff4d8', [v * 0.16, 0.19, -0.5], { r: [0, v * Math.atan2(0.32, 1), 0] })),
    bolzen: [
      teil(rohr(0.02, 0.02, 0.56, 6), 'holz', '#ffe0a0', [0, 0.22, 0.1], { r: [PI / 2, 0, 0] }), teil(kegel(0.055, 0.15, 6), 'platte', '#fff', [0, 0.22, 0.42], { r: [PI / 2, 0, 0], hell: st > 1 ? 1.6 : 1.1 }), ...[0, PI / 2].map((q) => teil(platte([[-0.05, 0], [0.05, 0], [0.04, 0.1], [-0.04, 0.1]], 0.006, 0), 'feder', '#ff6a5a', [0, 0.22, -0.1], { r: [PI / 2, 0, q] })),
      ...(st > 1 ? [-0.09, 0.09].map((x) => teil(kegel(0.04, 0.12, 4), 'metall', '#ffe9a0', [x, 0.2, 0.38], { r: [PI / 2, 0, 0], hell: 1.5 })) : []),
    ],
  }),
  // gedrungenes Bronzegeschütz mit Rädern und brennender Lunte
  kanone: (st) => ({
    kopf: 0.54, muendung: 0.74, hoehe: 1, glanz: 0.5, fest: [
      ...sockel(st, ELEMENT.kanone, '#a89a8c'), teil(leib([[0.19, 0.4, 0.4], [0.25, 0.43, 0.43], [0.4, 0.36, 0.36], [0.44, 0.4, 0.4], [0.5, 0.4, 0.4]], 14, { fein: 1 }), 'ziegel', '#8d7c70'), teil(rohr(0.37, 0.4, 0.05, 20), 'platte', '#c8883e', [0, 0.515, 0]),
      ...rundum(8, (x, z, a) => teil(kasten(0.1, 0.1, 0.03), 'glatt', '#ff7a1e', [x * 0.39, 0.34, z * 0.39], { r: [0, PI / 2 - a, 0], hell: 1.9 })), ...rundum(12, (x, z) => teil(kugel(0.022, 6), 'platte', '#ffd08a', [x * 0.385, 0.53, z * 0.385])),
      ...[[-0.36, 0.33, 0], [-0.26, 0.38, 0], [-0.38, 0.23, 0], [-0.33, 0.32, 0.1]].map(([x, z, y]) => teil(kugel(0.062, 11), 'platte', '#4a4650', [x, 0.25 + y, z])), ...(st > 0 ? [[0.36, 0.33, 0], [0.26, 0.38, 0], [0.38, 0.23, 0], [0.33, 0.32, 0.1]].map(([x, z, y]) => teil(kugel(0.062, 11), 'platte', st > 1 ? '#ff8a2a' : '#4a4650', [x, 0.25 + y, z], { hell: st > 1 ? 1.5 : 1 })) : []),
    ], dreh: [
      ...beide((s) => { const x = s * (0.245 + st * 0.035); return [teil(wulst(0.165, 0.03, 7, 22), 'holz', '#8a5228', [x, 0.16, -0.02], { r: [0, PI / 2, 0] }), ...rundum(6, (c, q) => teil(rohr(0.012, 0.012, 0.16, 5), 'holz', '#c08a4a', [x, 0.16 + q * 0.08, -0.02 + c * 0.08], { r: [Math.atan2(c, q), 0, 0] })), teil(kugel(0.04, 9), 'platte', GOLD, [x + s * 0.02, 0.16, -0.02]), teil(kasten(0.05, 0.2, 0.42), 'holz', '#6d4526', [x - s * 0.06, 0.16, -0.04])]; }),
      ...(st > 1 ? [-0.125, 0.125] : [0]).flatMap((x) => { const d = st > 1 ? 0.115 : 0.165 + st * 0.015; return setz([
        teil(leib([[-0.36, 0.01, 0.01], [-0.34, d * 0.75, d * 0.75], [-0.26, d * 1.22, d * 1.22], [-0.1, d * 1.14, d * 1.14], [0.12, d * 0.96, d * 0.96], [0.26, d * 0.98, d * 0.98], [0.32, d * 1.38, d * 1.38], [0.37, d * 1.38, d * 1.38], [0.375, d * 0.8, d * 0.8]], 18, { fein: 2 }), 'platte', '#c47a34'), ...[-0.18, 0.02, 0.2].map((y, i) => teil(wulst(d * [1.22, 1.08, 1.02][i], 0.018, 7, 22), 'gold', '#ffcf6a', [0, y, 0], { r: [PI / 2, 0, 0] })), teil(rohr(d * 0.82, d * 0.82, 0.02, 16), 'glatt', '#ff5a10', [0, 0.37, 0], { hell: 1.6 }), teil(rohr(d * 0.6, d * 0.6, 0.026, 16), 'glatt', '#1a0c06', [0, 0.374, 0]), teil(kugel(0.045, 8), 'gold', '#ffcf6a', [0, -0.38, 0]),
        teil(schlauch([[0, -0.22, -d * 1.1, 0.012], [0.02, -0.24, -d * 1.1 - 0.08, 0.011], [-0.01, -0.29, -d * 1.1 - 0.13, 0.009]], 5), 'fell', '#e8d8b0'), teil(kugel(0.032, 8), 'glatt', '#ffd24a', [-0.01, -0.3, -d * 1.1 - 0.15], { hell: 2.3 })], [x, 0.26, 0.07], [PI / 2 - 0.26, 0, 0]); }),
    ],
  }),
  // Marmorsockel im Eis, darüber eine schwebende Kristallnadel
  frost: (st) => ({
    kopf: 0.98, muendung: 1.2, hoehe: 1.65, schwebt: true, funken: '#9be8ff', sinkt: true, glanz: 1.25, fest: [
      ...sockel(st, ELEMENT.frost, '#e6ecf4'), ...rundum(9, (x, z, a, i) => { const l = 0.24 + (i * 5 % 4) * 0.05, g = platte([[-0.1, 0], [0.1, 0], [0.06, l * 0.7], [0, l], [-0.07, l * 0.55]], 0.03, 0.012); return [teil(g.rotateX(PI / 2).rotateY(PI / 2 - a).translate(x * 0.3, 0.23, z * 0.3), 'kristall', i % 2 ? '#c8f2ff' : '#9fe0fa', [0, 0, 0], { hell: 1.15 })]; }),
      teil(leib([[0.2, 0.29, 0.29], [0.28, 0.23, 0.23], [0.55, 0.15, 0.15], [0.7, 0.15, 0.15], [0.76, 0.25, 0.25], [0.82, 0.26, 0.26], [0.84, 0.2, 0.2]], 8, { fein: 2 }), 'ziegel', '#eef3fa'), reifen(0.255, 0.018, 0.8, '#8fdcff', 'platte', 1.32), ...rundum(8, (x, z, a, i) => teil(kegel(0.026, 0.13 + (i % 3) * 0.05, 5), 'kristall', '#d6f7ff', [x * 0.245, 0.73 - (i % 3) * 0.025, z * 0.245], { r: [PI, 0, 0], hell: 1.3 })),
      ...rundum(5 + st, (x, z, a, i) => { const h = 0.34 + (i % 3) * 0.12 + st * 0.06; return teil(leib([[0, 0.06, 0.06], [h * 0.6, 0.065, 0.06], [h, 0.002, 0.002]], 6, { fein: 1 }), 'kristall', EIS, [x * 0.31, 0.2, z * 0.31], { r: [z * 0.38, 0, -x * 0.38], hell: 1.4, flach: true }); }, PI / 5),
    ], dreh: [teil(leib([[-0.14, 0.002, 0.002], [0.12, 0.15, 0.14], [0.3, 0.13, 0.13], [0.7, 0.002, 0.002]], 6, { fein: 1 }), 'kristall', '#a6ecff', [0, 0, 0], { hell: 1.75, flach: true }), teil(leib([[0.0, 0.002, 0.002], [0.16, 0.075, 0.075], [0.5, 0.002, 0.002]], 6, { fein: 1 }), 'glatt', '#f0fcff', [0, 0, 0.1], { hell: 1.7, flach: true }), ...rundum(3 + st, (x, z) => teil(zacke(0.055), 'kristall', '#d6f7ff', [x * 0.26, 0.16, z * 0.26], { s: [0.9, 2.2, 0.9], hell: 1.8, flach: true }))],
  }),
  // gotische Giftküche: Spitztürme, leuchtendes Fenster, davor der große Kessel
  gift: (st) => ({
    muendung: 1.2, hoehe: 1.45, blubb: '#9dff4a', glanz: 0.6, vorn: 0.25, fest: [
      ...sockel(st, ELEMENT.gift, '#6d7480'), teil(kasten(0.4, 0.62, 0.24), 'ziegel', '#6a7280', [0, 0.5, -0.22]), teil(rohr(0.015, 0.29, 0.52, 4), 'schindel', '#3f7a4a', [0, 1.06, -0.22], { r: [0, PI / 4, 0], s: [1, 1, 0.75], flach: true }), teil(zacke(0.05), 'kristall', '#9dff4a', [0, 1.36, -0.22], { s: [0.8, 1.7, 0.8], hell: 1.9 }),
      teil(platte([[-0.07, -0.13], [0.07, -0.13], [0.07, 0.06], [0, 0.18], [-0.07, 0.06]], 0.02, 0), 'glatt', '#8dff3a', [0, 0.72, -0.1], { hell: 1.8 }), ...beide((s) => [teil(schlauch([[s * 0.085, 0.58, -0.09, 0.014], [s * 0.085, 0.79, -0.09, 0.014], [0, 0.93, -0.09, 0.012]], 6), 'fels', '#8d95a2'), teil(kasten(0.014, 0.28, 0.03), 'fels', '#59616e', [0, 0.72, -0.092])]).slice(0, 3),
      ...beide((s) => [teil(rohr(0.075, 0.09, 0.74 + st * 0.06, 6), 'ziegel', '#59616e', [s * 0.27, 0.56, -0.24]), teil(kegel(0.115, 0.4, 6), 'schindel', '#2f6a3e', [s * 0.27, 1.12 + st * 0.03, -0.24], { flach: true }), teil(kugel(0.026, 7), 'gold', GOLD, [s * 0.27, 1.33 + st * 0.03, -0.24]), teil(kasten(0.03, 0.12, 0.02), 'glatt', '#8dff3a', [s * 0.27, 0.72, -0.155], { hell: 1.8 })]),
      teil(leib([[0.27, 0.05, 0.05], [0.29, 0.17, 0.17], [0.38, 0.245, 0.245], [0.46, 0.225, 0.225], [0.5, 0.21, 0.21], [0.53, 0.25, 0.25], [0.545, 0.25, 0.25]], 18, { fein: 2 }), 'platte', '#3c424c', [0, 0, 0.2]), reifen(0.25, 0.022, 0.54, st > 1 ? GOLD : '#8d99a8', 'platte').translate(0, 0, 0.2), teil(rohr(0.222, 0.222, 0.03, 18), 'glatt', '#8dff3a', [0, 0.535, 0.2], { hell: 1.7 }), ...rundum(5, (x, z, a, i) => teil(kugel(0.03 + (i % 3) * 0.018, 9), 'glatt', '#c8ff7a', [x * 0.12, 0.55, 0.2 + z * 0.12], { hell: 1.7 })),
      ...rundum(3, (x, z) => teil(schlauch([[x * 0.2, 0.36, 0.2 + z * 0.2, 0.028], [x * 0.27, 0.28, 0.2 + z * 0.25, 0.024], [x * 0.24, 0.19, 0.2 + z * 0.22, 0.02]], 6), 'platte', '#59616e'), 0.5), ...[-0.12, 0.1, 0.19].map((x, i) => teil(schlauch([[x, 0.54, 0.2 + Math.sqrt(0.0625 - x * x), 0.022], [x, 0.47 - i * 0.02, 0.215 + Math.sqrt(0.0625 - x * x), 0.017], [x, 0.41 - i * 0.03, 0.2 + Math.sqrt(0.0625 - x * x), 0.02], [x, 0.385 - i * 0.03, 0.2 + Math.sqrt(0.0625 - x * x), 0.002]], 6), 'glatt', '#8dff3a', [0, 0, 0], { hell: 1.7 })),
    ],
  }),
  // gebogener Dorn mit Fluchrune, Schwarz, Violett und Gold
  saeure: (st) => {
    const dorn = (x0, z0, hoch, dick, biegung, dreh) => { const p = [0, 0.3, 0.62, 1].map((q, i) => { const b = Math.sin(q * 2.5) * biegung - q * biegung * 0.25; return [x0 + b * Math.cos(dreh), 0.18 + hoch * q, z0 + b * Math.sin(dreh), dick * [1, 0.72, 0.42, 0.01][i]]; }); return [teil(schlauch(p, 11, { fein: 6, falten: 0.1, wellen: 5, ab: -4 }), 'rinde', '#4a3358'), teil(schlauch([p[0], p[1], p[2], p[3]].map(([x, y, z, r], i) => [x + 0.004, y, z + r * 0.86, r * 0.2 + 0.004 - i * 0.001]), 5, { fein: 5 }), 'glatt', '#b45aff', [0, 0, 0], { hell: 1.7 })]; };
    return { kopf: 0.62, muendung: 1.0, hoehe: 1.45, schwebt: true, funken: '#b45aff', glanz: 0.75, fest: [
      ...sockel(st, ELEMENT.saeure, '#6a6078'), ...dorn(-0.2, -0.12, 1.2, 0.21, 0.36, 0), ...rundum(3 + st, (x, z, a) => dorn(x * 0.33, z * 0.33, 0.42 + st * 0.06, 0.085, 0.17, a + PI), 0.9).flat(), ...[[0.34, 0.215, -0.13], [0.6, 0.175, -0.02]].map(([y, r, x], i) => teil(wulst(r, 0.026, 7, 20), 'gold', GOLD, [x, y, -0.12], { r: [PI / 2, 0.22 + i * 0.1, 0] })), ...(st > 0 ? [teil(wulst(0.13, 0.022, 7, 18), 'gold', GOLD, [0.08, 0.86, -0.12], { r: [PI / 2, 0.2, 0] })] : []),
    ], dreh: [teil(wulst(0.14, 0.02, 7, 24), 'gold', GOLD), ...rundum(6, (x, y, a) => teil(kegel(0.018, 0.08, 5), 'gold', GOLD, [x * 0.175, y * 0.175, 0], { r: [0, 0, a - PI / 2] })), teil(zacke(0.105), 'kristall', '#c06aff', [0, 0, 0], { s: [0.75, 1.3, 0.5], hell: 1.9, flach: true })], vorn: 0.24 };
  },
  // Jadesäule, deren Krallen ein waches Auge halten
  wacht: (st) => ({
    kopf: 0.98, muendung: 1.24, hoehe: 1.5, glanz: 1.24, fest: [
      ...sockel(st, ELEMENT.wacht, '#c4cec8'), teil(leib([[0.19, 0.29, 0.29], [0.26, 0.27, 0.27], [0.32, 0.18, 0.18], [0.55, 0.135, 0.135], [0.78, 0.13, 0.13], [0.86, 0.21, 0.21], [0.93, 0.235, 0.235]], 16, { fein: 3, falten: 0.05, wellen: 8, ab: -9e3 }), 'platte', '#3fae88'), reifen(0.28, 0.024, 0.25, GOLD), reifen(0.15, 0.022, 0.46, GOLD), reifen(0.145, 0.02, 0.7, '#5affc8', 'glatt', 1.6), reifen(0.235, 0.026, 0.93, GOLD),
      ...rundum(4 + st, (x, z) => [teil(schlauch([[x * 0.2, 0.9, z * 0.2, 0.04], [x * 0.31, 1.06, z * 0.31, 0.034], [x * 0.3, 1.26, z * 0.3, 0.024], [x * 0.2, 1.42, z * 0.2, 0.002]], 7, { fein: 4 }), 'gold', GOLD)], 0.5), ...rundum(4, (x, z) => teil(zacke(0.045), 'kristall', '#5affc8', [x * 0.3, 0.3, z * 0.3], { s: [0.8, 1.7, 0.8], hell: 1.7, flach: true }), PI / 4),
    ], dreh: [teil(kugel(0.2, 18), 'glatt', '#f4fff8', [0, 0.27, 0], { hell: 1.1 }), teil(kugel(0.128, 14), 'glatt', '#1ee6a0', [0, 0.28, 0.105], { hell: 1.7 }), teil(kugel(0.062, 9), 'glatt', '#06281c', [0, 0.285, 0.19]), teil(kugel(0.018, 6), 'glatt', '#ffffff', [0.035, 0.325, 0.232], { hell: 2 }), teil(new T.SphereGeometry(0.217, 20, 9, 0, PI * 2, 0, PI * 0.42), 'platte', '#2f9674', [0, 0.27, -0.004], { r: [-0.35, 0, 0] }), teil(wulst(0.2, 0.012, 6, 24), 'gold', GOLD, [0, 0.325, 0.02], { r: [PI / 2 - 0.35, 0, 0] })],
  }),
  // Kupferspule mit Funkenkugel und umlaufenden Blitzen
  blitz: (st) => ({
    kopf: 1.08, muendung: 1.25, hoehe: 1.55, schwebt: true, funken: '#a8a4ff', glanz: 1.22, fest: [
      ...sockel(st, ELEMENT.blitz, '#b4b8cc'), teil(leib([[0.19, 0.36, 0.36], [0.26, 0.35, 0.35], [0.3, 0.25, 0.25], [0.34, 0.25, 0.25]], 8, { fein: 1 }), 'platte', '#59607a'), teil(rohr(0.1, 0.16, 0.62, 12), 'glatt', '#e8e4dc', [0, 0.64, 0]), ...Array.from({ length: 9 }, (_, i) => reifen(0.215 - i * 0.012, 0.03, 0.38 + i * 0.062, i % 2 ? '#e08a4a' : '#c86a34', 'platte')), teil(rohr(0.05, 0.06, 0.16, 8), 'platte', '#eef2fb', [0, 0.98, 0]),
      teil(wulst(0.2 + st * 0.015, 0.06, 10, 26), 'platte', '#f0a060', [0, 1.02, 0], { r: [PI / 2, 0, 0] }), ...rundum(4, (x, z) => [teil(rohr(0.022, 0.03, 0.3, 7), 'platte', '#59607a', [x * 0.32, 0.36, z * 0.32]), ...[0.3, 0.36, 0.42].map((y) => teil(wulst(0.034, 0.012, 6, 12), 'glatt', '#f4f0ff', [x * 0.32, y, z * 0.32], { r: [PI / 2, 0, 0] })), teil(kugel(0.045, 9), 'kristall', '#a8a4ff', [x * 0.32, 0.54, z * 0.32], { hell: 1.8 })], PI / 4),
    ], dreh: [teil(kugel(0.145, 16), 'kristall', '#a8a4ff', [0, 0.13, 0], { hell: 1.9 }), teil(kugel(0.08, 10), 'glatt', '#ffffff', [0, 0.17, 0.06], { hell: 2 }), ...rundum(3 + st, (x, z, a, i) => { const q = (r, y, d) => [Math.cos(a + d) * r, y, Math.sin(a + d) * r]; return teil(schlauch([[...q(0.12, 0.16, 0), 0.011], [...q(0.24, 0.27, 0.25), 0.012], [...q(0.27, 0.12, -0.12), 0.011], [...q(0.36, 0.05 - (i % 2) * 0.1, 0.22), 0.009], [...q(0.33, -0.1, 0.02), 0.002]], 5, { fein: 1 }), 'glatt', '#d4d8ff', [0, 0, 0], { hell: 2.1 }); })],
  }),
  // Schmiedetor mit Fallhammer über glühendem Amboss
  donner: (st) => ({
    kopf: 0.78, muendung: 0.4, hoehe: 1.3, stampft: true, wehen: [wimpel('#c42a3a', GOLD, 0.62 + st * 0.12), [0.4, 1.56, 0]], fest: [
      ...sockel(st, ELEMENT.donner, '#8a8288'), teil(leib([[0.19, 0.44, 0.44], [0.27, 0.42, 0.42], [0.31, 0.33, 0.33], [0.35, 0.35, 0.35]], 8, { fein: 1 }), 'platte', '#6a6470'), teil(rohr(0.28, 0.28, 0.03, 18), 'glatt', '#ff4a3a', [0, 0.355, 0], { hell: 1.6 }), ...rundum(6, (x, z, a) => teil(kasten(0.16, 0.012, 0.03), 'glatt', '#ffd08a', [x * 0.15, 0.374, z * 0.15], { r: [0, -a, 0], hell: 1.9 })),
      ...beide((v) => [teil(leib([[0.2, 0.12, 0.15], [0.3, 0.085, 0.12], [0.95, 0.075, 0.105], [1.03, 0.11, 0.14], [1.1, 0.11, 0.14]], 4, { fein: 1, eckig: 5 }), 'platte', '#6e6876', [v * 0.42, 0, 0]), teil(platte([[-0.025, -0.26], [0.025, -0.26], [0.025, 0.2], [0, 0.27], [-0.025, 0.2]], 0.02, 0), 'glatt', '#ff3a4a', [v * 0.42, 0.65, 0.118], { hell: 1.6 }), ...[0.36, 0.93].map((y) => teil(kasten(0.2, 0.05, 0.28), 'gold', GOLD, [v * 0.42, y, 0])), teil(schlauch([[v * 0.44, 1.08, 0, 0.075], [v * 0.6, 1.2, 0, 0.06], [v * 0.62, 1.4, 0, 0.035], [v * 0.52, 1.54, 0, 0.002]], 9, { fein: 4 }), 'glatt', '#efe2c4')]), teil(kasten(0.94, 0.13, 0.22), 'platte', '#5a5462', [0, 1.09, 0]), teil(kasten(0.3, 0.17, 0.26), 'gold', GOLD, [0, 1.09, 0]), teil(zacke(0.055), 'kristall', '#ff4a5a', [0, 1.09, 0.14], { s: [1, 1.2, 0.5], hell: 1.9 }), ...stange(0.4, 0, 1.12, 1.56),
    ], dreh: [teil(leib([[-0.17, 0.2, 0.2], [-0.12, 0.245, 0.245], [-0.06, 0.2, 0.2], [0.08, 0.2, 0.2], [0.14, 0.235, 0.235], [0.18, 0.18, 0.18]], 8, { fein: 1 }), 'platte', '#c4c0cc', [0, 0, 0], { flach: true }), ...[-0.12, 0.14].map((y) => reifen(0.238, 0.022, y, GOLD)), teil(rohr(0.045, 0.045, 0.42, 8), 'platte', '#8d8896', [0, 0.34, 0]), ...rundum(4, (x, z) => teil(zacke(0.07), 'kristall', '#ff4a5a', [x * 0.2, 0.01, z * 0.2], { s: [0.9, 1.3, 0.9], hell: 1.8, flach: true }), PI / 2)],
  }),
  // runder Marmorschrein mit goldener Kuppelkrone
  banner: (st) => ({
    kopf: 0.55, hoehe: 1.12, schwebt: true, funken: '#ffeeb0', glanz: 0.6, fest: [
      ...sockel(st, ELEMENT.banner, '#efeadc'), teil(rohr(0.43, 0.45, 0.05, 26), 'glatt', '#fbf8f0', [0, 0.225, 0]), teil(rohr(0.38, 0.4, 0.05, 26), 'glatt', '#efe8d8', [0, 0.27, 0]), reifen(0.4, 0.012, 0.255, GOLD), teil(leib([[0.28, 0.2, 0.2], [0.32, 0.17, 0.17], [0.36, 0.1, 0.1], [0.4, 0.18, 0.18], [0.42, 0.19, 0.19]], 14, { fein: 2 }), 'gold', GOLD),
      ...rundum(6, (x, z) => [teil(leib([[0.29, 0.062, 0.062], [0.33, 0.045, 0.045], [0.55, 0.043, 0.043], [0.78, 0.036, 0.036], [0.82, 0.06, 0.06], [0.85, 0.065, 0.065]], 10, { fein: 2 }), 'glatt', '#fffdf6', [x * 0.35, 0, z * 0.35]), teil(wulst(0.046, 0.013, 6, 14), 'gold', GOLD, [x * 0.35, 0.33, z * 0.35], { r: [PI / 2, 0, 0] }), teil(wulst(0.044, 0.014, 6, 14), 'gold', GOLD, [x * 0.35, 0.8, z * 0.35], { r: [PI / 2, 0, 0] })]),
      teil(wulst(0.35, 0.05, 8, 30), 'glatt', '#fbf8f0', [0, 0.88, 0], { r: [PI / 2, 0, 0] }), reifen(0.36, 0.024, 0.935, GOLD), ...rundum(6, (x, z) => [teil(schlauch([[x * 0.35, 0.92, z * 0.35, 0.026], [x * 0.3, 1.08, z * 0.3, 0.02], [x * 0.14, 1.2, z * 0.14, 0.014], [x * 0.02, 1.23, z * 0.02, 0.012]], 7, { fein: 4 }), 'gold', GOLD)], PI / 6), teil(zacke(0.055), 'kristall', '#fff0a8', [0, 1.29, 0], { s: [0.8, 1.5, 0.8], hell: 2 }), ...(st > 0 ? rundum(6, (x, z) => teil(kegel(0.03, 0.16, 6), 'gold', GOLD, [x * 0.37, 1.02, z * 0.37], { hell: 1.1 })) : []),
    ], dreh: [teil(zacke(0.13 + st * 0.015), 'kristall', '#fff6d0', [0, 0.06, 0], { s: [0.9, 1.4, 0.9], hell: 1.9, flach: true }), teil(wulst(0.2, 0.013, 7, 30), 'gold', '#ffd870', [0, 0.06, 0], { r: [PI / 2 - 0.35, 0, 0], hell: 1.5 }), ...(st > 0 ? [teil(wulst(0.235, 0.01, 7, 30), 'gold', '#ffd870', [0, 0.06, 0], { r: [PI / 2 + 0.4, 0.3, 0], hell: 1.5 })] : [])],
  }),
};
Object.assign(TURM, neueTuerme({ sockel, reifen, wimpel }));
