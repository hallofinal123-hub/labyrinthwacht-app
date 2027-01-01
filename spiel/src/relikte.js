// Relikte: seltene Fundstücke der Stadt. Sechs wirken zugleich und ändern Regeln für alle, bestimmte Paare können mehr.
// Es gibt jedes nur einmal. Sie liegen nicht im Lager und gehören keinem Helden, sondern der Stadt.
export const PLAETZE = 6;
export class Relikte {
  constructor(spiel) { this.spiel = spiel; this.besitz = []; this.an = Array(PLAETZE).fill(null); this.zahl = { schuss: 0, tote: 0, elster: 0, kelch: 0 }; this.phoenix = false; this.rechne(); }
  get alle() { return this.spiel.daten.gegenstaende.relikte ?? {}; }
  get paare() { return this.spiel.daten.gegenstaende.reliktpaare ?? []; }
  gilt(paar) { return paar.aus.every((k) => this.an.includes(k)); }

  /** Summiert die Werte der angelegten Relikte und der wirkenden Paare. */
  rechne() {
    const w = {}, dazu = (l) => { for (const [k, v] of Object.entries(l)) w[k] = (w[k] ?? 0) + v; }; for (const k of this.an) if (k) dazu(this.alle[k].werte); for (const p of this.paare) if (this.gilt(p)) dazu(p.werte);
    this.w = w; this.aktiv = this.an.some(Boolean); for (const h of this.spiel.helden) h.rechne();
  }
  wert(k) { return this.w[k] ?? 0; }

  /** Ein neues Relikt. Ist noch ein Platz frei, wirkt es sofort. */
  gib(id) { if (!this.alle[id] || this.besitz.includes(id)) return false; this.besitz.push(id); const i = this.an.indexOf(null); if (i >= 0) this.an[i] = id; this.rechne(); return true; }
  /** Legt ein Relikt auf einen Platz oder nimmt es weg. Im Kampf bleibt alles, wie es ist. */
  lege(platz, id) {
    if (this.spiel.zustand === 'welle') return { ok: false, grund: 'Relikte wechselst du zwischen den Wellen' }; if (id && !this.besitz.includes(id)) return { ok: false, grund: 'Das Relikt fehlt dir noch' };
    const alt = this.an.indexOf(id); if (id && alt >= 0) this.an[alt] = this.an[platz]; this.an[platz] = id ?? null; this.rechne(); return { ok: true };
  }

  /** Beute eines Bosses, eines Anführers oder eines Wagnisses. Der erste besiegte Boss gibt immer eins. */
  fund(quelle, ort = {}) {
    const s = this.spiel, d = s.daten.gegenstaende.reliktfund; if (!d) return null; const chance = d[quelle] ?? 0; if (!chance) return null;
    const sicher = !this.besitz.length && ['boss', 'mini_boss'].includes(quelle); if (!sicher && s.zufall() >= chance) return null;
    const frei = Object.keys(this.alle).filter((k) => !this.besitz.includes(k)); if (!frei.length) { if (s.held) s.held.splitter += d.doppelt; return null; }
    const id = frei[Math.floor(s.zufall() * frei.length)]; this.gib(id); s.melde('relikt', { ...ort, id, wirkt: this.an.includes(id) }); return id;
  }

