// Szene hinter Startmenü und „Neues Spiel“: der Held am Lagerfeuer der letzten Karte. Nutzt Gelände, Licht und Nachbearbeitung des Spiels mit eigener Kamera.
// So bleibt es bei einer Leinwand, und beim Schließen steht das Spiel da, wie es war.
import * as T from '../lib/three.min.js';
import { bewegeHeld } from './bild3d/heldengang.js';

const FELDWINKEL = 34, GROSS = 1.18, DAEMMER = 0.62;

export class Menueszene {
  constructor(bild, namen = {}) { this.namen = namen; this.bild = bild; this.offen = false; this.kamera = new T.PerspectiveCamera(FELDWINKEL, 1, 0.1, 120); this.modelle = new Map(); this.dreh = 0; this.soll = null; this.nah = 0; this.zeit = 0; }
  get geht() { return !!this.bild.r; }

  /** `fenster`: das Element, in dessen Fläche der Held stehen soll. `nah`: 1 zeigt nur den Helden, 0 auch das Feuer und die Landschaft. */
  zeige(held, fenster, nah) {
    if (!this.geht) return; this.fenster = fenster; this.nahSoll = nah;
    if (!this.offen) { this.offen = true; this.nah = nah; this.bereit = false; document.body.classList.add('menue'); }
    if (held !== this.held) { this.held = held; this.dreh = 0; this.bild.modelle.fein.lade(`held-${held}`).then(() => { if (this.held === held) this.wecke?.(); }); }
  }
  /** Lädt, was vermutlich als Nächstes kommt. */
  ahne(helden) { if (this.geht && this.offen) for (const k of helden) this.bild.modelle.fein.lade(`held-${k}`); }
  schliesse() {
    if (!this.offen) return; this.offen = false; this.warte(null); document.body.classList.remove('menue'); const b = this.bild; if (this.figur) this.figur.visible = false;
    b.gelaende.lichte(); this.licht(1); b.schattenteil = null; b.schattenUhr = 0; b.stelleKamera();
  }
  /** Abendlicht: Sonne und Himmel dunkler, das Feuer heller. 1 stellt alles zurück. */
  licht(k) {
    const b = this.bild, s = b.szene; if (k === 1) { for (const [l, h] of this.hell ?? []) l.intensity = h; if (this.himmel) { s.background.copy(this.himmel[0]); s.fog.color.copy(this.himmel[1]); [s.fog.near, s.fog.far] = this.himmel[2]; } this.hell = this.himmel = null; return; }
    this.hell = []; s.traverse((l) => { if (l.isLight) { this.hell.push([l, l.intensity]); l.intensity *= l.isPointLight ? 1 : k; } }); this.himmel = [s.background.clone(), s.fog.color.clone(), [s.fog.near, s.fog.far]]; s.background.multiplyScalar(k); s.fog.color.multiplyScalar(k); s.fog.near = 14; s.fog.far = 46;
  }
  /** Einmal beim Öffnen und nach jedem Kartenwechsel: Türme und Gegner stehen, wie sie standen, der Held des Spiels tritt beiseite. */
  richte(spiel, ui, zeit) {
    const b = this.bild; this.frei = null; if (this.hell) this.licht(1); b.male(spiel, ui, zeit, 0, 0); for (const g of Object.values(b.helden)) g.visible = false; for (const { ring, aura } of b.heldringe) ring.visible = aura.visible = false;
    this.gelaende = b.gelaende; this.licht(DAEMMER); this.schatten = 0;
    const f = b.gelaende.feuer, rand = [[f.x + b.b / 2, 1, 0], [b.b / 2 - f.x, -1, 0], [f.z + b.h / 2, 0, 1], [b.h / 2 - f.z, 0, -1]].sort((p, q) => p[0] - q[0])[0]; this.ein = new T.Vector3(rand[1], 0, rand[2]); this.quer = new T.Vector3(-rand[2], 0, rand[1]); this.feuer = new T.Vector3(f.x, 0, f.z);
  }
  male(spiel, ui, zeit, dt) {
    const b = this.bild; if (!this.bereit || this.gelaende !== b.gelaende) { this.richte(spiel, ui, zeit); this.bereit = true; }
    this.zeit = zeit; this.nah += (this.nahSoll - this.nah) * (b.ruhig ? 1 : Math.min(1, dt * 5));
    b.gelaende.bewege(zeit, dt, false, b.ruhig); b.modelle.wind.zeit.value = zeit;
    const ort = this.feuer.clone().addScaledVector(this.ein, 1.0).addScaledVector(this.quer, 0.62); this.stelleHeld(ort, zeit, dt); this.stelleKamera(ort); const kp = this.kamera.position; if (!this.frei || this.frei.distanceTo(kp) > 0.4) { this.frei = kp.clone(); b.gelaende.lichte(kp, [ort, this.feuer]); }
    const f = this.feuer; for (let i = 0; i < 2; i++) if (Math.random() < dt * 26) b.effekte.licht.neu(f.x + (Math.random() - 0.5) * 0.3, 0.2, f.z + (Math.random() - 0.5) * 0.3, Math.random() < 0.5 ? '#ff7a1e' : '#ffb52e', { v: [0, 0.9 + Math.random() * 0.7, 0], l: 0.6, r: 0.34, wachs: -0.35 });
    b.hof.setze(f.x, 0.05, f.z, 5, 5, '#ff8a3a', { hell: 0.5 + Math.sin(zeit * 7) * 0.04 + Math.sin(zeit * 3.1) * 0.05 }); if (this.figur) b.kontakt.setze(ort.x, 0.02, ort.z, 1.1, 0.95, '#060a16');
    b.kontakt.fertig(); b.hof.fertig(); for (const q of [b.runen, b.wind, b.panzer, b.panzerbruch, b.augen, b.rang, b.zeichenrunen, b.schildrest, ...b.wachtbild.ebenen]) q.fertig(); b.effekte.bewege(dt);
    const echt = b.kamera, mass = b.c.height * this.kamera.projectionMatrix.elements[5] / 2; b.effekte.licht.mass.value = b.effekte.staub.mass.value = b.gelaende.mass.value = mass;
    b.kamera = this.kamera; if (b.art.schatten && (this.schatten -= dt) <= 0) { b.stelleSchatten(true); b.r.shadowMap.needsUpdate = true; this.schatten = 0.1; }
    b.szene.updateMatrixWorld(); if (b.glanz.geht) b.glanz.male(b.szene, this.kamera, b.landschaft.schwelle, b.art.leuchten); else { b.r.setRenderTarget(null); b.r.render(b.szene, this.kamera); } b.kamera = echt;
  }
  stelleHeld(ort, zeit, dt) {
    const b = this.bild, art = `held-${this.held}`, fein = b.modelle.fein; if (fein.kennt(art) && !fein.hole(art)) { if (this.figur) this.figur.visible = false; this.figur = null; this.warte(art); return; } // Bis das neue Modell da ist, steht hier sein Bild, nie der vorige Held.
    this.warte(null);
    let g = this.modelle.get(this.held); if (!g) { g = b.modelle.gegner(art); g.schritt = g.schwung = g.liegt = 0; for (const { m, bewegung } of g.glieder) if (/^rang/.test(bewegung)) m.visible = false; this.modelle.set(this.held, g); b.szene.add(g); }
    if (g.parent !== b.szene) b.szene.add(g); if (this.figur !== g) { if (this.figur) this.figur.visible = false; this.figur = g; } g.visible = true;
    g.scale.setScalar(GROSS); g.position.copy(ort); const k = this.kamera.position; g.rotation.y = Math.atan2(k.x - ort.x, k.z - ort.z) - 0.35 + this.dreh; if (g.knochen) bewegeHeld(g, { zeit, dt, ruhig: b.ruhig }); else if (!b.ruhig) { b.animiere(g, zeit, false); b.belebe(g, zeit, false, dt); }
  }
  /** Gemaltes Bild des Helden, solange sein Modell lädt. Kommt es sofort, blendet die Seite das Bild gar nicht erst ein. */
  warte(art) {
    if (this.wartet === art && (!art || this.karte.parentNode === this.fenster)) return; this.wartet = art; if (!art) { this.karte?.remove(); return; }
    const k = this.karte ??= Object.assign(document.createElement('div'), { className: 'mladen', innerHTML: '<canvas width="128" height="128"></canvas><p role="status"></p>' }), c = k.firstChild; c.getContext('2d').clearRect(0, 0, 128, 128); this.bild.symbol?.(c, art); k.lastChild.textContent = `${this.namen[art.slice(5)]?.name ?? 'Der Held'} kommt …`; this.fenster.append(k);
  }
  /** Held in die Mitte der freien Fläche, so groß, dass er hineinpasst. */
  /** Liegt das Ziel am vorderen Rand, schaut man vom Ufer ins Tal, sonst vom Tal auf die Felsen am Rand. */
  stelleKamera(ort) {
    const k = this.kamera, c = this.bild.c.getBoundingClientRect(), g = this.fenster.getBoundingClientRect(), r = this.flaeche = g.height > 40 ? g : this.flaeche ?? c, n = this.nah, hoch = 3.5 - 1.35 * n, breit = 3.4 - 1.5 * n, je = Math.min(r.height / hoch, r.width / breit), weit = c.height / (je * 2 * Math.tan(FELDWINKEL * Math.PI / 360));
    const ziel = ort.clone().addScaledVector(this.quer, -0.5 * (1 - n)).add(new T.Vector3(0, 0.95 - 0.05 * n, 0)), vorn = this.ein.z < 0, w = vorn ? 0.5 : -0.6, kipp = vorn ? 0.2 : 0.28, vor = this.ein.clone().multiplyScalar((vorn ? -1 : 1) * Math.cos(w)).addScaledVector(this.quer, Math.sin(w));
    k.position.copy(ziel).addScaledVector(vor, Math.cos(kipp) * weit); k.position.y = ziel.y + Math.sin(kipp) * weit; k.lookAt(ziel); k.aspect = c.width / c.height; k.setViewOffset(c.width, c.height, c.width / 2 - (r.left - c.left + r.width / 2), c.height / 2 - (r.top - c.top + r.height / 2), c.width, c.height); k.updateMatrixWorld();
  }
}
