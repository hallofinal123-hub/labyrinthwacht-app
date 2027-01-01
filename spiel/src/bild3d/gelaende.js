// Gelände mit Klippen, Wald, Portal, Wegpunkten und Wasser. Einmal gebaut, danach nur noch bewegt.
import * as T from '../../lib/three.min.js';
import { boden, Wegkarte, Lichtkarte, Grundkarte, weich, kreisTextur, zufall } from './texturen.js';

import { LANDSCHAFT, grundart } from './landschaften.js';
import { HAUCH } from './blickfang3d.js';
import { Leben } from './leben3d.js';
import { Szenen } from './szenen.js';
import { MACHART, Weg3D, gerundet } from './wege3d.js';
import { Relief, stelleRelief, SPIEGEL, STUFE } from './relief.js';

const sanft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Farbe eines Teichs: Rand, Tiefe, dazu wie stark er leuchtet und was am Ufer passiert. */
const TEICH = { see: ['#3f9aa8', '#0f4668'], oase: ['#5ad0c0', '#0f7480'], sumpf: ['#2f6a58', '#0a2426'], eis: ['#e8f6ff', '#8cc4e0'], lava: ['#ffd04a', '#e03a06'] };
/** Schattenradius der Dinge, die Licht wegnehmen. */
const SCHATTEN = { tanne: 0.8, schneetanne: 0.8, baum: 0.85, palme: 0.5, busch: 0.38, fels: 0.5, schneefels: 0.5, sandfels: 0.5, dunkelfels: 0.5, lavastein: 0.5, ruine: 0.5, obelisk: 0.75, basalt: 0.75, krummbaum: 0.6, totbaum: 0.5, eisnadel: 0.7, eiskristall: 0.4, grabstein: 0.4, pilz: 0.4, stumpf: 0.5, kaktus: 0.35, muehle: 1.3, herbstbaum: 0.85, goldtanne: 0.6, sternkristall: 0.45, nachtfels: 0.5, schwebfels: 0.8, strandfels: 0.5 };
const KLEIN = new Set(['gras', 'schneegras', 'duerrgras', 'moorgras', 'wildblume', 'blume', 'farn', 'kiesel', 'fliegenpilz', 'schilf', 'seerose', 'laubhaufen', 'nachtgras', 'muschel']);
/** Das Wachtfeuer im Wasser: ein gebrochener warmer Streifen, der auf den Betrachter zuläuft. */
const SPIEGELUNG = `vec3 schimmer(vec3 c, vec2 p, vec3 s, float t){ if (s.z < .01) return c; vec2 d = p - s.xy; float bruch = sin(p.y*7.3 - t*1.1 + sin(p.x*2.1 + t*.5)*1.2), quer = d.x + bruch*.16 + sin(p.y*2.7 + t*.6)*.1; return mix(c, vec3(1.9, .82, .16), min(.85, exp(-quer*quer*2.6)*smoothstep(-.4, .6, d.y)*exp(-max(d.y, 0.)*.28)*(.12 + .88*smoothstep(-.1, .8, bruch))*s.z)); }`;
/** Teilt viel Bewuchs in Felder, damit der Grafikchip weglassen kann, was außerhalb des Bildes steht. */
const FELD = 14, stuecke = (orte) => { if (orte.length < 30) return [orte]; const l = {}; for (const o of orte) (l[`${Math.floor(o[0] / FELD)} ${Math.floor(o[2] / FELD)}`] ??= []).push(o); return Object.values(l); };
const wirbelForm = `varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

/** Bodennetz, das nur dort fein ist, wo das Gelände Falten hat. Ebene Kacheln bekommen einen Fächer, dessen Rand zu feinen Nachbarn passt. */
export function netzform(B, H, fein, zart, hoehe) {
  const ort = [], drei = [], nummer = new Map(), W = B * fein + 1, punkt = (i, j) => { const k = j * W + i; let n = nummer.get(k); if (n === undefined) { n = ort.length / 3; nummer.set(k, n); const x = i / fein - B / 2, z = j / fein - H / 2; ort.push(x, hoehe(x, z), z); } return n; };
  const hh = new Float32Array(W * (H * fein + 1)); for (let j = 0; j <= H * fein; j++) for (let i = 0; i < W; i++) hh[j * W + i] = hoehe(i / fein - B / 2, j / fein - H / 2);
  const glatt = new Uint8Array(B * H); // eben genug, dass zwei Dreiecke reichen
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { const h = (i, j) => hh[(y * fein + j) * W + x * fein + i], [a, b, c, d] = [h(0, 0), h(fein, 0), h(0, fein), h(fein, fein)]; let weit = 0; for (let j = 0; j <= fein; j++) for (let i = 0; i <= fein; i++) { const u = i / fein, v = j / fein; weit = Math.max(weit, Math.abs(h(i, j) - (a * (1 - u) + b * u) * (1 - v) - (c * (1 - u) + d * u) * v)); } glatt[y * B + x] = weit < zart; }
  const ist = (x, y) => x < 0 || y < 0 || x >= B || y >= H || glatt[y * B + x];
  for (let y = 0; y < H; y++) for (let x = 0; x < B; x++) { const X = x * fein, Y = y * fein;
    if (!glatt[y * B + x]) { for (let j = 0; j < fein; j++) for (let i = 0; i < fein; i++) { const a = punkt(X + i, Y + j), b = punkt(X + i, Y + j + 1), c = punkt(X + i + 1, Y + j + 1), d = punkt(X + i + 1, Y + j); drei.push(a, b, d, b, c, d); } continue; }
    const rand = [], seite = (grobe, f) => { for (let i = 0; i < fein; i += grobe ? fein : 1) rand.push(punkt(...f(i))); }; // gegen den Uhrzeiger, von oben gesehen
    seite(ist(x - 1, y), (i) => [X, Y + i]); seite(ist(x, y + 1), (i) => [X + i, Y + fein]); seite(ist(x + 1, y), (i) => [X + fein, Y + fein - i]); seite(ist(x, y - 1), (i) => [X + fein - i, Y]);
    if (rand.length === 4) { drei.push(rand[0], rand[1], rand[3], rand[1], rand[2], rand[3]); continue; }
    const m = ort.length / 3; ort.push((X + fein / 2) / fein - B / 2, hoehe((X + fein / 2) / fein - B / 2, (Y + fein / 2) / fein - H / 2), (Y + fein / 2) / fein - H / 2); rand.forEach((r, i) => drei.push(m, r, rand[(i + 1) % rand.length]));
  }
  const form = new T.BufferGeometry(); form.setAttribute('position', new T.Float32BufferAttribute(ort, 3)); form.setIndex(drei); form.computeVertexNormals(); return form;
}

export class Gelaende {
  constructor(feld, modelle, buehne, art) { const grob = this.grob = modelle.grob; this.modelle = modelle;
    const szene = this.gruppe = new T.Group(); buehne.add(szene); const l = this.l = LANDSCHAFT[art]; this.glitzer = []; this.blickfang = feld.blickfang;
    const reihe = [...Array(feld.h).keys()].find((y) => { let n = 0; for (let x = 0; x < feld.b; x++) n += feld.sperre[y * feld.b + x]; return n > feld.b * 0.7; }); this.damm = l.bach && reihe !== undefined ? reihe + 0.5 - feld.h / 2 : null; this.dammreihe = this.damm === null ? -1 : reihe;
    this.b = feld.b; this.h = feld.h; this.seite = Math.max(40, feld.h + 21, feld.b + 15); this.flaeche = feld.b * feld.h / 154; this.umfang = (feld.b + feld.h) / 25; // Boden und Bewuchs wachsen mit der Karte
    this.relief = feld.hoehe ? new Relief(feld, grob ? 1 / 3 : 0.25) : null; stelleRelief(this.relief); // sichtbare Höhen
    this.zeit = { value: 0 }; this.raster = { value: 0 };
    // Licht der Nachtwache: uNacht = [Wachtfeuer, Reichweite des Rettungsscheins, seine Stärke], uTore = Kühle je Tor, uSpiegel = [x, z, Stärke] des Feuers im Wasser
    this.nacht = { value: new T.Vector3(0.5, 0, 0) }; this.torlicht = { value: new T.Vector2() }; this.spiegel = { value: new T.Vector3() }; this.laterne = { value: new T.Vector4(0, 0, 0, 0) }; this.kruste = { value: 0.5 };
    const w = (x, y) => [x + 0.5 - feld.b / 2, y + 0.5 - feld.h / 2];
    this.teiche = (l.teich?.orte ?? []).map(([s, z, r]) => ({ x: s * (feld.b / 2 + 0.95 + r), z: z * feld.h / 14, r })); this.tore = feld.starts.map(([x, y]) => { const [a, c] = w(x, y), dreh = y === 0 ? 0 : x === 0 ? Math.PI / 2 : -Math.PI / 2; return { x: a - Math.sin(dreh) * 0.22, z: c - Math.cos(dreh) * 0.22, dreh }; }); const oben = this.tore.filter((t) => !t.dreh); this.torX = oben[0]?.x ?? 99; this.teiche = this.teiche.filter((t) => !this.tore.some((q) => q.dreh && Math.hypot(q.x - t.x, q.z - t.z) < t.r + 2.6)); const torX = oben.length > 1 ? 0 : oben[0]?.x ?? 0, hier = this.hinten = torX > -0.6 ? -1 : 1; // hinten immer dort, wo das Tor nicht steht: das ist der Teil, den man auf dem Handy sieht
    if (l.teich && !oben.some((t) => Math.abs(t.x - hier * feld.b * 0.29) < 2.6)) this.teiche.push({ x: hier * feld.b * 0.29, z: -feld.h / 2 - 2.25, r: 1.15 }); this.fall = this.damm === null ? null : feld.b / 2 + 2.95;
    this.baueBoden(feld, szene, art); this.baueWetter(szene); this.pflanze(feld, modelle, szene, w); if (this.damm !== null) this.baueMuehle(modelle, szene);

    for (const t of this.tore) { const tor = modelle.natur('tor'); tor.gemeinsam = true; t.y = this.grundbei(t.x, t.z); tor.position.set(t.x, t.y, t.z); tor.rotation.y = t.dreh; szene.add(tor); }
    const wirbelstoff = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: this.zeit }, vertexShader: wirbelForm,
      fragmentShader: `varying vec2 v; uniform float t; void main(){ float r = length(v), a = atan(v.y,v.x); float s = sin(a*3. + r*9. - t*3.)*.5+.5, q = sin(a*5. - r*14. + t*4.)*.5+.5; vec3 c = mix(vec3(.16,.02,.36), vec3(.78,.36,1.), s*s) + vec3(.9,.7,1.)*pow(q,6.)*.5 + vec3(.9,.75,1.)*smoothstep(.45,0.,r)*.6; gl_FragColor = vec4(c*c*1.7, smoothstep(1.,.8,r));\n#include <colorspace_fragment>\n}` });
    for (const t of this.tore) { const wirbel = new T.Mesh(new T.CircleGeometry(0.5, 32), wirbelstoff); wirbel.scale.set(0.92, 1.18, 1); wirbel.position.set(t.x, 0.64 + t.y, t.z); wirbel.rotation.y = t.dreh; szene.add(wirbel); if (this.torlampen?.length > 1) continue; const violett = new T.PointLight('#b45cff', 5, 4); violett.position.set(t.x + Math.sin(t.dreh) * 0.72, 0.8, t.z + Math.cos(t.dreh) * 0.72); szene.add(violett); (this.torlampen ??= []).push(violett); }
    for (const q of feld.blickfang) { const m = modelle.natur(q.art), [x, z] = [q.x + q.b / 2 - feld.b / 2, q.y + q.h / 2 - feld.h / 2]; m.gemeinsam = true; m.position.set(x, 0, z); szene.add(m); }
    this.hauch = feld.blickfang.flatMap((q) => (HAUCH[q.art] ?? []).map(([x, y, z, farbe, n]) => ({ x: x + q.x + q.b / 2 - feld.b / 2, y, z: z + q.y + q.h / 2 - feld.h / 2, farbe, n })));

    for (const z of feld.zielorte) { const [fx, fz] = w(...z), feuer = modelle.natur('feuer'); feuer.gemeinsam = true; feuer.position.set(fx, this.grundbei(fx, fz), fz); szene.add(feuer); (this.feuerstellen ??= []).push({ x: fx, z: fz }); } const [zx, zz] = w(...feld.zielorte.at(-1));
    this.glut = new T.PointLight('#ff8a2e', 6, 5); this.glut.position.set(zx, 0.9, zz); szene.add(this.glut); this.feuer = { x: zx, z: zz }; this.spiegel.value.set(zx, zz, 0);

    if (feld.etappen.length > 1 && feld.routen) this.baueFronten(feld, modelle, szene, w); this.kreise = (feld.routen ? [] : feld.etappen.slice(0, -1)).map(([x, y], i) => {
      const [kx, kz] = w(x, y), m = new T.Mesh(new T.PlaneGeometry(0.98, 0.98), new T.MeshBasicMaterial({ map: kreisTextur(i + 1), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.set(kx, 0.062, kz); szene.add(m); return m;
    });
    this.leben = new Leben(modelle, this, grundart(art), (x, z) => this.belegt(x, z, 0.35)); this.szenen = new Szenen(this, grundart(art));
  }

  /** Höhe des Bodens an einer Stelle des Felds. */
  grundbei(x, z) { return this.relief ? this.relief.bei(Math.min(this.b / 2, Math.max(-this.b / 2, x)), Math.min(this.h / 2, Math.max(-this.h / 2, z))) : 0; }

  /** Höhe außerhalb des Felds: hinten und seitlich Klippen, vorn fällt es zum Wasser ab. */
  hoehe(x, z) {
    if (this.relief) { const d = Math.hypot(Math.max(0, Math.abs(x) - this.b / 2), Math.max(0, Math.abs(z) - this.h / 2)); return d ? this.klippe(x, z) + this.grundbei(x, z) * (1 - sanft(0, 0.7, d)) : this.grundbei(x, z); } return this.klippe(x, z);
  }
  klippe(x, z) {
    const seite = Math.max(0, Math.abs(x) - this.b / 2 - 0.35), hinten = Math.max(0, -z - this.h / 2 - 0.3), vorn = Math.max(0, z - this.h / 2 - 0.45);
    const welle = Math.sin(x * 0.9 + z * 0.6) * 0.5 + Math.sin(z * 1.3 - x * 0.4) * 0.5, d = Math.hypot(seite, hinten) + welle * 0.16;
    const hoch = seite + hinten > 0 ? sanft(0.15, 0.75, d) * 1.05 + sanft(3.1, 3.9, d) * 1.3 + sanft(1, 6, d) * welle * 0.35 : 0;
    let y = hoch * (1 - sanft(0, 2.4, vorn)) - sanft(0.1, 1.1, vorn + welle * 0.12) * 1.3; for (const t of this.teiche) { const q = Math.hypot(x - t.x, z - t.z) / t.r; if (q < 1.65) y += (0.79 - y) * (1 - sanft(1.2, 1.65, q)); } if (this.damm === null || this.damm === undefined) return y;
    const ufer = sanft(0.75, 1.7, Math.abs(z - this.damm - Math.sin(x * 0.5) * 0.15)); return y * ufer - (1 - ufer) * (0.75 * sanft(0.1, 0.7, seite) - 1.6 * sanft(-0.15, 0.1, x - this.fall)); // Bachbett links und rechts vom Damm
  }

  baueBoden(feld, szene, art) { const { grob } = this;
    const form = netzform(this.seite + 2, this.seite, grob ? 3 : 4, grob ? 0.05 : 0.015, (x, z) => this.hoehe(x, z));
    const land = this.modelle.land, eigen = this.l.land ?? {}, farbe3 = (v) => `vec3(${v.map((q) => q.toFixed(3)).join(', ')})`, [kuehl, warm] = eigen.wiese ?? [[1, 1.02, 0.95], [1.3, 1.16, 0.9]], t = land ? { ...land.boden } : boden(this.l), rand = 2, bau = land ? MACHART[art] : null, landboden = this.landboden = !!land, grund = this.grund = new Grundkarte(this.seite), karte = this.karte = (this.texturen = t, t.grund = grund.textur, new Wegkarte(feld.b + rand * 2, feld.h + rand * 2)), licht = this.licht = new Lichtkarte(feld.b + rand * 2, feld.h + rand * 2, rand);
    const stoff = new T.MeshLambertMaterial({ color: '#fff' });
    stoff.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { tGras: { value: t.gras }, tFels: { value: t.fels }, tErde: { value: t.erde ?? null }, tPflaster: { value: t.pflaster }, tMaske: { value: karte.textur }, tGrund: { value: grund.textur }, tLicht: { value: licht.textur }, uNacht: this.nacht, uTore: this.torlicht, uRaster: this.raster, uZeit: this.zeit, uFeld: { value: new T.Vector2(feld.b, feld.h) }, uStart: { value: this.torX }, uOrt: { value: new T.Vector2(feld.start[0] * 1.7 + feld.etappen[0][1], feld.etappen[0][0] * 2.3 + feld.start[1]) } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt; varying vec3 vNorm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOrt = position; vNorm = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt; varying vec3 vNorm; uniform sampler2D tGras, tFels, tPflaster, tErde, tMaske, tGrund, tLicht; uniform vec3 uNacht; uniform vec2 uTore; uniform float uRaster, uZeit; uniform vec2 uFeld, uOrt; uniform float uStart;')
        .replace('#include <map_fragment>', `
          vec2 q = vOrt.xz + uFeld*.5;
          ${land ? `float gross = sin(vOrt.x*.61 + sin(vOrt.z*.43)*1.7)*sin(vOrt.z*.53 - sin(vOrt.x*.37)*1.5);
          vec3 gras = mix(texture2D(tGras, vOrt.xz*.25).rgb, texture2D(tGras, vec2(vOrt.z, -vOrt.x)*.185 + .37).rgb, smoothstep(-.35, .35, gross + sin(vOrt.x*1.7 + vOrt.z*1.3)*.2))*mix(${farbe3(kuehl)}, ${farbe3(warm)}, smoothstep(-.7, .8, sin(vOrt.x*.29 + 1.)*sin(vOrt.z*.33 + uOrt.x))); float gh = gras.g*${(0.135 / land.mittel).toFixed(3)};
          vec4 stein = texture2D(tPflaster, vOrt.xz*.4); vec3 platten = stein.rgb*${(eigen.weg ?? 1.05).toFixed(2)}, erde = texture2D(tErde, vOrt.xz*.31).rgb, pflaster = ${bau ? `erde*${farbe3(bau.bett)}` : 'platten'}, fels = texture2D(tFels, vec2(vOrt.x + vOrt.z, vOrt.y*1.3)*.4).rgb*${farbe3(eigen.fels ?? [1.55, 1.48, 1.34])};` : `vec3 gras = mix(texture2D(tGras, vOrt.xz*.2).rgb, texture2D(tGras, vOrt.xz*.07+.3).rgb, .5)*1.1, pflaster = texture2D(tPflaster, vOrt.xz*.42).rgb*1.12;
          vec3 fels = texture2D(tFels, vec2(vOrt.x + vOrt.z, vOrt.y*1.3)*.33).rgb*vec3(1.05,.98,.9), erde = vec3(${new T.Color(this.l.erde[0]).toArray().map((v) => v.toFixed(3))})*(.6 + gras.g*2.2);`}
          float m = texture2D(tMaske, (vec2(q.x, uFeld.y - q.y) + ${rand}.)/(uFeld + ${rand * 2}.)).r;
          // Jede Linie wird mindestens so weich wie ein Bildpunkt. Gemessen wird am stetigen Wert, nicht hinter fract.
          float mw = max(.03, fwidth(m)*.75), schraeg = (q.x + q.y)*1.9, fw = max(fwidth(schraeg), .001);
          float weg = smoothstep(.53 - mw, .53 + mw, m), kante = smoothstep(.23 - mw, .23 + mw, m)*(1. - weg);
          float fuge = mix(smoothstep(.09 - fw*.6, .09 + fw*.6, abs(fract(schraeg) - .5)), .82, smoothstep(.35, .8, fw));
          ${land ? `weg = smoothstep(.47 - mw, .53 + mw, m + (stein.a - .72)*.34*smoothstep(.98, .6, m)); kante = 0.; float saum = smoothstep(.02, .42, m + (.17 - gh)*.9)*(1. - weg);
          vec3 c = mix(gras, erde*.85, saum*.9); c *= 1. - .35*smoothstep(.2, .5, m)*(1. - weg); c = mix(c, pflaster, weg);` : `vec3 c = mix(gras*(1. - .22*smoothstep(0., .2, m)), pflaster, weg);
          c = mix(c, fels*mix(.62, 1.3, fuge), kante);`}
           c = mix(c, erde*.8, smoothstep(${this.relief ? '-.66, -1.' : '-.12, -.6'}, vOrt.y)); vec3 grund = texture2D(tGrund, vec2(vOrt.x + ${(this.seite / 2).toFixed(1)}, ${(this.seite / 2).toFixed(1)} - vOrt.z)/${this.seite.toFixed(1)}).rgb;
          fels *= .82 + .3*smoothstep(.25, .75, sin(vOrt.y*11. + sin((vOrt.x + vOrt.z)*2.3)*.9)*.5 + .5); // Gesteinsschichten an den Klippen
          c = mix(fels, ${land ? 'mix(gras, c, smoothstep(.7, .95, normalize(vNorm).y))' : 'c'}, smoothstep(.62, .84, normalize(vNorm).y + ${land ? '(gh - .13)*1.6 + .3*smoothstep(-.1, .9, sin(vOrt.x*1.9 + vOrt.y*2.)*sin(vOrt.z*1.6 + 1.3) + .35*sin(vOrt.z*4.1 + vOrt.x*3.3))' : '(gras.g - .16)*.5'}));
          vec2 bw = max(fwidth(q), vec2(.001)), innen = smoothstep(-bw*.7, bw*.7, q)*smoothstep(-bw*.7, bw*.7, uFeld - q);
          vec2 breit = clamp(vec2(.02), bw*.5, vec2(.5)), l2 = smoothstep(breit + bw*.8, max(breit - bw*.8, vec2(0.)), .5 - abs(fract(q) - .5))*min(vec2(1.), .02/breit);
          float linie = max(l2.x, l2.y)*innen.x*innen.y;
          float schach = mod(floor(q.x) + floor(q.y), 2.)*innen.x*innen.y;
          float fleck = smoothstep(.3, .85, sin(vOrt.x*.52 + sin(vOrt.z*.33 + uOrt.x)*1.9 + uOrt.y)*sin(vOrt.z*.47 - sin(vOrt.x*.29 + uOrt.y)*1.7 + uOrt.x) + (${land ? 'gh' : 'gras.g'} - .16)*1.2); // größere Stellen mit blankem Boden, jede Partie woanders
          float frei = 1. - max(weg, kante); c = mix(c, erde*1.05, fleck*${land ? `smoothstep(.75, .1, gh*3.)*${(eigen.kahl ?? 0.75).toFixed(2)}` : '.42'}*frei*innen.x*innen.y); c = mix(vec3(dot(c, vec3(.33))), c, mix(${this.l.satt.toFixed(2)}, .95, weg));
          c *= 1. - linie*frei*(${land ? (eigen.raster ?? 0.42).toFixed(2) : '.3'} + .06*uRaster) - schach*frei*(.035 + .05*uRaster);
          c += linie*frei*uRaster*vec3(.16, .17, .12);
          ${this.relief ? '{ float da = innen.x*innen.y, hh = clamp(vOrt.y/.6, -1., 1.)*da; c *= mix(vec3(1.), hh > 0. ? vec3(1.42, 1.34, 1.12) : vec3(.62, .72, .86), abs(hh)); vec3 nn = normalize(cross(dFdx(vOrt), dFdy(vOrt))); c *= 1. - .5*da*(1. - smoothstep(.45, .8, abs(nn.y))); } c = mix(c, fels*.95, smoothstep(.66, .84, vOrt.y)*innen.x*innen.y);' : ''} c *= 1. - .62*min(grund.r, 1.)*(1. - weg*.5); c += vec3(2.6, .62, .06)*grund.g*grund.g;
          float wolke = sin(vOrt.x*.31 + uZeit*.11 + sin(vOrt.z*.23)*1.7)*sin(vOrt.z*.37 - uZeit*.07 + sin(vOrt.x*.19)*1.9);
          c *= 1. - .2*smoothstep(.15, .75, wolke);
          ${this.l.glut ? `float riss = abs(sin(vOrt.x*1.3 + sin(vOrt.z*1.7)*1.2) + sin(vOrt.z*1.1 + sin(vOrt.x*.9)*1.5)), rand = 1. - step(0., q.x)*step(0., q.y)*step(q.x, uFeld.x)*step(q.y, uFeld.y);
          float rw = min(.3, fwidth(riss)); c = mix(c, vec3(.1,.05,.04), smoothstep(.2 + rw, .1, riss)*rand); c += vec3(3.4, .75, .08)*smoothstep(.1 + rw, .0, riss)*(.1/(.1 + rw))*rand*(.62 + .38*sin(uZeit*1.1 + (vOrt.x + vOrt.z)*.5)); c += vec3(.42, .1, .02)*smoothstep(.75, .1, riss)*rand*(.7 + .3*sin(uZeit*1.1 + (vOrt.x + vOrt.z)*.5));` : ''}
          ${this.l.flecken ? `float fl = smoothstep(.25, .8, sin(vOrt.x*1.05 + sin(vOrt.z*.8)*1.4)*sin(vOrt.z*1.2 + sin(vOrt.x*.7)*1.3) + .18), im = innen.x*innen.y; // warme Lichtflecken auf der Lichtung, kühler Rand unter den Bäumen
          c *= mix(vec3(.8,.9,1.02), mix(vec3(.94,.98,1.03), vec3(1.15,1.08,.87), fl), im);` : ''}
          ${this.l.strasse ? `float alt = smoothstep(1.05, .85, abs(vOrt.x - uStart + pow(max(0., -q.y - 1.7)/1.15, 2.)*.13 + sin(vOrt.z*2.)*.08))*smoothstep(.2, -.2, q.y); c = mix(c, ${land ? 'platten' : 'pflaster'}*.92, alt*.75);` : ''}
          ${bau?.glut ? `totalEmissiveRadiance += ${farbe3(bau.glut)}*smoothstep(.6, .95, m)*(.3 + .7*smoothstep(-.3, .9, sin(vOrt.x*2.1 + sin(vOrt.z*1.7)*1.3 + uZeit*.35)*sin(vOrt.z*2.3 - uZeit*.27)));` : ''} // Glut in den Fugen
          // Anfang und Ende des Wegs: kühles Streiflicht am Tor, honigwarme Steinkanten am Wachtfeuer. Folgt dem Weg, nicht der Luftlinie.
          vec4 licht = texture2D(tLicht, (vec2(q.x, uFeld.y - q.y) + ${rand}.)/(uFeld + ${rand * 2}.)); float korn = ${land ? '.55 + .75*smoothstep(.55, .95, stein.a)*weg' : '.75 + .3*weg'};
          float kuehl = licht.g*licht.g*uTore.x + licht.b*licht.b*uTore.y; c = mix(c, dot(c, vec3(.33))*vec3(.74, .72, 1.3), min(.7, kuehl*.7)); totalEmissiveRadiance += c*vec3(.42, .22, .95)*kuehl*korn*.55;
          float warm = licht.r*licht.r*uNacht.x + smoothstep(1. - uNacht.y - .26, 1. - uNacht.y + .2, licht.r)*smoothstep(.1, .5, licht.r)*uNacht.z; totalEmissiveRadiance += (c + .03)*vec3(1.55, .74, .2)*warm*korn;
          diffuseColor.rgb *= c;`);
    };
    const m = new T.Mesh(form, stoff); m.receiveShadow = true; m.castShadow = true; szene.add(m);
    if (bau) { this.weg3d = new Weg3D(bau, { fels: t.fels, licht: licht.textur, nacht: this.nacht, tore: this.torlicht, zeit: this.zeit, b: feld.b, h: feld.h, rand, grob }); szene.add(this.weg3d.netz); }
    const wasser = new T.Mesh(new T.PlaneGeometry(Math.max(70, feld.b + 44), 26), new T.ShaderMaterial({ transparent: true, uniforms: { t: this.zeit, uS: this.spiegel, f1: { value: new T.Color(this.l.wasser[0]) }, f2: { value: new T.Color(this.l.wasser[1]) } }, vertexShader: `varying vec2 v; void main(){ v = (modelMatrix*vec4(position,1.)).xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; uniform float t; uniform vec3 f1, f2, uS; ${SPIEGELUNG} void main(){ float a = sin(v.x*2.1+t)+sin(v.y*2.7-t*1.2)+sin((v.x+v.y)*1.6+t*.7); vec3 c = mix(f1, f2, a*.17+.5)*${this.l.glut ? '1.05' : '1.3'} + ${this.l.glut ? '.35' : '.65'}*mix(f2, vec3(1.), .55)*smoothstep(.74, .98, sin(v.x*4.3 + t + sin(v.y*3.1))*sin(v.y*8. - t*1.1 + sin(v.x*3.3)*1.2))*.45; float ufer = v.y - ${(feld.h / 2 + 0.98).toFixed(2)} + sin(v.x*1.1)*.07; c = mix(c, ${this.l.glut ? 'vec3(1.8, .7, .1)' : 'vec3(.88, .96, .97)'}, smoothstep(.09, .0, abs(ufer - .22 - .14*sin(t*.7 + v.x*.4)))*.5 + smoothstep(.16, .0, ufer)*.4); c = schimmer(c, v, uS, t); gl_FragColor = vec4(c, .92);\n#include <colorspace_fragment>\n}` }));
    wasser.rotation.x = -Math.PI / 2; wasser.position.set(0, -0.72, feld.h / 2 + 13); szene.add(wasser);
    if (this.damm !== null) this.baueBach(feld, szene); if (this.teiche.length) this.baueTeiche(szene);
  }

  /** Der Bach kommt rechts als Wasserfall herunter, läuft unter dem Damm durch und am Mühlrad vorbei. */
  baueBach(feld, szene) {
    const stoff = (faellt) => new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { t: this.zeit, f1: { value: new T.Color(this.l.wasser[0]) }, f2: { value: new T.Color(this.l.wasser[1]) } }, vertexShader: 'varying vec2 v; varying vec3 o; void main(){ v = uv; o = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; varying vec3 o; uniform float t; uniform vec3 f1, f2; void main(){ vec2 p = ${faellt ? 'vec2(o.y*1.1 + t*2.6, o.z*2.4)' : 'vec2(o.x + t*.9, o.z*2.1)'};
        float a = sin(p.x*2.3 + sin(p.y*2.1)*1.4)*sin(p.y*3.1 + sin(p.x*.9)*1.2), s = smoothstep(.45, .95, sin(p.x*4.1 + sin(p.y*5.)*1.3)*sin(p.y*6.3 + sin(p.x*1.7)));
        vec3 c = mix(f1, f2, a*.4 + .5)*1.35; c = mix(c, vec3(.92,.98,1.), ${faellt ? 's*.6 + .32' : 's*.42'}); c = mix(c, vec3(.95,1.,1.), ${faellt ? 'smoothstep(.75, 1., 1. - v.y)' : 'smoothstep(.36, .5, abs(v.y - .5) + a*.05)*.55'}); gl_FragColor = vec4(c, ${faellt ? 'smoothstep(.0, .06, .5 - abs(v.x - .5))*.95' : '.93'});\n#include <colorspace_fragment>\n}` });
    const fliesst = stoff(false), leg = (x, breit, y) => { const m = new T.Mesh(new T.PlaneGeometry(breit, 3.4), fliesst); m.rotation.x = -Math.PI / 2; m.position.set(x, y, this.damm); szene.add(m); };
    leg(-feld.b / 2 - 7.3, 14, -0.34); leg((feld.b / 2 + 0.3 + this.fall) / 2, this.fall - feld.b / 2 - 0.3, -0.34); leg(this.fall + 5, 10, 1.02);
    const f = new T.Mesh(new T.PlaneGeometry(2.3, 1.5), stoff(true)); f.rotation.set(0, -Math.PI / 2, 0); f.rotateX(-0.22); f.position.set(this.fall - 0.12, 0.36, this.damm); szene.add(f);
  }

  /** Teiche am Rand: See, Oase, Sumpf, Eis oder Lava. Ein Netz für alle. */
  baueTeiche(szene) {
    const art = this.l.teich.art, [rand, tief] = TEICH[art], m = new T.InstancedMesh(new T.CircleGeometry(1.12, 40), new T.ShaderMaterial({ transparent: true, uniforms: { t: this.zeit, uS: this.spiegel, uL: this.laterne, uKruste: this.kruste, f1: { value: new T.Color(rand) }, f2: { value: new T.Color(tief) } },
      vertexShader: 'varying vec2 v; varying vec2 o; void main(){ v = position.xy; vec4 w = instanceMatrix*vec4(position,1.); o = w.xz; gl_Position = projectionMatrix*modelViewMatrix*w; }',
      fragmentShader: `varying vec2 v, o; uniform float t, uKruste; uniform vec3 f1, f2, uS; uniform vec4 uL; ${SPIEGELUNG} void main(){ float r = length(v), w = sin(o.x*3.1 + t*.8 + sin(o.y*2.3))*sin(o.y*3.7 - t*.6 + sin(o.x*1.9)), rand = smoothstep(.55, 1.04, r + w*.05);
        ${art === 'lava' ? 'float k = abs(sin(o.x*2.1 + sin(o.y*2.7 + t*.25)*1.3) + sin(o.y*2.3 + sin(o.x*1.9 - t*.2)*1.5))/mix(.5, 1.55, uKruste); vec3 c = mix(vec3(.13,.03,.015), mix(f2, f1, smoothstep(.28, .0, k)), smoothstep(.62, .3, k))*(1.25 + .25*sin(t*1.3 + o.x)); c = mix(c, f2*1.5, smoothstep(.8, 1.02, r)*.8); float a = 1.;'
        : art === 'eis' ? 'float k = min(abs(sin(o.x*2.7 + o.y*1.3) + sin(o.y*3.1 - o.x*.9)), abs(sin(o.x*1.7 - o.y*2.9 + 1.) + sin(o.y*1.3 + o.x*3.3))); vec3 c = mix(f2, f1, .35 + w*.12*sin(1.) + rand*.6); c = mix(c, vec3(1.), smoothstep(.09, .02, k)*.75); c += vec3(.5)*pow(max(0., sin((o.x + o.y)*1.6 + t*.35)), 24.); float a = 1.;'
        : `vec3 c = mix(f2, f1, rand)*1.25; c += mix(f1, vec3(1.), .6)*smoothstep(.72, .98, sin(o.x*6.3 + t + sin(o.y*4.1))*sin(o.y*10. - t*1.2 + sin(o.x*5.3)*1.2))*${art === 'sumpf' ? '.22' : '.4'}; c *= 1. + w*.09; c = mix(c, vec3(.85,.95,.95), smoothstep(.92, 1.0, r + w*.03)*smoothstep(1.1, 1.0, r)*${art === 'sumpf' ? '.18' : '.5'}); float a = .94;`}
        ${art === 'lava' ? '' : 'c = schimmer(c, o, uS, t);'} ${art === 'sumpf' ? 'vec2 lq = (o - uL.xy)*vec2(1.5, .75) + vec2(sin(o.y*7. + uL.w)*.09, 0.); float lr = length(lq); c += vec3(.5, 1., .82)*(smoothstep(.34, .0, lr)*.55 + smoothstep(.12, .03, lr)*.5)*uL.z;' : ''}
        gl_FragColor = vec4(c, a*smoothstep(1.12, 1.06, r));\n#include <colorspace_fragment>\n}` }), this.teiche.length), o = new T.Object3D();
    this.teiche.forEach(({ x, z, r }, i) => { o.position.set(x, 0.86, z); o.rotation.set(-Math.PI / 2, 0, 0); o.scale.set(r, r * 1, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (art === 'lava') this.grund.fleck(x, z, r * 2.2, '#009000', 0.4); else this.grund.fleck(x, z, r * 1.35, '#a00000', 0.7); }); m.computeBoundingSphere(); m.eigen = true; szene.add(m);
  }

  /** Mühle und Rad stehen neben dem Feld und nehmen keinen Bauplatz weg. */
  baueMuehle(modelle, szene) {
    const x = -this.b / 2 - 1.5, z = this.damm, haus = modelle.natur('muehle'); haus.gemeinsam = true; haus.position.set(x - 0.5, Math.max(0, this.hoehe(x - 0.5, z - 1.9)) - 0.15, z - 1.75); haus.scale.setScalar(1.15); szene.add(haus);
    const rad = this.rad = modelle.natur('muehlrad'); rad.gemeinsam = true; rad.position.set(x, 0.3, z - 0.15); szene.add(rad); const klein = this.rad2 = modelle.natur('muehlrad'); klein.gemeinsam = true; klein.scale.setScalar(0.72); klein.position.set(this.b / 2 + 1.45, 0.08, z - 0.75); szene.add(klein);
  }

  /** Flüsse, Furten, Durchlässe und Ausbauten der Karten mit wechselnden Fronten. */
  baueFronten(feld, modelle, szene, w) {
    const ort = [], ecken = [], l = this.l, nass = (i) => feld.wasser[i] || feld.furt[i]; for (let i = 0; i < feld.b * feld.h; i++) if (nass(i)) { const x = i % feld.b, y = Math.floor(i / feld.b), [a, c] = w(x, y), h = feld.hoehe[i] * STUFE + (feld.wasser[i] ? SPIEGEL.wasser : SPIEGEL.furt), n = ort.length / 3; ort.push(a - 0.5, h, c - 0.5, a - 0.5, h, c + 0.5, a + 0.5, h, c + 0.5, a + 0.5, h, c - 0.5); ecken.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    if (ecken.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ort, 3)); g.setIndex(ecken); const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: this.zeit, f1: { value: new T.Color(l.wasser[0]) }, f2: { value: new T.Color(l.wasser[1]) } }, vertexShader: 'varying vec3 o; void main(){ o = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec3 o; uniform float t; uniform vec3 f1, f2; void main(){ vec2 p = vec2(o.x*2.1, o.z - t*.8); float a = sin(p.x*2.3 + sin(p.y*2.1)*1.4)*sin(p.y*3.1 + sin(p.x*.9)*1.2), s = smoothstep(.55, .97, sin(p.x*3.1 + sin(p.y*4.)*1.3)*sin(p.y*5.3 + sin(p.x*1.7))); vec3 c = mix(mix(f1, f2, a*.35 + .55)*1.35, vec3(.9, .97, 1.), s*.4); gl_FragColor = vec4(c, .74);\n#include <colorspace_fragment>\n}' })); m.renderOrder = 1; szene.add(m); }
    const stein = (l.hindernis.find((a) => a.includes('fels')) ?? 'fels'), haufen = (felder, art, mass) => { const g = new T.Group(); for (const [x, y] of felder) for (const [dx, dz, s] of [[-0.22, 0.05, 1], [0.24, -0.08, 0.8]]) { const [a, c] = w(x, y), m = modelle.natur(art); m.gemeinsam = true; m.position.set(a + dx, this.grundbei(a, c) - 0.05, c + dz); m.scale.setScalar(s * mass); m.rotation.y = x * 2.1 + dx * 9; g.add(m); } g.traverse((m) => { m.gemeinsam = true; }); szene.add(g); return g; };
    this.sperren = feld.paesse.map((p) => ({ zu: (f) => f.offen !== p.id, g: haufen(p.felder, stein, 1.05) }));
    for (const a of feld.karte.ausbauten ?? []) {
      if (a.art === 'platz') this.sperren.push({ zu: (f) => f.ausbau !== a.id, g: haufen(a.felder.filter((_, i) => i % 2 === 0), 'stumpf', 0.6) });
      else { const g = new T.Group(), holz = new T.MeshLambertMaterial({ color: '#8a6038' }), pf = new T.MeshLambertMaterial({ color: '#5c3f24' }), xs = a.felder.map((q) => q[0]), [x0] = w(Math.min(...xs), 0), [x1] = w(Math.max(...xs), 0), [, z] = w(0, a.felder[0][1]); for (let x = x0 - 0.6; x <= x1 + 0.6; x += 0.18) { const m = new T.Mesh(new T.BoxGeometry(0.15, 0.05, 0.72), holz); m.position.set(x, 0.07, z + Math.sin(x * 9) * 0.02); m.castShadow = m.receiveShadow = true; g.add(m); } for (const x of [x0 - 0.62, x1 + 0.62]) for (const s of [-0.4, 0.4]) { const m = new T.Mesh(new T.BoxGeometry(0.09, 0.5, 0.09), pf); m.position.set(x, 0.2, z + s); m.castShadow = true; g.add(m); } szene.add(g); this.sperren.push({ zu: (f) => f.ausbau === a.id, g }); }
    }
  }
  /** Zeigt, welcher Durchlass offen und welcher Ausbau gewählt ist. */
  stelleFronten(feld) { for (const s of this.sperren ?? []) s.g.visible = s.zu(feld); }

  /** Zeichnet den Weg neu, sobald das Labyrinth ihn verändert. */
  setzeWege(feld) {
    // Beim ersten Mal alles auf einmal, danach je Bild ein Teil. Jeder Teil lädt ein großes Bild auf die Grafikkarte, zusammen hält das am Wellenende an.
    const fluss = feld.fluss, an = feld.aktiv.join(), erst = this.weg === undefined || this.weg === null; if (this.weg === fluss && this.wegrest?.length) { this.wegrest.shift()(); return; }
    if (this.weg !== fluss) { this.weg = fluss; this.weg3dUhr = performance.now(); const linien = feld.strassen().map((l) => { const p = l.map(([x, y]) => [x + 0.5, y + 0.5]), t = feld.starts.find((q) => q[0] === l[0][0] && q[1] === l[0][1]), alle = t ? [t[1] === 0 ? [p[0][0], -0.5] : [p[0][0] + (t[0] === 0 ? -1 : 1), p[0][1]], ...p] : p; return this.weg3d ? gerundet(alle) : alle; }); this.wegrest = [() => this.karte.zeichne(linien.map((l) => l.map(([x, y]) => [x + 2, y + 2]))), () => this.weg3d?.zeichne(linien, (x, z) => this.grundbei(x, z)), () => { this.lichtwege = null; }]; if (!erst) return; for (const f of this.wegrest) f(); this.wegrest = []; } if (this.lichtwege !== an) { if (!erst && this.lichtneu !== an) { this.lichtneu = an; return; } this.lichtwege = this.lichtneu = an; this.licht.zeichne(feld.wege()); const da = [...new Set(feld.aktiv.map((nr) => feld.tore.indexOf(feld.routen[nr].tor)))]; this.lampentor = this.torlampen.map((lampe, i) => { const t = da[i % da.length], q = this.tore[t]; lampe.position.set(q.x + Math.sin(q.dreh) * 0.72, 0.8 + q.y, q.z + Math.cos(q.dreh) * 0.72); return t; }); } }
  setzeWeg(weg, neben) { const k = `${weg.join(' ')}|${neben ? neben.join(' ') : ''}`; if (k === this.weg) return; this.weg = k; const linien = [weg, ...(neben ? [neben] : [])].map((l) => { const p = l.map(([x, y]) => [x + 0.5, y + 0.5]), [x, y] = l[0], alle = [y === 0 ? [p[0][0], p[0][1] - 1] : [p[0][0] + (x === 0 ? -1 : 1), p[0][1]], ...p]; return this.weg3d ? gerundet(alle) : alle; }); this.karte.zeichne(linien.map((l) => l.map(([x, y]) => [x + 2, y + 2]))); this.weg3d?.zeichne(linien); this.licht.zeichne(weg, neben); }

  /** Bewuchs und Felsen am Rand, dazu die Hindernisse auf dem Feld. Welche Arten wachsen, steht in landschaften.js. */
  pflanze(feld, modelle, szene, w) {
    const l = this.landboden ? { ...this.l, ...this.l.land } : this.l, orte = {}, setze = (art, ...o) => (orte[art] ??= []).push(o), waehle = (liste, r) => liste.find(([, bis]) => r < bis)?.[0]; let n = 0;
    const frei = [...this.teiche.map(({ x, z, r }) => [x, z, r * 1.15]), ...this.tore.map((t) => [t.x - Math.sin(t.dreh) * 0.5, t.z - Math.cos(t.dreh) * 0.5, 0.95])], fang = new Set(feld.blickfang.flatMap((q) => Array.from({ length: q.b * q.h }, (_, i) => (q.y + Math.floor(i / q.b)) * feld.b + q.x + i % q.b))), belegt = (x, z, plus = 0) => frei.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + plus);
    const stein0 = l.hindernis.find((a) => a.includes('fels')) ?? 'fels'; for (let i = 0; i < feld.sperre.length; i++) if (feld.sperre[i] && feld.zu[i] && !fang.has(i)) { // nur echte Felsen: Tor, Wegpunkte und Wachtfeuer sind auch gesperrt, bleiben aber frei
      const kx = i % feld.b, ky = Math.floor(i / feld.b), [x, z] = w(kx, ky); if (feld.wasser?.[i] || feld.paesse?.some((p) => p.felder.some(([a, b]) => a === kx && b === ky))) continue; if (feld.grat?.[i]) { if (zufall() < 0.8) setze(stein0, x + zufall(-0.12, 0.12), this.grundbei(x, z) - 0.12, z + zufall(-0.2, 0.2), zufall(0.55, 0.85)); continue; } if (ky === this.dammreihe) { const links = kx > 0 && !feld.sperre[i - 1], rechts = kx < feld.b - 1 && !feld.sperre[i + 1]; setze(links || rechts ? 'dammkopf' : 'dammstein', x, 0, z, 1, rechts ? 0 : Math.PI); continue; } setze(l.hindernis[n++ % l.hindernis.length], x, this.grundbei(x, z), z, 0.74 + (n % 3) * 0.12); }
    const bx = feld.b / 2, hz = feld.h / 2, sx = this.torX; for (const q of feld.blickfang) this.grund.fleck(q.x + q.b / 2 - bx, q.y + q.h / 2 - hz, Math.max(q.b, q.h) * 0.62, '#a00000', 0.35);
    this.teiche.forEach(({ x, z, r }) => { for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + zufall(-0.12, 0.12), q = r * zufall(1.08, 1.3), art = l.teich.rand[i % l.teich.rand.length], px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (Math.abs(px) < feld.b / 2 + 0.5) continue; if (SCHATTEN[art] > 0.55 && Math.sin(a) > 0.2) continue; setze(art, px, this.hoehe(px, pz) - 0.04, pz, zufall(0.55, 0.95)); } if (l.teich.darauf) for (const [u, v] of [[-0.35, 0.3], [0.4, -0.2], [0.1, 0.6]]) setze(l.teich.darauf, x + u * r, 0.87, z + v * r, zufall(0.9, 1.3)); });
    (l.zeichen ?? []).forEach(([art, s], i, alle) => { for (let v = 0; v < 24; v++) { const x = (i % 2 ? 1 : -1) * (feld.b / 2 + zufall(1.3, 2.3)), z = -feld.h / 2 + (i + zufall(0.1, 0.9)) * feld.h / alle.length; if (belegt(x, z, 0.75)) continue; setze(art, x, this.hoehe(x, z) - 0.05, z, s); frei.push([x, z, 0.6 * s]); if (art === 'basalt') this.grund.fleck(x, z, 1.1, '#008800'); break; } });
    if (l.teich?.art === 'sumpf' && this.teiche.length) { const t = this.teiche.at(-1), x = t.x - Math.sign(t.x) * (t.r + 0.45), z = t.z - 0.5; setze('irrlaterne', x, this.hoehe(x, z) - 0.05, z, 1.05); frei.push([x, z, 0.5]); } // die schiefe Laterne, deren Spiegelbild im Wasser schaukelt
    (l.zeichen ?? []).slice(0, 2).forEach(([art, s], i) => { for (let v = 0; v < 30; v++) { const x = -this.hinten * zufall(1.4, bx - 0.3) * (i ? -1 : 1), z = -hz - zufall(1.3, 2.6); if (Math.abs(x - sx) < 1.3 || belegt(x, z, 0.6)) continue; setze(art, x, this.hoehe(x, z) - 0.05, z, s * 0.95); frei.push([x, z, 0.6 * s]); break; } });
    const ufer = l.teich ? l.teich.rand.filter((a) => a !== 'palme' && !(SCHATTEN[a] > 0.55)) : ['schilf', 'fels']; // Ufer vorn: Steine und Schilf, auf dem Wasser Seerosen
    const saum = Math.round(34 * feld.b / 11); for (let i = 0; i < saum; i++) { const x = -bx - 1 + (i + zufall()) * (feld.b + 2) / saum, z = hz + zufall(0.75, 1.35); if (ufer.length) setze(ufer[i % ufer.length], x, Math.max(-0.75, this.hoehe(x, z) - 0.05), z, zufall(0.4, 0.8)); }
    if (l.teich?.darauf || l.bach) for (let i = 0; i < 9; i++) setze('seerose', zufall(-bx, bx), -0.7, hz + zufall(1.7, 3.4), zufall(0.8, 1.3));
    for (let i = 0; i < 660 * this.umfang; i++) {
      const x = zufall(-bx - 11.5, bx + 11.5), z = zufall(-hz - 9, hz + 1.2), d = Math.max(Math.abs(x) - bx, -z - hz); if (d < 0.25 || (Math.abs(x - sx) < 1.1 && z < -hz && z > -hz - 1.6)) continue;
      const y = this.hoehe(x, z), nahBach = this.damm !== null && Math.abs(z - this.damm) < 2.9 && x < -bx && x > -bx - 3.4, steil = Math.abs(this.hoehe(x + 0.3, z) - y) + Math.abs(this.hoehe(x, z + 0.3) - y);
      if (nahBach || belegt(x, z, 0.1)) continue; if (steil > 0.22 || y < -0.1) { if (zufall() < 0.12) setze(l.hindernis.find((a) => a.includes('fels')) ?? 'fels', x, y - 0.1, z, zufall(0.5, 1)); continue; }
      const gross = d > 1.1 && !belegt(x, z, 0.6) && waehle(l.wuchs, zufall()); if (gross) { setze(gross, x, y - 0.05, z, zufall(0.8, 1.25)); continue; }
      const klein = waehle(l.klein, zufall()); if (klein) setze(klein, x, y, z, zufall(0.55, 1.1));
    }
    const bachnah = (z) => this.damm !== null && Math.abs(z - this.damm) < 1.75; // dichter Unterwuchs dort, wo die Kamera hinsieht
    for (let i = 0; i < (l.n ?? 0) * this.umfang; i++) { const s = i % 5, x = s < 4 ? (s % 2 ? 1 : -1) * (bx + 0.25 + zufall() ** 1.5 * 4.6) : zufall(-bx, bx), z = s < 4 ? zufall(-hz - 1, hz + 0.3) : -hz - zufall(0.3, 3); if (belegt(x, z) || bachnah(z) || (s === 4 && Math.abs(x - sx) < 1)) continue; const y = this.hoehe(x, z); if (y < -0.1 || Math.abs(this.hoehe(x + 0.2, z) - y) > 0.24) continue; setze(waehle(l.unterholz, zufall()), x, y - 0.01, z, zufall(0.7, 1.25)); }
    const stein = l.hindernis.find((a) => a.includes('fels')) ?? 'fels', gruenzeug = l.unterholz[0][0]; // Felsen und Büschel brechen die Klippenkante auf
    const kante = Math.round(74 * feld.h / 14); for (let i = 0; i < kante; i++) { const v = i % 2 ? 1 : -1, z = -hz + (i + zufall(0, 1.4)) * feld.h / kante, q = zufall(), x = v * (bx + 0.5 + q * 0.75); if (bachnah(z) || belegt(x, z)) continue; if (i % 3) setze(i % 3 === 1 && l.unterholz.some(([a]) => a === 'farn') ? 'farn' : gruenzeug, x, this.hoehe(x, z) - 0.03, z, zufall(0.8, 1.4)); else setze(stein, x, this.hoehe(x, z) - 0.12, z, zufall(0.45, 1.05)); }
    const dicht = zufall(0, 9), wiese = (x, z) => Math.sin(x * 0.7 + dicht + Math.sin(z * 0.5) * 1.6) * Math.sin(z * 0.62 - dicht) > zufall(-0.75, 0.55); // Halme stehen in Flecken, nicht überall gleich dicht
    for (let i = 0; i < 400 * this.flaeche; i++) { const halm = waehle(l.feld, zufall()), x = zufall(-bx, bx), z = zufall(-hz, hz), kx = Math.abs(((x + bx) % 1) - 0.5), kz = Math.abs(((z + hz) % 1) - 0.5); const kachel = Math.floor(z + hz) * feld.b + Math.floor(x + bx); if (Math.max(kx, kz) > 0.44 && wiese(x, z) && !fang.has(kachel) && !(this.relief && (feld.wasser[kachel] || feld.furt[kachel] || feld.grat[kachel]))) setze(halm, x, this.grundbei(x, z), z, zufall(0.45, 0.8)); }
    for (const [x, z] of [[-bx - 0.05, hz + 0.35], [bx + 0.05, hz + 0.35], ...this.tore.flatMap((t) => [-1, 1].map((v) => t.dreh ? [t.x - Math.sin(t.dreh) * 0.63, t.z + v * 1.4] : [t.x + v * 1.4, -hz - 0.35]))]) setze('fackel', x, Math.max(-0.1, this.hoehe(x, z)), z, 0.85);
    this.flammen = orte.fackel.map(([x, y, z]) => [x, y + 0.98, z]);
    this.motive(setze, sx, hz); if (orte.eiskristall) this.glitzer = orte.eiskristall.map(([x, y, z, s]) => [x, y + 0.75 * s, z]);
    this.belegt = belegt; this.orte = orte; if (this.damm !== null) this.grund.fleck(-bx - 2, this.damm - 1.9, 1.7, '#b00000');
    this.gruen = []; this.mengen = []; for (const [art, o] of Object.entries(orte)) { const r = SCHATTEN[art]; if (r) for (const [x, , z, s] of o) this.grund.fleck(x, z, r * s * 1.15, '#c00000', 0.15); for (const teil of KLEIN.has(art) ? [o] : stuecke(o)) { const m = modelle.menge(art, teil, KLEIN.has(art)); m.alle = teil.length; if (r > 0.3) m.hoch = true; this.mengen.push(m); if (KLEIN.has(art)) this.gruen.push(m); szene.add(m); } } this.grund.textur.needsUpdate = true;
  }

  /** Nur für die Menüszene: Bäume und Felsen zwischen Kamera und Ziel verschwinden, solange das Menü offen ist. Ohne Kamera steht alles wieder da. */
  lichte(kamera = null, ziele = []) {
    const o = new T.Matrix4(), leer = new T.Matrix4().makeScale(0, 0, 0); for (const [m, i, alt] of this.gelichtet ?? []) { m.setMatrixAt(i, alt); m.instanceMatrix.needsUpdate = true; } this.gelichtet = []; if (!kamera) return;
    for (const m of this.mengen) if (m.hoch) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, o); const x = o.elements[12], z = o.elements[14]; if (ziele.some((q) => { const a = q.x - kamera.x, b = q.z - kamera.z, l = a * a + b * b, t = ((x - kamera.x) * a + (z - kamera.z) * b) / l; return t > 0 && t < 1.02 && Math.hypot(kamera.x + a * t - x, kamera.z + b * t - z) < 0.85; })) { this.gelichtet.push([m, i, o.clone()]); m.setMatrixAt(i, leer); m.instanceMatrix.needsUpdate = true; } }
  }

  /** Dünengrab: Säulenpaare und Trümmer zeigen, wo die alte Straße zum Tor herunterkam. */
  motive(setze, sx, hz) {
    if (!this.l.strasse || sx > 90) return; for (let i = 0; i < 6; i++) for (const v of [-1, 1]) { const x = sx - i * i * 0.13 + v * (0.95 + i * 0.05), z = -hz - 1.7 - i * 1.15; if ((i * 2 + v) % 5 !== 0) setze(i % 3 === 1 && v > 0 ? 'sandfels' : 'ruine', x, this.hoehe(x, z) - 0.05, z, 0.95 - i * 0.03); }
  }

  /** Wetter als eine einzige Punktwolke, die der Grafikchip selbst bewegt. */
  baueWetter(szene) { this.mass = { value: 500 }; this.wetter = this.l.wetter.map((w) => this.wolke(szene, w)); this.baueNebel(szene); }
  wolke(szene, { art, farben, n }) {
    const ort = new Float32Array(n * 3), rest = new Float32Array(n * 3), farbe = new Float32Array(n * 3), c = new T.Color();
    for (let i = 0; i < n; i++) { ort.set(art === 'gischt' ? [(i % 4 ? this.fall - 0.45 : -this.b / 2 - 1.5) + zufall(-0.3, 0.3), i % 4 ? -0.3 : -0.2, this.damm + zufall(-1.1, 1.1)] : [zufall(-13, 13), zufall(0, 7), zufall(-11, 11)], i * 3); rest.set([zufall(0, 6.3), zufall(0.6, 1.4), zufall(0.6, 1.3)], i * 3); c.set(farben[i % farben.length]); farbe.set([c.r, c.g, c.b], i * 3); }
    const f = new T.BufferGeometry(); f.setAttribute('position', new T.BufferAttribute(ort, 3)); f.setAttribute('rest', new T.BufferAttribute(rest, 3)); f.setAttribute('color', new T.BufferAttribute(farbe, 3));
    const bahn = {
      schnee: 'p.y = mod(p.y - t*.8*rest.y, 7.); p.x += sin(t*.5 + rest.x)*.7; a = .9; g = .085;',
      blaetter: 'p.y = mod(p.y - t*.45*rest.y, 7.); p.x = mod(p.x + 13. + t*.5 + sin(t*1.3 + rest.x)*.6, 26.) - 13.; p.z += cos(t + rest.x)*.4; a = .85; g = .1*(.5 + .5*abs(sin(t*2.5 + rest.x)));',
      pollen: 'p.y = .3 + mod(p.y*.5 + t*.09*rest.y, 3.); p.x += sin(t*.3*rest.y + rest.x)*1.1; p.z += cos(t*.27 + rest.x*2.)*.9; a = .28 + .34*sin(t*1.1 + rest.x*3.); g = .055;',
      treiben: 'p.x = mod(p.x + 13. + t*2.1*rest.y, 26.) - 13.; p.y = 1.15 + p.y*.06 + sin(t + rest.x)*.1; a = .5; g = .05;',
      irrlicht: 'p.y = 1.1 + sin(t*.6 + rest.x)*.35; p.x += sin(t*.23*rest.y + rest.x)*1.8; p.z += cos(t*.19*rest.y + rest.x*2.)*1.6; a = .45 + .3*sin(t*1.7 + rest.x*3.); g = .42;',
      gischt: 'float h = fract(t*.65*rest.y + rest.x); p += vec3(sin(rest.x*9.)*h*.75 - h*.2, h*(1.25 - h)*1.5*rest.z, cos(rest.x*7.)*h*.5); a = (1. - h)*.5; g = .16 + h*.3;',
      sand: 'p.x = mod(p.x + 13. + t*2.6*rest.y, 26.) - 13.; p.y = p.y*.3 + .1 + sin(t + rest.x)*.15; a = .4; g = .06;',
      funken: 'p.y = mod(p.y + t*.7*rest.y, 7.); p.x += sin(t*.9 + rest.x)*.5; a = (1. - p.y/7.)*(.6 + .4*sin(t*9. + rest.x*5.)); g = .075;',
      gluehwuermchen: 'p.y = .35 + p.y*.2 + sin(t*.7 + rest.x)*.3; p.x += sin(t*.35*rest.y + rest.x)*1.4; p.z += cos(t*.3*rest.y + rest.x*2.)*1.2; a = pow(.5 + .5*sin(t*1.4 + rest.x*3.), 2.); g = .13;',
    }[art], hell = ['funken', 'gluehwuermchen', 'irrlicht', 'pollen'].includes(art);
    const m = new T.Points(f, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: hell ? T.AdditiveBlending : T.NormalBlending, uniforms: { t: this.zeit, mass: this.mass },
      vertexShader: `attribute vec3 rest, color; uniform float t, mass; varying vec4 f; void main(){ vec3 p = position; float a, g; ${bahn} f = vec4(color*${hell ? '2.2' : '1.'}, a); vec4 q = modelViewMatrix*vec4(p, 1.); gl_Position = projectionMatrix*q; gl_PointSize = g*rest.z*mass/gl_Position.w; }`,
      fragmentShader: `varying vec4 f; void main(){ float r = length(gl_PointCoord - .5)*2.; float a = smoothstep(1., ${hell ? '0.' : '.35'}, r)*f.a; if (a < .01) discard; gl_FragColor = vec4(f.rgb, a);\n#include <colorspace_fragment>\n}` }));
    m.frustumCulled = false; m.renderOrder = 7; if (art !== 'gischt') m.scale.set(Math.max(1, (this.b + 15) / 26), 1, Math.max(1, (this.h + 8) / 22)); szene.add(m); m.alle = n; return m;
  }
  baueNebel(szene) {
    if (this.l.nebelbank) {
      const map = weich(); this.baenke = Array.from({ length: Math.round(9 * this.h / 14) }, (_, i) => { const b = new T.Mesh(new T.PlaneGeometry(7, 3.4), new T.MeshBasicMaterial({ map, color: this.l.nebelbank, transparent: true, opacity: 0.17, depthWrite: false })); b.rotation.x = -Math.PI / 2; b.position.set(zufall(-8, 8), 0.09 + i * 0.012, zufall(-0.57, 0.57) * this.h); b.renderOrder = 5; szene.add(b); return b; });
    }
  }

  /** Anteil des Wetters und des Unterwuchses, der gezeigt wird. */
  /** Beim Blick aufs ganze Feld genügen gröbere Formen, auf dem Handy sind sie nur wenige Bildpunkte groß. */
  stelleFern(an) { if (this.fern === an) return; this.fern = an; for (const m of this.mengen) { m.nah ??= m.geometry; m.geometry = an ? this.modelle.fern(m.nah) : m.nah; } }
  zierde(q, gruen = 1) { for (const w of this.wetter) w.geometry.setDrawRange(0, Math.round(w.alle * q)); for (const m of this.gruen) m.count = Math.ceil(m.alle * gruen); }

  /** Gibt alles wieder frei, bevor eine andere Karte gebaut wird. Gemeinsame Formen der Modelle bleiben. */
  raeumeAb() { this.gruppe.removeFromParent(); this.gruppe.traverse((m) => { if (m.isInstancedMesh && !m.eigen) m.dispose(); else if ((m.isMesh || m.isPoints) && !m.gemeinsam) { m.geometry.dispose(); for (const u of Object.values(m.material.uniforms ?? {})) u.value?.dispose?.(); m.material.map?.dispose(); m.material.dispose(); } }); this.licht.textur.dispose(); for (const [n, t] of Object.entries(this.texturen)) if (!this.landboden || n === 'grund') t.dispose(); this.karte.textur.dispose(); }

  bewege(zeit, dt, bauen, ruhig = false, wacht = null) {
    if (!ruhig || !this.leben.steht) { this.leben.steht = true; this.leben.bewege(zeit, dt, wacht); }
    this.zeit.value = zeit; if (this.rad) { this.rad.rotation.z = -zeit * Math.PI / 6; this.rad2.rotation.z = zeit * Math.PI / 5; } // eine Schaufel je Sekunde, passend zum Klang
    this.raster.value += ((bauen ? 1 : 0) - this.raster.value) * Math.min(1, dt * 8);
    if (!wacht) this.glut.intensity = 6 + Math.sin(zeit * 11) * 0.8 + Math.sin(zeit * 17.3) * 0.7;
    const weit = this.b / 2 + 3.5; this.baenke?.forEach((b, i) => { b.position.x = ((b.position.x + dt * (0.12 + i * 0.02) + weit) % (weit * 2) + weit * 2) % (weit * 2) - weit; b.material.opacity = 0.1 + Math.sin(zeit * 0.4 + i) * 0.04; });
    this.kreise.forEach((k, i) => { k.material.opacity = 0.82 + Math.sin(zeit * 2.4 + i * 2) * 0.18; });
  }
}
