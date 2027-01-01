// Wirkungsbilder der Türme: das Tau der Harpune und flache Zeichen am Boden (Schallfront, Risse, Siegel, Windband, Reif, Abdruck).
// Liest nur Ereignisse und Zustände des Spiels. Zufall kommt aus der Lage, nie aus der Zufallsfolge des Spiels.
import * as T from '../../lib/three.min.js';
import { boden } from './relief.js';

const PI = Math.PI;
/** Welches Zeichen der Boden trägt. */
export const ZEICHEN = { schall: 0, risse: 1, siegel: 2, wind: 3, reif: 4, abdruck: 5, schwaden: 6, saum: 7 };
const VS = `attribute vec4 lage; attribute vec3 hellfarbe; attribute vec3 dunkelfarbe; varying vec2 vP; varying vec4 vL; varying vec3 vH; varying vec3 vD;
void main(){ vP = position.xz*2.; vL = lage; vH = hellfarbe; vD = dunkelfarbe; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`;
// lage: x Fortschritt 0..1, y Art, z Saat, w Deckkraft
const FS = `varying vec2 vP; varying vec4 vL; varying vec3 vH; varying vec3 vD;
float h(float n){ return fract(sin(n*91.7 + vL.z*17.3)*4375.5); }
void main(){
  float r = length(vP), w = atan(vP.y, vP.x), q = vL.x, art = floor(vL.y + .5), a = 0.; vec3 c = vH; if (r > 1.) discard;
  float vorn = min(1., q*2.2), aus = 1. - smoothstep(.45, 1., q);
  if (art < .5) { // Schallfront: helle und dunkle Stücke mit Lücken, dahinter Kerben, die von innen nach außen vergehen
    float n = 18., k = w/6.28318*n + vL.z*n, z = floor(k), s = fract(k); float luecke = step(.1, s)*step(s, .9); float hell = mod(z, 2.);
    float front = smoothstep(vorn - .085, vorn - .06, r)*(1. - smoothstep(vorn - .01, vorn, r));
    float kerbe = step(.38, s)*step(s, .62)*step(abs(fract(r*4.) - .5), .3)*step(r, vorn - .16)*smoothstep(q*1.5 - .35, q*1.5 - .15, r);
    a = max(front*luecke*(hell > .5 ? .8 : .75), kerbe*.42*(1. - hell)); c = kerbe > front ? vD : mix(vD, vH, hell); a *= aus;
  } else if (art < 1.5) { // Risse laufen gezackt nach außen, dazu ein Staubsaum
    float n = 7., k = w/6.28318*n + vL.z*n, z = floor(k), s = fract(k) - .5; float zick = (abs(fract(r*3.5 + h(z)) - .5) - .25)*.55 + (h(z + 3.) - .5)*.4; float weit = vorn*(.6 + .4*h(z + 7.));
    float riss = 1. - smoothstep(.0, .055/(r + .15)*(1. - r*.7), abs(s - zick)*r*1.1 + .004); riss *= step(r, weit)*step(.08, r);
    float saum = smoothstep(vorn - .2, vorn - .05, r)*(1. - smoothstep(vorn - .04, vorn, r))*.38*(.6 + .4*sin(w*11. + vL.z*40.));
    a = max(riss*.9, saum)*aus; c = riss > saum ? vD : vH;
  } else if (art < 2.5) { // eckige Siegelstücke schließen sich um den Wirkpunkt, am Ende bricht das Zeichen
    float n = 6., k = w/6.28318*n + vL.z*n, s = fract(k) - .5, z = floor(k); float eck = r*cos(s*6.28318/n); float zu = 1. - smoothstep(0., .4, q); float bruch = smoothstep(.65, 1., q)*(h(z) - .3)*.3;
    float rand = .62 + zu*.32 + bruch; a = step(abs(eck - rand), .045)*step(abs(s), .33) + step(abs(eck - rand + .17), .025)*step(abs(s), .16); a = min(1., a)*aus*(.4 + .6*(1. - zu)); c = mix(vH, vD, step(.5, fract(z*.5))*.35);
  } else if (art < 3.5) { // gebogene Bänder ziehen um die Mitte
    float b = 0.; for (float i = 0.; i < 3.; i++) { float d = r - (.3 + i*.26); float bogen = mod(w + r*2.4 - q*5. - i*2.1 + vL.z*6., 6.28318); b = max(b, (1. - smoothstep(.02, .07, abs(d - .05*sin(bogen))))*smoothstep(0., .6, bogen)*(1. - smoothstep(1.6, 3.4, bogen))); } a = b*.75*aus; c = mix(vD, vH, b);
  } else if (art < 4.5) { // Reif: kantige Strahlen mit Seitenästen
    float n = 6., k = w/6.28318*n + vL.z, s = abs(fract(k) - .5)*2., x = r*cos((fract(k) - .5)*1.0472), y = r*abs(sin((fract(k) - .5)*1.0472)); float stab = step(y, .03*(1.2 - r)); float ast = step(abs(fract(x*4. - y*4.) - .5), .13)*step(y, .24*(1. - x))*step(.15, x); a = max(stab, ast*.8)*step(r, vorn)*aus; c = mix(vH, vD, s*.4);
  } else if (art < 5.5) { // kompakter Abdruck mit vier Knöcheln
    vec2 p = vP; float hand = step(abs(p.x), .5)*step(abs(p.y + .06), .36); float kn = 0.; for (float i = 0.; i < 4.; i++) kn = max(kn, step(length(p - vec2(-.39 + i*.26, -.44)), .135)); float rand = smoothstep(.74, .8, r)*(1. - smoothstep(.9, .96, r)); a = max(max(hand, kn)*.5, rand*.6)*aus; c = rand > .3 ? vH : vD;
  } else if (art < 6.5) { // schwere Schwaden, bodennah und fleckig
    float f = 0.; for (float i = 0.; i < 6.; i++) { float x = h(i)*6.28318 + q*(h(i + 9.) - .5)*1.6; vec2 o = vec2(cos(x), sin(x))*(.2 + .42*h(i + 4.))*(.6 + .4*vorn); f += 1. - smoothstep(.12, .46, length(vP - o)); } a = min(.55, f*.3)*(1. - smoothstep(.8, 1., r))*aus; c = mix(vD, vH, min(1., f*.5));
  } else { // ruhiger Lichtsaum
    float d = abs(r - .86); a = (1. - smoothstep(.02, .09, d))*.8*aus*step(.2, fract(w/6.28318*12. + vL.z)); }
  a *= vL.w; if (a < .012) discard; gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;

/** Alle Bodenzeichen in einem Zeichenauftrag. */
export class Bodenbild {
  constructor(szene, max = 64) {
    const g = new T.PlaneGeometry(1, 1).rotateX(-PI / 2); this.max = max; this.lage = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.hell = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.dunkel = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    g.setAttribute('lage', this.lage); g.setAttribute('hellfarbe', this.hell); g.setAttribute('dunkelfarbe', this.dunkel);
    const m = this.m = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: VS, fragmentShader: FS }), max); m.frustumCulled = false; m.renderOrder = 3; m.count = 0; m.visible = false; szene.add(m); this.aktiv = []; this.jetzt = []; this.o = new T.Object3D(); this.c = new T.Color();
  }
  /** art aus ZEICHEN, r in Feldern, l Dauer in Sekunden. `folgt`: Ort je Bild, etwa von einem bewegten Ziel. */
  neu(art, x, z, r, hell, dunkel, l = 0.6, { a = 1, dreh = 0, y = 0.055 } = {}) { if (this.aktiv.length >= this.max) this.aktiv.shift(); this.aktiv.push({ art: ZEICHEN[art], x, y, z, r, hell, dunkel, l, m: l, a, dreh, saat: Math.abs(Math.sin(x * 12.9 + z * 78.2)) }); }
  leere() { this.aktiv.length = 0; this.jetzt.length = 0; }
  /** Zeichen für genau ein Bild, mit festem Fortschritt q. Für Zustände, die so lange zu sehen sind, wie sie bestehen. */
  setze(art, x, z, r, hell, dunkel, q, a = 1, y = 0.05, dreh = 0) { if (this.jetzt.length < 24) this.jetzt.push({ art: ZEICHEN[art], x, y, z, r, hell, dunkel, fest: q, a, dreh, saat: Math.abs(Math.sin(x * 12.9 + z * 78.2)) }); }
  bewege(dt, ruhig) {
    let i = 0; for (const e of [...this.jetzt, ...this.aktiv]) { if (e.fest === undefined) e.l -= dt; if (e.l <= 0 || i >= this.max) continue; const o = this.o, q = e.fest ?? 1 - e.l / e.m; o.position.set(e.x, e.y + boden(e.x, e.z), e.z); o.rotation.set(0, e.dreh, 0); o.scale.set(e.r * 2, 1, e.r * 2); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.lage.setXYZW(i, ruhig && e.fest === undefined ? 0.46 + q * 0.5 : q, e.art, e.saat, e.a); this.c.set(e.hell); this.hell.setXYZ(i, this.c.r, this.c.g, this.c.b); this.c.set(e.dunkel); this.dunkel.setXYZ(i++, this.c.r, this.c.g, this.c.b); }
    this.jetzt.length = 0; if (this.aktiv.some((e) => e.l <= 0)) this.aktiv = this.aktiv.filter((e) => e.l > 0); this.m.count = i; this.m.visible = i > 0; if (i) this.m.instanceMatrix.needsUpdate = this.lage.needsUpdate = this.hell.needsUpdate = this.dunkel.needsUpdate = true;
  }
}

/** Alle Taue der Harpunen. Flug: es hängt leicht durch. Halt (nur nach dem Ereignis `haken`): straff. Sonst holt die Trommel es ein. */
export class Taue {
  constructor(szene, max = 720) {
    const g = new T.CylinderGeometry(1, 1, 1, 5, 1).rotateX(PI / 2), m = this.m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ emissive: '#2a2012' }), max); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = false; m.setColorAt(0, new T.Color('#fff')); szene.add(m);
    this.max = max; this.taue = []; this.o = new T.Object3D(); this.c = new T.Color(); this.bild = 0; this.farben = [new T.Color('#f0d8a4'), new T.Color('#b98f58')];
  }
  leere() { this.taue.length = 0; }
  /** Ein Haken ist unterwegs. */
  schuss(s, von, x, y, z) { let e = this.taue.find((n) => n.s === s && n.von === von && n.art === 'flug'); if (!e) this.taue.push(e = { s, von, art: 'flug' }); e.x = x; e.y = y; e.z = z; e.bild = this.bild; }
  /** Bestätigter Halt. Nur dieses Ereignis spannt das Tau. */
  haken(von, ziel, nr) { this.taue = this.taue.filter((n) => n.von !== von || n.art === 'halt' && n.ziel !== ziel); this.taue.push({ von, art: 'halt', ziel, nr, da: 0 }); }
  /** Abgewickelte Länge und Halt für Trommel und Klingen eines Turms. */
  stand(t) { let laenge = 0, halt = 0; for (const e of this.taue) if (e.von === t) { laenge = Math.max(laenge, e.lang ?? 0); if (e.art === 'halt') halt = 1; } return { laenge, halt }; }
  /** muendung(turm) liefert den Auslass in Weltmaßen, ort(ziel) den Halt am Gegner. */
  male(dt, { muendung, ort, steht, dick }) {
    let n = 0; const o = this.o;
    for (const e of this.taue) {
      if (!steht(e.von)) { e.weg = true; continue; } const a = muendung(e.von);
      if (e.art === 'flug' && e.bild !== this.bild) { e.art = 'ein'; e.q = 0; }
      if (e.art === 'halt') { e.da += dt; if (e.ziel.weg || e.ziel.nr !== e.nr || !(e.ziel.rueck > 0)) { e.art = 'ein'; e.q = 0; } else [e.x, e.y, e.z] = ort(e.ziel); }
      let x = e.x, y = e.y, z = e.z; if (e.art === 'ein') { e.q += dt / (0.12 + Math.hypot(x - a[0], z - a[2]) * 0.05); if (e.q >= 1) { e.weg = true; continue; } const q = e.q; x += (a[0] - x) * q; y = (y - 0.2 * Math.sin(q * PI)) * (1 - q) + a[1] * q; z += (a[2] - z) * q; }
      const l = e.lang = Math.hypot(x - a[0], y - a[1], z - a[2]), ha = boden(a[0], a[2]), hz = boden(x, z), hang = e.art === 'halt' ? 0 : Math.min(0.3, l * (e.art === 'ein' ? 0.13 : 0.075)), zitter = e.art === 'halt' && e.da < 0.25 ? Math.sin(e.da * 90) * 0.03 * (1 - e.da * 4) : 0, k = Math.min(26, Math.max(4, Math.ceil(l / 0.13))), r = 0.017 * dick(e.von);
      let vx = a[0], vy = a[1] + ha, vz = a[2]; for (let i = 1; i <= k && n < this.max; i++) { const q = i / k, b = Math.sin(q * PI), nx = a[0] + (x - a[0]) * q, ny = a[1] + ha + (y + hz - a[1] - ha) * q - b * hang + b * zitter, nz = a[2] + (z - a[2]) * q; o.position.set((vx + nx) / 2, (vy + ny) / 2, (vz + nz) / 2); o.scale.set(r, r, Math.hypot(nx - vx, ny - vy, nz - vz) * 1.08); o.lookAt(nx, ny, nz); o.updateMatrix(); this.m.setMatrixAt(n, o.matrix); this.m.setColorAt(n++, this.farben[i % 2]); vx = nx; vy = ny; vz = nz; }
    }
    if (this.taue.some((e) => e.weg)) this.taue = this.taue.filter((e) => !e.weg); this.bild++; this.m.count = n; this.m.visible = n > 0; if (n) this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}
