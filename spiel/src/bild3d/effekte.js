// Teilchen, Druckwellen, aufsteigende Goldzahlen und Lebensbalken.
import * as T from '../../lib/three.min.js';
import { schrift, schriftmass } from './texturen.js';
import { Blick, DAUER, STEIGT, findePlatz, klasse, lesbarGross, zahlmass } from './lesbar.js';
import { Pool } from '../pool.js';
import { boden } from './relief.js';

/** Farbwörter einmal lesen, danach nur noch abschreiben. In dichten Wellen kommen dieselben zwanzig Farben tausendfach. */
const FARBEN = new Map(), faerbe = (c, farbe) => { let f = FARBEN.get(farbe); if (!f) { if (typeof farbe !== 'string') return c.set(farbe); if (FARBEN.size > 400) FARBEN.clear(); FARBEN.set(farbe, f = new T.Color(farbe)); } return c.copy(f); };

const VS = `attribute float groesse; attribute vec4 farbe; varying vec4 vF; uniform float mass; void main(){ vF = farbe; vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = groesse*mass/gl_Position.w; }`;
const FS = `varying vec4 vF; void main(){ float r = length(gl_PointCoord - .5)*2.; float a = smoothstep(1., KANTE, r); if (a*vF.a < .01) discard; gl_FragColor = vec4(vF.rgb*(1. + LICHT*smoothstep(.5,0.,r)), a*vF.a);\n#include <colorspace_fragment>\n}`;

class Wolke {
  constructor(szene, leuchtend, max = 700) {
    this.max = max; this.schwach = 1; this.pool = new Pool(() => ({ c: new T.Color() })); this.mass = { value: 500 };
    const g = this.form = new T.BufferGeometry(); this.ort = new Float32Array(max * 3); this.farbe = new Float32Array(max * 4); this.gr = new Float32Array(max);
    g.setAttribute('position', new T.BufferAttribute(this.ort, 3)); g.setAttribute('farbe', new T.BufferAttribute(this.farbe, 4)); g.setAttribute('groesse', new T.BufferAttribute(this.gr, 1));
    const p = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: leuchtend ? T.AdditiveBlending : T.NormalBlending, uniforms: { mass: this.mass }, vertexShader: VS, fragmentShader: FS.replace('KANTE', leuchtend ? '0.' : '.2').replace('LICHT', leuchtend ? '1.5' : '0.') }));
    p.frustumCulled = false; p.renderOrder = leuchtend ? 6 : 5; szene.add(p);
  }

  neu(x, y, z, farbe, { v = [0, 0, 0], g = 0, l = 0.6, r = 0.15, wachs = 0, a = 1 } = {}) {
    if (this.pool.aktiv.length >= this.max) return;
    const p = this.pool.hole({ x, y, z, vx: v[0], vy: v[1], vz: v[2], g, l, m: l, r: r * (0.5 + this.schwach / 2), wachs, a: a * this.schwach }); faerbe(p.c, farbe);
  }

  bewege(dt) {
    let i = 0; const { ort, farbe, gr } = this;
    for (const p of this.pool.aktiv) {
      p.l -= dt; if (p.l <= 0) { p.weg = true; continue; }
      p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03 && p.g > 0) { p.y = 0.03; p.vy *= -0.3; p.vx *= 0.7; p.vz *= 0.7; } p.r += p.wachs * dt;
      const q = p.l / p.m, j = i * 3, k = i * 4; ort[j] = p.x; ort[j + 1] = p.y + boden(p.x, p.z); ort[j + 2] = p.z; farbe[k] = p.c.r; farbe[k + 1] = p.c.g; farbe[k + 2] = p.c.b; farbe[k + 3] = p.a * Math.min(1, q * 1.6); gr[i++] = p.r;
    }
    this.pool.raeumeAuf(); this.form.setDrawRange(0, i); for (const n of ['position', 'farbe', 'groesse']) this.form.attributes[n].needsUpdate = true;
  }
}

