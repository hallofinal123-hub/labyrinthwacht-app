// Lange Schleifen: Klangkulisse je Landschaft und drei Musikspuren, die genau übereinander passen.
import { lege, gleiten, rauschen, stimme, wuerfel, TAU } from './werkstatt.js';

export const SRATE = 22050, TAKTE = 8, SCHLAG = 60 / 88, TAKT = SCHLAG * 4, MUSIKLAENGE = TAKTE * TAKT;
const o = { rate: SRATE, ring: true }, pause = () => new Promise((r) => setTimeout(r));

/** Rauschteppich ohne Naht: Anfang und Ende werden ineinander geblendet. staerke(q) formt ihn mit ganzen Schwingungen je Runde, q läuft von 0 bis 1. */
function teppich(z, w, f, guete, laut, staerke = () => 1) {
  const n = z.length, b = Math.floor(SRATE * 1.5), q = rauschen(w, f, f, 1, guete, SRATE), x = new Float32Array(n + b); for (let i = 0; i < x.length; i++) x[i] = q(0);
  for (let i = 0; i < n; i++) { const k = i / b, v = i < b ? x[i] * Math.sin(k * Math.PI / 2) + x[n + i] * Math.cos(k * Math.PI / 2) : x[i]; z[i] += v * laut * staerke(i / n); }
}
const boe = (a, b, tief = 0.4) => (q) => tief + (1 - tief) * (0.5 + 0.5 * Math.sin(TAU * a * q + 1)) * (0.6 + 0.4 * Math.sin(TAU * b * q));
const streu = (z, w, n, f) => { for (let i = 0; i < n; i++) f(w(0, z.length / SRATE)); };

/** Je Landschaft zwei Schichten, die das Mischpult einzeln regelt: wind und grund (Wasser, Glut, Mahlwerk). Einzelne Rufe stehen in rufe.js.
 * Die Schichten sind verschieden lang, damit sich ihr Zusammenklang nicht hörbar wiederholt. */
