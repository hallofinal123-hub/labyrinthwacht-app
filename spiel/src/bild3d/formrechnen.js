// Packt Helden, Gegner, Türme und Landschaften aus und rechnet die Senkrechten der Helden. Ohne three.js, damit es auch im Arbeiter neben dem Spiel läuft.
import { roh } from '../roh.js';
import { liesNetz } from './netzcode.js';

export const entpacke = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/** Macht aus gepackten Unterschieden wieder Zahlen, `spalten` Reihen hintereinander. Jede Zahl steckt in drei Bytes, erst alle niedrigen. */
export function entfalte(b, spalten) {
  const n = b.length / 3, lang = n / spalten, aus = new Int32Array(n);
  for (let s = 0, i = 0; s < spalten; s++) for (let k = 0, wert = 0; k < lang; k++, i++) { const q = b[i] | b[i + n] << 8 | b[i + 2 * n] << 16; wert += (q >>> 1) ^ -(q & 1); aus[i] = wert; }
  return aus;
}

const HELD = [0, 0, 0, 0, 0];
/** Werte und Ecken einer Fassung, aus dem Zug-Format (`netz`) oder aus den älteren Unterschieden (`werte` und `ecken`), wie sie die Werkzeuge aus Blender schreiben. */
export const liesFassung = async (q) => q.netz ? liesNetz(await entpacke(roh(q.netz)), q.stuecke.map((x) => x[1] / 3), HELD) : { werte: entfalte(await entpacke(roh(q.werte)), 5), ecken: entfalte(await entpacke(roh(q.ecken)), 1), punkte: q.punkte };

/** Je Punkt die gemittelte Senkrechte aller Flächen, die sich dort treffen, gewichtet nach ihrem Winkel. */
function senkrechte(ort, ecken) {
  const n = ort.length / 3, summe = new Float32Array(n * 3), erster = new Map(), zu = new Int32Array(n), L = (x, y, z) => Math.sqrt(x * x + y * y + z * z) || 1;
  for (let i = 0; i < n; i++) { const k = (ort[i * 3] + 8192) * 268435456 + (ort[i * 3 + 1] + 8192) * 16384 + ort[i * 3 + 2] + 8192, q = erster.get(k); if (q === undefined) erster.set(k, i); zu[i] = q ?? i; }
  for (let i = 0; i < ecken.length; i += 3) {
    const a = ecken[i] * 3, b = ecken[i + 1] * 3, c = ecken[i + 2] * 3, ux = ort[b] - ort[a], uy = ort[b + 1] - ort[a + 1], uz = ort[b + 2] - ort[a + 2], vx = ort[c] - ort[a], vy = ort[c + 1] - ort[a + 1], vz = ort[c + 2] - ort[a + 2], wx = ort[c] - ort[b], wy = ort[c + 1] - ort[b + 1], wz = ort[c + 2] - ort[b + 2];
    const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx, l = L(fx, fy, fz), lu = L(ux, uy, uz), lv = L(vx, vy, vz), lw = L(wx, wy, wz), winkel = (d) => Math.acos(d > 1 ? 1 : d < -1 ? -1 : d);
    for (const [k, w] of [[a, winkel((ux * vx + uy * vy + uz * vz) / (lu * lv))], [b, winkel(-(ux * wx + uy * wy + uz * wz) / (lu * lw))], [c, winkel((vx * wx + vy * wy + vz * wz) / (lv * lw))]]) { const z = zu[k / 3] * 3; summe[z] += fx / l * w; summe[z + 1] += fy / l * w; summe[z + 2] += fz / l * w; }
  }
  return (i) => { const z = zu[i] * 3, l = Math.hypot(summe[z], summe[z + 1], summe[z + 2]) || 1; return [summe[z] / l, summe[z + 1] / l, summe[z + 2] / l]; };
}

/** Eine Fassung (voll oder grob) als Formen je bewegliches Teil. `werte`: x, y, z, u, v je Punkt, `ecken`: drei Punkte je Dreieck. */
export function formfelder({ stuecke, punkte }, werte, ecken, mass) {
  const ort = new Int32Array(punkte * 3); for (let i = 0; i < punkte; i++) for (let d = 0; d < 3; d++) ort[i * 3 + d] = werte[d * punkte + i];
  const s = senkrechte(ort, ecken), aus = {}; let ab = 0;
  for (const [name, n] of stuecke) {
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = ecken[ab + i]; for (let d = 0; d < 3; d++) p[i * 3 + d] = ort[k * 3 + d] * mass; q.set(s(k), i * 3); uv[i * 2] = werte[3 * punkte + k] / 4095; uv[i * 2 + 1] = werte[4 * punkte + k] / 4095; }
    aus[name] = { position: p, normal: q, uv }; ab += n;
  }
  return aus;
}

