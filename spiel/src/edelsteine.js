// Edelsteine für Türme. Runen gehören dem Helden, Steine den Türmen. Ein Stein ist ein kurzer Text: Art und Güte, zum Beispiel „rubin2“.
// Einsetzen und Herausnehmen kostet nichts. Kein Stein geht verloren: Was aus einem Turm kommt, liegt danach wieder im Vorrat.
/** Wirkung eines Turms ohne Steine. */
export const LEER = Object.freeze({ schaden: 0, tempo: 0, bremse: 0, gift: 0, durch: 0, bannt: 0, weite: 0, trifft: false });
/** Grober Nutzen je Art für „Passend einsetzen“. */
const NUTZEN = { rubin: 1, topas: 0.98, smaragd: 0.9, amethyst: 0.6, saphir: 0.5, diamant: 0.55 };
export const liesStein = (code) => ({ art: code.slice(0, -1), guete: +code.at(-1) });

export class Edelsteine {
  constructor(spiel) { this.spiel = spiel; this.vorrat = {}; this.gekauft = 0; }
  get d() { return this.spiel.daten.edelsteine; }
  kennt(code) { const q = typeof code === 'string' ? liesStein(code) : {}; return !!this.d.arten[q.art] && q.guete >= 1 && q.guete <= this.d.guete.length; }
  /** Alle Codes, die im Vorrat liegen, beste Güte zuerst. */
  get liste() { return Object.keys(this.vorrat).filter((c) => this.vorrat[c] > 0).sort((a, b) => b.at(-1) - a.at(-1) || a.localeCompare(b)); }
  get zahl() { let n = 0; for (const c in this.vorrat) n += this.vorrat[c]; return n; }
  name(code) { const q = liesStein(code); return `${this.d.arten[q.art].name}, ${this.d.guete[q.guete - 1]}`; }
  text(code) { const q = liesStein(code), a = this.d.arten[q.art]; return a.text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => { const v = a.werte[k][q.guete - 1]; return p ? `${Math.round(v * 100)} %` : `${v}`.replace('.', ','); }); }

  /** Ab Stufe II fasst ein Turm einen Stein, ab Stufe V zwei. */
  plaetze(t) { return t.art === 'barrikade' || t.daten.held ? 0 : this.d.plaetze.filter((s) => t.stufe >= s).length; }
  /** Kann dieser Turm mit der Art etwas anfangen? */
  passt(t, art) {
    const d = t.daten; if (art === 'diamant') return !d.boden && !d.spiegelt; if (art === 'topas') return !!d.typ || !!d.tor || !!d.aura; if (art === 'rubin') return !!d.typ || !!d.aura || !!d.spiegelt;
    return !!d.typ;
  }
  gib(code, n = 1) { if (this.kennt(code)) this.vorrat[code] = (this.vorrat[code] ?? 0) + n; }
  /** Setzt einen Stein aus dem Vorrat ein. Was vorher dort steckte, kommt zurück. */
  setze(t, platz, code) {
    if (!this.spiel.steht(t)) return { ok: false, grund: 'Der Turm steht nicht mehr' }; if (!Number.isInteger(platz) || platz < 0 || platz >= this.plaetze(t)) return { ok: false, grund: 'Diesen Platz gibt es noch nicht' };
    if (!this.kennt(code) || !(this.vorrat[code] > 0)) return { ok: false, grund: 'Der Stein liegt nicht im Vorrat' }; if (!this.passt(t, liesStein(code).art)) return { ok: false, grund: `${this.d.arten[liesStein(code).art].name} bringt diesem Turm nichts` };
    this.vorrat[code]--; if (t.steine[platz]) this.gib(t.steine[platz]); t.steine[platz] = code; this.rechne(t); this.spiel.melde('stein', { x: t.x, y: t.y, farbe: this.d.arten[liesStein(code).art].farbe }); return { ok: true };
  }
  nimm(t, platz) { const c = t.steine[platz]; if (!c || !this.spiel.steht(t)) return { ok: false, grund: 'Hier steckt kein Stein' }; t.steine[platz] = null; this.gib(c); this.rechne(t); return { ok: true, code: c }; }
  /** Nimmt alle Steine heraus, zum Beispiel vor dem Verkauf. */
  leere(t) { for (const c of t.steine) if (c) this.gib(c); t.steine = []; this.rechne(t); }
  /** Drei gleiche werden einer der nächsten Güte. */
  verschmelze(code) { const q = liesStein(code); if (!(this.vorrat[code] >= 3) || q.guete >= this.d.guete.length) return { ok: false, grund: q.guete >= this.d.guete.length ? 'Besser geht es nicht' : 'Dafür brauchst du drei gleiche' }; this.vorrat[code] -= 3; const neu = `${q.art}${q.guete + 1}`; this.gib(neu); return { ok: true, code: neu }; }
  /** Splitter, um einen einzelnen Stein ohne Zwillinge eine Güte höher zu bringen, oder null. */
  veredelPreis(code) { const g = code && liesStein(code).guete; return g && g < this.d.guete.length ? this.d.veredeln[g - 1] || null : null; }
  /** Veredelt einen Stein mit Splittern: aus dem Vorrat, oder mit Turm und Platz den eingesetzten. */
  veredle(code, t = null, platz = 0) {
    if (t) { if (!this.spiel.steht(t)) return { ok: false, grund: 'Der Turm steht nicht mehr' }; code = t.steine[platz]; } else if (!(this.vorrat[code] > 0)) return { ok: false, grund: 'Der Stein liegt nicht im Vorrat' };
    const n = this.veredelPreis(code), h = this.spiel.held; if (!n) return { ok: false, grund: 'Diesen Stein kannst du so nicht veredeln' }; if (!h || h.splitter < n) return { ok: false, grund: `Es fehlen noch ${n - (h?.splitter ?? 0)} Splitter` };
    const q = liesStein(code), neu = `${q.art}${q.guete + 1}`; h.splitter -= n; if (t) { t.steine[platz] = neu; this.rechne(t); this.spiel.melde('stein', { x: t.x, y: t.y, farbe: this.d.arten[q.art].farbe }); } else { this.vorrat[code]--; this.gib(neu); } return { ok: true, code: neu };
  }
  /** Verschmilzt alles, was geht, auch das Ergebnis weiter. Liefert die Zahl der neuen Steine. */
  verschmelzeAlle() { let n = 0; for (let g = 1; g < this.d.guete.length; g++) for (const art of Object.keys(this.d.arten)) while (this.verschmelze(`${art}${g}`).ok) n++; return n; }
  /** Türme, die Steine tragen können, die wertvollsten zuerst. */
  traeger() { return this.spiel.tuerme.filter((t) => this.plaetze(t)).sort((a, b) => b.bezahlt - a.bezahlt); }
  /** Wie gut ein Stein zu einem Turm passt. 0: gar nicht. Zweimal dieselbe Art zählt etwas weniger. */
  nutzen(t, code, platz) { if (!code) return 0; const { art, guete } = liesStein(code); if (!this.passt(t, art)) return 0; const doppelt = t.steine.some((c, i) => c && i !== platz && liesStein(c).art === art); return NUTZEN[art] * (0.4 + 0.6 * guete) * (doppelt ? 0.8 : 1); }
  /** Füllt freie Plätze und tauscht schwächere Steine gegen bessere aus dem Vorrat. Liefert die Zahl der Änderungen. */
  setzeAlle() {
    let n = 0; for (const t of this.traeger()) for (let i = 0; i < this.plaetze(t); i++) {
      const jetzt = this.nutzen(t, t.steine[i], i) * 1.05, bester = this.liste.reduce((a, c) => (this.nutzen(t, c, i) > (a ? this.nutzen(t, a, i) : jetzt) ? c : a), null); if (bester && this.setze(t, i, bester).ok) n++;
    } return n;
  }
  /** Jeder gekaufte Stein macht den nächsten etwas teurer. */
  get preis() { return Math.round(this.d.preis * this.d.teurer ** this.gekauft / 5) * 5; }
  kaufe(art) { const s = this.spiel, p = this.preis; if (!this.d.arten[art]) return { ok: false, grund: 'Diese Art gibt es nicht' }; if (s.vorbei || s.gold < p) return { ok: false, grund: `Es fehlen noch ${p - s.gold} Gold` }; s.gold -= p; this.gekauft++; this.gib(`${art}1`); return { ok: true, code: `${art}1` }; }
  stelleHer(art) { const h = this.spiel.held, p = this.d.herstellen; if (!this.d.arten[art]) return { ok: false, grund: 'Diese Art gibt es nicht' }; if (!h || h.splitter < p) return { ok: false, grund: `Es fehlen noch ${p - (h?.splitter ?? 0)} Splitter` }; h.splitter -= p; this.gib(`${art}1`); return { ok: true, code: `${art}1` }; }
  /** Fasst die Wirkung der Steine eines Turms zusammen. */
  rechne(t) {
    const da = t.steine.filter(Boolean); if (!da.length) { t.edel = LEER; return; } const w = { ...LEER };
    for (const c of da) { const q = liesStein(c); for (const [k, v] of Object.entries(this.d.arten[q.art].werte)) w[k] += v[q.guete - 1]; } w.durch = Math.min(1, w.durch); w.trifft = w.bremse > 0 || w.gift > 0; t.edel = w;
  }

  // ---------- Fundorte ----------
  /** Ein zufälliger Stein. Spätere Wellen bringen öfter bessere. */
  wurf() { const s = this.spiel, f = this.d.fund, arten = Object.keys(this.d.arten), art = arten[Math.floor(s.zufall() * arten.length)], z = s.zufall(); if (s.endlos.an && s.welle > f.spaetAb) return `${art}${z < f.spaetMakellos ? 3 : 2}`; return `${art}${s.welle >= f.makellosAb && z < f.makellos ? 3 : s.welle >= f.besserAb && z < f.besser + f.makellos ? 2 : 1}`; }
  finde(ort = {}) { const c = this.wurf(); this.gib(c); this.spiel.melde('steinfund', { ...ort, code: c, farbe: this.d.arten[liesStein(c).art].farbe }); return c; }
  fund(quelle, ort) { const p = this.d.fund[quelle]; if (p && (p >= 1 || this.spiel.zufall() < p)) this.finde(ort); }
  /** Geschaffte Wellen bringen sicher einen. */
  schliesseAb() { if (this.spiel.welle && this.spiel.welle % this.d.fund.alleWellen === 0) this.finde(); }

  // ---------- Verstärkung nach Stufe VI ----------
  verstaerkbar(t) { const d = t.daten; return this.spiel.endlos.an && !d.held && t.stufe >= this.spiel.daten.tuerme.stufen.vollAb && !!(d.typ || d.aura || d.bann); }
  verstaerkPreis(t) { const v = this.d.verstaerkung; return this.verstaerkbar(t) ? Math.round(Math.min(v.grundpreisHoechstens, t.daten.kosten) * v.preis * v.teurer ** t.plus * (1 - this.spiel.lehre.rabatt('staerken')) / 5) * 5 : 0; }
  verstaerke(t) { const s = this.spiel, p = this.verstaerkPreis(t); if (s.vorbei || !s.steht(t) || !p || s.gold < p) return false; s.gold -= p; t.bezahlt += p; t.plus++; s.melde('ausbau', t); return true; }

  sichere() { const v = Object.fromEntries(this.liste.map((c) => [c, this.vorrat[c]])); return { ...(this.liste.length ? { steine: v } : {}), ...(this.gekauft ? { steinkauf: this.gekauft } : {}) }; }
  lade(d, gekauft) { this.vorrat = {}; this.gekauft = gekauft > 0 ? Math.floor(gekauft) : 0; for (const [c, n] of Object.entries(d ?? {})) if (this.kennt(c) && n > 0) this.vorrat[c] = Math.floor(n); }
}
