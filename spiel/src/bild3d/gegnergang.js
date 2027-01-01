// Wie sich die fein gebauten Gegner bewegen. Schritte hängen am zurückgelegten Weg: Ein Fuß, der steht, bleibt am Boden stehen.
// Verändert nur das Bild, nie den Spielzustand. Glieder heißen wie in werkzeuge/gegner: A liegt bei x > 0, B gegenüber.
import * as T from '../../lib/three.min.js';

const PI = Math.PI, PI2 = PI * 2, OBEN = new T.Vector3(0, 1, 0), VORN = new T.Vector3(0, 0, 1), HINTEN = new T.Vector3(0, 0, -1);
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = (v) => { const t = klemm(v); return t * t * (3 - 2 * t); }, sin = Math.sin, cos = Math.cos;

/** lang: Länge eines vollen Schrittpaars, steht: Anteil am Boden, hub: wie hoch der Fuß gehoben wird, auf: Wippen, wiege: Seitenlage, vor: Neigung nach vorn. */
export const GANG = {
  ritter: { art: 'zwei', lang: 0.62, steht: 0.62, hub: 0.085, auf: 0.03, wiege: 0.075, vor: 0.05, arm: 0.42, dreh: 0.16 },
  kraehe: { art: 'flug', takt: 11, weit: 0.62, nach: 0.75, gleitet: 0.42, lage: 0.12 },
  ghul: { art: 'zwei', lang: 0.56, steht: 0.58, hub: 0.075, auf: 0.035, wiege: 0.09, vor: 0.1, arm: 0.5, dreh: 0.2, tief: 0.035, schief: -0.07, armvor: -0.12 },
  ratte: { art: 'trippel', lang: 0.3, takt: 0.75, auf: 0.012, dreh: 0.12 },
  luchs: { art: 'vier', lang: 1.25, steht: 0.4, hub: 0.13, sprung: 0.13, nick: 0.2, folge: [0.5, 0.62, 0, 0.1] },
  meuchler: { art: 'zwei', lang: 0.72, steht: 0.56, hub: 0.07, auf: 0.015, wiege: 0.03, vor: 0.14, arm: 0.2, dreh: 0.12, tief: 0.06, krumm: 0.42, breit: 0.12, armvor: 0.15 },
  schamane: { art: 'zwei', lang: 0.5, steht: 0.62, hub: 0.05, auf: 0.025, wiege: 0.06, vor: 0.03, arm: 0.35, dreh: 0.12 },
  skelett: { art: 'zwei', lang: 0.6, steht: 0.58, hub: 0.08, auf: 0.025, wiege: 0.05, vor: 0.04, arm: 0.5, dreh: 0.18 },
  golem: { art: 'zwei', lang: 0.62, steht: 0.66, hub: 0.09, auf: 0.045, wiege: 0.1, vor: 0.05, arm: 0.4, dreh: 0.2, spur: 1.05 },
  waechter: { art: 'zwei', lang: 0.6, steht: 0.62, hub: 0.07, auf: 0.018, wiege: 0.035, vor: 0.02, arm: 0.2, dreh: 0.08 },
  spinnling: { art: 'viele', lang: 0.3, steht: 0.55, hub: 0.06, auf: 0.012, wiege: 0.05 },
  lindwurm: { art: 'flug', takt: 4.4, weit: 0.62, nach: 0.7, gleitet: 0.25, lage: 0.16, hoch: 0.16 },
  riese: { art: 'zwei', lang: 1.0, steht: 0.66, hub: 0.13, auf: 0.075, wiege: 0.085, vor: 0.05, arm: 0.42, dreh: 0.17 },
  sturmherr: { art: 'zwei', lang: 1.05, steht: 0.63, hub: 0.12, auf: 0.035, wiege: 0.04, vor: 0.02, arm: 0.25, dreh: 0.1 },
  eisenkoloss: { art: 'zwei', lang: 0.86, steht: 0.68, hub: 0.12, auf: 0.05, wiege: 0.085, vor: 0.03, arm: 0.34, dreh: 0.13 },
  nebelkoenigin: { art: 'schwebt' },
  kupferkaefer: { art: 'viele', lang: 0.34, steht: 0.6, hub: 0.05, auf: 0.012, wiege: 0.045, versatz: 0 },
  knochentrommler: { art: 'zwei', lang: 0.52, steht: 0.6, hub: 0.07, auf: 0.025, wiege: 0.055, vor: -0.02, arm: 0.1, dreh: 0.09 },
  windrochen: { art: 'flug', takt: 3.4, weit: 0.34, nach: 1.15, gleitet: 0.2, lage: 0.15, hoch: 0.04 },
  harzschnecke: { art: 'kriecht', lang: 0.42 },
  aschenlaeufer: { art: 'zwei', lang: 0.86, steht: 0.48, hub: 0.1, auf: 0.04, wiege: 0.05, vor: 0.3, arm: 0.85, dreh: 0.2, beuge: 0.75 },
  laternenmotte: { art: 'flug', takt: 9, weit: 0.6, nach: 0, gleitet: 0.12, lage: 0.12, hoch: 0.2 },
  glockengiesser: { art: 'zwei', lang: 0.92, steht: 0.68, hub: 0.1, auf: 0.055, wiege: 0.095, vor: 0.09, arm: 0.35, dreh: 0.12 },
  dornenhirsch: { art: 'vier', lang: 1.5, steht: 0.64, hub: 0.17, sprung: 0.03, nick: 0.035, folge: [0.25, 0.75, 0, 0.5] },
  bluete: { art: 'steht' },
  brutmutter: { art: 'viele', lang: 0.62, steht: 0.64, hub: 0.17, auf: 0.022, wiege: 0.03 },
};

