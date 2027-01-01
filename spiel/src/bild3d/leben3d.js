// Leben am Rand der Karten: Vögel, Falter, Tiere und Boote. Alles liegt außerhalb des Felds oder darüber und stört nie beim Bauen.
import * as T from '../../lib/three.min.js';
import { wulst, kasten, rohr, kegel, kugel, zacke, brocken, teil, rundum } from './baukasten.js';
import { leib, platte, schlauch } from './figur.js';

const PI = Math.PI;
/** Ein Vogel im Flug: schlanker Leib, Kopf mit Augen, Schwanzfächer. Flügel hängen an der Schulter. */
const vogel = (rumpf, bauch, schnabel) => [
  teil(schlauch([[0, 0.01, -0.2, 0.012], [0, 0.005, -0.12, 0.045, 0.035], [0, -0.002, 0, 0.066, 0.06], [0, 0.012, 0.1, 0.05, 0.05], [0, 0.03, 0.17, 0.042, 0.043], [0, 0.032, 0.215, 0.012, 0.014]], 9, { fein: 2 }), 'feder', rumpf), teil(schlauch([[0, -0.012, -0.12, 0.02], [0, -0.026, 0, 0.055, 0.045], [0, -0.008, 0.11, 0.042, 0.042], [0, 0.015, 0.18, 0.026, 0.028]], 7, { fein: 2 }), 'feder', bauch),
  teil(kegel(0.014, 0.07, 5), 'glatt', schnabel, [0, 0.028, 0.245], { r: [PI / 2, 0, 0] }), ...[-1, 1].map((v) => teil(kugel(0.008, 5), 'glatt', '#14161c', [v * 0.034, 0.045, 0.185])),
  ...[-2, -1, 0, 1, 2].map((k) => teil(platte([[-0.014, 0], [0.014, 0], [0.024, -0.13], [0, -0.155], [-0.024, -0.13]], 0.006, 0), 'feder', k % 2 ? bauch : rumpf, [0, 0.006 + Math.abs(k) * 0.002, -0.15], { r: [PI / 2, k * 0.17, 0, 'YXZ'] })),
];
/** Ein Flügel ab x = 0: dunklere Schwungfedern fächern sich zur Spitze auf, darüber die Decken. */
const schwinge = (farbe, spitze, l = 0.34) => { const e = l * 1.45; return [
  teil(platte([[0, 0.075], [e * 0.32, 0.1], [e * 0.6, 0.075], [e * 0.74, 0.03], [e * 0.6, -0.02], [e * 0.3, -0.045], [0, -0.05]], 0.012, 0), 'feder', farbe, [0, 0.004, 0], { r: [PI / 2, 0, 0] }),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const q = i / 7, x = e * (0.08 + q * 0.62), lang = 0.11 + q * 0.12, a = -PI / 2 + q ** 1.6 * 1.35, c = Math.cos(a), s = Math.sin(a), b = 0.026, y = q < 0.7 ? 0 : 0.03; return teil(platte([[x - s * b, y + c * b], [x + c * lang * 0.8 - s * b, y + s * lang * 0.8 + c * b], [x + c * lang, y + s * lang], [x + c * lang * 0.8 + s * b, y + s * lang * 0.8 - c * b], [x + s * b, y - c * b]], 0.006, 0), 'feder', spitze, [0, -0.004 + i * 0.0008, 0], { r: [PI / 2, 0, 0] }); }),
]; };
const FLUEGEL = [[[0, 0.01], [0.05, 0.075], [0.115, 0.105], [0.14, 0.08], [0.12, 0.03], [0.07, 0.002], [0, -0.004]], [[0, 0], [0.07, 0], [0.1, -0.03], [0.092, -0.075], [0.055, -0.095], [0.02, -0.06]]];
const falter = (a, b) => ({ rumpf: [teil(schlauch([[0, 0, -0.06, 0.005], [0, 0.002, -0.01, 0.012], [0, 0.004, 0.035, 0.014], [0, 0.004, 0.06, 0.006]], 6, { fein: 2 }), 'glatt', '#3a2a24'), ...[-1, 1].map((v) => teil(rohr(0.002, 0.002, 0.06, 3), 'glatt', '#3a2a24', [v * 0.014, 0.022, 0.075], { r: [0.9, 0, -v * 0.4] }))], fluegel: FLUEGEL.flatMap((f, i) => [teil(platte(f, 0.003, 0), 'glatt', '#3a2a24', [0, i * -0.002, 0], { r: [PI / 2, 0, 0], s: [1.06, 1.06, 1] }), teil(platte(f, 0.003, 0), 'glatt', i ? b : a, [0.006, i * -0.002 + 0.002, 0], { r: [PI / 2, 0, 0], s: [0.86, 0.86, 1], hell: 1.25 })]) });
/** Vierbeiner in einem Stück: Brust, Bauch und Kruppe gehen in Hals und Kopf über. Die Beine haben Oberschenkel, Gelenk und Huf. */
const lauf = (farbe, huf, x, z, h, r, hinten) => [teil(schlauch([[x * 0.8, h * 1.12, z, r * 0.42, r * 0.55], [x, h * 0.78, z + (hinten ? r * 0.12 : 0), r * 0.3, r * 0.36], [x, h * 0.48, z - (hinten ? r * 0.3 : -r * 0.05), r * 0.17], [x, h * 0.1, z - (hinten ? r * 0.1 : 0), r * 0.14]], 6, { fein: 2 }), 'fell', farbe), teil(rohr(r * 0.15, r * 0.19, h * 0.12, 6), 'glatt', huf, [x, h * 0.06, z + r * 0.04 - (hinten ? r * 0.1 : 0)])];
const vier = (fell, hell, { hals = 0.16, kopf = 0.07, lang = 1.5, h = 0.24, r = 0.12, ohr = 0.08 } = {}) => { const z = r * lang, m = h + r * 0.62, ky = h + r + hals * 0.95, kz = z + hals * 0.3; return [
  teil(schlauch([[0, m + r * 0.1, -z * 1.05, r * 0.25], [0, m + r * 0.08, -z * 0.78, r * 0.74, r * 0.8], [0, m, -z * 0.1, r * 0.76, r * 0.74], [0, m + r * 0.04, z * 0.5, r * 0.78, r * 0.9], [0, m + r * 0.25, z * 0.92, r * 0.48, r * 0.6]], 10, { fein: 3 }), 'fell', fell), teil(schlauch([[0, m - r * 0.2, -z * 0.7, r * 0.4], [0, m - r * 0.24, 0, r * 0.62, r * 0.56], [0, m - r * 0.16, z * 0.78, r * 0.52, r * 0.6]], 8, { fein: 2 }), 'fell', hell),
  teil(schlauch([[0, m + r * 0.1, z * 0.62, r * 0.6, r * 0.72], [0, (m + ky) / 2 + r * 0.1, z * 0.98, r * 0.36, r * 0.42], [0, ky, kz - kopf * 0.25, kopf * 0.62]], 8, { fein: 3 }), 'fell', fell),
  teil(schlauch([[0, ky + kopf * 0.1, kz - kopf * 0.9, kopf * 0.3], [0, ky + kopf * 0.12, kz - kopf * 0.3, kopf * 0.76, kopf * 0.8], [0, ky - kopf * 0.08, kz + kopf * 0.5, kopf * 0.52, kopf * 0.55], [0, ky - kopf * 0.24, kz + kopf * 1.25, kopf * 0.34, kopf * 0.32]], 8, { fein: 2 }), 'fell', fell), teil(kugel(kopf * 0.24, 6), 'glatt', '#2a2422', [0, ky - kopf * 0.2, kz + kopf * 1.3], { s: [1.1, 0.8, 0.7] }),
  ...[-1, 1].flatMap((v) => [teil(kugel(kopf * 0.15, 6), 'glatt', '#17130f', [v * kopf * 0.6, ky + kopf * 0.2, kz + kopf * 0.22]), teil(kegel(kopf * 0.28, ohr, 5), 'fell', hell, [v * kopf * 0.62, ky + kopf * 0.75, kz - kopf * 0.4], { r: [-0.2, 0, -v * 0.6], s: [1, 1, 0.5] })]),
  ...[-1, 1].flatMap((v) => [...lauf(fell, '#3a2f28', v * r * 0.5, z * 0.6, h, r), ...lauf(fell, '#3a2f28', v * r * 0.52, -z * 0.68, h, r, true)]),
]; };

