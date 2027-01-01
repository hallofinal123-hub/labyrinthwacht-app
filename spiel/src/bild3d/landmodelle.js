// In Blender gebaute Landschaften: Bodenbilder, Bilderbogen und Formen einer Karte aus daten/land/<gelaende>.json.
// Geladen wird eine Landschaft erst, wenn ihre Karte gespielt wird. Fehlt die Datei, bleibt alles aus dem Baukasten.
import * as T from '../../lib/three.min.js';

const LAND = new Set(['wald', 'frost', 'duene', 'glut', 'moor', 'klamm', 'herbst', 'sterne', 'kueste']);
const roh = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const entpacke = async (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
async function bild(b64, kachelt) {
  const t = new T.Texture(await createImageBitmap(new Blob([roh(b64)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
  t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (kachelt) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t;
}
/** Blätter behalten ihre Senkrechte von beiden Seiten, sonst würde jedes zweite schwarz. Farben je Punkt reichen bis zum Doppelten. */
function blattlicht(m, leucht) {
  const glimmt = leucht.length ? `float kachel = floor(vMapUv.x*4.) + floor(vMapUv.y*4.)*4.; if (${leucht.map((i) => `abs(kachel - ${i}.) < .5`).join(' || ')}) totalEmissiveRadiance += diffuseColor.rgb*smoothstep(.18, .6, max(diffuseColor.r, diffuseColor.b))*1.1;` : '';
  const vor = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { vor(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb*2.; ${glimmt}`); };
  const name = m.customProgramCacheKey(); m.customProgramCacheKey = () => `${name} land ${leucht.join('-')}`; return m;
}

export class Landmodelle {
  constructor(randlicht, wind) { this.randlicht = randlicht; this.wind = wind; this.fertig = new Map(); this.laeuft = new Map(); }
  hole(art) { return this.fertig.get(art) ?? null; }
  fehlt(art) { return LAND.has(art) && !this.fertig.has(art); }
  /** Gibt alle anderen fertigen Landschaften frei, sonst sammelt das Handy bei jedem Kartenwechsel Bilder an. */
  behalte(art) {
    for (const [name, l] of this.fertig) { if (name === art || !l) continue; for (const d of [...Object.values(l.boden), l.stoff.map, l.stoff, l.wiegt, ...Object.values(l.formen).flatMap((g) => [g, g.fern])]) d?.dispose(); this.fertig.delete(name); this.laeuft.delete(name); }
  }
  lade(art) {
    let l = this.laeuft.get(art);
    if (!l) this.laeuft.set(art, l = this.baue(art).then((q) => { this.fertig.set(art, q); }, (e) => { console.warn(`Landschaft ${art} fehlt, die alte springt ein`, e); this.fertig.set(art, null); }));
    return l;
  }
  async baue(art) {
    const a = await fetch(new URL(`../../daten/land/${art}.json`, import.meta.url)); if (!a.ok) throw new Error(a.status); const d = await a.json(), werte = await entpacke(roh(d.werte)), formen = {}; let ab = 0;
    const nimm = (Art, n) => { const l = n * Art.BYTES_PER_ELEMENT, q = new Art(werte.slice(ab, ab + l)); ab += l; return q; };
    for (const [name, [punkte, dreiecke]] of Object.entries(d.formen)) {
      const g = new T.BufferGeometry();
      for (const [feld, Art, k, teiler] of [['position', Int16Array, 3, 8000], ['normal', Int8Array, 3, 0], ['uv', Uint16Array, 2, 0], ['color', Uint8Array, 3, 0]]) {
        const s = nimm(Art, punkte * k), w = teiler ? new Float32Array(s.length) : new Art(s.length); for (let i = 0; i < punkte; i++) for (let c = 0; c < k; c++) w[i * k + c] = teiler ? s[c * punkte + i] / teiler : s[c * punkte + i];
        g.setAttribute(feld, new T.BufferAttribute(w, k, !teiler));
      }
      g.setIndex(new T.BufferAttribute(nimm(Uint16Array, dreiecke * 3), 1)); if (name.endsWith('~')) formen[name.slice(0, -1)].fern = g; else formen[name] = g;
    }
    const [bogen, gras, erde, fels, pflaster] = await Promise.all([bild(d.bogen), ...['gras', 'erde', 'fels', 'pflaster'].map((n) => bild(d.boden[n], true))]);
    const neu = (wind) => blattlicht(this.randlicht(new T.MeshLambertMaterial({ map: bogen, vertexColors: true, side: T.DoubleSide, alphaTest: 0.5, alphaToCoverage: true }), undefined, undefined, wind), d.leucht ?? []);
    return { formen, mittel: d.mittel ?? 0.135, stoff: neu(), wiegt: neu(this.wind), boden: { gras, erde, fels, pflaster } };
  }
}
