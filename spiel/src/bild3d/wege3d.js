// Der Weg als gebaute Straße: einzelne Steine, Platten oder Planken mit Fase, dazu ein Rand. Jede Karte hat ihre eigene Machart.
// Gerechnet wird nur, wenn sich der Weg ändert. Alles liegt in einem Netz, das kostet einen Zeichenaufruf.
import * as T from '../../lib/three.min.js';

/** Halbe Breite des Belags und Abstand des Rands von der Wegmitte, in Feldern. */
export const BREIT = 0.37, RAND = 0.435;
/**
 * art: bruch = Natursteine, wabe = Sechsecke, reihen = Platten quer in Reihen, bohlen = Bretter quer, dielen = Bretter längs.
 * mass: Größe eines Steins. hoch: Höhe über dem Boden. dom: Wölbung. fuge: Abstand. bett: Farbe der Erde darunter, malgenommen mit der Erde der Karte.
 * rand: was den Weg fasst, mit Schrittweite und Anteil. glut: Farbe, die aus den Fugen leuchtet.
 */
export const MACHART = {
  wald: { art: 'bruch', mass: 0.265, hoch: 0.03, dom: 0.012, fuge: 0.02, farben: ['#a89d84', '#b8ac90', '#978c76', '#b0a288', '#8f8a78'], bett: [0.5, 0.56, 0.38], rand: { art: 'stein', schritt: 0.25, anteil: 0.72, hoch: 0.06, farben: ['#8a8474', '#9c9482', '#76805c', '#7c776a'] } },
  frost: { art: 'bruch', mass: 0.34, hoch: 0.026, dom: 0.004, fuge: 0.016, farben: ['#74839a', '#8492a8', '#69788e', '#7b8ba2', '#93a2b6'], bett: [0.9, 0.94, 1], rand: { art: 'wehe', schritt: 0.23, anteil: 0.95, hoch: 0.07, farben: ['#e4edf6', '#f2f7fc', '#d4e0ee'] } },
  duene: { art: 'reihen', mass: 0.4, teile: [2, 2, 3], hoch: 0.028, dom: 0.004, fuge: 0.02, farben: ['#d2b888', '#dcc496', '#c4a878', '#cfb27e', '#e0cba2'], bett: [0.8, 0.76, 0.7], rand: { art: 'quader', schritt: 0.36, anteil: 0.62, hoch: 0.06, farben: ['#c2a272', '#b4925f', '#d0b382'] } },
  glut: { art: 'wabe', mass: 0.27, hoch: 0.034, dom: 0.003, fuge: 0.024, farben: ['#a89a94', '#b6a69e', '#988a86', '#c0b0a6', '#a29490'], bett: [0.42, 0.3, 0.28], glut: [1.05, 0.2, 0.02], rand: { art: 'splitter', schritt: 0.24, anteil: 0.8, hoch: 0.1, farben: ['#4c4244', '#5a4e50', '#3f3639'] } },
  moor: { art: 'bohlen', mass: 0.135, hoch: 0.045, dom: 0, fuge: 0.018, holz: true, farben: ['#8b948c', '#9aa29a', '#7b857e', '#929488', '#a3aaa0'], bett: [0.3, 0.36, 0.36], rand: { art: 'pfosten', schritt: 0.92, anteil: 1, hoch: 0.24, farben: ['#7d847c', '#8a9086'] } },
  klamm: { art: 'bruch', mass: 0.25, hoch: 0.026, dom: 0.02, fuge: 0.01, rund: true, farben: ['#9aa09c', '#b2aea0', '#868e90', '#a69c88', '#bcb8ac', '#7e8688'], bett: [0.62, 0.6, 0.5], rand: { art: 'stein', schritt: 0.2, anteil: 0.96, hoch: 0.055, farben: ['#7c8486', '#949a96', '#6c7476', '#a09a8a'] } },
  herbst: { art: 'reihen', mass: 0.2, teile: [3, 4], hoch: 0.03, dom: 0.008, fuge: 0.016, farben: ['#b09a80', '#bfa88c', '#a08a72', '#b6927a', '#a99a88'], bett: [0.55, 0.5, 0.42], rand: { art: 'quader', schritt: 0.31, anteil: 1, hoch: 0.055, farben: ['#a8694c', '#b87858', '#985c42'] } },
  sterne: { art: 'reihen', mass: 0.37, teile: ['mitte'], hoch: 0.028, dom: 0.002, fuge: 0.022, farben: ['#c9c2d2', '#d6cfdc', '#bab3c8', '#cfc6cc'], mitte: ['#8f86b8', '#9b91c4'], bett: [0.7, 0.62, 1], glut: [0.42, 0.2, 0.95], rand: { art: 'quader', schritt: 0.37, anteil: 1, hoch: 0.055, farben: ['#a79fc0', '#b4acca'], kristall: 5 } },
  kueste: { art: 'dielen', mass: 0.178, lang: 0.62, hoch: 0.04, dom: 0, fuge: 0.014, holz: true, farben: ['#c0a67c', '#cdb48a', '#b0966c', '#c6ab84', '#d6c098'], bett: [0.5, 0.45, 0.36], rand: { art: 'balken', schritt: 0.62, anteil: 1, hoch: 0.07, farben: ['#8e7450', '#9a7f58'], pfosten: 3 } },
};
// Grenzlande: eigene Straßen auf den Bauarten der alten. Hinter MACHART eingehängt wie die Landschaften.
const neu = (wie, q, rand = {}) => ({ ...MACHART[wie], ...q, rand: { ...MACHART[wie].rand, ...rand } });
Object.setPrototypeOf(MACHART, {
  honig: neu('glut', { mass: 0.3, farben: ['#e0a83a', '#ecba54', '#cf942c', '#f0c872', '#d8a040'], bett: [0.62, 0.44, 0.18], glut: [0.5, 0.26, 0.03] }, { art: 'quader', schritt: 0.31, anteil: 1, hoch: 0.055, farben: ['#8a5a2c', '#9c6a38', '#7a4c22'] }),
  zeche: neu('moor', { mass: 0.17, farben: ['#7a6a58', '#8a7864', '#6a5c4c', '#94826c'], bett: [0.34, 0.42, 0.46] }, { art: 'balken', schritt: 0.62, anteil: 1, hoch: 0.06, farben: ['#8a98a4', '#74828e'], pfosten: 99 }),
  tusche: neu('duene', { farben: ['#e8e2d4', '#f2ede0', '#dcd4c4', '#ece6d8'], bett: [0.3, 0.3, 0.34] }, { farben: ['#2a2c34', '#3a3c46', '#20222a'], anteil: 1 }),
  brennofen: neu('herbst', { mass: 0.24, farben: ['#c07850', '#cf8a60', '#b06a44', '#d89a70'], bett: [0.5, 0.32, 0.26] }, { farben: ['#7a4030', '#8c4c38', '#6a3626'] }),
  himmel: neu('kueste', { farben: ['#e8e2d6', '#f4efe6', '#dad4c8', '#efe8da'], bett: [0.72, 0.8, 0.9] }, { farben: ['#c8a45a', '#d8b46a'] }),
  moos: neu('klamm', { farben: ['#6e8a78', '#7c9a84', '#5e7a6c', '#8aa890', '#6a8478'], bett: [0.32, 0.62, 0.42], glut: [0.02, 0.32, 0.2] }, { farben: ['#4c6c58', '#5a7c64'] }),
  polar: neu('frost', { mass: 0.4, farben: ['#5c6a7c', '#6a788a', '#505e70', '#748294'], bett: [0.7, 0.8, 0.95] }, { art: 'quader', schritt: 0.36, anteil: 0.8, hoch: 0.06, farben: ['#8a6a4c', '#9a7858', '#6c7888'] }),
  glas: neu('sterne', { farben: ['#a8dcec', '#c0ecf4', '#94cce4', '#d8f4f8'], mitte: ['#e4a8d8', '#f0c0e4'], bett: [0.6, 0.8, 1.2], glut: [0.12, 0.5, 0.9] }, { farben: ['#7aa4d8', '#8cb8e8'] }),
  basar: neu('duene', { mass: 0.32, farben: ['#d49a68', '#e0ac7a', '#c48858', '#e8be90'], bett: [0.7, 0.5, 0.4] }, { farben: ['#3a7c84', '#4a9098', '#c8a048'], anteil: 1 }),
  kap: neu('wald', { mass: 0.3, farben: ['#7c8894', '#8c98a4', '#6c7884', '#98a4ae'], bett: [0.44, 0.52, 0.6] }, { farben: ['#4c5864', '#5c6874', '#3e4a56'], anteil: 0.95 }),
});

