// Sonderregeln der zehn Grenzlande (Karten 13 bis 22). Jede Karte hat zwei Sonderfelder A und B und genau eine Regel. Ohne Grafik.
// `wahl` ist die Seite, die der Spieler in der Bauphase festlegt. Mit dem Start der Welle wandert sie nach `lauf` und gilt bis zum Ende.
// Kartenschaden gehört niemandem: keine Heldenkraft, keine Folgeauslöser, kein Eintrag bei einem Turm.
import { schaden } from './regeln.js';
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), andere = (q) => (q === 'A' ? 'B' : 'A'), rund = (n) => Math.round(n).toLocaleString('de-DE');

export const REGEL = {
  honig: { bremst: 0.2, felder: 5 },
  lore: { nah: 1, fahrt: 1, pause: 8 },
  rolle: { jede: 3, treffer: 3, schaden: 0.12, boss: 0.02 },
  ofen: { funken: 6, schaden: 65, letzter: 120, r: 1.5 },
  wind: {},
  pilz: { r: 2, dauer: 3, bremst: 0.3, weckt: 1, hoechstens: 4 },
  kran: { fahrt: 1.2 },
  kuppel: { r: 3, treffer: 5, anteil: 0.35, ziele: 4, wartet: 5, hoechstens: 450 },
  waage: { r: 4, vorteil: 0.15, gleich: 0.05 },
  licht: { r: 4, takt: 8, weite: 0.7 },
};
/** Name des Knopfs, Satz zur Regel und Beschriftung der Wahl. */
export const TEXT = {
  honig: ['Honigrinne', 'Die offene Rinne bremst Bodengegner auf ihren fünf Wegfeldern um 20 %. Die andere bleibt zu.', 'Rinne öffnen'],
  lore: ['Lore', 'Die Lore fährt einen Helden, der höchstens ein Feld neben einer Station steht, in 1 s zur anderen. Danach wartet sie 8 s.'],
  rolle: ['Schriftrollen', 'Jeder dritte Bodengegner trägt eine Rolle. Zwischen A und B versiegeln drei direkte Turmtreffer sie. Eine volle Rolle platzt bei B und nimmt ihrem Träger 12 % seines Höchstlebens, einem Boss 2 %.'],
  ofen: ['Brennofen', 'Am geheizten Ofen springt auf die ersten sechs Bodengegner je ein Funke über: 65 Schaden. Der sechste trifft dazu alle im Umkreis von 1,5 Feldern mit 120.', 'Ofen anheizen'],
  wind: ['Windsack', 'Alle Flieger einer Welle kommen von derselben Seite: in ungeraden Wellen über A im Westen, in geraden über B im Osten. Das gilt unabhängig von den offenen Toren.'],
  pilz: ['Leuchtpilze', 'Tritt ein Bodengegner auf den wachen Pilz, steht dort 3 s lang eine Wolke mit 2 Feldern Umkreis, die um 30 % bremst. Nach 1 s wacht der andere Pilz auf. Höchstens vier Wolken je Welle, jede Welle beginnt bei A.'],
  kran: ['Kran', 'Einmal je Bauphase hebt der Kran einen gewöhnlichen Turm kostenlos auf das andere Fundament. Das Ziel muss frei sein. Stufe und Restzeit bleiben.', 'Turm hierher heben'],
  kuppel: ['Glaskuppel', 'Die gewählte Kuppel speichert die ersten fünf direkten Turmtreffer im Umkreis von 3 Feldern. Dann schickt sie 35 % ihrer Summe an bis zu vier Gegner bei der anderen Kuppel, höchstens 450 je Gegner. Einmal je Welle.', 'Hier speichern'],
  waage: ['Waagen', 'Zum Wellenstart zählt, was die Türme im Umkreis von 4 Feldern gekostet haben. Die günstigere Seite feuert 15 % schneller, bei Gleichstand beide 5 %.'],
  licht: ['Leuchtfeuer', 'Das Licht wechselt alle 8 s die Seite. Türme im Umkreis von 4 Feldern der hellen Seite reichen 0,7 Felder weiter.', 'Hier beginnen'],
};
/** Bei welchen Karten der Spieler vor der Welle eine Seite wählt. */
export const WAEHLT = new Set(['honig', 'ofen', 'kuppel', 'licht']);
/** Welche Karte im Startbildschirm gewählt ist. Jeder Kartenmodus merkt sich seine eigene. */
export const wahlkarte = (w) => (w.modus === 'fronten' ? w.front : w.modus === 'grenzlande' ? w.grenz : w.karte);
export const modusVon = (karte) => (karte.sonder ? 'grenzlande' : karte.tore ? 'fronten' : 'klassisch');