/** Kriechtier mit keilförmigem Kopf und abgewinkelten Beinen. dick: Leibesbreite, flecken: leuchtende Tupfer. */
const kriecher = (haut, bauch, bein, { dick = 0.05, lang = 1, flecken } = {}) => { const d = dick, z = 0.13 * lang, y = d * 1.05, seite = (v) => [-1, 1].flatMap(v); return [
  teil(schlauch([[0, y + d * 0.1, z * 1.95, d * 0.22, d * 0.18], [0, y + d * 0.24, z * 1.62, d * 0.62, d * 0.46], [0, y + d * 0.2, z * 1.28, d * 0.8, d * 0.6], [0, y + d * 0.06, z * 0.98, d * 0.56, d * 0.52], [0, y, z * 0.4, d * 0.98, d * 0.76], [0, y, -z * 0.35, d, d * 0.74], [0.01, y * 0.9, -z * 0.95, d * 0.56, d * 0.5], [0.05, y * 0.6, -z * 1.8, d * 0.3], [0, y * 0.4, -z * 2.7, d * 0.15], [-0.05, y * 0.3, -z * 3.3, 0.003]], 9, { fein: 2 }), 'glatt', haut),
  teil(schlauch([[0, y - d * 0.28, z * 0.8, d * 0.4, d * 0.3], [0, y - d * 0.32, 0, d * 0.78, d * 0.5], [0, y - d * 0.2, -z * 0.9, d * 0.4, d * 0.34]], 7, { fein: 2 }), 'glatt', bauch),
  ...seite((v) => [teil(kugel(d * 0.2, 7), 'glatt', haut, [v * d * 0.52, y + d * 0.56, z * 1.46]), teil(kugel(d * 0.13, 6), 'glatt', '#14120e', [v * d * 0.64, y + d * 0.6, z * 1.49]),
    ...[[z * 0.62, 1], [-z * 0.62, -1]].flatMap(([bz, r]) => [teil(schlauch([[v * d * 0.6, y, bz, d * 0.34], [v * d * 1.75, y * 1.15, bz + r * d * 0.5, d * 0.24], [v * d * 2.05, y * 0.2, bz + r * d * 0.95, d * 0.17]], 5, { fein: 2 }), 'glatt', bein), ...[-0.5, 0, 0.5].map((w) => teil(kegel(d * 0.09, d * 0.62, 4), 'glatt', bein, [v * (d * 2.05 + Math.cos(w) * d * 0.25), d * 0.1, bz + r * d * 0.95 + d * 0.3 + Math.sin(w) * d * 0.3], { r: [PI / 2, 0, -v * (0.5 + w)] }))])]),
  ...(flecken ? [[0, 1.3, 0.5], [0.4, 0.75, 0.62], [-0.42, 0.35, 0.66], [0.38, -0.1, 0.66], [-0.3, -0.55, 0.56], [0.1, -1.05, 0.42]].map(([x, q, h]) => teil(kugel(d * 0.3, 6), 'glatt', flecken, [x * d, y + h * d, q * z], { s: [1, 0.45, 1.25], hell: 2 })) : [-1, -0.5, 0, 0.5, 1].map((q) => teil(kegel(d * 0.14, d * 0.34, 4), 'glatt', bein, [0, y + d * 0.8 - Math.abs(q) * d * 0.12, q * z * 0.8], { r: [-0.5, 0, 0] }))),
]; };
const paar = (f) => [-1, 1].flatMap(f), AUGE = '#17130f';

