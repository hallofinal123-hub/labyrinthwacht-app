// Zeichnet alle Türme und Figuren mit gleicher Oberfläche in einem Zug, statt jedes Teil einzeln anzusagen.
// Die Teile bleiben als gewöhnliche Netze im Szenenbaum und werden dort bewegt. Hier werden sie nur eingesammelt.
import * as T from '../../lib/three.min.js';

/** Ein Bündel je Oberfläche. Wächst mit, wenn mehr Formen oder Teile dazukommen. */
class Buendel {
  constructor(szene, stoff, teile = 128, ecken = 24000) {
    const b = this.b = new T.BatchedMesh(teile, ecken, 0, stoff); b.sortObjects = stoff.transparent; b.frustumCulled = false; b.receiveShadow = !stoff.umriss; b.castShadow = !stoff.umriss && !(stoff.transparent && stoff.opacity < 0.5); b.matrixAutoUpdate = false; szene.add(b);
    this.formen = new Map(); this.n = this.war = 0; this.plaetze = 0; this.ecken = ecken; this.belegt = 0; this.nah = []; this.schatten = [];
    const vor = b.onBeforeShadow, nach = b.onAfterShadow; // Der Schatten kommt mit gröberen Formen aus. Die Liste dafür wird nur für diesen Durchgang getauscht.
    b.onBeforeShadow = (...a) => { this.tausche(this.schatten); vor.apply(b, a); }; b.onAfterShadow = (...a) => { this.tausche(this.nah); nach.apply(b, a); };
  }
  form(g) {
    let k = this.formen.get(g); if (k !== undefined) return k; const n = g.attributes.position.count;
    if (this.belegt + n > this.ecken) { this.ecken = Math.max(this.ecken * 2, this.belegt + n); this.b.setGeometrySize(this.ecken, 0); }
    k = this.b.addGeometry(g); this.belegt += n; this.formen.set(g, k); return k;
  }
  tausche(liste) { for (let i = 0; i < this.war; i++) if (this.nah[i] !== this.schatten[i]) this.b.setGeometryIdAt(i, liste[i]); }
  setze(m, form, schatten = form, farbe = null) {
    const k = this.form(form); this.nah[this.n] = k; this.schatten[this.n] = schatten === form ? k : this.form(schatten); if (this.n >= this.plaetze) { if (this.plaetze >= this.b.maxInstanceCount) this.b.setInstanceCount(this.b.maxInstanceCount * 2); this.b.addInstance(k); this.plaetze++; }
    this.b.setGeometryIdAt(this.n, k); this.b.setMatrixAt(this.n, m.matrixWorld); if (farbe) this.b.setColorAt(this.n, farbe); this.b.setVisibleAt(this.n++, true);
  }
  /** `alles`: Ist das ganze Feld zu sehen, lohnt die Prüfung nicht, welches Teil außerhalb liegt. */
  fertig(alles = false) { this.b.perObjectFrustumCulled = !alles; for (let i = this.n; i < this.war; i++) this.b.setVisibleAt(i, false); this.war = this.n; this.b.visible = this.n > 0; this.n = 0; }
  raeumeAb() { this.b.removeFromParent(); this.b.dispose(); }
}

/** Gröbere Fassung für die Ansicht des ganzen Felds: Ecken in derselben kleinen Zelle fallen zusammen, leere Dreiecke weg.
 * Farbe, Licht und Umriss bleiben, denn eine Zelle ist auf dem Handy kaum größer als ein Bildpunkt. */
export function vereinfache(g, zelle = 0.08) {
  const p = g.attributes.position, idx = g.index, n = idx ? idx.count : p.count, orte = new Map(), zu = new Int32Array(p.count); let nr = 0; const summe = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = `${Math.round(x / zelle)},${Math.round(y / zelle)},${Math.round(z / zelle)}`; let q = orte.get(k); if (q === undefined) { orte.set(k, q = nr++); summe.push([0, 0, 0, 0]); } const s = summe[q]; s[0] += x; s[1] += y; s[2] += z; s[3]++; zu[i] = q; }
  const bleibt = [], schon = new Set();
  for (let i = 0; i < n; i += 3) { const e = [0, 1, 2].map((d) => (idx ? idx.getX(i + d) : i + d)), [a, b, c] = e.map((k) => zu[k]); if (a === b || b === c || a === c) continue; const k = a < b && a < c ? `${a},${b},${c}` : b < c ? `${b},${c},${a}` : `${c},${a},${b}`; if (schon.has(k)) continue; schon.add(k); bleibt.push(...e); }
  if (bleibt.length > n * 0.8) return g; const neu = new T.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const w = a.itemSize, feld = new a.array.constructor(bleibt.length * w); bleibt.forEach((k, i) => { for (let d = 0; d < w; d++) feld[i * w + d] = a.array[k * w + d]; }); neu.setAttribute(name, new T.BufferAttribute(feld, w, a.normalized)); }
  const o = neu.attributes.position; bleibt.forEach((k, i) => { const s = summe[zu[k]]; o.setXYZ(i, s[0] / s[3], s[1] / s[3], s[2] / s[3]); }); return neu;
}

