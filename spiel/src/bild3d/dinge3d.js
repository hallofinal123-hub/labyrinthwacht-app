// Was die Eigenheiten der Helden auf dem Feld liegen haben, dazu die Punkte um den Helden: wie viel er gerade gesammelt hat.
// Liest jedes Bild nur `h.talent.eigen`, merkt sich nichts vom Spiel. Gleiche Formen liegen in einer Zeichnung, was niemand braucht, entsteht nie.
import * as T from '../../lib/three.min.js';
import { boden as grund } from './relief.js';
import { wulst, kasten, rohr, kegel, kugel, zacke, brocken, teil, verbinde, verschatte, saettige, rundum, HOLZ, DUNKELHOLZ, EISEN, GOLD, STEIN } from './baukasten.js';
import { leib } from './figur.js';

const PI = Math.PI, stiel = (h, d, farbe = HOLZ, ort = [0, 0, 0], o) => teil(rohr(d, d * 1.15, h, 8), 'holz', farbe, [ort[0], ort[1] + h / 2, ort[2]], o);
/** Jede Form steht auf dem Boden und ist ungefähr ein halbes Feld groß. */
const FORM = {
  fels: () => [teil(brocken(0.27), 'fels', '#a88e70', [0, 0.2, 0]), teil(brocken(0.13), 'fels', '#c0a684', [0.2, 0.08, 0.12]), teil(brocken(0.09), 'fels', '#8a745c', [-0.2, 0.06, 0.16])],
  speer: () => [teil(rohr(0.022, 0.026, 0.95, 7), 'holz', HOLZ, [0.1, 0.5, 0], { r: [0, 0, -0.24] }), teil(kegel(0.05, 0.17, 6), 'platte', EISEN, [0, 0.05, 0], { r: [PI, 0, -0.24] }), teil(kasten(0.02, 0.2, 0.09), 'stoff', '#5ac8ff', [0.19, 0.84, 0], { r: [0, 0, -0.24] })],
  hammer: () => [teil(kasten(0.34, 0.22, 0.22), 'platte', '#9ab0c8', [0, 0.13, 0]), teil(rohr(0.03, 0.03, 0.55, 8), 'holz', DUNKELHOLZ, [0.05, 0.42, 0], { r: [0, 0, -0.3] }), teil(kasten(0.36, 0.05, 0.24), 'gold', GOLD, [0, 0.13, 0], { hell: 1.3 })],
  baum: () => [teil(rohr(0.06, 0.1, 0.5, 8), 'holz', DUNKELHOLZ, [0, 0.25, 0]), teil(kugel(0.3, 9), 'glatt', '#4f9a3c', [0, 0.68, 0], { s: [1, 0.85, 1] }), teil(kugel(0.2, 8), 'glatt', '#78c04e', [0.14, 0.88, 0.05]), teil(kugel(0.17, 8), 'glatt', '#3c8034', [-0.18, 0.6, 0.12])],
  totem: () => [teil(rohr(0.11, 0.13, 0.34, 8), 'holz', HOLZ, [0, 0.17, 0]), teil(rohr(0.13, 0.11, 0.26, 8), 'holz', '#c05a3a', [0, 0.46, 0]), ...[-1, 1].map((v) => teil(kasten(0.24, 0.05, 0.05), 'holz', DUNKELHOLZ, [v * 0.2, 0.5, 0], { r: [0, 0, v * 0.4] })), ...[-1, 1].map((v) => teil(kugel(0.03, 6), 'glatt', '#ffe070', [v * 0.05, 0.48, 0.12], { hell: 2.4 })), teil(zacke(0.1), 'kristall', '#ffb040', [0, 0.7, 0], { hell: 1.8 })],
  seele: () => [teil(kugel(0.13, 9), 'glatt', '#c8a8ff', [0, 0.45, 0], { hell: 2 }), teil(kegel(0.09, 0.26, 8), 'glatt', '#a880f0', [0, 0.27, 0], { r: [PI, 0, 0], hell: 1.6 })],
  kristall: () => [teil(zacke(0.17), 'kristall', '#8ae0ff', [0, 0.28, 0], { s: [0.8, 1.7, 0.8], hell: 1.5 }), teil(zacke(0.09), 'kristall', '#c8f0ff', [0.16, 0.13, 0.05], { s: [0.8, 1.5, 0.8], hell: 1.5 })],
  kohle: () => [teil(brocken(0.15), 'fels', '#3a2c28', [0, 0.11, 0]), teil(brocken(0.1), 'glatt', '#ff7a2a', [0.06, 0.14, 0.05], { hell: 2.2 }), teil(brocken(0.07), 'glatt', '#ffb04a', [-0.07, 0.1, 0.08], { hell: 2.2 })],
  kiste: () => [teil(kasten(0.42, 0.28, 0.32), 'holz', HOLZ, [0, 0.14, 0]), ...[-0.15, 0.15].map((x) => teil(kasten(0.04, 0.3, 0.34), 'platte', EISEN, [x, 0.15, 0])), teil(kasten(0.44, 0.04, 0.34), 'holz', DUNKELHOLZ, [0, 0.29, 0])],
  schrott: () => [teil(wulst(0.11, 0.035, 6, 10), 'platte', EISEN, [0, 0.07, 0], { r: [1.3, 0, 0] }), teil(kasten(0.22, 0.05, 0.05), 'platte', '#c08a4a', [0.1, 0.05, 0.1], { r: [0, 0.6, 0] }), teil(rohr(0.04, 0.04, 0.12, 6), 'gold', GOLD, [-0.12, 0.06, 0.08])],
  fahne: () => [stiel(0.95, 0.02, DUNKELHOLZ), teil(kasten(0.34, 0.24, 0.02), 'stoff', '#ffffff', [0.18, 0.8, 0]), teil(kugel(0.035, 6), 'gold', GOLD, [0, 0.97, 0])],
  glocke: () => [...[-0.2, 0.2].map((x) => stiel(0.6, 0.025, DUNKELHOLZ, [x, 0, 0])), teil(kasten(0.5, 0.05, 0.06), 'holz', DUNKELHOLZ, [0, 0.6, 0]), teil(leib([[0.24, 0.15, 0.15], [0.3, 0.12, 0.12], [0.44, 0.09, 0.09], [0.54, 0.03, 0.03]], 12), 'gold', GOLD)],
  ei: () => [teil(leib([[0, 0.05, 0.05], [0.1, 0.17, 0.17], [0.24, 0.18, 0.18], [0.38, 0.11, 0.11], [0.46, 0.02, 0.02]], 14), 'glatt', '#e0522e'), ...rundum(5, (x, z) => teil(zacke(0.035), 'gold', GOLD, [x * 0.17, 0.22, z * 0.17], { hell: 1.5 })), ...rundum(7, (x, z) => teil(rohr(0.02, 0.02, 0.28, 5), 'holz', DUNKELHOLZ, [x * 0.2, 0.05, z * 0.2], { r: [PI / 2, 0, Math.atan2(x, z) + 1.4] }))],
  korb: () => [teil(leib([[0, 0.17, 0.17], [0.1, 0.2, 0.2], [0.22, 0.17, 0.17], [0.32, 0.1, 0.1], [0.38, 0.02, 0.02]], 14), 'stoff', '#e8b048'), ...[0.07, 0.17, 0.26].map((y, i) => teil(wulst(0.19 - i * 0.03, 0.02, 5, 14), 'holz', '#a8702a', [0, y, 0], { r: [PI / 2, 0, 0] })), teil(kugel(0.05, 7), 'glatt', '#2a1a0c', [0, 0.1, 0.17])],
  pilz: () => [teil(leib([[0, 0.07, 0.07], [0.16, 0.05, 0.05], [0.28, 0.06, 0.06]], 10), 'glatt', '#f0ecd0'), teil(leib([[0.24, 0.24, 0.24], [0.31, 0.25, 0.25], [0.42, 0.16, 0.16], [0.48, 0.02, 0.02]], 16), 'glatt', '#ffffff', [0, 0, 0], { hell: 1.2 })],
  platte: () => [teil(kasten(0.4, 0.07, 0.34), 'stein', '#c8683e', [0, 0.05, 0]), teil(kasten(0.24, 0.02, 0.05), 'glatt', '#ffb060', [0, 0.09, 0], { hell: 1.6 }), teil(kasten(0.05, 0.02, 0.2), 'glatt', '#ffb060', [0, 0.09, 0], { hell: 1.6 })],
  licht: () => [teil(rohr(0.05, 0.09, 0.3, 8), 'stein', STEIN, [0, 0.15, 0]), teil(kugel(0.12, 9), 'glatt', '#fff4c8', [0, 0.42, 0], { hell: 2.6 })],
  kerze: () => [teil(rohr(0.05, 0.06, 0.26, 8), 'glatt', '#f4ead0', [0, 0.13, 0]), teil(kegel(0.035, 0.11, 7), 'glatt', '#ffc04a', [0, 0.32, 0], { hell: 2.6 })],
  knochen: () => [teil(rohr(0.03, 0.03, 0.34, 7), 'glatt', '#e8e0cc', [0, 0.06, 0], { r: [0, 0.5, PI / 2] }), ...[-1, 1].map((v) => teil(kugel(0.055, 7), 'glatt', '#f4eedc', [v * 0.16, 0.06, v * -0.08])), teil(kugel(0.1, 8), 'glatt', '#efe6d0', [0.02, 0.11, 0.14]), teil(kasten(0.1, 0.03, 0.03), 'glatt', '#2a2018', [0.02, 0.12, 0.23])],
  stern: () => [teil(zacke(0.16), 'kristall', '#ffffff', [0, 0.5, 0], { s: [1, 1.5, 0.5], hell: 2.2 }), teil(zacke(0.16), 'kristall', '#ffffff', [0, 0.5, 0], { s: [1.5, 0.6, 0.5], hell: 2.2 })],
  puppe: () => [teil(kugel(0.1, 9), 'glatt', '#f4d8b8', [0, 0.5, 0]), teil(kegel(0.15, 0.3, 9), 'stoff', '#c03a5a', [0, 0.28, 0]), ...[-1, 1].map((v) => teil(rohr(0.02, 0.02, 0.24, 5), 'holz', HOLZ, [v * 0.14, 0.34, 0], { r: [0, 0, v * 0.9] })), ...[-1, 1].map((v) => teil(rohr(0.005, 0.005, 0.6, 4), 'glatt', '#ffffff', [v * 0.1, 0.85, 0], { hell: 1.5 }))],
  ofen: () => [teil(rohr(0.16, 0.2, 0.3, 10), 'platte', '#4a4038', [0, 0.15, 0]), teil(kasten(0.14, 0.1, 0.04), 'glatt', '#ff8a2a', [0, 0.14, 0.18], { hell: 2.4 }), teil(rohr(0.04, 0.04, 0.25, 7), 'platte', EISEN, [0.06, 0.4, 0])],
  netz: () => rundum(6, (x, z) => [teil(rohr(0.012, 0.012, 0.44, 4), 'seil', '#d8c8a0', [x * 0.18, 0.04, z * 0.18], { r: [PI / 2, 0, Math.atan2(x, z)] }), teil(kugel(0.035, 5), 'platte', EISEN, [x * 0.38, 0.04, z * 0.38])]),
  flasche: () => [teil(leib([[0, 0.1, 0.1], [0.06, 0.13, 0.13], [0.18, 0.11, 0.11], [0.24, 0.045, 0.045], [0.34, 0.045, 0.045]], 12), 'kristall', '#ffffff', [0, 0, 0], { hell: 1.3 }), teil(rohr(0.05, 0.05, 0.06, 8), 'holz', HOLZ, [0, 0.37, 0])],
  auge: () => [teil(kugel(0.14, 10), 'glatt', '#ffffff', [0, 0.5, 0], { hell: 1.3 }), teil(kugel(0.07, 8), 'glatt', '#3a2a7a', [0, 0.5, 0.09]), teil(wulst(0.2, 0.02, 5, 16), 'gold', GOLD, [0, 0.5, 0], { hell: 1.4 })],
};
Object.assign(FORM, {
  schacht: () => [teil(rohr(0.3, 0.3, 0.03, 16), 'glatt', '#140e0a', [0, 0.035, 0]), ...rundum(4, (x, z) => teil(kasten(0.5, 0.07, 0.08), 'holz', DUNKELHOLZ, [x * 0.3, 0.06, z * 0.3], { r: [0, Math.atan2(x, z), 0] })), ...[-0.3, 0.3].map((x) => stiel(0.5, 0.03, HOLZ, [x, 0, -0.1])), teil(kasten(0.74, 0.07, 0.07), 'holz', HOLZ, [0, 0.52, -0.1]), teil(rohr(0.008, 0.008, 0.45, 4), 'seil', '#d8c8a0', [0, 0.28, -0.1])],
});
const LINSE = { baum: 1.3 }, GROSS = 1.55; // vom Handy aus soll man ein Ding erkennen, ohne heranzuholen

