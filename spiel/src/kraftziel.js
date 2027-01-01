// Zielen mit den Kräften legendärer Schmiedestücke: Knopf, Vorschau auf dem Feld, dann wirken. Abbrechen kostet nichts.
import { kraftWerte } from './kraefte.js';
import { landeplatz } from './legendenkraft.js';
import { neben, weit } from './kunsthilfe.js';

/** Welche Form die Vorschau hat und wie breit die Bahn trifft. */
const BAHN = { mFalke: 2.6, mLeuchtspur: 0, mLanze: 0 };

export class Kraftziel {
  constructor(ui) { this.ui = ui; this.an = null; this.ort = null; }
  get spiel() { return this.ui.app.spiel; }

  /** Knopf der Kraft. Kräfte ohne Zielwahl wirken sofort, die anderen öffnen die Vorschau. */
  waehle(h, k) {
    if (this.an?.k.id === k.id) { this.lass(); this.ui.sage('Abgebrochen, die Kraft bleibt bereit'); return; }
    this.lass(); const grund = h.kraftHindernis(k); if (!k.k.ziel || grund) { const r = grund ? { grund } : h.wirkeKraft(k); this.ui.sage(r.ok ? k.id : `${k.id}: ${r.grund}`); return; }
    this.ui.abwahl(); this.an = { h, k }; this.ort = null; this.ui.sage(`${k.id}: ${k.k.ziel === 'turm' ? 'Tippe einen Angriffsturm an' : 'Tippe das Ziel an'}. Der Knopf bricht ab.`);
  }
  lass() { const war = !!this.an; this.an = this.ort = null; return war; }
  /** Fällt der Held oder legt er das Stück ab, endet auch das Zielen. */
  pruefe() { const a = this.an; if (a && (!a.h.lebt || a.h.spiel !== this.spiel || this.spiel.held !== a.h || !a.h.kraefte.some((k) => k.id === a.k.id) || a.h.kraftHindernis(a.k))) this.lass(); }
  zeige(p) { if (this.an) this.ort = p; }
  /** Tipp aufs Feld. true: Der Tipp galt der Kraft. */
  nimm(p) {
    this.pruefe(); if (!this.an) return false; const { h, k } = this.an, t = k.k.ziel === 'turm' ? this.turm(p) : null; if (k.k.ziel === 'turm' && !t) { this.ui.sage('Das ist kein Angriffsturm. Tippe einen an oder brich mit dem Knopf ab.'); return true; }
    const r = h.wirkeKraft(k, false, t ?? p); this.ui.sage(r.ok ? k.id : `${k.id}: ${r.grund}`); if (r.ok) this.lass(); return true;
  }
  turm(p) { return this.spiel.tuerme.filter((t) => t.daten.typ && !t.daten.strahl && !t.daten.wachen && weit(t, p) < 1.1).sort((a, b) => weit(a, p) - weit(b, p))[0] ?? null; }

  /** Was die Bilder zeigen: Reichweite um den Helden, dazu Bahn, Landeplatz oder Turm und die getroffenen Gegner. */
  bild() {
    this.pruefe(); if (!this.an) return null; const { h, k } = this.an, f = kraftWerte(h, k.k), s = this.spiel, p = this.ort, b = { von: h, farbe: k.farbe, weite: k.k.ziel === 'turm' ? 0 : f.weite, ok: true, trifft: [] };
    if (k.k.ziel === 'turm') { b.tuerme = s.tuerme.filter((t) => t.daten.typ && !t.daten.strahl && !t.daten.wachen); b.turm = p && this.turm(p); return b; }
    if (!p) return b;
    if (f.art in BAHN) { const l = f.lang ?? f.weite, a = Math.atan2(p.y - h.y, p.x - h.x), zx = h.x + Math.cos(a) * l, zy = h.y + Math.sin(a) * l, breit = BAHN[f.art] || f.breit; b.bahn = { zx, zy, breit }; b.trifft = s.gegner.aktiv.filter((g) => !g.weg && (f.art === 'mLanze' ? !g.daten.flug && s.zielbar(g) : f.art === 'mFalke' ? g.daten.flug && s.zielbar(g) : s.zielbar(g)) && neben(g, h.x, h.y, zx, zy) <= breit).slice(0, f.zahl ?? 40); return b; }
    b.platz = landeplatz(h, p, f.weite); b.ok = !!b.platz; b.platz ??= p; return b;
  }
}
