// Was über die dreißig festen Wellen hinausgeht: Endlosspiel mit Wellengesetzen und Segen, dazu das freiwillige Wagnis.
// Alles hängt nur an der Wellennummer und der Karte. So ist jede Welle vorher sichtbar und nach dem Laden dieselbe.
import { Rueckblick } from './wellenblick.js';
import { Wellenplan } from './wellenplan.js';
import { spitzenteil } from './beute.js';

export class Endlos {
  constructor(spiel) { this.spiel = spiel; this.an = false; this.gewagt = false; this.auswahl = null; this.segen = {}; this.d = spiel.daten.endlos; this.rhythmus = new Wellenplan(this); this.rueckblick = new Rueckblick(spiel); }
  get fest() { return this.spiel.daten.wellen.wellen; }
  /** Feste, aber bunt wirkende Zahl zu einer Welle. */
  wurf(n, salz = 0) { let z = (n * 7919 + salz * 104729 + (this.spiel.daten.karte.name?.length ?? 5) * 1299709) % 2147483647; for (let i = 0; i < 3; i++) z = z * 16807 % 2147483647; return z; }
  istBoss(plan) { return plan.some((g) => this.spiel.daten.gegner[g.art].leben); }

  /** Gruppen der Welle n (ab 1). Nach den festen Wellen plant der Rhythmus. Wer die festen Wellen ändert, ändert so nicht das Endlosspiel. */
  plan(n) {
    if (this.spiel.front?.uebung) return this.spiel.front.uebung[n - 1]?.gruppen;
    if (this.spiel.uebung && n === this.fest.length) return this.spiel.uebung.plan;
    if (n <= this.fest.length) return this.fest[n - 1]; return this.an ? this.rhythmus.welle(n).gruppen : undefined;
  }
  /** Die Welle, wie sie wirklich kommt: Das Gesetz ist schon eingerechnet. Anzeige und Wellenstart lesen beide hier. */
  zug(n, gewagt = this.gewagt) {
    const plan = this.plan(n), menge = this.gesetz(n, gewagt)?.menge ?? 1; if (!plan || menge === 1) return plan;
    return plan.map((g) => ({ ...g, anzahl: Math.min(g.max ?? this.d.mengeMax, Math.max(1, Math.round(g.anzahl * menge))), abstand: g.abstand / menge }));
  }
  /** Rohes Leben einer Welle, ehe Grad, Karte und Wachstum dazukommen. */
  roh(plan) { const d = this.spiel.daten; return plan.reduce((n, g) => n + (g.anzahl ?? 1) * d.gegner[g.art].lp * (g.elite ? d.wellen.anfuehrer.lp : 1), 0); }
  /** So viel Leben hat die ganze Welle n im Endlosspiel. Es wächst von der letzten festen Welle ohne Boss an gleichmäßig. */
  gesamt(n) {
    const { grad, daten: { karte, gegner, wellen: v } } = this.spiel; let m = this.fest.length; while (m > 1 && this.istBoss(this.fest[m - 1])) m--;
    const p = this.fest[m - 1], roh = this.roh(p) + gegner[p[0].art].lp * (v.anfuehrer.lp - 1);
    return roh * (grad.lpEndlos ?? grad.lp ?? 1) * (karte.lp ?? 1) * v.wachstum ** (Math.min(m, v.spaetAb) - 1) * v.wachstumSpaet ** Math.max(0, m - v.spaetAb) * this.d.wachstum ** (n - m);
  }
  /** Gibt jedem Gegner einer Endloswelle seinen Anteil am Gesamtleben. Gesetze ändern, wie es verteilt ist, nicht wie viel es ist. Flieger bekommen weniger: Ihre Route ist je nach Karte nur ein Viertel bis ein Siebtel so lang wie der Weg am Boden. */
  verteile(liste, n) {
    if (n <= this.fest.length || !liste.length) return; const d = this.spiel.daten, mal = this.gesamt(n) * this.rhythmus.welle(n).anteil * (this.gewagt && this.wagnisIn(n) ? this.d.wagnis.spaet.leben : 1) / this.roh(liste);
    for (const g of liste) g.lp = mal * (d.gegner[g.art].flug && !d.gegner[g.art].leben ? this.d.luftanteil : 1) * d.gegner[g.art].lp * (g.elite ? d.wellen.anfuehrer.lp : 1);
  }
  /** Das Gesetz der Welle n: im Endlosspiel immer außer bei Bossen, sonst nur, wenn du das Wagnis eingehst. */
  gesetz(n, gewagt = this.gewagt) { const p = this.plan(n); if (!p || this.istBoss(p) || (n <= this.fest.length && !(gewagt && this.wagnisIn(n)))) return null; if (n > this.fest.length) return gewagt && this.wagnisIn(n) ? this.doppelt(n) : this.d.gesetze[this.rhythmus.welle(n).gesetz]; const l = Object.keys(this.d.gesetze); return this.d.gesetze[l[this.wurf(n, 2) % l.length]]; }

