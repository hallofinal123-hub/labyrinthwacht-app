// Karten mit wechselnden Wegen: Aus einer Karte und einer Zahl entsteht immer derselbe Eingang, Ausgang, Weg und Fels.
// weg fehlt = Aufbau von früher, 0 = fester Weg mit den neuen Blickfängen, ab 1 = gewürfelt.
import { Feld } from './feld.js';

const wuerfel = (saat) => { let z = (Math.imul(saat, 48271) ^ 0x2f6e2b1) >>> 0; return () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ (z >>> 15), z | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const neueSaat = () => 1 + Math.floor(Math.random() * 999999);
/** Kacheln eines großen Blickfangs. */
export const kacheln = (q) => Array.from({ length: q.b * q.h }, (_, i) => [q.x + i % q.b, q.y + Math.floor(i / q.b)]);

/** Muster in Anteilen des Felds: [quer, längs] von 0 bis 1. Eingang und Ausgang kommen dazu. */
const MUSTER = {
  Zickzack: (z) => { const n = 3 + Math.floor(z() * 3), v = z() < 0.5; return Array.from({ length: n }, (_, i) => [(i % 2 === 0) === v ? 0 : 1, (i + 0.7) / (n + 0.3)]); },
  Spalten: () => [[0, 0.95], [0.5, 0.08], [1, 0.95]],
  Schnecke: () => [[1, 0.05], [1, 0.95], [0, 0.95], [0, 0.3], [0.62, 0.32], [0.55, 0.66]],
  Bogen: () => [[0, 0.32], [0.95, 0.68]],
  Haken: () => [[0.9, 0.12], [0.85, 0.6], [0.1, 0.55]],
  Kreuz: () => [[0, 0.08], [1, 0.92], [1, 0.12], [0, 0.88]],
  Acht: () => [[1, 0.22], [0, 0.5], [0.5, 0.95], [1, 0.55], [0, 0.2]],
  Ring: () => [[0, 0.45], [0.5, 0.95], [1, 0.45], [0.5, 0.1], [0.45, 0.55]],
  Treppe: () => [[1, 0.05], [0.62, 0.34], [0.05, 0.3], [0.1, 0.62], [0.9, 0.6], [0.8, 0.95]],
};
export const MUSTERNAMEN = Object.keys(MUSTER);

const gemerkt = new Map();
/** Karte für ein Spiel. Gewürfelte Karten werden gemerkt, weil Vorschau und Spiel dieselbe brauchen. */
export function karteFuer(karten, id, weg) {
  const k = karten[id]; if (weg === undefined || weg === null) { const { blickfang, ...alt } = k; return alt; } if (!weg) return k;
  const name = `${id} ${weg}`; let q = gemerkt.get(name); if (!q) { if (gemerkt.size > 30) gemerkt.clear(); gemerkt.set(name, q = wuerfleKarte(k, weg)); } return q;
}

export function wuerfleKarte(k, saat) {
  const z = wuerfel(saat), fest = new Feld(k), soll = fest.laenge(), B = k.breite, H = k.hoehe, damm = dammreihe(k), von = 2, namen = [...MUSTERNAMEN].sort(() => z() - 0.5);
  for (let versuch = 0; versuch < 260; versuch++) {
    const spiegel = z() < 0.5, kipp = z() < 0.35, name = namen[Math.floor(versuch / 24) % namen.length], quer = B - 1 - 2 * von, laengs = H - 1 - 2 * von;
    const start = tor(z, B, H, true), ziel = tor(z, B, H, false), start2 = k.start2 ? tor(z, B, H, true) : null;
    const punkte = MUSTER[name](z).map(([a, b]) => [von + (spiegel ? 1 - a : a) * quer + (z() - 0.5) * 3, von + (kipp ? 1 - b : b) * laengs + (z() - 0.5) * 3]).map(([x, y]) => [klemme(Math.round(x), 1, B - 2), klemme(Math.round(y), 2, H - 3)]);
    if (damm !== null) for (const p of punkte) if (Math.abs(p[1] - damm) < 2) p[1] = damm + (p[1] < damm ? -2 : 2);
    const alle = [start, ...(start2 ? [start2] : []), ...punkte, ziel]; if (alle.some((p, i) => alle.some((q, j) => j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 4))) continue;
    const mitte = k.held ?? [B >> 1, H >> 1], karte = { ...k, start, start2: start2 ?? undefined, ziel, punkte, muster: name, felsen: [], blickfang: [] }, tabu = new Set(), sperre = ([x, y], r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) tabu.add(`${x + a},${y + b}`); };
    alle.forEach((p) => sperre(p, 1)); sperre(mitte, 1);
    if (damm !== null) { const l = 2 + Math.floor(z() * (B / 2 - 4)), r = Math.ceil(B / 2) + 1 + Math.floor(z() * (B / 2 - 4)); for (let x = 0; x < B; x++) if (x !== l && x !== r) karte.felsen.push([x, damm]); for (let x = 0; x < B; x++) sperre([x, damm], 1); }
    for (const [art, b, h] of k.blickfang?.map((q) => [q.art, q.b, q.h]) ?? []) for (let i = 0; i < 40; i++) {
      const q = { art, b, h, x: 1 + Math.floor(z() * (B - b - 1)), y: 2 + Math.floor(z() * (H - h - 3)) }; if (kacheln(q).some((p) => tabu.has(String(p)))) continue; karte.blickfang.push(q); for (const p of kacheln(q)) sperre(p, 1); break;
    }
    const fels = k.felsen.length - karte.felsen.length; for (let i = 0; i < Math.max(8, fels); i++) for (let v = 0; v < 12; v++) { const p = [Math.floor(z() * B), Math.floor(z() * H)]; if (tabu.has(String(p))) continue; karte.felsen.push(p); tabu.add(String(p)); if (z() < 0.35) sperre(p, 1); break; }
    const l = new Feld(karte).laenge(); if (l >= soll * 0.92 && l <= soll * 1.45) return { ...karte, lp: +((k.lp ?? 1) * (l / soll) ** 0.9).toFixed(3) }; // längerer Weg, zähere Gegner
  }
  return gespiegelt(k); // Notnagel: die feste Karte seitenverkehrt
}
const klemme = (n, a, b) => Math.min(b, Math.max(a, n));
/** Eingänge liegen hinten oder oben an den Seiten, Ausgänge vorn oder unten an den Seiten. */
function tor(z, B, H, ein) { const q = z(), y = ein ? 3 + Math.floor(z() * H * 0.25) : H - 4 - Math.floor(z() * H * 0.25); return q < 0.56 ? [2 + Math.floor(z() * (B - 4)), ein ? 0 : H - 1] : [q < 0.78 ? 0 : B - 1, y]; }
/** Reihe eines Damms quer über das Feld, sonst null. */
export function dammreihe(k) { const n = {}; for (const [, y] of k.felsen) n[y] = (n[y] ?? 0) + 1; const y = Object.keys(n).find((q) => n[q] > k.breite * 0.7); return y === undefined ? null : +y; }
function gespiegelt(k) { const s = ([x, y]) => [k.breite - 1 - x, y]; return { ...k, start: s(k.start), start2: k.start2 && s(k.start2), ziel: s(k.ziel), held: s(k.held), punkte: k.punkte.map(s), felsen: k.felsen.map(s), blickfang: k.blickfang?.map((q) => ({ ...q, x: k.breite - q.x - q.b })) }; }