const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3(), M = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion();
/** Drehung, die x auf `richtung` legt und y so nah wie möglich an `pol`. */
function rahmen(ziel, richtung, pol) { u.copy(richtung).normalize(); v.copy(pol).addScaledVector(u, -pol.dot(u)); if (v.lengthSq() < 1e-8) v.set(u.y, -u.x, 0.01); v.normalize(); w.crossVectors(u, v); return ziel.setFromRotationMatrix(M.makeBasis(u, v, w)); }

/** Ein Bein aus Schenkel und Schiene. Der Pol sagt, wohin das Knie zeigt. */
class Bein {
  constructor(g, ober, unter, fuss, pol, takt) {
    this.o = g.gelenk[ober]; this.u = g.gelenk[unter]; this.f = fuss && g.gelenk[fuss]; this.pol = pol; this.takt = takt; const t = this.u.teil, h = this.o.teil.ort, k = t.ort, z = this.f ? this.f.teil.ort : t.fuss ?? [k[0], 0.03, k[2]];
    this.eltern = this.o.parent; this.a0 = new T.Vector3(k[0] - h[0], k[1] - h[1], k[2] - h[2]); this.b0 = new T.Vector3(z[0] - k[0], z[1] - k[1], z[2] - k[2]); this.la = this.a0.length(); this.lb = this.b0.length(); this.ziel = new T.Vector3(...z); this.r1 = rahmen(new T.Quaternion(), this.a0, pol).invert(); this.r2 = rahmen(new T.Quaternion(), this.b0, pol).invert();
  }
  /** Setzt den Fuß an eine Stelle im Raum der ganzen Figur. `kipp` neigt die Sohle. */
  setze(x, y, z, kipp = 0) {
    let e = this.eltern; a.set(x, y, z); const kette = []; while (e && e.teil) { kette.push(e); e = e.parent; } for (let i = kette.length - 1; i >= 0; i--) a.sub(kette[i].position).applyQuaternion(q3.copy(kette[i].quaternion).invert());
    a.sub(this.o.position); const d = klemm(a.length(), Math.abs(this.la - this.lb) + 0.004, (this.la + this.lb) * 0.999), k = klemm((this.la * this.la + d * d - this.lb * this.lb) / (2 * this.la * d), -1, 1), h = Math.sqrt(1 - k * k);
    u.copy(a).normalize(); v.copy(this.pol).addScaledVector(u, -this.pol.dot(u)).normalize(); b.copy(u).multiplyScalar(this.la * k).addScaledVector(v, this.la * h); c.copy(u).multiplyScalar(d).sub(b);
    rahmen(q1, b, this.pol).multiply(this.r1); rahmen(q2, c, this.pol).multiply(this.r2); this.o.quaternion.copy(q1); this.u.quaternion.copy(q1).invert().multiply(q2);
    if (this.f) { q3.copy(q2).invert(); for (const e of kette) q3.multiply(q1.copy(e.quaternion).invert()); this.f.quaternion.copy(q3).multiply(q1.setFromAxisAngle(a.set(1, 0, 0), kipp)); }
  }
}

function beine(g) {
  if (g.beine) return g.beine; const G = GANG[g.art], n = g.gelenk, l = [], f = (x) => (n[x] ? x : null);
  if (G.art === 'zwei') for (const [s, t] of [['A', 0], ['B', 0.5]]) if (n[`bein${s}`]) l.push(new Bein(g, `bein${s}`, `schien${s}`, f(`fuss${s}`), G.knie === 'hinten' ? HINTEN : VORN, t));
  if (G.art === 'vier') for (const [name, t, pol] of [['VA', G.folge[0], G.vknie ?? HINTEN], ['VB', G.folge[1], G.vknie ?? HINTEN], ['HA', G.folge[2], VORN], ['HB', G.folge[3], VORN]]) l.push(new Bein(g, `bein${name}`, `schien${name}`, f(`fuss${name}`), pol, t));
  if (G.art === 'viele') for (let i = 0; n[`ober${i}A`]; i++) for (const [s, t] of [['A', 0], ['B', 0.5]]) l.push(new Bein(g, `ober${i}${s}`, `unter${i}${s}`, null, OBEN, (t + i * 0.5 + (G.versatz ?? 0.06) * i) % 1));
  return (g.beine = l);
}
/** Fußstellung zur Zeit p im Schritt: erst am Boden nach hinten, dann in der Luft nach vorn. */
const fuss = (p, st) => { const x = p - Math.floor(p); if (x < st) return [0.5 - x / st, 0, 0]; const t = (x - st) / (1 - st); return [weich(t) - 0.5, sin(PI * t) * (1 - 0.25 * t), t]; };
const setze = (m, x, y, z) => { if (m) m.rotation.set(x, y, z); };

/** weg: Strecke seit dem letzten Bild, kurve: Drehung je Sekunde, e: Gegner aus dem Spiel (darf fehlen). */
export function bewege(g, { zeit, dt, weg = 0, kurve = 0, e = null, spiel = null }) {
  const G = GANG[g.art]; if (!G) return; const s = g.scale.x || 1, n = g.gelenk; g.lauf = (g.lauf ?? (g.id * 0.37) % 1) + weg / ((G.lang ?? 0.6) * s); g.eile = (g.eile ?? 0) + ((weg > 1e-5 ? 1 : 0) - (g.eile ?? 0)) * Math.min(1, dt * 7); g.bogen = (g.bogen ?? 0) + (klemm(kurve, -4, 4) - (g.bogen ?? 0)) * Math.min(1, dt * 5);
  const o = { G, n, p: g.lauf, l: g.eile, k: g.bogen, zeit, dt, id: g.id, e, spiel, atem: sin(zeit * 1.9 + g.id) }; for (const m of g.netze) if (m.ruhe) m.position.copy(m.ruhe);
  ARTEN[G.art](g, o); EIGEN[g.art]?.(g, o);
}
function stelle(g, { G, p, l }) { const st = G.steht; for (const q of beine(g)) { const [z, y, t] = fuss(p + q.takt, st), zeh = t > 0 && t < 0.5 ? sin(PI2 * t) * 0.5 : t >= 0.5 ? -sin(PI2 * (t - 0.5)) * 0.25 : 0; q.setze(q.ziel.x * (G.spur ?? 1), q.ziel.y + y * G.hub * l, q.ziel.z + z * G.lang * st * l, zeh * l); } }

