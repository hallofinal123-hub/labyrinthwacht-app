// Was der Spieler mit den Befehlen der Wacht und den Talenten auslöst, dazu die Bodenringe der Helden.
// Jede Art von Zeichen ist ein einziger Zeichenauftrag, gleich wie viele Gegner oder Türme betroffen sind. Keine Vollbildblitze.
import * as T from '../../lib/three.min.js';
import { Flecken } from './effekte.js';

const bildchen = (male, gross = 128) => { const c = document.createElement('canvas'); c.width = c.height = gross; const g = c.getContext('2d'); g.scale(gross / 128, gross / 128); g.lineCap = 'round'; g.lineJoin = 'round'; male(g); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Halt: zwei Balken in einer Raute. */
const halt = () => bildchen((g) => { g.beginPath(); g.moveTo(64, 10); g.lineTo(118, 64); g.lineTo(64, 118); g.lineTo(10, 64); g.closePath(); g.fillStyle = '#0c1a2ce6'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#ffffff'; g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(44, 42, 14, 44); g.fillRect(70, 42, 14, 44); });
/** Tempo: zwei Pfeilspitzen übereinander. */
const doppelpfeil = () => bildchen((g) => { for (const [f, b] of [['#1c0f05', 26], ['#ffffff', 14]]) { g.strokeStyle = f; g.lineWidth = b; for (const y of [34, 72]) { g.beginPath(); g.moveTo(26, y + 28); g.lineTo(64, y); g.lineTo(102, y + 28); g.stroke(); } } });
/** Marke eines Talents: offener Winkelrahmen, unterscheidet sich von Kreisen und Rauten. */
const winkel = () => bildchen((g) => { for (const [f, b] of [['#15100a', 20], ['#ffffff', 10]]) { g.strokeStyle = f; g.lineWidth = b; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(64 + x * 46, 64 + y * 18); g.lineTo(64 + x * 46, 64 + y * 46); g.lineTo(64 + x * 18, 64 + y * 46); g.stroke(); } } });
/** Ring des gelenkten Helden mit Kerbchen nach vorn. Vorn ist oben im Bild. */
const kerbring = () => bildchen((g) => { for (const [f, b] of [['#0008', 17], ['#ffffff', 10]]) { g.strokeStyle = f; g.lineWidth = b; g.beginPath(); g.arc(128, 136, 92, -Math.PI / 2 + 0.24, Math.PI * 1.5 - 0.24); g.stroke(); } g.beginPath(); g.moveTo(128, 6); g.lineTo(158, 50); g.lineTo(98, 50); g.closePath(); g.fillStyle = '#ffffff'; g.strokeStyle = '#0009'; g.lineWidth = 5; g.stroke(); g.fill(); }, 256);
/** Unterbrochener Ring für den Helden, der gerade nicht gelenkt wird. */
const strichring = () => bildchen((g) => { for (const [f, b] of [['#0008', 15], ['#ffffff', 8]]) { g.strokeStyle = f; g.lineWidth = b; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.beginPath(); g.arc(128, 136, 92, a, a + 0.62); g.stroke(); } } }, 256);

/** Zacke der Bosswarnung. */
const spitze = () => bildchen((g) => { g.beginPath(); g.moveTo(64, 116); g.lineTo(18, 14); g.lineTo(64, 34); g.lineTo(110, 14); g.closePath(); g.lineWidth = 10; g.strokeStyle = '#1a0503'; g.stroke(); g.fillStyle = '#ffffff'; g.fill(); });

export class Wachtbild {
  constructor(szene) {
    this.halt = new Flecken(szene, halt(), { ebene: 12, max: 120 }); this.halt.m.material.depthTest = false; this.tempo = new Flecken(szene, doppelpfeil(), { ebene: 9, max: 120 }); this.marken = new Flecken(szene, winkel(), { ebene: 12, max: 24 }); this.marken.m.material.depthTest = false;
    this.ringe = [new Flecken(szene, kerbring(), { ebene: 3, max: 2 }), new Flecken(szene, strichring(), { ebene: 3, max: 2 })]; this.spitzen = new Flecken(szene, spitze(), { ebene: 5, max: 64 }); this.boegen = [];
  }
  get ebenen() { return [this.halt, this.tempo, this.marken, ...this.ringe, this.spitzen]; }
  /** Der Ring unter einem Helden. Beim gelenkten zeigt das Kerbchen, wohin er schaut. */
  ring(x, z, blick, farbe, gelenkt, gross = 1) { this.ringe[gelenkt ? 0 : 1].setze(x, 0.052, z, 1.42 * gross, 1.42 * gross, farbe, { dreh: gelenkt ? -blick - Math.PI / 2 : 0, hell: gelenkt ? 1 : 0.75 }); }

  /** Bosswarnung: Zacken nach innen, die mit der Zeit enger werden. So ist sie nie mit Reichweite, Bauvorschau oder eigener Wirkung zu verwechseln. */
  zacken(b, w) { const q = Math.max(0, w.l / (w.m ?? w.l)), r = w.r * (0.35 + 0.65 * q); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; this.spitzen.setze(w.x + Math.cos(a) * r, 0.07, w.z + Math.sin(a) * r, 0.42, 0.42, '#ff5a3a', { dreh: -a + Math.PI / 2 }); } }

  /** Einmalige Bilder zu den Meldungen des Spiels. */
  effekt(b, art, e) {
    const f = b.effekte, x = b.wx(e.x ?? 0), z = b.wz(e.y ?? 0);
    if (art === 'wacht') {
      if (e.id === 'stillstand' || e.id === 'sanduhr') { const c = e.f.farbe, m = this.mitte(b, e.orte); f.ring(m[0], m[1], 2.6, c, 0.5); f.ring(m[0], m[1], 5, c, 0.7); }
      if (e.id === 'lebenswelle') for (const o of e.orte) { const ox = b.wx(o.x), oz = b.wz(o.y); this.boegen.push({ x: ox, z: oz, l: 0.75, farbe: '#7af09a' }); f.ring(ox, oz, 0.95, '#7af09a', 0.55); f.zahl(ox, 1.95, oz, `+${Math.round(o.summe)}`, '#8dff9a', 1.15); }
      if (e.id === 'schnellfeuer') for (const o of e.orte) f.ring(b.wx(o.x), b.wz(o.y), 0.75, '#f0a860', 0.4);
      if (e.id === 'eid') { f.ring(x || b.wx(e.orte[0].x), z || b.wz(e.orte[0].y), 1.5, '#ffe08a', 0.8); }
    }
    if (art === 'eid') { f.ring(x, z, 1.3, '#ffe08a', 0.6); f.funken(x, 0.6, z, '#ffe9a0', 14, 2.2, 0.15); f.zahl(x, 1.6, z, 'Abgewehrt', '#ffe9a0', 1.1); }
    if (art === 'donnerschuss') { const v = e.von, h = b.tuerme.get(v)?.modell.hoehe ?? 1.2; f.blitz([[b.wx(v.x), h, b.wz(v.y)], [x, e.flug ? 1.2 : 0.4, z]], '#ffd24a'); f.funken(x, e.flug ? 1.2 : 0.4, z, '#ffe08a', 5, 1.8, 0.13); }
    if (art === 'talent' && b.darf(`talent-${e.form}-${Math.round(e.x)}`, 0.25)) {
      if (e.form === 'ring') f.ring(x, z, e.r, e.farbe, 0.4); if (e.form === 'wort') f.zahl(x, 1.7, z, e.text, e.farbe, 1); if (e.form === 'heilt') this.boegen.push({ x, z, l: 0.55, farbe: '#7af09a' }); if (e.form === 'schild') { f.ring(x, z, 0.8, e.farbe, 0.6); f.licht.neu(x, 0.8, z, e.farbe, { l: 0.35, r: 0.9 }); } if (e.form === 'turm') f.ring(x, z, 0.62, e.farbe, 0.4);
    }
  }
  mitte(b, orte) { const n = orte.length || 1; return [b.wx(orte.reduce((a, o) => a + o.x, 0) / n), b.wz(orte.reduce((a, o) => a + o.y, 0) / n)]; }

  /** Was gerade gilt, in jedem Bild aus dem Spielzustand gelesen. */
  male(b, spiel, ui, zeit, dt) {
    const l = spiel.wacht.laeuft, still = b.ruhig, wippe = still ? 0 : Math.sin(zeit * 5) * 0.03, k = { kamera: b.kamera }, hoch = (g) => (g.daten.flug ? 1.75 : (b.gegner.get(g)?.modell?.hoehe ?? 1) * (g.daten.leben ? 1 : 0.9) + 0.55);
    if (l.stillstand || this.nachhall > 0) for (const g of spiel.gegner.aktiv) if (g.betaeubt > 0) this.halt.setze(b.wx(g.x), hoch(g), b.wz(g.y), 0.52, 0.52, '#9ad8ff', k); this.nachhall = l.stillstand ? 1.2 : (this.nachhall ?? 0) - dt;
    if (l.sanduhr) for (const g of spiel.gegner.aktiv) if (g.bremszeit > 0) this.halt.setze(b.wx(g.x), hoch(g), b.wz(g.y), 0.42, 0.42, '#c4b8ff', k);
    if (l.schnellfeuer) for (const t of spiel.tuerme) if (spiel.wacht.geeignet(t)) this.tempo.setze(b.wx(t.x) - 0.42, 0.34 + wippe, b.wz(t.y) + 0.56, 0.36, 0.36, '#ff9a4a', k);
    for (const h of spiel.helden) { for (const m of h.talent.markierte()) this.marken.setze(b.wx(m.g.x), 0.62 + (m.g.daten.flug ? 0.6 : 0), b.wz(m.g.y), 0.86, 0.86, h.talent.farbe, k); if (l.schnellfeuer) continue; for (const q of h.talent.tuerme.values()) if (q.bis > spiel.zeit) for (const t of q.tuerme) this.tempo.setze(b.wx(t.x) - 0.42, 0.3, b.wz(t.y) + 0.56, 0.24, 0.24, h.talent.farbe, k); }
    if (l.eid) for (const [x, y] of spiel.feld.zielorte) { b.runen.setze(b.wx(x + 0.5), 0.06, b.wz(y + 0.5), 2.2, 2.2, '#ffe08a', { hell: 0.9, dreh: zeit * 0.4 }); }
    for (const g of ui.wacht?.ziele ?? []) this.halt.setze(b.wx(g.x), hoch(g), b.wz(g.y), 0.36, 0.36, '#cfe8ff', k); // Nachsicht: wen Stillstand träfe
    for (const q of this.boegen) { q.l -= dt; if (q.l <= 0) continue; const n = still ? 5 : 9, w = 1 - q.l / 0.75; for (let i = 0; i < n; i++) { const a = Math.PI * i / (n - 1); b.hof.setze(q.x + Math.cos(a) * 0.62, 0.25 + Math.sin(a) * 1.15 + w * 0.35, q.z, 0.34, 0.34, q.farbe, { kamera: b.kamera, hell: Math.min(1, q.l * 3) }); } } if (this.boegen.length) this.boegen = this.boegen.filter((q) => q.l > 0);
    for (const f of this.ebenen) f.fertig();
  }
}
