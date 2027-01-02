// In Blender gebaute Landschaften: Bodenbilder, Bilderbogen und Formen einer Karte aus daten/land/<gelaende>.json.
// Geladen wird eine Landschaft erst, wenn ihre Karte gespielt wird. Fehlt die Datei, bleibt alles aus dem Baukasten.
import * as T from '../../lib/three.min.js';
import { lade } from './modellwerk.js';

const LAND = new Set(['wald', 'frost', 'duene', 'glut', 'moor', 'klamm', 'herbst', 'sterne', 'kueste']);
function textur(bild, kachelt) {
  const t = new T.Texture(bild);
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
    const d = await lade('land', `land/${art}.json`, { eilig: true }), formen = {};
    for (const [name, f] of Object.entries(d.formen)) {
      const g = new T.BufferGeometry(); for (const [feld, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) g.setAttribute(feld, new T.BufferAttribute(f[feld], k, feld !== 'position'));
      g.setIndex(new T.BufferAttribute(f.ecken, 1)); if (name.endsWith('~')) formen[name.slice(0, -1)].fern = g; else formen[name] = g;
    }
    const bogen = textur(d.bogen), { gras, erde, fels, pflaster } = Object.fromEntries(Object.entries(d.boden).map(([n, b]) => [n, textur(b, true)]));
    const neu = (wind) => blattlicht(this.randlicht(new T.MeshLambertMaterial({ map: bogen, vertexColors: true, side: T.DoubleSide, alphaTest: 0.5, alphaToCoverage: true }), undefined, undefined, wind), d.leucht ?? []);
    return { formen, mittel: d.mittel ?? 0.135, stoff: neu(), wiegt: neu(this.wind), boden: { gras, erde, fels, pflaster } };
  }
}
