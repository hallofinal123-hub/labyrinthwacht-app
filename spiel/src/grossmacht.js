// Die Großmächte der Wacht: Korr, der Ritt der letzten Laternen und Niva. Der Spieler ruft sie mit vollem Ruhm und gibt danach einen zweiten Befehl. Ohne Grafik.
// Zustände: nichts läuft -> `an` (Wirkung) -> bei Niva kurz `an.sturz`, beim Ritt `an.kehrt` -> Ende. Auswahl und Zielvorschau liegen in der Bedienung und ändern hier nichts.
// Vorschau, Wirkung und Prüfungen lesen dieselben Werte aus daten/grossmaechte.json und dieselben Zielfunktionen.
import { Ruhm } from './ruhm.js';
import { Bahnen, ortVon } from './laternenbahn.js';

const NULL = 1e-6, weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Kürzester Restweg zuerst, bei Gleichstand die kleinere Nummer. */
const vorn = (a, b) => a.rest - b.rest || a.nr - b.nr;

export class Grossmacht {
  constructor(spiel) { this.spiel = spiel; this.d = spiel.daten.grossmaechte; this.ruhm = new Ruhm(spiel, this.d.ruhm); this.auswahl = [...this.d.auswahl]; this.an = null; this.nummer = 0; this.ertrag = null; this.bahnen = new Bahnen(spiel); this.zaehler = []; }
  werte(id) { return this.d.maechte[id]; }

  /** Gegner werden von Welle zu Welle zäher. Die Großmächte wachsen genau mit deren Leben mit, sonst wären sie ab Welle 10 wirkungslos. Die Heldenkraft ab Welle 31 kommt deshalb nicht noch dazu. */
  stufe(welle = this.spiel.welle) {
    const v = this.spiel.daten.wellen, n = v.wellen.length, mal = (w) => v.wachstum ** (Math.min(w, v.spaetAb) - 1) * v.wachstumSpaet ** Math.max(0, Math.min(w, n) - v.spaetAb) * this.spiel.daten.endlos.wachstum ** Math.max(0, w - n);
    return Math.max(1, mal(Math.max(1, welle)) / mal(this.d.abWelle));
  }
  /** Die Werte einer Macht, wie sie gerade gelten, für Karten und Vorschau. */
  jetzt(id) { const f = this.werte(id), m = this.stufe(), o = { ...f, id }; for (const k of ['schaden', 'zurueckSchaden', 'gussSchaden', 'gussJe', 'sturzSchaden', 'sturzJe', 'nebenSchaden']) if (k in f) o[k] = Math.round(f[k] * m); return o; }

  // ---------- Ziele ----------
  trifft(f, g) { return this.spiel.zielbar(g) && !g.daten.ding && (f.gegen === 'alle' || !g.daten.flug); }
  im(f, x, y, r) { return this.spiel.gegner.aktiv.filter((g) => this.trifft(f, g) && Math.hypot(g.x - x, g.y - y) <= r); }
  schlagziele(f, x, y) { const l = this.im(f, x, y, f.radius).sort(vorn); return (f.gegen === 'alle' ? [...l.filter((g) => g.daten.flug), ...l.filter((g) => !g.daten.flug)] : l).slice(0, f.ziele); }
  gussziele(x, y, winkel) { const f = this.werte('korr'), c = Math.cos(winkel), s = Math.sin(winkel); return this.im(f, x, y, f.gussLang + f.gussBreit).filter((g) => { const a = g.x - x, b = g.y - y, l = a * c + b * s; return l >= 0 && l <= f.gussLang && Math.abs(b * c - a * s) <= f.gussBreit / 2; }).sort(vorn).slice(0, f.gussZiele); }
  sturzziele(haupt, ort) { const f = this.werte('niva'); return this.im(f, ort.x, ort.y, f.sturzRadius).filter((g) => g !== haupt).sort(vorn).slice(0, f.nebenZiele); }