/** rumpf in Blickrichtung +z, dazu bei Fliegern ein rechter Flügel ab x = 0. */
export const TIERE = {
  drossel: { rumpf: () => vogel('#5a78a8', '#e8a060', '#e0a030'), fluegel: () => schwinge('#6a88b8', '#4a6490') },
  schneevogel: { rumpf: () => vogel('#f0f4fa', '#ffffff', '#e0a030'), fluegel: () => schwinge('#ffffff', '#8a98ac') },
  geier: { rumpf: () => vogel('#4a3a30', '#d8a080', '#e8c070'), fluegel: () => schwinge('#5a463a', '#2e2420', 0.46) },
  glutvogel: { rumpf: () => vogel('#c8401a', '#ffb03a', '#ffe08a'), fluegel: () => schwinge('#ff7a2a', '#ffc04a') },
  rabe: { rumpf: () => vogel('#22222e', '#343444', '#5a5a66'), fluegel: () => schwinge('#2a2a38', '#181822') },
  gans: { rumpf: () => vogel('#a89880', '#d8ccb8', '#e08a30'), fluegel: () => schwinge('#b8a890', '#5a4c40', 0.4) },
  moewe: { rumpf: () => vogel('#f4f6f8', '#ffffff', '#f0b030'), fluegel: () => schwinge('#dfe6ec', '#4a5260', 0.4) },
  falter: { rumpf: () => falter('#ff9a3a', '#ffd86a').rumpf, fluegel: () => falter('#ff9a3a', '#ffd86a').fluegel },
  blaufalter: { rumpf: () => falter('#6ab8ff', '#c8e8ff').rumpf, fluegel: () => falter('#6ab8ff', '#c8e8ff').fluegel },
  sternfalter: { rumpf: () => falter('#c89aff', '#ffe27a').rumpf, fluegel: () => falter('#d8a8ff', '#ffe27a').fluegel.map((g) => g) },
  reh: { rumpf: () => [...vier('#a8713f', '#e0c8a0', { h: 0.34, r: 0.13, hals: 0.24, lang: 1.6 }), ...[-1, 1].flatMap((v) => [teil(rohr(0.008, 0.013, 0.2, 5), 'glatt', '#6d4a2c', [v * 0.08, 0.83, 0.26], { r: [-0.2, 0, -v * 0.4] }), teil(rohr(0.006, 0.01, 0.1, 5), 'glatt', '#6d4a2c', [v * 0.12, 0.88, 0.29], { r: [0.6, 0, -v * 0.3] })]), teil(kugel(0.035, 6), 'fell', '#ffffff', [0, 0.46, -0.21])] },
  hase: { rumpf: () => [
    teil(schlauch([[0, 0.1, -0.15, 0.03], [0, 0.115, -0.1, 0.085, 0.09], [0, 0.115, -0.01, 0.084, 0.088], [0, 0.125, 0.07, 0.056, 0.064], [0, 0.17, 0.115, 0.036, 0.04]], 10, { fein: 3 }), 'fell', '#a08468'), teil(schlauch([[0, 0.085, -0.08, 0.05], [0, 0.08, 0.03, 0.05], [0, 0.12, 0.105, 0.035]], 7, { fein: 2 }), 'fell', '#d8c4a8'),
    teil(schlauch([[0, 0.205, 0.075, 0.02], [0, 0.21, 0.11, 0.05, 0.052], [0, 0.195, 0.155, 0.038, 0.038], [0, 0.185, 0.19, 0.018]], 9, { fein: 2 }), 'fell', '#b09478'), teil(kugel(0.009, 5), 'glatt', '#c87a78', [0, 0.192, 0.205]), teil(kugel(0.036, 7), 'fell', '#ffffff', [0, 0.13, -0.165]),
    ...paar((v) => [teil(schlauch([[v * 0.022, 0.245, 0.1, 0.014, 0.01], [v * 0.034, 0.31, 0.07, 0.022, 0.011], [v * 0.05, 0.38, 0.03, 0.004]], 7, { fein: 2 }), 'fell', '#a08468'), teil(schlauch([[v * 0.024, 0.26, 0.108, 0.006, 0.004], [v * 0.036, 0.31, 0.081, 0.012, 0.004], [v * 0.047, 0.355, 0.052, 0.003]], 5, { fein: 2 }), 'glatt', '#e0b0a0'), teil(kugel(0.01, 6), 'glatt', AUGE, [v * 0.043, 0.217, 0.132]),
      teil(schlauch([[v * 0.062, 0.13, -0.09, 0.03], [v * 0.076, 0.09, -0.06, 0.05, 0.056], [v * 0.076, 0.045, -0.02, 0.03]], 7, { fein: 2 }), 'fell', '#a08468'), teil(kugel(0.022, 6), 'fell', '#c8ac90', [v * 0.076, 0.018, -0.015], { s: [0.9, 0.7, 2.5] }), teil(schlauch([[v * 0.032, 0.1, 0.075, 0.022], [v * 0.034, 0.02, 0.1, 0.014], [v * 0.034, 0.012, 0.125, 0.012]], 6, { fein: 2 }), 'fell', '#b09478')]),
  ] },
  fuchs: { rumpf: () => [...vier('#eef4fa', '#ffffff', { h: 0.14, r: 0.09, hals: 0.08, lang: 1.7, kopf: 0.065 }), teil(kugel(0.055, 7), 'fell', '#ffffff', [0, 0.22, -0.26], { s: [1, 1, 2.2], r: [0.35, 0, 0] })] },
  pinguin: { rumpf: () => [
    teil(leib([[0.02, 0.05, 0.05], [0.06, 0.098, 0.092], [0.15, 0.112, 0.102], [0.25, 0.086, 0.078], [0.3, 0.058, 0.056], [0.34, 0.06, 0.062], [0.385, 0.05, 0.052], [0.415, 0.008, 0.008]], 12, { fein: 2 }), 'glatt', '#28324a'), teil(leib([[0.03, 0.045, 0.035], [0.08, 0.082, 0.05], [0.16, 0.086, 0.054], [0.25, 0.056, 0.042], [0.29, 0.02, 0.02]], 10, { fein: 2 }), 'glatt', '#f8fbff', [0, 0, 0.056]),
    teil(kegel(0.015, 0.075, 6), 'glatt', '#3a3f4e', [0, 0.352, 0.092], { r: [PI / 2 + 0.12, 0, 0] }), teil(kegel(0.03, 0.09, 4), 'glatt', '#28324a', [0, 0.05, -0.1], { r: [-2.1, 0, 0], s: [1.4, 1, 0.5] }),
    ...paar((v) => [teil(kugel(0.024, 7), 'glatt', '#ffc04a', [v * 0.045, 0.335, 0.026], { s: [0.6, 1.2, 1] }), teil(kugel(0.009, 5), 'glatt', '#ffffff', [v * 0.044, 0.366, 0.04]), teil(kugel(0.006, 5), 'glatt', '#101218', [v * 0.05, 0.367, 0.045]),
      teil(schlauch([[v * 0.088, 0.255, 0, 0.012, 0.024], [v * 0.135, 0.18, -0.008, 0.013, 0.034], [v * 0.15, 0.09, -0.02, 0.004, 0.012]], 7, { fein: 2 }), 'glatt', '#202a40'), ...[-0.35, 0, 0.35].map((w) => teil(kugel(0.016, 5), 'glatt', '#f0a030', [v * 0.045 + Math.sin(w) * 0.045, 0.012, 0.06 + Math.cos(w) * 0.03], { s: [0.8, 0.6, 2.2], r: [0, w, 0] }))]),
  ] },
  kamel: { rumpf: () => [...vier('#c89a5c', '#d8b27c', { h: 0.42, r: 0.17, hals: 0.3, lang: 1.5, kopf: 0.09, ohr: 0.05 }), teil(schlauch([[0, 0.58, -0.13, 0.1, 0.06], [0, 0.7, -0.07, 0.095, 0.09], [0, 0.78, -0.01, 0.05, 0.05], [0, 0.8, 0.01, 0.01]], 9, { fein: 2 }), 'fell', '#b8884c'), teil(schlauch([[0, 0.55, 0.05, 0.145, 0.15], [0, 0.55, 0.19, 0.138, 0.15]], 10, { fein: 1 }), 'fell', '#b8403a')] },
  echse: { rumpf: () => kriecher('#a8a040', '#e0d498', '#8a8434', { dick: 0.046 }) },
  salamander: { rumpf: () => kriecher('#2e2024', '#5a2c24', '#241a1e', { dick: 0.058, lang: 1.2, flecken: '#ff8a2a' }) },
  unke: { rumpf: () => [
    teil(schlauch([[0, 0.05, -0.13, 0.03], [0, 0.065, -0.07, 0.085, 0.058], [0, 0.075, 0.02, 0.096, 0.062], [0, 0.085, 0.09, 0.076, 0.042], [0, 0.078, 0.135, 0.03, 0.018]], 10, { fein: 3 }), 'glatt', '#5a8a4a'), teil(schlauch([[0, 0.045, -0.08, 0.06, 0.036], [0, 0.048, 0.04, 0.08, 0.044], [0, 0.066, 0.115, 0.044, 0.028]], 8, { fein: 2 }), 'glatt', '#e0b84a'),
    ...[[0.03, 0.128, -0.03], [-0.045, 0.122, 0], [0.05, 0.118, 0.03], [-0.02, 0.118, -0.075], [0.012, 0.135, 0.035]].map(([x, y, z]) => teil(kugel(0.014, 5), 'glatt', '#42703a', [x, y, z], { s: [1, 0.6, 1] })),
    ...paar((v) => [teil(kugel(0.028, 7), 'glatt', '#5a8a4a', [v * 0.05, 0.12, 0.075]), teil(kugel(0.021, 7), 'glatt', '#d8ff7a', [v * 0.058, 0.13, 0.085], { hell: 1.6 }), teil(kugel(0.01, 5), 'glatt', AUGE, [v * 0.067, 0.133, 0.1], { s: [1, 0.6, 1] }),
      teil(schlauch([[v * 0.06, 0.06, -0.07, 0.036], [v * 0.15, 0.085, -0.01, 0.034], [v * 0.125, 0.03, -0.09, 0.02], [v * 0.15, 0.012, -0.075, 0.012]], 6, { fein: 3 }), 'glatt', '#4a7a3c'), teil(schlauch([[v * 0.06, 0.06, 0.06, 0.024], [v * 0.11, 0.045, 0.085, 0.017], [v * 0.105, 0.008, 0.115, 0.013]], 6, { fein: 2 }), 'glatt', '#4a7a3c'),
      ...[[0.15, -0.075, 0.3], [0.105, 0.115, 0]].flatMap(([x, z, a]) => [-0.5, 0, 0.5].map((w) => teil(kugel(0.009, 3), 'glatt', '#6a9a54', [v * (x + Math.sin(w + a) * 0.026), 0.008, z + Math.cos(w + a) * 0.028], { s: [0.8, 0.6, 2.4], r: [0, v * (w + a), 0] })))]),
  ] },
  geist: { rumpf: () => [teil(leib([[0, 0.02, 0.02], [0.08, 0.1, 0.09], [0.22, 0.12, 0.11], [0.34, 0.09, 0.09], [0.4, 0.01, 0.01]], 9, { fein: 2, falten: 0.1, wellen: 5 }), 'glatt', '#a8ffe0', [0, 0, 0], { hell: 1.5 }), ...[-1, 1].map((v) => teil(kugel(0.02, 6), 'glatt', '#10302c', [v * 0.04, 0.29, 0.085]))] },
  qualle: { rumpf: () => [teil(new T.SphereGeometry(0.13, 12, 5, 0, PI * 2, 0, PI / 2), 'glatt', '#b88aff', [0, 0.2, 0], { hell: 1.5 }), ...rundum(6, (x, z) => teil(rohr(0.006, 0.012, 0.24, 4), 'glatt', '#ffe27a', [x * 0.08, 0.09, z * 0.08], { r: [z * 0.2, 0, -x * 0.2], hell: 1.5 }))] },
  schaf: { rumpf: () => [
    ...[[0, 0.24, 0, 0.125], [0, 0.25, 0.11, 0.105], [0, 0.245, -0.12, 0.11], [0.065, 0.265, 0.045, 0.085], [-0.065, 0.265, -0.05, 0.085], [-0.06, 0.255, 0.07, 0.085], [0.06, 0.255, -0.075, 0.085], [0, 0.31, 0.02, 0.085], [0, 0.32, 0.17, 0.05]].map(([x, y, z, r], i) => teil(brocken(r), 'fell', i % 3 ? '#f6f0e4' : '#e8e0d0', [x, y, z])), teil(kugel(0.03, 6), 'fell', '#f6f0e4', [0, 0.25, -0.235]),
    teil(schlauch([[0, 0.3, 0.17, 0.045], [0, 0.31, 0.225, 0.05, 0.054], [0, 0.275, 0.285, 0.035, 0.036], [0, 0.255, 0.315, 0.02]], 9, { fein: 2 }), 'glatt', '#3a3230'),
    ...paar((v) => [teil(kugel(0.02, 6), 'glatt', '#4a403c', [v * 0.072, 0.31, 0.205], { s: [2, 0.6, 1], r: [0, 0, -v * 0.35] }), teil(kugel(0.009, 5), 'glatt', '#f4e8c0', [v * 0.04, 0.312, 0.25]), teil(kugel(0.005, 4), 'glatt', '#101010', [v * 0.046, 0.312, 0.256]),
      ...[0.1, -0.11].flatMap((z) => [teil(schlauch([[v * 0.062, 0.2, z, 0.034], [v * 0.064, 0.11, z + (z < 0 ? -0.014 : 0.006), 0.017], [v * 0.064, 0.025, z, 0.015]], 6, { fein: 2 }), 'glatt', '#3a3230'), teil(rohr(0.017, 0.021, 0.028, 6), 'glatt', '#1c1816', [v * 0.064, 0.014, z + 0.004])])]),
  ] },
  ente: { rumpf: () => [
    teil(schlauch([[0, 0.11, -0.2, 0.01], [0, 0.085, -0.14, 0.05, 0.036], [0, 0.06, -0.03, 0.088, 0.066], [0, 0.062, 0.07, 0.076, 0.066], [0, 0.085, 0.13, 0.04, 0.045]], 11, { fein: 3 }), 'feder', '#e8dcc0'), teil(schlauch([[0, 0.05, 0.03, 0.06, 0.05], [0, 0.07, 0.1, 0.056, 0.056], [0, 0.11, 0.125, 0.034, 0.036]], 9, { fein: 2 }), 'feder', '#8a5a3c'),
    teil(rohr(0.027, 0.031, 0.018, 9), 'glatt', '#ffffff', [0, 0.137, 0.122]), teil(schlauch([[0, 0.14, 0.12, 0.025], [0, 0.175, 0.115, 0.03, 0.034], [0, 0.2, 0.125, 0.036, 0.04], [0, 0.205, 0.155, 0.026, 0.028], [0, 0.2, 0.175, 0.01]], 9, { fein: 2 }), 'glatt', '#2f7a4a'),
    teil(schlauch([[0, 0.197, 0.165, 0.017, 0.013], [0, 0.189, 0.2, 0.019, 0.008], [0, 0.187, 0.228, 0.014, 0.004]], 7, { fein: 2 }), 'glatt', '#f0a030'), teil(kegel(0.03, 0.085, 5), 'feder', '#3a3230', [0, 0.115, -0.185], { r: [-1.15, 0, 0], s: [1.3, 1, 0.5] }),
    ...paar((v) => [teil(kugel(0.0075, 5), 'glatt', AUGE, [v * 0.033, 0.212, 0.142]), teil(schlauch([[v * 0.066, 0.085, 0.07, 0.014, 0.03], [v * 0.088, 0.085, -0.02, 0.016, 0.044], [v * 0.05, 0.105, -0.16, 0.005, 0.012]], 7, { fein: 3 }), 'feder', '#b0a088'), teil(kugel(0.02, 6), 'glatt', '#4a6ac8', [v * 0.09, 0.08, -0.055], { s: [0.45, 0.8, 1.7] })]),
  ] },
  krabbe: { rumpf: () => [
    teil(schlauch([[0, 0.075, -0.075, 0.05, 0.014], [0, 0.078, -0.045, 0.092, 0.034], [0, 0.08, 0.01, 0.112, 0.042], [0, 0.076, 0.055, 0.084, 0.032], [0, 0.072, 0.08, 0.05, 0.012]], 12, { fein: 2 }), 'glatt', '#e0603a'), teil(kugel(0.08, 8), 'glatt', '#f4c8a0', [0, 0.058, 0], { s: [1.15, 0.4, 0.85] }), ...[[0, -0.03], [0.045, 0], [-0.045, 0]].map(([x, z]) => teil(kugel(0.013, 5), 'glatt', '#f08a58', [x, 0.115, z], { s: [1.2, 0.5, 1] })),
    ...paar((v) => [teil(rohr(0.006, 0.008, 0.04, 5), 'glatt', '#e0603a', [v * 0.032, 0.115, 0.062]), teil(kugel(0.013, 6), 'glatt', '#1a1a1a', [v * 0.032, 0.14, 0.063]),
      teil(schlauch([[v * 0.09, 0.075, 0.045, 0.018], [v * 0.16, 0.085, 0.075, 0.017], [v * 0.155, 0.088, 0.115, 0.02]], 6, { fein: 2 }), 'glatt', '#d8542e'), teil(schlauch([[v * 0.155, 0.088, 0.105, 0.02], [v * 0.16, 0.09, 0.145, 0.034, 0.026], [v * 0.14, 0.092, 0.195, 0.016], [v * 0.115, 0.092, 0.22, 0.003]], 7, { fein: 2 }), 'glatt', '#f07a48'), teil(schlauch([[v * 0.135, 0.09, 0.15, 0.013], [v * 0.108, 0.09, 0.175, 0.011], [v * 0.103, 0.09, 0.205, 0.003]], 5, { fein: 2 }), 'glatt', '#ffb080'),
      ...[0, 1, 2].map((i) => teil(schlauch([[v * 0.085, 0.07, -0.05 + i * 0.035, 0.013], [v * 0.16, 0.105, -0.085 + i * 0.045, 0.011], [v * 0.215, 0.004, -0.11 + i * 0.055, 0.003]], 5, { fein: 2 }), 'glatt', '#c84a2a'))]),
  ] },
  boot: { rumpf: () => [teil(leib([[-0.75, 0.03, 0.05], [-0.5, 0.24, 0.2], [0.1, 0.3, 0.24], [0.6, 0.22, 0.2]], 12, { fein: 3 }), 'holz', '#a0563a', [0, 0.08, 0], { r: [-PI / 2, 0, 0], s: [1, 1, 0.75] }), teil(kasten(0.42, 0.03, 0.9), 'holz', '#d8b07a', [0, 0.19, 0.0]), teil(rohr(0.02, 0.025, 1.1, 6), 'holz', '#6d4526', [0, 0.7, 0.1]), teil(platte([[0, 0], [0.62, 0.05], [0.04, 0.85]], 0.012, 0), 'fell', '#f8f0dc', [0, 0.32, 0.08], { r: [0, PI / 2 + 0.3, 0] }), teil(kasten(0.02, 0.1, 0.16), 'fell', '#d8493a', [0, 1.2, 0.0])] },
};
/** Bewuchs und Beiwerk der neuen Landschaften. */
export const NEUEWUCHS = {
  herbstbaum: () => [teil(schlauch([[0, -0.05, 0, 0.2], [0.02, 0.3, 0, 0.12], [-0.02, 0.8, 0.02, 0.1]], 7, { fein: 2 }), 'rinde', '#5f4634'), ...[[0, 1.25, 0, 0.5], [0.36, 1.05, 0.1, 0.35], [-0.34, 1.08, -0.1, 0.38], [0.05, 1.02, 0.36, 0.33], [0.08, 1.62, -0.04, 0.33], [-0.24, 1.42, 0.2, 0.27], [0.28, 1.4, -0.16, 0.27]].map(([x, y, z, r], i) => teil(brocken(r), 'laub', ['#d87a2a', '#e09a34', '#c8562a', '#e8b84a', '#d0662c'][i % 5], [x, y, z]))],
  goldtanne: () => [teil(rohr(0.06, 0.12, 0.6, 7), 'rinde', '#6f5136', [0, 0.3, 0]), ...[[0.44, 0.9, 0.8], [0.35, 0.85, 1.25], [0.2, 0.7, 1.7]].map(([r, h, y], i) => teil(kegel(r, h, 10), 'laub', ['#c89a2e', '#d8ac3a', '#e8c04e'][i], [0, y, 0]))],
  kuerbis: () => [[0, 0, 0.15], [0.24, 0.1, 0.1]].flatMap(([x, z, r]) => [...rundum(6, (a, b) => teil(kugel(r * 0.7, 7), 'glatt', '#e8842a', [x + a * r * 0.42, r * 0.7, z + b * r * 0.42], { s: [1, 1.1, 1] })), teil(rohr(0.012, 0.02, 0.08, 5), 'rinde', '#5a7a34', [x, r * 1.5, z], { r: [0.2, 0, 0.2] })]),
  laubhaufen: () => [0, 1, 2, 3, 4, 5, 6].map((i) => teil(new T.CircleGeometry(0.07, 5), 'laub', ['#d87a2a', '#e8b84a', '#c8562a'][i % 3], [Math.sin(i * 2.4) * 0.14, 0.02 + (i % 3) * 0.012, Math.cos(i * 2.4) * 0.14], { r: [-PI / 2 + 0.2, i, 0] })),
  sternkristall: () => [[0, 0, 0.14, 0.9, 0, 0], [0.18, 0.08, 0.09, 0.55, 0.1, -0.35], [-0.17, 0.05, 0.1, 0.6, 0, 0.35], [0.03, 0.18, 0.07, 0.4, 0.45, 0]].map(([x, z, r, h, dx, dz], i) => teil(leib([[-0.05, r * 0.8, r * 0.8], [h * 0.4, r, r], [h * 0.8, r * 0.7, r * 0.7], [h, 0.004, 0.004]], 6, { fein: 1 }), 'kristall', ['#b46aff', '#7a9cff', '#e08aff', '#6ac8ff'][i], [x, 0, z], { r: [dx, i, dz], hell: 1.45, flach: true })),
  nachtfels: () => [teil(brocken(0.36), 'fels', '#5a527c', [0, 0.2, 0], { s: [1.1, 0.95, 1], flach: true }), teil(brocken(0.2), 'fels', '#6c6490', [0.27, 0.1, 0.2], { flach: true }), teil(zacke(0.07), 'kristall', '#c89aff', [-0.18, 0.4, 0.12], { s: [0.8, 1.6, 0.8], hell: 1.6 })],
  nachtgras: () => rundum(6, (x, z, a, i) => teil(schlauch([[x * 0.03, -0.02, z * 0.03, 0.016], [x * 0.06, 0.13, z * 0.06, 0.012], [x * 0.15, 0.27, z * 0.15, 0.001]], 3, { fein: 1 }), 'glatt', ['#7a6ac8', '#5a5aa8', '#9a7ad8'][i % 3])),
  schwebfels: () => [teil(brocken(0.5), 'fels', '#5c5280', [0, 1.1, 0], { s: [1.2, 0.6, 1.1], flach: true }), teil(kegel(0.42, 0.8, 7), 'fels', '#463e66', [0, 0.72, 0], { r: [PI, 0, 0], flach: true }), teil(brocken(0.4), 'laub', '#7a5ac0', [0, 1.34, 0], { s: [1.2, 0.3, 1.1] }), teil(zacke(0.14), 'kristall', '#ffe27a', [0.12, 1.62, 0], { s: [0.8, 1.9, 0.8], hell: 1.8 }), ...rundum(3, (x, z) => teil(brocken(0.09), 'fels', '#5c5280', [x * 0.6, 0.55, z * 0.6], { flach: true }))],
  strandfels: () => [teil(brocken(0.36), 'fels', '#94989a', [0, 0.18, 0], { s: [1.15, 0.85, 1], flach: true }), teil(brocken(0.22), 'fels', '#a8acac', [0.28, 0.1, 0.18], { flach: true }), teil(brocken(0.2), 'laub', '#5a7a4a', [-0.08, 0.38, 0], { s: [1.2, 0.3, 1] })],
  muschel: () => [teil(new T.SphereGeometry(0.07, 8, 4, 0, PI * 2, 0, PI / 2), 'glatt', '#ffd8c8', [0, 0, 0], { s: [1, 0.6, 1.1] }), teil(kegel(0.03, 0.12, 6), 'glatt', '#fff0dc', [0.13, 0.03, 0.05], { r: [PI / 2, 0, 0.6] })],
  pfahl: () => [[0, 0, 0.7], [0.2, 0.08, 0.5], [-0.1, 0.18, 0.42]].flatMap(([x, z, h]) => [teil(rohr(0.055, 0.065, h, 7), 'holz', '#7a5a3c', [x, h / 2, z]), teil(wulst(0.062, 0.014, 4, 10), 'fell', '#d8c8a0', [x, h * 0.75, z], { r: [PI / 2, 0, 0] })]),
  boje: () => [teil(rohr(0.1, 0.15, 0.2, 10), 'metall', '#d8493a', [0, 0.1, 0]), teil(rohr(0.105, 0.11, 0.07, 10), 'metall', '#f4efe4', [0, 0.2, 0]), teil(kegel(0.08, 0.18, 8), 'metall', '#d8493a', [0, 0.32, 0]), teil(kugel(0.035, 6), 'glatt', '#ffe88a', [0, 0.44, 0], { hell: 2 })],
};

