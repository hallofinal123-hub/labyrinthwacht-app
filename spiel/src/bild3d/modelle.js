// Baut alle Figuren und Türme aus einfachen Körpern. Jedes Modell ist ein einziges Netz
// (plus bewegliche Teile) mit gemeinsamer Textur, damit es auch auf dem Handy flüssig läuft.
import { turmmass, schlank, schlankOrt, schlankVor, schlankKopf } from './masse.js';
import * as T from '../../lib/three.min.js';
import { atlas, zufall } from './texturen.js';
import { setzeGrob, setzeTurmbild, kasten, rohr, kegel, kugel, zacke, brocken, teil, saettige, verbinde, verschatte, rundum, augen, zweibeiner, EISEN, GOLD, EIS } from './baukasten.js';
import { ELEMENT, TURM, WEGMETALL, setzeTurmsockel, sockel, reifen, marken, festung, krone, meisterfahne, zier } from './tuerme3d.js';
import { WEG } from './meister3d.js';
import { MEISTER } from './meisterausbau3d.js';
import { AUSBAU, rangzeichen } from './ausbau3d.js';
import { mitZubau } from './heldenzubau.js';
import { heldenzier } from './heldenkrone3d.js';
import { HBAU, WEGZEICHEN, setzeSockel } from './heldenbauten3d.js';
import { NEUBAUTEN } from './neubauten3d.js';
import { HELDEN, BEGLEITER } from './helden3d.js';
import { FUENFHELDEN, FUENFBEGLEITER, FUENFDINGE, FUENFGESCHOSS, FUENFBAUTEN } from './fuenfhelden3d.js';
import { ACHTHELDEN, ACHTGESCHOSS, ACHTBAUTEN } from './achthelden3d.js';
import { WUCHTHELDEN, WUCHTGESCHOSS, WUCHTBAUTEN } from './wuchthelden3d.js';
import { GRENZHELDEN, GRENZGESCHOSS, GRENZBAUTEN } from './grenzhelden3d.js';
import { NEUEHELDEN, NEUBEGLEITER, NEUDINGE, HELDGESCHOSS } from './neuehelden3d.js';
import { RANGTEILE } from './heldenrang3d.js';
import { GEGNER3D, DAZU } from './gegner3d.js';
import { BOSSE3D } from './bosse3d.js';
import { NATUR as BEWUCHS } from './natur.js';
import { BLICKFANG } from './blickfang3d.js';
import { TIERE, NEUEWUCHS } from './leben3d.js';
import { vereinfache } from './buendel.js';
import { Feinmodelle } from './feinmodelle.js';
import { hatHaut, hautfigur } from './heldengang.js';
import { Landmodelle } from './landmodelle.js';
import { HIMMELSTURM, HIMMELSWEG, HIMMELSRAKETE } from './himmelsturm3d.js';
import { BOSSTURM, BOSSWEG, BOSSGESCHOSS } from './bosstuerme3d.js';
import { TURMGESCHOSS } from './geschosse3d.js';
import { NEUGESCHOSS, NEUNATUR, WACHE } from './neutuerme3d.js';
import { KOMBIFORM, kombiform } from './kombituerme3d.js';
const NATUR = { ...BEWUCHS, ...NEUEWUCHS, ...BLICKFANG };

export { ELEMENT };