  /** Was ein Einsatz jetzt träfe. Ändert nichts. `ok` sagt, ob das Ziel gilt, `grund` warum nicht. */
  vorschau(id, p) {
    const f = this.werte(id), s = this.spiel, aus = (o, ziele, grund) => ({ id, ziele, boden: ziele.filter((g) => !g.daten.flug).length, luft: ziele.filter((g) => g.daten.flug).length, boss: ziele.filter((g) => g.daten.leben).length, ok: !grund, grund, ...o });
    if (!p) return aus({}, [], f.ziel === 'weg' ? 'Tippe einen bedrohten Weg an' : f.ziel === 'wegpunkt' ? 'Tippe eine Stelle auf dem Weg an' : 'Tippe eine Stelle auf dem Feld an');
    if (f.ziel === 'weg') {
      const b = this.bahnen.bei(p, f); if (!b) return aus({}, [], 'Tippe einen Weg an'); const ziele = b.gegner.map(([g]) => g); return aus({ bahn: b.bahn, lang: b.lang }, ziele, ziele.length ? null : this.bahnen.rat(b.bahn, f));
    }
    let o = { x: p.x, y: p.y, r: f.radius }; if (f.ziel === 'wegpunkt') { const w = this.bahnen.wegpunkt(p); if (!w) return aus({}, [], 'Korr braucht eine Stelle auf dem Weg'); o = { ...w, r: f.radius }; }
    if (!s.feld.innen(Math.floor(o.x), Math.floor(o.y))) return aus({}, [], 'Das liegt neben dem Feld');
    const da = this.im(f, o.x, o.y, f.radius); return aus(o, da, da.length ? null : f.gegen === 'boden' && s.gegner.aktiv.some((g) => s.zielbar(g) && g.daten.flug && weit(g, o) <= f.radius) ? 'Nur Flieger in Reichweite' : 'Kein Gegner in Reichweite');
  }

  /** Warum gerade keine Großmacht kommt: { art, grund }, sonst null. */
  hindernis(id) {
    const s = this.spiel; if (!this.auswahl.includes(id)) return { art: 'fehlt', grund: 'Nicht ausgerüstet' }; if (this.an) return { art: 'aktiv', grund: 'Es wirkt schon eine Großmacht' };
    if (s.zustand !== 'welle') return { art: 'ruhe', grund: 'Erst wenn eine Welle läuft' }; if (!this.ruhm.voll) return { art: 'ruhm', grund: `Es fehlen noch ${Math.ceil(this.ruhm.fehlt)} Ruhm` };
    return s.wacht.sperre > 0 ? { art: 'sperre', grund: `Gleich wieder, noch ${Math.ceil(s.wacht.sperre)} s` } : null;
  }

  // ---------- Erster Befehl ----------
  /** Prüft alles und bezahlt erst dann. Alles oder nichts. */
  rufe(id, p) {
    const h = this.hindernis(id); if (h) return { ok: false, ...h }; const v = this.vorschau(id, p), s = this.spiel; if (!v.ok) return { ok: false, art: 'ziel', grund: v.grund };
    this.ruhm.bezahle(); s.wacht.sperre = s.wacht.d.sperre; const a = this.an = { id, lauf: ++this.nummer, t: 0, stufe: this.stufe(), treffer: 0, zurueck: 0, gegner: [], schaden: 0, welle: s.welle };
    if (id === 'ritt') Object.assign(a, { bahn: v.bahn.punkte, ziel: v.bahn.ziel, lang: v.lang, s: 0, kehrt: false, ab: 0, hin: [], her: [] }); else Object.assign(a, { x: v.x, y: v.y, schlag: 0, winkel: this.blick(v) });
    s.melde('grossruf', a); return { ok: true, an: a };
  }
  blick(v) { const g = [...v.ziele].sort(vorn)[0]; return g ? Math.atan2(g.y - v.y, g.x - v.x) : Math.PI / 2; }

