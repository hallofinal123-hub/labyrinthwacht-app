// Die Eigenheit eines Helden: das, was nur er kann. Ohne Grafik.
// Der Baum in daten/talente.json nennt Namen, Text und Zahlen. Was ein Talent mit `eigen` wirklich tut, steht beim Helden in src/eigen/.
// Hier liegen nur das Gerüst und die Helfer, die sich alle teilen: Dinge auf dem Feld, Uhren, Zähler, Buch.
//
// Die Eigenheit gilt, sobald ein Held sein erstes Talent hat. `e.k.<id>` sind die Zahlen eines gewählten Talents, sonst undefined.
// Schleifensperre wie in heldentalente.js: Was hier ausgeteilt wird, löst weder Talente noch andere Eigenheiten aus.
import { allewege, dichteste, weit, neben, melde } from './kunsthilfe.js';
import { schlicht, schlichtTrifft, schlichtbar } from './kuenste8.js';
import { trifftArt } from './zielkunst.js';
import { EIGEN } from './eigen/alle.js';

/** So oft in der Sekunde schaut eine Eigenheit nach dem Rechten. Bewegte Dinge laufen in jedem Schritt. */
const TAKT = 0.1;
export const boden = (g) => !g.daten.flug && !g.daten.ding, boss = (g) => !!g.daten.leben, gross = (g) => !!g.daten.leben || !!g.elite;
export { weit, neben };

export class Eigenheit {
  constructor(t) { this.t = t; this.h = t.h; this.s = t.spiel; this.d = EIGEN[t.h.id] ?? null; this.buch = {}; this.k = {}; this.dinge = []; this.leer(); }
  get an() { return !!this.d && this.t.auswahl.length > 0; }
  get zeit() { return this.s.zeit; }
  get farbe() { return this.t.farbe; }
  /** Die Zahlen der Eigenheit selbst, wie sie im Talentfenster stehen. */
  get w() { return this.zahlen ?? this.t.baum.eigenheit?.w ?? {}; }
  /** Alles, was nur für diese Welle gilt. `ganz` räumt auch das Feld. */
  leer(ganz = true) { this.z = {}; this.uhren = new Map(); this.zahl = new Map(); this.oft = new Map(); this.plan = []; this.lief = 0; if (ganz) this.dinge.length = 0; }
  /** Ruft einen Haken des Helden auf. Solange ein Talent wirkt, bleibt er still. */
  auf(name, ...a) { const f = this.d?.[name]; if (!f || this.t.tief || !this.an) return undefined; this.t.tief = true; try { return f.call(this.d, this, ...a); } finally { this.t.tief = false; } }
  baue(knoten) {
    this.k = {}; this.zahlen = null; for (const k of knoten) if (k?.eigen) this.k[k.id] = k.w ?? {};
    // Meistertalente setzen Zahlen der Eigenheit oder der Spezialfähigkeit herauf. Die Daten selbst bleiben, wie sie sind.
    for (const k of knoten) for (const [wo, v] of Object.entries(k?.steigert ?? {})) { const neu = Object.fromEntries(Object.entries(v).map(([n, q]) => [n, typeof q === 'string' ? k.w[q.slice(1)] : q])); if (wo === 'eigenheit') this.zahlen = { ...this.w, ...neu }; else if (this.k[wo]) this.k[wo] = { ...this.k[wo], ...neu }; }
  }

  // ---------- Zählen ----------
  /** Merkt, dass ein Talent gewirkt hat, und gibt seine Zahlen. */
  war(id) { this.t.wirkt[id] = (this.t.wirkt[id] ?? 0) + 1; return this.k[id]; }
  /** Höchstens n-mal je Welle. */
  einmal(id, n = 1) { const q = this.oft.get(id) ?? 0; if (q >= n) return false; this.oft.set(id, q + 1); return true; }
  offen(id, n = 1) { return (this.oft.get(id) ?? 0) < n; }
  /** Erst wieder nach so vielen Sekunden. */
  pause(id, sekunden) { if ((this.uhren.get(id) ?? -1) > this.zeit) return false; this.uhren.set(id, this.zeit + sekunden); return true; }
  jeder(id, n) { const q = (this.zahl.get(id) ?? 0) + 1; this.zahl.set(id, q % n); return q >= n; }
  spaeter(sekunden, tu) { this.plan.push({ um: this.zeit + sekunden, tu }); }