  // ---------- Heldenkraft ----------
  /** Türme wachsen im Endlosspiel mit jeder Verstärkung um ein Vielfaches, Helden nur in kleinen Schritten. Darum wächst auch der Schaden der Helden mit jeder Welle nach `ab`. Einmal je Welle gerechnet. */
  get heldenkraft() { const w = this.spiel.welle; if (!this.an) return 1; if (this.kraftWelle !== w) { this.kraftWelle = w; const k = this.d.heldenkraft; this.kraft = k.je ** Math.max(0, w - k.ab); } return this.kraft; }
  /** So viel vom Schaden, den ein Held einstecken müsste, prallt in späten Wellen ab. */
  get heldenschutz() { const k = this.d.heldenkraft; return this.an ? Math.min(k.schutzMax, Math.max(0, this.spiel.welle - k.ab) * k.schutz) : 0; }

  // ---------- Gold um Welle 100 ----------
  /** Verstärkungen werden mit jedem Mal teurer, das Gold wächst nur gleichmäßig. Ab `ab` bringt jede Welle deshalb etwas mehr, höchstens `max`. Gilt für Beute und Wellenlohn der Welle n. */
  goldmal(n) { const k = this.d.spaetgold; return this.an ? 1 + Math.min(k.max, Math.max(0, n - k.ab) * k.je) : 1; }