const LAENGE = { wind: 17, grund: 12, feuer: 11 };
const KULISSE = {
  wald: { wind(z, w) { teppich(z, w, 2600, 0.8, 0.1, boe(1, 3)); teppich(z, w, 700, 0.8, 0.06, boe(2, 5, 0.7)); }, grund(z, w) { teppich(z, w, 1100, 0.9, 0.05, boe(2, 3, 0.7)); teppich(z, w, 420, 1, 0.05, boe(1, 4, 0.8)); } },
  frost: { wind(z, w) { teppich(z, w, 420, 3.5, 0.16, boe(1, 2, 0.15)); teppich(z, w, 880, 6, 0.06, boe(2, 1, 0.05)); teppich(z, w, 4800, 0.8, 0.03, boe(3, 1)); }, grund(z, w) { teppich(z, w, 170, 1.4, 0.12, boe(1, 2, 0.6)); teppich(z, w, 5200, 0.8, 0.012, boe(2, 3)); } },
  duene: { wind(z, w) { teppich(z, w, 3400, 0.7, 0.1, boe(2, 3, 0.15)); teppich(z, w, 260, 1.2, 0.12, boe(1, 2)); }, grund(z, w) { teppich(z, w, 190, 1.3, 0.12, boe(1, 2, 0.6)); teppich(z, w, 4300, 0.9, 0.016, boe(3, 2, 0.2)); } },
  glut: { wind(z, w) { teppich(z, w, 240, 1, 0.12, boe(2, 3)); teppich(z, w, 620, 1.5, 0.04, boe(1, 2, 0.3)); }, grund(z, w) { teppich(z, w, 85, 1.6, 0.7, boe(1, 3, 0.6)); streu(z, w, 14, (t) => lege(z, t, 0.03, w(0.04, 0.13), rauschen(w, w(900, 2200), 700, 0.03, 1.5, SRATE), { ...o, auf: 0.001, hall: 6 })); } },
  moor: { wind(z, w) { teppich(z, w, 420, 1.4, 0.14, boe(1, 2, 0.3)); teppich(z, w, 1500, 1, 0.03, boe(2, 3)); }, grund(z, w) { teppich(z, w, 180, 1.6, 0.2, boe(1, 2, 0.5)); streu(z, w, 4, (t) => { const f = w(240, 420); lege(z, t, 0.12, w(0.03, 0.07), gleiten(f, f * 1.7, 0.08, [1], SRATE), { ...o, auf: 0.004, hall: 6 }); }); } },
  // Mühle: Wasser, das Mahlwerk weit hinten und einmal je Umdrehung an derselben Stelle ein Knarren. Das Rad dreht sich im Bild in genau zwölf Sekunden.
  klamm: { wind(z, w) { teppich(z, w, 2300, 0.8, 0.09, boe(1, 3)); teppich(z, w, 620, 0.9, 0.05, boe(2, 5, 0.6)); }, grund(z, w) { teppich(z, w, 1500, 0.7, 0.13, boe(3, 5, 0.8)); teppich(z, w, 420, 0.9, 0.1, boe(2, 3, 0.8)); lege(z, 7.3, 0.7, 0.09, gleiten(330, 415, 0.6, [1, 0.7, 0.8, 0.4, 0.4], SRATE), { ...o, auf: 0.18, hall: 1.8 }); lege(z, 8.05, 0.3, 0.06, gleiten(300, 262, 0.25, [1, 0.7, 0.5, 0.3], SRATE), { ...o, auf: 0.06, hall: 3 }); }, holz(z, w) { for (let i = 0; i < 6; i++) { const t = i * 2 + w(-0.09, 0.09) + 0.1, l = w(0.4, 0.75); lege(z, t, 0.2, l, gleiten(150, 84, 0.1, [1, 0.45, 0.15], SRATE), { ...o, auf: 0.005, hall: 6 }); } } },
  // Königsweiler: Herbstwind im trockenen Laub. Sternenbruch: tiefes Summen. Gezeitenwerft: Dünung und Seewind.
  herbst: { wind(z, w) { teppich(z, w, 1900, 0.7, 0.12, boe(1, 3, 0.25)); teppich(z, w, 4200, 0.8, 0.03, boe(3, 4, 0.1)); teppich(z, w, 500, 1, 0.06, boe(2, 5, 0.5)); }, grund(z, w) { teppich(z, w, 900, 0.8, 0.05, boe(1, 3, 0.6)); teppich(z, w, 300, 1, 0.05, boe(2, 3, 0.7)); } },
  sterne: { wind(z, w) { teppich(z, w, 900, 5, 0.06, boe(2, 3, 0.2)); teppich(z, w, 1760, 9, 0.02, boe(1, 4, 0.1)); }, grund(z, w) { teppich(z, w, 110, 2, 0.4, boe(1, 2, 0.6)); for (const f of [55, 82.5]) { const n = Math.round(f * z.length / SRATE); for (let i = 0; i < z.length; i++) z[i] += Math.sin(TAU * n * i / z.length) * 0.05; } } },
  kueste: { wind(z, w) { teppich(z, w, 1300, 0.7, 0.09, boe(1, 3, 0.3)); teppich(z, w, 3200, 0.8, 0.03, boe(2, 5, 0.2)); }, grund(z, w) { teppich(z, w, 900, 0.6, 0.22, boe(2, 1, 0.12)); teppich(z, w, 3000, 0.7, 0.07, boe(2, 1, 0.05)); } },
};
/** Das Wachtfeuer: weiches Lodern, dazu einzelne trockene Knackser in ungleichen Abständen. */
const feuer = (z, w) => { teppich(z, w, 230, 0.9, 0.16, boe(3, 7, 0.5)); teppich(z, w, 950, 0.8, 0.04, boe(5, 8, 0.4)); streu(z, w, 46, (t) => lege(z, t, w(0.01, 0.04), w(0.1, 0.32), rauschen(w, w(1300, 3800), 1100, 0.02, 1.6, SRATE), { ...o, auf: 0.0008, hall: 5 })); };
/** Alle Schichten einer Landschaft, das Wachtfeuer brennt überall. */
export const SCHICHTEN = (name) => [...Object.keys(KULISSE[name] ?? KULISSE.wald), 'feuer'];
export const kulisse = (name, schicht = 'wind') => { const z = new Float32Array((LAENGE[schicht] ?? 12) * SRATE), k = KULISSE[name] ? name : 'wald'; (schicht === 'feuer' ? feuer : KULISSE[k][schicht])(z, wuerfel([...`${schicht === 'feuer' ? '' : k}${schicht}`].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffff, 17))); return stimme(z, 0.6); };

