// Einzelne Laute der Umgebung, die nur gelegentlich erklingen: Tiere, Holz, Eis, Glocke. Alles selbst gerechnet.
import { lege, gleiten, rauschen, stimme, wuerfel, leer, TAU } from './werkstatt.js';

const R = 22050, o = { rate: R }, L = (s) => leer(s, R), ton = (z, t, d, l, f, g = f, farbe = [1], x = {}) => lege(z, t, d, l, gleiten(f, g, d * 0.85, farbe, R), { ...o, auf: 0.012, hall: 3, ...x }), luft = (z, w, t, d, l, f, g = f, guete = 1, x = {}) => lege(z, t, d, l, rauschen(w, f, g, d, guete, R), { ...o, auf: d * 0.3, hall: 2.5, ...x });
/** Leiser Nachklang, als käme der Laut vom Waldrand. */
const fern = (z, zeit = 0.17, l = 0.22) => { const d = Math.floor(zeit * R); let t = 0; for (let i = d; i < z.length; i++) { t += (z[i - d] - t) * 0.3; z[i] += t * l; } return z; };

/** Name -> [Lautstärke, bauen(w)]. Jeder Laut hat drei Fassungen. */
const RUFE = {
  // Drossel: zwei, drei Motive aus reinen Tönen, jedes einmal wiederholt
  drossel: [0.2, (w) => { const z = L(2.6), f = w(2050, 2500); let t = 0.02; for (let m = 0; m < 2; m++) { const a = f * [1, 1.26, 0.89][Math.floor(w(0, 3))], b = a * w(1.12, 1.4); for (let i = 0; i < 2; i++) { ton(z, t, 0.13, 0.7, a, b, [1, 0.12]); ton(z, t + 0.15, 0.1, 0.55, b * 1.05, a * 0.96, [1, 0.1]); t += w(0.33, 0.4); } t += w(0.12, 0.3); } return fern(z); }],
  schneefink: [0.13, (w) => { const z = L(1.1), f = w(3100, 3700); for (let i = 0; i < 3; i++) ton(z, 0.02 + i * w(0.17, 0.21), 0.07, 0.6 - i * 0.12, f, f * 0.82, [1, 0.08]); return fern(z, 0.23, 0.3); }],
  // Unke: ein hohler, weicher Ruf
  unke: [0.24, (w) => { const z = L(1), f = w(430, 490); ton(z, 0.02, 0.42, 0.8, f, f * 0.93, [1, 0.22, 0.05], { auf: 0.05, hall: 2 }); return fern(z, 0.13, 0.35); }],
  kraehe: [0.13, (w) => { const z = L(1.5), f = w(560, 640); for (let i = 0; i < 2; i++) { ton(z, i * 0.42 + 0.02, 0.26, 0.5, f, f * 0.78, [1, 0.8, 0.7, 0.5, 0.35], { auf: 0.03 }); luft(z, w, i * 0.42 + 0.02, 0.24, 0.5, 1500, 1100, 2); } return fern(z, 0.27, 0.35); }],
  moewe: [0.13, (w) => { const z = L(1.9), f = w(1250, 1500); for (let i = 0; i < 3; i++) ton(z, 0.02 + i * 0.36, 0.3 - i * 0.04, 0.6 - i * 0.12, f * (1.12 - i * 0.03), f * 0.8, [1, 0.5, 0.28], { auf: 0.04 }); return fern(z, 0.21, 0.25); }],
  gaense: [0.2, (w) => { const z = L(2.8); for (let i = 0; i < 9; i++) { const t = 0.05 + i * 0.27 + w(0, 0.12), f = w(370, 520); ton(z, t, 0.2, 0.7 - i * 0.05, f, f * 1.2, [1, 0.8, 0.6, 0.35], { auf: 0.02 }); luft(z, w, t, 0.13, 0.35, 700, 400, 0.8); } return fern(z); }],
  // Irgendwo klopft jemand Holz auf Holz, ungleich und nur ein paar Mal
  holzklopfen: [0.13, (w) => { const z = L(3.2); let t = 0.02; for (let i = 0; i < 4; i++) { ton(z, t, 0.13, 0.8 * w(0.6, 1), w(420, 470), 300, [1, 0.4, 0.2], { auf: 0.002, hall: 7 }); luft(z, w, t, 0.03, 0.5, 1600, 900, 1, { auf: 0.001 }); t += w(0.45, 0.95); } return fern(z, 0.31, 0.5); }],
  flugschnee: [0.12, (w) => luft(luft(L(3), w, 0, 2.8, 0.6, 3600, 2200, 0.8, { auf: 1.1, hall: 1.5 }), w, 0.2, 2.6, 0.4, 700, 1100, 4, { auf: 1.2, hall: 1.5 })],
  // Ein einzelner trockener Riss im Eis, der tief nachläuft
  eisriss: [0.42, (w) => { const z = L(1.6); luft(z, w, 0, 0.03, 1.3, 3800, 1500, 1.4, { auf: 0.0006, hall: 6 }); luft(z, w, 0.045, 0.02, 0.6, 2600, 1600, 1.4, { auf: 0.0006, hall: 6 }); ton(z, 0.004, 0.7, 0.55, 720, 95, [1, 0.3], { auf: 0.002, hall: 5 }); return fern(z, 0.29, 0.5); }],
  rascheln: [0.09, (w) => { const z = L(0.9); for (let i = 0; i < 6; i++) luft(z, w, w(0, 0.6), 0.09, w(0.4, 0.9), w(3000, 4600), 2600, 0.8, { auf: 0.01 }); return z; }],
  luftzug: [0.34, (w) => { const z = L(4.4); luft(z, w, 0, 4.2, 0.9, 130, 190, 5, { auf: 1.4, hall: 1.6 }); luft(z, w, 0.3, 3.8, 0.35, 262, 330, 9, { auf: 1.5, hall: 1.6 }); return z; }],
  glutknacken: [0.18, (w) => { const z = L(0.8); ton(z, 0, 0.3, 0.9, w(130, 170), 60, [1, 0.4], { auf: 0.003, hall: 5 }); for (let i = 0; i < 4; i++) luft(z, w, w(0, 0.35), 0.025, w(0.4, 0.8), w(900, 2200), 700, 1.4, { auf: 0.001 }); return z; }],
  steinknirschen: [0.34, (w) => { const z = L(2.6); for (let i = 0; i < 26; i++) luft(z, w, 0.05 + 2 * (i / 26) + w(0, 0.06), 0.07, w(0.3, 0.9) * Math.sin(Math.PI * (i + 1) / 28), w(240, 620), 180, 1.6, { auf: 0.006 }); luft(z, w, 0, 2.4, 0.5, 80, 60, 1.6, { auf: 0.9, hall: 1.5 }); return z; }],
  tropfen: [0.13, (w) => { const z = L(1.3), n = 1 + Math.floor(w(0, 3)); for (let i = 0; i < n; i++) { const f = w(520, 900); ton(z, 0.02 + i * w(0.22, 0.38), 0.12, w(0.5, 0.9), f, f * 1.7, [1], { auf: 0.004, hall: 6 }); } return fern(z, 0.09, 0.4); }],
  // Kleine Dorfglocke in der Ferne: zwei Schläge
  dorfglocke: [0.13, (w) => { const z = L(4.6), f = w(520, 535); for (const [t, l] of [[0.02, 0.7], [1.5, 0.5]]) for (const [k, q, d] of [[0.5, 0.35, 2.8], [1, 0.6, 2.4], [1.19, 0.35, 1.9], [1.5, 0.25, 1.5], [2, 0.25, 1.1], [2.66, 0.1, 0.7]]) ton(z, t, d, l * q, f * k, f * k * 0.999, [1], { auf: 0.006, hall: 4.5 }); return fern(z, 0.33, 0.3); }],
  glasklang: [0.12, (w) => { const z = L(2.8), f = [880, 1174.7, 1318.5, 1760][Math.floor(w(0, 4))]; for (const [t, k, l] of [[0, 1, 0.6], [w(0.3, 0.7), 1.5, 0.35]]) ton(z, t, 1.9, l, f * k, f * k * 0.998, [1, 0.2, 0.25], { auf: 0.01, hall: 5 }); return z; }],
  summen: [0.3, (w) => { const z = L(5); for (const [f, l] of [[55, 0.6], [82.4, 0.5], [110.4, 0.4], [165, 0.15]]) lege(z, 0, 4.9, l, (t) => Math.sin(TAU * f * t + Math.sin(t * 2.1) * 0.5), { ...o, auf: 1.3, hall: 1.5 }); return luft(z, w, 0, 4.6, 0.12, 330, 300, 6, { auf: 1.4 }); }],
  // Loses Tau gegen einen Pfahl: nie gleichmäßig
  tau: [0.17, (w) => { const z = L(2.4); let t = 0.02; for (let i = 0, n = 2 + Math.floor(w(0, 3)); i < n; i++) { ton(z, t, 0.1, w(0.35, 0.9), w(230, 290), 160, [1, 0.5, 0.25], { auf: 0.002, hall: 7 }); luft(z, w, t, 0.05, 0.4, 1900, 900, 0.8, { auf: 0.003 }); t += w(0.16, 0.75); } return z; }],
  stegholz: [0.26, (w) => { const z = L(2); ton(z, 0, 1.1, 0.4, w(190, 220), 262, [1, 0.8, 0.7, 0.5, 0.4, 0.2], { auf: 0.25, hall: 2 }); for (let i = 0; i < 9; i++) luft(z, w, 0.1 + i * 0.1 + w(0, 0.05), 0.03, w(0.3, 0.7), w(500, 1200), 400, 2, { auf: 0.002 }); return z; }],
};
export const RUFNAMEN = Object.keys(RUFE), RUFFASSUNGEN = 3, RUFRATE = R;
export const ruflaut = (name) => RUFE[name]?.[0] ?? 0;
export const ruf = (name, fassung = 0) => stimme(RUFE[name][1](wuerfel([...name].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xffffff, 11) + fassung * 97)), 0.8);