const ARTEN = {
  zwei(g, o) {
    const { G, n, p, l, k, atem } = o, f = PI2 * p, schwer = cos(2 * f + 0.4), wurzel = n.becken; wurzel.position.y -= G.auf * (0.5 + 0.5 * schwer) * l + (G.tief ?? 0); wurzel.position.x += sin(f + 0.6) * G.wiege * 0.35 * l; wurzel.rotation.set(G.vor * 0.4 * l + (G.krumm ?? 0) * 0.4, cos(f) * G.dreh * l, -sin(f + 0.6) * G.wiege * l - k * 0.02);
    setze(n.brust, G.vor * 0.6 * l + (G.krumm ?? 0) * 0.6 + atem * 0.012, -cos(f) * G.dreh * 1.9 * l + k * 0.04, sin(f + 0.3) * G.wiege * 1.25 * l + (G.schief ?? 0)); setze(n.kopf, -(G.vor * 0.7 * l + (G.krumm ?? 0) * 0.85) - schwer * 0.02 * l, cos(f) * G.dreh * 0.9 * l + k * 0.12, -(G.schief ?? 0) * 0.7);
    for (const [seite, vz] of [['A', 1], ['B', -1]]) { const w = -vz * cos(f - 0.25) * G.arm * l; setze(n[`arm${seite}`], w + (G.armvor ?? 0), 0, vz * (0.06 + (G.breit ?? 0)) + atem * 0.015 * vz); setze(n[`unter${seite}`], -0.22 - (G.beuge ?? 0) - Math.max(0, -w) * 0.8, 0, 0); }
    stelle(g, o);
  },
  viele(g, o) {
    const { G, n, p, l, k, atem } = o, f = PI2 * p; n.rumpf.position.y += sin(2 * f) * G.auf * l + atem * 0.006; n.rumpf.rotation.set(sin(2 * f + 1) * 0.02 * l, sin(f) * G.wiege * l, sin(f + 0.8) * G.wiege * l - k * 0.02);
    setze(n.leib, 0.03 * sin(2 * f + 2) * l + atem * 0.02, -k * 0.09 - sin(f) * G.wiege * 1.6 * l, 0); setze(n.kopf, atem * 0.03, k * 0.1 + sin(o.zeit * 0.7 + o.id) * 0.1, 0); stelle(g, o);
    for (const [q, vz] of [['A', 1], ['B', -1]]) { setze(n[`zange${q}`], 0, vz * (0.08 + 0.12 * Math.max(0, sin(o.zeit * 2.3 + o.id))), 0); setze(n[`taster${q}`], sin(o.zeit * 3.1 + vz) * 0.12, 0, 0); }
  },
  /** Galopp: strecken, landen, sammeln. Die Vorderläufe setzen eine halbe Schrittlänge nach den Hinterläufen auf. */
  vier(g, o) {
    const { G, n, p, l, k, zeit, id } = o, f = PI2 * p, r = n.rumpf; r.position.y += (0.5 - 0.5 * cos(f + 0.9)) * G.sprung * l - 0.015 * l; r.rotation.set(sin(f + 0.5) * G.nick * l, 0, -klemm(k * 0.06, -0.2, 0.2));
    setze(n.kopf, -sin(f + 0.5) * G.nick * 0.85 * l + o.atem * 0.02, k * 0.1, 0); setze(n.schwanz, 0.25 * sin(f - 0.6) * l, sin(zeit * 2 + id) * 0.2 - k * 0.1, 0); stelle(g, o);
  },
  /** Kleine Tiere: kurze schnelle Schritte, der Schwanz schwingt verzögert nach. */
  trippel(g, o) {
    const { G, n, p, l, k, zeit, id } = o, f = PI2 * p, r = n.rumpf; r.position.y += Math.abs(sin(f)) * G.auf * l; r.rotation.set(sin(2 * f) * 0.025 * l, sin(f) * G.dreh * l, sin(f) * 0.05 * l);
    for (const [q, v] of [['VA', 0], ['VB', PI], ['HA', PI], ['HB', 0]]) setze(n[`bein${q}`], sin(f + v) * 0.7 * l, 0, 0); g.nach = (g.nach ?? 0) + (k - (g.nach ?? 0)) * Math.min(1, o.dt * 3);
    setze(n.kopf, sin(f + 1) * 0.06 * l, -sin(f) * G.dreh * 0.8 * l + k * 0.08, 0); setze(n.schwanz, 0.05 * sin(f), -k * 0.12 + sin(f * 0.5 + id) * 0.25, 0); setze(n.schwanz2, 0.1 * sin(f + 1), -g.nach * 0.2 + sin(f * 0.5 + id - 1.1) * 0.45, 0);
  },
  /** Ohne Beine: das Kleid schwebt, die Schleier folgen der Bewegung. */
  schwebt(g, o) {
    const { n, l, k, zeit, atem, id } = o, w = n.becken; w.position.y += 0.03 + sin(zeit * 1.5 + id) * 0.025; w.rotation.set(0.07 * l, 0, -k * 0.04); setze(n.brust, -0.05 * l + atem * 0.015, k * 0.06, 0); setze(n.kopf, -0.03 * l, k * 0.12 + sin(zeit * 0.6) * 0.08, 0); setze(n.haar, 0.16 * l + sin(zeit * 1.3) * 0.05, -k * 0.12, sin(zeit * 0.9 + 1) * 0.05);
    for (const m of g.netze) if (m.teil.winkel !== undefined) { const a0 = m.teil.winkel, hinten = -cos(a0); m.quaternion.setFromAxisAngle(a.set(cos(a0), 0, -sin(a0)), -(0.06 + 0.05 * sin(zeit * 1.7 + a0 * 2)) - (hinten > 0 ? hinten * 0.22 : hinten * 0.1) * l); }
    setze(n.armA, -0.35 + sin(zeit * 1.1) * 0.06, 0, 0.22); setze(n.armB, -0.15 + sin(zeit * 1.1 + 1) * 0.06, 0, -0.28); setze(n.unterA, -0.75, 0, 0); setze(n.unterB, -0.35, 0, 0); n.kugel.position.y += sin(zeit * 2.4) * 0.02;
  },
  /** Die Sohle zieht sich in Wellen zusammen, das Haus kippt träge nach. */
  kriecht(g, o) {
    const { n, p, l, k, zeit, id, atem } = o, f = PI2 * p; g.nach = (g.nach ?? 0) + (k - (g.nach ?? 0)) * Math.min(1, o.dt * 2.5); n.rumpf.scale.set(1 - 0.035 * sin(f) * l, 1 + 0.05 * sin(f + 0.7) * l, 1 + 0.075 * sin(f) * l); setze(n.haus, 0.05 * sin(f - 0.9) * l, 0, g.nach * 0.12 + 0.05 * sin(f * 0.5) * l);
    setze(n.kopf, -0.05 + 0.06 * sin(f + 0.8) * l, k * 0.16 + sin(zeit * 0.7 + id) * 0.14, 0); for (const [q, v] of [['A', 1], ['B', -1]]) setze(n[`fuehler${q}`], 0.1 * sin(zeit * 1.7 + v) + atem * 0.05, 0, v * (0.08 + 0.12 * sin(zeit * 1.1 + v * 2 + id)));
  },
  steht() {},
  /** Wechsel zwischen Schlagen und Gleiten. Der Abschlag ist kräftiger und schneller als der Rückschlag. */
  flug(g, o) {
    const { G, n, zeit, k, id, dt } = o, ruhig = weich(0.5 + 1.6 * (sin(zeit * 0.8 + id * 2.1) * 0.6 + sin(zeit * 0.47 + id) * 0.4 - (1 - 2 * (G.gleitet ?? 0.3)))); g.schlag = (g.schlag ?? id) + dt * G.takt * (1 - 0.35 * ruhig) * (o.takt ?? 1); const x = g.schlag, f = x + 0.35 * sin(x), stark = (1 - 0.86 * ruhig) * (o.stark ?? 1);
    const arm = sin(f) * G.weit * stark + (G.hoch ?? 0.1) + 0.1 * ruhig, hand = sin(f - 1.1) * G.weit * G.nach * stark - 0.08 + 0.1 * ruhig; g.innen.position.y = g.modell.flug + sin(zeit * 1.7 + id) * 0.05 - sin(f + 0.3) * 0.045 * stark; g.arm = arm;
    n.rumpf.rotation.set((G.nick ?? 0) - 0.05 * sin(f) * stark + 0.05 * ruhig, 0, -klemm(k * G.lage, -0.6, 0.6)); for (const [q, vz] of [['A', 1], ['B', -1]]) { setze(n[`fluegel${q}`], cos(f) * 0.12 * stark, vz * cos(f) * 0.08 * stark, vz * arm); setze(n[`hand${q}`], 0, vz * (0.1 - 0.16 * cos(f) * stark), vz * hand); }
    setze(n.kopf, 0.05 * sin(f) * stark, k * 0.14 + sin(zeit * 0.9 + id * 3) * 0.12 * ruhig, 0); setze(n.schwanz, 0.06 * sin(f - 0.8) * stark, -k * 0.13, k * 0.1);
  },
};

