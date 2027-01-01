// Grundkörper und Farben, aus denen alle Modelle bestehen.
import * as T from '../../lib/three.min.js';
import { FELDER } from './texturen.js';

export const TEAM = '#2f62d8', STEIN = '#c9c3b4', HOLZ = '#a5713f', DUNKELHOLZ = '#6d4526', EISEN = '#8d96a3', GOLD = '#f2b632', EIS = '#7fd8ff';

/** Grobe Körper fürs Handy: weniger Ecken, gleiche Umrisse. Gilt für alles, was danach gebaut wird. */
let turm = false;
/** Solange das an ist, tragen neue Teile die Werkstoffe der Türme (Bild aus turmmodelle.js). */
export const setzeTurmbild = (v) => { turm = v; };
const WERKSTOFF = ['quader', 'bruch', 'stein', 'marmor', 'bretter', 'balken', 'schindel', 'schiefer', 'eisen', 'stahl', 'bronze', 'gold', 'kristall', 'tuch', 'seil', 'putz'];
const STATT = { ziegel: 'quader', fels: 'stein', holz: 'balken', schindel: 'schindel', metall: 'eisen', platte: 'stahl', gold: 'gold', kristall: 'kristall', stoff: 'tuch', seil: 'seil', bronze: 'bronze', bretter: 'bretter', marmor: 'marmor', schiefer: 'schiefer', putz: 'putz', bruch: 'bruch' };
/** Ohne das Bild aus Blender springen für die feineren Werkstoffe die gemalten Felder ein. */
const ERSATZ = { seil: 'fell', bronze: 'gold', bretter: 'holz', marmor: 'glatt', schiefer: 'schindel', putz: 'glatt', bruch: 'fels' };
/** Lage im Turmbild. Kleine Teile zeigen nur einen Ausschnitt des Werkstoffs, sonst wirkt er wie Spielzeug. */
function turmlage(g, feld) {
  const uv = g.attributes.uv, n = uv.count, neu = WERKSTOFF.indexOf(STATT[feld]), fest = (v) => Math.min(0.994, Math.max(0.006, v));
  if (neu < 0) { const i = FELDER.indexOf(feld); for (let k = 0; k < n; k++) uv.setXY(k, (i % 8 + 0.02 + 0.96 * fest(uv.getX(k))) / 8, 1 - (2048 + (Math.floor(i / 8) + 0.98 - 0.96 * fest(uv.getY(k))) * 256) / 2560); return; }
  g.computeBoundingBox(); const b = g.boundingBox, gross = Math.min(1, Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) * 1.15), p = Math.abs(Math.sin(b.min.x * 91 + b.max.y * 57 + b.min.z * 33)), x = p * (1 - gross), y = (p * 7.3 % 1) * (1 - gross);
  for (let k = 0; k < n; k++) uv.setXY(k, (neu % 4 + fest(x + uv.getX(k) * gross)) / 4, 1 - (Math.floor(neu / 4) + 1 - fest(y + uv.getY(k) * gross)) / 5);
}
let grob = false; export const setzeGrob = (v) => { grob = v; };

// ---------- Baukasten ----------
/** Quader. Dickere Stücke bekommen eine kleine Fase, an der sich das Licht fängt. */
export function kasten(b, h, t) {
  const m = Math.min(b, h, t); if (m < (grob ? 0.2 : 0.075)) return new T.BoxGeometry(b, h, t);
  const f = Math.min(0.022, m * 0.14), halb = [b / 2, h / 2, t / 2], ort = [], uv = [];
  // Eckpunkt (Vorzeichen je Achse), der auf der Fläche der Achse `a` liegt
  const punkt = (z, a) => z.map((v, i) => v * (halb[i] - (i === a ? 0 : f)));
  const setze = (ecken, achse) => { // Dreiecksfächer, nach außen gedreht
    const p = ecken.map(([z, a]) => punkt(z, a)), u = [1, 2].map((k) => p[k].map((v, i) => v - p[0][i])), n = [u[0][1] * u[1][2] - u[0][2] * u[1][1], u[0][2] * u[1][0] - u[0][0] * u[1][2], u[0][0] * u[1][1] - u[0][1] * u[1][0]];
    if (n[0] * p[0][0] + n[1] * p[0][1] + n[2] * p[0][2] < 0) p.reverse();
    const [i, j] = [[2, 1], [0, 2], [0, 1]][achse]; for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0], p[k], p[k + 1]]) { ort.push(...q); uv.push(q[i] / halb[i] / 2 + 0.5, q[j] / halb[j] / 2 + 0.5); }
  };
  const V = [-1, 1], lege = (a, va, c, vc, d, vd) => { const z = [0, 0, 0]; z[a] = va; z[c] = vc; z[d] = vd; return z; };
  for (let a = 0; a < 3; a++) { const c = (a + 1) % 3, d = (a + 2) % 3;
    for (const v of V) setze([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [lege(a, v, c, x, d, y), a]), a);
    for (const x of V) for (const y of V) setze([[lege(a, -1, c, x, d, y), c], [lege(a, 1, c, x, d, y), c], [lege(a, 1, c, x, d, y), d], [lege(a, -1, c, x, d, y), d]], c);
  }
  for (const x of V) for (const y of V) for (const z of V) setze([0, 1, 2].map((a) => [[x, y, z], a]), 1);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ort, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
