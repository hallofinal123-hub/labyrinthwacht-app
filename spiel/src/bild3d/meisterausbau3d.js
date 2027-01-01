// Ausbau der Türme mit zwei Meisterwegen, Stufe IV bis IX. Der Meisterkörper aus meister3d.js, bosstuerme3d.js und himmelsturm3d.js bleibt,
// dazu kommen je Stufe Bauteile: IV ein kennzeichnendes Teil, V ein bewegter Antrieb, VI eine neue Kontur, VII bis IX das Motiv der Spezialisierung.
// n = 0 bis 5 steht für IV bis IX, z = 0 oder 1 für die Spezialisierung, w = 0 oder 1 für den Meisterweg. Rückgabe wie in ausbau3d.js.
import { kasten, rohr, kegel, kugel, zacke, brocken, teil, rundum, DUNKELHOLZ, GOLD } from './baukasten.js';
import { schlauch, leib, platte, setz, beide } from './figur.js';
import { ring, quer, laengs, niete, wendel, kette, trommel, schwungfeder } from './ausbau3d.js';

const PI = Math.PI, MESSING = '#e6b04a', BRONZE = '#c07c3a', STAHL = '#a9b4c2', HELL = '#dfe7f0', DUNKEL = '#505a66', EICHE = '#9a6436', TAU = '#e2c48c';
const liegt = [PI / 2, 0, 0];
const k = (b, h, l, feld, farbe, ort, r = [0, 0, 0], hell = 1) => teil(kasten(b, h, l), feld, farbe, ort, { r, hell });
const pl = (u, d, feld, farbe, ort, r = [0, 0, 0], hell = 1, fase = 0.006) => teil(platte(u, d, fase), feld, farbe, ort, { r, hell });
const sl = (p, feld, farbe, n = 6, hell = 1, o = {}) => teil(schlauch(p, n, o), feld, farbe, [0, 0, 0], { hell });
const st = (r0, r1, h, feld, farbe, ort, r = [0, 0, 0], n = 10, hell = 1) => teil(rohr(r1, r0, h, n), feld, farbe, ort, { r, hell });
const eis = (g, ort, s = [0.8, 1.7, 0.8], farbe = '#a8e8ff', hell = 1.5, r = [0, 0, 0]) => teil(zacke(g), 'kristall', farbe, ort, { s, r, hell, flach: true });
const licht = (g, ort, farbe, hell = 2, s = [1, 1, 1]) => teil(kugel(g, 8), 'glatt', farbe, ort, { s, hell });
/** Bewegtes Teil. */
const w3 = (teile, ort, art, mehr = {}) => ({ teile, ort, art, ...mehr });
const am = { amKopf: true };