/** Was nur eine Art tut. Liest dafür den Spielzustand. */
const EIGEN = {
  ritter(g, { n, p, l }) { const f = PI2 * p; n.armB.rotation.x = -0.5 + sin(f) * 0.07 * l; n.unterB.rotation.set(-0.55, 0.25, 0); n.schild.rotation.set(0.95, 0, 0); n.armB.rotation.z -= 0.1; n.armA.rotation.x *= 0.7; },
  ghul(g, { n, p, l }) { const f = PI2 * p; n.armA.rotation.x = -0.25 + Math.max(-0.4, -cos(f - 0.7)) * 0.6 * l; n.unterA.rotation.x = -0.25 - Math.max(0, cos(f - 1.4)) * 0.5 * l; n.kopf.rotation.z += sin(f) * 0.05 * l; },
  meuchler(g, { n, p, l }) { const f = PI2 * p; for (const [q, v] of [['A', 1], ['B', -1]]) { n[`unter${q}`].rotation.x = -0.35 + v * sin(f) * 0.1 * l; n[`klinge${q}`].rotation.set(0.35, v * -0.35, 0); } },
  schamane(g, { n, p, l, zeit }) { const f = PI2 * p; n.armA.rotation.set(-0.35 + sin(f) * 0.12 * l, 0, 0.12); n.unterA.rotation.set(-0.5, 0, 0); n.stab.rotation.set(0.85 + sin(f + 0.5) * 0.1 * l + sin(zeit * 1.4) * 0.02, 0, -0.1); },
  skelett(g, { n, p, l }) { const f = PI2 * p; n.armB.rotation.x = -0.35 + sin(f) * 0.12 * l; n.unterB.rotation.x = -0.6; n.schild.rotation.x = 0.8; n.kopf.rotation.z += sin(2 * f) * 0.05 * l; },
  golem(g, { n, p, l, dt }) { const f = PI2 * p; n.unterA.rotation.x = -0.12 - Math.max(0, cos(f - 0.6)) * 0.3 * l; n.unterB.rotation.x = -0.12 - Math.max(0, -cos(f - 0.6)) * 0.3 * l; const w = g.prall = Math.max(0, (g.prall ?? 0) - dt * 4), v = weich(w) * (g.prallseite ?? 1); n.brust.rotation.y += v * 0.28; n.kopf.rotation.y -= v * 0.2; n.brust.position.x += v * 0.03; }, // Magie gleitet ab
  /** Die drei Platten ziehen sich vor dem Schutz zusammen und stehen nur während des Schutzes dicht. */
  waechter(g, { n, p, l, zeit, dt, e, spiel, id }) {
    const d = e?.daten, offen = !d || !spiel || e.bannBis >= spiel.zeit || e.stummBis > spiel.zeit || e.liegt > 0, t = d && spiel ? (spiel.zeit - e.geburt) % d.schildAlle : 0, bis = d ? d.schildAlle - d.schildDauer - t : 9, zu = offen ? 0 : bis > 0 ? weich(1 - bis / 2.2) * 0.75 : 1; g.zu = (g.zu ?? 0) + (zu - (g.zu ?? 0)) * Math.min(1, dt * 9); g.platten = (g.platten ?? id) + dt * (0.5 + g.zu * 2.6);
    for (let i = 0; i < 3; i++) { const m = n[`platte${i}`], w = g.platten + i * PI2 / 3, r = 0.5 - g.zu * 0.17; m.position.set(sin(w) * r, 0.62 + sin(zeit * 1.8 + i * 2) * 0.03 * (1 - g.zu) - (e?.bannBis >= (spiel?.zeit ?? 0) ? 0.16 : 0), cos(w) * r); m.rotation.set(e?.bannBis >= (spiel?.zeit ?? 0) ? 0.5 : 0, w, 0); const s = 1 + g.zu * 0.28; m.scale.set(s * 1.05, s, s); }
    n.armA.rotation.set(-0.3 + sin(PI2 * p) * 0.08 * l, 0, 0.1); n.unterA.rotation.set(-0.35, 0, 0); n.speer.rotation.set(0.3, 0, 0);
  },
  spinnling(g, { n, p }) { n.leib.rotation.x += 0.05 * sin(PI2 * p * 2); },
  /** Hals und Schwanz folgen der Kurve nacheinander, der Schwanz gliedweise verzögert. */
  lindwurm(g, { n, k, zeit, dt }) {
    g.nach = (g.nach ?? 0) + (k - (g.nach ?? 0)) * Math.min(1, dt * 2.2); g.nach2 = (g.nach2 ?? 0) + (g.nach - (g.nach2 ?? 0)) * Math.min(1, dt * 2.2); const f = g.schlag + 0.35 * sin(g.schlag);
    setze(n.hals, 0.05 * sin(f + 0.6), k * 0.16, 0); setze(n.kopf, 0.12 - 0.05 * sin(f + 0.2), k * 0.14 + sin(zeit * 0.8) * 0.08, 0); setze(n.kiefer, 0.06 + 0.05 * sin(zeit * 1.6), 0, 0);
    setze(n.schwanz0, -0.05 * sin(f - 0.7), -k * 0.12 + sin(zeit * 1.3) * 0.05, 0); setze(n.schwanz1, -0.08 * sin(f - 1.3), -g.nach * 0.18 + sin(zeit * 1.3 - 0.8) * 0.08, 0); setze(n.schwanz2, -0.1 * sin(f - 1.9), -g.nach2 * 0.24 + sin(zeit * 1.3 - 1.6) * 0.12, 0); for (const q of ['A', 'B']) setze(n[`bein${q}`], 0.35 + 0.08 * sin(f), 0, 0);
  },
  riese(g, { n, p, l }) { const f = PI2 * p; n.armA.rotation.x = -0.2 + sin(f) * 0.16 * l; n.unterA.rotation.x = -0.35; n.keule.rotation.x = -0.45 + sin(f + 0.8) * 0.06 * l; n.unterB.rotation.x -= 0.12; },
  sturmherr(g, { n, p, l, e, spiel }) { const f = PI2 * p, k = e?.daten.koennen; g.vorwarnung = k && spiel?.zustand === 'welle' && !(e.betaeubt > 0) ? weich(1 - (e.kraftUhr ?? k.alle * 0.6) / 1.5) : 0; const v = g.vorwarnung; n.armA.rotation.set(-0.3 + sin(f) * 0.1 * l - v * 1.1, 0, 0.12); n.unterA.rotation.x = -0.4 - v * 0.2; n.speer.rotation.x = 0.35 - v * 0.2; n.brust.rotation.x -= v * 0.12; },
  /** Bei der Raserei stehen die Lüftungsklappen offen und die Kolben laufen schneller. Danach schließt sich alles wieder. */
  eisenkoloss(g, { n, p, l, dt, e, spiel, zeit }) {
    const rast = e && spiel && e.sturmBis > spiel.zeit ? 1 : 0; g.glut = (g.glut ?? 0) + (rast - (g.glut ?? 0)) * Math.min(1, dt * (rast ? 6 : 1.5)); g.kolben = (g.kolben ?? 0) + dt * (2.5 * l + 1 + g.glut * 13); for (const [q, v] of [['A', 1], ['B', -1]]) { setze(n[`klappe${q}`], 0, 0, v * g.glut * 0.9); n[`kolben${q}`].position.y += (0.5 + 0.5 * sin(g.kolben + (v > 0 ? 0 : PI))) * 0.07 - 0.03; }
    n.brust.position.y += sin(zeit * 30) * 0.004 * g.glut; n.brust.rotation.x += g.glut * 0.12;
  },
  nebelkoenigin(g, { n, e, spiel }) { const k = e?.daten.koennen; g.vorwarnung = k && spiel?.zustand === 'welle' && !(e.betaeubt > 0) ? weich(1 - (e.kraftUhr ?? k.alle * 0.6) / 1.4) : 0; const v = g.vorwarnung; n.armA.rotation.x -= v * 0.9; n.armB.rotation.x -= v * 1.1; n.armA.rotation.z += v * 0.5; n.armB.rotation.z -= v * 0.5; n.kopf.rotation.x -= v * 0.15; },
  /** Gefallene Platten fehlen. Trifft ihn etwas, ducken sich die übrigen kurz. */
  kupferkaefer(g, { n, dt, e, l, p }) {
    const noch = e?.platten ?? 3; for (let i = 0; i < 3; i++) { const m = n[`platte${i}`]; m.visible = i < noch; m.rotation.x = 0.02 * sin(PI2 * p * 2 - i) * l; } if (g.plattenVor > noch) g.duck = 1; g.plattenVor = noch;
    g.duck = Math.max(0, (g.duck ?? 0) - dt * 3.5); n.rumpf.position.y -= weich(g.duck) * 0.05; n.kopf.rotation.x += weich(g.duck) * 0.3;
  },
  /** Trommelt im Laufen leise mit. Zum großen Schlag hebt er beide Schlägel weit über den Kopf. */
  knochentrommler(g, { n, p, l, e, dt }) {
    const f = PI2 * p * 2, k = e?.daten.kann, holt = k && e.k?.holt > 0 ? weich(1.35 * (1 - e.k.holt / k.ausholen)) : 0; if (g.holtVor > 0.5 && !(e?.k?.holt > 0)) g.schlagt = 1; g.holtVor = holt; g.schlagt = Math.max(0, (g.schlagt ?? 0) - dt * 3.2); g.vorwarnung = holt; const wumm = g.schlagt > 0 ? sin(PI * g.schlagt) : 0;
    for (const [q, v] of [['A', 1], ['B', -1]]) { const t = Math.max(0, sin(f + (v > 0 ? 0 : PI))) * 0.35 * l * (1 - holt); n[`arm${q}`].rotation.set(-0.5 - holt * 2.2 - t * 0.3 + wumm * 0.25, 0, v * (0.18 + holt * 0.25)); n[`unter${q}`].rotation.set(-0.75 - t + holt * 0.35 + wumm * 0.35, v * -0.55 * (1 - holt), 0); n[`schlaegel${q}`].rotation.set(0.55 - t * 0.8 - holt * 0.3 + wumm * 0.4, v * -0.35, 0); }
    n.trommel.rotation.x = 0.03 * sin(f) * l + wumm * 0.16; n.brust.rotation.x += -holt * 0.16 + wumm * 0.14; n.kopf.rotation.x += -holt * 0.2 + wumm * 0.2;
  },
  /** Die Welle läuft vom Vorderrand zum Schwanz. Vor dem Schub zieht er die Flossen an, im Schub liegen sie flach nach hinten. */
  windrochen(g, { n, k, zeit, dt, e }) {
    const a0 = e?.daten.kann, z = e?.k, zieht = a0 && z?.holt > 0 ? weich(1.3 * (1 - z.holt / a0.ausholen)) : 0, gleit = z?.gleitet > 0 ? 1 : 0; g.zieht = (g.zieht ?? 0) + (zieht - (g.zieht ?? 0)) * Math.min(1, dt * 12); g.gleitet = (g.gleitet ?? 0) + (gleit - (g.gleitet ?? 0)) * Math.min(1, dt * 9); g.vorwarnung = g.zieht;
    const f = g.schlag + 0.35 * sin(g.schlag), r = 1 - 0.8 * g.gleitet - 0.6 * g.zieht; g.nach = (g.nach ?? 0) + (k - (g.nach ?? 0)) * Math.min(1, dt * 2.4);
    for (const [q, v] of [['A', 1], ['B', -1]]) { const m = n[`fluegel${q}`]; m.rotation.z = m.rotation.z * r + v * g.zieht * 0.75; m.rotation.y = v * (g.zieht * 0.35 + g.gleitet * 0.42); n[`hand${q}`].rotation.z = n[`hand${q}`].rotation.z * r + v * g.zieht * 0.5; n[`hand${q}`].rotation.y = v * g.gleitet * 0.4; setze(n[`hint${q}`], 0.1 * cos(f - 1.3) * r, v * (g.zieht * 0.2 + g.gleitet * 0.2), v * (0.04 + sin(f - 1.2) * 0.36 * r + g.zieht * 0.6)); }
    n.rumpf.rotation.x += -g.zieht * 0.22 + g.gleitet * 0.1; setze(n.schwanz0, 0.1 * sin(f - 1.6) * r, -k * 0.12, 0); setze(n.schwanz1, 0.16 * sin(f - 2.3) * r, -g.nach * 0.2 + 0.1 * sin(zeit * 1.4), 0); setze(n.schwanz2, 0.2 * sin(f - 3) * r, -g.nach * 0.3 + 0.16 * sin(zeit * 1.4 - 0.9), 0);
  },
  /** Der helle Tropfen wandert über die Rille des Hauses nach hinten, bis er sich löst. */
  harzschnecke(g, { n, e, zeit }) {
    const k = e?.daten.kann, t = klemm((e?.k?.lief ?? 1.6) / (k?.felder ?? 3)), w = -0.35 + 2.6 * weich(t), m = n.tropfen, r = 0.27; m.position.set(-sin(w) * r * 0.36, 0.24 + sin(w) * r * 0.93, -0.07 + cos(w) * r - 0.0); if (t > 0.86) m.position.y -= (t - 0.86) * 0.9;
    m.scale.setScalar((0.3 + 0.8 * weich(t * 1.4)) * (1 + 0.06 * sin(zeit * 5))); m.rotation.set(0, 0, 0);
  },
  /** Beim Aufladen krümmt er sich und das Glutband wächst. Im Spurt liegt er fast waagerecht. */
  aschenlaeufer(g, { n, p, l, dt, e, spiel, zeit }) {
    const f = PI2 * p, k = e?.daten.kann, z = e?.k, lad = k && z?.holt > 0 ? weich(1.1 * (1 - z.holt / k.ausholen)) : 0, rennt = e && spiel && e.sturmBis > spiel.zeit && z?.holt === 0 ? 1 : 0; g.lad = (g.lad ?? 0) + (lad - (g.lad ?? 0)) * Math.min(1, dt * 10); g.rennt = (g.rennt ?? 0) + (rennt - (g.rennt ?? 0)) * Math.min(1, dt * 7); g.vorwarnung = Math.max(g.lad, g.rennt);
    const s = z?.aus ? 0.25 : 0.62 + 0.75 * g.vorwarnung + 0.06 * sin(zeit * (5 + 14 * g.vorwarnung)); n.glutband.scale.set(s, 0.75 + 0.35 * s, 1); n.brust.rotation.x += g.lad * 0.35 + g.rennt * 0.22; n.kopf.rotation.x -= g.lad * 0.3 + g.rennt * 0.3; n.becken.position.y -= g.lad * 0.05;
    for (const [q, a0, v] of [['bahn0', 0, 0], ['bahn1', 1, 1.3], ['bahn2', -1, 2.4]]) { const h = (0.18 + 0.75 * l * (1 + 0.35 * g.rennt)) * (a0 ? 0.7 : 1) + 0.13 * sin(f * 2 - v) * l + 0.05 * sin(zeit * 2 + v), m = n[q]; m.rotation.set(h, 0, a0 * -0.12 * l); } setze(n.schal, 0.1 - 0.35 * l - 0.12 * sin(f * 2) * l, 0.2 * sin(f + 1) * l, 0);
  },
  /** Kurze weiche Schläge. Vor dem Ablenken bläht sich die Laterne und sie steht fast in der Luft. */
  laternenmotte(g, { n, k, zeit, dt, e, id }) {
    const a0 = e?.daten.kann, z = e?.k, ruft = a0 && z?.holt > 0 ? weich(1.2 * (1 - z.holt / a0.ausholen)) : 0; g.ruft = (g.ruft ?? 0) + (ruft - (g.ruft ?? 0)) * Math.min(1, dt * 8); g.vorwarnung = g.ruft; const f = g.schlag + 0.35 * sin(g.schlag); n.rumpf.rotation.x += -0.12 - g.ruft * 0.3; g.innen.position.x = 0.05 * sin(zeit * 1.9 + id);
    for (const [q, v] of [['A', 1], ['B', -1]]) { n[`fluegel${q}`].rotation.z += v * g.ruft * 0.25; setze(n[`hint${q}`], 0.05, v * 0.08 * cos(f - 0.6), v * (0.1 + sin(f - 0.55) * 0.5 + g.ruft * 0.15)); } setze(n.schwanz, 0.1 * sin(f - 1) + g.ruft * 0.35, -k * 0.12, 0); n.schwanz.scale.setScalar(1 + g.ruft * 0.28 + 0.03 * sin(zeit * 3) + g.ruft * 0.06 * sin(zeit * 22));
  },
  /** Der Hammer hebt sich, die drei Risse leuchten auf. Nach dem Schlag oder dem Abbruch schwingt die Glocke am Joch aus. */
  glockengiesser(g, { n, p, l, k, dt, e, spiel, zeit }) {
    const f = PI2 * p, h = e?.k?.hall, jetzt = spiel?.zeit ?? 0, holt = h ? weich(1.15 * (1 - Math.max(0, h.rest) / h.dauer)) : 0, schief = e?.k?.schief > jetzt ? weich((e.k.schief - jetzt) / 0.8) : 0; if (g.hallVor && !h) { if (schief) g.stoss = -1.6; else { g.stoss = 3.4; g.haut = 1; } } g.hallVor = !!h; g.haut = Math.max(0, (g.haut ?? 0) - dt * 2.6); g.vorwarnung = holt;
    // Schwere Glocke als Pendel: Der Schritt stößt sie an, die Kurve treibt sie nach außen.
    let t = Math.min(dt, 0.1); while (t > 1e-6) { const d = Math.min(t, 0.02); t -= d; g.vx = (g.vx ?? 0) + (-(g.px ?? 0) * 22 - (g.vx ?? 0) * 1.5 + sin(2 * f) * 1.1 * l + (g.stoss ?? 0) * 8) * d; g.vz = (g.vz ?? 0) + (-(g.pz ?? 0) * 22 - (g.vz ?? 0) * 1.6 + sin(f) * 1.5 * l - k * 0.8) * d; g.px = (g.px ?? 0) + g.vx * d; g.pz = (g.pz ?? 0) + g.vz * d; g.stoss = (g.stoss ?? 0) * (1 - 10 * d); }
    g.schief = (g.schief ?? 0) + (schief - (g.schief ?? 0)) * Math.min(1, dt * 7); n.joch.rotation.set(0.02 * sin(2 * f) * l, 0, -0.05 * sin(f + 0.6) * l + g.schief * 0.22); n.glocke.rotation.set(klemm(g.px, -0.45, 0.35) + 0.04, 0, klemm(g.pz, -0.4, 0.4) + g.schief * 0.5); n.kloeppel.rotation.set(-g.px * 1.6, 0, -g.pz * 1.6);
    n.stueck.visible = !e?.k?.halb; const offen = h ? h.braucht - h.wer.size : 0; for (let i = 0; i < 3; i++) { const m = n[`riss${i}`]; m.visible = !e || (i < offen); if (h) m.scale.setScalar(1 + 0.03 * sin(zeit * 14 + i)); }
    const s = g.haut > 0 ? sin(PI * g.haut) : 0; n.armB.rotation.set(-0.12 + sin(f) * 0.16 * l - holt * 2.35 + s * 0.6, holt * 0.25, -0.12 - holt * 0.2); n.unterB.rotation.set(-0.3 - holt * 0.75 + s * 0.4, 0, 0); n.hammer.rotation.set(0.42 - holt * 0.5 + s * 0.8, 0, 0); n.brust.rotation.x += -holt * 0.16 + s * 0.28 + g.schief * 0.1; n.brust.rotation.y -= holt * 0.35 - s * 0.3; n.kopf.rotation.y += holt * 0.3;
  },
  /** Schwerer Kopf: Er zieht in Kurven nach und nickt mit den Schritten. Gelöste Knospen fehlen im Geweih. */
  dornenhirsch(g, { n, p, l, k, dt, e, spiel, zeit, atem }) {
    const f = PI2 * p, gebremst = e && spiel && e.sturmBis > spiel.zeit && e.sturm < 1 ? 1 : 0; g.nach = (g.nach ?? 0) + (k - (g.nach ?? 0)) * Math.min(1, dt * 1.8); g.tief = (g.tief ?? 0) + (gebremst - (g.tief ?? 0)) * Math.min(1, dt * 5); const fort = e?.k?.bluete ?? 0; if (fort > (g.fort ?? fort)) g.wirft = 1; g.fort = fort; g.wirft = Math.max(0, (g.wirft ?? 0) - dt * 1.4); const w = sin(PI * g.wirft);
    setze(n.hals, 0.05 * sin(2 * f + 0.5) * l + atem * 0.015 + g.tief * 0.4 - w * 0.35, g.nach * 0.14, -g.nach * 0.05); setze(n.kopf, -0.04 * sin(2 * f + 0.2) * l + g.tief * 0.12 + w * 0.5, g.nach * 0.1 + sin(zeit * 0.5) * 0.06, -klemm(g.nach * 0.09, -0.25, 0.25) - 0.03 * sin(f) * l); setze(n.schwanz, 0.15 * sin(2 * f), 0.2 * sin(zeit * 2.2), 0); n.rumpf.rotation.y = sin(f) * 0.03 * l;
    for (let i = 0; i < 3; i++) { const m = n[`knospe${i}`]; m.visible = i >= fort; m.scale.setScalar(1 + (i === fort ? 0.1 : 0.04) * sin(zeit * 3 + i * 2)); }
  },
  /** Die Blüte geht auf und zittert schneller, je näher der Rückimpuls kommt. */
  bluete(g, { n, e, spiel, zeit }) {
    const rest = e && spiel && e.bis ? klemm((e.bis - spiel.zeit) / 5) : 0.5, auf = weich((1 - rest) * 5), eil = 1 - rest; n.kelch.rotation.set(0.04 * sin(zeit * 1.9), 0, 0.05 * sin(zeit * 1.5)); n.kelch.scale.setScalar((0.55 + 0.45 * auf) * (1 + (0.02 + 0.05 * eil) * sin(zeit * (4 + 12 * eil))));
    for (let i = 0; i < 6; i++) { const m = n[`blatt${i}`], w = i * PI / 3; m.quaternion.setFromAxisAngle(a.set(cos(w), 0, -sin(w)), (0.62 + 0.05 * sin(zeit * 2 + i)) * auf - 0.12); }
  },
  brutmutter(g, { n, zeit, e, spiel }) {
    // Vor der Brut pulst der Hinterleib immer schneller, beim Ablegen zuckt er zurück.
    const k = e?.daten.koennen, bald = k && spiel?.zustand === 'welle' && (e.brut ?? 0) < k.hoechstens && !(e.betaeubt > 0) ? weich(1 - (e.kraftUhr ?? k.alle * 0.6) / 1.6) : 0; g.brutpuls = (g.brutpuls ?? 0) + ((g.uhr ?? 0) < (e?.kraftUhr ?? 0) - 2 ? 1 : 0); g.uhr = e?.kraftUhr ?? 0; g.brutpuls *= 0.93;
    const s = 1 + bald * (0.05 + 0.055 * sin(zeit * (9 + bald * 9))) - g.brutpuls * 0.12 + 0.012 * sin(zeit * 2.1); n.leib.scale.setScalar(s); n.leib.rotation.x -= bald * 0.1 - g.brutpuls * 0.14; g.vorwarnung = bald;
  },
};