const bild = (b64, mehr) => createImageBitmap(new Blob([roh(b64)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...mehr });
/** Aus dem Text einer Datei daten/modelle/<held>.json alles, was danach nur noch zur Grafikkarte muss. */
export async function rechneModell(text) {
  const d = JSON.parse(text), fassung = async (q) => { const f = await liesFassung(q); return formfelder({ stuecke: q.stuecke, punkte: f.punkte }, f.werte, f.ecken, d.mass); };
  const [voll, grob, farbe, normal, glanz] = await Promise.all([fassung(d.voll), fassung(d.grob), bild(d.farbe), d.normal ? bild(d.normal) : null, d.glanz ? bild(d.glanz) : null]); return { voll, grob, farbe, normal, glanz, orte: d.orte, gelenke: d.gelenke };
}

/** Spalten der Türme und Landschaften: Ort, Senkrechte, Bildlage, Farbe. Senkrechte und Farbe setzen kein Dreieck fort, da ist die Mitte der Nachbarn der bessere Tipp. */
export const SPALTEN = [0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2];
const dreiecke = (d) => Object.values(d.formen).map((x) => x[1]);
/** Die 16 Werkstoffe und alle Turmformen hintereinander, aus daten/tuerme3d.json. */
async function rechneTuerme(text) { const d = JSON.parse(text), [farbe, haut, b] = await Promise.all([bild(d.bild), bild(d.haut), entpacke(roh(d.netz))]); return { verzeichnis: d.formen, netz: liesNetz(b, dreiecke(d), SPALTEN), farbe, haut }; }
async function rechneGegner(text, klein) {
  const d = JSON.parse(text); d.bild = await bild(d.bild, klein ? { resizeWidth: d.breit / 2, resizeHeight: d.hoch / 2, resizeQuality: 'high' } : {});
  for (const f of Object.values(d.figuren)) for (const w of ['voll', 'grob']) f[w] = { stuecke: f[w].stuecke, ...await liesFassung(f[w]) }; return d;
}
/** Formen einer Landschaft als fertige Felder für die Grafikkarte. */
export function landfelder(verzeichnis, netz) {
  const aus = {}; let p = 0, e = 0;
  for (const [name, [punkte, zahl]] of Object.entries(verzeichnis)) {
    const f = aus[name] = {}; let spalte = 0; for (const [feld, Art, k, teiler] of [['position', Float32Array, 3, 8000], ['normal', Int8Array, 3, 1], ['uv', Uint16Array, 2, 1], ['color', Uint8Array, 3, 1]]) { const w = f[feld] = new Art(punkte * k); for (let c = 0; c < k; c++, spalte++) for (let i = 0, o = spalte * netz.punkte + p; i < punkte; i++) w[i * k + c] = netz.werte[o + i] / teiler; }
    const ecken = f.ecken = new Uint16Array(zahl * 3); for (let i = 0; i < zahl * 3; i++) ecken[i] = netz.ecken[e++] - p; p += punkte;
  }
  return aus;
}
async function rechneLand(text) {
  const d = JSON.parse(text), arten = ['gras', 'erde', 'fels', 'pflaster'], [b, bogen, ...boden] = await Promise.all([entpacke(roh(d.netz)), bild(d.bogen), ...arten.map((n) => bild(d.boden[n]))]);
  return { formen: landfelder(d.formen, liesNetz(b, dreiecke(d), SPALTEN)), bogen, boden: Object.fromEntries(arten.map((n, i) => [n, boden[i]])), leucht: d.leucht, mittel: d.mittel };
}
export const AUSPACKER = { modell: rechneModell, tuerme: rechneTuerme, gegner: rechneGegner, land: rechneLand };
/** Alles, was davon ohne Kopie zurückgehen kann. */
export function tragbar(x, da = new Set()) { if (ArrayBuffer.isView(x)) da.add(x.buffer); else if (typeof ImageBitmap !== 'undefined' && x instanceof ImageBitmap) da.add(x); else if (x && typeof x === 'object') for (const q of Object.values(x)) tragbar(q, da); return [...da]; }