// ---------- Gegner: rumpf plus Glieder [Teile, Drehpunkt, Art der Bewegung, Phase] ----------
const GEGNER = {
  kraehe: () => ({ hoehe: 0.5, flug: 1.15, rumpf: [
    teil(kugel(0.15, 10), 'feder', '#6a5fa0', [0, 0, 0], { s: [1, 0.9, 1.6] }), teil(kugel(0.105, 8), 'feder', '#7f74bd', [0, 0.1, 0.24]), teil(kegel(0.05, 0.19, 5), 'glatt', '#f0a52c', [0, 0.08, 0.4], { r: [Math.PI / 2 + 0.15, 0, 0] }), ...augen(0.065, 0.14, 0.3, '#ff5136', 0.024),
    teil(kasten(0.2, 0.025, 0.28), 'feder', '#51487c', [0, 0.02, -0.33], { r: [0.15, 0, 0] }), ...[-0.05, 0.05].map((x) => teil(kegel(0.02, 0.13, 4), 'glatt', '#f0a52c', [x, -0.15, -0.02], { r: [Math.PI, 0, 0] })),
  ], glieder: [-1, 1].map((v) => [[teil(kasten(0.36, 0.03, 0.28), 'feder', '#6a5fa0', [v * 0.18, 0, 0]), teil(kasten(0.3, 0.02, 0.2), 'feder', '#6d63a0', [v * 0.46, 0, -0.05], { r: [0, v * 0.25, 0] })], [v * 0.1, 0.05, 0.03], v < 0 ? 'fluegelL' : 'fluegelR', 0]) }),
  riese: () => ({ hoehe: 1.65, rumpf: [
    teil(kugel(0.36, 12), 'fell', '#cfe2f5', [0, 0.92, 0], { s: [1.15, 1.05, 0.9], r: [0.25, 0, 0] }), teil(kugel(0.28, 10), 'haut', '#7fa6d6', [0, 0.82, 0.12], { s: [1, 1, 0.8] }), teil(rohr(0.27, 0.34, 0.26, 9), 'stoff', '#5b3a24', [0, 0.53, 0]), teil(rohr(0.29, 0.29, 0.06, 9), 'gold', GOLD, [0, 0.64, 0]), teil(kugel(0.06, 7), 'glatt', '#efe6cf', [0, 0.64, 0.29], { s: [1, 1.2, 0.7] }),
    teil(kugel(0.19, 10), 'haut', '#8fb6e2', [0, 1.28, 0.2], { s: [1, 1, 0.95] }), teil(kegel(0.17, 0.32, 7), 'fell', '#f3fbff', [0, 1.1, 0.3], { r: [Math.PI - 0.2, 0, 0], s: [1, 1, 0.6] }), ...augen(0.075, 1.32, 0.37, '#6ff2ff', 0.03),
    ...[-1, 1].flatMap((v) => [teil(kegel(0.065, 0.34, 6), 'glatt', '#efe3c4', [v * 0.23, 1.44, 0.16], { r: [0.2, 0, -v * 0.75] }), teil(kegel(0.03, 0.13, 5), 'glatt', '#fff6dd', [v * 0.07, 1.2, 0.38])]),
    ...[[-0.3, 1.2, -0.1, 0.5], [0, 1.28, -0.22, 0], [0.3, 1.2, -0.1, -0.5]].map(([x, y, z, r]) => teil(zacke(0.11), 'kristall', EIS, [x, y, z], { s: [0.8, 2.1, 0.8], r: [-0.5, 0, r], hell: 1.5, flach: true })),
  ], glieder: zweibeiner({ bein: 0.46, beinF: '#7fa6d6', beinT: 'haut', armF: '#8fb6e2', armT: 'haut', breit: 0.42, hoch: 1.12, arm: 0.6, dick: 0.115,
    rechts: [teil(rohr(0.13, 0.05, 0.85, 7), 'rinde', '#7a5230', [0.05, -0.58, 0.38], { r: [Math.PI / 2, 0, 0] }), ...rundum(5, (x, z) => teil(zacke(0.07), 'kristall', EIS, [0.05 + x * 0.13, -0.58 + z * 0.13, 0.68], { s: [1, 1, 1], hell: 1.5, flach: true }))] }) }),
};

// Flughaut mit gezacktem Rand, flach in x (Spannweite) und z (vorn positiv).
const schwinge = (v) => {
  const f = new T.Shape();
  f.moveTo(0, 0.24); f.lineTo(v * 0.7, 0.26); f.quadraticCurveTo(v * 1.05, 0.2, v * 1.25, -0.12); f.quadraticCurveTo(v * 1.02, -0.12, v * 0.95, -0.42); f.quadraticCurveTo(v * 0.78, -0.28, v * 0.62, -0.5); f.quadraticCurveTo(v * 0.42, -0.26, v * 0.28, -0.44); f.quadraticCurveTo(v * 0.16, -0.24, 0, -0.26); f.closePath();
  return new T.ExtrudeGeometry(f, { depth: 0.02, bevelEnabled: false, curveSegments: 5 }).rotateX(Math.PI / 2);
};
Object.assign(GEGNER, {
  lindwurm: () => ({ hoehe: 1, flug: 1.35, rumpf: [
    teil(kugel(0.27, 11), 'feder', '#b8363a', [0, 0, 0], { s: [1, 0.95, 1.7] }), teil(kugel(0.22, 10), 'haut', '#f0b87a', [0, -0.08, 0.05], { s: [0.9, 0.85, 1.7] }), ...[0, 1, 2].map((i) => teil(kugel(0.15 - i * 0.012, 8), 'feder', '#c8443f', [0, 0.1 + i * 0.12, 0.42 + i * 0.13])), teil(kugel(0.17, 9), 'feder', '#c8443f', [0, 0.46, 0.84], { s: [1, 0.85, 1.3] }), teil(kasten(0.17, 0.1, 0.26), 'haut', '#d8604a', [0, 0.42, 1.05]), ...augen(0.1, 0.53, 0.94, '#ffe13d', 0.035), ...[-1, 1].flatMap((v) => [teil(kegel(0.045, 0.32, 5), 'glatt', '#f4e8c8', [v * 0.1, 0.62, 0.7], { r: [-1, 0, -v * 0.25] }), teil(kegel(0.02, 0.09, 4), 'glatt', '#fff', [v * 0.06, 0.34, 1.13], { r: [Math.PI, 0, 0] }), teil(kegel(0.06, 0.24, 5), 'haut', '#8a2428', [v * 0.17, -0.26, -0.12], { r: [Math.PI + 0.4, 0, 0] })]),
    ...[0, 1, 2, 3, 4].map((i) => teil(kugel(0.17 - i * 0.03, 8), 'feder', '#b8363a', [0, 0.02 + i * 0.02, -0.45 - i * 0.2], { s: [1, 0.9, 1.3] })), teil(zacke(0.13), 'haut', '#f0a03a', [0, 0.12, -1.42], { s: [1.2, 0.3, 1.5] }), ...[0, 1, 2, 3, 4, 5].map((i) => teil(kegel(0.05, 0.17, 4), 'glatt', '#f0a03a', [0, 0.29 - Math.abs(i - 1.5) * 0.03, 0.3 - i * 0.2], { r: [-0.4, 0, 0] })),
  ], glieder: [-1, 1].map((v) => [[teil(rohr(0.035, 0.05, 0.75, 6), 'haut', '#8a2428', [v * 0.36, 0.02, 0.22], { r: [0, 0, Math.PI / 2] }), teil(schwinge(v), 'glatt', '#e8783a', [0, 0, 0]), ...[[0.62, -0.5], [0.95, -0.42], [1.25, -0.12]].map(([x, z]) => { const dx = x - 0.7, dz = z - 0.24; return teil(rohr(0.012, 0.022, Math.hypot(dx, dz), 5), 'haut', '#8a2428', [v * (0.7 + dx / 2), 0.02, 0.24 + dz / 2], { r: [Math.PI / 2, 0, -v * Math.atan2(dx, dz)] }); }), teil(kegel(0.03, 0.14, 4), 'glatt', '#f4e8c8', [v * 0.74, 0.02, 0.3], { r: [Math.PI / 2, 0, 0] })], [v * 0.2, 0.12, 0.05], v < 0 ? 'fluegelL' : 'fluegelR', 0]) }),
});

