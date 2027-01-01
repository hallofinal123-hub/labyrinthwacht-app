// Kurze Anleitung im Spiel. Jeder Schritt wartet, bis der Spieler ihn getan hat, oder auf „Weiter“.
const $ = (id) => document.getElementById(id);
const FINGER = matchMedia('(pointer: coarse)').matches;
/** text, wohin gezeigt wird und woran man merkt, dass der Schritt geschafft ist. */
const SCHRITTE = [
  { text: `Ziehe einen Turm aufs Feld. ${FINGER ? 'Oder tippe ihn an und dann zweimal auf dasselbe Feld.' : 'Oder klicke ihn an und dann auf ein Feld.'}`, zeigt: '#auswahl', fertig: (s) => s.tuerme.length > 0 },
  { text: 'Türme sind Mauern: Baue so, dass die Gegner Umwege laufen.', zeigt: '#auswahl', fertig: (s) => s.tuerme.length > 2 },
  { text: 'Tippe auf ein freies Feld: Dein Held läuft hin und kämpft von allein.', fertig: (s, ui, a) => s.held && (s.held.x - a.x) ** 2 + (s.held.y - a.y) ** 2 > 0.6 },
  { text: 'Hier sagst du deinem Helden, ob er Gegner verfolgt, eine Stelle hält oder zwischen zwei Punkten patrouilliert.', zeigt: '#befehl', fertig: (s, ui) => ui.trupp.offen },
  { text: `Tippe auf ein leuchtendes Zeichen: So lernt dein Held eine Fähigkeit.`, zeigt: '#faehig', fertig: (s) => s.held?.gelernt.some((n) => n > 0) },
  { text: FINGER ? 'Mit zwei Fingern vergrößerst du das Feld. Tippe auf einen Turm, um ihn auszubauen.' : 'Mit dem Mausrad vergrößerst du das Feld. Klicke auf einen Turm, um ihn auszubauen.', fertig: (s, ui) => ui.wahl || s.tuerme.some((t) => t.stufe) },
  { text: 'Alles bereit? Dann starte die erste Welle.', zeigt: '#los', fertig: (s) => s.welle > 0 },
];

export class Anleitung {
  constructor(app, ui) { this.app = app; this.ui = ui; this.nr = -1; $('lweiter').onclick = () => this.gehe(this.nr + 1); $('lzu').onclick = () => this.gehe(-1); new ResizeObserver(() => this.messe()).observe($('lehre')); }
  /** Heldenleiste und „Verfolgen“ rücken über die Anleitung, so hoch sie gerade ist. Beim Spielstart ist sie noch unsichtbar, deshalb misst der Beobachter. */
  messe() { if (this.laeuft) document.documentElement.style.setProperty('--lehre', `${$('lehre').offsetHeight + 14}px`); }
  get laeuft() { return this.nr >= 0; }
  starte() { this.gehe(0); }
  gehe(n) {
    document.querySelector('.zeigt')?.classList.remove('zeigt'); this.nr = n < SCHRITTE.length ? n : -1; $('lehre').hidden = !this.laeuft; if (!this.laeuft) { this.app.gelernt(); return; }
    const s = SCHRITTE[this.nr], h = this.app.spiel.held; this.anfang = h ? { x: h.x, y: h.y } : {}; $('ltext').textContent = s.text; $('lnr').textContent = `${this.nr + 1}/${SCHRITTE.length}`; if (s.zeigt) document.querySelector(s.zeigt).classList.add('zeigt');
  }
  pruefe() { if (this.laeuft && this.app.laeuft && SCHRITTE[this.nr].fertig(this.app.spiel, this.ui, this.anfang)) this.gehe(this.nr + 1); }
}
