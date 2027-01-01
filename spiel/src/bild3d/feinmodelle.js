// Fein modellierte Helden: Form, Farbbild und Oberflächenbild kommen aus daten/modelle/<held>.json statt aus dem Baukasten.
// Geladen wird ein Held erst, wenn er gebraucht wird. Fehlt die Datei, springt das alte Modell aus dem Baukasten ein.
import * as T from '../../lib/three.min.js';
import { mitGlanz } from './spiegelung.js';

const roh = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const entpacke = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/** Macht aus gepackten Unterschieden wieder Zahlen, `spalten` Reihen hintereinander. Jede Zahl steckt in drei Bytes, erst alle niedrigen. */
export function entfalte(b, spalten) {
  const n = b.length / 3, lang = n / spalten, aus = new Int32Array(n);
  for (let s = 0, i = 0; s < spalten; s++) for (let k = 0, wert = 0; k < lang; k++, i++) { const q = b[i] | b[i + n] << 8 | b[i + 2 * n] << 16; wert += (q >>> 1) ^ -(q & 1); aus[i] = wert; }
  return aus;
}

/** Je Punkt die gemittelte Senkrechte aller Flächen, die sich dort treffen, gewichtet nach ihrem Winkel. */
function senkrechte(ort, ecken) {
  const n = ort.length / 3, summe = new Float32Array(n * 3), erster = new Map(), zu = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = (ort[i * 3] + 8192) * 268435456 + (ort[i * 3 + 1] + 8192) * 16384 + ort[i * 3 + 2] + 8192, q = erster.get(k); if (q === undefined) erster.set(k, i); zu[i] = q ?? i; }
  const p = [new T.Vector3(), new T.Vector3(), new T.Vector3()], a = new T.Vector3(), b = new T.Vector3(), f = new T.Vector3();
  for (let i = 0; i < ecken.length; i += 3) {
    for (let d = 0; d < 3; d++) p[d].fromArray(ort, ecken[i + d] * 3); f.subVectors(p[1], p[0]).cross(a.subVectors(p[2], p[0])).normalize();
    for (let d = 0; d < 3; d++) { const w = a.subVectors(p[(d + 1) % 3], p[d]).angleTo(b.subVectors(p[(d + 2) % 3], p[d])) || 0, z = zu[ecken[i + d]] * 3; summe[z] += f.x * w; summe[z + 1] += f.y * w; summe[z + 2] += f.z * w; }
  }
  return (i) => { const z = zu[i] * 3, l = Math.hypot(summe[z], summe[z + 1], summe[z + 2]) || 1; return [summe[z] / l, summe[z + 1] / l, summe[z + 2] / l]; };
}

/** Eine Fassung (voll oder grob) als Formen je bewegliches Teil. `werte`: x, y, z, u, v je Punkt, `ecken`: drei Punkte je Dreieck. */
export function formen({ stuecke, punkte }, werte, ecken, mass) {
  const ort = new Int32Array(punkte * 3); for (let i = 0; i < punkte; i++) for (let d = 0; d < 3; d++) ort[i * 3 + d] = werte[d * punkte + i];
  const s = senkrechte(ort, ecken), aus = {}; let ab = 0;
  for (const [name, n] of stuecke) {
    const p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = ecken[ab + i]; for (let d = 0; d < 3; d++) p[i * 3 + d] = ort[k * 3 + d] * mass; q.set(s(k), i * 3); uv[i * 2] = werte[3 * punkte + k] / 4095; uv[i * 2 + 1] = werte[4 * punkte + k] / 4095; }
    const g = new T.BufferGeometry(); for (const [name, a, w] of [['position', p, 3], ['normal', q, 3], ['uv', uv, 2]]) g.setAttribute(name, new T.BufferAttribute(a, w)); aus[name] = g; ab += n;
  }
  return aus;
}