// ---------- Musik: ein Motiv in d-Moll, 88 Schläge, acht Takte ----------
const hz = (n) => 440 * 2 ** ((n - 69) / 12); // MIDI-Nummer
const AKKORDE = [[50, 57, 62, 65], [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [50, 57, 62, 65], [43, 50, 58, 62], [45, 52, 57, 61], [50, 57, 62, 65]];
/** [Schlag, Note, Länge]: aufsteigend, zurück zum Grundton, wie ein Weg mit Umweg. */
const MOTIV = [[0, 62, 1.5], [1.5, 65, 0.5], [2, 69, 2], [4, 67, 1], [5, 65, 1], [6, 64, 1], [7, 60, 1], [8, 62, 3], [12, 60, 1], [13, 64, 1], [14, 67, 2], [16, 69, 1.5], [17.5, 72, 0.5], [18, 74, 2], [20, 70, 1], [21, 69, 1], [22, 67, 2], [24, 64, 1], [25, 65, 1], [26, 61, 2], [28, 62, 4]];
const harfe = (z, t, n, l) => lege(z, t, 1.8, l, gleiten(hz(n), hz(n), 1, [1, 0.5, 0.25, 0.12], SRATE), { ...o, auf: 0.004, hall: 6 });
const flaeche = (z, t, n, d, l) => { const f = hz(n); lege(z, t, d, l, (s) => (Math.sin(TAU * f * s) + Math.sin(TAU * f * 1.004 * s) * 0.8 + Math.sin(TAU * f * 2 * s) * 0.22) * Math.min(1, s / 0.6, (d - s) / 0.6), { ...o, auf: 0.01, hall: 0 }); };
const blech = (z, t, n, d, l) => lege(z, t, d, l, gleiten(hz(n) * 0.985, hz(n), 0.06, [1, 0.8, 0.65, 0.45, 0.3, 0.18, 0.1], SRATE), { ...o, auf: 0.05, hall: 1.6 });
const pauke = (z, w, t, l, f = 92) => { lege(z, t, 0.42, l, gleiten(f * 1.35, f * 0.62, 0.12, [1, 0.45, 0.18], SRATE), { ...o, auf: 0.002, hall: 6 }); lege(z, t, 0.05, l * 0.45, rauschen(w, 900, 400, 0.05, 0.8, SRATE), { ...o, auf: 0.001, hall: 5 }); };
const SPUREN = {
  async ruhe(z) { for (let i = 0; i < TAKTE; i++) { for (const n of AKKORDE[i].slice(0, 3)) flaeche(z, i * TAKT, n, TAKT + 0.5, 0.08); for (let k = 0; k < 4; k++) harfe(z, (i * 4 + k + 0.5) * SCHLAG, AKKORDE[i][k] + 12, 0.07); await pause(); } for (const [s, n, l] of MOTIV) { harfe(z, s * SCHLAG, n + 12, 0.24); if (l >= 2) harfe(z, s * SCHLAG, n, 0.12); } },
  async kampf(z, w) { for (let i = 0; i < TAKTE; i++) { const a = i * TAKT; for (const [s, l] of [[0, 0.75], [1.5, 0.4], [2, 0.6], [3, 0.4], [3.5, 0.5]]) pauke(z, w, a + s * SCHLAG, l); for (let k = 0; k < 8; k++) { lege(z, a + k * SCHLAG / 2, 0.19, k % 2 ? 0.1 : 0.17, gleiten(hz(AKKORDE[i][0] - (k === 6 ? 5 : 0)), hz(AKKORDE[i][0] - (k === 6 ? 5 : 0)), 1, [1, 0.8, 0.6, 0.35, 0.2], SRATE), { ...o, auf: 0.006, hall: 3 }); lege(z, a + (k + 0.5) * SCHLAG / 2, 0.05, 0.1, rauschen(w, 4200, 3200, 0.05, 0.9, SRATE), { ...o, auf: 0.001, hall: 5 }); } await pause(); } },
  /** Bossmotiv: der Halbtonschritt d-es im tiefen Blech macht es unverwechselbar. */
  async boss(z, w) { for (let i = 0; i < TAKTE; i += 2) { const a = i * TAKT, u = i % 4 ? [38, 39, 36, 38] : [38, 39, 45, 44]; for (const [k, s, d] of [[0, 0, 1.6], [1, 1.5, 1.2], [2, 3, 2.2], [3, 5, 3]]) for (const [v, l] of [[0, 0.3], [12, 0.24], [19, 0.08]]) blech(z, a + s * SCHLAG, u[k] + v, d * SCHLAG, l); for (const s of [0, 0.5, 3, 4, 4.5, 7, 7.5]) pauke(z, w, a + s * SCHLAG, 0.6, 74); await pause(); } },
};
export async function musik(name) { const z = new Float32Array(Math.round(MUSIKLAENGE * SRATE)); await SPUREN[name](z, wuerfel(5)); return stimme(z, 0.7); }