/** Viele flache Bilder in einem Zug, jedes Bild neu gesetzt: Kontaktschatten, Lichthöfe, Merkmale. */
export class Flecken {
  constructor(szene, map, { leuchtend = false, max = 260, ebene = 2 } = {}) {
    const m = this.m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: leuchtend ? T.AdditiveBlending : T.NormalBlending }), max);
    m.frustumCulled = false; m.renderOrder = ebene; m.setColorAt(0, new T.Color('#fff')); szene.add(m); this.max = max; this.n = 0; this.o = new T.Object3D(); this.c = new T.Color();
  }
  /** Mit `kamera` dreht sich das Bild zum Betrachter, sonst liegt es am Boden. */
  setze(x, y, z, b, h, farbe = '#fff', { kamera, dreh = 0, hell = 1 } = {}) {
    if (this.n >= this.max) return; const o = this.o; o.position.set(x, y + boden(x, z), z); if (kamera) o.quaternion.copy(kamera.quaternion); else o.rotation.set(-Math.PI / 2, 0, dreh); o.scale.set(b, h, 1); o.updateMatrix(); this.m.setMatrixAt(this.n, o.matrix); this.m.setColorAt(this.n++, faerbe(this.c, farbe).multiplyScalar(hell));
  }
  fertig() { this.m.count = this.n; this.n = 0; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}

/** Kleine feste Stücke in einem Zug: Holzsplitter, Eissplitter, Gesteinsbrocken und die Eiszacken am Boden. */
export class Splitter {
  constructor(szene, max = 220) {
    const m = this.m = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshLambertMaterial({ flatShading: true }), max); m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color('#fff')); szene.add(m);
    this.max = max; this.o = new T.Object3D(); this.c = new T.Color(); this.pool = new Pool(() => ({}));
  }
  get voll() { return this.pool.aktiv.length >= this.max; }
  /** Fliegt in Richtung `v` weg und bleibt kurz liegen. */
  wirf(x, y, z, farbe, v, gross, schlank = 1, l = 0.7) { if (!this.voll) this.pool.hole({ zacke: false, x, y, z, vx: v[0], vy: v[1], vz: v[2], farbe, gross, schlank, l, m: l, dreh: x * 7 + z * 13 }); }
  /** Wächst aus dem Boden, steht und zerfällt dann in Splitter. */
  zacke(x, z, hoch, farbe, l = 0.55, neig = 0) { if (!this.voll) this.pool.hole({ zacke: true, x, y: 0, z, farbe, gross: hoch, l, m: l, dreh: x * 5 + z * 9, neig }); }
  bewege(dt) {
    let i = 0; const o = this.o, neu = [];
    for (const p of this.pool.aktiv) {
      p.l -= dt; if (p.l <= 0) { p.weg = true; if (p.zacke) neu.push(p); continue; }
      if (p.zacke) { const auf = Math.min(1, (p.m - p.l) * 9), h = p.gross * auf * (2 - auf); o.position.set(p.x, h * 0.35 + boden(p.x, p.z), p.z); o.rotation.set(p.neig, p.dreh, p.neig * 0.6); o.scale.set(p.gross * 0.28, h + 0.001, p.gross * 0.28); }
      else { p.vy -= 9 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.03) { p.y = 0.03; p.vy *= -0.25; p.vx *= 0.5; p.vz *= 0.5; } else p.dreh += dt * 14; const g = p.gross * Math.min(1, p.l * 5); o.position.set(p.x, p.y + boden(p.x, p.z), p.z); o.rotation.set(p.dreh, p.dreh * 0.7, 0); o.scale.set(g / p.schlank, g / p.schlank, g * p.schlank); }
      o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.m.setColorAt(i++, faerbe(this.c, p.farbe));
    }
    this.pool.raeumeAuf(); for (const p of neu) for (let k = 0; k < 2; k++) { const [a, b] = rund(); this.wirf(p.x, p.gross * 0.5, p.z, p.farbe, [a * 0.9, 0.8, b * 0.9], p.gross * 0.16, 1.2, 0.4); }
    this.m.count = i; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}

const rund = () => { const a = Math.random() * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; };