for (const [art, f] of Object.entries(DAZU)) { const alt = GEGNER[art]; GEGNER[art] = () => { const m = alt(); return { ...m, glieder: [...m.glieder, ...f()] }; }; }
Object.assign(GEGNER, GEGNER3D, BOSSE3D, HELDEN, BEGLEITER, NEUEHELDEN, NEUBEGLEITER, FUENFHELDEN, FUENFBEGLEITER, ACHTHELDEN, WUCHTHELDEN, GRENZHELDEN, { wache: WACHE, wolf: () => GEGNER3D.luchs('#9a948c', '#ece6da', '#57504a') }); Object.assign(NATUR, NEUNATUR, NEUDINGE, FUENFDINGE); Object.assign(HBAU, ACHTBAUTEN, WUCHTBAUTEN, GRENZBAUTEN, NEUBAUTEN, FUENFBAUTEN); for (const [art, f] of Object.entries(HBAU)) HBAU[art] = mitZubau(art, f);
for (const [id, [zwei, drei]] of Object.entries(RANGTEILE)) { const alt = GEGNER[`held-${id}`]; GEGNER[`held-${id}`] = () => { const m = alt(); return { ...m, glieder: [...m.glieder, [zwei().flat(3), [0, 0, 0], 'rang2', 0], [drei().flat(3), [0, 0, 0], 'rang3', 0]] }; }; }

const GESCHOSS = {
  'held-priester': () => [teil(kugel(0.1, 9), 'glatt', '#fff0a0', [0, 0, 0], { hell: 2.1 }), ...rundum(4, (x, y) => teil(kegel(0.03, 0.16, 4), 'glatt', '#ffd84a', [x * 0.13, y * 0.13, 0], { r: [0, 0, Math.atan2(-x, y)], hell: 1.9 }))],
  'held-schamane': () => [teil(zacke(0.09), 'kristall', '#6ac8ff', [0, 0, 0], { s: [0.8, 0.8, 2], hell: 2.1, flach: true }), teil(zacke(0.06), 'kristall', '#e0f6ff', [0, 0.05, 0.1], { hell: 2 })],
  'held-hexer': () => [teil(kugel(0.1, 8), 'glatt', '#8dff3a', [0, 0, 0], { s: [1, 1, 1.4], hell: 2 }), teil(kugel(0.05, 6), 'glatt', '#f0ffd0', [0, 0, 0.08], { hell: 2 })],
  'held-druide': () => [teil(brocken(0.09), 'laub', '#a8ff6a', [0, 0, 0], { hell: 1.8 }), ...[-1, 1].map((v) => teil(kasten(0.12, 0.015, 0.09), 'laub', '#7cdd45', [v * 0.09, 0, -0.04], { r: [0, 0, v * 0.5], hell: 1.5 }))],
  klinge: () => [teil(kasten(0.07, 0.02, 0.5), 'metall', '#f0f6ff', [0, 0, 0.05], { hell: 1.3 }), teil(kegel(0.05, 0.16, 4), 'metall', '#f0f6ff', [0, 0, 0.37], { r: [Math.PI / 2, 0, 0], hell: 1.3 }), teil(kasten(0.2, 0.03, 0.04), 'gold', GOLD, [0, 0, -0.2])],
  gift: () => [teil(kugel(0.1, 8), 'glatt', '#9dff3a', [0, 0, 0], { hell: 1.9, s: [1, 1, 1.3] })],
  saeure: () => [teil(kugel(0.11, 8), 'glatt', '#b85aff', [0, 0, 0], { hell: 1.9, s: [1, 1, 1.4] })],
  wacht: () => [teil(zacke(0.08), 'kristall', '#8affc8', [0, 0, 0], { s: [0.7, 0.7, 2.6], hell: 2.1 })],
  'held-waldlaeufer': () => [teil(rohr(0.02, 0.02, 0.46, 5), 'holz', '#f4e0b0', [0, 0, 0], { r: [Math.PI / 2, 0, 0] }), teil(kegel(0.055, 0.16, 4), 'kristall', '#b0ff7a', [0, 0, 0.27], { r: [Math.PI / 2, 0, 0], hell: 2 })],
  'held-magier': () => [teil(zacke(0.11), 'kristall', '#9ac8ff', [0, 0, 0], { s: [1, 1, 1.6], hell: 2.2, flach: true })],
  pfeil: () => [teil(rohr(0.018, 0.018, 0.42, 5), 'holz', '#e8cf9c', [0, 0, 0], { r: [Math.PI / 2, 0, 0] }), teil(kegel(0.045, 0.12, 4), 'metall', '#fff', [0, 0, 0.24], { r: [Math.PI / 2, 0, 0], hell: 1.5 }), teil(kasten(0.1, 0.01, 0.1), 'feder', '#ff6a5a', [0, 0, -0.18]), teil(kasten(0.01, 0.1, 0.1), 'feder', '#ff6a5a', [0, 0, -0.18])],
  kanone: () => [teil(kugel(0.12, 9), 'metall', '#5a3420'), teil(kugel(0.085, 8), 'glatt', '#ff7a1e', [0, 0, -0.06], { hell: 1.9 })],
  frost: () => [teil(zacke(0.1), 'kristall', '#b8f1ff', [0, 0, 0], { s: [0.8, 0.8, 2.2], hell: 2, flach: true })],
};