/** Je Landschaft: [Tier, Anzahl, Art der Bewegung]. */
const LEBEN = {
  wald: [['drossel', 5, 'kreist'], ['falter', 4, 'flattert'], ['blaufalter', 3, 'flattert'], ['reh', 3, 'grast'], ['hase', 4, 'huepft'], ['ente', 4, 'schwimmt']],
  frost: [['schneevogel', 5, 'kreist'], ['pinguin', 7, 'watschelt'], ['fuchs', 2, 'grast']],
  duene: [['geier', 3, 'kreist'], ['kamel', 3, 'grast'], ['echse', 5, 'huscht']],
  glut: [['glutvogel', 5, 'kreist'], ['salamander', 7, 'huscht']],
  moor: [['rabe', 6, 'kreist'], ['unke', 6, 'huepft'], ['geist', 5, 'schwebt']],
  klamm: [['drossel', 4, 'kreist'], ['schaf', 6, 'grast'], ['falter', 4, 'flattert'], ['ente', 3, 'schwimmt']],
  herbst: [['gans', 7, 'zieht'], ['gans', 6, 'steigt'], ['reh', 3, 'grast'], ['hase', 4, 'huepft'], ['falter', 3, 'flattert'], ['ente', 3, 'schwimmt']],
  sterne: [['sternfalter', 9, 'flattert'], ['qualle', 7, 'schwebt']],
  kueste: [['moewe', 7, 'kreist'], ['krabbe', 7, 'huscht'], ['boot', 3, 'segelt'], ['ente', 3, 'schwimmt']],
};
const zufall = (a = 0, b = 1) => a + Math.random() * (b - a), TEMPO = { grast: 0.22, huepft: 0.9, watschelt: 0.25, huscht: 1.1 };