/** Fester Zufall je Stelle: derselbe Stein sieht nach jedem Umbau gleich aus. */
const wurf = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

/** Rundet die Ecken eines Wegs aus Feldmitten ab. Die Figuren laufen weiter von Mitte zu Mitte, der Belag weicht höchstens ein Achtel Feld davon ab. */
export function gerundet(punkte, weit = 0.34, n = 4) {
  const p = punkte.filter((q, i) => !i || q[0] !== punkte[i - 1][0] || q[1] !== punkte[i - 1][1]); if (p.length < 3) return p;
  const aus = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1e-6) { aus.push(b); continue; }
    const u = Math.min(weit, la * 0.48) / la, v = Math.min(weit, lc * 0.48) / lc, s = [b[0] + (a[0] - b[0]) * u, b[1] + (a[1] - b[1]) * u], e = [b[0] + (c[0] - b[0]) * v, b[1] + (c[1] - b[1]) * v];
    for (let k = 0; k <= n; k++) { const t = k / n, w = 1 - t; aus.push([w * w * s[0] + 2 * w * t * b[0] + t * t * e[0], w * w * s[1] + 2 * w * t * b[1] + t * t * e[1]]); }
  }
  aus.push(p.at(-1)); return aus;
}

/** Wegmitte als dichte Punktreihe, nach Feldern sortiert. So kostet die Frage „wie weit ist der Weg?“ überall gleich viel. */
class Mitte {
  constructor(linien) {
    this.linien = linien.map((l) => { let s = 0; return l.map((p, i) => { if (i) s += Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]); return [p[0], p[1], s]; }); }); this.kasten = new Map();
    this.linien.forEach((l, nr) => { for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], n = Math.max(1, Math.ceil((b[2] - a[2]) / 0.08)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, w = Math.floor(x) * 1024 + Math.floor(y); let f = this.kasten.get(w); if (!f) this.kasten.set(w, f = []); f.push(x, y, a[2] + (b[2] - a[2]) * t + nr * 1e4); } } });
  }
  /** Abstand zur nächsten Wegmitte. Mit `ab` zählt nur, was an dieser Stelle schon gebaut ist: frühere Schleifen und andere Wege. */
  weit(x, y, ab = null) {
    let d = 81; const X = Math.floor(x), Y = Math.floor(y), i0 = x - X < 0.5 ? X - 1 : X, j0 = y - Y < 0.5 ? Y - 1 : Y; // ein halbes Feld weit reicht, mehr fragt niemand
    for (let j = j0; j <= j0 + 1; j++) for (let i = i0; i <= i0 + 1; i++) { const f = this.kasten.get(i * 1024 + j); if (f) for (let k = 0; k < f.length; k += 3) { const u = f[k] - x, v = f[k + 1] - y, q = u * u + v * v; if (q < d && (ab === null || ab - f[k + 2] > Math.sqrt(q) * 1.6 + 0.2)) d = q; } }
    return Math.sqrt(d);
  }
  lang(nr) { return this.linien[nr].at(-1)[2]; }
  /** Ort und Richtung nach s Feldern. */
  bei(nr, s) { const l = this.linien[nr]; let a = 1, b = l.length - 1; while (a < b) { const m = (a + b) >> 1; if (l[m][2] < s) a = m + 1; else b = m; } const [p, q] = [l[a - 1], l[a]], n = q[2] - p[2] || 1, t = (s - p[2]) / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / n, (q[1] - p[1]) / n]; }
}

