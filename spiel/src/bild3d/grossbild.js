// Die Großmächte auf dem Feld: Hirschreiter, Korr und Niva mit ihren Bewegungen, dazu Zielvorschau und Einschläge.
// Jede Haltung folgt allein aus dem Spielzustand (`an.t`, `an.s`). Pause, langsames Zielen und Laden brauchen deshalb keine Sonderfälle, und dieselbe Stelle sieht immer gleich aus.
// Alle Glieder einer Art kommen in einen einzigen Zeichenauftrag. Die Farbe jedes Glieds trägt keine Farbe, sondern drei Zustände: da (rot), heiß (grün), hell (blau).
import * as T from '../../lib/three.min.js';
import { Gegnermodelle } from './gegnermodelle.js';
import { Flecken } from './effekte.js';
import { boden } from './relief.js';
import { ortVon, stelleAuf } from '../laternenbahn.js';

const klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = (v) => { const q = klemme(v); return q * q * (3 - 2 * q); }, zu = (von, bis, v) => weich((v - von) / (bis - von)), PI = Math.PI, { sin, cos, abs } = Math;
/** Blickrichtung des Spiels als Drehung der Figur, die nach vorn (+z) gebaut ist. */
const blick = (w) => PI / 2 - w;
/** Abstand jedes Reiters hinter dem Anführer und sein Platz neben der Wegmitte. */
const ZUG = [[0, 0], [0.95, 0.42], [1.5, -0.42], [2.4, 0.3], [3.0, -0.45], [3.8, 0.42], [4.5, -0.12]];
const GROSS = { reiter: 0.84, korr: 1.22, niva: 0.86 }, HOCH = 3.1, KREIS = 1.5;
/** So lange bleibt eine Figur nach dem Ende noch für ihren Abgang, in Sekunden. */
const ABGANG = { ritt: 1.9, korr: 1.5, niva: 1.3 };

const maltafel = (male, b = 128, h = b) => { const c = document.createElement('canvas'); c.width = b; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; male(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const zweimal = (g, innen, aussen, zug) => { for (const [f, b] of [['#06121ccc', aussen], ['#ffffff', innen]]) { g.strokeStyle = f; g.lineWidth = b; zug(); } };
/** Huf-Winkel auf dem Weg, Kreisrand, Gussbahn mit Pfeil, Zielecken und der Schatten der zwei Flossen. */
const TAFELN = {
  spur: () => maltafel((g) => zweimal(g, 15, 29, () => { g.beginPath(); g.moveTo(24, 84); g.lineTo(64, 38); g.lineTo(104, 84); g.stroke(); })),
  kreis: () => maltafel((g) => { zweimal(g, 5, 12, () => { g.beginPath(); g.arc(256, 256, 248, 0, PI * 2); g.stroke(); }); g.fillStyle = '#ffffff1c'; g.fill(); }, 512),
  guss: () => maltafel((g) => { g.fillStyle = '#ffffff33'; g.fillRect(4, 4, 312, 120); zweimal(g, 5, 11, () => { g.strokeRect(6, 6, 308, 116); }); zweimal(g, 11, 21, () => { g.beginPath(); g.moveTo(60, 64); g.lineTo(262, 64); g.moveTo(222, 32); g.lineTo(264, 64); g.lineTo(222, 96); g.stroke(); }); }, 320, 128),
  ziel: () => maltafel((g) => zweimal(g, 11, 22, () => { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(64 + x * 46, 64 + y * 20); g.lineTo(64 + x * 46, 64 + y * 46); g.lineTo(64 + x * 20, 64 + y * 46); g.stroke(); } })),
  boss: () => maltafel((g) => { zweimal(g, 11, 22, () => { g.beginPath(); g.moveTo(64, 8); g.lineTo(120, 64); g.lineTo(64, 120); g.lineTo(8, 64); g.closePath(); g.stroke(); }); }),
  schwinge: () => maltafel((g) => { g.filter = 'blur(5px)'; g.fillStyle = '#04091c'; g.beginPath(); g.moveTo(128, 30); g.quadraticCurveTo(190, 50, 250, 150); g.quadraticCurveTo(190, 138, 146, 168); g.lineTo(128, 250); g.lineTo(110, 168); g.quadraticCurveTo(66, 138, 6, 150); g.quadraticCurveTo(66, 50, 128, 30); g.fill(); }, 256),
};

/** Auflösen, Glühen und Auskühlen im Shader der Gegner. */
function wandelbar(m) {
  const vor = m.onBeforeCompile, name = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { vor(s, r); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `
    if (vColor.r < .995) { if (fract(52.9829189*fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) >= vColor.r) discard; }
    { vec3 metall = vColor.g > .5 ? mix(vec3(.55, .16, .05), diffuseColor.rgb, vColor.g*2. - 1.) : mix(vec3(.012, .01, .012), vec3(.55, .16, .05), vColor.g*2.);
      diffuseColor.rgb = mix(diffuseColor.rgb, metall, clamp(glut, 0., 1.))*vColor.b; glut *= smoothstep(.04, .5, vColor.g); }`); };
  m.customProgramCacheKey = () => `${name} gross`; return m;
}