export class Grenzland {
  constructor(spiel) { this.spiel = spiel; this.k = spiel.daten.karte.sonder; this.art = this.k.art; this.r = REGEL[this.art]; this.wahl = 'A'; this.kranWelle = -1; this.lauf = {}; this.fertig(); }
  /** Zustand zwischen den Wellen. Was die Lore gerade tut, bleibt bestehen. */
  fertig() { const { fahrt, frei } = this.lauf; this.lauf = this.art === 'lore' ? { fahrt: fahrt ?? null, frei: frei ?? 0 } : this.art === 'kran' ? { fahrt: fahrt ?? null } : {}; }
  ort(q) { const [x, y] = (this.k.felder ?? this.k)[q]; return { x: x + 0.5, y: y + 0.5 }; }
  punkt(q) { const [x, y] = this.k[q]; return { x: x + 0.5, y: y + 0.5 }; }
  name(q) { return this.k.wo[q === 'A' ? 0 : 1]; }
  get titel() { return TEXT[this.art][0]; }
  get satz() { return TEXT[this.art][1]; }
  get tat() { return TEXT[this.art][2] ?? ''; }
  get waehlbar() { return WAEHLT.has(this.art); }
  get kaempft() { return this.spiel.zustand === 'welle'; }
  /** Seite, die gerade zählt: in der Welle die festgelegte, sonst die gewählte. */
  get seite() { return this.kaempft ? this.lauf.seite ?? this.wahl : this.wahl; }
  melde(was, e) { this.spiel.melde('grenz', { was, ...e }); }

  // ---------- Wählen ----------
  waehle(q) {
    if (!this.waehlbar) return { ok: false, grund: this.satz }; if (this.spiel.zustand !== 'bauen') return { ok: false, grund: 'Die Seite wählst du in der Bauphase' }; if (q !== 'A' && q !== 'B') return { ok: false, grund: 'Diese Seite gibt es nicht' };
    this.wahl = q; this.melde('wahl', { ...this.ort(q), q }); return { ok: true, satz: `${this.name(q)} gewählt` };
  }

  // ---------- Welle ----------
  beginne(n) {
    if (this.art === 'kran' && this.lauf.fahrt) this.setzeAb(); this.fertig(); const l = this.lauf; if (this.waehlbar) l.seite = this.wahl;
    if (this.art === 'rolle') l.zahl = 0; if (this.art === 'ofen') l.rest = this.r.funken; if (this.art === 'pilz') Object.assign(l, { wach: 'A', ab: 0, zahl: 0, wolken: [] }); if (this.art === 'kuppel') Object.assign(l, { summe: 0, zahl: 0, bis: null, fertig: false });
    if (this.art === 'waage') { Object.assign(l, this.wiege()); this.melde('waage', { ...this.ort(l.leicht ?? 'A'), leicht: l.leicht }); } if (this.art === 'licht') l.bis = this.spiel.zeit + this.r.takt; if (this.art === 'wind') l.seite = this.wind(n);
  }
  beende() { this.fertig(); }
  /** Läuft am Ende jedes Schritts der Gegner. */
  schritt() {
    const s = this.spiel, l = this.lauf;
    if (l.fahrt && s.zeit >= l.fahrt.bis) { if (this.art === 'lore') { const h = s.helden.find((q) => q.id === l.fahrt.held), p = this.lorenplatz(l.fahrt.nach); if (h?.lebt) { h.x = p.x; h.y = p.y; h.posten = { ...p }; h.weg = []; } l.fahrt = null; l.frei = s.zeit + this.r.pause; this.melde('lorenhalt', p); } else this.setzeAb(); }
    if (!this.kaempft) return;
    if (this.art === 'pilz' && l.wolken?.length) l.wolken = l.wolken.filter((w) => w.bis > s.zeit);
    if (this.art === 'licht') while (l.bis <= s.zeit) { l.bis += this.r.takt; l.seite = andere(l.seite); this.melde('licht', this.ort(l.seite)); }
    if (this.art === 'kuppel' && l.bis !== null && !l.fertig) { if (s.zeit > l.bis) { l.fertig = true; l.bis = null; } else this.strahle(); }
  }

