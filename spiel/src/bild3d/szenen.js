// Je Karte ein kleiner Ort zum Wiedererkennen: was in der Ruhe zu entdecken ist und was sich bei Gefahr ändert.
// Alles nutzt die vorhandenen Teilchen und Lichthöfe und entfällt bei Last zuerst.
import { weich as fleckbild } from './texturen.js';
import * as T from '../../lib/three.min.js';

const z = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
/** Wahrzeichen, die eine Szene braucht. */
const ORT = { frost: ['eisnadel'], duene: ['obelisk', 'ruine'], glut: ['basalt'], moor: ['irrlaterne'], herbst: ['ruine'], sterne: ['sternkristall', 'schwebfels'], kueste: ['pfahl'] };

export class Szenen {
  constructor(gelaende, art) {
    this.g = gelaende; this.art = art; this.nah = {}; const tor = gelaende.tore[0], bx = gelaende.b / 2, hz = gelaende.h / 2;
    // Bevorzugt, was nah am Feld steht: dort sieht man es auch im Handyausschnitt.
    for (const n of ORT[art] ?? []) this.nah[n] = (gelaende.orte[n] ?? []).filter(([x, , y]) => Math.abs(x) < bx + 2.6 && Math.abs(y) < hz + 2.4).sort((a, b) => Math.hypot(a[0] - tor.x, a[2] - tor.z) - Math.hypot(b[0] - tor.x, b[2] - tor.z)).slice(0, 5);
    this.uhr = z(2, 6); this.boeZeit = 0;
    if (art === 'moor' && this.nah.irrlaterne.length) { // der Teich, der einer Laterne am nächsten liegt, trägt ihr Spiegelbild
      let best = null; for (const t of gelaende.teiche) for (const [x, , y] of gelaende.orte.irrlaterne) { const l = Math.hypot(x - t.x, y - t.z); if (!best || l < best.l) best = { l, t, x, y }; }
      if (best) { const { t, x, y, l } = best, r = Math.min(l, t.r * 0.5); gelaende.laterne.value.set(t.x + (x - t.x) / (l || 1) * r, t.z + (y - t.z) / (l || 1) * r, 0, 0); this.laterne = true; }
    }
    if (art === 'wald') { // Sonnenfleck, in dem das erste Reh steht
      const reh = gelaende.leben.platz('reh'); if (reh) { const m = this.fleck = new T.Mesh(new T.PlaneGeometry(3, 2.5), new T.MeshBasicMaterial({ map: fleckbild(), color: '#ffcf7a', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(reh.x, gelaende.hoehe(reh.x, reh.z) + 0.06, reh.z); m.renderOrder = 2; gelaende.gruppe.add(m); }
    }
  }
  /** Beim Wellenstart einmal. */
  gefahr() { this.boeZeit = 2.2; if (this.art === 'herbst') this.g.leben.steigeAuf(); }

  male(b, w, dt) {
    const { art, nah, g } = this, voll = b.art.zierde, f = b.effekte, ruhe = (1 - w.gefahr) * (w.ruhig ? 0 : 1); this.boeZeit = Math.max(0, this.boeZeit - dt);
    if (this.fleck) this.fleck.material.opacity = 0.3 * (1 - w.gefahr) * (1 - w.tag * 0.8);
    if (art === 'glut') g.kruste.value += (w.gefahr - g.kruste.value) * Math.min(1, dt * 0.7);
    if (this.laterne) { const l = g.laterne.value; l.z = b.guete.stufe >= 2 ? 0 : 0.95 * (1 - 0.35 * w.dicht); if (!w.ruhig && !(w.gefahr > 0.05 && w.auftakt > 0)) l.w += dt * 1.6 * w.rand; } // beim Wellenstart steht das Spiegelbild einen Augenblick still
    if (voll < 0.4 || w.ruhig || w.dicht > 0.75) return; const oft = (n) => Math.random() < dt * n * voll, eines = (l) => l?.[Math.floor(z(l.length))];
    if (art === 'frost') {
      if (ruhe > 0.3 && oft(9)) { const o = eines(nah.eisnadel); if (o) f.staub.neu(o[0] + z(-0.5, 0.2), o[1] + z(0.1, 0.5), o[2] + z(-0.4, 0.4), '#f4f9ff', { v: [z(0.15, 0.4), 0.05, z(-0.1, 0.1)], l: 1.6, r: 0.16, wachs: 0.1, a: 0.5 * ruhe }); }
      if (this.boeZeit > 0 && oft(60)) { const v = this.boeZeit > 1 ? 1 : -1, x = v * (g.b / 2 + z(0.6, 1.2)), y = -g.h / 2 + z(0.05, 0.6) * g.h; f.staub.neu(x, g.hoehe(x, y) + 0.3, y, '#ffffff', { v: [-v * z(0.8, 1.7), 0.35, z(0.1, 0.5)], g: 0.7, l: 1.3, r: 0.2, wachs: 0.14, a: 0.55 }); }
    } else if (art === 'duene' && this.boeZeit > 0 && oft(40)) { const o = nah.ruine[0] ?? nah.obelisk[0]; if (o) f.staub.neu(o[0] + z(-0.05, 0.05), o[1] + 0.85, o[2] + 0.28, '#e8cf9a', { v: [z(-0.05, 0.05), -0.2, 0.05], g: 1.6, l: 0.9, r: 0.08, a: 0.8 }); }
    else if (art === 'glut' && w.gefahr > 0.3 && oft(7)) { const t = eines(g.teiche); if (t) f.licht.neu(t.x + z(-0.8, 0.8) * t.r, 0.95, t.z + z(-0.8, 0.8) * t.r, '#ff7a2a', { v: [0, 0.35, 0], l: 1.4, r: 0.5, a: 0.3 * w.gefahr }); }
    else if (art === 'klamm' && g.rad && ruhe > 0.2 && oft(8)) { const o = g.rad.position; f.staub.neu(o.x + z(0.45, 0.95), o.y + z(0.2, 0.7), o.z + z(-0.2, 0.2), '#d8f0f8', { g: 3, l: 0.6, r: 0.05, a: 0.8 }); }
    else if (art === 'herbst' && ruhe > 0.3 && oft(2.2 + 7 * w.auftakt)) { const o = eines(nah.ruine); if (o) { const a = z(6.28); f.staub.neu(o[0] + Math.cos(a) * 0.8, o[1] + z(0.1, 0.5), o[2] + Math.sin(a) * 0.6, ['#e8842a', '#d8b03a', '#c8502a'][Math.floor(z(3))], { v: [-Math.cos(a) * 0.25, -0.03, -Math.sin(a) * 0.2], l: 2, r: 0.1, a: 0.9 }); } }
    else if (art === 'sterne' && g.leben.gelandet && oft(10)) { const o = g.leben.gelandet, q = w.uhr * 0.9; f.licht.neu(o.x + Math.sin(q) * 0.16, o.y - 0.1 - 0.35 * (0.5 + 0.5 * Math.sin(q * 0.7)), o.z + 0.12, ['#ffe27a', '#d8a8ff', '#8ac8ff'][Math.floor(z(3))], { l: 0.8, r: 0.3, a: 0.4 * ruhe }); }
  }
}
