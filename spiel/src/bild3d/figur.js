// Werkzeuge für Figuren: geformte Körper statt Zylinder, Gesichter, Tücher mit Falten, geschliffene Klingen.
import * as T from '../../lib/three.min.js';
import { wulst, teilung, istGrob, teil, kugel, kegel, rohr, GOLD } from './baukasten.js';

const PI = Math.PI, misch = (a, b, t) => a + (b - a) * t;
const kurve = (w, t) => { // weiche Linie durch alle Stützwerte
  const n = w.length - 1, x = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(x), u = x - i, p = (k) => w[Math.min(n, Math.max(0, k))], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
};
/** Schlauch durch die Stützpunkte [x, y, z, breite, tiefe]. `falten` wellt den Umfang, `eckig` über 2 macht ihn kantiger. */
export function schlauch(stuetzen, n = 12, { fein = 4, falten = 0, wellen = 7, eckig = 2, ab = 0 } = {}) {
  [n, fein] = teilung(n, fein);
  const m = (stuetzen.length - 1) * fein, w = [0, 1, 2, 3].map((k) => stuetzen.map((s) => s[k])), tief = stuetzen.map((s) => s[4] ?? s[3]), ort = [], uv = [], index = [];
  const punkt = (t) => new T.Vector3(kurve(w[0], t), kurve(w[1], t), kurve(w[2], t)); let N = null;
  for (let i = 0; i <= m; i++) {
    const t = i / m, c = punkt(t), richtung = punkt(Math.min(1, t + 0.01)).sub(punkt(Math.max(0, t - 0.01))).normalize();
    N ??= Math.abs(richtung.x) > 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0); N.addScaledVector(richtung, -N.dot(richtung)).normalize(); const B = N.clone().cross(richtung);
    const a = Math.max(0.0005, kurve(w[3], t)), b = Math.max(0.0005, kurve(tief, t)), f = falten * Math.max(0, (t - ab) / (1 - ab));
    for (let j = 0; j <= n; j++) {
      const v = j / n * PI * 2, co = Math.cos(v), si = Math.sin(v), e = 2 / eckig, k = 1 + f * Math.cos(v * wellen + Math.sin(v * 2) * 0.8);
      const p = Math.sign(co) * Math.abs(co) ** e * a * k, q = Math.sign(si) * Math.abs(si) ** e * b * k; ort.push(c.x + N.x * p + B.x * q, c.y + N.y * p + B.y * q, c.z + N.z * p + B.z * q); uv.push(j / n, t);
      if (i < m && j < n) { const o = i * (n + 1) + j; index.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2); }
    }
  }
  const g = fertig(ort, uv, index), nn = g.attributes.normal; // Naht glätten
  for (let i = 0; i <= m; i++) { const a = i * (n + 1), b = a + n, s = new T.Vector3().fromBufferAttribute(nn, a).add(new T.Vector3().fromBufferAttribute(nn, b)).normalize(); nn.setXYZ(a, s.x, s.y, s.z); nn.setXYZ(b, s.x, s.y, s.z); }
  return g;
}
function fertig(ort, uv, index) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ort, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g; }

/** Körper aus Querschnitten [höhe, breite, tiefe, vor] von unten nach oben. */
export const leib = (ringe, n = 18, o = {}) => schlauch(ringe.map(([y, b, t = b, z = 0, x = 0]) => [x, y, z, b, t]), n, { fein: 3, ...o });

/** Platte aus einem Umriss mit Fase, liegt in x/y, Dicke in z. `rund`: Umriss als weiche Kurve. */
export function platte(umriss, dicke = 0.03, fase = 0.012, rund = false) {
  const p = umriss.map(([x, y]) => new T.Vector2(x, y)), f = new T.Shape(); if (rund) f.setFromPoints(new T.SplineCurve([...p, p[0]]).getPoints(umriss.length * (istGrob() ? 2 : 4))); else f.setFromPoints(p);
  const g = new T.ExtrudeGeometry(f, { depth: dicke, bevelEnabled: fase > (istGrob() ? 0.013 : 0), bevelThickness: fase, bevelSize: fase, bevelSegments: 1, curveSegments: 6 }); g.translate(0, 0, -dicke / 2); g.computeBoundingBox();
  const b = g.boundingBox, uv = g.attributes.uv, o = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (o.getX(i) - b.min.x) / (b.max.x - b.min.x), (o.getY(i) - b.min.y) / (b.max.y - b.min.y)); return g;
}
/** Klinge mit Grat: Umriss als halbe Breite je Höhe [y, breite, versatz]. Die Mitte ist dicker als die Schneide. */
export function schneide(linie, dicke = 0.02) {
  const ort = [], uv = [], index = [], n = linie.length;
  for (const s of [1, -1]) { const o = ort.length / 3; linie.forEach(([y, b, x = 0], i) => { ort.push(x - b, y, 0, x, y, s * dicke * Math.min(1, b * 30), x + b, y, 0); for (const u of [0, 0.5, 1]) uv.push(u, i / (n - 1)); if (i < n - 1) for (const k of [0, 1]) { const a = o + i * 3 + k, q = [a, a + 1, a + 3, a + 1, a + 4, a + 3]; index.push(...(s > 0 ? q : q.reverse())); } }); }
  const g = fertig(ort, uv, index).toNonIndexed(); g.computeVertexNormals(); return g;
}