  // ---------- Gegner ----------
  erschienen(g) { if (this.art === 'rolle' && !g.daten.flug && !g.daten.ding && ++this.lauf.zahl % this.r.jede === 0) g.rolle = 0; }
  /** Ein Bodengegner betritt die Mitte eines Feldes. */
  tritt(g, kachel) {
    const f = this.spiel.feld, auf = kachel === f.i(...this.k.A) ? 'A' : kachel === f.i(...this.k.B) ? 'B' : null; if (!auf || g.weg || !this.kaempft) return; const l = this.lauf, s = this.spiel, p = this.punkt(auf);
    if (this.art === 'rolle' && g.rolle >= 0) { if (auf === 'A') { if (!g.rolleAn) { g.rolleAn = true; this.melde('rolle', p); } } else { const voll = g.rolle >= this.r.treffer; g.rolle = -1; g.rolleAn = false; if (voll) { this.melde('siegel', p); this.trifft(g, g.maxLp * (g.daten.leben ? this.r.boss : this.r.schaden) / (schaden(s.daten.kampf.matrix, 1, 'zauber', g.daten.ruestung, g.wert - g.bruch) || 1)); } } }
    if (this.art === 'ofen' && auf === l.seite && l.rest > 0) { l.rest--; const letzter = !l.rest; this.melde('funke', { ...p, letzter, r: this.r.r }); const nahe = letzter ? s.umkreis(p.x, p.y, this.r.r) : []; this.trifft(g, this.r.schaden); for (const q of nahe) this.trifft(q, this.r.letzter); }
    if (this.art === 'pilz' && auf === l.wach && s.zeit >= l.ab && l.zahl < this.r.hoechstens) { l.zahl++; l.wolken.push({ x: p.x, y: p.y, bis: s.zeit + this.r.dauer }); l.wach = andere(auf); l.ab = s.zeit + this.r.weckt; this.melde('sporen', { ...p, r: this.r.r }); }
  }
  /** Schaden der Karte: ohne Urheber, ohne Heldenkraft und ohne Folgen direkter Treffer. */
  trifft(g, menge) { const s = this.spiel, vor = [s.urheber, s.dauernd]; s.urheber = null; s.dauernd = true; const n = s.schade(g, menge, 'zauber'); [s.urheber, s.dauernd] = vor; if (n >= 1) s.melde('schaden', { x: g.x, y: g.y, summe: n, typ: 'zauber', flug: g.daten.flug }); return n; }
  /** Fünf Wegfelder der offenen Rinne. Sie liegen immer auf dem Weg, auch nach einem Umbau. */
  rinne(q = this.seite) {
    const f = this.spiel.feld; if (this.fuer !== f.fluss || !this.rinnen) { this.fuer = f.fluss; this.rinnen = {}; const w = f.routenweg(f.routen[0]); for (const k of ['A', 'B']) { const [x, y] = this.k[k], i = w.findIndex(([a, b]) => a === x && b === y); this.rinnen[k] = w.slice(Math.max(0, i - 2), i + 3); } } return this.rinnen[q];
  }
  /** Faktor auf das Tempo eines Gegners. */
  bremst(g) {
    if (g.daten.flug || !this.kaempft) return 1; const kalt = g.kalt ?? 1, x = Math.floor(g.x), y = Math.floor(g.y);
    if (this.art === 'honig') return this.rinne(this.lauf.seite).some(([a, b]) => a === x && b === y) ? 1 - this.r.bremst * kalt : 1;
    if (this.art === 'pilz') return this.lauf.wolken?.some((w) => weit(w, g) <= this.r.r) ? 1 - this.r.bremst * kalt : 1; return 1;
  }