  // ---------- Zweiter Befehl ----------
  /** Schläge oder Salven, die noch ausstehen. */
  get offen() { const a = this.an; return a && a.id !== 'ritt' ? this.werte(a.id).schlaege.length - a.schlag : 0; }
  /** Sekunden, in denen der Folgebefehl noch geht. */
  get rest() { const a = this.an; if (!a) return 0; const f = this.werte(a.id); return a.id === 'ritt' ? (a.kehrt ? a.s / f.zurueckTempo : Math.max(0, (a.lang - a.s) / (f.weite / f.dauer))) : Math.max(0, f.dauer - a.t); }
  folgeHindernis() {
    const a = this.an; if (!a) return { art: 'vorbei', grund: 'Die Großmacht ist schon fort' }; const f = this.werte(a.id);
    if (a.kehrt || a.sturz) return { art: 'vorbei', grund: 'Schon befohlen' }; if (this.spiel.zustand !== 'welle') return { art: 'ruhe', grund: 'Geht in der nächsten Welle weiter' };
    return a.t < f.folgeAb - NULL ? { art: 'frueh', grund: `Ab Sekunde ${f.folgeAb}` } : null;
  }
  /** Was der Folgebefehl träfe. Für die Wende zählen alle, die auf dem Rückweg noch einzuholen sind. */
  folgeschau(p) {
    const a = this.an, f = this.werte(a.id), m = a.stufe, aus = (o, ziele, grund) => ({ ziele, ok: !grund, grund, ...o });
    if (a.id === 'ritt') return aus({ schaden: Math.round(f.zurueckSchaden * m) }, this.bahnen.auf(a.bahn, a.s + f.zug / 2, f.breite).filter(([g, q]) => q / g.daten.tempo > (a.s - q) / f.zurueckTempo).map(([g]) => g), null);
    if (a.id === 'korr') { const voll = Math.round((f.gussSchaden + f.gussJe * this.offen) * m); if (!p || weit(p, a) < 0.3) return aus({ schaden: voll }, [], 'Zieh oder tippe in eine Richtung'); const winkel = Math.atan2(p.y - a.y, p.x - a.x), l = this.gussziele(a.x, a.y, winkel); return aus({ winkel, schaden: voll }, l, l.length ? null : 'Der Guss träfe niemanden'); }
    const voll = Math.round((f.sturzSchaden + f.sturzJe * this.offen) * m), g = p && this.im(f, a.x, a.y, f.sturzWeite).filter((q) => weit(q, p) <= 1.3).sort((q, r) => weit(q, p) - weit(r, p) || q.nr - r.nr)[0];
    return g ? aus({ haupt: g, x: g.x, y: g.y, r: f.sturzRadius, schaden: voll }, [g, ...this.sturzziele(g, g)], null) : aus({ schaden: voll }, [], p && Math.hypot(p.x - a.x, p.y - a.y) > f.sturzWeite ? 'Zu weit weg von Niva' : 'Tippe einen Gegner an');
  }
  folge(p) {
    const h = this.folgeHindernis(); if (h) return { ok: false, ...h }; const a = this.an, f = this.werte(a.id), v = this.folgeschau(p); if (!v.ok) return { ok: false, art: 'ziel', grund: v.grund };
    if (a.id === 'ritt') { a.kehrt = true; a.ab = a.s; this.spiel.melde('grossfolge', { ...a, x: ortVon(a.bahn, a.s).x, y: ortVon(a.bahn, a.s).y }); }
    else if (a.id === 'korr') { const n = this.offen; a.winkel = v.winkel; this.spiel.melde('grossfolge', { ...a, offen: n, winkel: v.winkel }); for (const g of v.ziele) this.triff(g, f.gussSchaden + f.gussJe * n); this.ende('gebrochen'); }
    else { a.sturz = { nr: v.haupt.nr, x: v.haupt.x, y: v.haupt.y, rest: f.sturzDauer, offen: this.offen, ersatz: false }; a.schlag = f.schlaege.length; this.spiel.melde('grossfolge', { ...a }); }
    return { ok: true };
  }