export class Leben {
  constructor(modelle, gelaende, art, frei) {
    const { b, h, gruppe } = gelaende; this.g = gelaende; this.b = b; this.h = h; this.o = new T.Object3D(); this.herden = []; this.uhr = this.scheu = 0; this.steigt = 99; this.gelandet = null; const platz = () => { for (let i = 0; i < 60; i++) { const s = i % 5, x = s < 4 ? (s % 2 ? 1 : -1) * (b / 2 + zufall(0.7, 2.6)) : zufall(-b / 2, b / 2), z = s < 4 ? zufall(-h / 2 + 0.5, h / 2 - 1) : -h / 2 - zufall(1, 2.2); if (this.eben(x, z) && !frei(x, z)) return [x, z]; } return null; };
    for (const [name, n, weise] of LEBEN[art] ?? []) {
      const tor = gelaende.tore[0], tiere = [], teich = [...gelaende.teiche.map((t) => [t.x, t.z, t.r * 0.55, 0.88])]; const mitte = platz();
      for (let i = 0; i < n; i++) {
        const t = { p: zufall(0, 6.3), s: zufall(0.85, 1.15), i };
        if (['grast', 'huepft', 'watschelt', 'huscht'].includes(weise)) { const o = (weise === 'watschelt' && mitte && i % 4) ? [mitte[0] + zufall(-0.6, 0.6), mitte[1] + zufall(-0.8, 0.8)] : platz(); if (!o) continue;
          // Das erste Reh, der erste Fuchs, die erste Echse stehen dort, wo man sie vom Tor aus sieht.
          if (!i && ['reh', 'fuchs', 'echse', 'schaf', 'hase'].includes(name)) for (let v = 0, best = Infinity; v < 40; v++) { const q = platz(); if (!q) continue; const l = Math.hypot(q[0] - tor.x, q[1] - tor.z), wert = l + (l < 1.8 ? 9 : 0) + (this.verdeckt(q[0], q[1]) ? 14 : 0); if (wert < best) { best = wert; [o[0], o[1]] = q; } }
          Object.assign(t, { x: o[0], z: o[1], hx: o[0], hz: o[1], w: zufall(0, 6.3), ruht: zufall(0, 4), zx: o[0], zz: o[1] }); }
        else if (weise === 'schwimmt') { if (!teich.length) continue; t.teich = teich[i % teich.length]; }
        tiere.push(t);
      }
      if (!tiere.length) continue; const { rumpf, fluegel } = modelle.tier(name), m = modelle.schar(rumpf, tiere.length), f = fluegel && modelle.schar(fluegel, tiere.length * 2); gruppe.add(m); if (f) gruppe.add(f); this.herden.push({ name, m, f, tiere, weise, x: zufall(-b / 4, b / 4), z: zufall(-h / 4, h / 4) });
    }
  }
  platz(name) { return this.herden.find((h) => h.name === name)?.tiere[0] ?? null; }
  /** Gänse steigen an den Toren auf, aus denen gleich jemand kommt. */
  steigeAuf() { this.steigt = 0; }
  /** Blick zum nächsten Tor. */
  zumTor(t) { let b = null, nah = Infinity; for (const q of this.g.tore) { const l = Math.hypot(q.x - t.x, q.z - t.z); if (l < nah) { nah = l; b = q; } } return Math.atan2(b.x - t.x, b.z - t.z); }
  /** Steht zwischen dem Ort und der Kamera etwas Hohes? */
  verdeckt(x, z) { for (const [art, l] of Object.entries(this.g.orte)) if (/tanne|baum|palme|obelisk|ruine|basalt|nadel/.test(art)) for (const q of l) if (Math.abs(q[0] - x) < 1.35 && q[2] > z - 0.9 && q[2] < z + 3.4) return true; return false; }
  eben(x, z) { const y = this.g.hoehe(x, z); return y > -0.05 && Math.abs(this.g.hoehe(x + 0.3, z) - y) + Math.abs(this.g.hoehe(x, z + 0.3) - y) < 0.2; }