class Menge {
  constructor(szene, form, stoff, max) { const m = this.m = new T.InstancedMesh(form, stoff, max); m.frustumCulled = false; m.receiveShadow = true; m.setColorAt(0, new T.Color('#fff')); m.count = this.n = 0; this.max = max; this.o = new T.Object3D(); this.c = new T.Color(); szene.add(m); }
  setze(x, y, z, s, dreh, roll, farbe) { if (this.n >= this.max) return; const o = this.o; o.position.set(x, y + grund(x, z), z); o.rotation.set(roll, dreh, 0, 'YXZ'); o.scale.setScalar(s); o.updateMatrix(); this.m.setMatrixAt(this.n, o.matrix); this.m.setColorAt(this.n++, this.c.set(farbe)); }
  fertig() { const m = this.m; m.count = this.n; m.visible = this.n > 0; if (this.n) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } this.n = 0; }
}

export class Dingbild {
  constructor(b) { this.b = b; this.mengen = {}; }
  menge(name) { const m = this.b.modelle, k = `${name}${m.grob ? ' grob' : ''}`; return this.mengen[k] ??= new Menge(this.b.szene, m.hole(`ding-${name}`, () => saettige(verbinde(verschatte(FORM[name](), 0.09, 0.4), 0.55), 0.95)), m.stoff, 48); }
  male(spiel, zeit) {
    const { b } = this, g = b.grenzbild, jetzt = spiel.zeit; for (const h of spiel.helden) {
      const e = h.talent.eigen; if (!e.an) continue;
      for (const d of e.dinge) {
        const a = Math.min(1, Math.max(0, (d.bis - jetzt) / 0.4)), auf = Math.min(1, (jetzt - d.seit) / 0.25 + 0.2), x = b.wx(d.x), z = b.wz(d.y), form = d.form ?? d.art;
        if (d.zx !== undefined) { g.strecke(x, z, b.wx(d.zx), b.wz(d.zy), d.hoch ?? 0.07, d.breit ?? 0.3, d.farbe, (d.hell ?? 0.8) * a); continue; }
        if (d.ring) g.boden('zone', d.x, d.y, d.ring, d.farbe, (d.hell ?? 0.4) * a); else if (FORM[form]) g.boden('zone', d.x, d.y, 0.46, d.farbe, 0.5 * a); if (FORM[form]) this.menge(form).setze(x, d.hoch ?? 0, z, GROSS * (d.gross ?? 1) * (LINSE[form] ?? 1) * auf * a, -(d.winkel ?? 0) + PI / 2, d.bahn ? d.dreh ?? 0 : 0, d.ton ?? '#ffffff');
      }
      const s = h.lebt && e.stand; if (!s) continue; const [n, max, farbe = e.farbe] = s, zahl = Math.min(12, max), voll = n / max * zahl; for (let i = 0; i < zahl; i++) { const w = -PI / 2 + (i - (zahl - 1) / 2) * 0.34, an = i < voll - 0.01; g.bild('punkt').setze(b.wx(h.x) - Math.cos(w) * 0.82, 0.12, b.wz(h.y) - Math.sin(w) * 0.82, an ? 0.3 : 0.17, an ? 0.3 : 0.17, farbe, { hell: an ? 1.6 + (n >= max ? Math.sin(zeit * 6) * 0.3 : 0) : 0.5 }); }
    }
    for (const m of Object.values(this.mengen)) m.fertig();
  }
}
