// Zeigt den Spielzustand als 3D-Szene. Verändert ihn nie. Gleiche Schnittstelle wie zeichnen.js.
import { Wachtbild } from './wacht3d.js';
import { Grossbild } from './grossbild.js';
import { LEER } from '../edelsteine.js';
import { kraftladung } from '../meisterkraft.js';
import * as T from '../../lib/three.min.js';
import { Modelle, ELEMENT } from './modelle.js';
import { WERK } from './meister3d.js';
import { traegt } from './ausstattung3d.js';
import { bewegeWucht } from './wuchtbild.js';
import { zeigeKunst, wurfbahn, gebannt, zeigeKraftmarken } from './kunstbild.js';
import { Gelaende } from './gelaende.js';
import { Grenzbild } from './grenzland3d.js';
import { Dingbild } from './dinge3d.js';
import { LANDSCHAFT, grundart } from './landschaften.js';
import { Glanz } from './glanz.js';
import { GROESSE, HELDGROESSE, KAMERA } from './masse.js';
import { Nachtlicht } from './nachtlicht.js';
import { Guete, STUFEN, STUFENNAME } from './guete.js';
import { weich, streifen, schraffur, schildbild, runenkreis, heldzeichen, augenbild, rangbild, rune } from './texturen.js';
import { Effekte, Flecken } from './effekte.js';
import { boden as grund } from './relief.js';
import { ordneBalken } from './lesbar.js';
import { turmwirkung, turmzustaende } from './turmwirkung.js';
import { Bodenbild, Taue } from './wirkbild.js';
import { Sammler } from './buendel.js';
import { Wegmarken } from './wegmarken.js';
import { bewege, frisch, zerfalle } from './gegnergang.js';
import { bewegeHeld } from './heldengang.js';
import { baulage, bauschritt, richte } from './turmgang.js';
import { antwort, bodenzeichen, zeichen } from './gegnerzeichen.js';

/** Kurzes Aufhellen beim Treffer, an Platten nur ein Funke an einer Stelle. Im Dauerfeuer mit Pause, sonst verschwinden die Farben der Figur unter dem Blitz. */
const PANZER = new Set(['schwer', 'fest']);
const blitzt = (e, g, zeit, effekte) => { const neu = e.treffer > (g.vorTreffer ?? 0), seit = zeit - (g.blitzUm ?? -9); g.vorTreffer = e.treffer; if (neu && (seit > (e.daten.leben ? 0.9 : 0.45) || seit < 0)) { g.blitzUm = zeit; if (PANZER.has(e.daten.ruestung)) { const p = g.position, a = zeit * 7 % PI2, h = g.modell.hoehe * GROESSE[e.art]; effekte.licht.neu(p.x + Math.cos(a) * 0.16, h * 0.62, p.z + 0.18, '#fff4d8', { l: 0.09, r: 0.34 }); effekte.funken(p.x + Math.cos(a) * 0.16, h * 0.62, p.z + 0.18, '#ffe2a0', 2, 1.8, 0.06, 0.2); return false; } return true; } if (PANZER.has(e.daten.ruestung)) return false; return seit >= 0 && seit < 0.07; };
/** Karten, auf denen es ohnehin Nacht ist: dort bleibt das Himmelslicht stärker, sonst versinken die Figuren. */
const DUNKEL = new Set(['moor', 'glut', 'sterne']);
const PI2 = Math.PI * 2, STRAHL = { gewoehnlich: 0, ungewoehnlich: 0.9, selten: 1.4, episch: 2, legendaer: 3.2 };
/** Ab dieser Breite in Bildpunkten trifft ein Finger eine Kachel sicher. */
const KACHEL = 34;
/** Spur und Lichtfarbe der Heldengeschosse. */
const HELDSPUR = { 'held-imkerin': ['#ffb84a', 0.2], 'held-stollenbohrer': ['#2ee0cc', 0.2], 'held-tintenmeisterin': ['#5a7aff', 0.2], 'held-tonwaechter': ['#e8865a', 0.2], 'held-drachenlenker': ['#ff6a5a', 0.2], 'held-sporengaertnerin': ['#b8f020', 0.2], 'held-polschmied': ['#6ab0ff', 0.2], 'held-glasblaeserin': ['#d88aff', 0.2], 'held-waagmeister': ['#f0b840', 0.2], 'held-leuchtfeuertraegerin': ['#8af4d0', 0.2], 'held-waldlaeufer': ['#9dff6a', 0.13], 'held-magier': ['#7ab8ff', 0.24], 'held-priester': ['#ffe27a', 0.24], 'held-schamane': ['#6ac8ff', 0.2], 'held-hexer': ['#8dff3a', 0.24], 'held-druide': ['#a8ff6a', 0.2], 'held-tueftler': ['#ffb04a', 0.16], 'held-bardin': ['#ff9ae0', 0.22], 'held-bestienmeister': ['#f0d8a0', 0.1], 'held-alchemistin': ['#b8ff4a', 0.2], 'held-scharfschuetzin': ['#ffe08a', 0.12], 'held-puppenspielerin': ['#ff9ac8', 0.16], 'held-wegzeichnerin': ['#fff0a0', 0.16], 'held-glockenlauscher': ['#ffd27a', 0.2], 'held-windlotsin': ['#8af4e8', 0.16], 'held-ofenhueter': ['#ff8a2e', 0.2], 'held-gezeitenhueterin': ['#8ae8ff', 0.2], 'held-quartiermeister': ['#ffb070', 0.12], 'held-sternleser': ['#d0a8ff', 0.22], 'held-speerwerferin': ['#ffb08a', 0.16], 'held-bergbrecher': ['#d8c0a0', 0.24], 'held-funkenmeisterin': ['#ffb04a', 0.2] }, GEISTERHAFT = ['spiegelbild', 'geisterross', 'ghul', 'skelett'];
const rund2 = (n) => { const r = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return Math.max(1, Math.round(n / r) * r); };
const drehe = (von, nach, anteil) => { const d = Math.atan2(Math.sin(nach - von), Math.cos(nach - von)); return von + d * Math.min(1, anteil); };

const PFEILE = 420;
/** Wie stark Ausrüstung am Helden leuchtet: selten schimmert, legendär glüht. */
const SCHEIN = { selten: { stark: 0.3, hub: 0.22, takt: 1.7 }, episch: { stark: 0.55, hub: 0.25, takt: 2 }, legendaer: { stark: 0.8, hub: 0.2, takt: 2.4 }, uralt: { stark: 0.85, hub: 0.15, takt: 2.8 } };
const TREFFERBILD = new Set(['krit', 'spalten', 'blitz', 'feuer', 'bash', 'bannen']);

/** Diese Geschosse fliegen im Bogen und landen am Boden. Wert: Höhe. */
const BOGEN = { kanone: 0.9, seuchenmoerser: 1.4, himmel: 0.55 };
/** Wie weit das Tor des Torsteins wieder offen ist. */
const bereitTor = (t) => Math.max(0.25, 1 - Math.max(0, t.daten.typ ? t.torwarte ?? 0 : t.warte) / t.daten.tor[t.stufe]);
/** Bis zur ersten Welle stehen die Wachen einfach vor ihrem Haus. */
const ruhende = new WeakMap(), wartende = (t) => { if (!ruhende.has(t)) ruhende.set(t, [-0.3, 0.3].map((d) => ({ x: t.x + d, y: t.y + 0.34, winkel: Math.PI / 2, warte: 0 }))); return ruhende.get(t); };

