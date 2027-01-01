// In Blender gebaute Türme und die 16 Werkstoffe aus daten/tuerme3d.json. Fehlt die Datei, stehen die Türme wie früher aus dem Baukasten.
import * as T from '../../lib/three.min.js';
import { mitGlanz } from './spiegelung.js';
import { malFelder } from './texturen.js';

const roh = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const entpacke = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
const bild = (b64) => createImageBitmap(new Blob([roh(b64)], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

/** Farben je Punkt stehen als Wurzel in einem Byte, bis zum 2,6-Fachen. */
export const HOECHST = 2.6;
/** Packt die Formen aus. Je Punkt x, y, z, Senkrechte, Bildlage und Farbe, danach drei Ecken je Dreieck. Spalten hintereinander, Unterschiede statt Werte, erst alle niedrigen Bytes. */
export function entpackeFormen(verzeichnis, b) {
  let ab = 0; const aus = {};
  const nimm = (n, breit) => { const w = new Int32Array(n); let wert = 0; for (let i = 0; i < n; i++) { const q = breit ? b[ab + i] | b[ab + n + i] << 8 : b[ab + i]; wert += (q >>> 1) ^ -(q & 1); w[i] = wert; } ab += n * (breit ? 2 : 1); return w; };
  for (const [name, [punkte, dreiecke]] of Object.entries(verzeichnis)) {
    const spalten = [1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0].map((breit) => nimm(punkte, breit)), e = nimm(dreiecke * 3, 1);
    aus[name] = { spalten, ecken: e };
  }
  return aus;
}
/** Macht aus den gepackten Spalten eine Form ohne Eckenliste, wie der Baukasten sie baut. */
export function form({ spalten: s, ecken }) {
  const n = ecken.length, p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = ecken[i]; for (let d = 0; d < 3; d++) { p[i * 3 + d] = s[d][k] / 2000; q[i * 3 + d] = s[3 + d][k] / 31; c[i * 3 + d] = (s[8 + d][k] / 63) ** 2 * HOECHST; } u[i * 2] = s[6][k] / 4096; u[i * 2 + 1] = s[7][k] / 4096;
  }
  const g = new T.BufferGeometry(); for (const [name, a, w] of [['position', p, 3], ['normal', q, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(name, new T.BufferAttribute(a, w)); g.fertig = true; return g;
}

export class Turmmodelle {
  static async lade() {
    try {
      const a = await fetch(new URL('../../daten/tuerme3d.json', import.meta.url)); if (!a.ok) throw new Error(a.status);
      const d = await a.json(), [farbe, haut, werte] = await Promise.all([bild(d.bild), bild(d.haut), entpacke(roh(d.werte))]); return new Turmmodelle(entpackeFormen(d.formen, werte), farbe, haut);
    } catch (e) { console.warn('Neue Türme fehlen, die alten springen ein', e); return null; }
  }
  constructor(formen, farbe, haut) { this.formen = formen; this.farbe = farbe; this.haut = haut; }
  kennt(art) { return `${art}-2-fest` in this.formen; }
  hat(name) { return name in this.formen; }
  hole(name, grob) { const f = this.formen[grob && `${name}~` in this.formen ? `${name}~` : name]; return f && form(f); }
  /** Weiße Teile bekommen hier die Farbe des Turms. */
  gefaerbt(name, farbe, grob, hell = 1) { const g = this.hole(name, grob), a = g.attributes.color.array, c = new T.Color(farbe); for (let i = 0; i < a.length; i += 3) { a[i] *= c.r * hell; a[i + 1] *= c.g * hell; a[i + 2] *= c.b * hell; } return g; }
  festung(stufe, weg, farbe, grob) { const n = `festung-${stufe}-${weg}`; return [this.hole(`${n}-fest`, grob), this.gefaerbt(`${n}-tuch`, farbe, grob), ...(this.hat(`${n}-licht`) ? [this.gefaerbt(`${n}-licht`, farbe, grob)] : [])]; }
  krone(stufe, weg, farbe, grob) { const n = `krone-${stufe}-${weg}`; return [this.hole(`${n}-dreh`, grob), this.gefaerbt(`${n}-licht`, farbe, grob)]; }
  sockel(art, stufe, farbe, stein, grob) { const n = `${art}-${Math.min(stufe, 2)}`; return [this.gefaerbt(`${n}-stein`, stein, grob), this.hole(`${n}-fest`, grob), this.gefaerbt(`${n}-licht`, farbe, grob)]; }
  /** Ein Bild für alle Türme: oben die 16 neuen Werkstoffe, darunter die 16 gemalten Felder. Auf dem Handy halb so groß. */
  bilder(klein) {
    const k = klein ? 0.5 : 1, neu = (b, h) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d')]; }, [c, g] = neu(2048 * k, 2560 * k); g.drawImage(this.farbe, 0, 0, 2048 * k, 2048 * k); this.farbe.close?.(); malFelder(g, (i) => [(i % 8) * 256 * k, (2048 + Math.floor(i / 8) * 256) * k, 256 * k]);
    const farbe = new T.CanvasTexture(c); farbe.colorSpace = T.SRGBColorSpace; farbe.anisotropy = 8;
    // Das Oberflächenbild trägt den Glanz im Alphakanal. Eine Leinwand würde ihn mit den Farben verrechnen, deshalb geht das Bild unverändert zur Grafikkarte.
    const haut = new T.Texture(this.haut); haut.flipY = false; haut.anisotropy = 4; haut.needsUpdate = true; haut.repeat.set(1, -1.25); haut.offset.set(0, 1.25); haut.wrapT = T.ClampToEdgeWrapping; return { farbe, haut };
  }
  /** Wie stark, steht im Alphakanal des Oberflächenbilds. Ohne feine Unebenheiten (Handy) wird nur dieser eine Wert gelesen. */
  blank(m, haut) {
    return mitGlanz(m, 'glanzstark()', `uniform sampler2D glanzhaut;
#ifdef USE_NORMALMAP
  #define glanzstark() texture2D(normalMap, vNormalMapUv).a
#else
  #define glanzstark() texture2D(glanzhaut, vec2(vMapUv.x, 1.25 - 1.25*vMapUv.y)).a
#endif`, { glanzhaut: { value: haut } });
  }
}