  // ---------- Regeln ----------
  /** Faktor für einen Schuss: der zehnte zählt mehr, und wer gewartet hat, trifft härter. */
  schuss(t) {
    let f = 1; const w = this.w; if (w.zehnter && ++this.zahl.schuss % 10 === 0) { f *= w.zehnter; this.spiel.melde('glocke', { x: t.x, y: t.y }); }
    if (w.geduld) { const seit = this.spiel.zeit - (t.zuletztGeschossen ?? this.spiel.zeit) - 1 / t.daten.takt; f *= 1 + Math.min(0.6, Math.max(0, seit) * w.geduld); t.zuletztGeschossen = this.spiel.zeit; } return f;
  }
  /** Stärke eines Turms durch Nachbarn, Einsamkeit und Bosskelch. */
  turm(t) {
    const w = this.w; let f = 1 + this.kelch; if (!w.einsam && !w.bund) return f; const n = this.spiel.tuerme.filter((q) => q !== t && q.art !== 'barrikade' && !q.daten.boden && Math.abs(q.kx - t.kx) < 2 && Math.abs(q.ky - t.ky) < 2);
    if (w.einsam && !n.length) f += w.einsam; if (w.bund) f += Math.min(w.bund * 3, new Set(n.map((q) => q.art).filter((a) => a !== t.art)).size * w.bund); return f;
  }
  get kelch() { return this.w.kelch ? Math.min(0.2, this.zahl.kelch * this.w.kelch) : 0; }
  /** Wie viel mehr ein Gegner nimmt. `vomTurm` gilt für alles, was nicht vom Helden kommt. */
  gegen(g, vomTurm) {
    const w = this.w; let f = 1; if (w.muede && this.spiel.zeit - g.geburt > 20 - (w.mueder ?? 0)) f += w.muede;
    if (vomTurm) { if (w.kronenbrecher && (g.daten.leben || g.elite)) f += w.kronenbrecher; if (w.frostnagel && g.bremszeit > 0) f += w.frostnagel; } return f;
  }
  /** Neben Barrikaden geht es langsamer voran. */
  bremst(g) { const b = this.w.barrikade; if (!b || g.daten.flug) return 1; const x = Math.floor(g.x), y = Math.floor(g.y); return this.spiel.tuerme.some((t) => t.art === 'barrikade' && Math.abs(t.kx - x) + Math.abs(t.ky - y) === 1) ? 1 - b : 1; }
  /** Kostet dieser Durchbruch Leben? Ist die Stadt am Ende, hilft einmal die Feder. */
  haelt(g) { if (this.w.spiegel && this.spiegelWelle !== this.spiel.welle) { this.spiegelWelle = this.spiel.welle; this.spiel.melde('stadtschild', { x: g.x, y: g.y }); return true; } return false; }
  nachLeck() { const s = this.spiel, w = this.w; if (w.zorn) s.turmzorn = { wert: w.zorn, bis: s.zeit + 12 }; if (w.phoenix && !this.phoenix && s.leben <= 0) { this.phoenix = true; s.leben = w.phoenix; s.melde('phoenix', { summe: w.phoenix }); } }
  /** Nach jedem besiegten Gegner. `rest` ist der Schaden über den Tod hinaus. */
  tod(g, rest) {
    const s = this.spiel, w = this.w; if (g.daten.leben && w.kelch) this.zahl.kelch++; if (g.daten.leben && w.bossleben) { s.leben += w.bossleben; s.maxLeben = Math.max(s.maxLeben, s.leben); }
    if (w.elster && ++this.zahl.elster % w.elster === 0) { s.gold += g.gold * 2; s.melde('goldtreffer', { x: g.x, y: g.y, summe: g.gold * 2 }); }
    if (w.totenlicht && s.held && ++this.zahl.tote % w.totenlicht === 0) s.schatten.hole({ held: null, x: g.x, y: g.y, rest: 12, knall: 0, schaden: 30 + g.maxLp * 0.04, figur: 'ghul', asche: null, folgt: null, flaeche: 0, warte: 0, winkel: 0, ziel: null });
    if (w.ueberschlag && rest > 1 && !this.springt) { const n = s.umkreis(g.x, g.y, 2.5, g).filter((q) => s.zielbar(q))[0]; if (n) { this.springt = true; s.melde('abpraller', { x: g.x, y: g.y, zx: n.x, zy: n.y }); s.schade(n, rest, 'zauber', null, true); this.springt = false; } }
  }

  sichere() { return this.besitz.length ? { relikte: { besitz: [...this.besitz], an: [...this.an], zahl: { ...this.zahl }, phoenix: this.phoenix } } : {}; }
  /** Ältere Stände kennen nur drei Plätze. Die neuen füllen sich mit dem, was schon gefunden ist, nur Relikte mit Nachteil bleiben liegen. */
  lade(d) { if (!d) return; this.besitz = [...new Set(d.besitz)].filter((k) => this.alle[k]); this.an = this.an.map((_, i) => (this.besitz.includes(d.an?.[i]) ? d.an[i] : null)); this.an = this.an.map((k, i) => (k && this.an.indexOf(k) === i ? k : null));
    for (let i = d.an?.length ?? 0; i < PLAETZE; i++) this.an[i] = this.besitz.find((k) => !this.an.includes(k) && !this.alle[k].werte.verkaufMinus) ?? null;
    Object.assign(this.zahl, d.zahl); this.phoenix = !!d.phoenix; this.rechne(); }
}