/** Dieselbe Form mit gemittelten Senkrechten, sonst reißt der Rand an jeder Kante auf. Ohne Farben, die braucht er nicht. */
function randform(g) {
  const p = g.attributes.position, a = g.attributes.normal, summe = new Map(), name = (i) => `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`, n = new Float32Array(p.count * 3), namen = Array.from({ length: p.count }, (_, i) => name(i));
  namen.forEach((k, i) => { let s = summe.get(k); if (!s) summe.set(k, s = [0, 0, 0]); s[0] += a.getX(i); s[1] += a.getY(i); s[2] += a.getZ(i); });
  namen.forEach((k, i) => { const s = summe.get(k), l = Math.hypot(...s) || 1; for (let d = 0; d < 3; d++) n[i * 3 + d] = s[d] / l; });
  const q = new T.BufferGeometry(); q.setAttribute('position', p); q.setAttribute('normal', new T.BufferAttribute(n, 3)); if (g.index) q.setIndex(g.index); return q;
}

/** Die Form noch einmal, leicht aufgeblasen und nur von innen zu sehen: Übrig bleibt ein Rand um die Figur. */
function umrissstoff(dick, o) {
  const m = new T.MeshBasicMaterial({ side: T.BackSide, ...o }); m.umriss = true;
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${dick.toFixed(3)};`); }; m.customProgramCacheKey = () => `umriss${dick}`; return m;
}

export class Sammler {
  constructor(szene, stoffe) { this.szene = szene; this.stoffe = new Set(stoffe); this.buendel = new Map(); this.fern = this.sparsam = this.alles = false; this.grobe = new Map(); this.schatten = new Map(); this.raender = new Map(); this.hautraender = new Set(); this.hautformen = new Map(); this.rand = umrissstoff(0.017, {}); this.schein = umrissstoff(0.032, { toneMapped: false });
    this.farbe = new T.Color(); this.ton = new T.Color(); this.umreisse = (m) => { if (m.isMesh && this.stoffe.has(m.material) && !m.material.transparent && !m.leuchtet) { if (m.isSkinnedMesh) { this.hautrand(m); return; } const q = this.randform(m.geometry); this.bei(this.rand).setze(m, q, q, this.farbe); } }; this.nimm = (m) => { if (m.isMesh) this.lege(m); }; }
  /** Figuren mit Knochen biegen sich und passen deshalb in kein Bündel. Sie malen sich selbst, von Weitem in der gröberen Form. */
  haut(m) { m.layers.mask = 1; const g = m.voll ??= m.geometry; m.geometry = this.fern ? this.gleich(g) : g; }
  hautrand(m) {
    if (!m.rand) { // Rand und Schatten brauchen keine feinen Falten, auf dem Handy teilen sich beide eine gröbere Form
      const g = m.voll ?? m.geometry; let q = this.hautformen.get(g); if (!q) { const r = this.randform(g), n = r.clone(); for (const k of ['skinIndex', 'skinWeight']) n.setAttribute(k, g.attributes[k]); q = this.sparsam ? vereinfache(n, 0.026) : n; this.hautformen.set(g, q); }
      const k = m.rand = new T.SkinnedMesh(q, umrissstoff(0.017, { color: this.farbe })); k.frustumCulled = false; k.istRand = k.castShadow = true; m.add(k); k.bind(m.skeleton, m.bindMatrix);
    }
    m.rand.an = true; m.castShadow = false; this.hautraender.add(m.rand);
  }
  lege(m) {
    if (m.isSkinnedMesh) { if (!m.istRand) this.haut(m); return; }
    if (m.isInstancedMesh || !this.stoffe.has(m.material)) { m.layers.mask = 1; return; }
    const b = this.bei(m.material); m.layers.mask = 0; const g = this.fern ? this.gleich(m.geometry) : m.geometry; b.setze(m, g, this.sparsam && !this.fern ? this.schattenform(g) : g); // Ebene 0 aus: das Netz selbst malt nichts mehr
  }
  randform(g) { let q = this.raender.get(g); if (!q) this.raender.set(g, q = randform(g)); return q; }
  bei(stoff) { let b = this.buendel.get(stoff); if (!b) this.buendel.set(stoff, b = new Buendel(this.szene, stoff)); return b; }
  gleich(g) { let q = this.grobe.get(g); if (!q) this.grobe.set(g, q = vereinfache(g)); return q; }
  schattenform(g) { let q = this.schatten.get(g); if (!q) this.schatten.set(g, q = vereinfache(g, 0.06)); return q; }
  /** Dunkler Rand um Helden und Bosse, damit sie im Gedränge auffallen. Von Weitem wäre er schmaler als ein Bildpunkt. */
  umrande(g, farbe) { if (this.fern || !g.visible) return; this.farbe.set(farbe); g.traverseVisible(this.umreisse); }
  /** Farbiger Rand um ein einzelnes Teil statt des dunklen, `hell` von 0 bis 1. */
  leuchte(m, farbe, hell) { if (this.fern) return; const q = this.randform(m.geometry); this.bei(this.schein).setze(m, q, q, this.farbe.set('#241610').lerp(this.ton.set(farbe), hell)); }
  /** Sammelt alle sichtbaren Teile der Gruppen ein. Ihre Lage muss schon berechnet sein. */
  sammle(listen) { for (const l of listen) for (const g of l) g?.traverseVisible(this.nimm); for (const b of this.buendel.values()) b.fertig(this.alles); for (const k of this.hautraender) { k.visible = !!k.an; k.an = false; if (!k.visible) { k.parent.castShadow = true; this.hautraender.delete(k); } } }
  /** Nach einem Wechsel der Feinheit: alte Formen vergessen. */
  leere() { for (const b of this.buendel.values()) b.raeumeAb(); this.buendel.clear(); this.grobe.clear(); this.schatten.clear(); this.raender.clear(); this.hautformen.clear(); }
}