  // ---------- Wirkung ----------
  /** Schaden mit eigener Herkunft: kein Held, kein Turm, kein Relikt und keine Kette hängt daran. Tod und Belohnung laufen wie immer. */
  triff(g, basis, zurueck = false) {
    const s = this.spiel, a = this.an, vor = [s.urheber, s.dauernd]; s.urheber = null; s.dauernd = s.wachtschlag = true; const n = s.schade(g, basis * a.stufe, this.werte(a.id).typ); [s.urheber, s.dauernd] = vor; s.wachtschlag = false;
    a.schaden += n; if (zurueck) a.zurueck++; if (!a.gegner.includes(g.nr)) { a.gegner.push(g.nr); a.treffer++; } g.treffer = 0.12; return n;
  }
  /** Bosse und Magieimmune halten ihre eigenen Grenzen. Der stärkere Zustand gewinnt immer, siehe Spiel.lege. */
  hemme(g, f) { if (g.weg || g.daten.immun) return; const n = g.daten.leben ? f.bremseBoss ?? 0 : f.bremse; if (n) this.spiel.bremse(g, 1 - n, f.bremsdauer); }

  /** Läuft einmal je Simulationsschritt im Kampf, nach den Türmen und den Befehlen der Wacht. In der Baupause steht alles still. */
  schritt(dt) {
    const a = this.an; if (!a) return; const f = this.werte(a.id); a.t += dt; if (a.id === 'ritt') { this.reite(a, f, dt); return; }
    if (a.sturz) { this.stuerze(a, f, dt); return; }
    while (a.schlag < f.schlaege.length && a.t >= f.schlaege[a.schlag] - NULL) this.schlage(a, f);
    if (a.id === 'korr') { const g = this.im(f, a.x, a.y, f.radius).sort(vorn)[0]; if (g) a.winkel = Math.atan2(g.y - a.y, g.x - a.x); } if (a.t >= f.dauer - NULL) this.ende('vorbei');
  }
  schlage(a, f) {
    const l = this.schlagziele(f, a.x, a.y); a.schlag++; if (a.id === 'korr' && l[0]) a.winkel = Math.atan2(l[0].y - a.y, l[0].x - a.x);
    this.spiel.melde('grossschlag', { id: a.id, x: a.x, y: a.y, r: f.radius, winkel: a.winkel, nr: a.schlag, orte: l.map((g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug })) }); for (const g of l) { this.triff(g, f.schaden); this.hemme(g, f); }
  }
  reite(a, f, dt) {
    const von = a.s; if (a.feld !== this.spiel.feld.fluss) { a.feld = this.spiel.feld.fluss; [a.grund, a.lang] = this.bahnen.pruefe(a.bahn, a.s, a.lang, a.grund ?? 0); }
    a.s = a.kehrt ? Math.max(a.grund ?? 0, von - f.zurueckTempo * dt) : Math.min(a.lang, von + f.weite / f.dauer * dt); const schon = a.kehrt ? a.her : a.hin;
    // Der ganze Zug ist eine Trefferzone auf der Strecke selbst. Eine Nachbarschleife hat eine andere Stelle auf der Bahn, auch wenn sie daneben liegt.
    for (const [g, q] of this.bahnen.auf(a.bahn, Infinity, f.breite)) if (!schon.includes(g.nr) && (a.kehrt ? q <= von + f.zug && q >= a.s - NULL : q >= von - f.zug && q <= a.s + NULL)) { schon.push(g.nr); const o = { x: g.x, y: g.y }; this.spiel.melde('grossschlag', { id: 'ritt', ...o, kehrt: a.kehrt, orte: [o] }); this.triff(g, a.kehrt ? f.zurueckSchaden : f.schaden, a.kehrt); if (!a.kehrt) this.hemme(g, f); }
    if (a.kehrt ? a.s <= (a.grund ?? 0) + NULL : a.s >= a.lang - NULL) this.ende(a.kehrt ? 'heim' : 'vorbei');
  }
  stuerze(a, f, dt) {
    const s = this.spiel, z = a.sturz, finde = () => s.gegner.aktiv.find((g) => g.nr === z.nr && this.trifft(f, g)); let g = finde(); if (g) { z.x = g.x; z.y = g.y; }
    else if (!z.ersatz) { z.ersatz = true; g = this.im(f, z.x, z.y, f.sturzRadius).sort(vorn)[0]; if (g) { z.nr = g.nr; z.x = g.x; z.y = g.y; } }
    if ((z.rest -= dt) > NULL) return; const neben = g ? this.sturzziele(g, z) : []; s.melde('grossschlag', { id: 'niva', sturz: true, x: z.x, y: z.y, r: f.sturzRadius, leer: !g, orte: g ? [g, ...neben].map((q) => ({ x: q.x, y: q.y, flug: !!q.daten.flug })) : [] });
    if (g) { this.triff(g, f.sturzSchaden + f.sturzJe * z.offen); for (const q of neben) this.triff(q, f.nebenSchaden); } this.ende('gestuerzt');
  }
  /** Der belegte Ertrag bleibt für die Anzeige stehen. */
  ende(wie) {
    const a = this.an; if (!a) return; this.an = null; const n = a.treffer, satz = `${n ? `${n} Gegner getroffen` : 'Niemanden getroffen'}${a.zurueck ? ` · ${a.zurueck} auf dem Rückweg` : ''}`; this.ertrag = { id: a.id, wie, treffer: n, zurueck: a.zurueck, schaden: a.schaden, satz }; this.zaehler.push({ id: a.id, welle: a.welle, treffer: n, zurueck: a.zurueck, schaden: a.schaden, wie }); this.spiel.melde('grossende', { ...a, wie, satz, treffer: n });
  }
  /** Sieg, Niederlage oder Neubeginn: nichts bleibt stehen. */
  raeume() { this.an = null; }

  // ---------- Speichern ----------
  /** Im Kampf gehören Ansprüche und Getroffene dazu. Zwischen den Wellen lebt kein Gegner mehr, dann dürfen alte Nummern nicht bleiben: Nach dem Laden zählen sie von vorn. */
  /** Steht schon etwas auf dem Spiel, das eine ältere Fassung beim Speichern verlöre? */
  get benutzt() { return !!this.an || this.ruhm.wert !== this.d.ruhm.start; }
  sichere() {
    const kampf = this.spiel.zustand === 'welle', { feld, ...a } = this.an ?? {}; return { gross: { v: 1, ...this.ruhm.sichere(kampf), auswahl: [...this.auswahl], ...(this.an ? { an: structuredClone(kampf ? a : { ...a, gegner: [], ...(a.hin ? { hin: [], her: [] } : {}) }) } : {}) } };
  }
  lade(d) {
    this.ruhm.lade(d?.v === 1 ? d : null); this.an = null; if (d?.v !== 1) return; const da = Array.isArray(d.auswahl) ? [...new Set(d.auswahl)].filter((id) => this.d.maechte[id]) : []; if (da.length === this.d.auswahl.length) this.auswahl = da; this.an = this.lese(d.an);
  }
  /** Eine unlesbare Wirkung entfällt, der Rest des Stands gilt trotzdem. */
  lese(a) {
    const f = a && Object.hasOwn(this.d.maechte, a.id) && this.werte(a.id), zahlen = (...l) => l.every(Number.isFinite), nrn = (l) => Array.isArray(l) && l.every(Number.isInteger); if (!f || !zahlen(a.t, a.stufe, a.treffer, a.zurueck, a.schaden) || a.t < 0 || a.stufe < 1 || !nrn(a.gegner)) return null;
    if (a.id === 'ritt' ? !(zahlen(a.s, a.lang, a.ab) && nrn(a.hin) && nrn(a.her) && Array.isArray(a.bahn) && a.bahn.length > 1 && a.bahn.every((k) => Array.isArray(k) && this.spiel.feld.innen(...k)) && a.lang <= f.weite + NULL) : !(zahlen(a.x, a.y, a.winkel) && a.t < f.dauer && Number.isInteger(a.schlag) && a.schlag >= 0 && (!a.sturz || zahlen(a.sturz.nr, a.sturz.x, a.sturz.y, a.sturz.rest, a.sturz.offen)))) return null;
    const q = structuredClone(a); q.lauf = ++this.nummer; return q;
  }
}