Object.assign(GESCHOSS, NEUGESCHOSS, HELDGESCHOSS, FUENFGESCHOSS, ACHTGESCHOSS, WUCHTGESCHOSS, GRENZGESCHOSS, BOSSGESCHOSS, HIMMELSRAKETE, TURMGESCHOSS); Object.assign(TURM, BOSSTURM, HIMMELSTURM); Object.assign(WEG, BOSSWEG, HIMMELSWEG);

/** Helle Kante gegen das Licht, damit sich Figuren vom Boden abheben. */
function randlicht(m, rand = '0.55, 0.65, 0.8', scharf = '2.5', wind) {
  m.onBeforeCompile = (s) => { if (wind) { Object.assign(s.uniforms, { uWind: wind.zeit, uStark: wind.stark, uBoe: wind.boe }); s.vertexShader = 'uniform float uWind, uStark; uniform vec2 uBoe;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float hoch = max(0., position.y); vec2 wo = instanceMatrix[3].xz; float boe = sin(uWind*1.3 + wo.x*.5 + wo.y*.35) + .45*sin(uWind*3.4 + wo.x*2.1 + position.x*2.); transformed.xz += vec2(1., .35)*(boe + uBoe.y*1.1)*uStark*mix(uBoe.x, uBoe.y, clamp(wo.x*.045 + .5, 0., 1.))*(.02*hoch + .03*min(1., hoch*3.));`); }
    s.vertexShader = `varying float vHoch;\n${s.vertexShader}`.replace('#include <project_vertex>', `#include <project_vertex>
    { vec4 hw = vec4(transformed, 1.);
    #ifdef USE_BATCHING
      hw = batchingMatrix*hw;
    #endif
    #ifdef USE_INSTANCING
      hw = instanceMatrix*hw;
    #endif
    vHoch = (modelMatrix*hw).y; }`);
    // Randlicht nur an Kanten, die zum Himmel zeigen. Zum Boden hin wird es dunkler: Was steht, ist mit ihm verbunden, auch ohne Echtzeitschatten.
    s.fragmentShader = `varying float vHoch;\n${s.fragmentShader}`.replace('#include <opaque_fragment>', `outgoingLight *= mix(.62, 1., smoothstep(-.03, .34, vHoch));
    outgoingLight += diffuseColor.rgb * pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), ${scharf}) * vec3(${rand}) * smoothstep(-.25, .6, dot(normal, normalize((viewMatrix*vec4(0., 1., 0., 0.)).xyz)));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => rand + !!wind; return m;
}

/** Pflanzen, die sich im Wind bewegen. */
const WIEGT = new Set(['gras', 'schneegras', 'duerrgras', 'moorgras', 'wildblume', 'blume', 'farn', 'schilf', 'tanne', 'schneetanne', 'baum', 'busch', 'palme', 'krummbaum', 'herbstbaum', 'goldtanne', 'nachtgras']);

export class Modelle {
  constructor(feinliste, tuerme = null, gegner = null) {
    this.fremde = gegner;
    this.randlicht = randlicht; this.fein = new Feinmodelle(feinliste, randlicht);
    const map = atlas(), neu = (o = {}) => randlicht(new T.MeshLambertMaterial({ map, vertexColors: true, ...o }));
    this.stoff = neu(); this.heldstoff = randlicht(new T.MeshLambertMaterial({ map, vertexColors: true, emissive: '#1a1712' }), '1.05, 1.05, 1.15', '2.1'); this.blitz = neu({ emissive: '#ff9a7a', emissiveIntensity: 0.65 }); this.eisig = neu({ color: '#b9e4ff', emissive: '#1c5a9a', emissiveIntensity: 0.35 });
    this.gut = neu({ transparent: true, opacity: 0.72, emissive: '#1f7a2a', emissiveIntensity: 0.5 }); this.schlecht = neu({ transparent: true, opacity: 0.6, color: '#ff8a80', emissive: '#a01410', emissiveIntensity: 0.7 });
    this.geisterhaft = neu({ transparent: true, opacity: 0.8, color: '#9a7aff', emissive: '#4a20c0', emissiveIntensity: 0.9 }); this.spiegelhaft = neu({ transparent: true, opacity: 0.72, color: '#d8f2ff', emissive: '#2a78b8', emissiveIntensity: 0.55 }); this.giftig = neu({ color: '#c8ff9a', emissive: '#2a7a10', emissiveIntensity: 0.45 });
    this.verborgen = neu({ transparent: true, opacity: 0.3, color: '#a0a0ff', emissive: '#30208a', emissiveIntensity: 0.6 }); this.enttarnt = neu({ emissive: '#208a5a', emissiveIntensity: 0.4 }); this.gewaehlt = randlicht(new T.MeshLambertMaterial({ map, vertexColors: true, emissive: '#3a3010', emissiveIntensity: 0.6 }), '2.6, 2.2, 1.1', '1.6');
    this.wind = { zeit: { value: 0 }, stark: { value: 1 }, boe: { value: { x: 1, y: 1 } } }; // boe: Wind am linken und rechten Rand, eine Böe wandert von rechts nach links
    this.wiegt = randlicht(new T.MeshLambertMaterial({ map, vertexColors: true }), undefined, undefined, this.wind);
    this.tuerme = tuerme;
    this.lager = new Map(); this.landschaften = new Landmodelle(randlicht, this.wind); this.land = null;
  }

  /** Eigene Oberflächen der Türme. Ohne die Datei aus Blender sind es die gemeinsamen. Auf dem Handy ist das Bild halb so groß. */
  turmstoffe(klein) {
    if (!this.tuerme) { [this.turmstoff, this.turmGewaehlt, this.turmGut, this.turmSchlecht] = [this.stoff, this.gewaehlt, this.gut, this.schlecht]; return; }
    const { farbe, haut } = this.tuerme.bilder(klein), neu = (o, ...rand) => this.tuerme.blank(randlicht(new T.MeshLambertMaterial({ map: farbe, vertexColors: true, ...o }), ...rand), haut);
    this.turmhaut = haut; this.turmstoff = neu({}); this.turmGewaehlt = neu({ emissive: '#3a3010', emissiveIntensity: 0.6 }, '2.6, 2.2, 1.1', '1.6'); this.turmGut = neu({ transparent: true, opacity: 0.72, emissive: '#1f7a2a', emissiveIntensity: 0.5 }); this.turmSchlecht = neu({ transparent: true, opacity: 0.6, color: '#ff8a80', emissive: '#a01410', emissiveIntensity: 0.7 }); this.glaette();
  }
  /** Glanz und feine Unebenheiten nur in der feinen Grafik, sie kosten je Bildpunkt Rechenzeit. */
  glaette() { if (this.tuerme) for (const m of [this.turmstoff, this.turmGewaehlt, this.turmGut, this.turmSchlecht]) { m.color.set(m === this.turmSchlecht ? '#ff8a80' : '#ffffff').multiplyScalar(this.grob ? 1.34 : 1.2); // aus der Ferne sollen sich die Türme klar vom Boden abheben
      m.normalMap = this.grob ? null : this.turmhaut; m.needsUpdate = true; } }

  hole(schluessel, baue) { const k = this.grob ? `${schluessel} grob` : schluessel; if (!this.lager.has(k)) { setzeGrob(!!this.grob); this.lager.set(k, baue()); } return this.lager.get(k); }
  /** Oberflächen, die Türme und Figuren tragen. Sie werden gebündelt gezeichnet. */
  get stoffe() { return [this.stoff, this.heldstoff, this.blitz, this.eisig, this.geisterhaft, this.spiegelhaft, this.giftig, this.verborgen, this.enttarnt, this.gewaehlt, ...(this.tuerme ? [this.turmstoff, this.turmGewaehlt] : []), ...(this.fremde ? Object.values(this.fremde.stoffe(randlicht)) : [])]; }
  netz(form, stoff = this.stoff) { const m = new T.Mesh(form, stoff); m.castShadow = m.receiveShadow = true; return m; }

  /** Alle Formen eines Turms. Was in Blender gebaut ist, ersetzt das Teil aus dem Baukasten. */
  baueTurm(art, rang, weg, spez = null) {
    const stufe = Math.min(rang, 5); // über VI bleibt der Turm gleich und bekommt Schmuck dazu
    const heldenbau = HBAU[art], meister = !heldenbau && stufe > 2 && weg !== null, st = Math.min(stufe, 2), neu = this.tuerme?.kennt(art) && !heldenbau, blender = (teil) => neu && this.tuerme.hole(`${art}-${st}-${teil}`, this.grob), eigen = meister ? WEG[art][weg](stufe - 3) : {}, bau = heldenbau || rang < 3 ? null : AUSBAU[art] ? AUSBAU[art](rang - 3, spez ?? 0, weg) : weg !== null && MEISTER[art] ? MEISTER[art](rang - 3, spez ?? 0, weg) : null; // eigene Ausbauform statt des gemeinsamen Schmucks
    const m = heldenbau ? heldenbau(st, this.baufarben[art]) : { ...TURM[art](st), ...(neu ? Object.fromEntries(['fest', 'dreh'].map((n) => [n, blender(n)]).filter(([, f]) => f).map(([n, f]) => [n, [f]])) : {}), ...eigen, ...(bau ?? {}) }; if (bau?.sockel) m.fest = [...sockel(2, ELEMENT[art], bau.sockel), ...m.fest]; if (bau?.drehmehr && m.dreh) m.dreh = [...m.dreh, ...bau.drehmehr]; if (bau?.werkmehr) m.werke = [...(m.werke ?? []), ...bau.werkmehr];
    const { hoch: k, breit: b } = turmmass(m.hoehe ?? 1, stufe), farbe = ELEMENT[art], stellt = bau?.echt ? (f) => f : (f) => schlank(f, stufe); // jede Stufe ist höher und etwas breiter
    const hoch = Object.fromEntries(['kopf', 'muendung', 'hoehe', 'glanz'].filter((n) => m[n]).map((n) => [n, m[n] * k]));
    const fahne = meister && meisterfahne(weg, farbe), wehen = m.wehen ?? (fahne && fahne.wehen), fuege = (t, tief = 0.75) => verbinde(verschatte(t, 0.05, 0.42), tief), fest = [...m.fest, ...(m.zusatz ?? []), ...(bau?.mehr ?? []), ...(bau && rang > stufe ? rangzeichen(rang, spez ?? 0, art === 'falle') : []), ...(['barrikade', 'falle'].includes(art) || rang > stufe ? [] : marken(stufe, heldenbau ? null : weg)), ...(meister ? (this.tuerme ? this.tuerme.festung(Math.min(stufe, 5), weg, farbe, this.grob) : festung(stufe, weg, farbe)) : []), ...(fahne && !m.wehen ? fahne.fest : [])];
    const werke = (m.werke ?? []).map((w) => ({ ...w, ort: w.amKopf ? (w.eng ? schlankKopf : (o) => o)([w.ort[0] * b, w.ort[1] * k, w.ort[2] * b]) : bau?.echt ? w.ort : schlankOrt([w.ort[0] * b, w.ort[1] * k, w.ort[2] * b], stufe), teile: null, form: verbinde(w.teile, 0.9).scale(b, k, b) }));
    const z = heldenbau ? rang > 2 && heldenzier(rang, this.baufarben[art], m.hoehe * k) : !bau && rang > stufe && zier(rang, spez ?? 0, m.hoehe * k); if (z) hoch.hoehe = m.hoehe * k + (z.stern ? 0.1 : 0);
    return { zier: z && schlank(fuege(z.fest, 0.9), stufe), kreis: z && z.kreis && verbinde(z.kreis, 0.9), stern: z && z.stern && verbinde(z.stern, 0.95), ...m, ...hoch, werke, fest: stellt(fuege(fest, 0.76).scale(b, k, b)), dreh: m.dreh && schlank(fuege(m.dreh).scale(b, k, b), stufe, true), wehen: wehen && [verbinde(wehen[0], 0.9), schlankOrt([wehen[1][0] * b, wehen[1][1] * k, wehen[1][2] * b], stufe)], sehne: m.sehne && verbinde(m.sehne, 0.95).scale(b, k, 1), bolzen: m.bolzen && verbinde(m.bolzen, 0.9).scale(b, k, b), krone: !bau && meister && stufe > 3 && schlank(verbinde(this.tuerme ? this.tuerme.krone(Math.min(stufe, 5), weg, farbe, this.grob) : krone(stufe, weg, farbe), 0.9), stufe, true, 0.3), juwel: !bau && meister && stufe > 4 && verbinde([teil(zacke(0.13), 'kristall', farbe, [0, 0, 0], { s: [0.8, 1.7, 0.8], hell: 1.9, flach: true }), reifen(0.17, 0.015, 0, WEGMETALL[weg], 'gold', 1.4)], 0.9) };
  }
  /** weg: 0 oder 1 für den Meisterweg ab Stufe IV, sonst null. */
  turm(art, stufe, stoff = this.turmstoff, weg = null, spez = null) {
    const d = this.hole(`t-${art}-${stufe}-${weg}-${spez}`, () => { const neu = this.tuerme; setzeTurmbild(!!neu); setzeSockel(neu && ((...a) => neu.sockel('hsockel', ...a, this.grob))); setzeTurmsockel(neu && ((...a) => neu.sockel('tsockel', ...a, this.grob))); try { const t = KOMBIFORM[art] ? kombiform(this, art, stufe, spez) : this.baueTurm(art, stufe, weg, spez), oben = (f) => { f.computeBoundingBox(); return f.boundingBox.max.y; }; t.vor = schlankVor(t.vor ?? 0.5); t.juwelhoch = Math.min(t.hoehe + 0.32, Math.max(oben(t.fest), t.dreh ? t.kopf + oben(t.dreh) : 0) + 0.3); return t; } finally { setzeTurmbild(false); setzeSockel(null); setzeTurmsockel(null); } });
    const g = new T.Group(); g.add(this.netz(d.fest, stoff));
    if (d.dreh) { g.kopf = this.netz(d.dreh, stoff); g.kopf.position.set(0, d.kopf, d.vorn ?? 0); g.add(g.kopf); }
    if (d.sehne) { g.sehne = this.netz(d.sehne, stoff); g.sehne.castShadow = false; g.sehne.position.z = 0.125; g.sehne.scale.z = 0.32; g.bolzen = this.netz(d.bolzen, stoff); g.kopf.add(g.sehne, g.bolzen); }
    if (d.wehen) { g.tuch = this.netz(d.wehen[0], stoff); g.tuch.position.set(...d.wehen[1]); g.add(g.tuch); }
    g.werke = d.werke.map((w) => { const n = this.netz(w.form, stoff); n.position.set(...w.ort); if (w.dreh) n.rotation.set(...w.dreh); (w.amKopf ? g.kopf : g).add(n); return n; });
    if (d.krone) { g.krone = this.netz(d.krone, stoff); g.krone.position.y = d.hoehe * 0.62; g.add(g.krone); } if (d.juwel) { g.juwel = this.netz(d.juwel, stoff); g.juwel.position.y = d.juwelhoch; g.add(g.juwel); }
    if (d.zier) g.add(this.netz(d.zier, stoff)); if (d.kreis) { g.kreis = this.netz(d.kreis, stoff); g.kreis.position.y = d.hoehe * 0.4 + 0.1; g.add(g.kreis); } if (d.stern) { g.stern = this.netz(d.stern, stoff); g.stern.position.y = d.hoehe + 0.75; g.add(g.stern); }
    g.modell = d; return g;
  }

  /** Zeichen auf dem Weg: Dornenreihe, Kettenanker oder Wurzeln. Quer zur Laufrichtung, flach genug zum Durchlaufen. */
  wegzeichen(art) {
    const f = this.hole(`w-${art}`, () => WEGZEICHEN[art]()), g = new T.Group(); g.add(this.netz(verbinde(f, 0.9))); return g;
  }
  /** Ein fein modellierter Held. Rangzeichen kommen weiter aus dem Baukasten und sitzen dort, wo die Liste es sagt. */
  feinerHeld(art, f) {
    const g = new T.Group(), innen = new T.Group(), form = this.grob ? f.grob : f.voll, netz = (name) => { const m = this.netz(form[name], f.stoff); m.fein = f; return m; }; g.add(innen); g.innen = innen; const haut = hatHaut(art); if (haut) hautfigur(g, f, this.grob, art); else { g.rumpf = netz('rumpf'); innen.add(g.rumpf); }
    g.glieder = haut ? [] : Object.keys(form).filter((n) => n !== 'rumpf').map((n) => { const m = netz(n), ort = f.orte[n]; m.position.set(...ort); innen.add(m); return { m, ort, bewegung: n.replace(/\d+$/, ''), phase: f.phasen?.[n] ?? 0 }; });
    (RANGTEILE[art.slice(5)] ?? []).forEach((baue, i) => { const bewegung = `rang${i + 2}`, sitz = f[bewegung] ?? {}, m = this.netz(this.hole(`${bewegung}-${art}`, () => saettige(verbinde(verschatte(baue().flat(3)), 0.9), 1.12)), this.heldstoff), ort = sitz.ort ?? [0, 0, 0]; m.position.set(...ort); m.gross = sitz.gross ?? 1; m.scale.setScalar(m.gross); m.visible = false; (g.brustraum ?? innen).add(m); g.glieder.push({ m, ort, bewegung, phase: 0 }); });
    g.netze = [g.rumpf, ...g.glieder.map((x) => x.m)]; g.modell = f; g.art = art; return g;
  }
  /** Durchscheinende, bläuliche Fassung eines feinen Heldenmodells für Trugbild und Partner. Einmal je Modell gebaut. */
  geisterStoff(f) { return f.geist ??= new T.MeshLambertMaterial({ map: f.stoff.map, normalMap: f.stoff.normalMap, transparent: true, opacity: 0.74, color: '#b8dcff', emissive: '#1c4f88', emissiveIntensity: 0.6 }); }
  /** Baut die Formen einer Figur aus dem Baukasten Stück für Stück, damit sie beim ersten Auftritt schon im Lager liegen. */
  *bereite(art) {
    if (this.fein.kennt(art) || this.fremde?.kennt(art) || !GEGNER[art]) return; const grob = !!this.grob, k = grob ? `g-${art} grob` : `g-${art}`; if (this.lager.has(k)) return; setzeGrob(grob);
    const m = GEGNER[art](), form = (t) => saettige(verbinde(verschatte(t, 0.05, 0.4), 0.88), 1.2), glieder = []; yield; const rumpf = form(m.rumpf); yield; for (const [t, ...r] of m.glieder) { glieder.push([form(t), ...r]); yield; } if (!this.lager.has(k) && !!this.grob === grob) this.lager.set(k, { ...m, rumpf, glieder });
  }
  gegner(art) {
    const fein = this.fein.kennt(art) && this.fein.hole(art); if (fein) return this.feinerHeld(art, fein); if (this.fremde?.kennt(art)) return this.fremde.figur(art, this.grob, randlicht);
    const d = this.hole(`g-${art}`, () => { const m = GEGNER[art](), fuege = art.startsWith('held-') ? (t) => saettige(verbinde(verschatte(t), 0.9), 1.12) : (t) => saettige(verbinde(verschatte(t, 0.05, 0.4), 0.88), 1.2); return { ...m, rumpf: fuege(m.rumpf), glieder: m.glieder.map(([t, ...r]) => [fuege(t), ...r]) }; });
    const g = new T.Group(), innen = new T.Group(); g.add(innen); g.innen = innen; g.rumpf = this.netz(d.rumpf, art.startsWith('held-') ? this.heldstoff : this.stoff); innen.add(g.rumpf);
    g.glieder = d.glieder.map(([form, ort, bewegung, phase]) => { const m = this.netz(form, g.rumpf.material); m.position.set(...ort); if (['elite', 'risse', 'rang2', 'rang3'].includes(bewegung)) m.visible = false; innen.add(m); return { m, bewegung, phase, ort }; });
    g.netze = [g.rumpf, ...g.glieder.map((x) => x.m)]; g.modell = d; g.art = art; return g;
  }

  /** Ein getragenes Teil des Helden, einmal gebaut und danach aus dem Lager. */
  ausstattung({ key, baue }) { return this.netz(this.hole(`a-${key}`, () => saettige(verbinde(verschatte(baue()), 0.9), 1.12)), this.heldstoff); }

  schiesst(art) { return art in GESCHOSS; }
  geschoss(art) { return this.netz(this.hole(`s-${art}`, () => verbinde(GESCHOSS[art](), 0.9))); }
  natur(art) { const g = this.land?.formen[art]; if (g) return this.netz(g, this.land.stoff); return this.netz(this.hole(`n-${art}`, () => saettige(verbinde(verschatte(NATUR[art](), 0.09, 0.4), 0.55), ['tor', 'feuer', 'fackel', 'totem', 'eiskristall', 'lavastein', 'pilz', 'grabstein', 'ruine', 'wall', 'knochen', 'dickicht', 'dammstein', 'dammkopf', 'muehle', 'muehlrad', 'mine', ...Object.keys(BLICKFANG), ...Object.keys(NEUEWUCHS)].includes(art) ? 1 : 0.6))); }

  /** Körper und Flügel eines Tiers am Kartenrand. */
  tier(art) { return this.hole(`t-${art}`, () => { const q = TIERE[art], f = (t) => verbinde(verschatte(t(), 0.04, 0.3), 0.85); return { rumpf: f(q.rumpf), fluegel: q.fluegel && f(q.fluegel) }; }); }
  schar(form, n) { const m = new T.InstancedMesh(form, this.stoff, n); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); return m; }

  /** Gröbere Fassung einer Naturform, einmal gerechnet. */
  fern(form) { if (form.fern) return form.fern; if (form.index) return form; this.ferne ??= new Map(); let q = this.ferne.get(form); if (!q) this.ferne.set(form, q = vereinfache(form)); return q; }
  /** Viele gleiche Dinge in einem Zug zeichnen. orte: [x, y, z, größe, feste Drehung][] */
  menge(art, orte, klein = false) {
    const voll = this.natur(art).geometry, form = klein && this.grob && this.land?.formen[art] ? voll.fern ?? voll : klein && this.grob ? this.hole(`k-${art}`, () => vereinfache(voll, 0.055)) : voll, m = new T.InstancedMesh(form, this.land?.formen[art] ? (WIEGT.has(art) ? this.land.wiegt : this.land.stoff) : WIEGT.has(art) ? this.wiegt : this.stoff, orte.length), o = new T.Object3D(), c = new T.Color();
    orte.forEach(([x, y, z, s, dreh], i) => { const fest = dreh !== undefined; o.position.set(x, y, z); o.rotation.y = fest ? dreh : zufall(0, 6.3); o.scale.set(s, fest ? s : s * zufall(0.88, 1.18), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(0.17, zufall(0, 0.18), zufall(0.8, 1))); });
    m.castShadow = !klein; m.receiveShadow = true; m.computeBoundingSphere(); return m;
  }
}