/** Was sich eine Figur für ihre Bewegung merkt, beginnt mit jedem Gegner neu. */
const MERKT = ['eile', 'bogen', 'prall', 'prallseite', 'glut', 'zu', 'tritt', 'uhr', 'faeden', 'nach', 'nach2', 'brutpuls', 'vorwarnung', 'duck', 'plattenVor', 'holtVor', 'schlagt', 'zieht', 'gleitet', 'lad', 'rennt', 'ruft', 'hallVor', 'haut', 'stoss', 'vx', 'vz', 'px', 'pz', 'schief', 'tief', 'fort', 'wirft'];
export function frisch(g) { for (const k of MERKT) g[k] = undefined; g.eile = g.bogen = g.prall = g.glut = g.zu = 0; if (g.klang) g.klang.visible = false; }

/** Das Skelett sackt zu einem Knochenhaufen zusammen. k von 0 (steht) bis 1 (liegt). Der Schädel bleibt obenauf. */
export function zerfalle(g, k) {
  if (k < 0.002) return; const n = g.gelenk, w = weich(k); n.becken.position.y -= w * (n.becken.position.y - 0.07); n.becken.rotation.set(w * 0.35, w * 0.5, w * 0.3); n.brust.rotation.set(w * 1.35, w * 0.4, w * 0.2); n.kopf.position.set(0.1 * w, n.kopf.ruhe.y - 0.12 * w, n.kopf.ruhe.z - 0.2 * w); n.kopf.rotation.set(-1.5 * w, 0.5 * w, 0.3 * w);
  for (const [q, v] of [['A', 1], ['B', -1]]) { n[`arm${q}`].rotation.set(-0.5 * w, v * 0.4 * w, v * 1.35 * w); n[`unter${q}`].rotation.set(-0.9 * w, 0, v * 0.5 * w); n[`bein${q}`].rotation.set((v > 0 ? -1.75 : -1.5) * w, 0, v * 0.75 * w); n[`schien${q}`].rotation.set((v > 0 ? 1.9 : 0.6) * w, 0, 0); }
}