/** Tuch, das an den Schultern liegt und nach unten Falten wirft. von/bis: nur ein Streifen davon, etwa der Saum. */
export function tuch({ oben = 0.3, unten = 0.5, hoch = 0.6, weht = 0.16, umgreift = 0.1, falten = 3, tiefe = 0.035, zacken = 0 }, von = 0, bis = 1, dick = 0.012) {
  const nx = 18, ny = Math.max(2, Math.round(9 * (bis - von))), ort = [], uv = [], index = [];
  for (const s of [-1, 1]) { const o = ort.length / 3;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i / nx, q = u * 2 - 1, v = misch(von, bis, j / ny), b = misch(oben, unten, v ** 0.8);
      ort.push(q * b / 2, -hoch * v - zacken * v ** 4 * Math.abs(((u * 6.5) % 1) - 0.5) * 2, umgreift * q * q * (1 - v * 0.5) - weht * v ** 1.4 + Math.cos(q * PI * falten) * tiefe * v + s * dick); uv.push(u, 1 - v);
      if (i < nx && j < ny) { const a = o + j * (nx + 1) + i, z = [a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2]; index.push(...(s > 0 ? z : z.reverse())); }
    } }
  return fertig(ort, uv, index);
}

/** Verschiebt, dreht und streckt fertige Teile gemeinsam. */
export function setz(teile, ort = [0, 0, 0], r = [0, 0, 0], s = 1) { const m = new T.Matrix4().compose(new T.Vector3(...ort), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s)); for (const t of teile) t.applyMatrix4(m); return teile; }
/** Eine flache Platte, die nach oben zeigt, wird zur Schulterschuppe: nach außen gelegt und nach unten geneigt. */
export const schuppe = (form, s, [x, y, z = 0], neigung, gross = 1) => form.rotateX(-PI / 2).rotateY(-s * PI / 2).scale(gross, 1, gross).rotateZ(-s * neigung).translate(s * x, y, z);
export const beide = (f) => [-1, 1].flatMap(f);

/** Kopf als verformte Kugel: Augenhöhlen, Nase, Wangen, Kinn. Mitte liegt im Ursprung, Blick nach +z. */
export function gesicht({ haut = '#f0c49a', auge = '#7ac8ff', braue = '#5a3a22', kinn = 1, nase = 1, breit = 1, streng = 0.35, leuchtet = 1.5, mund = true, ohr = 0.03 }) {
  const g = new T.SphereGeometry(0.118, 26, 20), p = g.attributes.position, v = new T.Vector3(), beule = (x, y, r) => Math.exp(-((v.x - x) ** 2 + (v.y - y) ** 2) / (r * r));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const vorn = Math.max(0, v.z / 0.118), t = Math.max(0, -v.y / 0.118); let z = v.z;
    if (v.z > 0) { z = v.z * (1 - 0.1 * vorn); z += 0.05 * nase * beule(0, -0.012, 0.02) + 0.026 * nase * beule(0, 0.014, 0.016) + 0.016 * beule(0, 0.045, 0.06) + 0.012 * beule(0.05, -0.02, 0.028) + 0.012 * beule(-0.05, -0.02, 0.028) + 0.03 * kinn * beule(0, -0.092, 0.036) + 0.012 * beule(0, -0.05, 0.022); z -= 0.024 * beule(0.043, 0.016, 0.02) + 0.024 * beule(-0.043, 0.016, 0.02) + 0.008 * beule(0, -0.036, 0.014); }
    p.setXYZ(i, v.x * breit * (0.95 - t * t * (0.34 - 0.16 * kinn)), v.y * (1.1 + t * 0.1), z);
  }
  g.computeVertexNormals();
  return [teil(g, 'haut', haut), teil(schlauch([[0, -0.2, -0.03, 0.052], [0, -0.06, -0.015, 0.05]], 9, { fein: 1 }), 'haut', haut),
    ...beide((s) => [teil(kugel(0.0185, 8), 'glatt', '#f6f2ea', [s * 0.042 * breit, 0.016, 0.089], { s: [1.15, 0.8, 0.7] }), teil(kugel(0.0115, 7), 'glatt', auge, [s * 0.041 * breit, 0.015, 0.101], { s: [1, 1, 0.5], hell: leuchtet }),
      teil(schlauch([[s * 0.016, 0.033 - streng * 0.02, 0.112, 0.005], [s * 0.045, 0.043, 0.109, 0.0085], [s * 0.074, 0.032, 0.086, 0.003]], 6, { fein: 2 }), 'fell', braue),
      ...(ohr ? [teil(schlauch([[s * 0.1 * breit, -0.012, 0.005, 0.02, 0.012], [s * 0.112 * breit, 0.012, -0.008, 0.024, 0.01], [s * (0.112 * breit + ohr), 0.012 + ohr, -0.03, 0.003]], 7, { fein: 3 }), 'haut', haut)] : [])]),
    ...(mund ? [teil(kugel(0.03, 8), 'haut', new T.Color(haut).lerp(new T.Color('#8a2f2a'), 0.45), [0, -0.052, 0.105], { s: [0.95, 0.2, 0.3] })] : [])];
}
/** Bündel spitz zulaufender Strähnen. bahnen: je Strähne eine Punktfolge. */
export const straehnen = (farben, bahnen, feld = 'fell', n = 6) => bahnen.map((b, i) => teil(schlauch(b, n, { fein: 3 }), feld, farben[i % farben.length]));
/** Haarkappe, die Stirn und Gesicht frei lässt. */
export const haarkappe = (farbe, r = 0.128, tief = 0) => { const g = new T.SphereGeometry(r, 20, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], q = z > 0 && y < 0.052 - tief ? Math.min(1, z / r * 1.8) : 0; p.setXYZ(i, x * (1 - q * 0.2), y * 1.12 * (y < 0 ? 1.05 : 1), z * (1 - q * 0.62)); } g.computeVertexNormals(); return teil(g, 'fell', farbe, [0, 0.01, -0.012]); };

