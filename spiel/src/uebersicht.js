// Draufsicht im Kleinen: Vorschau beim Kartenwählen und Übersicht, solange das Feld vergrößert ist.
import { feldFuer } from './frontfeld.js';
import { LANDSCHAFT } from './bild3d/landschaften.js';

/** Raster unverzerrt in die Leinwand einpassen und mittig setzen. */
export function einpassen(breite, hoehe, b, h) { const k = Math.min(breite / b, hoehe / h); return { k, x: (breite - b * k) / 2, y: (hoehe - h * k) / 2 }; }

const WASSER = new Set(['weiher', 'eissee', 'lavasee', 'tuempel', 'brunnen']);
/** Farben der Landschaft, Felsen, Weg und Wegpunkte. */
/** Farbe je Tor. Der Buchstabe steht immer dabei, die Farbe ist nur Zugabe. */
export const TORFARBE = { A: '#ff9a4a', B: '#6ac8ff', C: '#c89aff', D: '#8ae87a', E: '#ff8ac0', 1: '#ff9a4a', 2: '#6ac8ff', 3: '#c89aff', 4: '#8ae87a', 5: '#ff8ac0' };
/** Kleine Karte für wechselnde Fronten: Höhen, Wasser, Fels, alle Straßen, Tore mit Buchstaben, Ziele als Häuser. `an`: Tore, die gerade zählen. */
export function frontbild(g, f, l, k, an = null) {
  const m = ([x, y]) => [(x + 0.5) * k, (y + 0.5) * k], misch = (i) => (f.hoehe[i] > 0 ? '#ffffff33' : f.hoehe[i] < 0 ? '#00000040' : null);
  for (let i = 0; i < f.b * f.h; i++) { const x = i % f.b, y = Math.floor(i / f.b), c = f.wasser[i] ? l.wasser[1] : f.grat[i] ? l.fels[1][2] : misch(i); if (c) { g.fillStyle = c; g.fillRect(x * k, y * k, k + 0.4, k + 0.4); } if (!f.wasser[i] && !f.grat[i] && y && f.hoehe[i - f.b] > f.hoehe[i] && !f.rampe[i] && !f.rampe[i - f.b]) { g.fillStyle = '#0006'; g.fillRect(x * k, y * k, k + 0.4, k * 0.35); } }
  g.lineWidth = k * 0.95; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = l.pflaster[1][1]; g.beginPath(); for (const w of f.strassen()) w.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...m(p))); g.stroke();
  for (let i = 0; i < f.b * f.h; i++) if (f.furt[i]) { g.fillStyle = l.wasser[1] + 'b0'; g.fillRect((i % f.b) * k, Math.floor(i / f.b) * k, k + 0.4, k + 0.4); }
  for (const p of f.karte.felsen) { g.beginPath(); g.arc((p[0] + 0.5) * k, (p[1] + 0.5) * k, k * 0.45, 0, 7); g.fillStyle = l.fels[1][1]; g.fill(); }
  for (const p of f.paesse) if (p.id !== f.offen) for (const q of p.felder) { g.fillStyle = '#7a2418'; g.fillRect(q[0] * k, q[1] * k, k + 0.4, k + 0.4); }
}
/** Tore und Ziele obenauf. Tore, die gerade ruhen, bleiben klein und blass. */
export function frontzeichen(g, f, k, an = null, gross = 1) {
  const m = ([x, y], r) => [Math.min(f.b * k - r, Math.max(r, (x + 0.5) * k)), Math.min(f.h * k - r, Math.max(r, (y + 0.5) * k))]; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const z of f.ziele) { const r = Math.max(k * 0.9, 7 * gross), [x, y] = m(z.ort, r); g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x + r * 0.7, y); g.lineTo(x + r * 0.7, y + r * 0.9); g.lineTo(x - r * 0.7, y + r * 0.9); g.lineTo(x - r * 0.7, y); g.closePath(); g.fillStyle = '#ffd86a'; g.strokeStyle = '#2a1405'; g.lineWidth = 1.6 * gross; g.stroke(); g.fill(); }
  for (const t of f.tore) { const zaehlt = !an || an.has(t.id), r = Math.max(k * 0.85, (zaehlt ? 8 : 5.5) * gross), [x, y] = m(t.ort, r); g.globalAlpha = zaehlt ? 1 : 0.6; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = zaehlt ? TORFARBE[t.id] : '#6a6470'; g.strokeStyle = '#16101c'; g.lineWidth = 1.8 * gross; g.fill(); g.stroke(); g.fillStyle = '#16101c'; g.font = `700 ${r * 1.45}px system-ui, sans-serif`; g.fillText(t.id, x, y + r * 0.08); g.globalAlpha = 1; }
}
/** Sonderfelder der Grenzlande: helle Rauten mit A und B. */
function sonderzeichen(g, f, k) { const o = f.karte.sonder; if (!o) return; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const q of ['A', 'B']) { const [a, b] = (o.felder ?? o)[q], x = (a + 0.5) * k, y = (b + 0.5) * k, r = Math.max(k * 1.05, 8); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fillStyle = '#fff2b8'; g.strokeStyle = '#2a1c06'; g.lineWidth = 1.8; g.fill(); g.stroke(); g.fillStyle = '#2a1c06'; g.font = `700 ${r * 1.1}px system-ui, sans-serif`; g.fillText(q, x, y + r * 0.08); } }
export function miniatur(canvas, karte, feld = feldFuer(karte), { zeichen = true } = {}) {
  const f = feld, l = LANDSCHAFT[karte.gelaende], g = canvas.getContext('2d'), { k, x: ox, y: oy } = einpassen(canvas.width, canvas.height, f.b, f.h), m = ([x, y]) => [(x + 0.5) * k, (y + 0.5) * k], punkt = (p, r, farbe) => { g.beginPath(); g.arc(...m(p), r * k, 0, 7); g.fillStyle = farbe; g.fill(); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.translate(ox, oy);
  g.fillStyle = l.gras[0]; g.fillRect(0, 0, f.b * k, f.h * k); g.fillStyle = l.gras[1][1]; for (let y = 0; y < f.h; y++) for (let x = y % 2; x < f.b; x += 2) g.fillRect(x * k, y * k, k, k); if (f.routen) { frontbild(g, f, l, k); if (zeichen) { sonderzeichen(g, f, k); frontzeichen(g, f, k); } g.setTransform(1, 0, 0, 1, 0, 0); return; }
  g.beginPath(); for (const w of [f.weg(), f.nebenweg() ?? []]) w.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...m(p))); g.lineWidth = k * 0.95; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = l.pflaster[1][1]; g.stroke();
  for (const p of karte.felsen) { punkt(p, 0.5, '#0007'); punkt([p[0], p[1] - 0.12], 0.42, l.glut ? '#ff7a2a' : l.fels[1][1]); }
  for (const q of karte.blickfang ?? []) { g.fillStyle = '#0008'; g.fillRect((q.x + 0.1) * k, (q.y + 0.1) * k, (q.b - 0.2) * k, (q.h - 0.2) * k); g.fillStyle = WASSER.has(q.art) ? l.wasser[1] : l.fels[1][1]; g.fillRect((q.x + 0.25) * k, (q.y + 0.2) * k, (q.b - 0.5) * k, (q.h - 0.55) * k); }
  for (const p of f.starts) punkt(p, 0.6, '#a45cff'); for (const p of karte.punkte) punkt(p, 0.55, '#ffd24a'); punkt(karte.ziel, 0.6, '#ff6a2a'); g.setTransform(1, 0, 0, 1, 0, 0);
}