export class Bild3D {
  constructor(canvas, feld, art = 'wald', { guete = 'auto', handy = false, ruhig = false, baufarben = {}, fein, tuerme = {}, gegner = null } = {}) {
    this.c = canvas; this.b = feld.b; this.h = feld.h; this.sicht = { zoom: 1, x: 0, z: 0 }; this.wackeln = 0; this.guete = new Guete(guete, handy); this.ruhig = ruhig; this.nachtlicht = new Nachtlicht(); this.nachtwache = null; // Nachtwache, vom Spiel gesetzt
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: handy ? 'low-power' : 'high-performance' });
    r.debug.checkShaderErrors = false; // die Rückfrage nach jedem Shader hält den Start auf, weil sie auf den Übersetzer wartet
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; this.schattenUhr = 0;
    this.handy = handy; this.modelle = new Modelle(fein, tuerme, gegner); this.modelle.grob = this.grobSoll; this.modelle.turmstoffe(handy); this.modelle.baufarben = baufarben; this.kamera = new T.PerspectiveCamera(KAMERA.blick, 1, 1, 130); this.strahl = new T.Raycaster(); this.boden = new T.Plane(new T.Vector3(0, 1, 0), 0); this.v = new T.Vector3();
    const s = this.szene = new T.Scene(); s.background = new T.Color(); s.matrixWorldAutoUpdate = false; this.sammler = new Sammler(s, this.modelle.stoffe); this.modelle.fein.beiStoff = (l) => l.forEach((m) => this.sammler.stoffe.add(m)); s.fog = new T.Fog('#000', 30, 62); this.beleuchte(s, true); this.glanz = new Glanz(r);
    this.setzeKarte(feld, art); this.effekte = new Effekte(s); this.schilder = []; this.schildlauf = 1; this.setzeStufe();
    this.augen = new Flecken(s, augenbild(), { ebene: 7, max: 60 }); this.rang = new Flecken(s, rangbild(), { ebene: 7, max: 60 }); this.zeichenrunen = new Flecken(s, rune(), { leuchtend: true, ebene: 7, max: 200 }); this.schildrest = new Flecken(s, schildbild(true, ['#7af0ff', '#2a7a90']), { ebene: 7, max: 60 });
    const fleck = weich(); this.kontakt = new Flecken(s, fleck, { ebene: 1 }); this.hof = new Flecken(s, fleck, { leuchtend: true, ebene: 6 }); this.wind = new Flecken(s, streifen(), { leuchtend: true, ebene: 4, max: 120 }); this.runen = new Flecken(s, runenkreis(), { leuchtend: true, ebene: 4, max: 60 }); this.panzer = new Flecken(s, schildbild(false), { ebene: 12, max: 120 }); this.panzerbruch = new Flecken(s, schildbild(true), { ebene: 12, max: 120 }); for (const f of [this.panzer, this.panzerbruch]) f.m.material.depthTest = false;
    this.bodenbild = new Bodenbild(s); this.taue = new Taue(s); this.tauorte = { muendung: (t) => this.muendung(t), ort: (g) => [this.wx(g.x), g.daten.flug ? 1.2 : 0.42, this.wz(g.y)], steht: (t) => t.kx === undefined || this.spiel.turmAuf(t.kx, t.ky) === t, dick: (t) => this.tuerme.get(t)?.modell.tau ?? 1 }; this.wachtbild = new Wachtbild(s); this.grenzbild = new Grenzbild(this); this.grossbild = new Grossbild(this); this.dingbild = new Dingbild(this); this.tuerme = new Map(); this.gegner = new Map(); this.frei = {}; this.schuesse = new Map(); this.freieSchuesse = {}; this.leichen = []; this.helden = {}; this.heldModelle = new Map(); this.heldringe = []; this.geister = new Map(); this.funde = new Map(); this.zonendinge = new Map(); this.sperre = {};

    const ring = (innen, farbe) => { const m = new T.Mesh(new T.RingGeometry(innen, 1, 72), new T.MeshBasicMaterial({ color: farbe, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.045; m.renderOrder = 3; s.add(m); return m; };
    this.auswahl = ring(0.88, '#4dff5a'); this.weite = ring(0.975, '#d8ffe0'); this.scheibe = new T.Mesh(new T.CircleGeometry(1, 60), new T.MeshBasicMaterial({ color: '#bfffd0', transparent: true, opacity: 0.12, depthWrite: false })); this.scheibe.rotation.x = -Math.PI / 2; this.scheibe.position.y = 0.035; s.add(this.scheibe);
    this.gesperrt = schraffur(); this.platte = new T.Mesh(new T.PlaneGeometry(0.98, 0.98), new T.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false })); this.platte.rotation.x = -Math.PI / 2; this.platte.position.y = 0.04; s.add(this.platte);
    const f = new T.Shape([[-0.13, -0.1], [0, 0.02], [0.13, -0.1], [0.13, 0.02], [0, 0.15], [-0.13, 0.02]].map((p) => new T.Vector2(...p))), pf = new T.ShapeGeometry(f); pf.rotateX(Math.PI / 2);
    this.pfeile = new T.InstancedMesh(pf, new T.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide }), PFEILE); this.pfeile.frustumCulled = false; this.pfeile.renderOrder = 2; s.add(this.pfeile); this.o = new T.Object3D();
  }

  beleuchte(s, schatten) {
    const himmel = new T.HemisphereLight('#aac6ff', '#565a66', 1.5); s.add(himmel); if (schatten) this.himmel = himmel;
    const sonne = new T.DirectionalLight('#ffdca4', 3.2); sonne.position.set(-9, 15, 5); s.add(sonne, sonne.target);
    if (schatten) { sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); Object.assign(sonne.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 2, far: 38 }); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.025; sonne.shadow.radius = 2.5; this.sonne = sonne; }
  }

  /** Baut die Landschaft einer Karte auf und stellt Licht, Nebel und Himmel darauf ein. */
  setzeKarte(feld, art) {
    this.feld = feld; this.kartenart = art;
    const k = `${art} ${feld.b}x${feld.h} ${feld.starts} ${feld.etappen.join(' ')} ${feld.karte?.name ?? feld.sperre.join('')}`; if (k === this.kartenname) return; this.kartenname = k; this.schattenUhr = 0; this.gelaende?.raeumeAb(); this.b = feld.b; this.h = feld.h;
    const land = this.modelle.landschaften, form = grundart(art); if (land.fehlt(form)) land.lade(form).then(() => { if (this.kartenart === art && land.hole(form)) { const blick = { ...this.sicht }; this.kartenname = ''; this.setzeKarte(this.feld, art); this.sicht = blick; this.stelleKamera(); this.beiLand?.(); } }); this.modelle.land = land.hole(form); land.behalte(form);
    const l = this.landschaft = LANDSCHAFT[art], [farbe] = l.nebel; this.gelaende = new Gelaende(feld, this.modelle, this.szene, art); this.szene.background.set(l.himmel); this.szene.fog.color.set(farbe);
    const q = this.groesse = Math.hypot(feld.b, feld.h) / Math.hypot(11, 14), weit = 11 * q + 0.6 * (q - 1); this.schattenweit = weit; this.schattenteil = null; this.sonne.shadow.camera.far = 38 * q;
    this.himmel.color.set(l.oben); this.himmel.groundColor.set(l.unten); this.himmel.intensity = l.umgebung * (DUNKEL.has(grundart(art)) ? 1.06 : 0.92); this.sonne.color.set(l.sonne[0]); this.sonne.intensity = l.sonne[1] * 1.08; this.sonnenort = new T.Vector3(...l.sonne[2]).multiplyScalar(q); if (this.effekte) this.zierdeNeu(); this.eingang = { x: feld.start[0], y: feld.start[1] }; this.ganzesFeld(); if (this.masse) { this.passeAn(...this.masse); this.naheran(); }
  }

  /** Die Regeln der gerade gültigen Grafikstufe. */
  get art() { return STUFEN[this.guete.stufe]; }
  /** Stellt Schatten, Zierde und Auflösung auf die gültige Stufe um. */
  setzeStufe() {
    const a = this.art, sonne = this.sonne; this.gelaende.zierde(a.zierde, a.gruen); this.modelle.wind.stark.value = a.wind ? 1 : 0; this.effekte.zierde = a.zierde; sonne.castShadow = a.schatten > 0; this.schattenUhr = 0;
    if (a.schatten && sonne.shadow.mapSize.x !== a.schatten) { sonne.shadow.mapSize.set(a.schatten, a.schatten); sonne.shadow.map?.dispose(); sonne.shadow.map = null; }
    if (this.masse) this.passeAn(...this.masse);
  }
  get stufenname() { return STUFENNAME[this.guete.stufe]; }
  zierdeNeu() { this.gelaende.zierde(this.art.zierde, this.art.gruen); }
  /** Wahl des Spielers: auto, sparsam, ausgewogen oder hoch. */
  waehleGuete(wahl) { this.guete.setze(wahl); if (this.modelle.grob !== this.grobSoll) this.baueNeu(); this.setzeStufe(); }
  /** Auf dem Handy und bei sparsamer Wahl haben alle Körper weniger Ecken. */
  get grobSoll() { return this.guete.wahl === 'auto' ? this.handy : this.guete.stufe >= 2; }
  /** Baut Gelände, Türme und Figuren in der anderen Feinheit neu auf. Geschieht nur, wenn der Spieler die Grafik umstellt. */
  baueNeu() {
    this.modelle.grob = this.grobSoll; this.modelle.glaette(); this.sammler.leere(); for (const g of [...this.tuerme.values(), ...this.gegner.values(), ...this.geister.values(), ...this.leichen.map((l) => l.g), ...this.schuesse.values(), ...Object.values(this.helden)]) this.szene.remove(g); for (const m of this.tuerme.values()) if (m.strahl) this.szene.remove(m.strahl);
    this.tuerme.clear(); this.gegner.clear(); this.geister.clear(); this.schuesse.clear(); this.leichen = []; this.helden = {}; this.heldModelle.clear(); this.frei = {}; this.freieGeister = {}; this.freieSchuesse = {}; this.neuGebaut = true; const s = { ...this.sicht }; this.kartenname = ''; this.setzeKarte(this.feld, this.kartenart); this.sicht = s; this.stelleKamera();
  }

  wx(x) { return x - this.b / 2; } wz(y) { return y - this.h / 2; }

  /** Kamera so weit weg wie nötig, damit das ganze Feld ins Fenster passt. */
  passeAn(breite, hoehe) {
    this.missNeu();
    this.masse = [breite, hoehe]; const punkte = Math.min(devicePixelRatio || 1, this.art.dichte); if (this.r.getPixelRatio() !== punkte || this.c.width !== Math.floor(breite * punkte) || this.c.height !== Math.floor(hoehe * punkte)) { this.r.setPixelRatio(punkte); this.r.setSize(breite, hoehe, false); } /* gleiche Größe noch einmal zu setzen legt auf dem Handy alle Bildspeicher neu an */ this.c.style.width = `${breite}px`; this.c.style.height = `${hoehe}px`;
    const k = this.kamera, x = this.b / 2 + 0.12, z = this.h / 2, ecken = [[-x, 0, -z], [x, 0, -z], [-x, 0, z + 0.15], [x, 0, z + 0.15], [0, 1.45, -z]]; k.aspect = breite / hoehe; k.updateProjectionMatrix();
    let d = 30, mitte = 0;
    for (let i = 0; i < 40; i++) {
      k.position.set(0, Math.sin(KAMERA.neigung) * d, mitte + Math.cos(KAMERA.neigung) * d); k.lookAt(0, 0, mitte); k.updateMatrixWorld();
      const p = ecken.map((e) => this.v.set(...e).project(k).clone()), oben = Math.max(...p.map((q) => q.y)), unten = Math.min(...p.map((q) => q.y));
      mitte -= (oben + unten) / 2 * d * 0.25; d *= 1 + (Math.max((oben - unten) / 2, ...p.map((q) => Math.abs(q.x))) / 0.985 - 1) * 0.7;
    }
    const [nah, fern] = this.landschaft.nebel.slice(1), vor = Math.max(0, d - 25); this.szene.fog.near = nah + vor; this.szene.fog.far = fern + vor; const weit = Math.max(130, Math.ceil(d * 1.35 + 25)); if (k.far !== weit) { k.far = weit; k.updateProjectionMatrix(); } this.entfernung = d; // im Hochformat steht die Kamera weiter weg, der Dunst soll trotzdem gleich dünn sein
    this.ruhe = k.position.clone(); const dicht = this.r.getPixelRatio(), fein = this.glanz.geht && dicht < 1.5 ? this.art.fein : 1, mass = hoehe * dicht * fein * k.projectionMatrix.elements[5] / 2; this.effekte.licht.mass.value = this.effekte.staub.mass.value = this.gelaende.mass.value = mass; this.grundmass = mass; this.mitte = mitte; this.glanz.passeAn(this.c.width, this.c.height, dicht, fein); this.stelleKamera();
  }

  /** Ausschnitt: zoom 1 zeigt das ganze Feld, x und z verschieben den Blick. */
  stelleKamera(rx = 0, ry = 0) {
    const s = this.sicht, k = this.kamera; if (!this.ruhe) return; k.position.set(s.x + this.ruhe.x / s.zoom + rx, this.ruhe.y / s.zoom + ry, this.mitte + s.z + (this.ruhe.z - this.mitte) / s.zoom); k.updateMatrixWorld();
  }
  /** Legt die Schattenkarte nur über den sichtbaren Ausschnitt: weniger Formen zu zeichnen und schärfere Schatten. Liefert false, solange der alte Ausschnitt noch reicht. */
  stelleSchatten(muss) {
    const ort = this.sonnenort, vor = ort.clone().normalize(), rechts = new T.Vector3(0, 1, 0).cross(vor).normalize(), hoch = vor.clone().cross(rechts), k = this.kamera, p = new T.Vector3(); let l = Infinity, r = -Infinity, u = Infinity, o = -Infinity;
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const h of [0, 2.2]) {
      p.set(x, y, 0.5).unproject(k).sub(k.position).normalize(); const weit = p.y < -0.05 ? Math.min((h - k.position.y) / p.y, 130) : 130; p.multiplyScalar(weit).add(k.position); p.x = Math.min(this.b / 2 + 4, Math.max(-this.b / 2 - 4, p.x)); p.z = Math.min(this.h / 2 + 4, Math.max(-this.h / 2 - 4, p.z));
      const a = p.dot(rechts), b = p.dot(hoch); l = Math.min(l, a); r = Math.max(r, a); u = Math.min(u, b); o = Math.max(o, b);
    }
    const alt = this.schattenteil; if (!muss && alt && l >= alt.x - alt.w && r <= alt.x + alt.w && u >= alt.y - alt.w && o <= alt.y + alt.w) return false;
    // Stufen in der Größe und ganze Bildpunkte in der Lage, sonst flimmern die Kanten beim Schieben.
    const w = Math.min(this.schattenweit, 4 * 1.2 ** Math.ceil(Math.log((Math.max(r - l, o - u) / 2 + 1) / 4) / Math.log(1.2))), punkt = 2 * w / this.sonne.shadow.mapSize.x, x = w >= this.schattenweit ? 0 : Math.round((l + r) / 2 / punkt) * punkt, y = w >= this.schattenweit ? 0 : Math.round((u + o) / 2 / punkt) * punkt;
    this.schattenteil = { x, y, w }; const c = this.sonne.shadow.camera, mitte = this.sonne.target.position.copy(rechts).multiplyScalar(x).addScaledVector(hoch, y); this.sonne.position.copy(ort).add(mitte); if (c.right !== w) { Object.assign(c, { left: -w, right: w, top: w, bottom: -w }); c.updateProjectionMatrix(); }
    return true;
  }
  ganzesFeld() { this.sicht = { zoom: 1, x: 0, z: 0 }; this.stelleKamera(); }
  /** Ein einziger Wert ohne Zahl (NaN) bliebe in der Kamera stehen, und das Feld wäre für immer weg. Darum prüft jedes Bild die Zahlen und fängt notfalls neu an. Liefert true, wenn etwas zu retten war. */
  retteBlick() {
    const s = this.sicht, r = this.ruhe, heil = (...z) => z.every(Number.isFinite), wackelt = heil(this.wackeln), blick = heil(s.zoom, s.x, s.z) && s.zoom >= 1, weit = !r || heil(r.x, r.y, r.z, this.mitte); if (wackelt && blick && weit) return false;
    if (!wackelt) this.wackeln = 0; if (!blick) this.sicht = { zoom: 1, x: 0, z: 0 }; if (!weit && this.masse) this.passeAn(...this.masse); this.stelleKamera(); return true;
  }
  /** Vergrößerung, bei der eine Kachel gut zu treffen ist. 1 heißt: Schon das ganze Feld ist groß genug. */
  get nahzoom() { const a = this.sicht; this.sicht = { zoom: 1, x: 0, z: 0 }; this.stelleKamera(); const [l] = this.punkt(0, this.h / 2), [r] = this.punkt(1, this.h / 2); this.sicht = a; this.stelleKamera(); const z = KACHEL / Math.max(1, r - l); return z > 1.12 ? Math.min(z, 3.2 * this.groesse) : 1; }
  /** Rückt nah genug heran, damit man Kacheln trifft, und schaut auf `ort` (Kachel) oder den Eingang. */
  naheran(ort = this.eingang) { const zoom = this.nahzoom; if (zoom === 1) { this.ganzesFeld(); return; } this.sicht = { zoom, x: 0, z: 0 }; this.stelleKamera(); this.blickeAuf(ort.x, ort.y); }
  get vergroessert() { return this.sicht.zoom > 1.02; }
  bodenpunkt(e) { const p = this.ziele(e).intersectPlane(this.boden, this.v); return p && { x: p.x, z: p.z }; }
  /** Zoomt so, dass der Punkt unter Finger oder Maus stehen bleibt. */
  zoome(faktor, e) { const s = this.sicht, vor = this.bodenpunkt(e); s.zoom = Math.min(3.2 * this.groesse, Math.max(1, s.zoom * faktor)); this.stelleKamera(); this.folge(vor, e); }
  /** Verschiebt den Blick, bis der Bodenpunkt `vor` wieder unter dem Finger liegt. */
  folge(vor, e) { const nach = this.bodenpunkt(e), s = this.sicht; if (!vor || !nach) return; const q = 1 - 1 / s.zoom, gx = this.b / 2 * q, gz = this.h / 2 * q; s.x = Math.min(gx, Math.max(-gx, s.x + vor.x - nach.x)); s.z = Math.min(gz, Math.max(-gz, s.z + vor.z - nach.z)); this.stelleKamera(); }

  /** Ecken des sichtbaren Ausschnitts in Kacheln, für die Übersicht. */
  ausschnitt() { const r = this.rand; return [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => { const p = this.ziele({ clientX: r.left + x * r.width, clientY: r.top + y * r.height }, r).intersectPlane(this.boden, this.v); return p ? [p.x + this.b / 2, p.z + this.h / 2] : null; }).filter(Boolean); }
  /** Rückt eine Stelle des Felds (in Kacheln) in die Mitte. */
  blickeAuf(x, y) { const r = this.c.getBoundingClientRect(), m = { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; this.folge({ x: this.wx(x), z: this.wz(y) }, m); }

  ziele(e, r = this.c.getBoundingClientRect()) { this.strahl.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.kamera); return this.strahl.ray; }

  /** Kachel unter dem Finger. Beim Auswählen zählt auch ein Tipp auf den Turm selbst. */
  /** Genaue Stelle auf dem Feld, zum Zielen mit Kräften. */
  feldpunkt(e) { const p = this.gelaende.relief?.trifft(this.ziele(e)) ?? this.bodenpunkt(e); return p && { x: p.x + this.b / 2, y: p.z + this.h / 2 }; }
  kachel(e, spiel, bauen) {
    const s = this.ziele(e);
    if (!bauen) {
      let nah = null, weit = Infinity; const k = new T.Box3();
      for (const t of spiel.tuerme) { const x = this.wx(t.x), z = this.wz(t.y), m = this.tuerme.get(t)?.modell; const y = grund(x, z); k.min.set(x - 0.42, y, z - 0.42); k.max.set(x + 0.42, y + (m?.hoehe ?? 1) * 0.92, z + 0.42); const p = s.intersectBox(k, this.v), d = p ? p.distanceTo(s.origin) : Infinity; if (d < weit) { weit = d; nah = t; } }
      if (nah) return { x: nah.kx, y: nah.ky };
    }
    const p = this.gelaende.relief ? this.gelaende.relief.trifft(s) : s.intersectPlane(this.boden, this.v); return p ? { x: Math.floor(p.x + this.b / 2), y: Math.floor(p.z + this.h / 2) } : { x: -1, y: -1 };
  }

  /** Wo die Zeichenfläche auf der Seite liegt. Gemessen wird nur, wenn sich etwas verschoben haben kann: Jedes Messen nach einer geänderten Anzeige lässt den Browser die ganze Seite neu berechnen. */
  get rand() { return (this.gemessen ??= this.c.getBoundingClientRect()); }
  missNeu() { this.gemessen = null; }
  /** Bildschirmpunkt über dem Dach eines Turms, für die Ausbaupfeile. */
  kopf(t) { const m = this.tuerme.get(t)?.modell, p = this.v.set(this.wx(t.x), (t.daten.boden ? 0.25 : (m?.hoehe ?? 1.1) * 0.95) + grund(this.wx(t.x), this.wz(t.y)), this.wz(t.y)).project(this.kamera), r = this.rand; return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }
  /** Bildschirmpunkt einer Kachelmitte (für Tests). */
  punkt(x, y, hoch = 0) { const p = this.v.set(this.wx(x + 0.5), grund(this.wx(x + 0.5), this.wz(y + 0.5)) + hoch, this.wz(y + 0.5)).project(this.kamera), r = this.rand; return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height]; }

  /** Malt einen Turm als Knopfbild. */
  symbol(ziel, art, stufe = 0, weg = null, spez = null) {
    const fertig = this.modelle.fein.bilder.get(art); if (fertig) { const c = ziel.getContext('2d'); c.clearRect(0, 0, ziel.width, ziel.height); c.imageSmoothingQuality = 'high'; c.drawImage(fertig, 0, 0, ziel.width, ziel.height); return; }
    const s = new T.Scene(), held = art.startsWith('held-'), m = held ? this.modelle.gegner(art) : this.modelle.turm(art, stufe, undefined, weg, spez), k = new T.PerspectiveCamera(24, 1, 0.1, 20), h = m.modell.hoehe; this.beleuchte(s, false); s.add(m); m.rotation.y = 0.55; if (m.kopf) m.kopf.rotation.y = 0.35;
    if (held) { m.rotation.y = 0.45; const [y, weit] = m.modell.blick ?? [0.66, 2.2]; k.position.set(0, y + 0.34 * weit / 2.2, weit); k.lookAt(0, y, 0); } else { k.position.set(0, h * 0.5 + 1.9, 3.4 + h * 0.5); k.lookAt(0, h * 0.44, 0); if (m.juwel) m.juwel.visible = false; this.fasse(k, m); } this.malEcke(ziel, s, k);
  }

  /** Rückt die Kamera so, dass das ganze Bauwerk mit Fahne und Krone im Bild steht. Kleine Bauwerke werden nicht vergrößert. `hoechstens`: so viel weiter weg darf sie, damit ein langer Stab das Gesicht nicht winzig macht. */
  fasse(k, m, hoechstens = 9) {
    m.updateMatrixWorld(true); const v = new T.Vector3(), rand = Math.tan(k.fov * Math.PI / 360) * 0.95, fern = k.position.length() * hoechstens;
    for (let runde = 0; runde < 3; runde++) {
      k.updateMatrixWorld(true); let links = 9, rechts = -9, unten = 9, oben = -9;
      m.traverseVisible((n) => { const p = n.isMesh && n.geometry.attributes.position; if (!p) return; for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld).applyMatrix4(k.matrixWorldInverse); const x = v.x / -v.z, y = v.y / -v.z; if (x < links) links = x; if (x > rechts) rechts = x; if (y < unten) unten = y; if (y > oben) oben = y; } });
      const weit = k.position.length(), halb = Math.max((rechts - links) / k.aspect, oben - unten) / 2; if (halb <= 0) return;
      k.translateX((links + rechts) / 2 * weit); k.translateY((unten + oben) / 2 * weit); if (halb > rand) k.translateZ(Math.min(weit * (halb / rand - 1), fern - weit));
    }
  }

  /** Bild eines Gegners für Vorschau und Gegnerbuch, dieselbe Figur wie auf dem Feld. Falsch, solange die Modelle noch laden. */
  gegnerbild(ziel, art) {
    const d = this.modelle.gegner(art); if (!d.fein) return false; const s = new T.Scene(), k = new T.PerspectiveCamera(22, ziel.width / ziel.height, 0.1, 30); this.beleuchte(s, false); s.add(d); d.rotation.y = 0.6; bewege(d, { zeit: 0.4, dt: 0.016, weg: 0, kurve: 0, e: null, spiel: null }); for (const { m, bewegung } of d.glieder) if (['elite', 'risse', 'bruch'].includes(bewegung)) m.visible = false; d.updateMatrixWorld(true);
    const q = new T.Box3(), t = new T.Box3(); d.traverse((m) => { if (m.isMesh && m.visible && m.geometry.attributes.position) { m.geometry.computeBoundingBox(); q.union(t.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } }); const mitte = q.getCenter(new T.Vector3()), r = Math.max(q.max.y - q.min.y, (q.max.x - q.min.x) * 0.92, (q.max.z - q.min.z) * 0.8) / 2, weit = r / Math.tan(Math.PI * 11 / 180) * 0.94 + r * 0.4;
    k.position.set(mitte.x, mitte.y + weit * 0.24, mitte.z + weit); k.lookAt(mitte); this.malEcke(ziel, s, k); return true;
  }
  /** Malt eine kleine Szene in die Ecke der großen Zeichenfläche und kopiert sie heraus. Die Fläche dafür umzustellen hielte das Spiel zweimal an. Das nächste Bild übermalt die Ecke. */
  malEcke(ziel, szene, kamera) {
    const { r, c } = this, b = ziel.width, h = ziel.height, g = ziel.getContext('2d'), passt = c.width >= b && c.height >= h; if (!passt) { r.setPixelRatio(1); r.setSize(b, h, false); }
    const d = r.getPixelRatio(), farbe = r.getClearColor(new T.Color()), deckt = r.getClearAlpha(); r.setRenderTarget(null); r.setViewport(0, 0, b / d, h / d); r.setScissor(0, 0, b / d, h / d); r.setScissorTest(true); r.setClearColor(0, 0);
    try { r.render(szene, kamera); g.clearRect(0, 0, b, h); g.drawImage(c, 0, c.height - h, b, h, 0, 0, b, h); }
    finally { r.setScissorTest(false); r.setViewport(0, 0, c.width / d, c.height / d); r.setClearColor(farbe, deckt); if (!passt && this.masse) this.passeAn(...this.masse); this.ecke = true; this.beiEcke?.(); } // noch im selben Bildtakt neu malen, sonst blitzt die leere Fläche auf
  }
  /** Der ganze Held von Kopf bis Fuß, für die Tasche. Falsch, solange sein Modell noch geladen wird. */
  figur(ziel, art) {
    if (this.modelle.fein.kennt(art) && !this.modelle.fein.hole(art)) return false;
    const s = new T.Scene(), m = this.modelle.gegner(art), k = new T.PerspectiveCamera(20, ziel.width / ziel.height, 0.1, 30); this.beleuchte(s, false); s.add(m); m.rotation.y = 0.4; m.updateMatrixWorld(true);
    const h = m.modell.hoehe, mitte = h * 0.5, weit = h * 0.58 / Math.tan(Math.PI / 18); k.position.set(0, mitte + weit * 0.16, weit); k.lookAt(0, mitte, 0); this.fasse(k, m, 1.16);
    this.malEcke(ziel, s, k); return true;
  }

  /** Bei sehr schnellen Schlägen nur einen Teil der Effekte zeigen. Gerechnet wird trotzdem alles. */
  darf(art, pause) {
    const n = performance.now() / 1000; if (n - (this.sperre[art] ?? -9) < pause) return false;
    if (TREFFERBILD.has(art)) { const z = this.takt ??= { ab: n, zahl: 0 }; if (n - z.ab >= 1) { z.ab = n; z.zahl = 0; } if (++z.zahl > (this.effekteJeSekunde ?? 12)) return false; } // Obergrenze für Treffereffekte
    this.sperre[art] = n; return true; }

  heldEffekt(art, e) { this.effekte.daempfe(TREFFERBILD.has(art) && this.schnell ? 0.5 : 1); this.zeigeEffekt(art, e); this.effekte.daempfe(1); }

  /** Kritische Treffer haben Gewicht: Der Getroffene federt, bei Bossen bebt kurz der Boden. */
  wucht(e, x, z, held) {
    let b = null, nah = 0.7; for (const [q, g] of this.gegner) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < nah) { nah = d; b = { q, g }; } } if (!b) return; b.g.ruck = 1;
    if (!b.q.daten.leben || !held || !this.darf('bosskrit', 0.6)) return; this.wackeln = Math.max(this.wackeln, 0.16); this.effekte.ring(x, z, 1.1, '#ffb060', 0.3); this.effekte.staubwolke(x, 0.1, z, '#7a6a58', 6, 0.3, 1.4); this.effekte.licht.neu(x, 0.8, z, '#fff0c0', { l: 0.14, r: 1.1 });
  }
  zeigeEffekt(art, e) {
    const f = this.effekte, x = this.wx(e.x), z = this.wz(e.y), saeule = (farbe, n = 26) => { for (let i = 0; i < n; i++) { const a = i * 2.4; f.licht.neu(x + Math.cos(a) * 0.45, Math.random() * 0.5, z + Math.sin(a) * 0.45, farbe, { v: [0, 1.4 + Math.random() * 1.8, 0], l: 0.9, r: 0.2 }); } f.ring(x, z, 1.3, farbe, 0.7); };
    if (art === 'ausholen') { const g = this.heldModelle.get(e); if (g) { g.schwung = 1; g.schwungzeit = Math.min(0.45, Math.max(0.08, e.intervall)); if (g.knochen) { g.schwungzeit = Math.min(0.7, Math.max(0.08, e.intervall / (1 + e.schwung) * 0.95)); g.trefft = Math.min(0.7, Math.max(0.2, e.ausholzeit / g.schwungzeit)); } } }
    if (art === 'krit' || art === 'turmkrit') this.wucht(e, x, z, art === 'krit');
    if (art === 'grenz') { this.grenzbild.ereignis(e); return; }
    if (turmwirkung(this, art, e, x, z)) return;
    if (art === 'krit' && this.darf(art, 0.09)) { f.zahl(x + (Math.random() - 0.5) * 0.4, 1.1, z, `${rund2(e.summe)}!`, '#ff5522', Math.min(1.65, 1.4 + ((e.faktor ?? 2) - 2) * 0.15)); f.funken(x, 0.5, z, '#ff5a3a', 8, 2.4, 0.13, 0.22); }
    if (art === 'schaden' && e.summe >= 1) { const magisch = ['magie', 'zauber'].includes(e.typ); if (this.darf(magisch ? 'zahl-magie' : 'zahl', this.schnell ? 0.35 : 0.2)) f.zahl(x + (Math.random() - 0.5) * 0.5, 0.95, z, `${rund2(e.summe)}`, magisch ? '#6ab8ff' : '#ffffff', 0.55); }
    if (art === 'hieb' && this.darf(art, 0.06)) f.funken(x, 0.5, z, '#ffe6b0', 5, 1.8, 0.09, 0.18);
    if (art === 'spalten' && this.darf(art, 0.12)) f.ring(x, z, e.r, '#ffd8a0', 0.22);
    if (art === 'blitz' && this.darf(art, 0.05)) f.blitz(e.punkte.map((p) => [this.wx(p.x), p.hoch ? 1 : p.flug ? 1.2 : 0.5, this.wz(p.y)]), e.farbe);
    if (art === 'feuer' && this.darf(art, 0.08)) { const h = e.flug ? 1.1 : 0.3, c = e.dampf ? '#ff9ae0' : '#ff7a22'; f.ring(x, z, e.r, c, 0.22); f.funken(x, h, z, c, 7, 2, 0.15, 0.2); f.licht.neu(x, h, z, c, { l: 0.18, r: 1 }); }
    if (art === 'explosion' && this.darf(art, 0.05)) { f.ring(x, z, e.r, '#ff5a1e', 0.25); f.funken(x, 0.3, z, '#ff8a2e', 12, 3, 0.18, 0.25); f.licht.neu(x, 0.4, z, '#ffb04a', { l: 0.3, r: 1.7 }); }
    if (art === 'eis') { f.ring(x, z, e.r, '#9be8ff', 0.6); for (let i = 0; i < 12 * e.r + 6; i++) { const a = Math.random() * 6.3, r = Math.random() * e.r; f.licht.neu(x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r, '#b8f1ff', { v: [0, 0.7 + Math.random(), 0], l: 0.8, r: 0.17 }); } }
    if (art === 'bash' && this.darf(art, 0.1)) { f.ring(x, z, 0.7, '#ffe04a', 0.3); f.funken(x, 0.7, z, '#ffe04a', 10, 2, 0.14); }
    if (art === 'hammer') { f.blitz([[this.wx(e.von.x), 1, this.wz(e.von.y)], [x, 0.5, z]], '#ffd24a'); f.ring(x, z, 1, '#ffd24a', 0.5); f.funken(x, 0.6, z, '#ffe08a', 24, 3, 0.18); }
    if (art === 'hagel') { if (e.form === 'schneise') for (let k = 0; k <= 8; k++) f.ring(this.wx(e.x + (e.zx - e.x) * k / 8), this.wz(e.y + (e.zy - e.y) * k / 8), e.breit, '#8dff6a', 0.5); else f.ring(x, z, e.r, '#8dff6a', 0.6); for (const p of e.ziele) for (let k = 0; k < 7; k++) f.licht.neu(this.wx(p.x), 0.3 + k * 0.28, this.wz(p.y), '#a8ff7a', { v: [0, -4, 0], l: 0.35, r: 0.15 }); }
    if (art === 'meteor') { this.wackeln = Math.max(this.wackeln, 0.3); f.ring(x, z, e.r, '#ff6a1e', 0.6); f.funken(x, 0.2, z, '#ff8a2e', 30, 4, 0.24); f.licht.neu(x, 0.5, z, '#ffc06a', { l: 0.35, r: 3 }); f.staubwolke(x, 0.1, z, '#4e4236', 12, 0.6, 2); }
    if (art === 'heldenbau' || art === 'heldenbund') this.zeigeHeldenbau(e, art === 'heldenbund');
    if (art === 'zone') { if (e.regen) for (let i = 0; i < 5; i++) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * e.r, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; for (let k = 0; k < 4; k++) f.licht.neu(px, 1.6 + k * 0.3, pz, e.farbe, { v: [0, -5, 0], l: 0.36, r: 0.26 - k * 0.04 }); f.licht.neu(px, 0.12, pz, e.farbe, { l: 0.5, r: 0.5 }); } if (e.figur) { f.ring(x, z, e.r, e.farbe, 0.4); f.funken(x, 1.1, z, e.farbe, 8, 2.6, 0.16); } if (e.heilt) for (let i = 0; i < 8; i++) { const a = Math.random() * 6.3, r = Math.random() * e.r; f.licht.neu(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, e.farbe, { v: [0, 0.9, 0], l: 0.8, r: 0.16 }); } }
    if (art === 'wolke' && this.darf(art, 0.06)) { const c = { frost: '#9be8ff', gift: '#8dff3a', saeure: '#b85aff', himmel: '#ff9a3a' }[e.art] ?? '#fff', oben = e.art === 'himmel'; if (oben) f.licht.neu(x, 1.2, z, '#ffd08a', { l: 0.22, r: 1 }); else f.ring(x, z, e.r, c, 0.35); f.funken(x, oben ? 1.2 : 0.3, z, c, 9, oben ? 2.6 : 1.8, 0.16); }
    if (art === 'turmkrit' && this.darf(art, 0.15)) { if (e.summe) f.zahl(x + (Math.random() - 0.5) * 0.4, 1, z, `${rund2(e.summe)}!`, '#ffb03a', 0.95); f.funken(x, 0.5, z, '#ffd27a', 6, 2, 0.11, 0.2); }
    if (art === 'griff') { const vx = this.wx(e.von.x), vz = this.wz(e.von.y); f.blitz([[vx, 0.8, vz], [x, 0.5, z]], '#5affd0'); f.funken(x, 0.5, z, '#5affd0', 16, 2.4, 0.16); f.ring(x, z, 0.8, '#5affd0', 0.4); }
    if (art === 'sprung') { const zx = this.wx(e.zx), zz = this.wz(e.zy), dunst = e.farbe ? '#8a7a60' : '#3a2050'; f.staubwolke(x, 0.3, z, dunst, 12, 0.4); for (let i = 0; i < 12; i++) { const q = i / 11; f.licht.neu(x + (zx - x) * q, 0.5 + (e.farbe ? Math.sin(q * Math.PI) * 0.8 : 0), z + (zz - z) * q, e.farbe ?? '#b06aff', { l: 0.2 + q * 0.25, r: 0.3 }); } f.staubwolke(zx, 0.3, zz, dunst, 12, 0.4); f.funken(zx, 0.5, zz, e.farbe ?? '#d0a0ff', 14, 2.6, 0.14); }
    if (art === 'fluch') { f.ring(x, z, e.r, e.farbe, 0.8); for (let i = 0; i < 30; i++) { const a = i * 0.9, r = e.r * (0.3 + 0.7 * Math.random()); f.licht.neu(x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r, i % 3 ? e.farbe : '#5affa0', { v: [-Math.sin(a) * 1.4, 0.8, Math.cos(a) * 1.4], l: 0.9, r: 0.22 }); } }
    if (art === 'lichtsaeule') { for (let i = 0; i < 26; i++) f.licht.neu(x + (Math.random() - 0.5) * 0.35, i * 0.17, z + (Math.random() - 0.5) * 0.2, i % 2 ? e.farbe : '#ffffff', { v: [0, -0.8, 0], l: 0.5, r: 0.42 }); f.ring(x, z, 1.1, e.farbe, 0.5); f.funken(x, 0.4, z, '#fff0b0', 18, 2.6, 0.16); }
    if (art === 'wurzeln') { f.ring(x, z, e.r, '#6aae3a', 0.7); f.staubwolke(x, 0.1, z, '#5a4226', 16, 0.35, 2); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = e.r * Math.sqrt((i + 1) / 13), m = this.modelle.natur('totbaum'); m.scale.setScalar(0.42 + (i % 3) * 0.08); m.position.set(x + Math.cos(a) * r, -0.6, z + Math.sin(a) * r); m.rotation.y = a; this.szene.add(m); (this.wurzeln ??= []).push({ m, l: 1.8 }); } }
    if (art === 'ruf') { f.ring(x, z, 0.8, e.farbe, 0.6); f.staubwolke(x, 0.1, z, '#5a4a3a', 8, 0.35); for (let i = 0; i < 14; i++) { const a = i * 0.45; f.licht.neu(x + Math.cos(a) * 0.4, i * 0.09, z + Math.sin(a) * 0.4, e.farbe, { v: [0, 1, 0], l: 0.6, r: 0.22 }); } }
    if (art === 'wunder') { saeule('#ffe9a0', 60); f.ring(x, z, e.r, '#fff0b0', 1); f.ring(x, z, e.r * 0.6, '#ff9ab0', 0.8); f.licht.neu(x, 0.8, z, '#fff6d0', { l: 0.5, r: 5 }); f.zahl(x, 1.8, z, '+Leben', '#ff9ab0', 1.2); }
    if (art === 'aufstieg') { saeule('#ffd24a', 40); f.zahl(x, 1.7, z, `Stufe ${e.stufe}`, '#ffe98a', 1.5); }
    if (art === 'rausch') saeule(e.farbe, 44); if (art === 'buch') saeule('#b48aff'); if (art === 'trank') saeule('#ff6a7a', 16); if (art === 'heldda') saeule('#8ad0ff', 36); if (art === 'zauber') f.licht.neu(x, 0.8, z, e.farbe, { l: 0.3, r: 1.5 });
    if (art === 'heldtot') { f.staubwolke(x, 0.2, z, '#8a7a5c', 14); saeule('#d8e4ff', 18); }
    if (art === 'gegenschlag' && this.darf(art, 0.15)) f.funken(x, 0.7, z, '#ff4a3a', 4, 1.5, 0.09);
    if (art === 'goldtreffer') f.zahl(x, 0.9, z, `+${e.summe}`, '#ffd84a', 0.5);
    if (art === 'beute') { const d = this.spiel.daten.gegenstaende.dinge[e.id]; f.funken(x, 0.3, z, this.farbeVon(d), 16, 2.2, 0.15); }
    if (art === 'fund') { f.funken(x, 0.3, z, '#fff2b0', 10, 1.6, 0.12); if (e.gold) f.zahl(x, 0.9, z, `+${e.gold}`); }
    if (art === 'stampf') { f.ring(x, z, e.r, '#ffd27a', 0.4); f.staubwolke(x, 0.1, z, '#a89470', 10, 0.35, 2.4); f.funken(x, 0.35, z, '#ffe08a', 8, 2.5, 0.12); }
    if (art === 'heilung') { if (!e.ziele?.length) f.funken(x, 0.4, z, '#6a9a6a', 6, 1, 0.1); else { f.ring(x, z, e.r, '#5aff7a', 0.6); for (const q of e.ziele) { const a = this.wx(q.x), b = this.wz(q.y); for (let i = 0; i <= 5; i++) f.licht.neu(x + (a - x) * i / 5, 0.5 + Math.sin(i / 5 * Math.PI) * 0.35, z + (b - z) * i / 5, '#8affa0', { l: 0.3 + i * 0.05, r: 0.14 }); f.funken(a, 0.6, b, '#5aff7a', 5, 1, 0.13); } } }
    if (art === 'abprall' && this.darf('abprall', 0.12)) { f.ring(x, z, 0.5, '#d8c8b0', 0.22); for (let i = 0; i < 5; i++) f.licht.neu(x, 0.8, z, '#e8dcc8', { v: [(Math.random() - 0.5) * 3, 1.5 + Math.random(), (Math.random() - 0.5) * 3], l: 0.25, r: 0.09 }); }
    if (art === 'faellt') f.staubwolke(x, 0.1, z, '#cfc8b0', 7, 0.25); if (art === 'steht') { f.ring(x, z, 0.6, '#5affc0', 0.5); f.funken(x, 0.3, z, '#5affc0', 12, 2, 0.14); }
    if (art === 'daneben' && this.darf(art, 0.3)) f.zahl(x, 1.3, z, 'daneben', '#cfe0ff', 0.9); if (art === 'abgewehrt') { f.ring(x, z, 0.8, '#6ab8ff', 0.4); f.funken(x, 0.8, z, '#9ad0ff', 12, 2, 0.13); }
    if (art === 'falle' && this.tuerme.get(e.turm)?.modell.harz) { for (let i = 0; i < 7; i++) { const a = i * 0.9, c = Math.cos(a), s = Math.sin(a); f.licht.neu(x + c * 0.3, 0.12, z + s * 0.3, '#ffb84a', { v: [-c * 0.5, 0.7, -s * 0.5], g: 2.4, l: 0.5, r: 0.1 }); } f.splittere(x, 0.1, z, '#d08a2a', 5, 0.045, 1.1, 2.4); } else if (art === 'falle') { f.ring(x, z, 0.5, '#ff7a4a', 0.16); f.splittere(x, 0.1, z, '#8d96a3', 6, 0.05, 2); f.funken(x, 0.2, z, '#ffd0a0', 8, 2.2, 0.11, 0.22); }
    if (art === 'haken') { this.taue.haken(e.von, e.ziel, e.nr); f.funken(x, 0.5, z, '#d8f4ee', 6, 1.8, 0.09); f.splittere(x, 0.45, z, '#c8d0d8', 3, 0.03, 1.4, 1.8); }
    if (art === 'verschmolzen') { saeule('#ffe9a0', 60); f.ring(x, z, 1.6, ELEMENT[e.art], 0.9); f.funken(x, 0.9, z, ELEMENT[e.art], 34, 3.4, 0.2); f.zahl(x, 1.9, z, e.daten.name, '#ffe98a', 1.3); this.wackeln = Math.max(this.wackeln, 0.25); }
    if (art === 'riss') { const zx = this.wx(e.zx), zz = this.wz(e.zy); this.wackeln = Math.max(this.wackeln, 0.3); for (let i = 0; i <= 16; i++) { const q = i / 16, s = (i % 2 - 0.5) * 0.3, a = x + (zx - x) * q + s, b = z + (zz - z) * q + s; f.splitter.zacke(a, b, 0.35 + (i % 3) * 0.14, i % 2 ? '#8a6a44' : '#c08a50', 0.7 + q * 0.3, s); f.licht.neu(a, 0.08, b, '#ff9a3a', { l: 0.7, r: 0.45 }); f.staubwolke(a, 0.1, b, '#8a7454', 2, 0.3, 1); } }
    if (art === 'mal') { f.ring(x, z, 0.9, e.farbe, 0.5); f.ring(x, z, 0.45, '#ffffff', 0.4); for (let i = 0; i < 12; i++) f.licht.neu(x, 1.8 - i * 0.1, z, e.farbe, { v: [0, -1, 0], l: 0.5, r: 0.2 }); }
    if (art === 'zeitriss') { f.ring(x, z, e.r, e.farbe, 0.7); f.ring(x, z, e.r * 0.6, '#ffffff', 0.5); for (let i = 0; i < 40; i++) { const a = i * 0.157, r = e.r * (0.4 + (i % 5) * 0.13); f.licht.neu(x + Math.cos(a) * r, 0.2 + (i % 3) * 0.25, z + Math.sin(a) * r, i % 4 ? e.farbe : '#ffffff', { v: [Math.cos(a) * 2, 0.3, Math.sin(a) * 2], l: 0.6, r: 0.2 }); } }
    if (art === 'ladung') { f.ring(x, z, e.r, e.farbe, 0.8); for (let i = 0; i < 30; i++) { const a = i * 0.42; f.licht.neu(x + Math.cos(a) * e.r, 0.1 + (i % 4) * 0.2, z + Math.sin(a) * e.r, e.farbe, { v: [0, 1.2, 0], l: 0.7, r: 0.17 }); } }
    if (art === 'echo') { f.zahl(x, 1.9, z, 'Echo', '#a0f0ff', 1.1); f.ring(x, z, 1.2, '#a0f0ff', 0.6); }
    if (art === 'rettung') { saeule('#ff8a9a', 60); f.ring(x, z, 2.2, '#ff6a7a', 1); f.zahl(x, 1.9, z, `+${e.summe} Leben`, '#ff9ab0', 1.5); }
    if (art === 'fluchsprung') f.blitz([[x, 0.6, z], [this.wx(e.zx), 0.6, this.wz(e.zy)]], e.farbe);
    if (art === 'ranke' && this.darf(art, 0.08)) { f.ring(x, z, 0.5, '#7fd45a', 0.4); for (let i = 0; i < 5; i++) f.splitter.zacke(x + Math.cos(i * 1.26) * 0.25, z + Math.sin(i * 1.26) * 0.25, 0.42, i % 2 ? '#4f8a3a' : '#7fd45a', 0.7, 0.2); }
    if (art === 'rune') { const r = this.spiel.daten.gegenstaende.runen[e.rune]; f.funken(x, 0.4, z, r.farbe, 18, 2.2, 0.16); f.zahl(x, 1.2, z, r.name, r.farbe, 0.9); }
    if (art === 'kunst') zeigeKunst(this, e); if (art === 'kraft') this.zeigeKraft(e, x, z); if (art === 'bosskraft') this.zeigeBosskraft(e, x, z);
    if (art === 'zweiter' || art === 'gelenkt') { f.ring(x, z, 0.9, '#ffe08a', 0.6); if (art === 'zweiter') saeule('#ffe9a0', 50); }
    if (art === 'stein' || art === 'steinfund') { f.ring(x, z, 0.7, e.farbe, 0.5); f.funken(x, 0.6, z, e.farbe, 14, 2, 0.14); f.licht.neu(x, 0.8, z, e.farbe, { l: 0.4, r: 0.8 }); }
    if (art === 'abpraller' && this.darf(art, 0.06)) { const zx = this.wx(e.zx), zz = this.wz(e.zy); for (let i = 0; i < 7; i++) { const q = i / 6; f.licht.neu(x + (zx - x) * q, 0.5 + Math.sin(q * Math.PI) * 0.25, z + (zz - z) * q, '#ffe6b0', { l: 0.08 + q * 0.12, r: 0.14 }); } }
    if (art === 'falkenstoss') { const vx = this.wx(e.von.x), vz = this.wz(e.von.y); for (let i = 0; i < 14; i++) { const q = i / 13; f.licht.neu(vx + (x - vx) * q, 1 + Math.sin(q * Math.PI) * 1.7 - q * 0.5, vz + (z - vz) * q, i % 3 ? '#ffe07a' : '#ffffff', { l: 0.12 + q * 0.3, r: 0.13 + q * 0.12 }); } f.ring(x, z, 0.6, '#ffe07a', 0.3); f.funken(x, 0.5, z, '#fff0b0', 10, 2.2, 0.13); }
    if (art === 'sternfall') { for (let i = 0; i < 10; i++) f.licht.neu(x, 0.2 + i * 0.3, z, i % 2 ? '#fff0a0' : '#ffffff', { v: [0, -3.5, 0], l: 0.32, r: 0.26 }); f.ring(x, z, 0.6, '#fff0a0', 0.3); f.funken(x, 0.3, z, '#fff6c8', 9, 2, 0.12); }
    if (art === 'leere') { f.ring(x, z, e.r, '#a070ff', 0.6); for (let i = 0; i < 24; i++) { const a = i * 0.8, r = e.r * 0.9; f.licht.neu(x + Math.cos(a) * r, 0.3 + (i % 3) * 0.2, z + Math.sin(a) * r, i % 4 ? '#7a4ae0' : '#e0c8ff', { v: [-Math.cos(a) * 1.8, 0, -Math.sin(a) * 1.8], l: 0.5, r: 0.2 }); } }
    if (art === 'glocke' && this.darf(art, 0.2)) { f.ring(x, z, 0.8, '#ffd86a', 0.35); f.licht.neu(x, 1.3, z, '#ffe9a0', { l: 0.25, r: 0.7 }); }
    if (art === 'relikt') { saeule('#ffd86a', 60); f.ring(x, z, 1.8, '#ffe9a0', 1); f.zahl(x, 1.9, z, 'Relikt', '#ffe98a', 1.5); }
    if (art === 'stadtschild') { f.ring(x, z, 1.3, '#b8e0ff', 0.7); saeule('#b8e0ff', 24); }
    if (art === 'angriff') { f.ring(x, z, 0.75, '#ff5a3a', 0.5); }
    if (art === 'ziel') { f.ring(x, z, 0.5, '#5aff6a', 0.45); }
  }

  /** Bilder der Heldenbauten. Nur bestätigte Wirkungen melden sich hier. */
  zeigeHeldenbau(e, bund) {
    const f = this.effekte, x = this.wx(e.x), z = this.wz(e.y), hoch = (this.tuerme.get(this.spiel.heldenbau.mitArt(e.bau)?.turm)?.modell.hoehe ?? 1.2) * 0.85, c = e.farbe, orte = e.ziele.map((p) => [this.wx(p.x), p.flug || p.daten?.flug ? 1.2 : 0.4, this.wz(p.y)]);
    if (bund) { // an beiden Enden kurz sichtbar: Gebäude und Held antworten gemeinsam
      const h = this.spiel.haupt; f.ring(x, z, 0.8, '#ffe08a', 0.5); f.funken(x, hoch, z, '#ffe08a', 8, 1.6, 0.13); if (h?.lebt) { f.ring(this.wx(h.x), this.wz(h.y), 0.6, c, 0.5); f.funken(this.wx(h.x), 0.9, this.wz(h.y), c, 7, 1.5, 0.12); }
      if (e.flaeche) { f.ring(this.wx(e.flaeche.x), this.wz(e.flaeche.y), e.flaeche.r, c, 0.55); f.funken(this.wx(e.flaeche.x), 0.2, this.wz(e.flaeche.y), c, 16, 2.6, 0.16); }
      if (e.heil) for (let i = 0; i < 14; i++) f.licht.neu(orte[0][0] + (Math.random() - 0.5) * 0.6, 0.2, orte[0][2] + (Math.random() - 0.5) * 0.6, '#8affc8', { v: [0, 1.3, 0], l: 0.8, r: 0.16 });
      if (e.funke || e.blitz) for (const o of orte) f.blitz([[x, hoch, z], o], c); if (e.falke || e.klinge || e.frost || e.knochen || e.fluch || e.gift) for (const [a, b, d] of orte) { f.ring(a, d, 0.55, c, 0.35); f.funken(a, b, d, c, 12, 2.4, 0.15); }
    }
    if (e.warnung) { (this.warnkreise ??= []).push({ x: orte[0][0], z: orte[0][2], r: e.r, l: e.dauer, farbe: c }); return; } if (bund) return;
    if (e.form === 'impuls') { f.ring(x, z, e.r, c, 0.45); for (const [a, b, d] of orte) f.funken(a, b, d, c, 5, 1.6, 0.12); }
    if (e.form === 'strahl') for (const [a, b, d] of orte) { if (e.saeule) this.zeigeEffekt('lichtsaeule', { x: e.ziele[0].x, y: e.ziele[0].y, farbe: c }); else if (e.wucht) { f.ring(a, d, 0.7, c, 0.3); f.splittere(a, 0.1, d, '#6a5c48', 6, 0.05, 2); f.funken(a, b, d, c, 12, 2.4, 0.16); } else { f.blitz([[x, hoch, z], [a, b, d]], c); f.funken(a, b, d, c, 6, 1.8, 0.12); } }
    if (e.form === 'wurf') for (const [a, b, d] of orte) { for (let i = 0; i < 9; i++) { const q = i / 8; f.licht.neu(x + (a - x) * q, hoch + (b - hoch) * q + Math.sin(q * Math.PI) * 0.45, z + (d - z) * q, c, { l: 0.12 + q * 0.22, r: 0.16 + q * 0.08 }); } f.funken(a, b, d, c, 7, 1.8, 0.13); }
    if (e.form === 'flaeche') for (const [a, , d] of orte) { f.ring(a, d, e.r, c, 0.4); if (e.stern) { f.licht.neu(a, 0.5, d, '#ffffff', { l: 0.25, r: 1.8 }); for (let i = 0; i < 9; i++) f.licht.neu(a, 0.3 + i * 0.32, d, i % 2 ? c : '#ffffff', { v: [0, -3, 0], l: 0.3, r: 0.36 }); } f.funken(a, 0.25, d, e.feuer ? '#ff8a2e' : c, e.dornen ? 5 : 12, 2.2, 0.15); }
  }

  effekt(art, e) {
    if (art.startsWith('gross')) { this.grossbild.effekt(art, e); return; }
    if (['wacht', 'eid', 'donnerschuss', 'talent'].includes(art)) { this.wachtbild.effekt(this, art, e); return; } if (e.x === undefined) { if (art !== 'welle') return; } else this.heldEffekt(art, e); antwort(this, art, e);
    const f = this.effekte, x = this.wx(e.x ?? 0), z = this.wz(e.y ?? 0), h = e.daten?.flug ? 1.2 : 0.4;
    if (art === 'ausholen') { if (e.g) this.warnkreise = this.warnkreise?.filter((w) => w.g !== e.g); (this.warnkreise ??= []).push({ x, z, r: e.r, l: e.dauer, m: e.dauer, farbe: '#ff3a1e', g: e.g }); }
    if (art === 'lehre') { this.zeigeLehre(e, x, z); return; }
    if (art === 'umzug') { for (const t of [e.turm, e.alt]) { const m = t && this.tuerme.get(t); if (m) { this.szene.remove(m); if (m.strahl) this.szene.remove(m.strahl); this.tuerme.delete(t); } } f.staubwolke(this.wx(e.von.x), 0.1, this.wz(e.von.y), '#c9b48a', 9); f.staubwolke(x, 0.1, z, '#c9b48a', 9); f.ring(x, z, 0.8, '#8ad0ff', 0.45); }
    if (art === 'ausgewichen') f.zahl(x, 1.5, z, 'Ausgewichen', '#a8f0ff', 0.5);
    if (art === 'heldengabe') { f.ring(x, z, e.r, e.farbe, 0.8); f.ring(x, z, 0.9, '#ffe9a0', 0.6); f.funken(x, 1.1, z, e.farbe, 16, 2.6, 0.15); f.zahl(x, 1.9, z, e.name, '#ffe98a', 1.2); for (let i = 0; i < 12; i++) f.licht.neu(x + Math.cos(i) * 0.35, 0.2, z + Math.sin(i) * 0.35, i % 3 ? e.farbe : '#ffffff', { v: [0, 3, 0], l: 0.6, r: 0.18 }); }
    if (art === 'bau') f.staubwolke(x, 0.1, z, '#c9b48a', 9);
    if (art === 'ausbau') { f.funken(x, 0.9, z, '#ffd24a', 10, 2.2, 0.1); f.ring(x, z, 0.8, '#ffd24a', 0.35); for (let i = 0; i < 5; i++) f.licht.neu(x + Math.cos(i) * 0.4, 0.1, z + Math.sin(i) * 0.4, '#ffcf5a', { v: [0, 2.2 + Math.random(), 0], l: 0.4, r: 0.13 }); }
    if (art === 'verkauf') { f.staubwolke(x, 0.2, z, '#a59a86', 14, 0.35); f.funken(x, 0.4, z, '#ffd24a', 8); }
    if (art === 'schuss') this.schussBeginn(e, x, z);
    if (art === 'tot') {
      if (e.daten.leben || this.darf('goldzahl', 0.12)) f.zahl(x, h + 0.7, z, `+${e.gold}`, '#ffd84a', 0.62); f.funken(x, h, z, e.art === 'riese' ? '#8fe6ff' : '#ff6b4a', e.daten.leben ? 50 : 9, 2, 0.12); f.staubwolke(x, 0.1, z, '#8a7a5c', 5, 0.25);
      const g = this.gegner.get(e); if (g) { this.entfrosche(g); this.gegner.delete(e); this.leichen.push({ g, l: 1.3, y: g.position.y }); g.netze.forEach((m) => { m.material = (g.stoffe ?? this.modelle).stoff; }); }
    }
    if (art === 'turmtreffer' && e.art === 'frost') this.eisbruch(e, x, z);
    if (art === 'leck') { this.wackeln = 0.5; f.funken(x, 0.5, z, '#ff3b1e', 26, 3, 0.18); f.ring(x, z, 1.4, '#ff5a2e', 0.7); }
    if (art === 'welle') { for (const p of this.gelaende.tore) f.ring(p.x, p.z, 1.6, '#b45cff', 0.8); }
  }

  /** Zeichen der Turmlehren, jedes mit eigener Form. Kommt eines sehr oft, zeigt sich nur ein Teil. */
  zeigeLehre(e, x, z) {
    const f = this.effekte; if (!this.darf(`lehre-${e.k}`, this.schnell ? 0.5 : 0.25)) return;
    if (e.k === 'kaeltebruch') { f.splittere(x, 0.5, z, '#c8f4ff', 8, 0.06, 1.8, 1.8); f.ring(x, z, e.r, '#9be8ff', 0.3); }
    if (e.k === 'zuendfunke') { f.funken(x, e.flug ? 1.2 : 0.5, z, '#c8ff5a', 12, 2.4, 0.14, 0.35); f.licht.neu(x, e.flug ? 1.2 : 0.5, z, '#eaffb0', { l: 0.2, r: 0.7 }); }
    if (e.k === 'amboss') { f.funken(x, 0.35, z, '#ffd27a', 7, 3, 0.1, 0.25); f.ring(x, z, e.r, '#fff0c0', 0.18); }
    if (e.k === 'pfeilregen') { for (let i = 0; i < 18; i++) { const w = i * 2.4, r = e.r * Math.sqrt((i + 0.5) / 18); f.licht.neu(x + Math.cos(w) * r, 2.4 + (i % 4) * 0.35, z + Math.sin(w) * r, i % 3 ? '#e8ffc0' : '#b8f07a', { v: [0, -7.5, 0], l: 0.33, r: 0.11 }); } f.ring(x, z, e.r, '#b8f07a', 0.4); }
    if (e.k === 'letztewache') { f.ring(x, z, e.r, '#ffb07a', 0.6); f.ring(x, z, e.r * 0.55, '#ffe0b8', 0.45); }
  }

  /** Am Ziel wächst eine Eiskante hoch und zerfällt. Flieger zerstäuben nur Splitter. */
  eisbruch(e, x, z) {
    const f = this.effekte; if (e.flug) { f.splittere(x, 1.2, z, '#c8f4ff', 5, 0.05, 1.4, 1.4); return; }
    const c = Math.cos(e.winkel), s = Math.sin(e.winkel); for (let i = 0; i < 5; i++) { const q = i - 2; f.splitter.zacke(x - c * 0.16 - s * q * 0.17, z - s * 0.16 + c * q * 0.17, 0.62 - Math.abs(q) * 0.1, i % 2 ? '#8fdcff' : '#d4f6ff', 0.4 + Math.abs(q) * 0.05, q * 0.16); }
  }

  schussBeginn(t, x, z) {
    const art = t.daten.schein ?? t.art, mo = this.tuerme.get(t)?.modell, h = mo?.muendung ?? 1, vor = mo?.vor ?? 0.5, vx = x + Math.cos(t.winkel) * vor, vz = z + Math.sin(t.winkel) * vor, f = this.effekte;
    if (art === 'pfeil') f.licht.neu(vx, h + 0.05, vz, '#fff0c8', { l: 0.09, r: 0.28 });
    if (art === 'kanone') {
      const [cx, cz] = [Math.cos(t.winkel), Math.sin(t.winkel)], hell = this.ruhig ? 0.35 : 1; f.licht.neu(vx, h + 0.12, vz, '#ffe0a0', { l: 0.1, r: 1.1, a: hell }); f.licht.neu(vx + cx * 0.3, h + 0.15, vz + cz * 0.3, '#ff9a3a', { l: 0.14, r: 0.7, a: hell }); (this.scheine ??= []).push({ x: vx + cx * 0.4, z: vz + cz * 0.4, l: 0.2, a: hell });
      f.funken(vx, h + 0.1, vz, '#ffb04a', 6, 1.6, 0.08, 0.3);
      for (let i = 0, n = Math.ceil(7 * f.zierde); i < n; i++) f.staub.neu(vx + cx * i * 0.07, h + 0.12, vz + cz * i * 0.07, i % 2 ? '#b8b2a6' : '#d8d2c6', { v: [cx * (1.1 - i * 0.12) + (Math.random() - 0.5) * 0.4, 0.3 + i * 0.09, cz * (1.1 - i * 0.12) + (Math.random() - 0.5) * 0.4], l: 0.8 + i * 0.13, r: 0.2, wachs: 0.42, a: 0.42 });
    }
    if (art === 'himmel') for (let i = 0, n = Math.ceil(4 * f.zierde); i < n; i++) f.staub.neu(vx - Math.cos(t.winkel) * (0.5 + i * 0.1), h - 0.25, vz - Math.sin(t.winkel) * (0.5 + i * 0.1), i % 2 ? '#d8cfc0' : '#b8aea0', { v: [(Math.random() - 0.5) * 0.5, 0.35, (Math.random() - 0.5) * 0.5], l: 0.7, r: 0.16, wachs: 0.35, a: 0.35 });
    const blitz = { himmel: ['#ffc06a', 0.8], frost: ['#7fdcff', 0.9], gift: ['#a6ff4a', 0.6], saeure: ['#c07aff', 0.7], wacht: ['#a8ffd8', 0.55], harpune: ['#c8fff4', 0.4], seuchenmoerser: ['#b8ff5a', 1], adlerhorst: ['#fff0a0', 0.5], baliste: ['#ffd0a0', 0.6], seelenbrecher: ['#ff9ae8', 0.9], spiegel: ['#ffffff', 0.4] }[art]; if (art === 'spiegel') { const [mx, my, mz] = this.muendung(t), c = Math.cos(t.winkel), s = Math.sin(t.winkel); for (let i = 0; i < 7; i++) { const q = i / 6 - 0.5; f.licht.neu(mx - s * q * 0.5, my + q * 0.6, mz + c * q * 0.5, '#ffffff', { v: [c * 1.6, 0, s * 1.6], l: 0.12 + i * 0.012, r: 0.1 }); } } if (blitz) f.licht.neu(x, h, z, blitz[0], { l: art === 'frost' ? 0.25 : 0.16, r: blitz[1] });
  }

  /** Meisterkraft: erst leuchtet der Turm auf, dann zeigt die Form, was sie bei wem tut. */
  /** Fähigkeit eines großen Bosses: Name über ihm, dazu das passende Bild. */
  zeigeBosskraft(e, x, z) {
    const f = this.effekte, c = e.farbe; f.zahl(x, 2.3, z, e.name, c, 1.5); f.ring(x, z, e.r, c, 0.7); f.funken(x, 0.7, z, c, 22, 3, 0.16);
    if (e.form === 'laehmung') for (const p of e.ziele) f.blitz([[x, 1.5, z], [this.wx(p.x), 1, this.wz(p.y)]], c);
    if (e.form === 'raserei') { this.wackeln = Math.max(this.wackeln, 0.4); f.staubwolke(x, 0.1, z, '#8a7a68', 10); }
    if (e.form === 'nebel') for (let i = 0; i < 30; i++) { const a = i * 2.4, r = e.r * Math.sqrt(i / 30); f.licht.neu(x + Math.cos(a) * r, 0.2 + (i % 4) * 0.2, z + Math.sin(a) * r, i % 3 ? '#8a78d0' : '#e0d0ff', { v: [0, 0.35, 0], l: 1.1, r: 0.34 }); }
  }
  zeigeKraft(e, x, z) {
    const f = this.effekte, c = ELEMENT[e.art] ?? '#ffd24a'; for (let i = 0; i < 12; i++) { const a = i * 0.52; f.licht.neu(x + Math.cos(a) * 0.35, 0.3 + i * 0.1, z + Math.sin(a) * 0.35, c, { v: [0, 1.6, 0], l: 0.5, r: 0.2 }); } f.licht.neu(x, 1.3, z, '#ffffff', { l: 0.2, r: 0.9 });
    if (this.vergroessert && this.darf(`kraft-${e.art}`, 4)) f.zahl(x, 2.5, z, e.name, '#fff2c0', 1.7); if (e.form === 'ring') { f.ring(x, z, e.r, c, 0.6); f.ring(x, z, e.r * 0.6, '#ffffff', 0.4); }
    e.ziele.slice(0, 8).forEach((p, n) => {
      const a = this.wx(p.x), b = this.wz(p.y), h = p.flug ? 1.2 : 0.3;
      if (e.form === 'regen') { for (let i = 0; i < 16; i++) { const w = i * 2.4, r = e.r * Math.sqrt((i + 0.5) / 16); f.licht.neu(a + Math.cos(w) * r, 2.2 + (i % 4) * 0.35, b + Math.sin(w) * r, i % 3 ? c : '#ffffff', { v: [0, -7, 0], l: 0.32, r: 0.13 }); } f.ring(a, b, e.r, c, 0.4); }
      else if (e.form === 'strahl') { for (let i = 0; i < 9; i++) { const q = i / 8; f.licht.neu(x + (a - x) * q, 1.2 + (h - 1.2) * q, z + (b - z) * q, i % 2 ? '#ffffff' : c, { l: 0.12 + q * 0.18, r: 0.2 }); } f.funken(a, h, b, c, 6, 2, 0.13); if (!n) f.ring(a, b, Math.min(1.6, e.r), c, 0.4); }
      else if (e.form === 'saeule') { for (let i = 0; i < 14; i++) f.licht.neu(a + (i % 3 - 1) * 0.06, 0.15 + i * 0.28, b, i % 2 ? '#ffffff' : c, { l: 0.18 + i * 0.012, r: 0.3 }); f.ring(a, b, e.r, c, 0.4); f.funken(a, h, b, c, 10, 3, 0.15); }
      else if (e.form === 'wurf') { f.ring(a, b, e.r, c, 0.5); f.funken(a, 0.3, b, c, 8, 2.4, 0.15); }
      else if (e.form === 'zacken') for (let i = 0; i < 12; i++) { const w = i * 2.4, r = e.r * Math.sqrt((i + 1) / 13); f.splitter.zacke(a + Math.cos(w) * r, b + Math.sin(w) * r, 0.4 + (i % 3) * 0.1, i % 2 ? '#c8ccd4' : '#8a92a0', 0.6); }
      else if (e.eis) { f.splitter.zacke(a, b, 0.5, '#bff0ff', 0.7); f.funken(a, h, b, '#dff8ff', 4, 1.4, 0.12); } else f.funken(a, h, b, c, 5, 1.6, 0.13);
    });
  }
  /** Edelsteine sitzen vorn am Sockel. Alle zusammen sind ein einziger Zeichenauftrag. */
  zeigeSteine(t, m, zeit, arten) {
    const q = this.edel ??= (() => { const n = new T.InstancedMesh(new T.OctahedronGeometry(0.15, 0), new T.MeshLambertMaterial({ flatShading: true, emissive: '#3a3a3a' }), 200); n.frustumCulled = false; n.count = 0; n.setColorAt(0, new T.Color('#fff')); this.szene.add(n); return { n, zahl: 0, o: new T.Object3D(), c: new T.Color() }; })();
    const da = t.steine.filter(Boolean); da.forEach((code, i) => {
      if (q.zahl >= 200) return; const x = m.position.x + (da.length > 1 ? (i ? 0.17 : -0.17) : 0), y = 0.42, z = m.position.z + 0.5, g = +code.at(-1), farbe = arten[code.slice(0, -1)].farbe; q.o.position.set(x, y + grund(x, z), z); q.o.rotation.set(0.15, zeit * 0.9 + t.x + i, 0); const s = (0.8 + g * 0.16) * (m.scale.x || 1); q.o.scale.set(s, s * 1.25, s); q.o.updateMatrix(); q.n.setMatrixAt(q.zahl, q.o.matrix); q.n.setColorAt(q.zahl++, q.c.set(farbe));
      this.hof.setze(x, y, z + 0.05, 0.3 + g * 0.09, 0.3 + g * 0.09, farbe, { kamera: this.kamera, hell: 0.35 + g * 0.1 });
    });
  }

  // ---------- Abgleich mit dem Spielzustand ----------
  gleicheTuerme(spiel, zeit, dt, ui) {
    for (const [t, m] of this.tuerme) if (m.stufe !== t.stufe || m.weg !== t.weg || m.spez !== t.spez || spiel.turmAuf(t.kx, t.ky) !== t) { this.szene.remove(m); this.tuerme.delete(t); if (m.strahl) this.szene.remove(m.strahl); }
    if (this.edel) this.edel.zahl = 0;
    for (const t of spiel.tuerme) {
      let m = this.tuerme.get(t);
      if (!m) { m = this.modelle.turm(t.art, t.stufe, undefined, t.weg, t.spez); m.stufe = t.stufe; m.weg = t.weg; m.spez = t.spez; m.neu = this.neuGebaut ? 1 : 0; m.position.set(this.wx(t.x), 0, this.wz(t.y)); this.szene.add(m); this.tuerme.set(t, m); if (m.kopf) m.kopf.rotation.y = Math.PI / 2 - t.winkel; }
      if (m.neu < 1) {
        const vor = m.bau?.sitzt; m.neu = Math.min(1, m.neu + bauschritt(m, dt)); const b = m.bau = baulage(m.neu, t.stufe, this.ruhig); m.scale.set(b.breit, Math.max(0.001, b.hoch), b.breit); if (b.glanz > 0.02) this.hof.setze(m.position.x, m.modell.hoehe * m.neu, m.position.z, 1.15, 0.5, '#fff0c0', { kamera: this.kamera, hell: b.glanz * 0.9 }); // der Glanz wandert über den neuen Aufbau
        if (b.sitzt && !vor && m.kopf && !t.stufe) this.effekte.staubwolke(m.position.x, 0.08, m.position.z, '#d8c8a0', 4);
      }
      this.kontakt.setze(m.position.x + 0.05, 0.012, m.position.z - 0.02, 1.3, 1.3, '#0a1020', { hell: 1 }); const d = m.modell, farbe = ELEMENT[t.art] ?? t.daten.farbe;
      if (d.glanz) this.hof.setze(m.position.x, d.glanz, m.position.z + (d.vorn ?? 0), 0.85 + Math.min(t.stufe, 5) * 0.08, 0.85 + Math.min(t.stufe, 5) * 0.08, farbe, { kamera: this.kamera, hell: 0.2 + Math.min(t.stufe, 3) * 0.05 + t.rueck * 0.35 + Math.sin(zeit * 2 + t.x * 3) * 0.05 });
      const rand = ui.wahl === t ? this.modelle.turmGewaehlt : this.modelle.turmstoff; if (m.children[0].material !== rand) m.traverse((n) => { if (n.isMesh) n.material = rand; });
      if (d.blubb && Math.random() < dt * 5) this.effekte.licht.neu(m.position.x + (Math.random() - 0.5) * 0.25, d.glanz, m.position.z + d.vorn + (Math.random() - 0.5) * 0.2, d.blubb, { v: [0, 0.5, 0], l: 0.7, r: 0.11 });
      if (m.tuch) { const b = Math.sin(zeit * 1.3 + m.position.x * 0.5) * 0.5 + 0.5; m.tuch.rotation.set(0, -0.5 + b * 0.3 + Math.sin(zeit * 5.2 + t.x) * 0.12, -0.35 + b * 0.3 + Math.sin(zeit * 6.7 + t.y) * 0.05); }
      if (m.kreis) { m.kreis.rotation.y = -zeit * 0.5 + t.y; m.kreis.position.y = d.hoehe * 0.4 + 0.1 + Math.sin(zeit * 1.1 + t.y) * 0.04; } if (m.stern) { m.stern.rotation.y = zeit * 0.8; m.stern.position.y = d.hoehe + 0.75 + Math.sin(zeit * 1.7 + t.x) * 0.05; }
      if (m.krone) { m.krone.rotation.y = zeit * 0.7 + t.x; m.krone.position.y = d.hoehe * 0.62 + Math.sin(zeit * 1.6 + t.x) * 0.05; } if (m.juwel) { m.juwel.rotation.y = -zeit * 1.2; m.juwel.position.y = d.juwelhoch + Math.sin(zeit * 2 + t.y) * 0.05; this.runen.setze(m.position.x, 0.03, m.position.z, 1.02, 1.02, farbe, { hell: 0.3, dreh: zeit * 0.4 }); this.hof.setze(m.position.x, m.juwel.position.y, m.position.z, 0.7, 0.7, farbe, { kamera: this.kamera, hell: 0.2 + 0.5 * kraftladung(spiel, t) }); }
      if (t.bund) { const n = Math.min(8, t.bund.length), h = d.hoehe * 0.78; for (let i = 0; i < n; i++) { const a = zeit * 0.9 + i / n * Math.PI * 2; this.hof.setze(m.position.x + Math.cos(a) * 0.56, h + Math.sin(zeit * 1.6 + i * 2) * 0.09, m.position.z + Math.sin(a) * 0.56, 0.34, 0.34, ELEMENT[t.bund[i]] ?? farbe, { kamera: this.kamera, hell: 0.95 }); } for (let i = 0; i < t.sterne; i++) this.runen.setze(m.position.x, 0.03 + i * 0.004, m.position.z, 1.1 + i * 0.16, 1.1 + i * 0.16, '#ffd45a', { hell: 0.45, dreh: zeit * (i % 2 ? -0.5 : 0.5) }); } // jedes Licht ist ein Turm, der darin steckt
      if (t.edel !== LEER) this.zeigeSteine(t, m, zeit, spiel.daten.edelsteine.arten);
      const bau = t.daten.held ? spiel.heldenbau.von(t) : null, bereit = bau ? (t.daten.abkling ? Math.min(1, Math.max(0, 1 - bau.warte / t.daten.abkling)) : 1) : t.daten.takt ? Math.min(1, Math.max(0, 1 - t.warte * t.daten.takt)) : 1;
      if (d.werke.length) { const l = this.lage ??= {}; l.zeit = zeit + t.x; l.lade = bereit; l.rueck = t.rueck; l.salve = t.salve ?? 9; l.voll = bau ? (spiel.zustand === 'welle' ? bau.fuellung : 0.5) : 1; l.ruhig = this.ruhig; if (t.wachen) l.wach = m.wach = (m.wach ?? 0) + ((t.wachen.some((w) => w.ziel) ? 1 : 0) - (m.wach ?? 0)) * Math.min(1, dt * 7); else l.wach = 0; if ((t.daten.schein ?? t.art) === 'harpune') { const a = this.taue.stand(t); l.seil = a.laenge; l.halt = m.halt = (m.halt ?? 0) + (a.halt - (m.halt ?? 0)) * Math.min(1, dt * 18); } if (t.strahlBis !== undefined) l.strahl = m.brennt = (m.brennt ?? 0) + ((t.strahlBis > spiel.zeit && t.strahlZiel && !t.strahlZiel.weg ? 1 : 0) - (m.brennt ?? 0)) * Math.min(1, dt * 12); else l.strahl = 0; for (let i = 0; i < m.werke.length; i++) WERK[d.werke[i].art](m.werke[i], d.werke[i], l); }
      if (t.strahlZiel || m.strahl) this.zeigeStrahl(spiel, t, m, zeit, dt);
      if (bau) this.zeigeLadung(spiel, t, m, zeit, farbe);
      if (d.schlote && Math.random() < dt * 6) { const a = Math.floor(Math.random() * d.schlote) / d.schlote * Math.PI * 2 + 0.3; this.effekte.staub.neu(m.position.x + Math.cos(a) * 0.5, d.hoehe * 0.88, m.position.z + Math.sin(a) * 0.5, '#8ad84a', { v: [0, 0.45, 0], l: 1.1, r: 0.12, wachs: 0.22, a: 0.35 }); }
      if (!m.kopf) continue; this.zeigeKopf(spiel, t, m, d, zeit, dt, bereit); if (m.neu < 1) { m.kopf.position.y += m.bau.kopf; }
    }
    if (this.edel) { const { n, zahl } = this.edel; n.count = zahl; n.visible = zahl > 0; if (zahl) n.instanceMatrix.needsUpdate = n.instanceColor.needsUpdate = true; }
  }

  /** Der bewegliche Teil eines Turms: zielen, schießen, stampfen, schweben. */
  zeigeKopf(spiel, t, m, d, zeit, dt, bereit) {
    if (m.lahm && !(t.lahmBis > spiel.zeit)) { this.effekte.ring(m.position.x, m.position.z, 0.7, '#ffe9a0', 0.4); this.effekte.funken(m.position.x, 0.9, m.position.z, '#ffe08a', 10, 1.8, 0.12); } m.lahm = t.lahmBis > spiel.zeit; // wieder frei
    if (t.lahmBis > spiel.zeit && Math.random() < dt * 22) this.effekte.licht.neu(m.position.x + (Math.random() - 0.5) * 0.7, 0.4 + Math.random() * 1.1, m.position.z + (Math.random() - 0.5) * 0.6, Math.random() < 0.4 ? '#ffffff' : '#8ad8ff', { v: [0, 0.3, 0], l: 0.22, r: 0.2 });
    if (d.falle) { m.kopf.position.y = t.rueck > 0 ? -0.24 + Math.min(1, t.rueck * 2.2) * 0.3 : -0.24 + (t.warte <= 0 ? 0.04 : 0); m.kopf.visible = m.kopf.position.y > -0.23; return; } if (d.wirbelt) { m.kopf.position.y = d.kopf; m.kopf.rotation.z = -zeit * (1.2 + t.rueck * 9); m.kopf.scale.setScalar(bereitTor(t) * (1 + t.rueck * 0.3)); return; }
    if (m.modell.stampft) { m.kopf.position.y = m.modell.kopf + (t.rueck > 0.55 ? -(d.tief ?? 0.24) * (1 - (1 - t.rueck) / 0.45) : 0.12 * Math.sin(Math.min(1, 1 - t.rueck) * Math.PI)); return; }
    if (d.steht) { m.kopf.position.y = d.kopf + Math.sin(zeit * 1.5 + t.x) * 0.015; return; }
    if (m.modell.schwebt) { m.kopf.rotation.y = zeit * 0.9; m.kopf.position.y = m.modell.kopf + Math.sin(zeit * 2 + t.x) * 0.04 + t.rueck * 0.08; if (Math.random() < dt * 3) this.effekte.licht.neu(m.position.x + (Math.random() - 0.5) * 0.5, m.modell.kopf + Math.random() * 0.4, m.position.z + (Math.random() - 0.5) * 0.5, m.modell.funken, { v: [0, m.modell.sinkt ? -0.25 : 0.5, 0], l: 0.9, r: 0.08 }); }
    else { const l = richte(m, t.daten.schein ?? t.art, t, { zeit, dt, ruhig: this.ruhig });
      const lade = Math.min(1, Math.max(0, 1 - t.warte * t.daten.takt)); // 0 gleich nach dem Schuss, 1 schussbereit
      if (m.sehne) { const zug = lade * lade * (3 - 2 * lade), schwirr = lade < 0.2 ? Math.sin(zeit * 90) * 0.03 * (1 - lade * 5) : 0; m.sehne.scale.z = 0.07 + 0.27 * zug + schwirr; m.bolzen.visible = lade > 0.3; m.bolzen.position.z = 0.24 * (1 - zug); }
      const c = Math.cos(l.w), q = Math.sin(l.w); m.kopf.rotation.set(-l.nick, l.w, 0, 'YXZ'); m.kopf.position.set(-q * l.zurueck, d.kopf, -c * l.zurueck); m.rotation.set(-c * l.beb, 0, q * l.beb); }
  }

  /** Dauerstrahl der Linse: wird dicker und heller, je länger er auf demselben Ziel liegt. */
  zeigeStrahl(spiel, t, m, zeit, dt) {
    const an = t.strahlBis > spiel.zeit && t.strahlZiel && !t.strahlZiel.weg; if (!an) { if (m.strahl) { m.nachbild = (m.nachbild ?? 0) - dt; m.strahl.visible = m.nachbild > 0; for (const n of m.strahl.children) n.material.opacity = n.stark * Math.max(0, m.nachbild / 0.35) * 0.45; } return; }
    if (!m.strahl) { this.strahlrohr ??= new T.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5); m.strahl = new T.Group(); for (const [c, o, r] of [['#ffb43a', 0.3, 0.05], ['#ffe9a0', 0.75, 0.022], ['#ffffff', 1, 0.009]]) { const n = new T.Mesh(this.strahlrohr, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); n.breit = r; n.stark = o; m.strahl.add(n); } this.szene.add(m.strahl); }
    const g = t.strahlZiel, art = m.modell.strahlart, stark = (t.vorbild?.glut ?? t.glut ?? 1) / 3.5, [vx, vy, vz] = this.muendung(t), hoch = (this.gegner.get(g)?.modell.hoehe ?? 0.9) * (GROESSE[g.art] ?? 1) * 0.5, zx = this.wx(g.x), zz = this.wz(g.y), zy = g.daten.flug ? 1.2 : Math.min(0.8, hoch), ab = 0.16 / Math.max(0.2, Math.hypot(vx - zx, vz - zz)), x = zx + (vx - zx) * ab, y = zy, z = zz + (vz - zz) * ab; // der Brennpunkt sitzt auf der zugewandten Oberfläche
    const oben = vy + grund(m.position.x, m.position.z), ziely = y + grund(x, z); m.strahl.visible = true; m.strahl.hub = 0; m.strahl.position.set(vx, oben, vz); m.strahl.lookAt(x, ziely, z); const l = m.strahl.position.distanceTo(this.v.set(x, ziely, z)), schmal = art === 'nadel' ? 0.55 : 1; m.strahl.children.forEach((n, i) => { const r = n.breit * (0.55 + stark * 1.1) * (i < 2 ? schmal : 1) * (1 + Math.sin(zeit * 23) * 0.05); n.scale.set(r, r, l); n.material.opacity = n.stark; });
    this.hof.setze(x, y, z, 0.3 + stark * 0.45, 0.3 + stark * 0.45, '#ffe08a', { kamera: this.kamera, hell: 0.5 + stark * 0.6 }); this.hof.setze(x, y, z, 0.13 + stark * 0.08, 0.13 + stark * 0.08, '#ffffff', { kamera: this.kamera, hell: 1 }); if (Math.random() < dt * (8 + stark * 18)) this.effekte.funken(x, y, z, '#ffe9a0', 1, 1.4, 0.07, 0.22);
    if (art === 'rest') { m.nachbild = 0.35; if (Math.random() < dt * 14) this.effekte.licht.neu(x, y, z, '#ffb04a', { l: 0.7, r: 0.22 }); } // Strahlrest: das Nachbild bleibt kurz stehen
  }

  /** Dornen, Anker und Wurzeln wirken an einer Stelle des Wegs. Die ist immer zu sehen, auch wenn der Weg sich ändert. */
  zeigeWegstueck(spiel, zeit) {
    this.stellen ??= new Map(); for (const [art, m] of this.stellen) if (!spiel.heldenbau.mitArt(art)) { this.szene.remove(m); this.stellen.delete(art); }
    for (const bau of spiel.heldenbau.stehende) if (['dornenspalier', 'grabanker', 'wurzelherz'].includes(bau.turm.art)) this.zeigeStelle(spiel, bau, zeit);
  }
  zeigeStelle(spiel, bau, zeit) {
    const t = bau.turm, art = t.art, ort = bau.wegstueck(), m = this.stellen.get(art) ?? this.modelle.wegzeichen(art); this.stellen.set(art, m); m.visible = !!ort; if (!ort) return;
    if (!m.parent) this.szene.add(m); const leer = art === 'dornenspalier' && spiel.zustand === 'welle' && bau.ladung <= 0; m.scale.y = leer ? 0.25 : 1; m.position.set(this.wx(ort.x), 0, this.wz(ort.y));
    const da = ([x, y]) => x + 0.5 === ort.x && y + 0.5 === ort.y, F = spiel.feld, w = (F.routen && F.routen.map((r) => F.routenweg(r)).find((l) => l.some(da))) || F.weg(), i = w.findIndex(da), a = w[Math.max(0, i - 1)], b = w[Math.min(w.length - 1, i + 1)]; m.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); this.runen.setze(this.wx(ort.x), 0.04, this.wz(ort.y), 1.1, 1.1, t.daten.farbe, { hell: leer ? 0.2 : 0.55, dreh: zeit * 0.3 });
  }

  /** Ring für die nächste Ladung eines Heldenbaus. Ein Zeichen darüber sagt, dass sein Held gerade fehlt. */
  zeigeLadung(spiel, t, m, zeit, farbe) {
    const bau = spiel.heldenbau.von(t), x = m.position.x, z = m.position.z, voll = spiel.zustand === 'welle' ? bau.fuellung : 0; let l = (this.ladungen ??= new Map()).get(t); if (!l) { l = new T.Mesh(new T.RingGeometry(0.56, 0.63, 48, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); l.rotation.x = -Math.PI / 2; l.position.y = 0.05; l.renderOrder = 4; this.szene.add(l); this.ladungen.set(t, l); } if (!this.wartet) { this.wartet = new Flecken(this.szene, heldzeichen(), { ebene: 13, max: 4 }); this.wartet.m.material.depthTest = false; }
    l.position.x = x; l.position.z = z; l.material.color.set(farbe); const teile = Math.round(voll * 48); l.geometry.setDrawRange(0, teile * 6);
    if (spiel.zustand === 'welle' && !bau.ahne && !bau.heldNah && spiel.haupt) this.wartet.setze(x + 0.34, m.modell.hoehe + 0.25 + Math.sin(zeit * 2) * 0.04, z, 0.42, 0.42, '#ffffff', { kamera: this.kamera, hell: 1 });
  }

  /** Ein Boss kommt mit Staub und zwei Ringen aus dem Tor. Die Kamera bleibt, wo sie ist. */
  erscheine(e, x, z) { const f = this.effekte, c = e.daten.koennen?.farbe ?? '#ffb06a'; f.ring(x, z, 1.7, c, 0.8); f.ring(x, z, 1.1, '#ffffff', 0.5); f.staubwolke(x, 0.1, z, '#8a7a68', 10, 0.4, 1.4); f.funken(x, 0.8, z, c, 18, 2.6, 0.15); }

  gleicheGegner(spiel, zeit, dt) {
    const aktiv = new Set(spiel.gegner.aktiv); bodenzeichen(this, spiel, zeit);
    for (const [e, g] of this.gegner) if (!aktiv.has(e) || g.nr !== e.nr) { this.gegner.delete(e); this.lege(g); }
    for (const e of spiel.gegner.aktiv) {
      let g = this.gegner.get(e); const x = this.wx(e.x), z = this.wz(e.y);
      if (!g) { g = this.frei[e.art]?.pop() ?? this.modelle.gegner(e.art); g.visible = true; g.innen.rotation.set(0, 0, 0); g.innen.position.y = 0; g.kipp = 0; if (g.schild) g.schild.visible = false; g.schritt = e.phase; g.position.set(x, 0, z); g.rotation.y = Math.PI / 2 - e.winkel; this.szene.add(g); this.gegner.set(e, g); g.nr = e.nr; g.auf = 0; g.ruck = 0; g.gesehen = undefined; g.offen = 0; if (g.fein) frisch(g); if (e.daten.leben) this.erscheine(e, x, z); }
      g.auf = Math.min(1, g.auf + dt * (e.daten.leben ? 1.6 : 4)); const s = GROESSE[e.art] * (e.elite ? spiel.daten.wellen.anfuehrer.gross : 1) * (0.3 + 0.7 * g.auf); if (e.treffer > 0.1 && !(g.ruck > 0.3)) g.ruck = Math.max(g.ruck ?? 0, 0.35); g.ruck = Math.max(0, (g.ruck ?? 0) - dt * 5); { const q = this.ruhig ? 0 : g.ruck * (e.daten.leben ? 0.6 : 1); g.scale.set(s * (1 + q * 0.13), s * (1 - q * 0.17), s * (1 + q * 0.13)); }
      const weg = Math.hypot(x - g.position.x, z - g.position.z), dreh = g.rotation.y; g.schritt += weg * (e.daten.leben ? 5 : e.art === 'ratte' ? 15 : 9); g.position.set(x, 0, z); g.rotation.y = drehe(g.rotation.y, Math.PI / 2 - e.winkel, dt * 10);
      if (g.fein) bewege(g, { zeit, dt, weg: weg < 1 ? weg : 0, kurve: dt > 0 ? (g.rotation.y - dreh) / dt : 0, e, spiel }); else this.animiere(g, zeit, e.daten.flug, dt); this.sonderteile(e, g, dt);
      const liegt = e.liegt > 0; g.kipp = (g.kipp ?? 0) + ((liegt ? 1 : 0) - (g.kipp ?? 0)) * Math.min(1, dt * 8); if (!g.modell.zerfaellt) g.innen.rotation.x = -g.kipp * 1.45; else this.zerfall(g, g.kipp, x, z, liegt ? e.liegt / e.daten.liegedauer : 0);
      this.merkmale(e, g, x, z, zeit, spiel); if (g.fein && (!e.daten.unsichtbar || spiel.zielbar(e))) zeichen(this, e, g, { spiel, x, z, zeit, dt }); this.zeigeFrosch(e, g, zeit, spiel); gebannt(this, e, g, x, z, zeit, dt, spiel);
      if (liegt && Math.random() < dt * 6) this.effekte.licht.neu(x + (Math.random() - 0.5) * 0.5, 0.1, z + (Math.random() - 0.5) * 0.4, '#5affc0', { v: [0, 0.6, 0], l: 0.6, r: 0.12 });
      const schild = spiel.geschuetzt(e); if (schild || g.schild) { if (!g.schild) { g.schild = new T.Mesh(this.schildform ??= new T.IcosahedronGeometry(0.62, 2), this.schildstoff ??= new T.MeshBasicMaterial({ color: '#7af0ff', transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false })); g.schild.position.y = 0.55; g.add(g.schild); } g.schild.visible = schild; }
      const verhuellt = spiel.verhuellt(e), S = g.stoffe ?? this.modelle, stoff = verhuellt && !spiel.zielbar(e) ? S.verborgen : blitzt(e, g, zeit, this.effekte) ? S.blitz : e.bremszeit > 0 || e.betaeubt > 0 ? S.eisig : e.giftzeit > 0 ? S.giftig : verhuellt ? (S.umriss && e.daten.unsichtbar && zeit - (g.gesehen ?? zeit) < 0.35 ? S.umriss : S.enttarnt) : S.stoff; if (g.rumpf.material !== stoff) g.netze.forEach((m) => { m.material = stoff; });
      if (e.bremszeit > 0 && Math.random() < dt * 5) this.effekte.licht.neu(x + (Math.random() - 0.5) * 0.4, 0.1, z + (Math.random() - 0.5) * 0.4, '#9be8ff', { v: [0, 0.4, 0], l: 0.6, r: 0.09 });
      if (e.betaeubt > 0 && Math.random() < dt * 16) { const a = zeit * 7; this.effekte.licht.neu(x + Math.cos(a) * 0.22, g.modell.hoehe * GROESSE[e.art] + (g.modell.flug ?? 0) + 0.05, z + Math.sin(a) * 0.22, '#ffe45a', { l: 0.3, r: 0.13 }); }
      if (e.giftzeit > 0 && Math.random() < dt * 7) this.effekte.licht.neu(x + (Math.random() - 0.5) * 0.3, 0.3, z, '#8fff3a', { v: [0, 0.6, 0], l: 0.5, r: 0.12 });
      if (e.lp < e.maxLp) { const s = this.schildFuer(e, g, x, (g.modell.hoehe * GROESSE[e.art] * (e.elite ? spiel.daten.wellen.anfuehrer.gross : 1)) + (g.modell.flug ?? 0) + 0.16, z); s.balken = true; s.breit = e.daten.leben ? 1.2 : 0.58; s.anteil = Math.max(0, e.lp / e.maxLp); }
    }
  }

  /** Sammelt, was über einem Gegner oder Helden steht. Gemalt wird es erst in `maleSchilder`, wenn alle bekannt sind. */
  schildFuer(e, g, x, y, z) {
    if (g.schildlauf === this.schildlauf) return g.schildzettel; const s = g.schildzettel ??= { merk: {} }; if (g.schildnr !== e.nr) { g.schildnr = e.nr; s.merk = {}; } g.schildlauf = this.schildlauf;
    Object.assign(s, { e, x, y, z, nr: e.nr ?? 0, balken: false, breit: 0, anteil: 1, seite: 0, zeichen: null, mass: 0, elite: false, auge: 0, held: null, rang: e.daten.leben ? 3 : e.elite ? 2 : 1 }); this.schilder.push(s); return s;
  }
  /** Balken und Schilde aller Gegner und Helden: erst verteilen, dann malen. Im Pulk rücken sie auseinander, was keinen Platz findet, bleibt weg. */
  maleSchilder(zeit) {
    const b = this.effekte.blick, k = { kamera: this.kamera }, l = this.schilder; b.stelle(this.kamera, this.masse[1]);
    for (const s of l) {
      const [u, v, d] = b.ort(s.x, s.y + grund(s.x, s.z), s.z), w = s.breit / 2 + 0.03, dick = s.held ? 0.075 : s.rang === 3 ? 0.085 : 0.06, bild = s.zeichen ? s.mass / 2 : 0;
      s.u = u; s.v = v; s.links = Math.max(s.balken ? w : 0, bild && s.seite + bild, s.elite || s.auge ? 0.17 : 0) / d; s.rechts = Math.max(s.balken ? w : 0, bild - s.seite, s.elite || s.auge ? 0.17 : 0) / d; s.unten = Math.max(s.held ? 0.18 : dick, bild && bild - 0.04) / d; s.oben = Math.max(dick, bild && bild + 0.04, s.elite ? 0.45 : 0, s.auge ? 0.4 : 0) / d; s.reihe = Math.min(0.34 / d, Math.max(0.14 / d, (s.unten + s.oben) * 1.12));
    }
    this.effekte.feste = ordneBalken(l, zeit);
    for (const s of l) {
      if (!s.zeigt) continue; const y = s.y + s.stufe * s.reihe * b.ort(s.x, s.y, s.z)[2] / Math.max(0.3, b.m[5]), { x, z, held: h } = s; // b.m[5]: so viel von einer Höhe im Feld kommt im Bild an
      if (h) { const rand = h.gelenkt ? '#d9a53a' : '#4a5a70'; this.effekte.leben(x, y, z, 0.8, h.lp, this.kamera, { dick: 1.5, rand }); this.effekte.leben(x, y - 0.11, z + 0.01, 0.8, h.mana, this.kamera, { dick: 0.8, rand, farbe: '#3f8cff' }); continue; }
      if (s.balken) this.effekte.leben(x, y, z, s.breit, s.anteil, this.kamera, { dick: s.rang === 3 ? 1.7 : 1, rand: s.rang > 1 ? '#7a4a12' : undefined });
      if (s.zeichen) s.zeichen.setze(x - s.seite, y + 0.04, z, s.mass, s.mass, '#fff', k); if (s.elite) this.rang.setze(x, y + 0.28, z, 0.34, 0.34, '#fff', k); if (s.auge) this.augen.setze(x + 0.02, y + (s.elite ? 0.54 : 0.26), z, s.auge, s.auge, '#fff', k);
    }
    this.schilder = []; this.schildlauf = (this.schildlauf ?? 0) + 1;
  }

  /** Solange ein Gegner verwandelt ist, hüpft an seiner Stelle ein Frosch. */
  zeigeFrosch(e, g, zeit, spiel) {
    const an = e.froschBis > spiel.zeit; if (!an) { this.entfrosche(g); return; }
    const q = g.frosch ??= this.frei.frosch?.pop() ?? this.modelle.gegner('frosch'); if (q.parent !== this.szene) this.szene.add(q); q.visible = true; g.innen.visible = false;
    q.position.copy(g.position); q.rotation.y = g.rotation.y; q.schritt = g.schritt; q.scale.setScalar(e.elite ? 1.5 : 1.25); this.animiere(q, zeit, false);
  }

  /** Teile, die nur in einem bestimmten Zustand zu sehen sind: aufgeklappte Platte, Risse, Schmuck des Anführers. */
  sonderteile(e, g, dt) {
    for (const { m, bewegung } of g.glieder) {
      if (bewegung === 'elite') m.visible = !!e.elite; else if (bewegung === 'bruch') m.visible = e.bruch > 0; else if (bewegung === 'risse') m.visible = e.lp < e.maxLp * 0.4;
      else if (bewegung === 'klappe') { g.offen = (g.offen ?? 0) + ((e.bruch > 0 ? 1 : 0) - (g.offen ?? 0)) * Math.min(1, dt * 9); m.rotation.set(0, g.offen * (1.9 + Math.sin(g.schritt * 2) * 0.15), -g.offen * 0.25); }
    }
  }

  /** Das Skelett fällt auseinander. Ein Ring am Boden zieht sich zu, bis es wieder aufsteht. */
  zerfall(g, k, x, z, rest) {
    if (g.fein) { g.innen.rotation.x = 0; zerfalle(g, k); if (rest > 0) { const q = 1 - rest, w = q * 9; this.runen.setze(x, 0.05, z, 0.35 + rest * 0.8, 0.35 + rest * 0.8, '#5affc0', { hell: 0.6 }); this.hof.setze(x + Math.cos(w) * 0.5 * rest, 0.14 + q * 0.12, z + Math.sin(w) * 0.5 * rest, 0.3 + q * 0.25, 0.3 + q * 0.25, '#8affd8', { hell: 0.9 + q * 0.6 }); } return; } // der Lichtpunkt wandert bis zum Aufstehen zum Schädel
    g.innen.rotation.x = 0; g.rumpf.rotation.x = -k * 1.5; g.rumpf.position.set(0, k * 0.1, k * 0.3); if (k > 0.02) { g.innen.position.y *= 1 - k; g.innen.rotation.z *= 1 - k; }
    g.glieder.forEach(({ m, ort, bewegung }, i) => { if (bewegung === 'elite') { m.rotation.x = -k * 1.5; m.position.set(ort[0], ort[1] * (1 - k) + k * 0.12, ort[2] - k * 0.6); return; } const a = i * 1.9 + 0.6; m.position.set(ort[0] + Math.cos(a) * 0.42 * k, ort[1] * (1 - k) + 0.05 * k, ort[2] + Math.sin(a) * 0.42 * k); if (k > 0.02) m.rotation.set(m.rotation.x * (1 - k) + k * 1.5, k * a, 0); else m.rotation.y = m.rotation.z = 0; });
    if (rest > 0) { this.runen.setze(x, 0.06, z, 0.35 + rest * 1.15, 0.35 + rest * 1.15, '#5affc0', { hell: 1.1 }); }
  }

  /** Macht Eigenschaften und Zustände am Modell sichtbar. */
  merkmale(e, g, x, z, zeit, spiel) {
    const d = e.daten, s = GROESSE[e.art] * (e.elite ? spiel.daten.wellen.anfuehrer.gross : 1), flug = g.modell.flug ?? 0, breit = d.gross * (d.leben ? 3.4 : 2.9), oben = g.modell.hoehe * s + flug + 0.2, k = { kamera: this.kamera }, verborgen = d.unsichtbar && !spiel.zielbar(e);
    if (verborgen) { g.gesehen = undefined; return; }
    this.kontakt.setze(x + flug * 0.6, 0.02, z - flug * 0.3, breit, breit * 0.85, '#060a16', { hell: 1 });
    if (d.beute === 'swarm_or_fast_creep' && (!g.fein || d.tempo >= 1.8) && !(e.liegt > 0)) { const w = Math.PI / 2 - e.winkel, l = 0.5 + Math.sin(zeit * 20 + g.id) * 0.1; this.wind.setze(x - Math.cos(e.winkel) * 0.5, 0.3, z - Math.sin(e.winkel) * 0.5, l + 0.2, 0.34, '#dff4ff', { dreh: w - Math.PI / 2, hell: 0.55 }); }
    if (e.bremszeit > 0) this.hof.setze(x, 0.06, z, 1, 1, '#5fd0ff', { hell: 0.55 }); else if (e.giftzeit > 0) this.hof.setze(x, 0.06, z, 0.9, 0.9, '#6adf1e', { hell: 0.4 });
    if (e.betaeubt > 0) for (let i = 0; i < 3; i++) { const a = zeit * 5 + i * 2.09; this.hof.setze(x + Math.cos(a) * 0.24, oben - 0.12, z + Math.sin(a) * 0.24, 0.2, 0.2, '#ffe04a', { ...k, hell: 0.95 }); } // kreisende Sterne
    const seite = e.lp < e.maxLp || e.elite ? (d.leben ? 0.6 : 0.29) + 0.13 : 0;
    const zettel = () => { const s = this.schildFuer(e, g, x, oben - 0.04, z); s.seite = seite; return s; }, bild = (f, mass) => { const s = zettel(); s.zeichen = f; s.mass = mass; };
    if (e.bruch > 0) bild(this.panzerbruch, 0.27); else if (d.wert >= 3 && !(d.schildAlle && e.bannBis >= spiel.zeit)) bild(this.panzer, 0.25);
    if (e.elite) zettel().elite = true;
    if (d.unsichtbar) { g.gesehen ??= zeit; const t = zeit - g.gesehen, w = 0.3 + Math.max(0, 0.35 - t) * 0.8; zettel().auge = w; }
    if (d.schildAlle && !(e.liegt > 0)) { const t = (spiel.zeit - e.geburt) % d.schildAlle, bis = d.schildAlle - d.schildDauer - t;
      if (e.bannBis >= spiel.zeit) bild(this.schildrest, 0.32);
      else if (bis < 2.2) { const q = bis > 0 ? 1 - bis / 2.2 : 1, r = 0.95 - q * 0.4; for (let i = 0; i < 6; i++) { const a = i * PI2 / 6 + zeit * (0.6 + q * 2.2); this.zeichenrunen.setze(x + Math.cos(a) * r, 0.25 + q * 0.4 + Math.sin(i * 2) * 0.05, z + Math.sin(a) * r, 0.2 + q * 0.12, 0.2 + q * 0.12, '#7af0ff', { ...k, hell: 0.25 + q }); } } }
    if (e.giftzeit > 0 && zeit - (g.giftzahl ?? -9) > 1) { g.giftzahl = zeit; if (this.darf('zahl-gift', 0.15)) this.effekte.zahl(x + 0.2, oben, z, `${rund2(e.gift)}`, '#8fff3a', 0.55); }
  }

  /** Farbe der Seltenheit genau wie im Katalog. */
  farbeVon(ding) { return ding ? this.spiel.daten.gegenstaende.seltenheit[ding.seltenheit].farbe : '#ffd24a'; }

  /** Gang je Art: trippeln, springen, stapfen, schleichen. Die Stelle auf dem Weg ändert sich dadurch nicht. */
  animiere(g, zeit, flug) {
    const p = g.schritt, gang = g.modell.gang, i = g.innen, hub = Math.abs(Math.sin(p));
    if (flug) i.position.y = g.modell.flug + Math.sin(zeit * (g.art === 'lindwurm' ? 1.4 : 3) + g.id) * 0.07;
    else if (gang === 'springt') { const q = p * 0.55; i.position.y = Math.max(0, Math.sin(q)) * 0.2; i.rotation.set(-Math.cos(q) * 0.22, 0, 0); }
    else if (gang === 'trippelt') { i.position.y = hub * 0.015; i.rotation.set(0, Math.sin(p * 0.5) * 0.14, 0); }
    else if (gang === 'stapft') { i.position.y = hub ** 3 * 0.05; i.rotation.set(0.04, Math.sin(p) * 0.1, Math.sin(p) * 0.09); }
    else if (gang === 'schief') { i.position.y = Math.max(0, Math.sin(p)) * 0.06; i.rotation.set(0.08, 0.18, Math.sin(p) * 0.08 - 0.09); }
    else if (gang === 'schleicht') { i.position.y = -0.03; i.rotation.set(0.24, 0, Math.sin(p) * 0.03); }
    else { i.position.y = hub * 0.04; i.rotation.z = Math.sin(p) * 0.05; }
    const takt = g.art === 'lindwurm' ? 4.2 : 13, schlag = Math.sin(zeit * takt + g.id);
    for (const { m, bewegung, phase } of g.glieder) {
      if (bewegung === 'bein') m.rotation.x = Math.sin(p + phase) * (gang === 'stapft' ? 0.55 : 0.75); else if (bewegung === 'sprung') m.rotation.x = Math.sin(p * 0.55 + phase) * 0.95; else if (bewegung === 'arm') m.rotation.x = Math.sin(p + phase) * 0.55 - 0.25; else if (bewegung === 'halten') m.rotation.x = -0.35 + Math.sin(p) * 0.08;
      else if (bewegung === 'schleift') m.rotation.x = -0.15 + Math.max(0, Math.sin(p)) * 0.35; else if (bewegung === 'schwanz') m.rotation.set(gang === 'trippelt' ? 0 : 0.35, Math.sin(p * 0.7) * 0.4, 0);
      else if (bewegung === 'fluegelL' || bewegung === 'fluegelR') m.rotation.z = (bewegung === 'fluegelL' ? -1 : 1) * (g.art === 'lindwurm' ? (schlag > 0 ? schlag * 0.8 : schlag * 0.45) + 0.12 : schlag * 0.65 + 0.15);
    }
  }

  /** Haltung des Helden: Er atmet, sieht sich um, der Umhang weht beim Laufen nach hinten, Kugel und Seelenstein schweben. */
  belebe(g, zeit, laeuft, dt) {
    g.eile = (g.eile ?? 0) + ((laeuft ? 1 : 0) - (g.eile ?? 0)) * Math.min(1, dt * 6); const e = g.eile, atem = Math.sin(zeit * 2.1), hieb = Math.sin(g.schwung * Math.PI);
    g.rumpf.scale.set(1 + atem * 0.006, 1 + atem * 0.012, 1 + atem * 0.014); g.innen.rotation.y = -hieb * 0.35; if (!g.liegt) g.innen.rotation.x = e * 0.1 + hieb * 0.12;
    for (const q of g.glieder) { const { m, bewegung, ort } = q;
      if (bewegung === 'kopf') { m.rotation.set(atem * 0.02 - e * 0.06, Math.sin(zeit * 0.55) * Math.sin(zeit * 0.21) * 0.5 * (1 - e), 0); m.position.y = ort[1] + atem * 0.006; }
      else if (bewegung === 'umhang') m.rotation.set(0.05 + e * 0.5 + Math.sin(zeit * (2 + e * 7)) * (0.04 + e * 0.07) + hieb * 0.2, 0, Math.sin(zeit * 1.4) * 0.04);
      else if (bewegung === 'schwebt') { m.position.set(ort[0] + Math.sin(zeit * 0.9) * 0.04, ort[1] + Math.sin(zeit * 1.9) * 0.05, ort[2] + Math.cos(zeit * 0.9) * 0.05 + hieb * 0.25); m.rotation.y = zeit * 1.1; }
      else if (bewegung === 'arm' || bewegung === 'halten') m.rotation.x += atem * 0.025 * (1 - e); }
  }

  /** Beide Helden. Der gelenkte trägt den hellen Ring, der andere einen matten. */
  gleicheHeld(spiel, zeit, dt) {
    const da = new Map(spiel.helden.map((h) => [h, h.rausch?.daten.figur ?? `held-${h.id}`])), formen = new Set(da.values()); for (const [k, g] of Object.entries(this.helden)) if (!formen.has(k)) g.visible = false;
    for (const h of this.heldModelle.keys()) if (!da.has(h)) this.heldModelle.delete(h); this.heldringe.forEach((r, i) => { if (i >= da.size) r.ring.visible = r.aura.visible = false; });
    spiel.helden.forEach((h, nr) => this.zeigeHeld(spiel, h, nr, da.get(h), zeit, dt));
    for (const e of spiel.spaeter) { const r = e.um - spiel.zeit; if (e.form === 'flasche') { if (r < 0.5) wurfbahn(this, e, r); } else if (r < 0.5) { const q = e.ziel && !e.ziel.weg ? e.ziel : e, mx = this.wx(q.x) - r * 5, mz = this.wz(q.y) - r * 2; this.effekte.licht.neu(mx, r * 13, mz, '#ff7a22', { l: 0.3, r: 0.8 }); this.effekte.licht.neu(mx, r * 13, mz, '#fff0b0', { l: 0.12, r: 0.45 }); } }
  }
  zeigeHeld(spiel, h, nr, form, zeit, dt) {
    if (!this.helden[form] && this.modelle.fein.kennt(form) && !this.modelle.fein.hole(form)) return; // wird gerade geladen, das dauert einen Augenblick
    let g = this.helden[form]; const vorher = this.heldModelle.get(h), stil = (r, d, o) => { const m = new T.Mesh(r, new T.MeshBasicMaterial({ color: '#ffd24a', transparent: true, depthWrite: false, ...o })); m.rotation.x = -Math.PI / 2; m.position.y = d; this.szene.add(m); return m; };
    const { ring, aura } = this.heldringe[nr] ??= { ring: { visible: false }, aura: stil(new T.RingGeometry(0.96, 1, 72), 0.05, { opacity: 0.4, blending: T.AdditiveBlending }) }, gelenkt = spiel.held === h;
    if (!g) { g = this.helden[form] = this.modelle.gegner(form); g.schritt = 0; g.schwung = 0; g.gross = 1; g.liegt = 0; this.szene.add(g); g.position.set(this.wx(h.x), 0, this.wz(h.y)); }
    if (vorher !== g) { if (vorher) { g.position.copy(vorher.position); g.rotation.y = vorher.rotation.y; g.gross = 0.7; } else g.position.set(this.wx(h.x), 0, this.wz(h.y)); this.heldModelle.set(h, g); }
    for (const { m, bewegung } of g.glieder) if (bewegung === 'rang2' || bewegung === 'rang3') { const da = h.stufe >= (bewegung === 'rang2' ? spiel.daten.helden.regeln.ultimativAb : 12); if (da && !m.visible) { m.wuchs = 0.2; m.visible = true; } else if (!da) m.visible = false; if (m.wuchs < 1) { m.wuchs = Math.min(1, m.wuchs + dt * 1.5); m.scale.setScalar((0.85 + 0.15 * m.wuchs) * (m.gross ?? 1)); } }
    const x = this.wx(h.x), z = this.wz(h.y), auf = spiel.feld.zu[spiel.feld.i(Math.floor(h.x), Math.floor(h.y))] ? 0.55 : 0; g.visible = h.lebt || g.liegt < 1;
    g.liegt = h.lebt ? 0 : Math.min(1, g.liegt + dt * 1.2); g.innen.rotation.x = -Math.min(1, g.liegt * 3) * 1.45;
    g.gross += ((h.rausch?.daten.gross ?? 1) - g.gross) * Math.min(1, dt * 6); const mass = h.rausch?.daten.figur ? 1 : h.daten.groesse ?? 1; g.scale.setScalar(HELDGROESSE * g.gross * mass); const lief = Math.hypot(x - g.position.x, z - g.position.z), blick = g.rotation.y; g.schritt += lief * 7; const laeuft = lief > 0.002; g.position.set(x, g.position.y + (auf - g.position.y) * Math.min(1, dt * 12), z); g.rotation.y = drehe(g.rotation.y, Math.PI / 2 - h.winkel, dt * 16);
    if (form.startsWith('held-')) this.kleide(h, g, zeit);
    if (g.knochen) { let k = g.rotation.y - blick; k -= Math.round(k / PI2) * PI2; bewegeHeld(g, { zeit, dt, weg: lief < 1 ? lief : 0, kurve: dt > 0 ? k / dt : 0, liegt: g.liegt, treffer: h.treffer > 0, ruhig: this.ruhig }); } else if (h.lebt) { if (!laeuft) g.schritt += (Math.round(g.schritt / Math.PI) * Math.PI - g.schritt) * Math.min(1, dt * 10); this.animiere(g, zeit, false); this.belebe(g, zeit, laeuft, dt); }
    g.schwung = Math.max(0, g.schwung - dt / (g.schwungzeit ?? 0.4)); if (g.schwung > 0 && !g.knochen) for (const { m, bewegung } of g.glieder) if (bewegung === 'arm') m.rotation.x = -2.1 * Math.sin(g.schwung * Math.PI) - 0.3; else if (bewegung === 'halten') m.rotation.x = g.modell.hieb ?? -1.35;
    const art = h.treffer > 0 ? 'blitz' : 'stoff'; if (g.stoffart !== art) { g.stoffart = art; g.netze.forEach((m) => this.faerbe(m, art)); }
    if (h.lebt) this.wachtbild.ring(x, z, h.winkel, g.modell.farbe ?? '#ffd24a', gelenkt, h.daten.reitet ? 1.25 : 1); aura.visible = h.lebt && h.aura.radius > 0; if (aura.visible) { aura.position.x = x; aura.position.z = z; aura.scale.setScalar(h.aura.radius); if (this.gelaende.relief) this.schmiege(aura, Math.round(x * 5) / 5, Math.round(z * 5) / 5, h.aura.radius); aura.material.color.set(h.aura.farbe); aura.material.opacity = 0.28 + Math.sin(zeit * 3) * 0.1; this.runen.setze(x, 0.04, z, h.aura.radius * 2, h.aura.radius * 2, h.aura.farbe, { hell: 0.16, dreh: zeit * 0.12 }); }
    if (h.lebt) { const y = (g.modell.voll ? (g.modell.hoehe * HELDGROESSE * mass + 0.22) * g.gross : (h.daten.reitet ? 2.05 : 1.5) * g.gross * Math.max(0.85, mass)) + g.position.y; const zettel = this.schildFuer(h, g, x, y, z); zettel.rang = 4; zettel.nr = nr; zettel.balken = true; zettel.breit = 0.8; zettel.held = { lp: h.lp / h.maxLp, mana: h.mana / h.maxMana, gelenkt }; this.kontakt.setze(x, 0.02, z, 1.15, 1, '#060a16'); this.hof.setze(x, 0.055, z, 1.8, 1.8, g.modell.farbe ?? '#ffc23a', { hell: (gelenkt ? 0.42 : 0.2) + Math.sin(zeit * 2.5) * 0.06 }); }
    if (h.rausch && Math.random() < dt * 40) this.effekte.licht.neu(x + (Math.random() - 0.5) * 0.7, 0.1, z + (Math.random() - 0.5) * 0.7, h.rausch.daten.farbe, { v: [0, 1.5, 0], l: 0.6, r: 0.18 });
  }

  /** `art`: 'stoff' oder kurz 'blitz', wenn der Held getroffen wird. Fein modellierte Teile haben ihre eigenen Oberflächen. */
  faerbe(m, art) { m.material = m.fein ? m.fein[art] : art === 'blitz' ? this.modelle.blitz : this.modelle.heldstoff; }

  /** Zeigt Waffe, Rüstung und Kugeln am Helden. Umgebaut wird nur, wenn sich die Ausrüstung ändert. */
  kleide(h, g, zeit) {
    const neu = h.tasche.join('|'); if (g.kleidung !== neu) { g.kleidung = neu; for (const t of g.traegt ?? []) { t.m.parent.remove(t.m); g.netze.splice(g.netze.indexOf(t.m), 1); } g.traegt = traegt(h).map((t) => { const m = this.modelle.ausstattung(t); this.faerbe(m, g.stoffart ?? 'stoff'); const sitz = g.modell.traegt?.[t.art]; if (sitz) { m.position.set(...sitz.ort); m.scale.setScalar(sitz.gross ?? 1); } (t.art === 'kugel' ? g.innen : g.brustraum ?? g.innen).add(m); g.netze.push(m); return { ...t, m }; }); }
    for (const t of g.traegt) if (t.art === 'kugel') { const a = zeit * 1.5 + t.nr * Math.PI; t.m.position.set(Math.cos(a) * 0.56, 0.92 + Math.sin(zeit * 2.6 + t.nr * 2) * 0.07, Math.sin(a) * 0.5); t.m.rotation.y = zeit * 2; } else if (t.art === 'waffe' && Math.random() < 0.05) { const w = g.rotation.y + Math.PI; this.effekte.licht.neu(g.position.x + Math.sin(w) * 0.4 + (Math.random() - 0.5) * 0.5, g.position.y + 0.6 + Math.random() * 0.8, g.position.z + Math.cos(w) * 0.4, t.farbe, { v: [0, 0.35, 0], l: 0.6, r: 0.11 }); }
  }

  neuerGeist(figur) { const g = this.modelle.gegner(figur); if (GEISTERHAFT.includes(g.art) || g.art.startsWith('held-')) g.netze.forEach((m) => { m.material = g.stoffe ? g.stoffe.geisterhaft : m.fein ? this.modelle.geisterStoff(m.fein) : g.art.startsWith('held-') || g.art === 'spiegelbild' || g.art === 'geisterross' ? this.modelle.spiegelhaft : this.modelle.geisterhaft; }); g.scale.setScalar(GROESSE[g.art] ?? 1); this.szene.add(g); return g; }
  /** Beschworene Schatten und liegende Beute. */
  gleicheDinge(spiel, zeit, dt) {
    const s = new Set(spiel.schatten.aktiv); for (const t of spiel.tuerme) if (t.daten.wachen) for (const w of t.wachen ?? wartende(t)) { w.figur = 'wache'; w.warte ??= 0; s.add(w); } const b = new Set(spiel.beute.aktiv);
    for (const [e, g] of this.geister) if (!s.has(e)) { this.geister.delete(e); g.visible = false; (this.freieGeister[g.art] ??= []).push(g); this.effekte.funken(g.position.x, 0.4, g.position.z, { daemon: '#8dff3a', treant: '#a8ff6a', wache: '#8ab0ff' }[g.art] ?? '#9a7aff', 10); }
    for (const e of s) { let g = this.geister.get(e); const x = this.wx(e.x), z = this.wz(e.y); if (!g) { g = (this.freieGeister ??= {})[e.figur ?? 'ghul']?.pop(); if (!g) { g = this.neuerGeist(e.figur ?? 'ghul'); } g.visible = true; g.auf = 0; g.schritt = 0; g.position.set(x, 0, z); this.geister.set(e, g); } if (g.gross !== e.gross) { g.gross = e.gross; g.scale.setScalar((GROESSE[g.art] ?? 1) * (e.gross ?? 1)); } const weg = Math.hypot(x - g.position.x, z - g.position.z); g.schritt += weg * 9; g.auf = Math.min(1, g.auf + dt * 2.5); g.position.set(x, (g.auf - 1) * 0.8, z); this.kontakt.setze(x, 0.02, z, 0.95, 0.8, '#060a16'); g.rotation.y = drehe(g.rotation.y, Math.PI / 2 - e.winkel, dt * 12); if (g.fein) { bewege(g, { zeit, dt, weg: weg < 1 ? weg : 0 }); if (e.warte > 0.7 && g.gelenk.armA) { g.gelenk.armA.rotation.x = -1.8; } } else if (g.knochen) { g.schwung = 0; bewegeHeld(g, { zeit, dt, weg: weg < 1 ? weg : 0, ruhig: this.ruhig }); if (e.warte > 0.7) if (g.knochen.arm) g.knochen.arm.rotation.x = -1.8; } else this.animiere(g, zeit, false); if (e.warte > 0.7) for (const q of g.glieder) if (q.bewegung === 'arm') q.m.rotation.x = -1.8; }
    for (const [e, g] of this.funde) if (!b.has(e) || g.was !== (e.id ?? 'gold')) { this.funde.delete(e); this.szene.remove(g); }
    for (const e of b) {
      let g = this.funde.get(e); const was = e.id ?? 'gold';
      if (!g) { const ding = e.id && spiel.daten.gegenstaende.dinge[e.id], c = this.farbeVon(ding); this.beutestoffe ??= {}; const m = this.beutestoffe[c] ??= [new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }), new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.4, flatShading: true, toneMapped: false })]; this.strahlform ??= new T.CylinderGeometry(0.05, 0.16, 1.7, 8, 1, true); this.steinform ??= new T.OctahedronGeometry(0.17); g = new T.Group(); g.was = was; g.stein = new T.Mesh(this.steinform, m[1]); g.stein.castShadow = true; g.add(g.stein); g.hoch = ding ? Math.max(STRAHL[ding.seltenheit] ?? 0, e.wunsch ? 2.4 : 0) : 0; if (g.hoch) { const st = new T.Mesh(this.strahlform, m[0]); st.scale.y = g.hoch / 1.7; st.position.y = g.hoch / 2; g.add(st); } g.position.set(this.wx(e.x), 0, this.wz(e.y)); this.szene.add(g); this.funde.set(e, g); g.farbe = c; }
      if (e.flug) { g.position.set(this.wx(e.x), 0, this.wz(e.y)); if (g.children[1]) g.children[1].visible = false; } g.stein.position.y = 0.32 + (e.flug ? e.flug * 0.7 : Math.sin(zeit * 3 + e.x) * 0.06); g.stein.rotation.y = zeit * 2; this.kontakt.setze(g.position.x, 0.02, g.position.z, 0.6, 0.5, '#060a16'); if (g.hoch && !e.flug) this.hof.setze(g.position.x, 0.06, g.position.z, 0.8 + g.hoch * 0.2, 0.8 + g.hoch * 0.2, g.farbe, { hell: 0.6 });
      if (e.wunsch && !e.flug) this.hof.setze(g.position.x, 0.07, g.position.z, 1.7 + Math.sin(zeit * 4) * 0.15, 1.7 + Math.sin(zeit * 4) * 0.15, '#ffe27a', { hell: 0.9 });
      if (g.hoch > 3 && !e.flug && Math.random() < dt * 14) this.effekte.licht.neu(g.position.x + (Math.random() - 0.5) * 0.4, Math.random() * g.hoch, g.position.z + (Math.random() - 0.5) * 0.2, '#fff0c0', { v: [0, 0.3, 0], l: 0.5, r: 0.13 });
      if (g.hoch && Math.random() < dt * 3) this.effekte.licht.neu(g.position.x + (Math.random() - 0.5) * 0.3, 0.1, g.position.z + (Math.random() - 0.5) * 0.3, g.farbe, { v: [0, 0.9, 0], l: 0.8, r: 0.1 });
    }
  }

  /** Bodenflächen: geweihter Boden, Totem, Feuerregen, Klingenwirbel. */
  gleicheZonen(spiel, zeit, dt) {
    const da = new Set(spiel.zonen); for (const [e, g] of this.zonendinge) if (!da.has(e)) { this.zonendinge.delete(e); this.szene.remove(g); }
    for (const e of da) {
      let g = this.zonendinge.get(e); const x = this.wx(e.x), z = this.wz(e.y), kraft = Math.min(1, e.rest * 2);
      if (!g) { g = new T.Group(); g.auf = 0; if (e.figur) g.add(this.modelle.natur(e.figur)); if (e.folgt) for (let i = 0; i < 7; i++) { const k = this.modelle.geschoss('klinge'), a = i / 7 * Math.PI * 2; k.position.set(Math.cos(a) * e.r * 0.68, 0.45 + (i % 2) * 0.35, Math.sin(a) * e.r * 0.68); k.rotation.y = -a + 0.5; g.add(k); } this.szene.add(g); this.zonendinge.set(e, g); }
      g.auf = Math.min(1, g.auf + dt * 4); g.position.set(x, e.figur ? (e.faellt ? (1 - g.auf) ** 2 * 5 - (1 - kraft) * 0.8 : (g.auf * kraft - 1) * 1.1) : 0, z); if (e.folgt) { g.rotation.y = -zeit * 11; g.scale.setScalar(g.auf * kraft + 0.01); }
      if (e.pfuetze) continue; // Schwaden und Saum zeichnet turmwirkung.js
      this.runen.setze(x, 0.05, z, e.r * 2, e.r * 2, e.farbe, { hell: (0.55 + Math.sin(zeit * 5) * 0.12) * kraft, dreh: zeit * 0.5 }); this.hof.setze(x, 0.045, z, e.r * 2.5, e.r * 2.5, e.farbe, { hell: 0.4 * kraft });
      if (e.mal && Math.random() < dt * 26) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * e.r; this.effekte.staub.neu(x + Math.cos(a) * r, 0.2, z + Math.sin(a) * r, Math.random() < 0.5 ? '#6a5a80' : '#9a8ab0', { v: [0, 0.35, 0], l: 1.4, r: 0.4, wachs: 0.35, a: 0.4 }); }
      if (Math.random() < dt * (e.mine ? 4 : 22)) { const a = Math.random() * 6.3, r = Math.sqrt(Math.random()) * e.r; this.effekte.licht.neu(x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, e.farbe, { v: [0, 0.7, 0], l: 0.7, r: 0.15 }); }
    }
    for (const w of this.wurzeln ?? []) { w.l -= dt; w.m.position.y = Math.min(0, w.l < 0.4 ? w.l * 1.5 - 0.6 : (1.8 - w.l) * 5 - 0.6); if (w.l <= 0) this.szene.remove(w.m); } this.wurzeln = this.wurzeln?.filter((w) => w.l > 0);
  }

  /** Aus dem Frosch wird wieder der Gegner. */
  entfrosche(g) { if (!g.frosch) return; this.lege(g.frosch); g.frosch = null; g.innen.visible = true; }
  lege(g) { this.entfrosche(g); if (g.dreht) { g.dreht = false; g.innen.rotation.y = 0; } g.visible = false; this.szene.remove(g); (this.frei[g.art] ??= []).push(g); }

  /** Auslass eines Turms in Weltmaßen: folgt dem gedrehten Kopf. Schwebende Köpfe drehen sich nur zur Zierde, dort zählt die Mitte. */
  muendung(t) { const m = this.tuerme.get(t), d = m?.modell, x = this.wx(t.x), z = this.wz(t.y); if (!d) return [x, 1, z]; const w = d.schwebt || d.stampft || !m.kopf ? Math.PI / 2 - t.winkel : m.kopf.rotation.y, v = d.schwebt || d.stampft ? 0 : d.vor; return [x + Math.sin(w) * v, d.muendung ?? 1, z + Math.cos(w) * v]; }

  gleicheSchuesse(spiel) {
    const aktiv = new Set(spiel.schuesse.aktiv);
    for (const [s, m] of this.schuesse) if (!aktiv.has(s) || m.art !== s.art || m.turm !== (s.turm ?? s.held)) { this.schuesse.delete(s); this.szene.remove(m); (this.freieSchuesse[m.art] ??= []).push(m); m.eis = null; }
    for (const s of spiel.schuesse.aktiv) {
      let m = this.schuesse.get(s), neu = false;
      if (!m) { m = this.freieSchuesse[s.art]?.pop() ?? this.modelle.geschoss(s.art); m.art = s.art; m.turm = s.turm ?? s.held; m.quer = s.art === 'himmel' ? (Math.random() - 0.5) * 1.5 : 0; m.weit = Math.max(0.3, Math.hypot(s.zx - s.x, s.zy - s.y)); if (s.held) m.ab = [0, 0.3]; else { const t = s.konto ?? s.turm, a = this.muendung(t), l = Math.min(1, m.weit * 0.7 / Math.max(0.01, Math.hypot(a[0] - this.wx(t.x), a[2] - this.wz(t.y)))); m.ab = [(a[0] - this.wx(t.x)) * l, (a[2] - this.wz(t.y)) * l]; } m.auf = grund(this.wx(s.x), this.wz(s.y)); this.schuesse.set(s, m); this.szene.add(m); neu = true; }
      const rest = Math.hypot(s.zx - s.x, s.zy - s.y), q = 1 - Math.min(1, rest / m.weit), von = s.held ? 0.8 : this.tuerme.get(s.konto ?? s.turm)?.modell.muendung ?? 1, nach = s.gegner?.daten.flug ? 1.2 : BOGEN[s.art] ? 0.05 : 0.4;
      const y = von + (nach - von) * q + (BOGEN[s.art] ? Math.sin(q * Math.PI) * BOGEN[s.art] : 0), seit = m.quer ? Math.sin(q * Math.PI) * m.quer : 0, ab = (1 - q) ** 2, x = this.wx(s.x) + m.ab[0] * ab - Math.sin(s.winkel) * seit, z = this.wz(s.y) + m.ab[1] * ab + Math.cos(s.winkel) * seit; if (this.gelaende.relief) m.hub = m.auf * (1 - q) + grund(this.wx(s.zx), this.wz(s.zy)) * q; // gerade von Höhe zu Höhe. Raketen einer Salve fächern auf
      if (neu) m.position.set(x, y, z); this.v.set(x * 2 - m.position.x, y * 2 - m.position.y, z * 2 - m.position.z); m.position.set(x, y, z); if (neu) m.rotation.set(0, Math.PI / 2 - s.winkel, 0); else if (this.v.distanceToSquared(m.position) > 1e-6) m.lookAt(this.v);
      if (s.art === 'adlerhorst') this.kontakt.setze(x, 0.03, z, 0.62, 0.3, '#0a1408', { hell: 1, dreh: -s.winkel }); if (s.art === 'seuchenmoerser' || s.art === 'kanone') this.kontakt.setze(x, 0.03, z, 0.34, 0.34, '#0a1020', { hell: 0.8 });
      if (s.held) { const [farbe, r] = HELDSPUR[s.art]; this.effekte.licht.neu(x, y, z, farbe, { l: 0.2, r }); }
      const spur = { himmel: '#ffa03a', gift: '#8dff3a', saeure: '#b85aff', wacht: '#7affc0', seuchenmoerser: '#9dff3a', adlerhorst: '#ffd86a', baliste: '#ff8a7a', seelenbrecher: '#ff7ade' }[s.art]; const hy = this.gelaende.relief ? y + m.hub - grund(x, z) : y; if (s.art === 'harpune') this.taue.schuss(s, s.konto ?? s.turm, x, hy, z); if (spur) this.effekte.licht.neu(x, hy, z, spur, { v: [0, s.art === 'gift' ? -0.9 : 0, 0], l: s.art === 'himmel' ? 0.3 : 0.15, r: s.art === 'himmel' ? 0.17 : 0.085 });
      if (s.art === 'frost') { this.effekte.licht.neu(x, y, z, '#6fd4ff', { l: 0.3, r: 0.2 }); const e = m.eis ??= { x, z, n: 0 }; if (nach < 1 && Math.hypot(x - e.x, z - e.z) > 0.24) { e.x = x; e.z = z; this.effekte.splitter.zacke(x + (e.n % 2 - 0.5) * 0.12, z + (e.n % 3 - 1) * 0.06, 0.12 + q * 0.14, e.n % 2 ? '#9fe4ff' : '#d4f6ff', 0.4, (e.n % 3 - 1) * 0.3); e.n++; } } if (s.art === 'kanone') this.effekte.licht.neu(x, y, z, '#ff7a22', { l: 0.2, r: 0.28 }); if (s.art === 'kanone') this.effekte.staub.neu(x, y, z, '#8d887c', { l: 0.4, r: 0.13, wachs: 0.3, a: 0.35 });
    }
  }

  /** Seil der Harpune: eine Reihe kurzlebiger Glieder zwischen Turm und Haken. */
  seil(ax, ay, az, bx, by, bz, farbe = '#c8e8e4') { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12); for (let i = 0; i <= n; i++) { const q = i / n; this.effekte.licht.neu(ax + (bx - ax) * q, ay + (by - ay) * q - Math.sin(q * Math.PI) * 0.06, az + (bz - az) * q, farbe, { l: farbe === '#c8e8e4' ? 0.05 : 0.8, r: 0.07 }); } }

  zeigeWeg(wege, zeit, gut) {
    const o = this.o; let lang = 0; for (const weg of wege) for (let i = 1; i < weg.length; i++) lang += Math.hypot(weg[i][0] - weg[i - 1][0], weg[i][1] - weg[i - 1][1]);
    const abstand = Math.max(0.55, lang / (PFEILE - 2)); let n = 0, // sehr lange Wege bekommen weitere Abstände statt eines abgeschnittenen Endes
      offen;
    for (const weg of wege) { offen = (zeit * 0.7) % abstand; for (let i = 1; i < weg.length; i++) {
      const [ax, ay] = weg[i - 1], [bx, by] = weg[i], l = Math.hypot(bx - ax, by - ay);
      for (; offen < l && n < PFEILE; offen += abstand) { const q = offen / l; const px = this.wx(ax + (bx - ax) * q + 0.5), pz = this.wz(ay + (by - ay) * q + 0.5); o.position.set(px, 0.05 + grund(px, pz) + (this.gelaende.relief ? 0.05 : 0), pz); o.rotation.y = Math.atan2(bx - ax, by - ay); o.updateMatrix(); this.pfeile.setMatrixAt(n++, o.matrix); }
      offen -= l;
    } }
    this.pfeile.count = n; this.pfeile.instanceMatrix.needsUpdate = true; this.pfeile.material.color.set(gut ? '#ffe04a' : '#fff6d8'); this.pfeile.material.opacity = gut ? 0.95 : 0.4;
  }

  /** Legt einen flachen Ring auf das Gelände. */
  schmiege(m, x, z, r) { const k = `${x} ${z} ${r} ${this.kartenname.length}`; m.hub = 0; if (m.lag === k) return; m.lag = k; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, grund(x + p.getX(i) * r, z - p.getY(i) * r) / r); p.needsUpdate = true; }

  zeigeAuswahl(spiel, ui) {
    const { wahl, geist, art, probe } = ui, kreis = (x, y, r, ok) => { this.weite.visible = this.scheibe.visible = r > 0; for (const m of [this.weite, this.scheibe]) { m.position.x = x; m.position.z = y; m.scale.setScalar(r || 1); } if (this.gelaende.relief) { this.schmiege(this.weite, x, y, r || 1); this.scheibe.visible = false; } this.weite.material.color.set(ok ? '#c9ffd2' : '#ff6a58'); };
    this.auswahl.visible = !!wahl; this.weite.visible = this.scheibe.visible = this.platte.visible = false; if (this.geist) this.geist.visible = false;
    if (wahl) { this.auswahl.position.x = this.wx(wahl.x); this.auswahl.position.z = this.wz(wahl.y); this.auswahl.scale.setScalar(0.66); if (wahl.daten.typ || wahl.daten.held || wahl.daten.aura || wahl.daten.reichweite) kreis(this.wx(wahl.x), this.wz(wahl.y), spiel.reichweite(wahl), true); }
    const kraft = ui.kraftziel?.an && ui.kraftziel.bild(); if (kraft?.weite) kreis(this.wx(kraft.von.x), this.wz(kraft.von.y), kraft.weite, kraft.ok);
    const stuetze = wahl ?? (geist && art ? { x: geist.x + 0.5, y: geist.y + 0.5, art, daten: spiel.bauDaten(art), stufe: 0 } : null); if (stuetze && (stuetze.daten.aura || stuetze.daten.spiegelt || ['chor', 'gewittertrommel'].includes(stuetze.art))) { const r = wahl ? spiel.reichweite(wahl) : [stuetze.daten.reichweite].flat()[0] + (stuetze.daten.kombi ? spiel.daten.tuerme.stufen.reichweite[5] : 0); for (const t of wahl?.vorbild ? [wahl.vorbild] : spiel.tuerme) if (t.daten.typ && Math.hypot(t.x - stuetze.x, t.y - stuetze.y) <= r) this.runen.setze(this.wx(t.x), 0.06, this.wz(t.y), 1.35, 1.35, '#ffe08a', { hell: 0.9 }); } // welche Türme profitieren
    if (!geist || !art || !spiel.feld.innen(geist.x, geist.y)) return;
    const x = this.wx(geist.x + 0.5), z = this.wz(geist.y + 0.5), ok = !!probe?.ok;
    if (this.geistArt !== art) { if (this.geist) this.szene.remove(this.geist); this.geist = this.modelle.turm(art, spiel.daten.tuerme[art]?.kombi ? 5 : 0, this.modelle.turmGut); this.geist.traverse((m) => { m.castShadow = false; }); this.szene.add(this.geist); this.geistArt = art; }
    this.geist.visible = true; this.geist.position.set(x, 0.02, z); this.platte.material.depthTest = ok; this.platte.renderOrder = ok ? 3 : 20; this.geist.traverse((m) => { if (m.isMesh) m.material = ok ? this.modelle.turmGut : this.modelle.turmSchlecht; });
    this.platte.visible = true; this.platte.position.x = x; this.platte.position.z = z; if (this.platte.material.map !== (ok ? null : this.gesperrt)) { this.platte.material.map = ok ? null : this.gesperrt; this.platte.material.needsUpdate = true; } this.platte.material.opacity = ok ? 0.4 : 0.9; this.platte.material.color.set(ok ? '#4dff5a' : '#fff'); { const r = spiel.bauDaten(art).reichweite ?? 0; kreis(x, z, (Array.isArray(r) ? r[0] : r) + (spiel.daten.tuerme[art]?.kombi ? spiel.daten.tuerme.stufen.reichweite[5] : 0), ok); }
  }

  /** Klare Umrisse für Helden, Anführer und Bosse, dazu das Leuchten seltener Ausrüstung. */
  hebeHervor(spiel, zeit) {
    for (const [h, g] of this.heldModelle) if (h.lebt && g.visible) {
      for (const t of g.traegt ?? []) { const s = SCHEIN[t.guete]; t.m.leuchtet = !!s; if (s) this.sammler.leuchte(t.m, spiel.daten.gegenstaende.seltenheit[t.guete].farbe, Math.min(1, s.stark + (this.ruhig ? 0 : Math.sin(zeit * s.takt + (t.nr ?? 0)) * s.hub))); }
      this.sammler.umrande(g, '#241610');
    }
    for (const [e, g] of this.gegner) if ((e.daten.leben || e.elite) && !(e.froschBis > spiel.zeit)) this.sammler.umrande(g, e.daten.leben ? '#3a0508' : '#1a0c04');
  }

  /** Hebt alle beweglichen Dinge auf die Fläche unter ihnen, solange ihre Lage berechnet wird. Davor und danach gilt für alle ebener Boden. */
  hebe(v) {
    if (!this.gelaende.relief) return; for (const m of this.szene.children) { if (m === this.gelaende.gruppe || m.isInstancedMesh || m.isBatchedMesh || m.isPoints || m.isLight || m === this.sonne.target) continue; if (v > 0) m.gehoben = m.hub ?? grund(m.position.x, m.position.z); m.position.y += v * (m.gehoben ?? 0); }
  }

  /** `echt` ist die wahre Dauer des letzten Bildes, auch wenn das Spiel sie deckelt. */
  male(spiel, ui, zeit, dt, echt = dt) {
    if (this.stufeNeu) { this.stufeNeu = false; this.setzeStufe(); } // erst hier: Eine neue Auflösung leert die Fläche. Nach dem Malen umgestellt, bliebe das Feld ein Bild lang dunkel.
    if (this.spiel !== spiel) { this.spiel = spiel; this.taue.leere(); this.bodenbild.leere(); for (const g of this.gegner.values()) this.lege(g); this.gegner.clear(); for (const l of this.leichen) this.lege(l.g); this.leichen = []; }
    this.schnell = spiel.helden.some((h) => h.lebt && 1 / h.intervall > 8); this.modelle.verborgen.opacity = 0.24 + Math.sin(zeit * 6) * 0.08 + Math.sin(zeit * 17) * 0.04;
    if (spiel.feld.strassen) { this.gelaende.setzeWege(spiel.feld); this.gelaende.stelleFronten(spiel.feld); } else this.gelaende.setzeWeg(spiel.feld.weg(), spiel.feld.nebenweg()); this.gelaende.bewege(zeit, dt, !!ui.art, this.ruhig, this.nachtwache); this.modelle.wind.zeit.value = zeit; if (this.nachtwache) { this.nachtlicht.male(this, this.nachtwache, dt); this.gelaende.szenen.male(this, this.nachtwache, this.nachtwache.steht ? 0 : dt); } this.gleicheTuerme(spiel, zeit, dt, ui); this.gleicheGegner(spiel, zeit, dt); bewegeWucht(this, spiel, dt, zeit); this.gleicheHeld(spiel, zeit, dt); this.gleicheDinge(spiel, zeit, dt); this.gleicheZonen(spiel, zeit, dt); this.gleicheSchuesse(spiel);
    zeigeKraftmarken(this, spiel, ui, zeit); this.zeigeWegstueck(spiel, zeit); for (const w of this.warnkreise ?? []) { w.l -= dt; if (w.g?.weg) w.l = 0; else if (w.g) { w.x = this.wx(w.g.x); w.z = this.wz(w.g.y); } if (w.l > 0) { this.runen.setze(w.x, 0.05, w.z, w.r * 2, w.r * 2, w.farbe, { hell: 1, dreh: zeit }); if (w.g) this.wachtbild.zacken(this, w, zeit); } } if (this.warnkreise?.length) this.warnkreise = this.warnkreise.filter((w) => w.l > 0);
    for (const l of this.scheine ?? []) { l.l -= dt; if (l.l > 0) this.hof.setze(l.x, 0.05, l.z, l.r ?? 2.6, l.r ?? 2.6, l.farbe ?? '#ffb060', { hell: l.l * 4 * l.a }); } if (this.scheine?.length) this.scheine = this.scheine.filter((l) => l.l > 0);
    const gang = spiel.held?.befehl, marken = gang?.art === 'streife' ? gang.punkte : ui.trupp?.punkte; for (const q of marken ?? []) this.runen.setze(this.wx(q.x + 0.5), 0.05, this.wz(q.y + 0.5), 1.1, 1.1, '#ffd24a', { hell: 0.9, dreh: zeit * 0.6 }); // Punkte der Patrouille
    this.maleSchilder(zeit); this.wachtbild.male(this, spiel, ui, zeit, dt); this.dingbild.male(spiel, zeit); this.grenzbild.male(spiel, zeit, dt); this.grossbild.male(spiel, ui, zeit, dt); for (const [t, l] of this.ladungen ?? []) if (!spiel.heldenbau.von(t)) { this.szene.remove(l); l.geometry.dispose(); l.material.dispose(); this.ladungen.delete(t); } for (const f of [...(this.wartet ? [this.wartet] : []), this.runen, this.kontakt, this.hof, this.wind, this.panzer, this.panzerbruch, this.augen, this.rang, this.zeichenrunen, this.schildrest]) f.fertig();
    this.taue.male(dt, this.tauorte); turmzustaende(this, spiel, zeit); this.bodenbild.bewege(dt, this.ruhig);
    for (const e of this.leichen) { e.l -= dt; const q = Math.min(1, (1.3 - e.l) * 3); if (e.g.fein && e.g.modell.zerfaellt) { bewege(e.g, { zeit, dt }); zerfalle(e.g, q); } else e.g.innen.rotation.x = -q * 1.45; if (e.g.modell.flug) e.g.innen.position.y = e.g.modell.flug * (1 - q) + 0.1; e.g.position.y = e.l < 0.6 ? (e.l - 0.6) * 0.8 : 0; if (e.l <= 0) this.lege(e.g); }
    this.leichen = this.leichen.filter((e) => e.l > 0);
    for (const f of this.gelaende.feuerstellen) for (let i = 0; i < 2; i++) if (Math.random() < dt * 28) this.effekte.licht.neu(f.x + (Math.random() - 0.5) * 0.3, 0.2, f.z + (Math.random() - 0.5) * 0.3, Math.random() < 0.5 ? '#ff7a1e' : '#ffb52e', { v: [0, 0.9 + Math.random() * 0.7, 0], l: 0.6, r: 0.34, wachs: -0.35 });
    for (const [x, y, z] of this.gelaende.flammen) if (Math.random() < dt * 14) this.effekte.licht.neu(x + (Math.random() - 0.5) * 0.08, y, z, Math.random() < 0.6 ? '#ff7a1e' : '#ffc04a', { v: [0, 0.7, 0], l: 0.45, r: 0.24, wachs: -0.3 });
    for (const h of this.gelaende.hauch) if (Math.random() < dt * h.n) this.effekte.licht.neu(h.x + (Math.random() - 0.5) * 0.12, h.y, h.z, h.farbe, { v: [0.08, 0.35 + Math.random() * 0.25, 0], l: 1.6, r: 0.13, wachs: 0.12 });
    const gl = this.gelaende.glitzer; if (gl.length && Math.random() < dt * 5 * this.art.zierde) { const [gx, gy, gz] = gl[Math.floor(Math.random() * gl.length)]; this.effekte.licht.neu(gx, gy, gz, '#eafcff', { l: 0.5, r: 0.34 }); this.effekte.licht.neu(gx, gy, gz, '#9fe0ff', { l: 0.35, r: 0.14 }); }
    for (const p of this.gelaende.tore) if (Math.random() < dt * 7) { const q = Math.random() - 0.5; this.effekte.licht.neu(p.x + (p.dreh ? 0 : q), Math.random() * 1.2, p.z + (p.dreh ? q : 0), '#b46bff', { v: [0.2 * Math.sin(p.dreh), 0.4, 0.2 * Math.cos(p.dreh)], l: 1, r: 0.12 }); }
    { const f = spiel.feld, fluss = ui.probe?.ok ? ui.probe.fluss : ui.passprobe?.fluss, eine = f.routen?.[ui.route]; this.zeigeWeg(eine ? [f.routenweg(eine, fluss)] : f.routen ? f.wege(fluss) : [f.weg(fluss)], zeit, ui.probe?.ok || !!eine || !!ui.passprobe); if (f.routen) (this.wegmarken ??= new Wegmarken(this.szene)).zeige(ui.marken, this.b, this.h); else this.wegmarken?.zeige(null); } this.zeigeAuswahl(spiel, ui); this.effekte.bewege(dt);
    this.retteBlick(); this.wackeln = Math.min(1, Math.max(0, this.wackeln - dt * 2)); const w = this.ruhig ? 0 : this.wackeln * 0.35; this.stelleKamera((Math.random() - 0.5) * w, (Math.random() - 0.5) * w); this.effekte.licht.mass.value = this.effekte.staub.mass.value = this.gelaende.mass.value = this.grundmass;
    // Schatten kosten so viel wie das halbe Bild. `jedes` zählt in Sechzigstelsekunden, damit sie bei 30 Bildern je Sekunde nicht öfter als nötig neu kommen.
    const dran = this.fest || (this.schattenUhr -= echt * 60) <= 0.5; if (this.art.schatten && (this.stelleSchatten(dran) || dran)) { this.r.shadowMap.needsUpdate = true; this.schattenUhr = this.art.jedes; }
    this.sammler.alles = this.sicht.zoom < 1.05; this.sammler.fern = this.modelle.grob && this.sicht.zoom < 1.5; this.sammler.sparsam = this.modelle.grob; this.gelaende.stelleFern(this.sammler.fern); this.hebe(1); this.szene.updateMatrixWorld(); this.hebe(-1); this.hebeHervor(spiel, zeit); this.sammler.sammle([this.tuerme.values(), this.gegner.values(), [...this.gegner.values()].flatMap((g) => g.frosch ?? []), this.geister.values(), this.leichen.map((l) => l.g), this.schuesse.values(), this.heldModelle.values()]); this.neuGebaut = false;
    if (this.glanz.geht) { this.glanz.male(this.szene, this.kamera, this.landschaft.schwelle, this.art.leuchten); this.aufrufe = this.glanz.aufrufe; } else { this.r.setRenderTarget(null); this.r.render(this.szene, this.kamera); this.aufrufe = this.r.info.render.calls; }
    if (!this.fest && this.messen !== false && !document.hidden && this.guete.melde(echt, this.soll)) { this.stufeNeu = true; this.beiStufe?.(this.guete.stufe); }
  }
}