const farbzahl = new Map(), farbe = (f) => { let q = farbzahl.get(f); if (!q) farbzahl.set(f, q = new T.Color(f).toArray()); return q; };
/** Sammelt Steine als Dreiecke. */
class Haufen {
  constructor() { this.ort = []; this.senk = []; this.ton = []; this.uv = []; this.ecken = []; }
  punkt(x, y, z, a, b, c, f, h, u, v) { this.ort.push(x, y, z); this.senk.push(a, b, c); this.ton.push(f[0] * h, f[1] * h, f[2] * h); this.uv.push(u, v); return this.ort.length / 3 - 1; }
  /** Ein Stein über dem Vieleck p (von oben gesehen gegen den Uhrzeiger, x und z). Oben eine Fase, unten dunkel. `spitz` zieht die Oberseite zusammen, `kipp` neigt sie. `laengs` ist die Richtung der Holzmaserung. */
  stein(p, { unten = -0.012, hoch, fase = 0.022, dom = 0, ton, hell = 1, spitz = 0, kipp = [0, 0], laengs = null, saat = 0 }) {
    const n = p.length; let mx = 0, mz = 0; for (const [x, z] of p) { mx += x / n; mz += z / n; }
    const uv = laengs ? (x, z) => { const a = x - mx, b = z - mz; return [(a * laengs[0] + b * laengs[1]) * 0.35 + saat * 7.3, (a * laengs[1] - b * laengs[0]) * 3.2 + saat * 3.1]; } : (x, z) => [x * 0.9 + saat * 3.7, z * 0.9 + saat * 1.9], f = farbe(ton), rand = [], aussen = [];
    const y = (x, z) => hoch + (x - mx) * kipp[0] + (z - mz) * kipp[1];
    for (let i = 0; i < n; i++) {
      const [x, z] = p[i], l = Math.hypot(x - mx, z - mz) || 1, k = Math.max(0.1, 1 - fase / l) * (1 - spitz), ix = mx + (x - mx) * k, iz = mz + (z - mz) * k, ax = (x - mx) / l, az = (z - mz) / l, [u, v] = uv(ix, iz), w = dom ? Math.min(0.6, dom * 9 / l * 0.6) : 0, r = 1 / Math.hypot(1, w);
      rand.push(this.punkt(ix, y(ix, iz) - dom, iz, ax * w * r, r, az * w * r, f, hell, u, v));
      aussen.push(this.punkt(ix, y(ix, iz) - dom, iz, ax * 0.7, 0.71, az * 0.7, f, hell * 1.12, u, v), this.punkt(x, unten, z, ax * 0.9, 0.43, az * 0.9, f, hell * 0.42, u, v));
    }
    if (dom || n > 4) { const [u, v] = uv(mx, mz), m = this.punkt(mx, hoch, mz, -kipp[0], 1, -kipp[1], f, hell * 1.04, u, v); for (let i = 0; i < n; i++) this.ecken.push(m, rand[(i + 1) % n], rand[i]); } else this.ecken.push(rand[0], rand[2], rand[1], rand[0], rand[3], rand[2]);
    for (let i = 0; i < n; i++) { const a = aussen[i * 2], b = aussen[i * 2 + 1], j = (i + 1) % n, c = aussen[j * 2], d = aussen[j * 2 + 1]; this.ecken.push(a, c, b, b, c, d); }
  }
}