export class Uebersicht {
  constructor(app, canvas) {
    this.app = app; this.c = canvas; this.grund = document.createElement('canvas'); this.grund.width = canvas.width; this.grund.height = canvas.height; this.uhr = 0;
    const springe = (e) => { const r = canvas.getBoundingClientRect(), f = app.spiel.feld, { k, x, y } = einpassen(canvas.width, canvas.height, f.b, f.h); app.bild.blickeAuf(((e.clientX - r.left) / r.width * canvas.width - x) / k, ((e.clientY - r.top) / r.height * canvas.height - y) / k); this.uhr = 0; };
    canvas.onpointerdown = (e) => { e.stopPropagation(); this.zieht = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* nicht nötig */ } springe(e); };
    canvas.onpointermove = (e) => { if (this.zieht) springe(e); }; canvas.onpointerup = canvas.onpointercancel = () => { this.zieht = false; };
  }
  /** Zehnmal je Sekunde reicht. Der Untergrund wird nur nach einem Umbau neu gemalt. */
  male() {
    const an = !!this.app.bild.vergroessert; this.c.hidden = !an; const n = performance.now(); if (!an || (!this.zieht && n - this.uhr < 100)) return; this.uhr = n;
    const s = this.app.spiel, f = s.feld; this.c.classList.toggle('gross', !!f.routen && f.b > 28); if (this.fluss !== f.fluss) { this.fluss = f.fluss; miniatur(this.grund, s.daten.karte, f, { zeichen: false }); }
    const g = this.c.getContext('2d'), { k, x: ox, y: oy } = einpassen(this.c.width, this.c.height, f.b, f.h); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.drawImage(this.grund, 0, 0); g.translate(ox, oy);
    for (const t of s.tuerme) { g.fillStyle = t.daten.held ? '#ffd24a' : t.art === 'barrikade' ? '#3a332c' : '#f4e6c0'; g.fillRect((t.kx + 0.12) * k, (t.ky + 0.12) * k, k * 0.76, k * 0.76); }
    const punkt = (p, r, c) => { g.beginPath(); g.arc(p.x * k, p.y * k, r, 0, 7); g.fillStyle = '#000'; g.fill(); g.beginPath(); g.arc(p.x * k, p.y * k, r - 1, 0, 7); g.fillStyle = c; g.fill(); };
    for (const e of s.gegner.aktiv) if (s.zielbar(e)) punkt(e, e.daten.leben ? 6 : e.daten.ding ? 5 : 3.6, e.daten.ding ? '#ffd24a' : '#ff4a34'); for (const h of s.helden) if (h.lebt) punkt(h, h === s.held ? 5 : 4, h === s.held ? '#6ad0ff' : '#b8c8d8');
    if (f.routen) { // Tore und Ziele kommen zuletzt, damit sie über Gegnern lesbar bleiben. Dazu die Strecke des Helden bis zu seinem Ziel.
      const h = s.held; if (h?.lebt && h.weg.length > 1) { g.beginPath(); g.moveTo(h.x * k, h.y * k); for (const p of h.weg) g.lineTo(p.x * k, p.y * k); g.lineWidth = 1.6; g.strokeStyle = '#6ad0ff'; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); }
      // Die Zeichen liegen auf einer eigenen Fläche. Schrift auf der sichtbaren Fläche zwänge den Browser jedes Mal, die ganze Seite neu auszurechnen.
      const an = new Set((s.front?.anzeige() ?? []).map((q) => q.tor)), was = `${[...an].sort()} ${k}`, z = this.zeichen ??= document.createElement('canvas');
      if (this.was !== was || this.wasFeld !== f) { this.was = was; this.wasFeld = f; z.width = this.c.width; z.height = this.c.height; const q = z.getContext('2d'); q.translate(ox, oy); sonderzeichen(q, f, k); frontzeichen(q, f, k, an); } g.drawImage(z, -ox, -oy);
    }
    const a = this.app.bild.ausschnitt(); if (a.length === 4) { g.beginPath(); a.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](Math.min(f.b, Math.max(0, x)) * k, Math.min(f.h, Math.max(0, y)) * k)); g.closePath(); g.lineWidth = 3; g.strokeStyle = '#000a'; g.stroke(); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke(); }
  }
}