/** Alle Figuren mit gleicher Oberfläche in einem Zug. Jedes Glied behält seinen festen Platz. */
class Schar {
  constructor(szene, stoff, figuren, schatten) {
    const formen = new Map(); let ecken = 0; this.glieder = []; for (const g of figuren) for (const m of g.netze) { if (!formen.has(m.geometry)) { formen.set(m.geometry, 0); ecken += m.geometry.attributes.position.count; } }
    const b = this.b = new T.BatchedMesh(figuren.reduce((a, g) => a + g.netze.length, 0), ecken, 0, stoff); for (const k of formen.keys()) formen.set(k, b.addGeometry(k)); this.c = new T.Color(); b.frustumCulled = b.perObjectFrustumCulled = false; b.sortObjects = false; b.castShadow = schatten; b.receiveShadow = schatten; b.matrixAutoUpdate = false;
    for (const g of figuren) { g.da = 0; g.heiss = g.hell = 1; for (const m of g.netze) { const i = b.addInstance(formen.get(m.geometry)); b.setColorAt(i, this.c.setRGB(1, 1, 1)); b.setVisibleAt(i, false); this.glieder.push([g, m, i]); } } this.figuren = figuren; szene.add(b); b.visible = false;
  }
  male() {
    let an = false; for (const g of this.figuren) if (g.visible) { an = true; g.updateMatrixWorld(true); } this.b.visible = an; if (!an) return;
    for (const [g, m, i] of this.glieder) { const da = g.visible && m.visible; this.b.setVisibleAt(i, da); if (!da) continue; this.b.setMatrixAt(i, m.matrixWorld); this.b.setColorAt(i, this.c.setRGB(m.da ?? g.da, m.heiss ?? g.heiss, m.hell ?? g.hell)); }
  }
  raeumeAb() { this.b.removeFromParent(); this.b.dispose(); }
}

