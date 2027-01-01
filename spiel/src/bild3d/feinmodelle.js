// Fein modellierte Helden: Form, Farbbild und Oberflächenbild kommen aus daten/modelle/<held>.json statt aus dem Baukasten.
// Geladen wird ein Held erst, wenn er gebraucht wird. Fehlt die Datei, springt das alte Modell aus dem Baukasten ein.
import * as T from '../../lib/three.min.js';
import { mitGlanz } from './spiegelung.js';
import { roh } from '../roh.js';
import { Nebenwerk, neuerArbeiter } from '../nebenwerk.js';
import { formfelder, rechneModell } from './formrechnen.js';
export { entfalte } from './formrechnen.js';

/** Rechnet in einem eigenen Arbeiter, damit beim Blättern durch die Helden nichts stockt. Darf keiner laufen, rechnet das Spiel selbst. */
let werk = null;
const rechne = (text) => (werk ??= new Nebenwerk(() => (typeof createImageBitmap === 'undefined' ? null : neuerArbeiter('modell', new URL('../modellarbeiter.js', import.meta.url))), (_, [q]) => rechneModell(q))).rechne('modell', [text], true);
/** Eine Fassung (voll oder grob) als Formen je bewegliches Teil. */
const alsFormen = (felder) => Object.fromEntries(Object.entries(felder).map(([name, f]) => { const g = new T.BufferGeometry(); for (const [k, w] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new T.BufferAttribute(f[k], w)); return [name, g]; }));
export const formen = (...a) => alsFormen(formfelder(...a));

function textur(bild, farbig) {
  const t = new T.Texture(bild); t.flipY = false; if (farbig) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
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
    const id = art.slice(5), a = await fetch(new URL(`../../daten/modelle/${id}.json`, import.meta.url)); if (!a.ok) throw new Error(a.status); const d = await rechne(await a.text()), voll = alsFormen(d.voll), grob = alsFormen(d.grob), map = textur(d.farbe, true), normalMap = d.normal && textur(d.normal, false), glanz = d.glanz && textur(d.glanz, false);
    const werte = { heldenglanz: { value: glanz } }, spiegle = (m) => (glanz ? mitGlanz(m, 'texture2D(heldenglanz, vMapUv).r', 'uniform sampler2D heldenglanz;', werte) : m); // glanz: ein kleines Bild, hell, wo Metall oder Kristall sitzt
    const neu = (o, ...rand) => mitGlut(spiegle(this.randlicht(new T.MeshLambertMaterial({ map, ...(normalMap ? { normalMap } : {}), ...o }), ...rand))), stoff = neu({ emissive: '#1a1712' }, '1.05, 1.05, 1.15', '2.1'), blitz = neu({ emissive: '#ff9a7a', emissiveIntensity: 0.65 });
    this.stoffe.push(stoff, blitz); this.beiStoff?.([stoff, blitz]); return { ...this.liste[id], voll, grob, orte: { ...d.orte, ...d.gelenke }, stoff, blitz };
  }
  /** Fertig gemaltes Heldenbild für Knöpfe und Fenster. Geladen vor dem ersten Startmenü. */
  async ladeBilder() { await Promise.all(Object.entries(this.liste).map(async ([id, q]) => { if (q.bild) try { this.bilder.set(`held-${id}`, await createImageBitmap(new Blob([roh(q.bild)], { type: 'image/webp' }))); } catch { /* dann malt das alte Modell das Bild */ } })); }
}