/** Runde Körper bekommen genug Ecken, dass der Umriss auch ganz nah rund bleibt. Kantige (unter 9) bleiben kantig. */
export const rohr = (oben, unten, h, n = 10) => new T.CylinderGeometry(oben, unten, h, grob ? (n > 8 ? Math.round(n * 0.8) : n) : n > 8 ? n + 6 : n);
export const wulst = (r, d, n = 7, m = 22, bogen) => grob ? new T.TorusGeometry(r, d, Math.max(4, Math.round(n * 0.6)), Math.max(8, Math.round(m * 0.5)), bogen) : new T.TorusGeometry(r, d, n, m, bogen);
/** Teilung eines weich geformten Körpers: Ecken im Umfang und Ringe je Abschnitt. */
export const teilung = (n, fein) => grob ? [n > 6 ? Math.max(6, Math.round(n * 0.6)) : n, Math.max(1, Math.round(fein * 0.5))] : [n, fein];
export const istGrob = () => grob;
export const kegel = (r, h, n = 8) => new T.ConeGeometry(r, h, n);
export const kugel = (r, n = 10) => grob ? new T.SphereGeometry(r, r > 0.08 ? Math.max(6, n - 1) : 5, r > 0.08 ? Math.max(4, Math.round(n * 0.6)) : 3) : new T.SphereGeometry(r, r > 0.08 ? n + 4 : n, Math.max(5, r > 0.08 ? n : n - 3));
export const zacke = (r) => new T.OctahedronGeometry(r);
export const brocken = (r) => { const g = new T.IcosahedronGeometry(r, grob && r < 0.3 ? 0 : 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = 0.8 + 0.35 * Math.abs(Math.sin(p.getX(i) * 9 / r + p.getY(i) * 5 / r + p.getZ(i) * 7 / r)); p.setXYZ(i, p.getX(i) * v, p.getY(i) * v, p.getZ(i) * v); } return g; };

/** Ein Körper: Form, Oberfläche, Farbe, Ort, Drehung, Streckung, Helligkeit (über 1 leuchtet er). */
export function teil(form, feld, farbe, ort = [0, 0, 0], { r = [0, 0, 0], s = [1, 1, 1], hell = 1, flach = false } = {}) {
  const g = form.index ? form.toNonIndexed() : form;
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...ort), new T.Quaternion().setFromEuler(new T.Euler(...r)), new T.Vector3(...s)));
  if (flach) g.computeVertexNormals();
  const i = FELDER.indexOf(turm ? feld : ERSATZ[feld] ?? feld), uv = g.attributes.uv, c = new T.Color(farbe), n = uv.count, farben = new Float32Array(n * 3); if (turm) turmlage(g, feld);
  for (let k = 0; k < n; k++) {
    if (!turm) uv.setXY(k, ((i % 4) + 0.02 + 0.96 * Math.min(1, Math.max(0, uv.getX(k)))) / 4, 1 - (Math.floor(i / 4) + 0.98 - 0.96 * Math.min(1, Math.max(0, uv.getY(k)))) / 4);
    farben.set([c.r * hell, c.g * hell, c.b * hell], k * 3);
  }
  g.setAttribute('color', new T.BufferAttribute(farben, 3)); g.leuchtet = hell > 1.3;
  return g;
}