/** Zellen eines unregelmäßigen Pflasters: je Gitterpunkt das Vieleck aller Orte, die ihm am nächsten liegen. */
const zellen = new Map();
function zelle(i, j, mass, wild, kurz) {
  const k = (i * 4096 + j) * 1000 + Math.round(mass * 1000); let q = zellen.get(k); if (q) return q;
  const hoch = mass * 0.866, mitte = (a, b) => [(a + (b & 1) * 0.5 + (wurf(a, b, 1) - 0.5) * wild) * mass, (b + (wurf(a, b, 2) - 0.5) * wild) * hoch], [x, z] = mitte(i, j);
  let p = [[x - mass, z - mass], [x + mass, z - mass], [x + mass, z + mass], [x - mass, z + mass]];
  for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) { if (a === i && b === j) continue; const [u, v] = mitte(a, b), nx = u - x, nz = v - z, w = (u * u + v * v - x * x - z * z) / 2, aus = []; for (let e = 0; e < p.length; e++) { const s = p[e], t = p[(e + 1) % p.length], ds = s[0] * nx + s[1] * nz - w, dt = t[0] * nx + t[1] * nz - w; if (ds <= 0) aus.push(s); if (ds * dt < 0) { const f = ds / (ds - dt); aus.push([s[0] + (t[0] - s[0]) * f, s[1] + (t[1] - s[1]) * f]); } } p = aus; }
  p = p.filter((s, e) => Math.hypot(s[0] - p[(e + 1) % p.length][0], s[1] - p[(e + 1) % p.length][1]) > mass * kurz); if (zellen.size > 9000) zellen.clear(); zellen.set(k, q = { x, z, p }); return q;
}
/** Zieht ein Vieleck um die halbe Fuge zusammen. `rund` schneidet dazu die Ecken ab. */
function enger(p, x, z, fuge, rund) {
  let q = p.map(([a, b]) => { const l = Math.hypot(a - x, b - z) || 1, f = Math.max(0.3, 1 - fuge * 0.6 / l); return [x + (a - x) * f, z + (b - z) * f]; });
  if (rund) q = q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [[a[0] * 0.76 + b[0] * 0.24, a[1] * 0.76 + b[1] * 0.24], [a[0] * 0.24 + b[0] * 0.76, a[1] * 0.24 + b[1] * 0.76]]; });
  return q;
}