/** Faust um einen Griff entlang z. */
export const faust = (feld, farbe, s = 1) => setz([teil(kugel(0.05, 8), feld, farbe, [0, 0, 0], { s: [0.85, 1, 1.05] }), ...[-0.03, -0.01, 0.01, 0.03].map((z) => teil(schlauch([[0.036, 0.02, z, 0.0125], [0.012, -0.046, z, 0.0135], [-0.034, -0.028, z, 0.012]], 6, { fein: 2 }), feld, farbe)), teil(schlauch([[-0.03, 0.02, 0.035, 0.015], [-0.012, 0.05, 0.05, 0.013], [0.022, 0.044, 0.044, 0.01]], 6, { fein: 2 }), feld, farbe)], [0, 0, 0], [0, 0, 0], s);

/** Schulterstück aus zwei bis drei übereinanderliegenden Schalen mit Goldrand. s = Seite. */
export function schulter(s, { farbe, rand = GOLD, r = 0.16, x = 0.29, y = 0.72, lagen = 3, feld = 'platte', dorn, kipp = 0.35, tief = 1 }) {
  const aus = []; for (let i = 0; i < lagen; i++) { const q = r * (1 - i * 0.2), o = [s * (x + (lagen - 1 - i) * 0.02), y + i * r * 0.44, 0], w = { r: [0, 0, -s * (kipp + (lagen - 1 - i) * 0.2)], s: [1.12, 0.78, 1.08 * tief] }; aus.push(teil(new T.LatheGeometry([[1.0, -0.06], [1.12, 0], [1.06, 0.1], [0.97, 0.26], [0.82, 0.56], [0.55, 0.83], [0.25, 0.97], [0, 1]].map(([a, b]) => new T.Vector2(a * q, b * q)), 20), feld, farbe, o, w), teil(wulst(q * 1.1, q * 0.075, 6, 24).rotateX(PI / 2), 'gold', rand, o, w)); }
  if (dorn) aus.push(teil(schlauch([[s * (x + 0.05), y + r * 1.0, 0, r * 0.26], [s * (x + 0.1), y + r * 1.55, 0, r * 0.18], [s * (x + 0.08), y + r * 2.3, 0, 0.002]], 8, { fein: 3 }), 'glatt', dorn));
  return aus;
}
export const horn = (s, farbe, weg, feld = 'glatt') => [teil(schlauch(weg.map(([x, y, z, r]) => [s * x, y, z, r]), 9, { fein: 4 }), feld, farbe), ...[0.12, 0.26].map((t) => { const p = [0, 1, 2, 3].map((k) => kurve(weg.map((w) => w[k]), t)); return teil(wulst(p[3] * 1.02, p[3] * 0.13, 5, 12), feld, farbe, [s * p[0], p[1], p[2]], { r: [0, s * PI / 2, s * 0.3] }); })];
/** Umhang als eigenes, bewegliches Teil mit Saum. Drehpunkt an den Schultern. */
export const umhang = (farbe, o, saum = GOLD, innen) => [teil(tuch(o), 'stoff', farbe), teil(tuch(o, 0.9, 0.975, 0.02), 'gold', saum), ...(innen ? [teil(tuch({ ...o, oben: o.oben * 0.94, unten: o.unten * 0.97 }, 0.02, 0.97, 0.004), 'stoff', innen, [0, 0, 0.018])] : [])];
/** Gürtel mit Schnalle. */
export const guertel = (y, b, t, farbe = '#5a3820', schnalle = GOLD, z = 0) => [teil(leib([[y - 0.028, b, t, z], [y, b * 1.03, t * 1.03, z], [y + 0.028, b, t, z]], 18), 'leder', farbe), teil(platte([[-0.038, -0.034], [0.038, -0.034], [0.05, 0], [0.038, 0.034], [-0.038, 0.034], [-0.05, 0]], 0.014, 0.008), 'gold', schnalle, [0, y, z + t * 1.05])];
/** Bein und Arm: gebeugt, mit Muskeln. Der Drehpunkt liegt oben im Ursprung. */
export const bein = (s, { lang = 0.36, hose, hoseT = 'stoff', stiefel, stiefelT = 'leder', dick = 0.075, knie }) => [
  teil(schlauch([[0, 0.02, 0, dick * 1.05, dick * 1.1], [s * 0.008, -lang * 0.35, 0.012, dick * 0.95], [s * 0.008, -lang * 0.55, 0.014, dick * 0.72]], 11, { fein: 3 }), hoseT, hose),
  teil(schlauch([[s * 0.008, -lang * 0.46, 0.012, dick * 0.98], [s * 0.01, -lang * 0.62, 0.004, dick * 0.9], [s * 0.01, -lang * 0.86, -0.004, dick * 0.72], [s * 0.01, -lang * 0.97, 0, dick * 0.75]], 11, { fein: 3 }), stiefelT, stiefel), teil(wulst(dick * 0.98, dick * 0.13, 5, 16), stiefelT, stiefel, [s * 0.008, -lang * 0.46, 0.012], { r: [PI / 2, 0, 0] }),
  teil(schlauch([[s * 0.01, -lang * 0.94, -dick * 0.7, dick * 0.5, dick * 0.45], [s * 0.012, -lang * 0.92, dick * 0.1, dick * 0.78, dick * 0.62], [s * 0.016, -lang * 0.95, dick * 1.3, dick * 0.82, dick * 0.42], [s * 0.016, -lang * 0.97, dick * 1.95, dick * 0.5, dick * 0.25], [s * 0.016, -lang * 0.98, dick * 2.1, 0.001]], 10, { fein: 3 }), stiefelT, stiefel),
  ...(knie ? [teil(kugel(dick * 0.8, 9), 'platte', knie, [s * 0.008, -lang * 0.46, dick * 0.55], { s: [1, 1.15, 0.6] })] : [])];