  // ---------- Türme ----------
  /** Ein direkter Treffer. Nur Türme zählen, und keine Folgetreffer. `menge` ist der tatsächliche Schaden. */
  getroffen(g, held, turm, menge = 0) {
    if (held || !turm || !this.kaempft) return; const l = this.lauf;
    if (this.art === 'rolle' && g.rolleAn && g.rolle < this.r.treffer && !g.weg) { g.rolle++; if (g.rolle === this.r.treffer) this.melde('versiegelt', { x: g.x, y: g.y }); }
    if (this.art === 'kuppel' && !l.fertig && l.bis === null && l.zahl < this.r.treffer && weit(g, this.ort(l.seite)) <= this.r.r) { l.summe += menge; l.zahl++; this.melde('licht5', { ...this.ort(l.seite), zahl: l.zahl }); if (l.zahl === this.r.treffer) l.bis = this.spiel.zeit + this.r.wartet; }
  }
  strahle() {
    const s = this.spiel, l = this.lauf, p = this.ort(andere(l.seite)), ziele = s.umkreis(p.x, p.y, this.r.r).filter((g) => !g.weg).sort((a, b) => a.rest - b.rest).slice(0, this.r.ziele); if (!ziele.length) return;
    l.fertig = true; l.bis = null; const n = Math.min(this.r.hoechstens, l.summe * this.r.anteil), von = this.ort(l.seite); this.melde('glasstrahl', { ...p, von, ziele: ziele.map((g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug })) }); for (const g of ziele) this.trifft(g, n);
  }
  zaehlt(t) { return !t.daten.boden && !t.daten.spiegelt; }
  /** Was die Türme jeder Seite samt Ausbau gekostet haben. Gleich heißt: beide bekommen den kleinen Vorteil. */
  wiege() { const summe = (q) => { const p = this.ort(q); return this.spiel.tuerme.filter((t) => weit(t, p) <= this.r.r).reduce((n, t) => n + (t.bezahlt ?? 0), 0); }, A = summe('A'), B = summe('B'); return { A, B, leicht: A === B ? null : A < B ? 'A' : 'B' }; }
  /** Zuschlag auf die Schussfolge eines Turms. */
  tempo(t) { if (this.art !== 'waage' || !this.kaempft || this.lauf.A === undefined) return 0; const q = ['A', 'B'].find((k) => weit(t, this.ort(k)) <= this.r.r); return !q ? 0 : this.lauf.leicht === null ? this.r.gleich : q === this.lauf.leicht ? this.r.vorteil : 0; }
  weite(t) { return this.art === 'licht' && this.kaempft && this.lauf.seite && this.zaehlt(t) && weit(t, this.ort(this.lauf.seite)) <= this.r.r ? this.r.weite : 0; }

  // ---------- Wind ----------
  wind(n) { return n % 2 ? 'A' : 'B'; }

  // ---------- Lore ----------
  lorenplatz(q) { const p = this.ort(q); return p; }
  /** Von welcher Station der Held fahren könnte. */
  station(h) { return ['A', 'B'].find((q) => weit(h, this.ort(q)) <= this.r.nah + 0.01) ?? null; }
  lorenhindernis(h = this.spiel.held) { const s = this.spiel, l = this.lauf; return !h ? 'Dafür brauchst du einen Helden' : !h.lebt ? `${h.daten.name} ist gerade nicht auf dem Feld` : l.fahrt ? 'Die Lore fährt gerade' : l.frei > s.zeit ? `Die Lore steht wieder in ${Math.ceil(l.frei - s.zeit)} s bereit` : !this.station(h) ? `${h.daten.name} muss höchstens ein Feld neben einer Station stehen` : null; }
  fahre(h = this.spiel.held) { const grund = this.lorenhindernis(h); if (grund) return { ok: false, grund }; const von = this.station(h), nach = andere(von); h.weg = []; this.lauf.fahrt = { held: h.id, von, nach, ab: this.spiel.zeit, bis: this.spiel.zeit + this.r.fahrt }; this.melde('lore', this.ort(von)); return { ok: true, satz: `${h.daten.name} fährt zur ${this.name(nach)}` }; }
  /** Sitzt der Held in der Lore, greift er nicht an und wird gefahren. */
  faehrt(h) { const f = this.lauf.fahrt; if (this.art !== 'lore' || !f || f.held !== h.id) return false; const a = this.ort(f.von), b = this.ort(f.nach), q = Math.min(1, (this.spiel.zeit - f.ab) / this.r.fahrt); h.x = a.x + (b.x - a.x) * q; h.y = a.y + (b.y - a.y) * q; h.posten = { x: h.x, y: h.y }; return true; }

  // ---------- Kran ----------
  turmBei(q) { return this.spiel.turmAuf(...this.k.felder[q]); }
  kranhindernis(nach) {
    const s = this.spiel, t = this.turmBei(andere(nach)); if (this.lauf.fahrt) return 'Der Kran arbeitet gerade'; if (s.zustand !== 'bauen') return 'Der Kran arbeitet nur in der Bauphase'; if (this.kranWelle === s.welle) return 'In dieser Bauphase hat der Kran schon gehoben';
    if (!t) return `Auf dem ${this.name(andere(nach))} steht kein Turm`; if (t.daten.held || !t.daten.kosten) return 'Heldenbauten hebt der Kran nicht'; if (this.turmBei(nach)) return `Das ${this.name(nach)} ist besetzt`; return this.pruefeKran(t, nach).ok ? null : 'Dort würde der Turm den Weg versperren';
  }
  pruefeKran(t, nach) { const f = this.spiel.feld, zu = f.zu.slice(); if (!t.daten.boden) { zu[f.i(t.kx, t.ky)] = 0; zu[f.i(...this.k.felder[nach])] = 1; } return f.pruefeZustand(zu, []); }
  hebe(nach) { const grund = this.kranhindernis(nach); if (grund) return { ok: false, grund }; const s = this.spiel, t = this.turmBei(andere(nach)); this.kranWelle = s.welle; this.lauf.fahrt = { nach, ab: s.zeit, bis: s.zeit + this.r.fahrt }; this.melde('kran', { ...this.ort(andere(nach)), nach: this.ort(nach) }); return { ok: true, satz: `Der Kran hebt den ${t.daten.name} auf das ${this.name(nach)}` }; }
  /** Der Turm steht bis zuletzt auf seinem alten Platz. Ist das Ziel inzwischen besetzt, bleibt er dort und der Hub zählt nicht. */
  setzeAb() {
    const s = this.spiel, { nach } = this.lauf.fahrt, t = this.turmBei(andere(nach)); this.lauf.fahrt = null; const p = t && !this.turmBei(nach) ? this.pruefeKran(t, nach) : null; if (!p?.ok) { this.kranWelle = -1; this.melde('kranleer', this.ort(nach)); return; }
    const [x, y] = this.k.felder[nach]; if (!t.daten.boden) { s.feld.setze(t.kx, t.ky, false); s.feld.setze(x, y, true); } Object.assign(t, { kx: x, ky: y, x: x + 0.5, y: y + 0.5, fokus: null, rest: null }); if (t.vorbildOrt) delete t.vorbildOrt; s.front?.richteWege(); this.melde('abgesetzt', { ...this.ort(nach), turm: t });
  }

  // ---------- Anzeige ----------
  /** Kurzer Stand für den Knopf. */
  get stand() {
    const s = this.spiel, l = this.lauf, k = this.kaempft;
    if (this.art === 'honig') return `${this.name(this.seite)} offen`; if (this.art === 'lore') return l.fahrt ? 'Lore fährt' : l.frei > s.zeit ? `Lore in ${Math.ceil(l.frei - s.zeit)} s` : 'Lore bereit';
    if (this.art === 'rolle') return 'Schriftrollen'; if (this.art === 'ofen') return k ? `${this.name(l.seite)}: ${l.rest} ${l.rest === 1 ? 'Funke' : 'Funken'}` : `${this.name(this.wahl)} heizt`;
    if (this.art === 'wind') return `Flieger: ${this.wind(k ? s.welle : s.welle + 1) === 'A' ? 'Westen' : 'Osten'}`; if (this.art === 'pilz') return k ? (l.zahl >= this.r.hoechstens ? 'Pilze schlafen' : `Pilz ${l.wach} wach, noch ${this.r.hoechstens - l.zahl}`) : 'Pilz A beginnt';
    if (this.art === 'kran') return l.fahrt ? 'Kran hebt' : !k && this.kranWelle !== s.welle ? 'Kran frei' : 'Kran ruht'; if (this.art === 'kuppel') return k ? (l.fertig ? 'Kuppel leer' : l.bis !== null ? 'Kuppel lädt aus' : `${this.name(l.seite)} ${l.zahl}/5`) : `${this.name(this.wahl)} speichert`;
    if (this.art === 'waage') { const w = k ? l : this.wiege(); return w.leicht ? `${this.name(w.leicht)} +15 %` : 'Waagen gleich'; } return k ? `${this.name(l.seite)} noch ${Math.max(1, Math.ceil(l.bis - s.zeit))} s` : `${this.name(this.wahl)} beginnt`;
  }
  /** Zusatz im aufgeklappten Fenster, etwa die beiden Summen der Waagen. */
  get zusatz() { if (this.art === 'waage') { const w = this.kaempft ? this.lauf : this.wiege(); return `${this.name('A')}: ${rund(w.A)} Gold. ${this.name('B')}: ${rund(w.B)} Gold.${this.kaempft ? ' Diese Summen gelten für die ganze Welle.' : ''}`; } if (this.art === 'wind') { const n = this.spiel.welle + (this.kaempft ? 0 : 1); return `Welle ${n} aus dem ${this.wind(n) === 'A' ? 'Westen' : 'Osten'}, Welle ${n + 1} aus dem ${this.wind(n + 1) === 'A' ? 'Westen' : 'Osten'}.`; } return ''; }
  /** Schild auf dem Feld: Beschriftung und ob die Seite gerade zählt. */
  schild(q) {
    const s = this.spiel, l = this.lauf, k = this.kaempft, an = this.seite === q;
    if (this.waehlbar) return { an, text: an ? { honig: 'offen', ofen: k ? `${l.rest}` : 'heizt', kuppel: k ? (l.fertig ? 'leer' : `${l.zahl}/5`) : 'speichert', licht: k ? `${Math.max(1, Math.ceil(l.bis - s.zeit))} s` : 'zuerst' }[this.art] : '' };
    if (this.art === 'wind') return { an: this.wind(k ? s.welle : s.welle + 1) === q, text: this.wind(k ? s.welle : s.welle + 1) === q ? 'Flieger' : '' }; if (this.art === 'pilz') { const wach = (k ? l.wach : 'A') === q && !(k && l.zahl >= this.r.hoechstens); return { an: wach, text: wach ? 'wach' : '' }; }
    if (this.art === 'waage') { const w = k ? l : this.wiege(); return { an: w.leicht === q || w.leicht === null, text: w.leicht === q ? '+15 %' : w.leicht === null ? '+5 %' : '' }; } if (this.art === 'lore') return { an: !l.fahrt && !(l.frei > s.zeit), text: q === 'A' ? 'Nord' : 'Süd' }; if (this.art === 'kran') return { an: !k && this.kranWelle !== s.welle, text: 'Kran' }; return { an: true, text: q === 'A' ? 'Rolle' : 'Siegel' };
  }

  // ---------- Speichern ----------
  sichere() { return { wahl: this.wahl, ...(this.art === 'kran' ? { kran: this.kranWelle } : {}) }; }
  lade(d) { if (!d) return; if (d.wahl === 'A' || d.wahl === 'B') this.wahl = d.wahl; if (Number.isInteger(d.kran)) this.kranWelle = d.kran; }
  sichereLauf() { return structuredClone(this.lauf); }
  ladeLauf(d) { if (d && typeof d === 'object') this.lauf = structuredClone(d); }
}