  /** Bewegt alle Tiere. Bei ruhiger Darstellung bleiben sie stehen, wo sie sind. Mit `wacht` werden sie bei Gefahr scheu und im dichten Kampf langsamer. */
  bewege(zeit, dt, wacht = null) {
    if (wacht) { dt = wacht.steht ? 0 : dt * wacht.rand; zeit = this.uhr += dt; this.scheu += ((wacht.gefahr > 0.4 ? 1 : 0) - this.scheu) * (1 - Math.exp(-dt / (wacht.gefahr > 0.4 ? 1.1 : 3.5))); this.aktiv = wacht.aktiv; } this.steigt += dt;
    const { o, scheu } = this, sterne = this.g.orte.sternkristall;
    for (const { m, f, tiere, weise, name, x: cx, z: cz } of this.herden) { this.name = name;
      tiere.forEach((t, k) => {
        let x, y, z, w, schlag = 0, neig = 0, roll = 0;
        if (weise === 'kreist') { const a = zeit * 0.16 * t.s + t.p + t.i * 0.35, rx = (this.b * 0.42 + (t.i % 3) * 0.9) * (1 + 0.45 * scheu), rz = (this.h * 0.3 + (t.i % 2) * 1.1) * (1 + 0.45 * scheu); x = cx + Math.cos(a) * rx; z = cz + Math.sin(a) * rz; y = 3 + Math.sin(a * 2 + t.p) * 0.35; w = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz); roll = -0.25; if (scheu > 0.01 && this.name === 'moewe') z += scheu * this.h * 0.62; const f0 = zeit * 9 + t.p, kraft = Math.min(1, Math.max(0, 0.5 - Math.sin(zeit * 0.5 + t.p * 3) * 2.2)); schlag = 0.12 + kraft * (Math.sin(f0 + 0.35 * Math.sin(f0)) * 0.62); y -= kraft * Math.sin(f0) * 0.03; }
        else if (weise === 'zieht') { const lang = this.h + 26, q = (zeit * 1.1) % lang, reihe = Math.ceil(t.i / 2), v = t.i % 2 ? 1 : -1; x = cx + v * reihe * 0.6 + q * 0.18 - 3; z = this.h / 2 + 11 - q + reihe * 0.62; y = 3.4 + Math.sin(zeit + t.p) * 0.08; w = PI - 0.18; const f0 = zeit * 6 + reihe * 0.6; schlag = 0.08 + Math.sin(f0 + 0.35 * Math.sin(f0)) * 0.55; y -= Math.sin(f0) * 0.035; }
        else if (weise === 'flattert') { const a = zeit * 0.22 * t.s + t.p, v = t.i % 2 ? 1 : -1; x = v * (this.b * 0.42) + Math.sin(a * 1.7) * 1.9 + Math.sin(a * 5) * 0.25; z = Math.sin(a * 0.6 + t.p * 2) * this.h * 0.42; y = 0.75 + Math.max(0, this.g.hoehe(x, z)) + Math.sin(a * 6) * 0.2; w = a * 2; schlag = Math.sin(zeit * 14 + t.p * 5) * 1.0;
          if (name === 'sternfalter') { x += v * scheu * 3.2; if (!t.i && sterne?.length) { const k = this.kristall ??= sterne.reduce((a, q) => (Math.hypot(q[0] - this.g.tore[0].x, q[2] - this.g.tore[0].z) < Math.hypot(a[0] - this.g.tore[0].x, a[2] - this.g.tore[0].z) ? q : a)), c = (zeit + 9) % 26, q = Math.min(1, Math.max(0, Math.min(c / 2.5, (15 - c) / 2.5))) * (1 - scheu), s = q * q * (3 - 2 * q), hoch = k[1] + 0.9 * k[3]; x += (k[0] - x) * s; z += (k[2] - z) * s; y += (hoch - y) * s; if (s > 0.95) schlag = 0.9 + Math.sin(zeit * 1.3) * 0.25; this.gelandet = s > 0.95 ? { x, y, z } : null; } } }
        else if (weise === 'steigt') { const q = this.steigt, tore = this.g.tore, k = [...(this.aktiv ?? [0])], p = tore[k[t.i % k.length] ?? 0];
          const ab = Math.max(0, q - t.i * 0.13), aus = 0.9 + ab * 0.8, dx = -Math.sin(p.dreh), dz = -Math.cos(p.dreh), reihe = (t.i % 3 - 1) * (0.5 + ab * 0.22); x = p.x + dx * aus + dz * reihe; z = p.z + dz * aus - dx * reihe; y = Math.max(0, this.g.hoehe(x, z)) + 0.25 + ab * 0.85; w = Math.atan2(dx, dz); neig = -0.3; schlag = Math.sin(zeit * 13 + t.i) * 0.8; if (q > 7) { y = -9; } }
        else if (weise === 'schwebt') { const a = zeit * 0.1 * t.s + t.p, v = t.i % 2 ? 1 : -1; x = v * (this.b / 2 + 1.1 + (name === 'qualle' ? scheu * 1.8 : 0)) + Math.sin(a * 2.1) * 0.9; z = -this.h / 2 + (t.i + 0.5 + Math.sin(a) * 0.45) * this.h / tiere.length; y = Math.max(0, this.g.hoehe(x, z)) + 0.35 + Math.sin(zeit * 0.9 + t.p) * 0.16; w = v * -PI / 2 + Math.sin(a * 3) * 0.6; neig = 0.12; }
        else if (weise === 'schwimmt') { const [tx, tz, r, ty] = t.teich, a = zeit * 0.13 * t.s + t.p; x = tx + Math.cos(a) * r; z = tz + Math.sin(a) * r; y = ty + Math.sin(zeit * 1.6 + t.p) * 0.012; w = -a; if (scheu > 0.01) { const sx = tx + (t.i - (tiere.length - 1) / 2) * 0.3, sz = tz - r * 1.05; x += (sx - x) * scheu; z += (sz - z) * scheu; w = -a * (1 - scheu); } } // Enten ziehen ans geschützte Ufer
        else if (weise === 'segelt') { const lang = this.b + 26, q = (zeit * (0.24 + t.i * 0.05) + t.p * 9) % lang; x = (q - lang / 2) * (t.i % 2 ? 1 : -1); z = this.h / 2 + 3.4 + t.i * 1.5; y = -0.7 + Math.sin(zeit * 0.9 + t.p) * 0.1; w = t.i % 2 ? PI / 2 : -PI / 2; roll = Math.sin(zeit * 0.9 + t.p + 0.9) * 0.08; }
        else ({ x, y, z, w, neig } = this.laufe(t, weise, zeit, dt));
        o.position.set(x, y, z); o.rotation.set(neig, w, roll, 'YXZ'); o.scale.setScalar(t.s * (f && weise !== 'flattert' ? 1.25 : 1)); o.updateMatrix(); m.setMatrixAt(k, o.matrix);
        if (f) for (const v of [0, 1]) { const q = this.q ??= new T.Object3D(); q.rotation.set(0, v ? PI : 0, schlag, 'YXZ'); q.updateMatrix(); q.matrix.premultiply(o.matrix); f.setMatrixAt(k * 2 + v, q.matrix); }
      });
      m.instanceMatrix.needsUpdate = true; if (f) f.instanceMatrix.needsUpdate = true;
    }
  }
  /** Tiere am Boden: stehen, sich umsehen, ein Stück weiterziehen und nie zu weit weg vom Platz. */
  laufe(t, weise, zeit, dt) {
    const tempo = TEMPO[weise]; let hub = 0, neig = 0;
    if (this.scheu > 0.3) { // Bei Gefahr: der Fuchs verschwindet nach außen, alle anderen heben den Kopf und schauen zum Tor
      const flieht = this.name === 'fuchs' && Math.abs(t.x) < this.b / 2 + 4.6, ziel = flieht ? Math.sign(t.x) * Math.PI / 2 : this.zumTor(t); t.w += Math.atan2(Math.sin(ziel - t.w), Math.cos(ziel - t.w)) * Math.min(1, dt * 5); if (flieht) t.x += Math.sign(t.x) * dt * 1.3; t.ruht = Math.max(t.ruht, 2); return { x: t.x, y: this.g.hoehe(t.x, t.z), z: t.z, w: t.w, neig: 0 };
    }
    if (t.ruht > 0) { t.ruht -= dt; if (weise === 'grast') neig = Math.sin(zeit * 0.7 + t.p) > 0.1 ? 0.16 : 0; if (t.ruht <= 0) for (let i = 0; i < 6; i++) { const x = t.hx + zufall(-1.1, 1.1), z = t.hz + zufall(-1.4, 1.4); if (this.eben(x, z) && Math.abs(x) > this.b / 2 + 0.4 === Math.abs(t.hx) > this.b / 2 + 0.4 && (Math.abs(x) > this.b / 2 + 0.4 || z < -this.h / 2 - 0.6)) { t.zx = x; t.zz = z; break; } } }
    else { const dx = t.zx - t.x, dz = t.zz - t.z, l = Math.hypot(dx, dz); if (l < 0.05) t.ruht = zufall(1.5, weise === 'huscht' ? 4 : 7); else { const s = Math.min(l, tempo * dt); t.x += dx / l * s; t.z += dz / l * s; const ziel = Math.atan2(dx, dz); t.w += Math.atan2(Math.sin(ziel - t.w), Math.cos(ziel - t.w)) * Math.min(1, dt * 7); if (weise === 'huepft') hub = Math.abs(Math.sin(zeit * 8 + t.p)) * 0.13; if (weise === 'watschelt') neig = Math.sin(zeit * 9 + t.p) * 0.08; } }
    return { x: t.x, y: this.g.hoehe(t.x, t.z) + hub, z: t.z, w: t.w, neig };
  }
}