export class Grossbild {
  constructor(b) {
    this.b = b; const s = b.szene, f = (n, o) => { const q = new Flecken(s, TAFELN[n](), o); if (o.frei) q.m.material.depthTest = false; return q; };
    this.spur = f('spur', { ebene: 9, max: 64, frei: true }); this.kreise = f('kreis', { ebene: 8, max: 6, frei: true }); this.bahn = f('guss', { ebene: 8, max: 2, frei: true }); this.ziele = f('ziel', { ebene: 13, max: 90, frei: true }); this.bosse = f('boss', { ebene: 13, max: 8, frei: true }); this.schwinge = f('schwinge', { ebene: 2, max: 2 });
    this.ab = []; this.scharen = null; this.modelle = null; this.strom = null; this.lade();
  }
  async lade() { const m = await Gegnermodelle.lade(this.b.handy, 'grossmaechte.json'); if (!m) return; m.glanz = () => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; }; this.modelle = m; this.warm = 2; }
  /** Baut die Figuren einmal, feiner oder gröber wie der Rest des Felds. */
  baue() {
    const b = this.b, grob = b.modelle.grob; if (this.scharen && this.grob === grob) return; this.scharen?.forEach((q) => q.raeumeAb()); this.grob = grob; const M = this.modelle, neu = (art, gross) => { const g = M.figur(art, grob, b.modelle.randlicht); g.scale.setScalar(gross); g.visible = false; for (const n of g.netze) n.ruhe = n.position.clone(); return g; };
    if (!this.stoffe) { const st = M.stoffe(b.modelle.randlicht), geist = wandelbar(st.geisterhaft); geist.color.setRGB(1.5, 1.6, 1.55); geist.emissive.set('#0f5a52'); geist.emissiveIntensity = 0.16; geist.opacity = 0.88; geist.depthWrite = true; this.stoffe = [geist, wandelbar(st.stoff)]; }
    this.reiter = ZUG.map(() => neu('reiter', GROSS.reiter)); this.korr = neu('korr', GROSS.korr); this.niva = neu('niva', GROSS.niva); this.anker = [0, 1, 2].map(() => { const g = neu('korr', 1); for (const n of g.netze) n.visible = n.teil.name === 'anker'; g.netze = g.netze.filter((n) => n.visible); return g; }); this.korr.gelenk.anker.visible = false; this.korr.netze = this.korr.netze.filter((n) => n.teil.name !== 'anker');
    for (const g of this.reiter) g.rotation.order = 'YXZ'; this.niva.rotation.order = 'YXZ'; this.scharen = [new Schar(b.szene, this.stoffe[0], this.reiter, false), new Schar(b.szene, this.stoffe[1], [this.korr, this.niva, ...this.anker], true)];
  }
  stelle(g, x, hoch, y, w) { const b = this.b, X = b.wx(x), Z = b.wz(y); g.visible = true; g.position.set(X, hoch + boden(X, Z), Z); g.rotation.set(0, blick(w), 0); }

  // ---------- Ritt der letzten Laternen ----------
  /** Wo Reiter i gerade ist. Nach dem Horn zieht der Anführer eine enge Kehre, die anderen laufen aus, schwenken zur Seite und reihen sich hinter ihm ein. */
  platz(a, i, nach) {
    const [ab, seit] = ZUG[i], ende = a.lang ?? 18; let s = a.s - ab, seite = seit, dreh = 0;
    if (a.kehrt) { const q = (a.ab - a.s) / (i ? 1.7 + ab * 0.7 : 0.9), u = weich(q), her = a.s + ab * 0.8; s = (a.ab - ab) * (1 - u) + her * u + sin(klemme(q) * PI) * (i ? 0.35 : 0.1); dreh = u; seite = seit * (1 - u * 2) + sin(klemme(q) * PI) * Math.sign(seit || 0.1) * (i ? 0.75 : 0.25); }
    if (nach) s += (a.kehrt ? -1 : 1) * 3 * nach * (1 - nach * 0.2); const p = ortVon(a.bahn, klemme(s, 0, ende + 1.6)), q = ortVon(a.bahn, klemme(s - 0.5, 0, ende)), w = q.winkel + Math.atan2(sin(p.winkel - q.winkel), cos(p.winkel - q.winkel)) * 0.5; return { x: p.x - sin(p.winkel) * seite, y: p.y + cos(p.winkel) * seite, s, w, dreh, seite: Math.sign(seit || 1) };
  }
  male_ritt(a, nach, dt) {
    const b = this.b, f = b.effekte, ruhig = b.ruhig;
    this.reiter.forEach((g, i) => {
      const o = this.platz(a, i, nach), aus = nach ? zu(0.12 + i * 0.17, 0.42 + i * 0.17, nach) : 0, da = zu(-0.15, 0.7, o.s) * (1 - aus); if (da <= 0.01) { g.visible = false; return; }
      const um = sin(o.dreh * PI), ph = o.s * 4.4 + i * 1.7 + o.dreh * 5, l = g.gelenk, lauf = 1 - um * 0.55, t = a.t + nach; this.stelle(g, o.x, abs(sin(ph / 2 + 0.6)) * 0.1 * lauf, o.y, o.w + o.dreh * PI * o.seite); g.da = da; g.hell = 1 + um * 0.25;
      g.rotation.x = sin(ph) * 0.11 * lauf - um * 0.5; g.rotation.z = -um * o.seite * 0.3; l.hals.rotation.x = -sin(ph - 0.5) * 0.16 + um * 0.2 - 0.05; l.kopf.rotation.x = sin(ph - 0.9) * 0.12; l.schwanz.rotation.x = 0.35 + sin(ph) * 0.25;
      for (const [n, v, s] of [['VA', 0, 1], ['VB', 0.55, 1], ['HA', 2.5, -1], ['HB', 3.0, -1]]) { const q = ph + v; l[`bein${n}`].rotation.x = sin(q) * 0.82 * lauf - (s > 0 ? um * 0.9 : -um * 0.35); l[`schien${n}`].rotation.x = klemme(cos(q) * 0.5 + 0.35, 0, 1) * 1.25 * lauf + (s > 0 ? um * 1.2 : 0); }
      l.leib.rotation.x = 0.12 - sin(ph - 0.3) * 0.09 - um * 0.15; l.leib.rotation.y = um * 0.35 * o.seite; l.mantel.rotation.x = 0.3 + sin(ph * 1.1 - 0.8) * 0.18 - um * 0.3;
      for (let k = 0; k < 3; k++) { const m = l[`fahne${k}`]; m.rotation.y = sin(t * 7 - k * 1.15 + i) * (0.14 + k * 0.1) * (ruhig ? 0.5 : 1) - um * o.seite * 0.5; m.rotation.x = 0.06 + k * 0.05; }
      l.laterne.rotation.x = sin(t * 5.2 + i * 0.9) * 0.5; l.laterne.rotation.z = cos(t * 4.1 + i * 1.3) * 0.28 + um * 0.4 * o.seite; l.laterne.heiss = aus > 0 ? 1 - zu(0, 0.5, aus) : 1;
      const X = b.wx(o.x), Z = b.wz(o.y), licht = da * (1 - aus); b.hof.setze(X, 0.06, Z, 1.5, 1.5, '#ffb04a', { hell: 0.13 * licht }); const lx = X + sin(blick(o.w + o.dreh * PI * o.seite)) * 0.5, lz = Z + cos(blick(o.w + o.dreh * PI * o.seite)) * 0.5; b.hof.setze(lx, 1.15, lz, 0.66, 0.66, '#ffb84a', { kamera: b.kamera, hell: 0.8 * licht });
      if (dt && !ruhig && Math.random() < dt * 16 * b.art.zierde) f.licht.neu(X, 0.15 + Math.random() * 0.7, Z, '#7fe8d2', { v: [0, 0.35, 0], l: 0.7, r: 0.16, a: 0.5 }); if (aus > 0.45 && !g.aus) { g.aus = true; f.funken(lx, 1.1, lz, '#ffd27a', 5, 0.9, 0.11); } if (!aus) g.aus = false;
    });
    // Zuerst steht eine einzelne Laterne über dem Weg, dann brechen die Reiter darunter hervor.
    if (!nach && a.t < 0.9) { const p = ortVon(a.bahn, Math.min(1.4, a.lang)), h = zu(0, 0.15, a.t) * (1 - zu(0.5, 0.9, a.t)); b.hof.setze(b.wx(p.x), 1.5, b.wz(p.y), 1.3, 1.3, '#ffca6a', { kamera: b.kamera, hell: h * 0.7 }); b.hof.setze(b.wx(p.x), 0.06, b.wz(p.y), 3, 3, '#ffb04a', { hell: h * 0.3 }); }
  }

  // ---------- Korr ----------
  male_korr(a, nach, dt) {
    const b = this.b, g = this.korr, l = g.gelenk, t = a.t, f = b.effekte, bruch = a.wie === 'gebrochen', schlaege = this.f.korr.schlaege, auf = weich((t - 0.12) / 0.75), X = b.wx(a.x), Z = b.wz(a.y), weg = nach ? zu(bruch ? 0.75 : 0.35, 1.4, nach) : 0;
    this.winkel ??= a.winkel; this.winkel += Math.atan2(sin(a.winkel - this.winkel), cos(a.winkel - this.winkel)) * (bruch || !dt ? 1 : Math.min(1, dt * 5)); const w = this.winkel, vorn = [cos(w), sin(w)];
    this.stelle(g, a.x, (auf - 1) * 2.5 - weg * 1.5, a.y, w); g.da = (1 - weg) * zu(0.08, 0.2, t); g.rotation.z = (1 - auf) * 0.18 * sin(t * 30) * (b.ruhig ? 0 : 1);
    // Jeder Schlag: ausholen, niederfahren, nachfedern. Die hinteren Arme stemmen sich dagegen.
    let hoch = 0, tief = 0; for (const s of schlaege) { if (nach && bruch) break; const q = t - s; hoch = Math.max(hoch, q < 0 ? zu(-0.85, -0.2, q) * (1 - zu(-0.13, 0, q)) : 0); tief = Math.max(tief, q < 0 ? zu(-0.13, 0, q) : 1 - zu(0.16, 0.95, q)); }
    const ruh = sin(t * 1.9) * 0.05, kippt = bruch ? weich(nach / 0.22) : 0, kalt = bruch ? klemme(1 - nach * 0.8) : t < schlaege.at(-1) + 0.4 ? 1 : klemme(1 - (t - schlaege.at(-1) - 0.4) / 2.5) * (nach ? 0 : 1);
    g.heiss = kalt; g.hell = 0.72 + kalt * 0.28; g.position.y -= tief * 0.07; l.becken.rotation.x = -hoch * 0.1 + tief * 0.14; l.rumpf.rotation.x = ruh * 0.6 - hoch * 0.34 + tief * 0.48 + kippt * 0.5; l.rumpf.rotation.y = ruh * 1.4 * (1 - hoch - tief); l.kopf.rotation.x = hoch * 0.3 - tief * 0.3 + (1 - kalt) * 0.35; l.kopf.rotation.y = sin(t * 0.8) * 0.2 * (1 - tief);
    l.beinA.rotation.x = -tief * 0.2 + hoch * 0.12; l.beinB.rotation.x = -tief * 0.2 + hoch * 0.12;
    for (const [s, n] of [[1, 'A'], [-1, 'B']]) {
      l[`armV${n}`].rotation.x = -hoch * 1.75 + tief * 0.25 + ruh - kippt * 0.7; l[`armV${n}`].rotation.z = s * (hoch * 0.25 - tief * 0.12 + kippt * 0.75); l[`handV${n}`].rotation.x = -hoch * 0.4 + tief * 0.75 - kippt * 0.3; l[`handV${n}`].rotation.z = s * kippt * 0.5;
      l[`armH${n}`].rotation.x = hoch * 0.3 + tief * 0.55 + 0.05; l[`armH${n}`].rotation.z = -s * (0.05 - tief * 0.42 + hoch * 0.1); l[`handH${n}`].rotation.x = -tief * 0.6; l[`handH${n}`].rotation.z = s * tief * -0.35;
    }
    l.tiegel.rotation.x = sin(t * 2.7) * 0.26 * kalt + tief * 0.75 - hoch * 0.5 - kippt * 1.5; l.tiegel.rotation.z = cos(t * 2.1) * 0.2 * kalt;
    // Drei Anker schlagen ein, halten die Ketten und ziehen ihn aus dem Boden.
    this.anker.forEach((k, i) => { const r = w + PI + (i - 1) * 2.1, x = a.x + cos(r) * 1.1, y = a.y + sin(r) * 1.1, faellt = zu(i * 0.05, 0.14 + i * 0.05, t); this.stelle(k, x, (1 - faellt) * 3 - 0.16 - weg * 0.9, y, r + PI / 2); k.scale.setScalar(0.82); k.rotation.set(0.12, k.rotation.y, i === 1 ? 0 : 0.18); k.da = faellt > 0.02 ? 1 - weg : 0; k.hell = 0.9; if (faellt >= 1 && k.lauf !== a.lauf) { k.lauf = a.lauf; if (t < 0.6 && !nach) { f.staubwolke(b.wx(x), 0.1, b.wz(y), '#b7a48c', 5); f.ring(b.wx(x), b.wz(y), 0.55, '#ffb06a', 0.3); } } });
    b.kontakt.setze(X, 0.02, Z, 2.3 * auf * (1 - weg), 2 * auf * (1 - weg), '#000'); b.hof.setze(X + vorn[0] * 0.5, 0.05, Z + vorn[1] * 0.5, 3.2, 3.2, '#ff7a24', { hell: 0.42 * kalt * auf * (1 - weg) });
    if (!nach) this.kreise.setze(X, 0.05, Z, this.f.korr.radius * 2, this.f.korr.radius * 2, '#ff9a4a', { hell: 0.45 });
    if (dt && Math.random() < dt * 20 * kalt * b.art.zierde * auf) f.licht.neu(X + vorn[0] * 0.3, 1.35, Z + vorn[1] * 0.3, Math.random() < 0.5 ? '#ffb04a' : '#ff6a1e', { v: [(Math.random() - 0.5) * 0.5, 0.9, (Math.random() - 0.5) * 0.5], l: 0.8, r: 0.15 }); if (dt && kalt < 0.7 && Math.random() < dt * 9 * b.art.zierde) f.staub.neu(X + (Math.random() - 0.5) * 0.7, 1.6, Z + (Math.random() - 0.5) * 0.7, '#8d8890', { v: [0, 0.5, 0], l: 1.1, r: 0.3, wachs: 0.35, a: 0.3 });
    if (weg > 0.1 && !g.zerfiel) { g.zerfiel = true; f.splittere(X, 0.9, Z, '#4a4145', 12, 0.13, 1.5); f.staubwolke(X, 0.3, Z, '#8a7f7a', 9, 0.45); } if (!nach) g.zerfiel = false;
  }

  // ---------- Niva ----------
  /** Wo Niva kreist: Höhe, Ort und Blick zur Zeit t. */
  flug(a, t) { const w = t * 0.95 + a.lauf * 1.3, ein = 1 - weich(t / 1.0); return { x: a.x + cos(w) * KREIS, y: a.y + sin(w) * KREIS, hoch: HOCH + sin(t * 1.3) * 0.14 + ein * 3.2, w: w + PI / 2 }; }
  male_niva(a, nach, dt) {
    const b = this.b, g = this.niva, l = g.gelenk, t = a.t, f = b.effekte, F = this.f.niva, sturz = a.wie === 'gestuerzt' || !!a.sturz; let o = this.flug(a, sturz ? t - (F.sturzDauer - Math.max(0, a.sturz?.rest ?? 0)) : t + nach), q = 0, da = zu(0.25, 0.95, t);
    if (sturz) { if (nach) { g.visible = false; return; } q = klemme(1 - a.sturz.rest / F.sturzDauer); const e = q * q, w = Math.atan2(a.sturz.y - o.y, a.sturz.x - o.x), h = zu(0, 0.3, q); o = { x: o.x + (a.sturz.x - o.x) * weich(q * 1.3), y: o.y + (a.sturz.y - o.y) * weich(q * 1.3), hoch: o.hoch + sin(q * PI) * 0.5 - (o.hoch - 0.3) * e, w: o.w + Math.atan2(sin(w - o.w), cos(w - o.w)) * h }; }
    else if (nach) { o.hoch += nach * nach * 2.6; da = 1 - zu(0.15, 1.15, nach); }
    this.stelle(g, o.x, o.hoch, o.y, o.w); g.da = da; g.hell = 1.1; g.rotation.x = sturz ? zu(0, 0.45, q) * 1.5 : nach ? -0.45 * weich(nach) : (1 - weich(t)) * 0.5; g.rotation.z = sturz ? 0 : -0.3;
    // Der Flügelschlag läuft vom Rumpf zur Spitze. Bei jeder Salve drückt sie die Flügel kurz nach unten.
    let stoss = 0; for (const s of F.schlaege) { const v = t - s; stoss = Math.max(stoss, v < 0 ? zu(-0.3, 0, v) : 1 - zu(0, 0.5, v)); } if (sturz || nach) stoss = 0; const ph = t * 3.1 + nach * 7, falt = sturz ? zu(0, 0.4, q) : 0;
    for (const [s, n] of [[1, 'A'], [-1, 'B']]) { const schlag = (v, m) => s * (sin(ph - v) * m * (1 - falt) - stoss * m * 1.1 + falt * 1.05); l[`fluegel${n}`].rotation.z = schlag(0, 0.3); l[`mitte${n}`].rotation.z = schlag(0.7, 0.3); l[`spitze${n}`].rotation.z = schlag(1.4, 0.36); for (let i = 0; i < 4; i++) { l[`faden${i}${n}`].rotation.x = sin(t * 4 - i) * 0.25 + 0.2; l[`faden${i}${n}`].rotation.y = s * sin(t * 2.6 + i * 1.4) * 0.22; } }
    for (let i = 0; i < 3; i++) { l[`schwanz${i}`].rotation.y = sin(t * 2.4 - i * 0.9) * 0.2 * (1 - falt); l[`schwanz${i}`].rotation.x = -cos(t * 1.9 - i * 0.8) * 0.12; }
    const offen = sturz ? a.sturz.offen : F.schlaege.length - a.schlag; for (let i = 0; i < 5; i++) { const m = l[`licht${i}`], an = F.schlaege.length - i <= offen; m.visible = an; m.scale.setScalar(an && F.schlaege.length - i === offen ? 1 + stoss * 0.5 : 1); } // je offene Salve ein Licht auf dem Rücken
    // Zuerst kommt nur der Schatten der zwei breiten Flossen.
    const sg = (sturz ? 2.5 - q * 1.6 : 2.5 + (1 - weich(t)) * 1.2), X = b.wx(o.x), Z = b.wz(o.y); this.schwinge.setze(X, 0.04, Z, sg * 1.25, sg * 1.25, '#fff', { dreh: blick(o.w) + PI }); this.schwinge.m.material.opacity = 0.6 * (nach ? 1 - zu(0, 0.9, nach) : zu(0, 0.35, t)) * (b.art.schatten ? 1 - zu(0.9, 1.6, t) : 1); // danach wirft sie ihren echten Schatten, außer in der sparsamen Stufe
    if (!nach && !sturz) this.kreise.setze(b.wx(a.x), 0.05, b.wz(a.y), F.radius * 2, F.radius * 2, '#8fb4ff', { hell: 0.45 });
    if (dt && Math.random() < dt * 22 * b.art.zierde) f.licht.neu(X + (Math.random() - 0.5) * 1.6, g.position.y - boden(X, Z) - 0.15, Z + (Math.random() - 0.5) * 1.2, '#9fc8ff', { v: [0, -0.9, 0], l: 0.8, r: 0.12 });
  }

  // ---------- Meldungen des Spiels ----------
  effekt(art, e) {
    const b = this.b, f = b.effekte, x = b.wx(e.x ?? 0), z = b.wz(e.y ?? 0);
    if (art === 'grossruf') { this.winkel = undefined; this.ab = this.ab.filter((q) => q.a.id !== e.id); if (e.id === 'ritt') { const p = ortVon(e.bahn, 0); f.ring(b.wx(p.x), b.wz(p.y), 1.4, '#8fe6d2', 0.6); } }
    if (art === 'grossende') this.ab.push({ a: e, t: 0 });
    if (art === 'grossfolge' && e.id === 'ritt') { f.ring(x, z, 1.5, '#ffd27a', 0.45); f.ring(x, z, 2, '#8fe6d2', 0.5); }
    if (art === 'grossfolge' && e.id === 'korr') { this.strom = { x: e.x, y: e.y, w: e.winkel, t: 0, n: 0 }; f.splittere(x, 1.1, z, '#5a4c4e', 9, 0.12, 1.9); }
    if (art !== 'grossschlag') return;
    if (e.id === 'ritt') { f.licht.neu(x, 0.6, z, e.kehrt ? '#ffd27a' : '#8fe6d2', { l: 0.22, r: 0.5, a: 0.5 }); if (b.darf(`ritt${Math.round(e.x)}${Math.round(e.y)}`, 0.06)) { f.ring(x, z, e.kehrt ? 0.9 : 0.7, e.kehrt ? '#ffd27a' : '#8fe6d2', 0.35); f.funken(x, 0.5, z, e.kehrt ? '#ffe2a0' : '#b8fff0', 4, 2, 0.11); } return; }
    if (e.id === 'korr') { const vx = Math.cos(e.winkel) * 0.95, vz = Math.sin(e.winkel) * 0.95; f.ring(x + vx, z + vz, 1.1, '#ffb04a', 0.35); f.ring(x, z, e.r, '#ff8a3a', 0.55); f.staubwolke(x + vx, 0.1, z + vz, '#a08c7a', 10, 0.4, 1.6); f.funken(x + vx, 0.3, z + vz, '#ffb04a', 14, 3, 0.14); f.splittere(x + vx, 0.2, z + vz, '#5a4c4e', 7, 0.1, 1.8); for (const o of e.orte) { f.licht.neu(b.wx(o.x), 0.4, b.wz(o.y), '#ff8a3a', { l: 0.3, r: 0.8 }); f.splitter.zacke(b.wx(o.x), b.wz(o.y), 0.42, '#ff9a4a', 0.35, 0.2); } return; }
    if (e.sturz) { for (let i = 0, n = b.ruhig ? 16 : 34; i < n; i++) { const w = i / n * PI * 2, c = Math.cos(w), s = Math.sin(w); f.licht.neu(x + c * 0.25, 0.3, z + s * 0.25, i % 3 ? '#7fb0ff' : '#dff0ff', { v: [c * 3.4, 2.2 + (i % 4) * 0.5, s * 3.4], g: 9, l: 0.75, r: 0.2 }); } f.ring(x, z, e.r, '#8fb4ff', 0.5); f.ring(x, z, e.r * 1.5, '#dff0ff', 0.7); for (const o of e.orte) f.licht.neu(b.wx(o.x), o.flug ? 1.2 : 0.4, b.wz(o.y), '#bcd8ff', { l: 0.35, r: 1 }); return; }
    const a = b.spiel?.gross?.an, o = a ? this.flug(a, a.t) : { x: e.x, y: e.y, hoch: HOCH }, von = [b.wx(o.x), o.hoch, b.wz(o.y)]; for (const q of e.orte) { const nach = [b.wx(q.x), q.flug ? 1.2 : 0.4, b.wz(q.y)]; for (let k = 0; k <= 12; k++) { const v = k / 12; f.licht.neu(von[0] + (nach[0] - von[0]) * v, von[1] + (nach[1] - von[1]) * v + sin(v * PI) * 0.35, von[2] + (nach[2] - von[2]) * v, k % 3 ? '#6fa4ff' : '#eaf4ff', { l: 0.14 + v * 0.22, r: 0.14 + v * 0.1 }); } f.funken(...nach, '#a8ccff', 5, 1.6, 0.12); f.ring(nach[0], nach[2], 0.6, '#8fb4ff', 0.3); }
  }
  /** Der Gussstrom läuft sichtbar durch den Korridor und kühlt von hinten her aus. */
  male_strom(dt) {
    const q = this.strom; if (!q) return; const b = this.b, F = this.f.korr; q.t += dt; if (q.t > 1.5) { this.strom = null; return; } const c = Math.cos(q.w), s = Math.sin(q.w), n = 11;
    for (let i = 0; i < n; i++) { const v = (i + 0.5) / n, an = zu(v * 0.28, v * 0.28 + 0.08, q.t), kalt = zu(0.35 + v * 0.3, 1.1 + v * 0.35, q.t), l = v * F.gussLang, x = b.wx(q.x + c * l), z = b.wz(q.y + s * l); if (an <= 0) continue; for (const d of [-0.5, 0, 0.5]) b.hof.setze(x - s * d * F.gussBreit * 0.62, 0.07, z + c * d * F.gussBreit * 0.62, 1.15, 1.15, kalt < 0.4 ? '#ff8a24' : '#c83c10', { hell: an * (1 - kalt) * 0.42 }); if (dt && i >= q.n) { q.n = i + 1; b.effekte.funken(x, 0.2, z, '#ffc060', 5, 2, 0.13); } }
  }

  // ---------- Zielvorschau ----------
  /** Zeigt genau, was grossmacht.js gerade ausgerechnet hat: Strecke, Kreis oder Korridor und jeden erreichbaren Gegner. */
  zeigeZiel(q, zeit, spiel) {
    const b = this.b, farbe = q.ok ? q.farbe : '#ff8a78', puls = b.ruhig ? 0 : zeit, f = q.f; if (!q.p) return;
    if (q.bahn) { const l = q.lang, p = ortVon(q.bahn.punkte, 0); for (let s = 0.35 + (puls * 1.4) % 0.62; s < l; s += 0.62) { const o = ortVon(q.bahn.punkte, s); this.spur.setze(b.wx(o.x), 0.08, b.wz(o.y), 0.78, 0.78, farbe, { dreh: -o.winkel - PI / 2 }); } const e = stelleAuf(q.bahn.punkte, l).at(-1); this.kreise.setze(b.wx(p.x), 0.07, b.wz(p.y), 1.7, 1.7, '#ffd98a'); this.kreise.setze(b.wx(e.x), 0.07, b.wz(e.y), 1, 1, farbe); }
    else if (q.r && q.x !== undefined) this.kreise.setze(b.wx(q.x), 0.07, b.wz(q.y), q.r * 2, q.r * 2, farbe); else if (f.radius && q.art === 'ruf') this.kreise.setze(b.wx(q.p.x), 0.07, b.wz(q.p.y), f.radius * 2, f.radius * 2, farbe, { hell: 0.7 });
    if (q.winkel !== undefined) { const l = f.gussLang / 2; this.bahn.setze(b.wx(q.von.x + Math.cos(q.winkel) * l), 0.08, b.wz(q.von.y + Math.sin(q.winkel) * l), f.gussLang, f.gussBreit, farbe, { dreh: -q.winkel }); }
    if (q.art === 'folge' && f.sturzWeite && q.von) this.kreise.setze(b.wx(q.von.x), 0.06, b.wz(q.von.y), f.sturzWeite * 2, f.sturzWeite * 2, '#c8dcff', { hell: 0.5 });
    for (const g of q.ziele) { const boss = !!g.daten.leben, gr = g === q.haupt ? 1.15 : boss ? 1.2 : 0.72; (boss ? this.bosse : this.ziele).setze(b.wx(g.x), g.daten.flug ? 1.2 : 0.5, b.wz(g.y), gr, gr, g === q.haupt ? '#ffffff' : farbe, { kamera: b.kamera }); }
  }

  male(spiel, ui, zeit, dt) {
    const a = spiel.gross?.an, bild = ui.horn?.bild, steht = ui.app?.pause; this.f = spiel.daten.grossmaechte.maechte; if (spiel !== this.spiel) { this.spiel = spiel; this.ab = []; this.strom = null; this.winkel = undefined; } const d = steht ? 0 : dt;
    if (bild) this.zeigeZiel(bild, zeit, spiel); for (const q of this.ab) q.t += d; if (this.ab.length) this.ab = this.ab.filter((q) => q.t < ABGANG[q.a.id] && !(a && a.id === q.a.id));
    if (this.modelle && (this.warm || a || this.ab.length || this.grob !== this.b.modelle.grob)) {
      this.baue(); for (const s of this.scharen) for (const g of s.figuren) g.visible = false; for (const q of [...this.ab, ...(a ? [{ a, t: 0 }] : [])]) this[`male_${q.a.id}`](q.a, q.t, d);
      if (this.warm) { this.warm--; for (const g of [this.reiter[0], this.korr, this.niva]) if (!g.visible) { g.visible = true; g.position.set(0, -60, 0); } } // einmal tief unter dem Feld gemalt: Shader und Formen liegen dann schon im Speicher
      for (const s of this.scharen) s.male(); this.leer = false;
    } else if (this.scharen && !this.leer) { this.leer = true; for (const s of this.scharen) { for (const g of s.figuren) g.visible = false; s.male(); } }
    this.male_strom(d); for (const q of [this.spur, this.kreise, this.bahn, this.ziele, this.bosse, this.schwinge]) q.fertig();
  }
}