  // ---------- Wagnis ----------
  /** Zwei Gesetze auf einmal: das der Welle und ein zweites. Je Welle einmal gebaut. */
  doppelt(n) {
    if (this.doppel?.n === n) return this.doppel.g; const G = this.d.gesetze, k = this.rhythmus.welle(n).gesetz, l = Object.keys(G).filter((q) => q !== k), a = G[k], b = G[l[this.wurf(n, 5) % l.length]], mal = (w) => (a[w] ?? 1) * (b[w] ?? 1);
    const g = { ...a, ...b, name: `${a.name} und ${b.name}`, text: `${a.text} ${b.text} Die Welle hält dazu ${Math.round((this.d.wagnis.spaet.leben - 1) * 100)} % mehr aus.`, zweites: b.name }; for (const w of ['tempo', 'menge', 'lp', 'gold', 'kalt']) if (a[w] || b[w]) g[w] = mal(w); this.doppel = { n, g }; return g;
  }
  /** Der Lohn für das Wagnis in Welle n. Spät gibt es dazu reihum ein Spitzenteil, eine Rune oder einen Stein. */
  lohnFuer(n) { const w = this.d.wagnis, s = this.spiel, p = n > this.fest.length ? w.spaet : null; return { gold: p ? p.goldJeWelle * n : w.gold + w.goldJeWelle * n, splitter: s.held ? (p ?? w).splitter : 0, ...(p && s.held ? { preis: p.preise[Math.floor(n / w.alle) % p.preise.length] } : {}) }; }
  zahlePreis(art) {
    const s = this.spiel, p = this.d.wagnis.spaet, h = s.held, x = h.x, y = h.y; if (art === 'rune') s.melde('rune', { x, y, rune: h.werk.fundRune(p.rune) }); if (art === 'teil') spitzenteil(s, p.plus);
    if (art === 'stein') { const l = Object.keys(s.daten.edelsteine.arten), k = l[this.wurf(s.welle, 6) % l.length], code = `${k}${p.stein}`; s.steine.gib(code); s.melde('steinfund', { x, y, code, farbe: s.daten.edelsteine.arten[k].farbe }); }
  }
  wagnisIn(n) { if (n > this.fest.length) return this.an && n >= this.d.wagnis.spaet.ab && n % this.d.wagnis.alle === 0 && !this.istBoss(this.plan(n)); const w = this.d.wagnis, p = n <= this.fest.length && this.fest[n - 1]; return !!p && n >= w.ab && n % w.alle === 0 && !this.istBoss(p); }
  /** Angebot vor der nächsten Welle: Gesetz und Lohn, sonst null. */
  get angebot() { const s = this.spiel, n = s.welle + 1; return s.zustand === 'bauen' && this.wagnisIn(n) ? { gesetz: this.gesetz(n, true), ...this.lohnFuer(n) } : null; }
  wage() { if (!this.angebot) return false; this.gewagt = !this.gewagt; return true; }
  /** Nach geschaffter Welle: Lohn auszahlen, Segen anbieten. */
  schliesseAb() {
    const s = this.spiel, r = this.rueckblick.schliesse(s.welle); if (r) s.melde('rueckblick', r); if (this.lohn) { s.gold += this.lohn.gold; if (s.held) s.held.splitter += this.lohn.splitter; s.melde('wagnis', this.lohn); if (this.lohn.preis) this.zahlePreis(this.lohn.preis); s.relikte.fund('wagnis'); s.steine.fund('wagnis'); } this.lohn = null; this.gewagt = false;
    if (this.an && s.welle % this.d.segenAlle === 0) this.biete();
  }
  beginne() { const s = this.spiel, n = s.welle; this.aktiv = this.gesetz(n); this.lohn = this.aktiv && this.gewagt && this.wagnisIn(n) ? this.lohnFuer(n) : null; }

  // ---------- Endlosspiel und Segen ----------
  /** Nach dem Sieg weiterspielen. */
  starte() { const s = this.spiel; if (s.zustand !== 'gewonnen') return false; this.an = true; s.zahleRunde(); s.zustand = 'bauen'; s.countdown = null; this.schliesseAb(); return true; }
  biete() { const l = Object.keys(this.d.segen).filter((k) => this.spiel.held || !['held', 'leib', 'splitter'].includes(k)); this.auswahl = []; while (this.auswahl.length < 3) this.auswahl.push(l.splice(Math.floor(this.spiel.zufall() * l.length), 1)[0]); }
  waehle(k) {
    if (!this.auswahl?.includes(k)) return false; const s = this.spiel, w = this.d.segen[k].wert; this.auswahl = null; this.segen[k] = (this.segen[k] ?? 0) + 1;
    if (k === 'stadt') { s.leben += w; s.maxLeben = Math.max(s.maxLeben, s.leben); } if (k === 'schatz') s.gold += w * s.welle; if (k === 'wald') s.holz += w; if (k === 'splitter') s.held.splitter += w; for (const h of s.helden) h.rechne(); return true;
  }
  bonus(k) { return (this.segen[k] ?? 0) * this.d.segen[k].wert; }

  sichere() { return this.an || this.gewagt ? { endlos: { an: this.an, gewagt: this.gewagt, auswahl: this.auswahl, segen: { ...this.segen } } } : {}; }
  lade(d) { if (!d) return; this.an = !!d.an; this.gewagt = !!d.gewagt; this.segen = Object.fromEntries(Object.entries(d.segen ?? {}).filter(([k, n]) => this.d.segen[k] && n > 0)); this.auswahl = d.auswahl?.every((k) => this.d.segen[k]) ? d.auswahl : null; }
}
export const WAGNISPREIS = { teil: 'Spitzenteil +3', rune: 'Rune IV', stein: 'Stein strahlend' };
