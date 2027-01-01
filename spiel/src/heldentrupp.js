// Die Heldenbilder am Feldrand: wechseln, beide zugleich schicken und Befehle geben. Jedes Bild behält seinen Platz.
import { merkeBild } from './heldenzeilen.js';
import { zeichen } from './zeichen.js';
import { BEFEHLE } from './befehl.js';
/** So viele Helden kämpfen höchstens zusammen. */
const PLAETZE = [0, 1, 2, 3];
const $ = (id) => document.getElementById(id);

export class Heldentrupp {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.beide = false; this.offen = false; this.punkte = null;
    $('befehle').innerHTML = Object.entries(BEFEHLE).map(([k, b]) => `<button data-b="${k}">${zeichen(b.zeichen, b.farbe)}<span><b>${b.name}</b><small>${b.text}</small></span></button>`).join('') + `<button data-b="spart">${zeichen('sanduhr', '#ffd24a')}<span><b></b><small>Zaubern Begleiter von selbst, warten sie damit, bis ein Boss kommt.</small></span></button>`;
    for (const i of PLAETZE) $(`trupp${i}`).onclick = () => this.waehle(i);
    $('beide').onclick = () => { this.beide = !this.beide; this.ui.sage(this.beide ? `Befehle gelten jetzt für ${this.app.spiel.helden.length > 2 ? 'alle' : 'beide'} Helden` : `Befehle gelten nur für ${this.app.spiel.held.daten.name}`); };
    $('befehl').onclick = () => { this.offen = !this.offen; this.punkte = null; }; $('befehle').onclick = (e) => { const k = e.target.closest('[data-b]')?.dataset.b; if (k) this.gib(k); };
  }
  /** Für wen Befehle gelten. */
  get gemeint() { const s = this.app.spiel; return this.beide && s.helden.length > 1 ? s.helden : s.held ? [s.held] : []; }
  schliesse() { this.offen = false; this.punkte = null; }

  /** Ein Tipp lenkt den Helden. Wird er schon gelenkt, rückt er ins Bild. */
  waehle(i) { const s = this.app.spiel, h = s.helden[i]; this.schliesse(); if (!h) return; if (h === s.held) this.ui.zeigeHeld(); else this.ui.fenster.wechsleHeld(h); }

  gib(art) {
    this.offen = false; if (art === 'spart') { const l = this.gemeint, an = !l.every((h) => h.spart); for (const h of l) h.spart = an; this.ui.sage(`${this.wer()}: Stärkste Kraft ${an ? 'wartet auf einen Boss' : 'wirkt wieder von selbst'}`); return; } if (art === 'streife') { this.punkte = []; this.ui.abwahl(); this.ui.sage('Patrouille: Tippe auf den ersten Punkt', 6000); return; }
    for (const h of this.gemeint) h.befehl.gib(art); this.ui.sage(`${this.wer()}: ${BEFEHLE[art].name}`);
  }
  wer() { const l = this.gemeint; return l.length > 2 ? 'Alle Helden' : l.length > 1 ? 'Beide Helden' : l[0]?.daten.name ?? ''; }
  /** Nimmt einen Punkt der Patrouille entgegen. false: es wird gerade keine festgelegt. */
  nimmPunkt({ x, y }) {
    if (!this.punkte) return false; const f = this.app.spiel.feld; if (!f.innen(x, y) || f.zu[f.i(x, y)]) { this.ui.sage('Dort steht etwas im Weg. Nimm ein freies Feld.', 4000); return true; }
    if (this.punkte.some((p) => p.x === x && p.y === y)) { this.ui.sage('Der zweite Punkt muss woanders liegen', 4000); return true; }
    this.punkte.push({ x, y }); this.app.bild.effekt('ziel', { x: x + 0.5, y: y + 0.5 }); if (this.punkte.length < 2) { this.ui.sage('Jetzt auf den zweiten Punkt', 6000); return true; }
    this.gemeint.forEach((h, n) => { h.befehl.gib('streife', this.punkte); h.befehl.nach = n; }); this.ui.sage(`${this.wer()}: Patrouille läuft`); this.punkte = null; return true;
  }

  aktualisiere() {
    const s = this.app.spiel, da = s.helden.length, kl = $('trupp').classList, an = !!da && this.app.laeuft; if ($('trupp').hidden === an) $('trupp').hidden = !an; if (!an) return; if (da < 2) this.beide = false; if ($('beide').hidden !== da < 2) $('beide').hidden = da < 2;
    kl.toggle('zwei', da > 1); kl.toggle('drei', da > 2); kl.toggle('vier', da > 3); const alle = da > 2 ? 'Alle' : 'Beide'; if ($('beide').textContent !== alle) $('beide').textContent = alle; kl.toggle('waehlt', !!this.punkte); if ($('befehle').hidden === this.offen) $('befehle').hidden = !this.offen;
    for (const i of PLAETZE) {
      const h = s.helden[i], k = $(`trupp${i}`), [bild, zahl, balken] = k.children; k.hidden = da < 2 || !h; if (k.hidden) continue; const gelenkt = h === s.held, art = `${gelenkt || this.beide ? 'an' : ''}${h.lebt ? '' : ' tot'}${h.wartetAufWahl ? ' punkt' : ''}`;
      if (k._art !== art) { k._art = art; k.className = art; k.ariaPressed = gelenkt; k.ariaLabel = gelenkt ? `${h.daten.name} ins Bild rücken` : `${h.daten.name} lenken`; }
      if (k._held !== h) { k._held = h; bild.getContext('2d').clearRect(0, 0, 128, 128); this.app.bild.symbol(bild, `held-${h.id}`); this.app.passe?.(); merkeBild(h.id, bild); }
      const t = h.lebt ? `${h.stufe}` : `${Math.ceil(h.tot)} s`, w = `${Math.round(h.lp / h.maxLp * 50) * 2}%`; if (zahl.textContent !== t) zahl.textContent = t; if (k._w !== w) { k._w = w; balken.firstElementChild.style.width = w; }
    }
    const sp = $('befehle').lastElementChild.querySelector('b'), st = `Stärkste Kraft sparen: ${this.gemeint.length && this.gemeint.every((h) => h.spart) ? 'an' : 'aus'}`; if (sp.textContent !== st) sp.textContent = st; const b = BEFEHLE[s.held.befehl.art]; this.ui.setze('befehl', this.punkte ? '<b>Abbrechen</b>' : `${zeichen(b.zeichen, b.farbe)}<b>${b.name}</b>`); $('beide').classList.toggle('an', this.beide); $('beide').ariaPressed = this.beide;
  }
}
