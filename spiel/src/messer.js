// Diagnose für Neugierige, einzuschalten unter „Grafik und Ton“: Bildabstand und die Rechenzeit von Simulation, Zeichenaufruf und Anzeige.
// Das ist reine Prozessorzeit. Was die Grafikkarte danach noch braucht, zeigt sich nur im Bildabstand.
const LAENGE = 600, REIHEN = ['abstand', 'simulation', 'zeichnen', 'anzeige'], NAMEN = { abstand: 'Bildabstand', simulation: 'Simulation', zeichnen: 'Zeichnen', anzeige: 'Anzeige' };
const zahl = (n) => n.toFixed(1).replace('.', ',');

export class Messer {
  constructor(ort) { this.ort = ort; this.reihen = Object.fromEntries(REIHEN.map((k) => [k, new Float32Array(LAENGE)])); this.neu(); }
  neu() { this.zuletzt = 0; this.gezeigt = 0; this.n = 0; this.spaet = new Uint8Array(LAENGE); }
  zeige(an) { this.ort.hidden = !an; this.ort.textContent = ''; this.neu(); }
  /** Mittel und 95. Perzentil einer Reihe über die letzten Bilder. */
  werte(k) { const l = Math.min(this.n, LAENGE), a = this.reihen[k].slice(0, l).sort(); let s = 0; for (const q of a) s += q; return { mittel: l ? s / l : 0, p95: l ? a[Math.min(l - 1, Math.ceil(l * 0.95) - 1)] : 0 }; }
  get verspaetet() { const l = Math.min(this.n, LAENGE); let s = 0; for (let i = 0; i < l; i++) s += this.spaet[i]; return l ? s / l : 0; }
  /** Alle Zeiten in Millisekunden. `soll` ist der angestrebte Bildabstand. Schreibt höchstens einmal je Sekunde. */
  melde(jetzt, teile, soll = 1000 / 60, stufe = 'Draufsicht') {
    const abstand = jetzt - this.zuletzt; if (!this.zuletzt || abstand > 3000) { this.neu(); this.zuletzt = this.gezeigt = jetzt; return; } // nach einer Pause neu anfangen
    this.zuletzt = jetzt; const i = this.n++ % LAENGE; this.reihen.abstand[i] = abstand; this.reihen.simulation[i] = teile.simulation; this.reihen.zeichnen[i] = teile.zeichnen; this.reihen.anzeige[i] = teile.anzeige; this.spaet[i] = abstand > soll * 1.5 ? 1 : 0;
    if (jetzt - this.gezeigt < 1000) return; this.gezeigt = jetzt; const a = this.werte('abstand');
    this.ort.textContent = [`${Math.round(1000 / a.mittel)} Bilder/s · ${stufe}`, 'in ms: Mittel / 95 von 100 Bildern unter', ...REIHEN.map((k) => { const w = this.werte(k); return `${NAMEN[k]} ${zahl(w.mittel)} / ${zahl(w.p95)}`; }), `${Math.round(this.verspaetet * 100)} % deutlich verspätet`].join('\n');
  }
}