async function textur(b64, farbig) {
  const t = new T.Texture(await createImageBitmap(new Blob([roh(b64)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; if (farbig) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Was im Farbbild durchscheint, leuchtet: Kristalle, Runen, Augen. */
function mitGlut(m) {
  m.glutstark = { value: 1 }; const vor = m.onBeforeCompile, name = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { vor(s, r); s.uniforms.glutstark = m.glutstark; s.fragmentShader = `uniform float glutstark;\n${s.fragmentShader}`.replace('#include <map_fragment>', '#include <map_fragment>\nfloat glut = (1. - sampledDiffuseColor.a)*2.; diffuseColor.a = 1.;').replace('#include <opaque_fragment>', 'float lichtmenge = dot(outgoingLight, vec3(1.))/(dot(diffuseColor.rgb, vec3(1.)) + .001); outgoingLight += diffuseColor.rgb*.26*(1. - smoothstep(.1, .75, lichtmenge)); /* Aufhellung im Schatten, damit Gesichter lesbar bleiben */ outgoingLight += diffuseColor.rgb*glut*1.7*glutstark;\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `${name} fein`; return m;
}

export class Feinmodelle {
  /** liste: Angaben je Held aus daten/modelle/liste.json. randlicht: legt die helle Kante auf eine Oberfläche. */
  constructor(liste = {}, randlicht = (m) => m) { this.liste = liste; this.randlicht = randlicht; this.fertig = new Map(); this.laeuft = new Map(); this.stoffe = []; this.bilder = new Map(); }
  kennt(art) { return !!this.liste[art.slice(5)] && art.startsWith('held-') && this.fertig.get(art) !== null; }
  /** Fertig geladen: das Modell. Sonst undefined, und das Laden beginnt. */
  hole(art) { const q = this.fertig.get(art); if (q === undefined) this.lade(art); return q ?? undefined; }
  lade(art) {
    if (!this.kennt(art)) return Promise.resolve(); let l = this.laeuft.get(art);
    if (!l) this.laeuft.set(art, l = this.baue(art).then((m) => { this.fertig.set(art, m); }, (e) => { console.warn(`Modell ${art} fehlt, das alte springt ein`, e); this.fertig.set(art, null); }).then(() => this.beiLaden?.(art)));
    return l;
  }
  async baue(art) {
    const id = art.slice(5), a = await fetch(new URL(`../../daten/modelle/${id}.json`, import.meta.url)); if (!a.ok) throw new Error(a.status); const d = await a.json();
    const fassung = async (q) => formen(q, entfalte(await entpacke(roh(q.werte)), 5), entfalte(await entpacke(roh(q.ecken)), 1), d.mass), [voll, grob, map, normalMap, glanz] = await Promise.all([fassung(d.voll), fassung(d.grob), textur(d.farbe, true), d.normal ? textur(d.normal, false) : null, d.glanz ? textur(d.glanz, false) : null]);
    const werte = { heldenglanz: { value: glanz } }, spiegle = (m) => (glanz ? mitGlanz(m, 'texture2D(heldenglanz, vMapUv).r', 'uniform sampler2D heldenglanz;', werte) : m); // glanz: ein kleines Bild, hell, wo Metall oder Kristall sitzt
    const neu = (o, ...rand) => mitGlut(spiegle(this.randlicht(new T.MeshLambertMaterial({ map, ...(normalMap ? { normalMap } : {}), ...o }), ...rand))), stoff = neu({ emissive: '#1a1712' }, '1.05, 1.05, 1.15', '2.1'), blitz = neu({ emissive: '#ff9a7a', emissiveIntensity: 0.65 });
    this.stoffe.push(stoff, blitz); this.beiStoff?.([stoff, blitz]); return { ...this.liste[id], voll, grob, orte: { ...d.orte, ...d.gelenke }, stoff, blitz };
  }
  /** Fertig gemaltes Heldenbild für Knöpfe und Fenster. Geladen vor dem ersten Startmenü. */
  async ladeBilder() { await Promise.all(Object.entries(this.liste).map(async ([id, q]) => { if (q.bild) try { this.bilder.set(`held-${id}`, await createImageBitmap(new Blob([roh(q.bild)], { type: 'image/webp' }))); } catch { /* dann malt das alte Modell das Bild */ } })); }
}