/** Armlänge bis zur Hand: Ellbogen bei -0.17, Hand bei [s * 0.06, -0.27, 0.13]. */
export const HAND = (s) => [s * 0.055, -0.28, 0.12];
export const arm = (s, { haut, hautT = 'haut', aermel, aermelT = 'stoff', schiene, schieneT = 'platte', dick = 0.062, handF = haut, handT = hautT, weit = 0 }) => { const [hx, hy, hz] = HAND(s); return [
  teil(schlauch([[0, 0.02, 0, dick * 0.95], [s * 0.028, -0.06, -0.004, dick * 1.12], [s * 0.05, -0.155, -0.005, dick * 0.8], [s * 0.056, -0.2, 0.03, dick * 0.92], [hx, hy + 0.03, hz - 0.035, dick * 0.62]], 10, { fein: 3 }), aermel ? aermelT : hautT, aermel ?? haut),
  ...(weit ? [teil(schlauch([[s * 0.05, -0.15, 0, dick * 0.9], [s * 0.055, -0.2, 0.05, dick * 1.15], [hx, hy - 0.035, hz + 0.01, dick * (1.2 + weit)]], 13, { fein: 4, falten: 0.08, wellen: 5 }), aermelT, aermel)] : []),
  ...(schiene ? [teil(schlauch([[s * 0.053, -0.165, 0.005, dick * 1.12], [s * 0.057, -0.215, 0.045, dick * 1.12], [hx, hy + 0.028, hz - 0.03, dick * 0.86]], 11, { fein: 2 }), schieneT, schiene), teil(wulst(dick * 1.1, dick * 0.14, 5, 16), 'gold', GOLD, [s * 0.053, -0.168, 0.005], { r: [0.95, 0, 0] })] : []),
  ...setz(faust(handT, handF, dick / 0.056), [hx, hy, hz])]; };
export { teil, kugel, kegel, rohr };