export const MEISTER = {
  // ---------- 2 Pfeil: Scharfschütze, Salvenwerfer ----------
  pfeil: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2;
    if (!w) {
      d.push(...beide((s) => [sl([[s * 0.02, 0.2, 0.62, 0.022], [s * 0.1, 0.27, 0.62, 0.02], [s * 0.1, 0.42, 0.62, 0.012]], 'gold', GOLD), niete([s * 0.1, 0.43, 0.62], '#fff0b0', 0.024)]), k(0.16, 0.035, 0.05, 'platte', DUNKEL, [0, 0.2, 0.62])); // Visiergabel
      if (V) { for (const s of [-1, 1]) q.push(w3([ring(0.085, 0.022, 'bronze', MESSING, [0, 0, 0], [0, PI / 2, 0], 1, 14), quer(0.03, 0.05, 'platte', DUNKEL, [0, 0, 0], 8), k(0.02, 0.15, 0.02, 'bronze', BRONZE, [0, 0, 0]), k(0.02, 0.02, 0.15, 'bronze', BRONZE, [0, 0, 0])], [s * 0.14, 0.16, 0.12], 'klinke', { weit: 2.6, ...am })); d.push(k(0.28, 0.035, 0.04, 'platte', DUNKEL, [0, 0.13, 0.12]), ...beide((s) => sl([[s * 0.14, 0.24, 0.12, 0.009], [s * 0.2, 0.21, 0.5, 0.009], [s * 0.25, 0.2, 0.76, 0.009]], 'seil', TAU, 4))); }
      if (VI) d.push(...beide((s) => [pl([[0, -0.1], [s * 0.2, -0.05], [s * 0.26, 0.24], [s * 0.16, 0.4], [s * 0.04, 0.34], [s * 0.05, 0.08], [0, 0.02]], 0.035, 'platte', '#5a7ab0', [s * 0.03, 0.16, 0.34], [0, s * 0.3, 0]), ...[[0.09, 0], [0.2, 0.18], [0.14, 0.3]].map(([x, y]) => niete([s * (0.03 + x), 0.16 + y, 0.37], GOLD, 0.018))]));
    } else {
      d.push(...[-0.66, -0.33, 0, 0.33, 0.66].flatMap((a) => setz([k(0.075, 0.19, 0.12, 'holz', '#2f4d7d', [0, 0, 0]), k(0.085, 0.025, 0.13, 'platte', HELL, [0, 0.09, 0]), licht(0.02, [0, 0.03, 0.065], '#6fd8ff')], [-Math.sin(a) * 0.3, 0.16, -Math.cos(a) * 0.3], [0, a, 0]))); // Fächermagazin
      if (V) for (const s of [-1, 1]) q.push(w3([sl([[0, 0, 0, 0.036], [s * 0.17, 0.05, 0.02, 0.028], [s * 0.3, 0.1, -0.08, 0.012]], 'platte', '#6fb0e8'), niete([0, 0.01, 0.03], GOLD, 0.034)], [s * 0.08, 0.34, 0.3], 'fluegel', { seite: s, ruhe: 0.1, weit: 0.55, ...am }));
      if (VI) d.push(...[-0.8, -0.4, 0, 0.4, 0.8].flatMap((a, i) => setz([st(0.011, 0.011, 0.5, 'holz', '#d8c08a', [0, 0.25, 0], [0, 0, 0], 5), ...[0, PI / 2].map((r) => pl([[-0.045, 0], [0.045, 0], [0.045, 0.1], [0, 0.15], [-0.045, 0.1]], 0.01, 'glatt', i % 2 ? '#ffffff' : '#6fd8ff', [0, 0.36, 0], [0, r, 0]))], [-Math.sin(a) * 0.2, 0.22, -0.3], [-0.28, 0, a * 0.62])));
    }
    if (n > 2 && !z) { // Jagdpfeil: breite Jagdspitze, lange Befiederung
      const l = 0.72 + S * 0.14, pf = [st(0.022, 0.022, l, 'holz', '#6a4020', [0, 0, 0], liegt, 7), pl([[0, 0.3 + S * 0.03], [0.1 + S * 0.02, 0], [0.05, 0.03], [0, -0.02], [-0.05, 0.03], [-0.1 - S * 0.02, 0]], 0.022, 'platte', '#f0f6ff', [0, 0, l / 2 - 0.03], liegt, 1.2), ...rundum(3, (x, y, a) => setz([pl([[0, 0], [0.09 + S * 0.014, -0.05], [0.1 + S * 0.014, -0.2], [0, -0.26]], 0.012, 'glatt', S > 2 ? '#e8402a' : '#ff7a4a', [0, 0, 0], liegt)], [0, 0, -l / 2 + 0.26], [0, 0, a + 0.5]))];
      m.push(...setz([st(0.09, 0.075, 0.34, 'leder', '#7a4426', [0, 0.17, 0]), ring(0.09, 0.016, 'gold', GOLD, [0, 0.33, 0], liegt, 1, 12)], [-0.44, 0.2, 0.5], [0, 0, 0.1]), ...[0, 1, 2].slice(0, S).flatMap((i) => setz([...beide((s) => pl([[0, 0], [s * 0.05, 0.03], [s * 0.05, 0.2], [0, 0.26]], 0.012, 'glatt', '#ff7a4a', [0, 0, 0])), st(0.01, 0.01, 0.3, 'holz', TAU, [0, 0.08, 0], [0, 0, 0], 5)], [-0.46 + (i - 1) * 0.055, 0.52, 0.5 + (i % 2) * 0.04], [0, i * 0.5, 0.1])));
      if (n > 3) q.push(w3(setz(pf, [0, 0, 0], [-0.32, 0, 0]), [0, w ? 0.62 : 0.52, 0.02], 'hub', { weit: 0.05, ...am })); if (n > 3) d.push(...beide((s) => sl([[s * 0.09, 0.12, -0.14, 0.022], [s * 0.1, 0.4, -0.16, 0.018], [0, w ? 0.58 : 0.5, -0.1, 0.014]], 'gold', GOLD)));
      if (n > 4) d.push(...beide((s) => [0, 1, 2].flatMap((i) => schwungfeder(0.42 - i * 0.05, i % 2 ? '#ff7a4a' : '#e8402a', [s * 0.12, 0.3 - i * 0.02, -0.26 - i * 0.03], [-0.5, 0, -s * (0.55 + i * 0.35)]))));
    }
    if (n > 2 && z) { // Gabelpfeil: gegabelte Spitze, doppelter Schliff
      const g = (b, l, farbe = '#eef4fa') => [...beide((s) => [pl([[0, 0], [s * b * 0.5, l * 0.2], [s * b, l * 0.55], [s * b * 0.86, l], [s * b * 0.6, l * 0.62], [s * b * 0.2, l * 0.42], [0, l * 0.36]], 0.03, 'platte', farbe, [0, 0, 0], [0, 0, 0], 1.2), k(0.02, l * 0.34, 0.034, 'gold', '#ffd45a', [s * b * 0.86, l * 0.62, 0], [0, 0, s * 0.14])]), niete([0, l * 0.14, 0.01], GOLD, 0.03)];
      d.push(...setz(g(0.2, 0.36), [0, w ? 0.36 : 0.22, w ? 0.52 : 0.76], [1.1, 0, 0])); m.push(...setz([...g(0.13, 0.3), st(0.018, 0.018, 0.3, 'holz', EICHE, [0, -0.13, 0], [0, 0, 0], 6)], [-0.44, 0.5, 0.52], [0, 0, 0.1]));
      if (n > 3) for (const s of [-1, 1]) q.push(w3([sl([[0, 0, 0, 0.03], [s * 0.14, 0.02, 0.12, 0.026], [s * 0.16, 0.02, 0.34, 0.004]], 'platte', '#c8d4e0', 6, 1.1, { eckig: 3 }), niete([0, 0, 0.02], GOLD, 0.034)], [s * 0.1, w ? 0.42 : 0.3, 0.3], 'klappe', { achse: 'y', seite: s, weit: -0.5, ...am }));
      if (n > 4) d.push(st(0.036, 0.03, 0.5, 'holz', DUNKELHOLZ, [0, 0.4, -0.22], [-0.12, 0, 0]), ...setz(g(0.3, 0.6, '#d8e6f4'), [0, 0.52, -0.24], [-0.12, 0, 0]));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: 1.66 + (n > 4 ? 0.3 : VI ? 0.1 : 0) };
  },

  // ---------- 3 Kanone: Mörser, Drachenrohr ----------
  kanone: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2;
    if (!w) {
      d.push(...beide((s) => [...Array.from({ length: 9 }, (_, i) => { const a = -0.3 + i * 0.26; return k(0.045, 0.055, 0.05, 'gold', GOLD, [s * 0.365, 0.32 - Math.cos(a) * 0.23, Math.sin(a) * 0.23 - 0.02], [-a, 0, 0]); }), sl([-0.35, 0.2, 0.75, 1.3, 1.85].map((a) => [s * 0.36, 0.32 - Math.cos(a) * 0.2, Math.sin(a) * 0.2 - 0.02, 0.026]), 'platte', '#7a4a2a')])); // Zahnsegment
      if (V) for (const s of [-1, 1]) q.push(w3([ring(0.1, 0.02, 'gold', GOLD, [0, 0, 0], [0, PI / 2, 0], 1, 14), ...rundum(4, (c, e, a) => k(0.02, 0.018, 0.19, 'gold', '#c8883e', [0, 0, 0], [a, 0, 0])), quer(0.02, 0.1, 'holz', EICHE, [s * 0.04, 0.1, 0], 7)], [s * 0.42, 0.1, -0.14], 'klinke', { weit: 2.2, ...am }));
      if (VI) { q.push(w3([teil(leib([[-0.17, 0.12, 0.1], [-0.1, 0.19, 0.13], [0.1, 0.19, 0.13], [0.16, 0.1, 0.08]], 8, { fein: 1 }), 'platte', '#4a3c34'), ring(0.05, 0.02, 'gold', GOLD, [0, 0.18, 0]), k(0.3, 0.035, 0.28, 'gold', '#c8883e', [0, 0, 0])], [0, 0.24, -0.4], 'gegen', am)); d.push(...beide((s) => sl([[s * 0.24, 0.32, -0.02, 0.045], [s * 0.2, 0.46, -0.26, 0.04], [s * 0.1, 0.5, -0.42, 0.034]], 'platte', '#5a4a40')), quer(0.03, 0.26, 'gold', GOLD, [0, 0.5, -0.42], 8)); } // Gegengewicht
    } else {
      const schuppen = VI ? [-0.2, -0.05, 0.1, 0.25, 0.4, 0.55, 0.7] : V ? [-0.1, 0.1, 0.3, 0.5] : [-0.1, 0.15, 0.4]; d.push(...schuppen.flatMap((e, i) => [-1.1, -0.55, 0, 0.55, 1.1].map((a) => { const r = 0.185 - Math.max(0, e) * 0.085; return pl([[-0.06, 0], [0.06, 0], [0.065, 0.08], [0, 0.17], [-0.065, 0.08]], 0.02, 'platte', (i + Math.round(a)) % 2 ? '#c04a26' : '#8f2c1a', [Math.sin(a) * r, 0.24 + Math.cos(a) * r, e - 0.08], [PI / 2 - 0.22, 0, 0]).rotateZ(0); }))); // Schuppen
      if (V) q.push(w3([k(0.21, 0.055, 0.3, 'platte', '#a8442a', [0, 0, 0.14]), ...beide((s) => [0.1, 0.18, 0.26].map((e) => teil(kegel(0.02, 0.09, 5), 'glatt', '#fff4dc', [s * 0.085, 0.06, e]))), quer(0.04, 0.27, 'gold', GOLD, [0, 0, 0], 10)], [0, 0.13, 0.84], 'klinke', { weit: 0.42, ...am })); // Scharnierkiefer
      if (VI) d.push(...beide((s) => [sl([[s * 0.09, 0.4, 0.8, 0.05], [s * 0.2, 0.52, 0.6, 0.044], [s * 0.24, 0.66, 0.3, 0.028], [s * 0.2, 0.82, 0.06, 0.003]], 'glatt', '#f0d8a8', 7), sl([[s * 0.13, 0.27, 0.9, 0.03], [s * 0.24, 0.24, 0.74, 0.022], [s * 0.3, 0.3, 0.56, 0.002]], 'glatt', '#f0d8a8', 6)]));
    }
    const vorn = w ? [0, 0.24, 1.12] : [0, 0.76, 0.2], neig = w ? [0, 0, 0] : [-1.15, 0, 0]; // Mündung
    if (n > 2 && !z) { // Hohlladung: Hohlkegel und schmaler Stich
      const r = 0.13 + S * 0.014, l = 0.2 + S * 0.05; const stich = [laengs(0.022, 0.004, l + 0.1, 'glatt', '#fff0c0', [0, 0, l * 0.6], 8, 2.1), ...rundum(4, (x, y) => sl([[x * r, y * r, -0.04, 0.02], [x * r * 0.5, y * r * 0.5, l * 0.4, 0.015], [0, 0, l * 0.8, 0.012]], 'gold', GOLD)), ring(r, 0.024, 'bronze', MESSING, [0, 0, -0.04])];
      d.push(...setz(w ? stich.slice(0, 1) : stich, vorn, neig)); m.push(...[0, 1, 2].slice(0, S).flatMap((i) => setz([st(0.055, 0.055, 0.16, 'bronze', BRONZE, [0, 0.08, 0]), teil(kegel(0.055, 0.17, 10), 'platte', HELL, [0, 0.245, 0]), ring(0.055, 0.012, 'gold', GOLD, [0, 0.13, 0], liegt, 1, 12)], [0.34 + (i % 2) * 0.14, 0.19, 0.5 - i * 0.12])));
      if (n > 3) q.push(w3([ring(w ? 0.19 : 0.11, 0.026, 'gold', GOLD, [0, 0, 0]), ...rundum(6, (x, y, a) => k(0.03, 0.09, 0.02, 'platte', HELL, [x * (w ? 0.2 : 0.11), y * (w ? 0.2 : 0.11), 0], [0, 0, a + 0.7]))], w ? [0, 0.25, 0.62] : [0, 0.62, 0.14], 'rad', { tempo: 1.4, dreh: neig, ...am }));
      if (n > 4) d.push(...(w ? beide((s) => [pl([[0, 0], [0.62, 0.05], [0.8, 0.02], [0.58, -0.05], [0, -0.1]], 0.035, 'gold', GOLD, [s * 0.24, 0.3, 0.3], [0, -PI / 2, s * 0.3]), sl([[s * 0.24, 0.3, 0.2, 0.04], [s * 0.3, 0.5, -0.1, 0.03], [s * 0.28, 0.8, -0.34, 0.003]], 'gold', '#ffcf6a')]) : setz(rundum(6, (x, y, a) => pl([[-0.05, 0], [0.05, 0], [0.035, 0.24], [0, 0.42], [-0.035, 0.24]], 0.03, 'gold', '#ffcf6a', [x * 0.3, 0, y * 0.3], [y * 0.35, PI / 2 - a, -x * 0.35])), [0, 0.7, 0.16], [0.42, 0, 0])));
    }
    if (n > 2 && z) { // Streuladung: Bündelhülse, Mantelstücke nach außen
      const r = 0.12 + S * 0.012, m0 = 5 + S; d.push(...setz([...rundum(m0, (x, y) => [laengs(0.04, 0.04, 0.17, 'platte', DUNKEL, [x * r, y * r, 0.02], 8), licht(0.026, [x * r, y * r, 0.11], '#ff9a3a')]), laengs(0.045, 0.045, 0.19, 'platte', DUNKEL, [0, 0, 0.03], 8), licht(0.03, [0, 0, 0.13], '#ff9a3a'), ring(r + 0.045, 0.02, 'gold', GOLD, [0, 0, -0.02])], vorn, neig));
      m.push(...rundum(3 + S * 2, (x, y, a, i) => teil(kugel(0.055, 8), 'platte', i % 2 ? '#4a4a50' : '#6a5a50', [0.4 + x * 0.1 * (i % 3), 0.24 + (i % 2) * 0.08, 0.42 + y * 0.1 * (i % 3)])));
      if (n > 3) for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; q.push(w3(setz([pl([[-0.045, 0], [0.045, 0], [0.06, 0.08], [0.02, 0.14], [-0.03, 0.1], [-0.06, 0.13]], 0.022, 'platte', '#b8622c', [0, 0, 0], [0.5, 0, 0])], [0, 0, 0], [0, 0, a - PI / 2]).map((t) => (w ? t : t.rotateX(-1.15))), [vorn[0] + Math.cos(a) * (r + 0.05), vorn[1] + Math.sin(a) * (r + 0.05) * (w ? 1 : 0.42), vorn[2] - 0.02 - (w ? 0 : Math.sin(a) * (r + 0.05) * 0.9)], 'puls', am)); }
      if (n > 4) d.push(...(w ? beide((s) => [0, 1, 2].flatMap((i) => setz([st(0.05, 0.05, 0.34, 'platte', DUNKEL, [0, 0.17, 0]), licht(0.034, [0, 0.35, 0], '#ff9a3a'), ring(0.05, 0.012, 'gold', GOLD, [0, 0.28, 0], liegt, 1, 10)], [s * (0.16 + i * 0.05), 0.3, 0.05 - i * 0.14], [-0.3, 0, -s * (0.4 + i * 0.22)]))) : rundum(7, (x, y, a) => setz([st(0.05, 0.06, 0.3, 'platte', DUNKEL, [0, 0.15, 0]), licht(0.036, [0, 0.31, 0], '#ff9a3a'), ring(0.055, 0.012, 'gold', GOLD, [0, 0.24, 0], liegt, 1, 10)], [x * 0.3, 0.62 + y * -0.1, y * 0.3 + 0.1], [y * 0.6 + 0.3, 0, -x * 0.6]))));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, ...(w ? {} : { hoehe: 1.45 }) };
  },

  // ---------- 4 Frost: Eiskern, Blizzard ----------
  frost: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, E = '#a8e8ff', r = {};
    if (!w) { // drei massive Eisbacken statt Klammern
      r.zusatz = []; const h = VI ? 1.05 : 0.8; r.werke = Array.from({ length: 3 }, (_, i) => { const a = i * PI * 2 / 3 + PI / 2 + PI / 3; return w3(setz([teil(leib([[0, 0.14, 0.07], [h * 0.3, 0.19, 0.1], [h * 0.7, 0.15, 0.08], [h, 0.002, 0.002]], 5, { fein: 1 }), 'kristall', i % 2 ? '#7ccdf2' : '#9adcfa', [0, 0, 0], { r: [0.1, 0, 0], hell: 1.3, flach: true }), k(0.27, 0.05, 0.13, 'platte', HELL, [0, 0.05, 0.02]), eis(0.045, [0, h * 0.42, 0.1], [0.8, 1.6, 0.5], '#e8fbff', 1.8)], [0, 0, 0], [0, PI / 2 - a, 0]), [Math.cos(a) * 0.3, 0.76, Math.sin(a) * 0.3], 'hub', { weit: V ? 0.12 : 0.03 }); });
      m.push(ring(0.33, 0.04, 'platte', HELL, [0, 0.76, 0], liegt)); if (V) q.push(w3([ring(0.4, 0.024, 'platte', '#c8d8e8', [0, 0, 0], liegt, 1.1), ...rundum(9, (x, y, a) => k(0.05, 0.07, 0.04, 'platte', STAHL, [x * 0.41, 0, y * 0.41], [0, -a, 0]))], [0, 0.72, 0], 'kreisel', { tempo: 0.4 }));
      if (VI) m.push(...rundum(3, (x, y) => [teil(leib([[0.2, 0.1, 0.08], [0.6, 0.075, 0.06], [1.15, 0.002, 0.002]], 5, { fein: 1 }), 'kristall', '#d0f4ff', [x * 0.5, 0, y * 0.5], { r: [y * 0.12, 0, -x * 0.12], hell: 1.3, flach: true })], PI / 2));
    } else { // spiralig gebogene Windschaufeln mit offenen Zwischenräumen
      const m0 = VI ? 6 : V ? 5 : 4, h = VI ? 0.62 : V ? 0.44 : 0.3; r.werke = []; r.dreh = [teil(leib([[-0.1, 0.1, 0.1], [-0.02, 0.2, 0.2], [0.06, 0.16, 0.16], [0.24, 0.07, 0.07]], 16, { fein: 2 }), 'platte', '#cfe0f0'), eis(0.11, [0, 0.36, 0], [0.8, 1.6, 0.8], '#e8fbff', 1.8), ring(0.2, 0.026, 'platte', STAHL, [0, -0.02, 0], liegt)];
      const schaufel = (i, m1, r0, h1, farbe) => { const P = Array.from({ length: 7 }, (_, j) => { const e = j / 6, a = i / m1 * PI * 2 + e * 1.35, R = r0 * (0.4 + e * 0.6); return [Math.cos(a) * R, 0.02 + e * h1, Math.sin(a) * R, 0.018, 0.13 * Math.sin(Math.min(1, 0.25 + e * 0.95) * PI) + 0.012]; }); return [teil(schlauch(P, 6, { fein: 2 }), 'kristall', farbe, [0, 0, 0], { hell: 1.45 })]; };
      q.push(w3(Array.from({ length: m0 }, (_, i) => schaufel(i, m0, 0.44, h, i % 2 ? '#7ccaf0' : '#d8f6ff')).flat(), [0, 0.02, 0], 'kreisel', { tempo: 1.4, ...am })); if (V) q.push(w3([ring(0.25, 0.02, 'platte', '#c8d8e8', [0, 0, 0], liegt), ...rundum(4, (x, y) => eis(0.045, [x * 0.25, 0.04, y * 0.25]))], [0, -0.16, 0], 'kreisel', { tempo: -2.2, ...am }));
    }
    if (n > 2 && !z) { // Kältereserve: gefüllter Eisspeicher mit Frostfront
      const h = 0.4 + S * 0.12; m.push(...(n > 4 ? [-1, 1] : [1]).flatMap((s) => setz([st(0.13, 0.13, 0.05, 'platte', STAHL, [0, 0.02, 0], [0, 0, 0], 14), st(0.11, 0.11, h, 'glatt', '#4aa8e0', [0, h / 2, 0], [0, 0, 0], 14, 1.2), st(0.115, 0.115, h * 0.55, 'glatt', '#d8f8ff', [0, h * 0.28, 0], [0, 0, 0], 14, 1.5), ...rundum(8, (x, y, a, i) => eis(0.03 + (i % 2) * 0.012, [x * 0.105, h * 0.56, y * 0.105], [0.8, 1.8, 0.8], '#ffffff', 1.7)), st(0.13, 0.1, 0.07, 'platte', STAHL, [0, h + 0.03, 0], [0, 0, 0], 14), ...rundum(4, (x, y) => st(0.014, 0.014, h, 'platte', HELL, [x * 0.125, h / 2, y * 0.125], [0, 0, 0], 5), PI / 4)], [s * 0.5, 0.2, 0.42])));
      m.push(sl([[0.5, 0.3 + h, 0.42, 0.03], [0.46, 0.44 + h, 0.3, 0.03], [0.24, 0.74, 0.16, 0.028]], 'platte', STAHL)); if (n > 3) q.push(w3([ring(0.07, 0.018, 'gold', GOLD, [0, 0, 0], [0, 0, 0], 1, 12), ...rundum(4, (x, y, a) => k(0.02, 0.13, 0.015, 'gold', GOLD, [0, 0, 0], [0, 0, a / 2]))], [0.36, 0.36, 0.4], 'rad', { tempo: 0.8 }));
      if (n > 4) m.push(...[0.36, 0.6, 0.84].map((e) => ring(0.46, 0.02, 'platte', '#c8e4f4', [0, e, -0.3], [PI / 2, 0, 0], 1, 20)).slice(0, 1), ...rundum(6, (x, y, a, i) => eis(0.1, [x * 0.5, 0.36 + (i % 2) * 0.12, y * 0.5], [0.7, 2.6, 0.7], i % 2 ? '#e8fbff' : E, 1.5, [y * 0.4, 0, -x * 0.4]), PI / 6));
    }
    if (n > 2 && z) { // Eissaum: abstehender Lamellenkranz mit gezacktem Rand
      const m0 = 10 + S * 2, R = 0.46 + S * 0.04; m.push(ring(0.42, 0.034, 'platte', HELL, [0, 0.6, 0], liegt), ...rundum(m0, (x, y, a, i) => pl([[-0.06, 0], [0.06, 0], [0.09, 0.2 + S * 0.03], [0.04, 0.16], [0, 0.28 + S * 0.05], [-0.04, 0.16], [-0.09, 0.2 + S * 0.03]], 0.022, 'kristall', i % 2 ? '#8fd8f8' : '#d8f8ff', [x * R, 0.6, y * R], [0.8, PI / 2 - a, 0], 1.4)));
      if (n > 3) q.push(w3(rundum(8, (x, y, a) => pl([[-0.05, 0], [0.05, 0], [0, 0.17]], 0.018, 'kristall', '#f0fcff', [x * 0.37, 0, y * 0.37], [1.2, PI / 2 - a, 0], 1.6)), [0, 0.78, 0], 'kreisel', { tempo: -0.7 }));
      if (n > 4) m.push(...rundum(12, (x, y, a, i) => pl([[-0.06, 0], [0.06, 0], [0.05, 0.3], [0, 0.46 + (i % 2) * 0.12], [-0.05, 0.3]], 0.025, 'kristall', i % 2 ? E : '#f0fcff', [x * 0.5, w ? 0.78 : 0.7, y * 0.5], [0.55, PI / 2 - a, 0], 1.5)), ring(0.42, 0.03, 'platte', HELL, [0, w ? 0.72 : 0.62, 0], liegt));
    }
    return { ...r, drehmehr: d, mehr: m, werkmehr: q };
  },

  // ---------- 5 Gift: Seuche, Natternzahn ----------
  gift: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, G = '#8dff3a', K = '#c88a4a';
    if (!w) {
      m.push(sl([[0.3, 0.96, 0.2, 0.05], [0.46, 1.1, 0.3, 0.046], [0.58, 0.86, 0.34, 0.04], [0.54, 0.4, 0.36, 0.036]], 'bronze', K, 8), st(0.11, 0.1, 0.24, 'bronze', K, [0.54, 0.3, 0.36], [0, 0, 0], 14), k(0.09, 0.12, 0.03, 'glatt', G, [0.54, 0.32, 0.465], [0, 0, 0], 1.8)); // Abzug und Auffanggefäß
      if (V) { q.push(w3([...[0, 1, 2, 3].map((i) => st(0.13 - (i % 2) * 0.03, 0.13 - (i % 2) * 0.03, 0.05, i % 2 ? 'leder' : 'holz', i % 2 ? '#5a3a24' : EICHE, [0, i * 0.05, 0], [0, 0, 0], 12)), k(0.05, 0.05, 0.24, 'holz', DUNKELHOLZ, [0, 0.2, 0.1])], [-0.5, 0.24, 0.42], 'feder', { weit: -0.45 })); m.push(sl([[-0.42, 0.26, 0.4, 0.03], [-0.36, 0.3, 0.34, 0.03], [-0.3, 0.36, 0.28, 0.03]], 'bronze', K)); } // Blasebalg
      if (VI) m.push(wendel(0.13, 0.46, 4, 0.026, 'bronze', '#e8a860', [-0.42, 1.0, -0.2], 6), st(0.075, 0.075, 0.5, 'glatt', '#a8e8c0', [-0.42, 1.24, -0.2], [0, 0, 0], 12, 1.25), teil(kegel(0.13, 0.14, 12), 'bronze', K, [-0.42, 1.56, -0.2]), sl([[-0.42, 1.0, -0.2, 0.045], [-0.4, 0.9, -0.16, 0.05]], 'bronze', K)); // Kondensator
    } else {
      m.push(...beide((s) => sl([[s * 0.46, 0.2, 0.42, 0.036], [s * 0.54, 0.5, 0.3, 0.034], [s * 0.36, 0.76, 0.1, 0.032], [s * 0.16, 1.0, 0, 0.03]], 'bronze', K, 7)), ...beide((s) => [st(0.075, 0.065, 0.18, 'glatt', G, [s * 0.46, 0.26, 0.42], [0, 0, 0], 12, 1.6), ring(0.075, 0.014, 'bronze', MESSING, [s * 0.46, 0.35, 0.42], liegt, 1, 12)])); // zwei Leitungen
      if (V) q.push(w3([sl([[0, 0, 0, 0.018], [0, -0.01, 0.16, 0.014], [0.05, 0, 0.25, 0.003]], 'glatt', '#ff5a6a', 5, 1.4), sl([[0, -0.01, 0.16, 0.012], [-0.05, 0, 0.25, 0.003]], 'glatt', '#ff5a6a', 5, 1.4)], [0, 0.1, 0.22], 'schub', { weit: 0.22, ...am }));
      if (VI) d.push(...beide((s) => [sl([[s * 0.1, 0.28, -0.1, 0.04], [s * 0.28, 0.42, -0.16, 0.032], [s * 0.3, 0.64, -0.1, 0.003]], 'platte', '#3a7a2a', 7), ...[0, 1, 2].map((i) => pl([[-0.045, 0], [0.045, 0], [0, 0.14]], 0.016, 'platte', '#b8e86a', [s * (0.17 + i * 0.05), 0.26 + i * 0.02, -0.02 - i * 0.05], [0, s * 0.3, -s * (0.5 + i * 0.3)]))]));
    }
    if (n > 2 && !z) { // Zehrgift: Ätzspirale und zerfressenes Metall
      const h = 0.5 + S * 0.16; m.push(wendel(0.07 + S * 0.012, h, 3 + S, 0.024, 'glatt', '#d8ff5a', [-0.5, 0.2, w ? -0.42 : 0.4 * (w ? 1 : -1)], 6), wendel(0.07 + S * 0.012, h, 3 + S, 0.024, 'glatt', '#d8ff5a', [0.5, 0.2, 0.44], 6), ...beide((s) => pl([[-0.13, 0], [0.13, 0], [0.12, 0.1], [0.05, 0.08], [0.07, 0.2], [-0.02, 0.15], [-0.06, 0.24], [-0.12, 0.12]], 0.025, 'metall', '#8a6a3a', [s * 0.2, 0.2, 0.58], [-0.1, s * 0.15, 0])));
      if (n > 3) q.push(w3(rundum(3, (x, y, a) => sl([[x * 0.06, 0, y * 0.06, 0.02], [Math.cos(a + 0.9) * 0.2, 0.05, Math.sin(a + 0.9) * 0.2, 0.026], [Math.cos(a + 1.8) * 0.34, 0.02, Math.sin(a + 1.8) * 0.34, 0.004]], 'glatt', '#e8ff7a', 6, 1.8)), [0, w ? 1.02 : 1.04, 0], 'kreisel', { tempo: 1.6 }));
      if (n > 4) m.push(sl(Array.from({ length: 21 }, (_, i) => { const a = i * 0.62, e = i / 20; return [Math.cos(a) * (0.52 - e * 0.36), 0.7 + e * 1.0, Math.sin(a) * (0.52 - e * 0.36) - 0.06, 0.05 * (1 - e) + 0.012]; }), 'metall', '#a88a3a', 6, 1.1), ...Array.from({ length: 7 }, (_, i) => { const a = i * 1.86, e = i / 7; return licht(0.032, [Math.cos(a) * (0.54 - e * 0.36), 0.68 + e * 1.0, Math.sin(a) * (0.54 - e * 0.36) - 0.06], '#d8ff5a', 2); }));
    }
    if (n > 2 && z) { // Erbgift: verzweigtes Glasgeweih mit geteilten Tropfen
      const h = w ? 0.36 : 1.0, ziel = w ? d : m, g = 0.7 + S * 0.16; for (const s of [-1, 1]) { const P = (x, y, e, r0) => [s * x * g * 0.9, h + y * g, e - 0.06, r0]; ziel.push(sl([P(0.1, 0, 0, 0.036), P(0.26, 0.24, -0.04, 0.03), P(0.3, 0.52, 0, 0.022), P(0.44, 0.74, 0, 0.01)], 'glatt', '#b8ffb0', 7, 1.35), sl([P(0.27, 0.28, 0, 0.022), P(0.46, 0.4, 0.06, 0.01)], 'glatt', '#b8ffb0', 6, 1.35), licht(0.042, P(0.46, 0.35, 0.06), G), licht(0.036, P(0.44, 0.78, 0), G)); if (n > 3) ziel.push(sl([P(0.3, 0.5, 0, 0.018), P(0.16, 0.72, 0.03, 0.008)], 'glatt', '#b8ffb0', 6, 1.35), licht(0.036, P(0.15, 0.75, 0.03), G), sl([P(0.2, 0.14, 0, 0.02), P(0.4, 0.14, 0.1, 0.008)], 'glatt', '#b8ffb0', 6, 1.35), licht(0.034, P(0.41, 0.1, 0.1), G)); if (n > 4) ziel.push(sl([P(0.42, 0.7, 0, 0.012), P(0.56, 0.86, 0.02, 0.006)], 'glatt', '#d8ffd0', 5, 1.4), sl([P(0.42, 0.7, 0, 0.012), P(0.34, 0.98, 0.02, 0.006)], 'glatt', '#d8ffd0', 5, 1.4), licht(0.04, P(0.57, 0.88, 0.02), '#e8ff9a'), licht(0.04, P(0.34, 1.02, 0.02), '#e8ff9a')); }
      if (n > 3) for (let i = 0; i < S; i++) q.push(w3([licht(0.036, [0, 0, 0], '#c8ff7a')], [(i - 1) * 0.22, w ? 0.95 : 1.02, 0.18], 'blase', { i }));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: (w ? 1.6 : 1.4) + (n > 4 ? 0.25 : VI && !w ? 0.2 : 0) };
  },

  // ---------- 6 Fluchdorn: Seelenfluch, Schattenschlund ----------
  saeure: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, P = '#b85aff', R = '#b8602a', C = '#5aa890';
    if (!w) {
      for (const s of [-1, 1]) q.push(w3([pl([[0, -0.3], [s * 0.1, -0.22], [s * 0.15, 0], [s * 0.1, 0.12], [0, 0.04]], 0.05, 'platte', '#6a4a80', [0, 0, 0], [0, s * 0.5, 0], 1, 0.012), niete([s * 0.06, -0.05, 0.05], GOLD, 0.024)], [s * 0.2, 0.2, 0.12], 'klappe', { achse: 'y', seite: s, weit: -0.4, ...am })); // Wangenplatten
      if (V) d.push(...beide((s) => [licht(0.045, [s * 0.1, 0.36, 0.16], '#e8a0ff', 2.2, [1.2, 0.6, 0.6]), sl([[s * 0.03, 0.42, 0.18, 0.026], [s * 0.12, 0.47, 0.17, 0.028], [s * 0.21, 0.44, 0.12, 0.01]], 'platte', '#3a2448', 6)]));
      if (VI) m.push(...beide((s) => [sl([[s * 0.36, 0.2, -0.3, 0.09], [s * 0.52, 0.8, -0.3, 0.07], [s * 0.42, 1.4, -0.24, 0.045], [s * 0.14, 1.72, -0.1, 0.004]], 'rinde', '#4a3358', 7, 1, { fein: 4 }), ...[0.6, 0.95, 1.25].map((y, i) => teil(kegel(0.035, 0.17, 5), 'glatt', '#eadcf4', [s * (0.56 - i * 0.03), y, -0.28], { r: [0, 0, -s * 1.1] }))])); // Dornenbogen
    } else {
      d.push(...beide((s) => [-0.2, -0.04, 0.12, 0.27].map((y, i) => teil(kegel(0.032, 0.14, 4), 'glatt', '#f0e4ff', [s * (0.19 - Math.abs(i - 1.4) * 0.03), y + 0.02, 0.06], { r: [0, 0, s * PI / 2] })))); // Zähne im Spalt
      if (V) for (const s of [-1, 1]) q.push(w3([pl([[0, -0.32], [s * 0.1, -0.2], [s * 0.14, 0.05], [s * 0.08, 0.3], [0, 0.36], [s * 0.04, 0.1], [s * 0.03, -0.12]], 0.06, 'platte', '#5a4a70', [0, 0, 0], [0, 0, 0], 1, 0.012), ...[-0.2, 0, 0.2].map((y) => teil(kegel(0.026, 0.1, 4), 'platte', HELL, [-s * 0.0, y, 0.02], { r: [0, 0, s * PI / 2] }))], [s * 0.26, 0.02, 0.1], 'klappe', { achse: 'z', seite: s, weit: 0.22, ...am }));
      if (VI) m.push(...beide((s) => [sl([[s * 0.42, 1.0, 0, 0.07], [s * 0.54, 1.34, -0.02, 0.06], [s * 0.36, 1.7, 0.02, 0.036], [s * 0.1, 1.78, 0.08, 0.003]], 'platte', '#3a3246', 7, 1, { fein: 4 }), ...[1.16, 1.4, 1.6].map((y, i) => teil(kegel(0.034, 0.15, 4), 'platte', HELL, [s * [0.42, 0.42, 0.33][i], y, 0.02], { r: [0, 0, s * 1.5] }))]));
    }
    if (n > 2 && !z) { // Rostfraß: zerfressene Zahnleiste, abblätternder Rost
      const l = 5 + S * 2; m.push(...beide((s) => [pl([[-0.3, 0], [0.3, 0], [0.3, 0.07], [0.12, 0.05], [0.05, 0.09], [-0.1, 0.06], [-0.3, 0.09]], 0.06, 'metall', R, [s * 0.55, 0.3, 0], [0, PI / 2, 0]), ...Array.from({ length: l }, (_, i) => pl([[-0.03, 0], [0.03, 0], [0.012, 0.1 + (i % 3) * 0.035], [-0.02, 0.08]], 0.03, 'metall', i % 2 ? '#d87a3a' : '#8a4420', [s * 0.55, 0.36, (i - (l - 1) / 2) * 0.58 / l], [0, PI / 2, 0]))]), ...Array.from({ length: l }, (_, i) => pl([[-0.03, 0], [0.03, 0], [0.01, 0.13 + (i % 3) * 0.05], [-0.02, 0.09]], 0.035, 'metall', i % 2 ? '#d87a3a' : '#8a4420', [(i - (l - 1) / 2) * 0.7 / l, 0.26, 0.56])));
      if (n > 3) q.push(w3([k(0.6, 0.05, 0.06, 'metall', R, [0, 0, 0]), ...Array.from({ length: 7 }, (_, i) => pl([[-0.035, 0], [0.035, 0], [0, -0.13 - (i % 2) * 0.05]].reverse(), 0.035, 'metall', i % 2 ? '#8a4420' : '#d87a3a', [(i - 3) * 0.085, -0.02, 0]))], [0, w ? 0.72 : 0.66, 0.34], 'ruck', { weit: 0.1 }));
      if (n > 4) m.push(...beide((s) => [pl([[0, 0], [s * 0.12, 0.1], [s * 0.1, 0.4], [s * 0.2, 0.5], [s * 0.12, 0.8], [s * 0.18, 1.0], [s * 0.02, 1.2], [s * 0.0, 0.9], [-s * 0.06, 0.7], [s * 0.01, 0.4]], 0.06, 'metall', R, [s * 0.5, 0.5, 0.1], [0, -s * 0.4, -s * 0.08]), ...[0.7, 1.0, 1.3].map((y, i) => teil(brocken(0.05), 'metall', '#d87a3a', [s * (0.62 + (i % 2) * 0.05), y, 0.16], { s: [1, 0.5, 0.6], flach: true }))]));
    }
    if (n > 2 && z) { // Rostflug: Flügel aus patinierten Lamellen
      const f = 3 + S; for (const s of [-1, 1]) q.push(w3(Array.from({ length: f }, (_, i) => [pl([[-0.045, 0], [0.045, 0], [0.055, 0.3 + S * 0.05], [0, 0.46 + S * 0.07 - i * 0.035], [-0.055, 0.26 + S * 0.05]], 0.02, 'platte', i % 2 ? C : '#3f8070', [s * i * 0.02, -i * 0.02, -i * 0.025], [-0.25, 0, -s * (0.45 + i * 0.27)]), niete([s * (0.04 + i * 0.02), 0.03 - i * 0.02, 0.02 - i * 0.025], '#d87a3a', 0.02)]).flat(), [s * 0.2, w ? 0.1 : 0.2, -0.16], 'schwinge', { seite: -s, ...am }));
      if (n > 3) d.push(...beide((s) => sl([[s * 0.1, 0.1, -0.14, 0.036], [s * 0.26, 0.28, -0.18, 0.03], [s * 0.4, 0.52, -0.2, 0.012]], 'metall', R, 6)));
      if (n > 4) m.push(...beide((s) => [0, 1, 2, 3].map((i) => pl([[-0.05, 0], [0.05, 0], [0.05, 0.26], [0, 0.4 - i * 0.04], [-0.05, 0.24]], 0.022, 'platte', i % 2 ? '#7ac8b0' : C, [s * 0.42, 0.42 + i * 0.05, 0.2 - i * 0.16], [0, 0, -s * (0.75 + i * 0.12)]))));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: VI ? 1.75 : 1.6 };
  },

  // ---------- 7 Wachturm: Himmelswacht, Adlerauge ----------
  wacht: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, A = '#5affc8', P = '#2f9674';
    if (!w) {
      const auge = [teil(kugel(0.1, 14), 'glatt', A, [0, 0.52, 0.2], { s: [1.25, 0.8, 0.5], hell: 1.8 }), teil(kugel(0.045, 9), 'glatt', '#06281c', [0, 0.52, 0.245], { s: [0.6, 1.1, 0.5] }), ring(0.115, 0.02, 'gold', GOLD, [0, 0.52, 0.2], [0, 0, 0], 1, 18)]; d.push(...auge, k(0.07, 0.3, 0.05, 'platte', P, [0, 0.34, 0.14])); // das Auge bleibt sichtbar
      m.push(st(0.36, 0.34, 0.05, 'bretter', EICHE, [0, 0.9, 0], [0, 0, 0], 16), ...rundum(8, (x, y) => st(0.014, 0.014, 0.14, 'gold', GOLD, [x * 0.35, 0.98, y * 0.35], [0, 0, 0], 5)), ring(0.35, 0.012, 'gold', GOLD, [0, 1.05, 0], liegt)); // Aussichtsplattform
      if (V) for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; q.push(w3(setz([pl([[-0.12, 0], [0.12, 0], [0.1, 0.38], [0, 0.46], [-0.1, 0.38]], 0.025, 'platte', i % 2 ? '#3fae88' : '#58c8a0', [0, 0, 0], [-0.06, 0, 0]), k(0.13, 0.02, 0.03, 'glatt', A, [0, 0.3, 0.012], [0, 0, 0], 1.6)], [0, 0, 0], [0, PI / 2 - a, 0]), [Math.cos(a) * 0.37, 0.4, Math.sin(a) * 0.37], 'ruck', { weit: 0.12 })); } // hohe Lamellen
      if (VI) d.push(...beide((s) => [0, 1, 2].map((i) => pl([[-0.05, 0], [0.05, 0], [0.04, 0.5 - i * 0.07], [0, 0.62 - i * 0.08], [-0.04, 0.5 - i * 0.07]], 0.024, 'platte', i % 2 ? '#8af0c8' : '#3fae88', [s * (0.3 + i * 0.04), 0.1, -0.1 - i * 0.06], [-0.1, 0, -s * (0.14 + i * 0.18)]))));
    } else {
      d.push(sl([[-0.26, 0.36, 0.2, 0.02], [-0.14, 0.47, 0.3, 0.05], [0, 0.42, 0.34, 0.06], [0.14, 0.47, 0.3, 0.05], [0.26, 0.36, 0.2, 0.02]], 'platte', '#e8f4ee', 7), sl([[0, 0.4, 0.34, 0.06], [0, 0.32, 0.48, 0.046], [0, 0.18, 0.52, 0.004]], 'gold', GOLD, 8)); // Braue und Hakenschnabel
      if (V) for (const s of [-1, 1]) q.push(w3([0, 1, 2].flatMap((i) => schwungfeder(0.32 - i * 0.04, i % 2 ? '#e8fff6' : '#58c8a0', [0, -i * 0.05, -i * 0.03], [-0.2, 0, -s * (0.9 + i * 0.35)])), [s * 0.18, 0.32, 0.06], 'schwinge', { seite: -s, ...am }));
      if (VI) d.push(...[-0.5, -0.25, 0, 0.25, 0.5].flatMap((a, i) => schwungfeder(0.42 - Math.abs(a) * 0.2, i % 2 ? '#e8fff6' : '#3fae88', [a * 0.24, 0.42, -0.08], [-0.35, 0, -a * 1.5])));
    }
    const o = w ? [0, 0.26, 0.34] : [0, 0.52, 0.24];
    if (n > 2 && !z) { // Nachleuchten: lange Leuchtblende
      const l = 0.16 + S * 0.09; d.push(...beide((s) => [pl([[0, -0.1], [l, -0.07], [l + 0.05, 0], [l, 0.07], [0, 0.1]], 0.02, 'platte', '#bfe8d8', [o[0] + s * 0.16, o[1], o[2] - 0.06], [0, -PI / 2, 0]), k(0.014, 0.05, l * 0.9, 'glatt', '#a8ffe0', [o[0] + s * 0.145, o[1], o[2] - 0.06 + l / 2], [0, 0, 0], 2)]), pl([[-0.18, 0], [0.18, 0], [0.12, l], [-0.12, l]], 0.022, 'platte', '#bfe8d8', [o[0], o[1] + 0.13, o[2] - 0.06], liegt));
      if (n > 3) for (let i = 0; i < S; i++) q.push(w3([ring(0.1 - i * 0.015, 0.012, 'glatt', '#a8ffe0', [0, 0, 0], [0, 0, 0], 1.9 - i * 0.2, 16)], [o[0], o[1], o[2] + 0.08 + i * 0.09], 'puls', { i, ...am }));
      if (n > 4) m.push(...beide((s) => [k(0.13, 1.25, 0.1, 'platte', '#3fae88', [s * 0.52, 0.8, 0.3]), k(0.07, 1.0, 0.03, 'glatt', '#c8ffe8', [s * 0.52, 0.86, 0.355], [0, 0, 0], 1.9), k(0.17, 0.05, 0.14, 'gold', GOLD, [s * 0.52, 1.44, 0.3]), teil(kegel(0.07, 0.18, 6), 'gold', GOLD, [s * 0.52, 1.55, 0.3])]));
    }
    if (n > 2 && z) { // Abfangmodus: Fangvisiere aus zwei Winkeln
      const r = 0.2 + S * 0.03; for (const s of [-1, 1]) q.push(w3([sl([[s * r * 0.5, r, 0, 0.022], [s * r, r, 0, 0.026], [s * r, r * 0.4, 0, 0.022]], 'gold', '#ffd45a', 5, 1.2, { fein: 1, eckig: 4 }), sl([[s * r, -r * 0.4, 0, 0.022], [s * r, -r, 0, 0.026], [s * r * 0.5, -r, 0, 0.022]], 'gold', '#ffd45a', 5, 1.2, { fein: 1, eckig: 4 }), licht(0.024, [s * r, 0, 0], '#ff7a5a')], [o[0], o[1], o[2] + 0.1], 'puls', am));
      if (n > 3) for (const s of [-1, 1]) q.push(w3([sl([[0, 0, 0, 0.034], [s * 0.16, 0.02, 0.1, 0.03], [s * 0.18, 0.02, 0.34, 0.022], [s * 0.05, 0.02, 0.44, 0.004]], 'platte', '#8aa8a0', 6)], [s * 0.16, o[1] - 0.16, o[2] - 0.1], 'klappe', { achse: 'y', seite: s, weit: 0.35, ...am }));
      if (n > 4) d.push(...beide((s) => sl([[s * 0.2, o[1] + 0.1, -0.1, 0.05], [s * 0.42, o[1] + 0.3, -0.06, 0.044], [s * 0.4, o[1] + 0.62, 0.06, 0.034], [s * 0.12, o[1] + 0.7, 0.12, 0.004]], 'gold', GOLD, 6, 1, { fein: 2, eckig: 4 })));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: w ? 2 : 1.7 };
  },

  // ---------- 8 Blitz: Gewitter, Donnerkeil ----------
  blitz: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, K = '#e08a4a', L = '#c8c4ff', isol = (x, y, e, h, r0 = 0.05) => Array.from({ length: h }, (_, i) => st(r0 + 0.018, r0 + 0.006, 0.03, 'glatt', '#f4f0e8', [x, y + i * 0.055, e], [0, 0, 0], 9));
    if (!w) {
      m.push(...rundum(4, (x, y, a, i) => { const h = 0.62 + (i % 2) * 0.3; return [st(0.03, 0.026, h, 'bronze', K, [x * 0.56, 0.18 + h / 2, y * 0.56], [0, 0, 0], 8), ...isol(x * 0.56, 0.3, y * 0.56, 4), licht(0.06, [x * 0.56, 0.22 + h, y * 0.56], L)]; }, PI / 4)); // versetzte Elektroden
      if (V) q.push(w3([sl([[-0.2, 0, 0, 0.012], [-0.08, 0.08, 0.02, 0.02], [0.04, -0.05, -0.02, 0.018], [0.2, 0.02, 0, 0.012]], 'glatt', '#f0eeff', 5, 2.3, { fein: 1 })], [0, 0.74, 0.34], 'bogen'));
      if (VI) d.push(st(0.04, 0.026, 0.42, 'bronze', K, [0, 0.36, 0], [0, 0, 0], 8), ...isol(0, 0.26, 0, 3, 0.055), ...beide((s) => [sl([[0, 0.54, 0, 0.034], [s * 0.18, 0.62, 0, 0.03], [s * 0.2, 0.86, 0, 0.012]], 'bronze', K, 7), licht(0.05, [s * 0.2, 0.89, 0], '#f0eeff')])); // Gabelmast
    } else {
      m.push(...beide((s) => isol(s * 0.31, 1.0, 0, 3, 0.115)), ...beide((s) => pl([[0, 0], [s * 0.18, 0.1], [s * 0.1, 0.5], [0, 0.62]], 0.12, 'platte', '#6a70a0', [s * 0.33, 0.28, 0.16], [0, 0, 0], 1, 0.014))); // Porzellanrippen, Keilfuß
      if (V) for (const s of [-1, 1]) q.push(w3([pl([[0, 0.12], [s * 0.13, 0.1], [s * 0.05, -0.24]], 0.09, 'bronze', K, [0, 0, 0]), licht(0.03, [s * 0.02, -0.18, 0.04], '#f0eeff')], [s * 0.05, 1.56, 0], 'ruck', { weit: 0.12, seite: s }));
      if (VI) m.push(...beide((s) => [sl([[s * 0.31, 1.4, 0, 0.075], [s * 0.34, 1.6, 0, 0.06], [s * 0.2, 1.86, 0, 0.03], [s * 0.04, 1.94, 0, 0.004]], 'bronze', K, 7, 1, { fein: 2, eckig: 4 })]));
    }
    const oben = w ? 1.45 : 1.2;
    if (n > 2 && !z) { // Überschlag: abgespreizte Funkenhörner
      const g = 0.7 + S * 0.18; m.push(...beide((s) => [sl([[s * 0.4, oben - 0.5, 0.05, 0.05], [s * (0.44 + g * 0.24), oben - 0.42 + g * 0.1, 0.05, 0.042], [s * (0.42 + g * 0.32), oben - 0.4 + g * 0.5, 0.05, 0.022], [s * (0.36 + g * 0.24), oben - 0.36 + g * 0.72, 0.05, 0.006]], 'bronze', '#ffb070', 7), licht(0.05, [s * (0.36 + g * 0.24), oben - 0.34 + g * 0.72, 0.05], '#f0eeff'), ...isol(s * 0.42, oben - 0.6, 0.05, 2, 0.06)]));
      if (n > 3) for (const s of [-1, 1]) q.push(w3([sl([[0, 0, 0, 0.01], [s * 0.05, 0.12, 0.02, 0.018], [-s * 0.03, 0.22, -0.01, 0.016], [s * 0.04, 0.36, 0, 0.008]], 'glatt', '#f0eeff', 5, 2.3, { fein: 1 })], [s * 0.5, oben - 0.36, 0.08], 'bogen'));
      if (n > 4) m.push(...beide((s) => [sl([[s * 0.4, 0.4, 0.34, 0.045], [s * 0.7, 0.56, 0.4, 0.034], [s * 0.76, 0.9, 0.36, 0.006]], 'bronze', '#ffb070', 7), licht(0.042, [s * 0.76, 0.93, 0.36], '#f0eeff'), sl([[s * 0.2, oben + 0.1, -0.2, 0.04], [s * 0.42, oben + 0.4, -0.24, 0.032], [s * 0.3, oben + 0.76, -0.2, 0.005]], 'bronze', '#ffb070', 7), licht(0.045, [s * 0.3, oben + 0.79, -0.2], '#f0eeff')]));
    }
    if (n > 2 && z) { // Leitspur: parallele Leitschienen
      const l = 0.62 + S * 0.16; m.push(...beide((s) => [...[-0.07, 0.07].flatMap((e) => [k(0.035, l, 0.04, 'bronze', K, [s * 0.56, 0.2 + l / 2, 0.42 + e]), k(0.014, l * 0.94, 0.014, 'glatt', '#f0eeff', [s * 0.585, 0.2 + l / 2, 0.42 + e], [0, 0, 0], 2)]), ...Array.from({ length: S + 2 }, (_, i) => k(0.05, 0.03, 0.2, 'glatt', '#f4f0e8', [s * 0.55, 0.28 + i / (S + 1) * (l - 0.14), 0.42])), teil(kegel(0.07, 0.12, 6), 'bronze', '#ffb070', [s * 0.56, 0.26 + l, 0.42])]));
      if (n > 3) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) q.push(w3([k(0.03, 0.09, 0.09, 'glatt', '#e8e4ff', [0, 0, 0], [0, 0, 0], 2.2)], [s * 0.58, 0.32 + i * l * 0.22, 0.42], 'kerbe', { i, von: 4 }));
      if (n > 4) m.push(...beide((s) => [k(0.05, oben + 0.36, 0.05, 'bronze', K, [s * 0.52, 0.2 + (oben + 0.36) / 2, -0.12]), k(0.018, oben + 0.2, 0.02, 'glatt', '#f0eeff', [s * 0.52, 0.24 + (oben + 0.36) / 2, -0.088], [0, 0, 0], 1.9), ...isol(s * 0.52, 0.34, -0.12, 4, 0.06), licht(0.055, [s * 0.52, oben + 0.62, -0.12], '#f0eeff')]), k(1.0, 0.05, 0.05, 'platte', '#59607a', [0, oben + 0.44, -0.12]));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: w ? 1.9 : VI ? 1.8 : 1.6 };
  },

  // ---------- 9 Donner: Erdbeben, Titanenfaust ----------
  donner: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, R = '#c83a32', E = '#6e6876';
    if (!w) {
      m.push(...rundum(4, (x, y) => [wendel(0.055, 0.3, 4, 0.018, 'gold', '#ffc84a', [x * 0.3, 0.24, y * 0.3], 5)], 0), k(0.92, 0.05, 0.92, 'platte', '#4a4450', [0, 0.2, 0], [0, PI / 4, 0])); // gefederte Bodenplatte
      if (V) { q.push(w3([ring(0.17, 0.03, 'platte', R, [0, 0, 0], [0, PI / 2, 0], 1, 18), ...rundum(4, (c, e, a) => k(0.025, 0.025, 0.32, 'gold', GOLD, [0, 0, 0], [a, 0, 0])), quer(0.04, 0.06, 'gold', GOLD, [0, 0, 0], 10)], [0.52, 0.86, 0.1], 'kurbel')); m.push(...kette([0.5, 0.96, 0.26], [0.42, 0.36, 0.3], 7, '#cfd6e0', 0, 0.03)); } // Schwungrad und Kette
      if (VI) { d.push(teil(leib([[-0.1, 0.3, 0.3], [0.1, 0.34, 0.34], [0.2, 0.22, 0.22]], 8, { fein: 1 }), 'platte', R), ...rundum(4, (x, y, a) => pl([[-0.1, -0.1], [0.1, -0.1], [0.07, 0.16], [-0.07, 0.16]], 0.05, 'platte', '#4a4450', [x * 0.4, 0.02, y * 0.4], [0, PI / 2 - a, 0]), PI / 4)); m.push(k(1.0, 0.09, 0.14, 'platte', E, [0, 1.3, 0]), k(0.14, 0.09, 1.0, 'platte', E, [0, 1.3, 0]), ...rundum(4, (x, y) => st(0.055, 0.045, 1.1, 'platte', E, [x * 0.46, 0.76, y * 0.46], [0, 0, 0], 8), 0), teil(kegel(0.16, 0.2, 4), 'platte', R, [0, 1.44, 0], { r: [0, PI / 4, 0] })); } // Rammgerüst
    } else {
      d.push(...[-0.135, -0.045, 0.045, 0.135].map((x) => teil(kugel(0.05, 9), 'gold', GOLD, [x, 0.07, 0.29], { s: [0.9, 0.8, 1] })), k(0.4, 0.06, 0.12, 'platte', R, [0, 0.13, 0.2])); // Knöchel
      if (V) q.push(w3([st(0.05, 0.05, 0.46, 'platte', HELL, [0, 0, 0], [0, 0, 0], 10), st(0.075, 0.075, 0.12, 'gold', GOLD, [0, 0.2, 0], [0, 0, 0], 12)], [0.16, 0.42, 0.02], 'ruck', { weit: 0.16, ...am }), w3([st(0.05, 0.05, 0.46, 'platte', HELL, [0, 0, 0], [0, 0, 0], 10), st(0.075, 0.075, 0.12, 'gold', GOLD, [0, 0.2, 0], [0, 0, 0], 12)], [-0.16, 0.42, 0.02], 'ruck', { weit: 0.16, ...am })); // Kolben
      if (VI) m.push(...beide((s) => [sl([[s * 0.4, 0.2, -0.1, 0.075], [s * 0.42, 1.0, -0.16, 0.06], [s * 0.3, 1.66, -0.2, 0.05], [0, 1.82, -0.12, 0.05]], 'platte', E, 6, 1, { fein: 3, eckig: 4 }), ...[0.6, 1.1].map((y) => k(0.17, 0.07, 0.17, 'gold', GOLD, [s * 0.42, y, -0.14]))]));
    }
    if (n > 2 && !z) { // Nachbeben: zweites Pendel
      const g = 0.8 + S * 0.12; for (const s of n > 4 ? [-1, 1] : [1]) q.push(w3([st(0.02, 0.02, 0.5 * g, 'platte', HELL, [0, -0.25 * g, 0], [0, 0, 0], 6), teil(leib([[-0.1, 0.03, 0.03], [-0.03, 0.12, 0.12], [0.06, 0.1, 0.1], [0.1, 0.03, 0.03]], 12, { fein: 1 }), 'gold', GOLD, [0, -0.54 * g, 0], { s: [g, g, g] })], [s * 0.56, 0.98, 0.34], 'kloeppel', { weit: 0.6, achse: 'x' }));
      m.push(...(n > 4 ? [-1, 1] : [1]).flatMap((s) => [k(0.05, 0.84, 0.05, 'platte', E, [s * 0.64, 0.6, 0.22]), sl([[s * 0.64, 0.98, 0.2, 0.034], [s * 0.6, 1.06, 0.28, 0.034], [s * 0.56, 1.0, 0.36, 0.026]], 'platte', E)]));
      if (n > 3) m.push(...[0.34, 0.44, 0.54].slice(0, S).map((r0, i) => ring(r0, 0.02, 'metall', ['#d8a878', '#b88a60', '#8a6448'][i], [0, 0.235 - i * 0.008, 0], liegt, 1.1, 28)));
      if (n > 4) m.push(...beide((s) => [teil(leib([[1.0, 0.075, 0.075], [1.08, 0.1, 0.1], [1.6, 0.05, 0.05], [1.82, 0.002, 0.002]], 6, { fein: 1 }), 'platte', R, [s * 0.6, 0, 0.24])]));
    }
    if (n > 2 && z) { // Zermalmen: breite Brechbacken
      const g = 0.24 + S * 0.05; for (const s of [-1, 1]) q.push(w3([k(0.13, 0.16, g * 2.4, 'platte', '#5a5462', [0, 0, 0]), ...Array.from({ length: 3 + S }, (_, i) => teil(kegel(0.045, 0.13, 4), 'platte', HELL, [-s * 0.11, 0, (i - (2 + S) / 2) * g * 2.2 / (3 + S)], { r: [0, 0, s * PI / 2] })), k(0.05, 0.05, g * 2.4, 'gold', GOLD, [s * 0.06, 0.09, 0])], [s * 0.42, 0.32, 0.2], 'schulter2', { weit: 0.4 }));
      if (n > 3) m.push(...beide((s) => [quer(0.05, 0.3, 'platte', HELL, [s * 0.54, 0.32, 0.2], 10), quer(0.08, 0.1, 'gold', GOLD, [s * 0.64, 0.32, 0.2], 12)]));
      if (n > 4) m.push(...beide((s) => [pl([[0, 0], [s * 0.18, 0.05], [s * 0.24, 0.6], [s * 0.1, 1.0], [-s * 0.14, 1.16], [s * 0.02, 0.86], [s * 0.05, 0.5]], 0.16, 'platte', '#5a5462', [s * 0.46, 0.4, -0.05], [0, 0, 0], 1, 0.014), ...[0.6, 0.85, 1.1].map((y, i) => teil(kegel(0.05, 0.16, 4), 'platte', HELL, [s * (0.44 + (i === 2 ? 0 : 0.03)), 0.3 + y, -0.05], { r: [0, 0, s * 1.4] }))]));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: w ? 1.9 : VI ? 1.5 : 1.1 };
  },

  // ---------- 10 Schrein: Kriegsschrein, Zeitschrein ----------
  banner: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, R = '#b8202e', W = '#fbf8f0';
    if (!w) {
      const tr = (x, y, e, r0) => setz([st(r0, r0, r0 * 1.3, 'bretter', '#8a3a24', [0, 0, 0], [0, 0, 0], 14), st(r0 * 0.94, r0 * 0.94, r0 * 1.34, 'glatt', '#f0e0c0', [0, 0, 0], [0, 0, 0], 14), ...beide((s) => ring(r0, 0.014, 'gold', GOLD, [0, s * r0 * 0.6, 0], liegt, 1, 16))], [x, y, e], [PI / 2 - 0.5, 0, 0]); m.push(...tr(0.36, 0.4, 0.4, 0.15), ...tr(-0.36, 0.4, 0.4, 0.15)); // Trommeln
      if (V) for (const s of [-1, 1]) q.push(w3([st(0.014, 0.014, 0.3, 'holz', TAU, [0, 0.1, 0.06], [0.6, 0, 0], 6), niete([0, 0.0, 0.14], '#f4e0c0', 0.034)], [s * 0.36, 0.6, 0.4], 'kloeppel', { weit: 0.45, achse: 'x' }));
      if (VI) m.push(...beide((s) => [0, 1].map((i) => pl([[-0.56, 0], [0.56, 0], [0.4, 0.42], [-0.4, 0.42]], 0.035, 'stoff', i ? R : '#8f1622', [0, 1.36, s * 0.44], [-s * 1.0, 0, 0])).slice(0, 1)), k(0.86, 0.05, 0.08, 'gold', GOLD, [0, 1.6, 0]), ...beide((s) => sl([[s * 0.42, 1.6, 0, 0.034], [s * 0.54, 1.66, 0, 0.026], [s * 0.6, 1.8, 0, 0.004]], 'gold', GOLD)), ...rundum(4, (x, y) => st(0.03, 0.03, 1.16, 'holz', DUNKELHOLZ, [x * 0.62, 0.78, y * 0.62], [0, 0, 0], 7), PI / 4)); // tiefrotes Stoffdach
    } else {
      m.push(...beide((s) => [k(0.04, 1.0, 0.04, 'gold', GOLD, [s * 0.2, 0.74, -0.34]), k(0.44, 0.04, 0.04, 'gold', GOLD, [0, 1.22 * (s > 0 ? 1 : 0.5), -0.34])])); // offenes Gestell des Hemmwerks
      if (V) q.push(w3([ring(0.17, 0.022, 'gold', '#ffd98a', [0, 0, 0], [0, 0, 0], 1.1, 20), ...rundum(12, (x, y, a) => pl([[-0.016, 0], [0.016, 0], [0.03, 0.06]], 0.025, 'gold', GOLD, [x * 0.18, y * 0.18, 0], [0, 0, a - PI / 2])), ...rundum(3, (x, y, a) => k(0.02, 0.32, 0.018, 'gold', GOLD, [0, 0, 0], [0, 0, a]))], [0, 1.0, -0.34], 'rad', { tempo: 0.9 }), w3([sl([[-0.17, -0.06, 0, 0.02], [0, 0.03, 0, 0.026], [0.17, -0.06, 0, 0.02]], 'platte', '#8fa4c8'), k(0.018, 0.5, 0.018, 'platte', HELL, [0, -0.25, 0]), teil(rohr(0.08, 0.08, 0.03, 14), 'gold', GOLD, [0, -0.5, 0], { r: liegt })], [0, 1.24, -0.28], 'pendel', { tempo: 2.4, weit: 0.24 })); // Hemmrad und Anker
      if (VI) m.push(...beide((s) => [teil(leib([[0.2, 0.08, 0.08], [0.28, 0.05, 0.05], [1.4, 0.04, 0.04], [1.46, 0.08, 0.08]], 10, { fein: 1 }), 'glatt', W, [s * 0.58, 0, -0.34])]), pl([[-0.7, 0], [0.7, 0], [0.62, 0.1], [0, 0.4], [-0.62, 0.1]], 0.1, 'glatt', W, [0, 1.5, -0.34], [0, 0, 0], 1, 0.012), ring(0.11, 0.022, 'gold', GOLD, [0, 1.66, -0.28]), licht(0.07, [0, 1.66, -0.28], '#8fdcff', 1.7, [1, 1, 0.3])); // Giebel
    }
    const farbe = w ? '#8fdcff' : '#ffb04a';
    if (n > 2 && !z) { // Kernzone: versenkter Altar mit Mosaik
      m.push(k(0.5 + S * 0.04, 0.05, 0.3, 'marmor', '#e8dcc8', [0, 0.23, 0.5]), ...Array.from({ length: 5 + S * 2 }, (_, i, a) => k(0.05, 0.02, 0.05, 'glatt', i % 2 ? farbe : '#fff0c0', [(i - (4 + S * 2) / 2) * 0.064, 0.262, 0.46 + (i % 2) * 0.07], [0, PI / 4, 0], 1.6)), ...rundum(8, (x, y, a, i) => pl([[-0.08, 0], [0.08, 0], [0.05, 0.16], [-0.05, 0.16]], 0.02, 'glatt', i % 2 ? farbe : '#fff4d8', [x * 0.24, 0.29, y * 0.24], [PI / 2, 0, a + PI / 2], 1.5)));
      if (n > 3) q.push(w3([teil(zacke(0.1), 'kristall', farbe, [0, 0, 0], { s: [0.8, 1.5, 0.8], hell: 1.9, flach: true }), ring(0.15, 0.016, 'gold', GOLD, [0, 0, 0], liegt, 1, 16)], [0, 0.5, 0.42], 'schweb', { tempo: 0.8 }));
      if (n > 4) m.push(...rundum(4, (x, y) => [teil(leib([[0.2, 0.08, 0.08], [0.26, 0.05, 0.05], [0.7, 0.04, 0.04], [0.76, 0.08, 0.08]], 8, { fein: 1 }), 'marmor', '#f0e6d4', [x * 0.4, 0, 0.3 + y * 0.4]), licht(0.05, [x * 0.4, 0.82, 0.3 + y * 0.4], farbe)], PI / 4), ring(0.4, 0.03, 'gold', GOLD, [0, 0.8, 0.3], liegt, 1, 26));
    }
    if (n > 2 && z) { // Weites Banner: Quertraverse und zwei lange Standarten
      const b = 0.5 + S * 0.05, h = 1.62 + S * 0.06, l = 0.5 + S * 0.14; m.push(st(0.04, 0.034, h - 0.2, 'holz', DUNKELHOLZ, [0, 0.2 + (h - 0.2) / 2, -0.46], [0, 0, 0], 8), k(b * 2.6, 0.05, 0.06, 'holz', DUNKELHOLZ, [0, h, -0.46]), ...beide((s) => [teil(kegel(0.045, 0.16, 5), 'gold', GOLD, [s * b * 1.36, h, -0.46], { r: [0, 0, -s * PI / 2] })]));
      for (const s of [-1, 1]) q.push(w3([pl([[-0.13, 0], [0.13, 0], [0.13, -l], [0, -l + 0.12], [-0.13, -l]].reverse(), 0.018, 'stoff', w ? '#3f6ab8' : R, [0, 0, 0]), k(0.27, 0.03, 0.03, 'gold', GOLD, [0, 0, 0]), pl([[-0.05, 0], [0, 0.08], [0.05, 0], [0, -0.08]], 0.03, 'gold', '#ffd98a', [0, -l * 0.45, 0])], [s * b * 1.0, h - 0.04, -0.42], 'pendel', { achse: 'x', tempo: 1.3, weit: 0.1 }));
      if (n > 3) m.push(teil(zacke(0.1), 'gold', GOLD, [0, h + 0.16, -0.46], { s: [0.8, 1.6, 0.6], hell: 1.2 }), ...beide((s) => sl([[0, h - 0.3, -0.46, 0.022], [s * b * 0.5, h - 0.1, -0.46, 0.02], [s * b * 0.9, h, -0.46, 0.018]], 'gold', GOLD)));
      if (n > 4) m.push(pl([[-0.2, 0], [0.2, 0], [0.2, -0.62], [0, -0.78], [-0.2, -0.62]].reverse(), 0.02, 'stoff', w ? '#dfe8f8' : '#d8a42a', [0, h - 0.02, -0.4]), teil(zacke(0.09), 'gold', w ? '#6fa8ff' : R, [0, h - 0.36, -0.37], { s: [0.9, 1.5, 0.3], hell: 1.3 }));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: 1.75 };
  },

  // ---------- 11 Himmelsfeuer: Sternenhagel, Wurmtöter ----------
  himmel: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, R = '#d8402e', H = 0.62, c0 = Math.cos(H), s0 = Math.sin(H), im = (x, h, l) => [x, 0.16 + h * c0 + l * s0, -h * s0 + l * c0], G = '#ffb04a';
    if (V) for (const s of [-1, 1]) q.push(w3([ring(0.09, 0.02, 'gold', GOLD, [0, 0, 0], [0, PI / 2, 0], 1, 14), ...rundum(4, (c, e, a) => k(0.018, 0.018, 0.17, 'gold', '#c8883e', [0, 0, 0], [a, 0, 0]))], [s * 0.42, 0.16, -0.12], 'klinke', { weit: 1.8, ...am })); // Neigewerk
    if (VI) m.push(...beide((s) => [k(0.07, 0.95, 0.09, 'holz', '#7a4a2c', [s * 0.56, 0.64, -0.3], [0.14, 0, 0]), k(0.1, 0.05, 0.12, 'platte', DUNKEL, [s * 0.56, 0.92, -0.26]), teil(kegel(0.075, 0.2, 4), 'platte', R, [s * 0.56, 1.22, -0.23], { r: [0, PI / 4, 0] })]), k(1.1, 0.07, 0.07, 'holz', '#7a4a2c', [0, 0.94, -0.27])); // Joch
    if (n > 2 && !z) { // Kettenbrand: verkettete Zündpfannen
      const p = 2 + S, o = Array.from({ length: p }, (_, i) => [(i - (p - 1) / 2) * 0.98 / Math.max(1, p - 1), 0.34 + (i % 2) * 0.1, 0.54]); m.push(...o.flatMap(([x, y, e]) => [teil(leib([[-0.05, 0.03, 0.03], [0, 0.09, 0.09], [0.05, 0.11, 0.11], [0.055, 0.08, 0.08]], 12, { fein: 1 }), 'platte', DUNKEL, [x, y, e]), licht(0.06, [x, y + 0.055, e], '#ff8a2e', 1.9, [1, 0.5, 1]), st(0.02, 0.028, y - 0.2, 'platte', DUNKEL, [x, 0.2 + (y - 0.24) / 2, e], [0, 0, 0], 6)]), ...o.slice(1).flatMap((b, i) => kette([o[i][0], o[i][1] + 0.02, o[i][2] + 0.09], [b[0], b[1] + 0.02, b[2] + 0.09], 4, '#cfd6e0', 0.05, 0.024)));
      if (n > 3) o.forEach(([x, y, e], i) => q.push(w3([teil(kegel(0.05, 0.17, 6), 'glatt', '#ffd86a', [0, 0.08, 0], { hell: 2.2 }), teil(kegel(0.034, 0.1, 5), 'glatt', '#ff7a2e', [0.03, 0.05, 0.02], { hell: 2 })], [x, y + 0.05, e], 'kerbe', { i, von: p })));
      if (n > 4) m.push(...beide((s) => [st(0.045, 0.035, 1.4, 'platte', DUNKEL, [s * 0.58, 0.86, 0.1], [0, 0, 0], 7), teil(leib([[1.5, 0.03, 0.03], [1.56, 0.12, 0.12], [1.64, 0.15, 0.15], [1.65, 0.1, 0.1]], 12, { fein: 1 }), 'gold', GOLD, [s * 0.58, 0, 0.1]), teil(kegel(0.09, 0.3, 7), 'glatt', '#ffc04a', [s * 0.58, 1.78, 0.1], { hell: 2.2 }), ...kette([s * 0.58, 1.5, 0.16], [s * 0.46, 0.46, 0.56], 9, '#cfd6e0', 0.08, 0.026)]));
    }
    if (n > 2 && z) { // Sperrfeuer: gestaffelte Schotts mit Zündfenstern
      for (let i = 0; i < S + 1; i++) { const h = 0.3 + i * 0.13, b = 0.9 - i * 0.12, e = 0.6 - i * 0.13; m.push(k(b, h, 0.05, 'platte', i % 2 ? '#5a5660' : '#7a4238', [0, 0.18 + h / 2, e]), k(b + 0.04, 0.04, 0.07, 'gold', GOLD, [0, 0.18 + h, e]), ...beide((s) => niete([s * b * 0.44, 0.13 + h, e + 0.03], GOLD, 0.02))); const f = 4 - Math.min(1, i); for (let j = 0; j < f; j++) q.push(w3([k(0.1, 0.045, 0.02, 'glatt', G, [0, 0, 0], [0, 0, 0], 2)], [(j - (f - 1) / 2) * b * 0.24, 0.1 + h, e + 0.032], 'kerbe', { i: (j + i) % 4, von: 4 })); }
      if (n > 4) for (const s of [-1, 1]) { m.push(...[0, 1, 2].flatMap((i) => [pl([[-0.13, 0], [0.13, 0], [0.13, 0.42 + i * 0.16], [0, 0.56 + i * 0.16], [-0.13, 0.42 + i * 0.16]], 0.05, 'platte', i % 2 ? '#5a5660' : '#8a4a3a', [s * 0.6, 0.6 + i * 0.12, 0.34 - i * 0.26], [0, s * 0.3, 0]), k(0.13, 0.035, 0.07, 'glatt', G, [s * 0.6, 0.94 + i * 0.26, 0.34 - i * 0.26], [0, s * 0.3, 0], 1.9)])); }
    }
    void im; return { drehmehr: d, mehr: m, werkmehr: q };
  },

  // ---------- 20 Drachenbaliste: Königsjäger, Himmelsspeer ----------
  baliste: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, R = '#b8303e';
    if (!w) {
      d.push(...beide((s) => kette([s * 0.16, 0.3, -0.36], [s * 0.42, 0.3, 0.36], 9, '#ffd98a', 0.03, 0.028))); // Spannketten
      if (V) for (const s of [-1, 1]) q.push(w3([...trommel(0.075, 0.1, MESSING, 'bronze')], [s * 0.24, 0.24, -0.34], 'klinke', { weit: 2.4, ...am }));
      if (VI) d.push(ring(0.17, 0.034, 'gold', GOLD, [0, 0.42, 0.5], [PI / 2 - 0.25, 0, 0], 1.1, 18), ...rundum(7, (x, y) => [teil(kegel(0.04, 0.2, 4), 'gold', '#ffd45a', [x * 0.17, 0.53 - y * 0.03, 0.5 + y * 0.17], { r: [y * 0.25, 0, -x * 0.25], hell: 1.25 }), licht(0.022, [x * 0.19, 0.43, 0.5 + y * 0.19], '#ff4a5a')])); // breite Krone
    } else {
      d.push(...beide((s) => [sl([[s * 0.1, 0.24, -0.16, 0.03], [s * 0.3, 0.36, -0.24, 0.026], [s * 0.52, 0.62, -0.28, 0.01]], 'gold', GOLD, 7), ...[0, 1, 2].map((i) => niete([s * (0.14 + i * 0.13), 0.27 + i * 0.11, -0.17 - i * 0.03], '#ffe6a8', 0.034))])); // Gelenke der Flügel
      if (V) for (const s of [-1, 1]) q.push(w3([0, 1, 2].map((i) => pl([[0, 0], [s * 0.1, 0.05], [s * (0.3 - i * 0.04), 0.3], [s * (0.24 - i * 0.04), 0.3], [s * 0.05, 0.1], [0, 0.07]], 0.018, 'platte', '#f4f0f0', [0, i * 0.02, -i * 0.05], [-0.2, 0, -s * i * 0.38], 1.15)), [s * 0.2, 0.3, -0.14], 'schwinge', { seite: -s, ...am }));
      if (VI) d.push(...beide((s) => [0, 1].map((i) => pl([[0, 0], [s * 0.08, 0.3], [s * 0.3, 0.72 - i * 0.12], [s * 0.2, 0.42], [s * 0.24, 0.3], [s * 0.1, 0.12]], 0.022, 'platte', i ? '#ffd0d6' : '#ffffff', [s * (0.08 + i * 0.12), 0.3, -0.26 - i * 0.05], [-0.25, 0, -s * i * 0.4], 1.1))));
    }
    const y = w ? 0.5 : 0.42;
    if (n > 2 && !z) { // Lauerschuss: verdeckte Schiene, Visierklappe
      const l = 0.5 + S * 0.16; d.push(...beide((s) => pl([[0, 0], [l, 0], [l - 0.08, 0.16 + S * 0.02], [0.06, 0.2 + S * 0.02]], 0.03, 'platte', '#4a4450', [s * 0.15, 0.24, 0.62], [0, PI / 2, s * 0.3])), k(0.2, 0.03, l * 0.8, 'platte', '#5a5462', [0, y + 0.03, 0.62 - l * 0.52]));
      q.push(w3([pl([[-0.14, 0], [0.14, 0], [0.12, 0.17], [0, 0.23], [-0.12, 0.17]], 0.03, 'platte', '#6a6070', [0, 0, 0]), k(0.18, 0.025, 0.015, 'glatt', '#ff5a4a', [0, 0.09, 0.02], [0, 0, 0], 2), quer(0.024, 0.32, 'gold', GOLD, [0, 0, 0], 8)], [0, y, 0.64], 'klinke', { weit: -1.2, ...am }));
      if (n > 3) d.push(...beide((s) => [pl([[0, 0], [s * 0.26, 0.04], [s * 0.3, 0.3], [s * 0.18, 0.46], [0, 0.4]], 0.035, 'platte', '#4a4450', [s * 0.14, 0.22, 0.1], [0, s * 0.35, 0]), k(0.14, 0.02, 0.02, 'glatt', '#ff5a4a', [s * 0.28, 0.46, 0.13], [0, s * 0.35, 0], 2)]));
      if (n > 4) d.push(...[0, 1, 2, 3].map((i) => k(0.44 - i * 0.03, 0.028, 0.16, 'platte', i % 2 ? '#6a6070' : '#4a4450', [0, 0.66 + i * 0.05, 0.12 - i * 0.15], [0.35, 0, 0])), ...beide((s) => [sl([[s * 0.24, 0.3, 0.1, 0.034], [s * 0.26, 0.6, 0.06, 0.03], [s * 0.2, 0.78, -0.3, 0.026], [s * 0.1, 1.02, -0.5, 0.004]], 'platte', '#5a5462', 6)]));
    }
    if (n > 2 && z) { // Treibjagd: gezahnte Jagdflügel, gestaffelte Wimpel
      const g = 0.8 + S * 0.12; for (const s of [-1, 1]) q.push(w3([pl([[0, 0], [s * 0.2, 0.02], [s * 0.26, 0.1], [s * 0.32, 0.04], [s * 0.38, 0.16], [s * 0.45, 0.1], [s * 0.5, 0.26], [s * 0.3, 0.24], [s * 0.1, 0.16]].map(([a, b]) => [a * g, b * g]), 0.03, 'platte', w ? '#e8c0c8' : R, [0, 0, 0]), sl([[0, 0.1 * g, 0.02, 0.026], [s * 0.26 * g, 0.21 * g, 0.02, 0.02], [s * 0.5 * g, 0.27 * g, 0.02, 0.006]], 'gold', GOLD)], [s * 0.16, 0.3, 0.02], 'schwinge', { seite: -s, ...am }));
      m.push(...beide((s) => Array.from({ length: S }, (_, i) => { const h = 0.72 + i * 0.3, x = s * (0.6 - i * 0.06), e = 0.44 - i * 0.36; return [st(0.018, 0.014, h, 'holz', DUNKELHOLZ, [x, 0.18 + h / 2, e], [0, 0, 0], 6), pl([[0, 0], [s * -0.26, -0.07], [0, -0.15]], 0.014, 'stoff', i % 2 ? '#ffd45a' : '#e03a4a', [x, 0.17 + h, e], [0, 0, 0]), teil(kegel(0.026, 0.09, 5), 'gold', GOLD, [x, 0.22 + h, e])]; }).flat()));
      if (n > 4) d.push(...beide((s) => sl([[s * 0.1, 0.3, -0.3, 0.05], [s * 0.3, 0.6, -0.4, 0.042], [s * 0.38, 0.95, -0.3, 0.026], [s * 0.24, 1.16, -0.1, 0.003]], 'gold', GOLD, 7)));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: w ? 1.7 : VI ? 1.5 : 1.35 };
  },

  // ---------- 21 Seelenbrecher: Seelenfresser, Königssiegel ----------
  seelenbrecher: (n, z, w) => {
    const d = [], m = [], q = [], V = n > 0, VI = n > 1, S = n - 2, P = '#ff7ade', N = '#4a3c5c', B = '#f0e6d8';
    if (!w) {
      d.push(...beide((s) => [0, 1, 2].map((i) => sl([[s * 0.1, -0.12 + i * 0.13, -0.2, 0.034], [s * (0.34 + i * 0.02), -0.1 + i * 0.15, -0.06, 0.03], [s * 0.3, -0.06 + i * 0.16, 0.2, 0.008]], 'glatt', B, 6)))); // Rippen
      if (V) for (const s of [-1, 1]) q.push(w3([sl([[0, 0, 0, 0.05], [0.02, s * 0.12, 0.1, 0.04], [0, s * 0.1, 0.26, 0.004]], 'glatt', B, 7, 1.15), sl([[-0.1, 0, 0, 0.034], [-0.11, s * 0.07, 0.08, 0.028], [-0.1, s * 0.05, 0.2, 0.003]], 'glatt', B, 6, 1.15), sl([[0.1, 0, 0, 0.034], [0.13, s * 0.07, 0.08, 0.028], [0.1, s * 0.05, 0.2, 0.003]], 'glatt', B, 6, 1.15)], [0, 0.1 + s * 0.27, 0.06], 'klinke', { weit: 0.5, seite: s, ...am })); // Fangzähne
      if (VI) m.push(...beide((s) => [sl([[s * 0.4, 0.2, -0.16, 0.085], [s * 0.56, 0.7, -0.2, 0.066], [s * 0.5, 1.4, -0.16, 0.05], [s * 0.2, 1.84, 0, 0.004]], 'platte', N, 7, 1, { fein: 4 }), ...[0.55, 0.9, 1.25].map((y) => teil(kegel(0.035, 0.18, 5), 'glatt', B, [s * 0.6, y, -0.16], { r: [0, 0, -s * 1.0] }))]));
    } else {
      const wappen = (r0, h) => rundum(6, (x, y, a) => pl([[-0.09, 0], [0.09, 0], [0.11, h * 0.6], [0.05, h], [0.03, h * 0.7], [-0.03, h * 0.7], [-0.05, h], [-0.11, h * 0.6]], 0.045, 'gold', GOLD, [x * r0, 0, y * r0], [0, PI / 2 - a, 0], 1.05)); // Stempelkrone mit Lücken
      q.push(w3([...wappen(0.24, 0.24), ring(0.25, 0.04, 'gold', '#c8883e', [0, 0, 0], liegt, 1, 20), ...rundum(6, (x, y) => licht(0.03, [x * 0.28, 0.06, y * 0.28], P))], [0, 0.62, 0], V ? 'stempel' : 'hub', { weit: V ? 0.24 : 0.04, ...am }));
      if (V) d.push(...beide((s) => [st(0.026, 0.026, 0.7, 'platte', N, [s * 0.32, 0.34, 0], [0, 0, 0], 8), niete([s * 0.32, 0.7, 0], GOLD, 0.045)]));
      if (VI) d.push(st(0.12, 0.15, 0.16, 'platte', N, [0, 1.0, 0], [0, 0, 0], 8), k(0.74, 0.08, 0.12, 'platte', N, [0, 0.92, 0]), teil(zacke(0.13), 'kristall', P, [0, 1.2, 0], { s: [0.8, 1.5, 0.8], hell: 1.8, flach: true }), ...rundum(4, (x, y) => teil(kegel(0.04, 0.2, 4), 'gold', GOLD, [x * 0.14, 1.12, y * 0.14], { r: [y * 0.4, 0, -x * 0.4] })));
    }
    if (n > 2 && !z) { // Letzter Atem: Blasebalg zwischen Rippen
      const h = 3 + S; for (const s of n > 3 ? [-1, 1] : [1]) q.push(w3([...Array.from({ length: h }, (_, i) => st(0.12 - (i % 2) * 0.03, 0.12 - (i % 2) * 0.03, 0.05, 'leder', i % 2 ? '#3a2434' : '#8a4a6a', [0, i * 0.052, 0], [0, 0, 0], 12)), st(0.13, 0.13, 0.03, 'gold', GOLD, [0, h * 0.052, 0], [0, 0, 0], 12)], [s * 0.5, 0.22, 0.44], 'feder', { weit: -0.5 }));
      m.push(...(n > 3 ? [-1, 1] : [1]).flatMap((s) => [0, 1, 2, 3].map((i) => { const a = i * PI / 2 + PI / 4; return sl([[s * 0.5 + Math.cos(a) * 0.15, 0.2, 0.44 + Math.sin(a) * 0.15, 0.018], [s * 0.5 + Math.cos(a) * 0.19, 0.36 + S * 0.03, 0.44 + Math.sin(a) * 0.19, 0.018], [s * 0.5 + Math.cos(a) * 0.05, 0.56 + S * 0.06, 0.44 + Math.sin(a) * 0.05, 0.012]], 'glatt', B, 5); })));
      if (n > 3) for (let i = 0; i < 3; i++) q.push(w3([licht(0.05, [0, 0, 0], '#ffc0f0', 1.7, [1.3, 0.6, 1])], [(i - 1) * 0.5, 0.62 + (i % 2) * 0.1, 0.44], 'blase', { i }));
      if (n > 4) m.push(...beide((s) => [0, 1, 2, 3].map((i) => sl([[s * 0.2, 0.42 + i * 0.3, -0.34, 0.044], [s * (0.6 - i * 0.05), 0.48 + i * 0.3, -0.16, 0.038], [s * (0.56 - i * 0.05), 0.54 + i * 0.3, 0.2, 0.026], [s * (0.36 - i * 0.05), 0.5 + i * 0.3, 0.34, 0.004]], 'glatt', B, 6))));
    }
    if (n > 2 && z) { // Ankersiegel: tiefe Ankerhaken, gestanztes Siegel
      const anker = (g) => [k(0.05 * g, 0.42 * g, 0.045 * g, 'platte', '#8a7aa0', [0, 0.05 * g, 0]), ring(0.06 * g, 0.016 * g, 'gold', GOLD, [0, 0.31 * g, 0], [0, 0, 0], 1, 12), k(0.24 * g, 0.04 * g, 0.04 * g, 'gold', GOLD, [0, 0.18 * g, 0]), ...beide((s) => [sl([[0, -0.16 * g, 0, 0.034 * g], [s * 0.13 * g, -0.13 * g, 0, 0.03 * g], [s * 0.19 * g, 0.0, 0, 0.018 * g], [s * 0.2 * g, 0.06 * g, 0, 0.003]], 'platte', '#8a7aa0', 6), teil(kegel(0.05 * g, 0.09 * g, 4), 'platte', HELL, [s * 0.18 * g, 0.03 * g, 0], { r: [0, 0, s * 0.3] })])];
      m.push(...beide((s) => setz(anker(1 + S * 0.12), [s * 0.44, 0.46 + S * 0.03, 0.54], [0.12, 0, -s * 0.12])), st(0.17, 0.17, 0.04, 'gold', '#c8883e', [0, 0.46, 0.5], [PI / 2 - 0.4, 0, 0], 16), pl([[-0.08, 0], [0, 0.1], [0.08, 0], [0, -0.1]], 0.05, 'glatt', P, [0, 0.47, 0.52], [-0.4, 0, 0], 1.8));
      if (n > 3) for (const s of [-1, 1]) q.push(w3([...kette([0, 0, 0], [0, -0.46, 0], 6, '#cfc0ea', 0, 0.034)], [s * 0.4, 1.12, 0.34], 'ruck', { weit: 0.12 }));
      if (n > 4) m.push(...beide((s) => setz(anker(2.1), [s * 0.62, 1.2, -0.16], [0, 0, s * 2.7])));
    }
    return { drehmehr: d, mehr: m, werkmehr: q, hoehe: 1.95 };
  },
};
