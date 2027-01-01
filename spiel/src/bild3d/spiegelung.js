// Metall, Kristall und Panzer spiegeln: Himmel von oben, Boden von unten, dazu der Glanzpunkt der Sonne.
// Gemeinsam für Türme und Gegner, damit Kupfer überall Kupfer ist. Gerechnet ohne Umgebungsbild, das wäre auf dem Handy zu teuer.
import * as T from '../../lib/three.min.js';

/** Legt die Spiegelung über eine fertig beleuchtete Fläche. `woher`: Ausdruck im Shader für die Stärke, 0 bis 1. `ton`: gleicht Farben aus, die heller als gemalt ausgegeben werden. `kopf`: was davor stehen muss. */
export function mitGlanz(m, woher, kopf = '', werte = null, ton = '1.') {
  const vor = m.onBeforeCompile, name = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { vor(s, r); if (werte) Object.assign(s.uniforms, werte); s.fragmentShader = `${kopf}\n${s.fragmentShader}`.replace('#include <opaque_fragment>', `{ float blank = ${woher};
      if (blank > .02) { vec3 zu = normalize(vViewPosition), ab = reflect(-zu, normal), oben = normalize((viewMatrix*vec4(0., 1., 0., 0.)).xyz);
      float h = dot(ab, oben); // von unten nach oben: warmer Boden, dunkler Waldrand, helles Band über dem Horizont, ruhiger Himmel
      vec3 umfeld = mix(vec3(.20, .16, .11), vec3(.07, .07, .08), smoothstep(-.6, .1, h)); umfeld = mix(umfeld, vec3(1.0, .95, .84), smoothstep(.1, .42, h)); umfeld = mix(umfeld, vec3(.30, .37, .50), smoothstep(.5, .92, h));
      #if NUM_DIR_LIGHTS > 0
        umfeld += directionalLights[0].color*pow(max(dot(ab, directionalLights[0].direction), 0.), 30.)*.8;
      #endif
      vec3 f = diffuseColor.rgb, kristall = outgoingLight*.62 + (umfeld*.55 + .22)*(f*1.3 + .06), metall = pow(min(f*${ton}, vec3(1.)), vec3(1.3)); metall = mix(metall, vec3(dot(metall, vec3(.3, .59, .11))), .18); // Metall trägt seine Farbe im Spiegelbild, nicht im Anstrich
      float viel = max(max(f.r, f.g), max(f.b, .001)), bunt = (viel - min(min(f.r, f.g), f.b))/viel, istmetall = max(1. - smoothstep(.4, .65, bunt), step(f.b, f.r)*smoothstep(.07, .15, f.g/max(f.r, .001))); // Kristall ist bunt, Metall grau oder warm
      outgoingLight = mix(outgoingLight, mix(kristall, outgoingLight*.34 + umfeld*(metall*1.35 + .04), istmetall), blank*.9); } }
    #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${name} blank ${woher} ${ton}`; return m;
}

/** Wie stark die Werkstoffe eines Gegners spiegeln: warm für Kupfer, Bronze und Gold, kalt für Stahl, panzer für Chitin und Eis. */
export const BLANK = {
  kupferkaefer: { warm: 1, panzer: 0.25 }, ritter: { kalt: 1, warm: 0.4 }, waechter: { kalt: 0.8, warm: 0.7 }, eisenkoloss: { kalt: 0.9 }, glockengiesser: { gold: 0.9, kalt: 0.7 },
  sturmherr: { gold: 0.4, kalt: 0.3 }, brutmutter: { panzer: 0.35 }, spinnling: { panzer: 0.35 }, riese: { panzer: 0.2 }, skelett: { gold: 0.35 }, windrochen: { panzer: 0.3 }, harzschnecke: { gold: 0.5 },
};
const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Stärke für eine gemalte Farbe (0 bis 255). Leuchtendes und Ritzen spiegeln nicht. */
export function blank({ warm = 0, gold = 0, kalt = 0, panzer = 0 }, r, g, b, a = 255) {
  const hell = Math.max(r, g, b); if (a < 250 || hell < 24) return 0; const satt = (hell - Math.min(r, g, b)) / hell, q = r > b ? (r - b) / hell : 0, gelb = g / (r || 1);
  return Math.max(warm * rampe(0.3, 0.55, q) * rampe(0.3, 0.42, gelb), gold * rampe(0.3, 0.5, q) * rampe(0.6, 0.7, gelb), kalt * (b >= r - 4 ? 1 - rampe(0.35, 0.6, satt) : 0), panzer * (q < 0.2 ? 1 : 0)) * rampe(24, 70, hell);
}
/** Glanzbild zu einem Farbbild, ein Viertel so groß. `wo(x, y)` nennt die Regel an einer Stelle des Farbbilds. */
export function glanzbild(bild, breit, hoch, wo) {
  const w = breit >> 2, h = hoch >> 2, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bild, 0, 0, w, h);
  const p = g.getImageData(0, 0, w, h).data, aus = new Uint8Array(w * h); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const regel = wo(x * 4, y * 4); if (regel) aus[i] = 255 * blank(regel, p[i * 4], p[i * 4 + 1], p[i * 4 + 2], p[i * 4 + 3]); }
  const t = new T.DataTexture(aus, w, h, T.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
