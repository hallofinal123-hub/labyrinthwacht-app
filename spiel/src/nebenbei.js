// Nebenbei spielen: Was geschieht, wenn man in ein anderes Fenster klickt, das Fenster klein macht oder das Spiel am Handy als kleines Bild schwebt.
// Die Apps reichen dafür `window.Geraet` herein. Ältere Apps und der Browser können weniger, dort fehlen die Knöpfe einfach.
export const FENSTER = [['voll', 'Vollbild', 'F11'], ['links', 'Linke Hälfte', 'F9'], ['rechts', 'Rechte Hälfte', 'F10'], ['klein', 'Kleines Fenster', 'F8'], ['anderer', 'Anderer Bildschirm', '']];
const NACHKLICK = 250; // so lange nach dem Zurückkommen (Millisekunden) gilt ein Klick noch als der, der das Fenster nach vorn geholt hat

export class Nebenbei {
  /** `umgebung` lässt sich in Tests ersetzen. */
  constructor(app, { wahl = 'weiter', geraet = globalThis.Geraet, uhr = () => performance.now(), imFokus = () => document.hasFocus() } = {}) {
    Object.assign(this, { app, geraet, uhr, imFokus, wahl: wahl === 'pause' ? 'pause' : 'weiter', fern: false, weg: false, schwebt: false, gewollt: false, gehalten: false, zurueckUm: -1e9, schluckt: false, gemeldet: '', stand: {} });
  }
  /** Kann diese App ihr Fenster stellen (PC)? */
  get stellbar() { return !!this.geraet?.fenster; }
  /** Kann diese App als kleines Bild schweben (Android)? */
  get kannSchweben() { return !!this.geraet?.kannSchweben?.(); }
  stelle(wahl) { this.wahl = wahl === 'pause' ? 'pause' : 'weiter'; this.pruefe(); }

  /** Ein anderes Fenster ist vorn (fern), oder unseres ist gar nicht mehr zu sehen (weg). */
  wechsle({ fern = this.fern, weg = this.weg }) {
    if (this.fern && !fern) this.zurueckUm = this.uhr(); if (fern === this.fern && weg === this.weg) return; this.fern = fern; this.weg = weg; this.pruefe();
  }
  /** Hält an, wenn niemand zusieht, und läuft von selbst weiter. Eine eigene Pause bleibt eine Pause. */
  pruefe() {
    const a = this.app, halt = this.weg || (this.fern && this.wahl === 'pause' && !this.schwebt);
    if (halt && a.laeuft && !a.pause) { a.pause = true; this.gehalten = true; } else if (!halt && this.gehalten) { this.gehalten = false; a.pause = false; }
    a.takt?.stelleFern(this.fern); a.ton?.stelleFern(this.fern && a.laeuft); a.wecke?.();
  }
  /** Der Klick, der das Fenster nur nach vorn holt, darf nichts bauen. Liefert, ob dieses Ereignis verschwinden soll. */
  schlucke(art, zeiger, laeuft) {
    if (art === 'pointerdown') this.schluckt = zeiger === 'mouse' && laeuft && (!this.imFokus() || this.uhr() - this.zurueckUm < NACHKLICK);
    return this.schluckt;
  }

  /** Sagt der Handy-App, ob beim Verlassen ein kleines Bild sinnvoll ist und welche Knöpfe es braucht. Meldet nur Änderungen. */
  melde(kampf, haelt) {
    if (!this.geraet?.lage) return; const a = this.app, darf = a.laeuft && !haelt && (this.wahl === 'weiter' || this.gewollt || this.schwebt) && !a.spiel.vorbei, k = [darf, a.pause, darf && !kampf]; if (`${k}` === this.gemeldet) return; this.gemeldet = `${k}`; this.geraet.lage(...k);
  }
  /** Der Knopf „Jetzt klein machen“ in der Handy-App. Er gilt auch, wenn das Spiel sonst pausieren soll. Bleibt das kleine Bild aus, erfährt es `beiNein`. */
  macheKlein(kampf, beiNein = () => {}, warte = (f, ms) => setTimeout(f, ms)) {
    const g = this.geraet; if (!g?.schwebe) return; if (g.bildErlaubt && !g.bildErlaubt()) { beiNein(); return; }
    this.gewollt = true; this.gemeldet = ''; this.melde(kampf, false); g.schwebe(); warte(() => { this.gewollt = false; if (!this.schwebt) beiNein(); }, 2500);
  }
  /** Sagt der Handy-App, wie breit und hoch das Feld ist, damit das kleine Bild keine Ränder hat. Ältere Apps kennen das nicht. */
  form(b, h) { const k = `${b}x${h}`; if (!this.geraet?.form || k === this.formNr) return; this.formNr = k; this.geraet.form(Math.round(b * 100), Math.round(h * 100)); }
}
