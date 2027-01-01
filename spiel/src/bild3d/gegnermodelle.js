// Fein gebaute Gegner aus daten/modelle/gegner.json. Jede Figur besteht aus Gliedern mit echten Gelenken, alle teilen sich ein Bild.
// Fehlt die Datei oder eine Figur, springt das Modell aus dem Baukasten ein. Gebaut mit werkzeuge/gegner.
import * as T from '../../lib/three.min.js';
import { mitGlanz, glanzbild, BLANK } from './spiegelung.js';
import { entfalte } from './feinmodelle.js';

const roh = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const entpacke = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
/** Ab diesem Winkel zwischen zwei Flächen bleibt die Kante hart (Kosinus). */
const HART = Math.cos(0.87);

/** Senkrechte je Ecke: gemittelt über alle Flächen am selben Punkt, die nicht zu stark abknicken. */
function senkrechte(p) {
  const n = p.length / 9, fl = new Float32Array(n * 3), an = new Map(), aus = new Float32Array(p.length);
  for (let i = 0; i < n; i++) { const o = i * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2]; fl[i * 3] = ay * bz - az * by; fl[i * 3 + 1] = az * bx - ax * bz; fl[i * 3 + 2] = ax * by - ay * bx; }
  const name = (k) => (Math.round(p[k] * 4096) + 16384) * 1073741824 + (Math.round(p[k + 1] * 4096) + 16384) * 32768 + Math.round(p[k + 2] * 4096) + 16384;
  for (let i = 0; i < n * 3; i++) { const k = name(i * 3), l = an.get(k); if (l) l.push(i / 3 | 0); else an.set(k, [i / 3 | 0]); }
  for (let i = 0; i < n * 3; i++) {
    const f = (i / 3 | 0) * 3, fx = fl[f], fy = fl[f + 1], fz = fl[f + 2], l0 = Math.hypot(fx, fy, fz) || 1; let x = 0, y = 0, z = 0;
    for (const q of an.get(name(i * 3))) { const a = fl[q * 3], b = fl[q * 3 + 1], c = fl[q * 3 + 2]; if (a * fx + b * fy + c * fz > HART * l0 * Math.hypot(a, b, c)) { x += a; y += b; z += c; } }
    const l = Math.hypot(x, y, z) || 1; aus[i * 3] = x / l; aus[i * 3 + 1] = y / l; aus[i * 3 + 2] = z / l;
  }
  return aus;
}
/** Baut die Formen einer Figur. Gespiegelte Glieder bekommen eine eigene Form, zeigen aber dasselbe Bild. */
function* formenweise({ stuecke, punkte }, werte, ecken, { mass, lage, teile }, breit, hoch) {
  const aus = {}; let ab = 0; const baue = (p, uv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(senkrechte(p), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g; };
  for (const [name, n] of stuecke) {
    const p = new Float32Array(n * 3), uv = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const k = ecken[ab + i]; for (let d = 0; d < 3; d++) p[i * 3 + d] = werte[d * punkte + k] * mass; uv[i * 2] = (lage[0] + werte[3 * punkte + k] / 8) / breit; uv[i * 2 + 1] = (lage[1] + werte[4 * punkte + k] / 8) / hoch; } ab += n; aus[name] = baue(p, uv);
    for (const t of teile) if (t.von === name) { const q = p.slice(), u = uv.slice(); for (let i = 0; i < n; i += 3) for (let e = 0; e < 3; e++) { const a = i + e, b = i + 2 - e; q[a * 3] = -p[b * 3]; q[a * 3 + 1] = p[b * 3 + 1]; q[a * 3 + 2] = p[b * 3 + 2]; u[a * 2] = uv[b * 2]; u[a * 2 + 1] = uv[b * 2 + 1]; } aus[t.name] = baue(q, u); }
    yield;
  }
  return aus;
}
export function gegnerformen(...a) { const lauf = formenweise(...a); let r; do r = lauf.next(); while (!r.done); return r.value; }