/** Baut alle Steine eines Wegs. `linien`: Reihen von Punkten in Feldern, Feldmitte = ganze Zahl + 0,5. */
export function baueWeg(linien, m, grob = false) {
  const h = new Haufen(), mitte = new Mitte(linien), ton = (l, a, b, c) => l[Math.floor(wurf(a, b, c) * l.length)], hell = (a, b) => 0.9 + wurf(a, b, 8) * 0.2, fase = m.holz ? 0.012 : 0.024;
  if (m.art === 'bruch' || m.art === 'wabe') {
    const rund = m.rund, mass = m.mass * (grob ? 1.12 : 1), wild = m.art === 'wabe' ? 0.26 : 0.62, da = new Set(), weit = BREIT + 0.03;
    for (const f of mitte.kasten.values()) for (let k = 0; k < f.length; k += 3) { const j0 = Math.round(f[k + 1] / (mass * 0.866)), r = Math.ceil(weit / mass) + 1; for (let j = j0 - r; j <= j0 + r; j++) { const i0 = Math.round(f[k] / mass - (j & 1) * 0.5); for (let i = i0 - r; i <= i0 + r; i++) da.add(i * 65536 + j + 32768); } }
    for (const nr of da) {
      const i = Math.floor(nr / 65536), j = nr - i * 65536 - 32768, c = zelle(i, j, mass, wild, m.art === 'wabe' ? 0.02 : rund ? 0.28 : 0.12), d = mitte.weit(c.x, c.z); if (d > weit - mass * 0.22) continue;
      const rand = Math.min(1, Math.max(0, (d - 0.2) / 0.2)); // zur Mitte hin ausgetreten, am Rand etwas höher und dunkler
      h.stein(enger(c.p, c.x, c.z, m.fuge, rund), { hoch: m.hoch * (0.8 + wurf(i, j, 3) * 0.35 + rand * 0.2) + m.dom, dom: m.dom, fase, ton: ton(m.farben, i, j, 4), hell: hell(i, j) * (1.04 - rand * 0.1), kipp: [(wurf(i, j, 5) - 0.5) * 0.07, (wurf(i, j, 6) - 0.5) * 0.07], saat: wurf(i, j, 7) });
    }
  } else mitte.linien.forEach((_, nr) => {
    const lang = mitte.lang(nr), ort = (s, t) => { const [x, y, a, b] = mitte.bei(nr, Math.min(lang, Math.max(0, s))); return [x - b * t, y + a * t]; };
    /** Ein Stück zwischen zwei Längen und zwei Seiten, sofern dort nicht schon eine frühere Schleife liegt. */
    const lege = (s0, s1, t0, t1, k, i, mehr) => {
      const [x, y, a, b] = mitte.bei(nr, Math.min(lang, (s0 + s1) / 2)), t = (t0 + t1) / 2; if (mitte.weit(x - b * t, y + a * t, (s0 + s1) / 2 + nr * 1e4) < BREIT) return;
      const g = m.fuge / 2; h.stein([ort(s0 + g, t0 + g), ort(s1 - g, t0 + g), ort(s1 - g, t1 - g), ort(s0 + g, t1 - g)], { hoch: m.hoch * (0.85 + wurf(k, i, 3) * 0.3) + m.dom, dom: m.dom, fase, ton: ton(m.farben, k, i, 4), hell: hell(k, i), kipp: [(wurf(k, i, 5) - 0.5) * 0.05, (wurf(k, i, 6) - 0.5) * 0.05], saat: wurf(k, i, 7), ...mehr(a, b) });
    };
    if (m.art === 'dielen') {
      const n = Math.round(BREIT * 2 / m.mass), w = BREIT * 2 / n;
      for (let i = 0; i < n; i++) for (let s = -(i % 2) * m.lang / 2, k = 0; s < lang; k++, s += m.lang) if (s + m.lang > 0.05) lege(Math.max(0, s), Math.min(lang, s + m.lang), -BREIT + i * w, -BREIT + (i + 1) * w, k + nr * 997, i, (a, b) => ({ laengs: [a, b] }));
    } else for (let s = 0, k = nr * 997; s < lang; k++) {
      const tief = m.mass * (0.88 + wurf(k, 0, 9) * 0.24), e = Math.min(lang, s + tief);
      if (m.art === 'bohlen') { const l = BREIT + 0.02 + wurf(k, 1, 2) * 0.07, r = BREIT + 0.02 + wurf(k, 2, 2) * 0.07; lege(s, e, -l, r, k, 0, (a, b) => ({ laengs: [-b, a], kipp: [(wurf(k, 0, 5) - 0.5) * 0.03, (wurf(k, 0, 6) - 0.5) * 0.03] })); } else {
        const wahl = m.teile[Math.floor(wurf(k, 3, 1) * m.teile.length)]; let schnitt;
        if (wahl === 'mitte') schnitt = [-1, -0.42, 0.42, 1]; else { const v = (k % 2 ? 0.5 : 0) / wahl; schnitt = [-1]; for (let i = 1; i < wahl; i++) schnitt.push(-1 + 2 * (i / wahl + (wurf(k, i, 6) - 0.5) * 0.3 / wahl + (v - 0.25 / wahl) * 0.8)); schnitt.push(1); }
        for (let i = 1; i < schnitt.length; i++) lege(s, e, schnitt[i - 1] * BREIT, schnitt[i] * BREIT, k, i, () => (wahl === 'mitte' && i === 2 ? { ton: ton(m.mitte, k, i, 4), hoch: m.hoch * 1.1 } : {}));
      }
      s = e;
    }
  });
  // Rand: liegt nur dort, wo kein anderer Teil des Wegs vorbeiführt
  const r = m.rand;
  mitte.linien.forEach((_, nr) => { const lang = mitte.lang(nr);
    for (const seite of [-1, 1]) for (let s = r.schritt / 2, k = nr * 997; s < lang; s += r.schritt, k++) {
      const z = (c) => wurf(k, seite * 7 + 20, c); if (z(1) > r.anteil) continue; const [x, y, a, b] = mitte.bei(nr, s), t = seite * RAND, px = x - b * t, py = y + a * t; if (mitte.weit(px, py) < RAND - 0.045) continue;
      const f = ton(r.farben, k, seite + 20, 4), dreh = (u, v) => [px + a * u - b * v, py + b * u + a * v], q = { ton: f, hell: hell(k, seite + 20), saat: z(7) };
      const kasten = (l, w) => [dreh(-l, -w), dreh(l, -w), dreh(l, w), dreh(-l, w)], klumpen = (gr, n, unruhe) => Array.from({ length: n }, (_, i) => { const w = (i + (wurf(k * 31 + i, seite, 11) - 0.5) * unruhe) / n * Math.PI * 2, l = gr * (0.8 + wurf(k * 31 + i, seite, 12) * 0.4); return dreh(Math.cos(w) * l * 1.15, Math.sin(w) * l * 0.85); });
      if (r.art === 'stein') h.stein(klumpen(r.schritt * (0.36 + z(2) * 0.16), 6, 0.6), { ...q, hoch: r.hoch * (0.65 + z(3) * 0.7), dom: 0.016, fase: 0.03 });
      else if (r.art === 'wehe') h.stein(klumpen(r.schritt * (0.58 + z(2) * 0.3), 7, 0.4), { ...q, hoch: r.hoch * (0.45 + z(3) * 0.75), dom: 0.03, fase: 0.05 });
      else if (r.art === 'splitter') h.stein(klumpen(r.schritt * (0.34 + z(2) * 0.18), 5, 0.7), { ...q, hoch: r.hoch * (0.35 + z(3) ** 2 * 1.1), fase: 0.01, spitz: 0.45, kipp: [(z(5) - 0.5) * 0.7, (z(6) - 0.5) * 0.7] });
      else if (r.art === 'quader') { const lose = r.anteil < 1 ? 0.22 : 0.02, w = (z(5) - 0.5) * lose, c = Math.cos(w), d = Math.sin(w), l = r.schritt / 2 - 0.012, e = 0.042; h.stein([[-l, -e], [l, -e], [l, e], [-l, e]].map(([u, v]) => dreh(u * c - v * d, u * d + v * c)), { ...q, hoch: r.hoch * (0.85 + z(3) * 0.3), dom: 0, fase: 0.016 }); if (r.kristall && k % r.kristall === 2) h.stein(klumpen(0.045, 5, 0.3), { ...q, hell: 3.4, ton: '#8a5cff', unten: r.hoch * 0.8, hoch: r.hoch + 0.15, fase: 0.004, spitz: 0.75 }); }
      else if (r.art === 'balken') { h.stein(kasten(r.schritt / 2 - 0.004, 0.034), { ...q, hoch: r.hoch, fase: 0.012, laengs: [a, b] }); if (k % r.pfosten === 1) pfosten(0.2); }
      else pfosten(r.hoch * (0.8 + z(3) * 0.5));
      function pfosten(hoch) { h.stein(Array.from({ length: 6 }, (_, i) => dreh(Math.cos(i * Math.PI / 3) * 0.058, Math.sin(i * Math.PI / 3) * 0.058)), { ...q, hoch, fase: 0.01, hell: q.hell * 0.95, kipp: [(z(5) - 0.5) * 0.3, (z(6) - 0.5) * 0.3] }); }
    } });
  return h;
}