/** Verstärkt (über 1) oder dämpft (unter 1) die Farbsättigung eines Körpers. */
export function saettige(g, f) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) { const [a, b, d] = [c.getX(i), c.getY(i), c.getZ(i)], l = (a + b + d) / 3, m = (v) => Math.max(0, l + (v - l) * f); c.setXYZ(i, m(a), m(b), m(d)); } return g; }

/** Malt Schatten in die Ritzen: Wo dicht vor einem Punkt ein anderer Körper liegt, wird es dunkler. Flächen nach oben werden heller. */
export function verschatte(teile, fein = 0.045, stark = 0.5) {
  if (teile.some((t) => t.fertig)) return [...teile.filter((t) => t.fertig), ...verschatte(teile.filter((t) => !t.fertig), fein, stark)]; // Teile aus Blender bringen ihre Schatten mit
  const voll = new Map(), key = (x, y, z) => (Math.round(x / fein) + 200) * 160000 + (Math.round(y / fein) + 200) * 400 + Math.round(z / fein) + 200;
  teile.forEach((t, n) => { const p = t.attributes.position; for (let i = 0; i < p.count; i++) { const k = key(p.getX(i), p.getY(i), p.getZ(i)), b = voll.get(k); if (b === undefined) voll.set(k, n); else if (b !== n) voll.set(k, -1); } });
  teile.forEach((t, n) => { if (t.leuchtet) return; const p = t.attributes.position, q = t.attributes.normal, c = t.attributes.color;
    for (let i = 0; i < p.count; i++) { let d = 0; for (const [weit, w] of [[1.15, 0.6], [2.2, 0.4]]) { const b = voll.get(key(p.getX(i) + q.getX(i) * fein * weit, p.getY(i) + q.getY(i) * fein * weit, p.getZ(i) + q.getZ(i) * fein * weit)); if (b !== undefined && b !== n) d += w; }
      const v = (1 - stark * d) * (0.93 + 0.13 * q.getY(i)); c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v); } });
  return teile;
}

/** Fügt Körper zusammen und dunkelt sie nach unten ab, wie aufgemalte Schatten. */
export function verbinde(teile, schatten = 0.5) {
  const aus = new T.BufferGeometry(), hoch = Math.max(...teile.map((t) => { t.computeBoundingBox(); return t.boundingBox.max.y; })), tief = Math.min(...teile.map((t) => t.boundingBox.min.y));
  for (const t of teile) if (!t.leuchtet && !t.fertig) { const p = t.attributes.position, c = t.attributes.color; for (let i = 0; i < p.count; i++) { const v = schatten + (1.12 - schatten) * Math.min(1, ((p.getY(i) - tief) / (hoch - tief || 1)) * 1.5); c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v); } }
  for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) {
    const a = new Float32Array(teile.reduce((n, t) => n + t.attributes[name].array.length, 0)); let o = 0;
    for (const t of teile) { a.set(t.attributes[name].array, o); o += t.attributes[name].array.length; }
    aus.setAttribute(name, new T.BufferAttribute(a, k));
  }
  return aus;
}

export const rundum = (n, f, versatz = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + versatz; return f(Math.cos(a), Math.sin(a), a, i); }).flat();

export const augen = (x, y, z, f, r = 0.03) => [-1, 1].map((v) => teil(kugel(r, 6), 'glatt', f, [v * x, y, z], { hell: 2.2 }));
export const zweibeiner = ({ bein, beinF, beinT, armF, armT, breit, hoch, arm, dick, links = [], rechts = [] }) => [-1, 1].flatMap((v) => [
  [[teil(rohr(dick, dick * 0.8, bein, 7), beinT, beinF, [0, -bein * 0.5, 0]), teil(kasten(dick * 1.9, dick * 1.1, dick * 2.8), beinT, beinF, [0, -bein * 0.95, dick * 0.5])], [v * breit * 0.45, bein, 0], 'bein', v > 0 ? 0 : Math.PI],
  [[teil(rohr(dick * 0.95, dick * 0.75, arm, 7), armT, armF, [v * dick * 0.4, -arm * 0.45, 0]), teil(kugel(dick * 1.05, 7), armT, armF, [v * dick * 0.4, -arm * 0.95, 0.01]), ...(v < 0 ? links : rechts)], [v * breit, hoch, 0], v < 0 && links.length ? 'halten' : 'arm', v > 0 ? Math.PI : 0],
]);