/** Was im Bild durchscheint, leuchtet von selbst. */
function mitGlut(m) {
  const vor = m.onBeforeCompile, name = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { vor(s, r); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nfloat glut = (1. - sampledDiffuseColor.a)*2.; diffuseColor.a = opacity;').replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, diffuseColor.rgb*1.9, clamp(glut, 0., 1.));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => `${name} gegner`; return m;
}

export class Gegnermodelle {
  static async lade(klein, datei = 'gegner.json') {
    try {
      const a = await fetch(new URL(`../../daten/modelle/${datei}`, import.meta.url)); if (!a.ok) throw new Error(a.status); const d = await a.json();
      const bild = await createImageBitmap(new Blob([roh(d.bild)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(klein ? { resizeWidth: d.breit / 2, resizeHeight: d.hoch / 2, resizeQuality: 'high' } : {}) });
      for (const f of Object.values(d.figuren)) for (const w of ['voll', 'grob']) { const [werte, ecken] = await Promise.all([entpacke(roh(f[w].werte)), entpacke(roh(f[w].ecken))]); f[w] = { stuecke: f[w].stuecke, punkte: f[w].punkte, werte: entfalte(werte, 5), ecken: entfalte(ecken, 1) }; }
      return new Gegnermodelle(d, bild);
    } catch (e) { console.warn(`${datei} fehlt`, e); return null; }
  }
  constructor(d, bild) { this.d = d; this.bild = bild; this.lager = new Map(); }
  kennt(art) { return art in this.d.figuren; }
  /** Welche Stellen der Gegner spiegeln: je Figur nach ihrer gemalten Farbe, siehe BLANK. */
  glanz() {
    const felder = Object.entries(this.d.figuren).map(([art, f]) => [f.lage[0], f.lage[1], BLANK[art]]).sort((a, b) => a[1] - b[1] || a[0] - b[0]), reihe = (y) => Math.max(...felder.filter((f) => f[1] <= y).map((f) => f[1])); let letzt = -1, in1 = [];
    return glanzbild(this.bild, this.d.breit, this.d.hoch, (x, y) => { if (y !== letzt) { letzt = y; const r = reihe(y); in1 = felder.filter((f) => f[1] === r); } let q; for (const f of in1) if (f[0] <= x) q = f[2]; return q; });
  }
  /** Die gleichen Zustände wie die gemeinsamen Oberflächen des Baukastens, nur mit dem Bild der Gegner. */
  stoffe(randlicht) {
    if (this.st) return this.st; const map = new T.Texture(this.bild); map.flipY = false; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true; const glanz = { gegnerglanz: { value: this.glanz() } }, neu = (o = {}) => mitGlut(mitGlanz(randlicht(new T.MeshLambertMaterial({ map, ...o }), '0.45, 0.5, 0.6', '2.6'), 'texture2D(gegnerglanz, vMapUv).r', 'uniform sampler2D gegnerglanz;', glanz, '.62'));
    return this.st = { stoff: neu({ color: new T.Color(1.45, 1.45, 1.45) }), blitz: neu({ color: new T.Color(2.1, 2, 1.85), emissive: '#ffe0b8', emissiveIntensity: 0.16 }), eisig: neu({ color: new T.Color(1.1, 1.5, 1.85), emissive: '#1c5a9a', emissiveIntensity: 0.35 }), giftig: neu({ color: new T.Color(1.2, 1.7, 0.95), emissive: '#2a7a10', emissiveIntensity: 0.4 }), verborgen: neu({ transparent: true, opacity: 0.3, color: '#a0a0ff', emissive: '#30208a', emissiveIntensity: 0.6 }), enttarnt: neu({ color: new T.Color(1.5, 1.65, 1.55), emissive: '#208a5a', emissiveIntensity: 0.3 }), umriss: neu({ color: '#101c18', emissive: '#2ac07a', emissiveIntensity: 0.35 }), geisterhaft: neu({ transparent: true, opacity: 0.8, color: '#9a7aff', emissive: '#4a20c0', emissiveIntensity: 0.9 }) };
  }
  formen(art, grob) { const k = `${art} ${grob}`; let f = this.lager.get(k); if (!f) { const d = this.d.figuren[art], q = d[grob ? 'grob' : 'voll']; this.lager.set(k, f = gegnerformen(q, q.werte, q.ecken, d, this.d.breit, this.d.hoch)); } return f; }
  /** Baut dieselben Formen im Voraus, je Schritt ein Körperteil. */
  *bereite(art, grob) { const k = `${art} ${grob}`; if (this.lager.has(k)) return; const d = this.d.figuren[art], q = d[grob ? 'grob' : 'voll'], f = yield* formenweise(q, q.werte, q.ecken, d, this.d.breit, this.d.hoch); if (!this.lager.has(k)) this.lager.set(k, f); }
  /** Eine Figur: Gelenke als Netze im Szenenbaum. `gelenk` nennt sie beim Namen, `glieder` und `rumpf` wie beim Baukasten. */
  figur(art, grob, randlicht) {
    const d = this.d.figuren[art], formen = this.formen(art, grob), stoffe = this.stoffe(randlicht), g = new T.Group(), innen = g.innen = new T.Group(); g.add(innen); g.gelenk = {}; g.glieder = []; g.netze = []; g.stoffe = stoffe;
    for (const t of d.teile) {
      const m = new T.Mesh(formen[t.name], stoffe.stoff), e = t.eltern && d.teile.find((x) => x.name === t.eltern); m.castShadow = m.receiveShadow = true; m.position.set(...t.ort.map((v, i) => v - (e ? e.ort[i] : 0))); m.ruhe = m.position.clone(); (e ? g.gelenk[t.eltern] : innen).add(m); g.gelenk[t.name] = m; g.netze.push(m); m.teil = t;
      if (t.zeigt) m.visible = false; if (g.rumpf) g.glieder.push({ m, bewegung: t.zeigt ?? 'gelenk', phase: 0, ort: m.position.toArray() }); else g.rumpf = m;
    }
    g.modell = { hoehe: d.hoehe, ...d.mehr, zerfaellt: art === 'skelett' }; g.art = art; g.fein = true; return g;
  }
}