export class Effekte {
  constructor(szene) {
    this.szene = szene; this.licht = new Wolke(szene, true); this.staub = new Wolke(szene, false); this.splitter = new Splitter(szene); this.schwach = 1; this.zierde = 1; this.texte = new Map(); this.warten = []; this.gemalt = 0;
    this.ringe = new Pool(() => ({ c: new T.Color() })); const rm = this.ringnetz = new T.InstancedMesh(new T.RingGeometry(0.72, 1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 120); rm.frustumCulled = false; rm.count = 0; rm.setColorAt(0, new T.Color('#fff')); szene.add(rm); // additiv: dunkler heißt durchsichtiger
    this.zahlen = new Pool(() => { const m = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false })); m.renderOrder = 20; m.scale.set(0.95, 0.475, 1); szene.add(m); return { m }; });
    const flaeche = new T.PlaneGeometry(1, 1); this.balken = ['#ffffff', '#ffffff'].map((c, i) => { const m = new T.InstancedMesh(flaeche, new T.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: i ? 1 : 0.92 }), 160); m.frustumCulled = false; m.renderOrder = 10 + i; m.setColorAt(0, new T.Color('#fff')); szene.add(m); return m; });
    this.o = new T.Object3D(); this.c = new T.Color(); this.n = 0; this.blick = new Blick(); this.feste = [];
  }

  /** Unter 1 werden Treffereffekte blasser und schlanker, damit Held, Weg und Bosse frei bleiben. */
  daempfe(v) { this.schwach = this.licht.schwach = v; }
  staubwolke(x, y, z, farbe, n, r = 0.3, v = 0.9) { n = Math.ceil(n * this.zierde); for (let i = 0; i < n; i++) { const [a, b] = rund(); this.staub.neu(x + a * 0.25, y, z + b * 0.25, farbe, { v: [a * v * Math.random(), 0.3 + Math.random() * 0.8, b * v * Math.random()], l: 0.5 + Math.random() * 0.5, r, wachs: 0.5, a: 0.5 }); } }
  funken(x, y, z, farbe, n, v = 2.2, r = 0.1, l = 0.5) { n = Math.ceil(n * this.zierde); for (let i = 0; i < n; i++) { const [a, b] = rund(); this.licht.neu(x, y, z, farbe, { v: [a * v * Math.random(), 0.6 + Math.random() * v, b * v * Math.random()], g: 6, l: l * (0.6 + Math.random()), r }); } }
  ring(x, z, r, farbe, l = 0.45) { if (this.ringe.aktiv.length < 120) faerbe(this.ringe.hole({ x, z, r, l, d: l, a: this.schwach }).c, farbe); }
  /** Eine neue Beschriftung muss gemalt und hochgeladen werden. Fallen viele Gegner zugleich, kommt je Bild nur eine dazu, die anderen folgen in den nächsten Bildern. */
  zahl(x, y, z, text, farbe = '#ffd84a', gross = 1) {
    if (this.zahlen.aktiv.length + this.warten.length > (gross < 1 ? 14 : 26)) return; if (!this.texte.has(text + farbe)) { // `bewege` malt sie noch im selben Bild
      this.warten.push([x, y, z, text, farbe, gross]); return; } this.setze(x, y, z, text, farbe, gross);
  }
  /** Sucht der Zahl eine freie Stelle und macht sie groß genug zum Lesen. Ist nichts frei, bleibt die unwichtigere weg, siehe lesbar.js. */
  setze(x, y, z, text, farbe, gross) {
    const b = this.blick; if (!b.bereit) { this.schreibe(x, y, z, text, farbe, gross); return; } const { anteil, passt } = schriftmass(text), [u, v, d] = b.ort(x, y, z), g = lesbarGross(b, d, gross, passt), [breit, hoch] = zahlmass(g, anteil, passt), k = klasse(gross);
    const da = []; for (const e of this.zahlen.aktiv) if (!e.weg && e.l > 0 && e.r) { const p = e.m.position, [eu, ev, ed] = b.ort(p.x, p.y, p.z), w = e.r[0] / ed / 2, h = e.r[1] / ed / 2; da.push({ e, klasse: e.k, r: [eu - w, ev - h, eu + w, ev + h] }); }
    const platz = findePlatz(u, v, breit / d, hoch / d, k, da, this.feste, b.seite); if (!platz) return; for (const q of platz.weg ?? []) { q.e.l = 0; q.e.m.visible = false; }
    // Verschoben wird in der Bildebene: rechts und hoch aus Sicht der Kamera.
    const m = b.m, du = (platz.x - u) * d, dv = (platz.y - v) * d, e = this.schreibe(x + m[0] * du + m[1] * dv, y + m[4] * du + m[5] * dv, z + m[8] * du + m[9] * dv, text, farbe, g); e.k = k; e.r = [breit, hoch];
  }
  schreibe(x, y, z, text, farbe, gross) {
    const k = text + farbe; let t = this.texte.get(k); if (!t) { this.gemalt++; if (this.texte.size > 90) { const [alt, a] = this.texte.entries().next().value; a.dispose(); this.texte.delete(alt); } this.texte.set(k, t = schrift(text, farbe)); }
    const e = this.zahlen.hole({ l: DAUER, y, k: 0, r: null }), m = e.m.material; if (!m.map) m.needsUpdate = true; m.map = t; e.m.scale.set(0.95 * gross, 0.475 * gross, 1); e.m.position.set(x, y, z); e.m.visible = true; return e;
  }

  splittere(x, y, z, farbe, n, gross, v = 1.6, schlank = 1, r = [0, 0]) { n = Math.ceil(n * (0.4 + this.zierde * 0.6)); for (let i = 0; i < n; i++) { const [a, b] = rund(), k = v * (0.4 + Math.random() * 0.6); this.splitter.wirf(x, y, z, farbe, [a * k + r[0], 0.7 + Math.random() * v, b * k + r[1]], gross * (0.6 + Math.random() * 0.7), schlank, 0.45 + Math.random() * 0.4); } }

  /** Gezackter Blitz durch mehrere Punkte. */
  blitz(punkte, farbe) {
    for (let i = 1; i < punkte.length; i++) {
      const [a, b] = [punkte[i - 1], punkte[i]], n = 9; let sx = 0, sy = 0, sz = 0;
      for (let k = 0; k <= n; k++) { const q = k / n, w = Math.sin(q * Math.PI); sx = (Math.random() - 0.5) * 0.34 * w; sy = (Math.random() - 0.5) * 0.34 * w; sz = (Math.random() - 0.5) * 0.34 * w; const x = a[0] + (b[0] - a[0]) * q + sx, y = a[1] + (b[1] - a[1]) * q + sy, z = a[2] + (b[2] - a[2]) * q + sz; this.licht.neu(x, y, z, farbe, { l: 0.26, r: 0.24 }); this.licht.neu(x, y, z, '#ffffff', { l: 0.16, r: 0.1 }); }
      this.licht.neu(...b, farbe, { l: 0.25, r: 0.7 });
    }
  }

  /** Lebensbalken für diesen Durchgang eintragen. */
  leben(x, y, z, breite, anteil, kamera, { dick = 1, rand = '#0b0d10', farbe } = {}) {
    if (this.n >= 160) return; const o = this.o; o.quaternion.copy(kamera.quaternion);
    o.position.set(x, y + boden(x, z), z); o.scale.set(breite + 0.055, 0.065 * dick + 0.055, 1); o.updateMatrix(); this.balken[0].setMatrixAt(this.n, o.matrix); this.balken[0].setColorAt(this.n, faerbe(this.c, rand));
    o.position.x = x - breite * (1 - anteil) / 2; o.scale.set(Math.max(0.001, breite * anteil), 0.065 * dick, 1); o.updateMatrix(); this.balken[1].setMatrixAt(this.n, o.matrix);
    this.balken[1].setColorAt(this.n, farbe ? faerbe(this.c, farbe) : this.c.setHSL(anteil * 0.33, 0.95, 0.45)); this.n++;
  }

  bewege(dt) {
    this.gemalt = 0; while (this.warten.length && (!this.gemalt || this.texte.has(this.warten[0][3] + this.warten[0][4]))) this.setze(...this.warten.shift());
    this.licht.bewege(dt); this.staub.bewege(dt); this.splitter.bewege(dt);
    const rn = this.ringnetz, o = this.o; let ri = 0; for (const e of this.ringe.aktiv) { e.l -= dt; if (e.l <= 0) { e.weg = true; continue; } const q = e.l / e.d; o.position.set(e.x, 0.05 + boden(e.x, e.z), e.z); o.quaternion.identity(); o.scale.setScalar(e.r * (1.05 - q * 0.75)); o.updateMatrix(); rn.setMatrixAt(ri, o.matrix); rn.setColorAt(ri++, this.c.copy(e.c).multiplyScalar(q * e.a)); }
    rn.count = ri; if (ri) rn.instanceMatrix.needsUpdate = rn.instanceColor.needsUpdate = true;
    for (const e of this.zahlen.aktiv) { e.l -= dt; e.m.position.y = e.y + (DAUER - e.l) * STEIGT; e.m.material.opacity = Math.min(1, e.l * 2.5); if (e.l <= 0) { e.weg = true; e.m.visible = false; } }
    this.ringe.raeumeAuf(); this.zahlen.raeumeAuf();
    for (const b of this.balken) { b.count = this.n; b.instanceMatrix.needsUpdate = true; if (b.instanceColor) b.instanceColor.needsUpdate = true; } this.n = 0;
  }
}