/** Der sichtbare Weg einer Karte. */
export class Weg3D {
  constructor(m, { fels, licht, nacht, tore, zeit, b, h, rand, grob }) {
    this.m = m; this.grob = grob; this.b = b; this.h = h; let mittel = 0.3;
    try { const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d'); g.drawImage(fels.image, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let s = 0; for (let i = 1; i < d.length; i += 4) s += (d[i] / 255) ** 2.2 / 64; mittel = Math.max(0.03, s); } catch { /* ohne Bild bleibt der Schätzwert */ }
    const stoff = this.stoff = new T.MeshLambertMaterial({ vertexColors: true });
    stoff.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tFels: { value: fels }, tLicht: { value: licht }, uNacht: nacht, uTore: tore, uZeit: zeit });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 maser; varying vec3 vOrt; varying vec2 vMaser;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position; vMaser = maser;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt; varying vec2 vMaser; uniform sampler2D tFels, tLicht; uniform vec3 uNacht; uniform vec2 uTore; uniform float uZeit;').replace('#include <color_fragment>', `
        vec3 c = vColor.rgb*mix(1., clamp(texture2D(tFels, vMaser).g/${mittel.toFixed(4)}, .35, 1.9), ${m.holz ? '.6' : '.42'});
        float wolke = sin(vOrt.x*.31 + uZeit*.11 + sin(vOrt.z*.23)*1.7)*sin(vOrt.z*.37 - uZeit*.07 + sin(vOrt.x*.19)*1.9); c *= 1. - .2*smoothstep(.15, .75, wolke);
        vec4 licht = texture2D(tLicht, (vec2(vOrt.x + ${(b / 2 + rand).toFixed(1)}, ${(h / 2 + rand).toFixed(1)} - vOrt.z))/vec2(${(b + rand * 2).toFixed(1)}, ${(h + rand * 2).toFixed(1)})); float korn = .75 + .4*smoothstep(.01, .05, vOrt.y);
        float kuehl = licht.g*licht.g*uTore.x + licht.b*licht.b*uTore.y; c = mix(c, dot(c, vec3(.33))*vec3(.74, .72, 1.3), min(.7, kuehl*.7)); totalEmissiveRadiance += c*vec3(.42, .22, .95)*kuehl*korn*.55;
        float warm = licht.r*licht.r*uNacht.x + smoothstep(1. - uNacht.y - .26, 1. - uNacht.y + .2, licht.r)*smoothstep(.1, .5, licht.r)*uNacht.z; totalEmissiveRadiance += (c + .03)*vec3(1.55, .74, .2)*warm*korn;
        diffuseColor.rgb *= c;`);
    };
    stoff.customProgramCacheKey = () => `weg ${m.holz ? 'holz' : 'stein'} ${mittel.toFixed(4)} ${b} ${h}`;
    this.netz = new T.Mesh(new T.BufferGeometry(), stoff); this.netz.receiveShadow = true; this.netz.visible = false;
  }
  /** linien in Feldern ab der linken oberen Ecke der Karte. */
  zeichne(linien, hoehe = null) {
    const h = baueWeg(linien, this.m, this.grob), g = new T.BufferGeometry(), ort = new Float32Array(h.ort), x0 = this.b / 2, z0 = this.h / 2; for (let i = 0; i < ort.length; i += 3) { ort[i] -= x0; ort[i + 2] -= z0; if (hoehe) ort[i + 1] += hoehe(ort[i], ort[i + 2]); }
    for (const [name, a, n] of [['position', ort, 3], ['normal', new Float32Array(h.senk), 3], ['color', new Float32Array(h.ton), 3], ['maser', new Float32Array(h.uv), 2]]) g.setAttribute(name, new T.BufferAttribute(a, n));
    g.setIndex(h.ecken); g.computeBoundingSphere(); this.netz.geometry.dispose(); this.netz.geometry = g; this.netz.visible = true;
  }
}
