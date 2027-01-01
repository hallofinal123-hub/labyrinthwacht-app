// Ruhm der Wacht: womit der Spieler seine Großmächte bezahlt. Ohne Grafik. Werte in daten/grossmaechte.json.
// Jede Welle hat ein festes Budget: höchstens 10 aus Kampfzeit, höchstens 15 aus Siegen. Was bei vollem Horn ankommt, ist weg, zählt aber als verbraucht.
// Ansprüche hängen an der Nummer eines Gegners, nicht am Objekt: Gegnerobjekte werden wiederverwendet, Nummern nie.
const GENAU = 1e-6; // so viel darf nach vielen Brüchen zu 100 fehlen

export class Ruhm {
  constructor(spiel, regeln) { this.spiel = spiel; this.d = regeln; this.wert = regeln.start; this.wellen = new Map(); this.anspruch = new Map(); this.konto = this.leeresKonto(); }
  leeresKonto() { return { zeit: 0, sieg: 0, boss: 0, ueber: 0 }; }
  get voll() { return this.wert >= this.d.max; }
  get fehlt() { return this.d.max - this.wert; }

  /** 1 für einen normalen Gegner, 3 für einen Anführer, 8 für einen Boss. */
  gewicht({ art, elite }) { const g = this.d.gewicht; return this.spiel.daten.gegner[art].leben ? g.boss : elite ? g.elite : g.normal; }

  /** Vor dem ersten Gegner einer Welle: Gewicht aller geplanten Gegner über alle Tore. */
  beginne(welle, plan) {
    for (const n of this.wellen.keys()) if (n < welle && !plan.some((p) => p.welle === n) && !this.lebtNoch(n) && !this.spiel.plan.some((p) => p.welle === n)) this.wellen.delete(n);
    const allein = plan.length === 1 && !!this.spiel.daten.gegner[plan[0].art].leben && !this.spiel.daten.gegner[plan[0].art].untot; // ein Boss, der wieder aufsteht, zählt nur beim endgültigen Sieg
    this.wellen.set(welle, { gewicht: plan.reduce((n, p) => n + this.gewicht(p), 0), zeit: 0, sieg: 0, allein, schwellen: 0 }); this.konto = this.leeresKonto();
  }
  lebtNoch(welle) { return this.spiel.gegner.aktiv.some((g) => !g.weg && g.welle === welle && this.anspruch.has(g.nr)); }

  /** Ein geplanter Gegner betritt das Feld. Beschworene bekommen nie einen Anspruch. */
  erschienen(g) { if (this.wellen.has(g.welle)) this.anspruch.set(g.nr, this.gewicht(g)); }

  /** Kampfzeit: nur wenn ein regulärer Gegner lebt, und immer für die älteste Welle, die noch kämpft. */
  takt(dt) {
    let alt = Infinity; for (const g of this.spiel.gegner.aktiv) if (!g.weg && g.welle < alt && this.anspruch.has(g.nr)) alt = g.welle;
    const w = this.wellen.get(alt); if (!w) return; const n = Math.min(this.d.zeitMax - w.zeit, dt * this.d.zeitJe); if (n <= 0) return; w.zeit += n; this.gib(n, 'zeit');
  }
  /** Einziger Boss einer Welle: Jede Schwelle zahlt beim ersten Unterschreiten, Heilung setzt nichts zurück. */
  schwelle(g) {
    const w = this.wellen.get(g.welle); if (!w?.allein || !this.anspruch.has(g.nr)) return; const l = this.d.schwellen;
    while (w.schwellen < l.length && g.lp < g.maxLp * l[w.schwellen]) { w.schwellen++; this.zahle(w, this.d.siegMax / (l.length + 1), 'boss'); }
  }
  /** Endgültiger Tod, egal durch wen. */
  sieg(g) {
    const n = this.anspruch.get(g.nr); if (!n) return; this.schwelle(g); this.anspruch.delete(g.nr); const w = this.wellen.get(g.welle); if (!w) return;
    if (w.allein) this.zahle(w, this.d.siegMax / (this.d.schwellen.length + 1), 'boss'); else this.zahle(w, this.d.siegMax * n / w.gewicht, 'sieg');
  }
  /** Durchgebrochen oder entfernt: Der Anspruch verfällt. */
  verfalle(g) { this.anspruch.delete(g.nr); }

  zahle(w, n, art) { w.sieg += n; this.gib(n, art); }
  gib(n, art) {
    this.konto[art] += n; const war = this.voll, neu = this.wert + n; this.konto.ueber += Math.max(0, neu - this.d.max);
    this.wert = neu > this.d.max - GENAU ? this.d.max : neu; if (!war && this.voll) this.spiel.melde('ruhmvoll', {});
  }
  bezahle() { this.wert = 0; }

  // ---------- Speichern ----------
  sichere(imKampf) { return { ruhm: this.wert, konto: { ...this.konto }, ...(imKampf ? { wellen: [...this.wellen].map(([n, w]) => [n, { ...w }]), anspruch: [...this.anspruch] } : {}) }; }
  /** Alte Stände kennen keinen Ruhm und beginnen mit dem Startwert. Ihre laufende Welle hat kein Budget und zahlt deshalb nichts. */
  lade(d) {
    const zahl = (n, von, bis, sonst) => (Number.isFinite(n) ? Math.min(bis, Math.max(von, n)) : sonst), r = this.d; this.wellen.clear(); this.anspruch.clear(); this.konto = this.leeresKonto(); this.wert = zahl(d?.ruhm, 0, r.max, r.start);
    for (const k in this.konto) this.konto[k] = zahl(d?.konto?.[k], 0, r.max, 0);
    for (const [n, w] of Array.isArray(d?.wellen) ? d.wellen : []) if (Number.isInteger(n) && w && w.gewicht > 0) this.wellen.set(n, { gewicht: zahl(w.gewicht, 1, 1e6, 1), zeit: zahl(w.zeit, 0, r.zeitMax, r.zeitMax), sieg: zahl(w.sieg, 0, r.siegMax, r.siegMax), allein: w.allein === true, schwellen: Math.floor(zahl(w.schwellen, 0, r.schwellen.length, r.schwellen.length)) });
    for (const [nr, n] of Array.isArray(d?.anspruch) ? d.anspruch : []) if (Number.isInteger(nr) && Object.values(r.gewicht).includes(n)) this.anspruch.set(nr, n);
  }
}
