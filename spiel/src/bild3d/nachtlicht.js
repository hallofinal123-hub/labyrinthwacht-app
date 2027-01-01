// Lichtstimmung der Nachtwache: Sonne, Himmel und Dunst wandern mit dem Spielfortschritt, Tor und Wachtfeuer antworten auf den Kampf.
import * as T from '../../lib/three.min.js';
import { boe } from '../nachtwache.js';
import { MASS, stimmung } from '../abend.js';
import { grundart } from './landschaften.js';

const BAUEN = [1.05, 1, 0.92], KAMPF = [0.92, 0.96, 1.06];
/** Heller Boden wirft mehr zurück und braucht weniger Schein, sonst brennt er aus. */
const SCHEIN = { frost: 0.42, duene: 0.7, kueste: 0.75 };
const misch = (a, b, t) => a + (b - a) * t;

export class Nachtlicht {
  constructor() { this.z = stimmung(0, 0, 1); this.grund = null; }
  /** Nimmt die Eigenfarben der Karte auf, sobald sie steht. */
  merke(b) {
    this.fuer = b.gelaende; this.mass = MASS[grundart(b.kartenart)] ?? 0.8; this.schein = SCHEIN[grundart(b.kartenart)] ?? 1; this.flicker = 0;
    this.grund = { sonne: b.sonne.color.clone(), stark: b.sonne.intensity, oben: b.himmel.color.clone(), unten: b.himmel.groundColor.clone(), hell: b.himmel.intensity, dunst: b.szene.fog.color.clone(), rueck: b.szene.background.clone(), ort: b.sonnenort.clone() };
  }
  male(b, w, dt) {
    if (this.fuer !== b.gelaende) this.merke(b); const g = this.grund, z = stimmung(w.tag, w.morgen, this.mass, this.z), k = w.gefahr, l = b.gelaende, r = w.rettung, sparsam = b.guete.stufe >= 2, h = this.schein;
    const farbe = (ziel, von, f, p) => ziel.setRGB(von.r * f[0] * p(0), von.g * f[1] * p(1), von.b * f[2] * p(2)), lage = (i) => misch(BAUEN[i], KAMPF[i], k), himmel = (i) => misch(1, KAMPF[i], k * 0.6);
    farbe(b.sonne.color, g.sonne, z.sonne, lage); b.sonne.intensity = g.stark * (1 - 0.04 * k - 0.06 * w.boss); farbe(b.himmel.color, g.oben, z.himmel, himmel); farbe(b.himmel.groundColor, g.unten, z.himmel, himmel); b.himmel.intensity = g.hell * (1 - 0.07 * w.boss);
    farbe(b.szene.fog.color, g.dunst, z.dunst, himmel); farbe(b.szene.background, g.rueck, z.dunst, himmel);
    const tief = Math.round(z.tief * 400) / 400; if (tief !== this.tief || this.ort !== b.sonnenort) { this.tief = tief; this.ort = b.sonnenort; b.sonnenort.set(g.ort.x, g.ort.y * tief, g.ort.z); b.schattenUhr = 0; } // tiefere Sonne, längere Schatten
    // Wachtfeuer: am Abend trägt sein Schein weiter. Es lodert, ohne zu blitzen.
    const t = w.uhr, f = w.ruhig ? 0 : Math.sin(t * 5.3) * 0.05 + Math.sin(t * 8.9 + 1) * 0.04 + Math.sin(t * 2.1) * 0.05, abend = Math.max(w.tag, 0.25) * (0.7 + 0.3 * this.mass), kern = (0.34 + 0.5 * abend) * (1 + f);
    l.nacht.value.set(kern * (1 - 0.2 * k) * h, r ? r.reicht / 8 : 0, r ? r.staerke * 0.85 * (0.45 + 0.55 * h) : 0); l.glut.intensity = (5.5 + 3.5 * abend) * (0.4 + 0.6 * h) * (1 + f * 1.4) + (r ? r.staerke * 2.5 : 0);
    l.spiegel.value.z = sparsam ? 0 : (0.3 + 0.75 * abend) * (1 + f) * (1 - 0.5 * w.dicht);
    // Nur die Tore, aus denen gleich jemand kommt, werfen ihr kühles Licht auf den Stein.
    for (let i = 0; i < l.torlampen.length; i++) { const q = w.tore[Math.min(l.lampentor?.[i] ?? i, w.tore.length - 1)]; l.torlampen[i].intensity = (3.2 + 5.5 * q) * h; } l.torlicht.value.set((0.2 + 0.85 * w.tore[0]) * (0.4 + 0.6 * h), (0.2 + 0.85 * w.tore[1]) * (0.4 + 0.6 * h));
    const f0 = b.spiel.feld, wege = f0.strassen ? [f0.wege(), null] : [f0.weg(), f0.nebenweg()]; if (r && this.kurve !== r) { this.kurve = r; l.licht.zeichne(...wege, r.punkte); } else if (!r && this.kurve) { this.kurve = null; l.licht.zeichne(...wege); }
    const wind = b.modelle.wind, still = b.art.wind && !w.ruhig ? w.rand * (1 - 0.35 * k) : 0; wind.stark.value = still; wind.boe.value.x = 0.35 + 1.15 * boe(t - 2.6) + 0.7 * w.auftakt; wind.boe.value.y = 0.35 + 1.15 * boe(t) + 0.7 * w.auftakt;
  }
}