  // ---------- Ziele ----------
  get alle() { return this.s.gegner.aktiv.filter((g) => this.s.zielbar(g) && !g.daten.ding); }
  nah(p = this.h, r = 2) { return this.alle.filter((g) => weit(g, p) <= r).sort((a, b) => weit(a, p) - weit(b, p)); }
  dicht(r = 1.6, weite = 99, l = this.alle) { const n = l.filter((g) => weit(g, this.h) <= weite); return n.length ? dichteste(n, this.s.gegner.aktiv, r) : null; }
  stark(weite = 99, l = this.alle) { return l.filter((g) => weit(g, this.h) <= weite).reduce((a, g) => (!a || g.lp > a.lp ? g : a), null); }
  vorn(l = this.alle) { return l.reduce((a, g) => (!a || g.rest < a.rest ? g : a), null); }
  tuerme(p = this.h, r = 3, zahl = 99) { return this.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && weit(t, p) <= r).sort((a, b) => weit(a, p) - weit(b, p)).slice(0, zahl); }
  /** Türme, die einen Zusatzschuss abgeben können. */
  schuetzen(p = this.h, r = 4) { return this.tuerme(p, r).filter(schlichtbar); }
  helden(r = 99, p = this.h) { return this.s.helden.filter((q) => q.lebt && weit(q, p) <= r); }
  freunde(r = 99) { return this.helden(r).filter((q) => q !== this.h); }
  wund(r = 99) { const l = this.helden(r); return l.length ? l.reduce((a, b) => (b.lp / b.maxLp < a.lp / a.maxLp ? b : a)) : null; }
  /** Die Stelle auf einem Weg, die einem Ort am nächsten liegt. */
  wegbei(p) { let b = null, d = Infinity; for (const bahn of allewege(this.s)) for (let i = 0; i < bahn.length; i++) { const n = weit(bahn[i], p); if (n < d) { d = n; b = { bahn, i, x: bahn[i].x, y: bahn[i].y }; } } return b; }
  /** Eine Stelle, die auf dem Weg so viele Felder weiter zum Eingang (minus) oder zum Ausgang (plus) liegt. */
  wegab(p, felder) { const w = this.wegbei(p); if (!w) return null; const i = Math.max(0, Math.min(w.bahn.length - 1, w.i + felder)); return { bahn: w.bahn, i, x: w.bahn[i].x, y: w.bahn[i].y }; }

  /** Ist dieser Gegner schon an dem Helden vorbei und läuft auf den Ausgang zu? */
  vorbei(g, felder = 1.5) { const p = this.z.ort; if (!p || p.um < this.zeit - 0.5) { const w = this.wegbei(this.h); this.z.ort = { um: this.zeit, rest: w ? w.bahn.length - 1 - w.i : 0 }; } return boden(g) && g.rest < this.z.ort.rest - felder; }

  // ---------- Wirken ----------
  weh(g, faktor, typ = 'zauber') { if (!g || g.weg) return 0; return this.h.kette.abgeleitet(g, this.h.schaden * faktor, typ) ?? 0; }
  /** Schaden ringsum. `stark` von 1 bis 3 bestimmt, wie heftig es aussieht. */
  knall(p, r, faktor, { stark = 1, farbe = this.farbe, typ, nur, bild = {} } = {}) { const l = this.s.umkreis(p.x, p.y, r).filter((g) => !g.daten.ding && (!nur || nur(g))); melde(this.h, 'wumms', p, { r, stark, farbe, ...bild }); for (const g of l) this.weh(g, faktor, typ); return l; }
  ring(p, r, farbe = this.farbe) { this.s.melde('talent', { form: 'ring', x: p.x, y: p.y, r, farbe }); }
  wort(p, text, farbe = this.farbe) { this.s.melde('talent', { form: 'wort', x: p.x, y: p.y, text, farbe }); }
  strahl(a, b, farbe = this.farbe, breit = true) { melde(this.h, 'mlinie', a, { zx: b.x, zy: b.y, farbe, breit }); }
  /** Alles auf einer geraden Bahn. */
  bahn(a, b, breit, faktor, { farbe = this.farbe, nur, typ } = {}) { const l = this.alle.filter((g) => (!nur || nur(g)) && neben(g, a.x, a.y, b.x, b.y) <= breit); this.strahl(a, b, farbe); for (const g of l) this.weh(g, faktor, typ); return l; }
  bremse(g, wert, dauer) { if (!g.daten.immun) this.s.bremse(g, 1 - wert, dauer); }
  halte(g, dauer) { if (!g.daten.immun) this.s.betaeube(g, dauer); }
  brich(g, wert, dauer) { this.s.brich(g, wert, dauer); }
  gift(g, faktor, dauer) { this.s.vergifte(g, this.h.schaden * faktor, dauer, null, this.h); }
  mal(g, wert, dauer) { if (g.malBis > this.zeit && g.mal > wert) return; g.mal = wert; g.malBis = this.zeit + dauer; }
  /** Drängt zurück. Jeder Stoß am selben Gegner braucht länger bis zum nächsten, sonst stünde ein Pulk für immer. */
  schieb(g, felder) { if (!boden(g)) return false; const a = g.estoss?.nr === g.nr ? g.estoss : { mal: 0, bis: -1 }; if (a.bis > this.zeit || !this.s.schiebe(g, felder, 6)) return false; g.estoss = { nr: g.nr, mal: a.mal + 1, bis: this.zeit + 2 * (a.mal + 1) }; return true; }
  heile(q, anteil) { const vor = q.lp; q.heile(q.maxLp * anteil); if (q.lp > vor + 1) this.s.melde('talent', { form: 'heilt', x: q.x, y: q.y, summe: q.lp - vor, farbe: '#7af09a' }); return q.lp - vor; }
  /** Ein Schild über einen Anteil des Lebens. Ein stärkerer bleibt. */
  schild(q, anteil, dauer) { const n = q.maxLp * anteil; if (q.deckung?.bis > this.zeit && (q.deckung.anteil || q.deckung.punkte > n)) return; q.deckung = { punkte: n, bis: this.zeit + dauer }; this.s.melde('talent', { form: 'schild', x: q.x, y: q.y, farbe: this.farbe }); }
  schirm(q, wert, dauer, id) { q.talent.schirme(wert, dauer, `${this.h.id}-${id}`); }
  eile(i, sekunden) { const a = this.h.abkling; if (a[i] > 0) a[i] = Math.max(0, a[i] - sekunden); }
  /** Türme stärker machen. `art` ist schaden, tempo oder weite. */
  boost(id, l, art, wert, dauer) { if (!l.length) return; const neu = !(this.t.tuerme.get(id)?.bis > this.zeit); this.t.tuerme.set(id, { tuerme: new Set(l), art, wert, bis: this.zeit + dauer }); if (neu) for (const t of l.slice(0, 4)) this.s.melde('talent', { form: 'turm', x: t.x, y: t.y, farbe: this.farbe }); }
  /** Ein Turm schießt einmal zusätzlich, schlicht und ohne Nebenwirkung. Ohne Ziel passiert nichts. */
  schuss(t, anteil, g = null) { const s = this.s, z = g && !g.weg && s.zielbar(g) && s.trifftBei(t, g) && trifftArt(t.daten, g) ? g : s.waehleZiel(t); if (!z || z.daten.ding) return false; if (t.daten.tempo) schlicht(this.h, t, z, anteil); else { t.rueck = 1; t.winkel = Math.atan2(z.y - t.y, z.x - t.x); this.strahl(t, z, t.daten.farbe ?? '#bfe0ff', false); schlichtTrifft(s, { gegner: z, turm: t, anteil, schlicht: this.h, art: t.art, winkel: t.winkel }); } return true; }
  rufe(figur, p, dauer, faktor, e = {}) { this.s.melde('ruf', { x: p.x, y: p.y, farbe: this.farbe }); return this.s.schatten.hole({ held: this.h, x: p.x, y: p.y, rest: dauer * (1 + this.h.rudelzeit), knall: 0, schaden: this.h.schaden * faktor * (1 + this.h.rudel), figur, asche: null, folgt: null, flaeche: 0, warte: 0, winkel: this.h.winkel, ziel: null, ...e }); }
  zone(p, r, dauer, faktor, e = {}) { const z = { x: p.x, y: p.y, r, rest: dauer, uhr: 0.2, schaden: this.h.schaden * faktor, farbe: this.farbe, held: this.h, talent: true, ...e }; this.s.zonen.push(z); return z; }

  // ---------- Dinge auf dem Feld ----------
  /** Legt etwas hin, das liegen bleibt. Mehr als `max` der gleichen Art gibt es nie, das älteste weicht. */
  lege(art, p, { max = 9, dauer = Infinity, ...e } = {}) { const l = this.von(art); while (l.length >= max) this.nimm(l.shift()); const d = { art, x: p.x, y: p.y, seit: this.zeit, bis: this.zeit + dauer, r: 0.3, farbe: this.farbe, winkel: (p.x * 7 + p.y * 3) % 6.28, ...e }; this.dinge.push(d); return d; }
  von(art) { return this.dinge.filter((d) => d.art === art); }
  nimm(d) { const i = this.dinge.indexOf(d); if (i >= 0) this.dinge.splice(i, 1); return d; }
  /** Schickt ein Ding den Weg entlang, gegen die Laufrichtung oder mit ihr. Jeder auf der Bahn wird einmal getroffen. `ende` kommt, wenn es liegen bleibt. */
  rolle(d, felder, { tempo = 6, mit = false, breit = 0.75, treffe, ende = null }) { const w = this.wegbei(d); if (!w) { ende?.(d); return; } d.bahn = mit ? w.bahn.slice(w.i, w.i + felder + 1) : w.bahn.slice(Math.max(0, w.i - felder), w.i + 1).reverse(); d.bei = 0; d.tempo = tempo; d.breit = breit; d.schon = new Set(); d.treffe = treffe; d.ende = ende; }
  rollt(d, dt) {
    let weg = d.tempo * dt; while (weg > 0 && d.bahn) { const z = d.bahn[d.bei]; if (!z) { const ende = d.ende; d.bahn = d.treffe = d.ende = null; ende?.(d); return; } const l = weit(z, d); d.winkel = Math.atan2(z.y - d.y, z.x - d.x); if (l > weg) { d.x += (z.x - d.x) / l * weg; d.y += (z.y - d.y) / l * weg; weg = 0; } else { d.x = z.x; d.y = z.y; weg -= l; d.bei++; } }
    d.dreh = (d.dreh ?? 0) + dt * d.tempo * 2; for (const g of this.s.umkreis(d.x, d.y, d.breit)) if (boden(g) && !d.schon.has(g.nr)) { d.schon.add(g.nr); d.treffe(g, d); }
  }

  // ---------- Vom Spiel gerufen ----------
  schritt(dt) {
    if (!this.an) return; if (this.s.zustand !== 'welle') { if (this.plan.length) this.plan.length = 0; return; }
    this.t.tief = true; try {
      for (const d of [...this.dinge]) { if (d.bahn) this.rollt(d, dt); else if (d.bis <= this.zeit) this.nimm(d); }
      if (this.plan.length) { const l = this.plan.filter((p) => p.um <= this.zeit); if (l.length) { this.plan = this.plan.filter((p) => p.um > this.zeit); for (const p of l) p.tu(); } }
      if ((this.lief += dt) >= TAKT) { const d = this.lief; this.lief = 0; this.d.takt?.(this, d); }
    } finally { this.t.tief = false; }
  }
  /** Zu Beginn jeder Welle. Was liegen bleiben darf, sagt der Held mit `bleibt`. */
  welle() { const q = this.an && this.d.bleibt, b = typeof q === 'function' ? q(this) : q || []; this.dinge = this.dinge.filter((d) => b.includes(d.art)); const alt = this.z; this.leer(false); this.z.alt = alt; this.auf('welle'); }
  mehr(g, echt) { return this.an && this.d.mehr ? this.d.mehr(this, g, echt) || 0 : 0; }
  get schutz() { return this.an && this.d.schutz ? this.d.schutz(this) || 0 : 0; }
  rabatt(art) { return this.an && this.h.lebt && this.d.rabatt ? this.d.rabatt(this, art) || 0 : 0; }
  /** Was der Held gerade gesammelt hat: [wie viel, höchstens, Farbe]. Steht als Punkte um ihn herum und im Talentfenster. */
  get stand() { return this.an && this.d.stand ? this.d.stand(this) : null; }

  // ---------- Speichern ----------
  sichere() { const b = Object.fromEntries(Object.entries(this.buch).filter(([, v]) => v !== undefined && v !== null)); return Object.keys(b).length ? { eigenheit: structuredClone(b) } : {}; }
  lade(d) { this.leer(); this.buch = {}; if (d && typeof d === 'object' && !Array.isArray(d)) for (const [k, v] of Object.entries(d)) if (typeof v === 'number' ? Number.isFinite(v) : ['string', 'boolean', 'object'].includes(typeof v)) this.buch[k] = structuredClone(v); this.d?.geladen?.(this); }
}
/** Hält eine Eigenheit den Gegner auf, der gerade den Ausgang erreicht? */
export const haeltAusgang = (s, g) => s.helden.some((h) => h.lebt && h.talent.eigen.auf('ausgang', g) === true);
/** Rettet eine Eigenheit einen Helden vor dem tödlichen Treffer? */
export const rettetHelden = (s, q) => s.helden.some((h) => (h.lebt || h === q) && h.talent.eigen.auf('faengt', q) === true);
/** Rabatt der Helden auf neue Türme, Ausbau oder Mauern. Zusammen nie mehr als ein Zehntel. */
export const heldenrabatt = (s, art) => Math.min(0.1, s.helden.reduce((n, h) => n + h.talent.eigen.rabatt(art), 0));
/** Für die Grafik: alles, was liegt, läuft oder gesammelt ist. */
export const eigendinge = (s) => s.helden.flatMap((h) => h.talent.eigen.dinge);
