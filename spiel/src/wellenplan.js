// Der Rhythmus nach Welle 30: Je fünf Wellen zwei Aufgaben, eine gemischte Welle, eine ruhige und der Boss.
// Alles folgt nur aus Wellennummer und Karte. Vorschau und Welle lesen denselben Plan, und nach dem Laden steht dort dasselbe.
const summe = (text) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7);

export class Wellenplan {
  constructor(endlos) { this.e = endlos; this.d = endlos.d.rhythmus; this.karte = summe(endlos.spiel.daten.karte.name ?? ''); this.da = new Map(); }
  wurf(n, salz = 0) { let z = (n * 7919 + salz * 104729 + this.karte) % 2147483647; for (let i = 0; i < 3; i++) z = z * 16807 % 2147483647; return z; }

  /** Was die Welle n (nach den festen) vorhat: { thema, gruppen, gesetz, anteil }. `gesetz` ist der Name aus endlos.json. */
  welle(n) { if (!this.da.has(n)) this.da.set(n, this.baue(n)); return this.da.get(n); }

  /** Rolle einer Welle im Fünferblock. Der erste Block beginnt ruhig genug, um Neues auszuprobieren. */
  rolle(n) {
    const k = n - this.e.fest.length - 1, block = Math.floor(k / 5), platz = k % 5; if (platz === 4) return { art: 'boss', block };
    const folgen = this.d.folgen, folge = block ? folgen[(this.karte + block) % folgen.length] : this.d.anfang, art = folge[platz], themen = Object.keys(this.d.themen);
    return { art, block, thema: art === 'aufgabe' ? themen[(this.karte + 2 * block + folge.slice(0, platz).filter((q) => q === 'aufgabe').length) % themen.length] : null };
  }

  baue(n) {
    const { e } = this, r = this.rolle(n), k = n - e.fest.length, mehr = (g, f = 1) => ({ ...g, anzahl: Math.max(1, Math.min(g.max ?? e.d.mengeMax, Math.round(g.anzahl * (1 + e.d.mengeJeWelle * k) * f))) });
    if (r.art === 'boss') {
      const l = e.d.bosse[n % 10 ? 'klein' : 'gross'], nr = Math.floor(k / 10) - (n % 10 ? 0 : 1), boss = l[nr % l.length], vor = this.d.vorboss[(this.karte + r.block) % this.d.vorboss.length];
      return { art: 'boss', thema: this.d.boss[boss] ?? null, gruppen: [mehr(vor), { art: boss, anzahl: 1, abstand: 5, ab: 4 }], gesetz: null, anteil: 1 };
    }
    if (r.thema) { const t = this.d.themen[r.thema]; return { art: r.art, thema: { id: r.thema, ...t }, gruppen: t.trupps[(this.karte + r.block) % t.trupps.length].map((g) => mehr(g)), gesetz: t.gesetze[this.wurf(n, 2) % t.gesetze.length], anteil: t.anteil ?? 1 }; }
    // Gemischte und ruhige Wellen meiden alles, was die Nachbarwellen schon zur Aufgabe machen.
    const nahe = new Set([n - 1, n + 1].filter((m) => m > e.fest.length && this.rolle(m).thema).flatMap((m) => this.d.themen[this.rolle(m).thema].trupps.flat().map((g) => g.art)));
    const q = this.d[r.art], frei = q.trupps.filter((t) => t.every((g) => !nahe.has(g.art))), l = frei.length ? frei : q.trupps;
    return { art: r.art, thema: { id: r.art, name: q.name, satz: q.satz, rat: q.rat }, gruppen: l[this.wurf(n) % l.length].map((g) => mehr(g)), gesetz: q.gesetze[this.wurf(n, 2) % q.gesetze.length], anteil: q.anteil ?? 1 };
  }
}
