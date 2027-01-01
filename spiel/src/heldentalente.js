// Der persönliche Talentbaum eines Helden. Ohne Grafik.
// Jeder Knoten steht in daten/talente.json und sagt mit Regeln, was er tut: Wann passiert etwas, unter welcher Bedingung, und was dann?
// Zahlen stehen genau einmal da, in `w`. Text und Regeln holen sie sich von dort ("$a"), deshalb stimmt die Beschreibung immer mit der Wirkung überein.
//
// Schleifensperre: Was ein Talent austeilt, läuft über `abgeleitet`, und solange ein Talent wirkt, löst es kein weiteres aus.
import { bereinige, finde, hindernis, fuelle } from './talente.js';
import { hebeHervor } from './varianten.js';
import { kurvenziel, wiederhole } from './veteran.js';
import { turmsalve } from './kuenste8.js';
import { stufe as rangwert, dichteste } from './kunsthilfe.js';
import { Eigenheit } from './eigenheit.js';

const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Mehr Schutz geben Talente zusammen nie, gleich wie viele zugleich wirken. */
export const SCHUTZ_MAX = 0.35;
/** Setzt "$a" durch die Zahl aus `w`. */
const setzeEin = (v, w) => (typeof v === 'string' && v[0] === '$' ? w[v.slice(1)] : Array.isArray(v) ? v.map((q) => setzeEin(q, w)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, setzeEin(q, w)])) : v);
const rechneMit = (alt, tu) => (Array.isArray(alt) ? alt.map(tu) : tu(alt ?? 0));
const rund = (n) => Math.round(n * 1e4) / 1e4;
/** Verändert die Werte einer Fähigkeit: `setz` ersetzt, `faktor` vervielfacht, `plus` zählt dazu. Das Original bleibt, wie es ist. */
export function veraendere(f, { setz = {}, faktor = {}, plus = {}, effekt = null } = {}) {
  const n = { ...f, ...setz, ...(effekt ? { effekt: veraendere(f.effekt, effekt) } : {}) }; for (const [k, v] of Object.entries(faktor)) n[k] = rechneMit(n[k], (q) => rund(q * v)); for (const [k, v] of Object.entries(plus)) n[k] = rechneMit(n[k], (q) => rund(q + v)); return n;
}

const volle = new WeakMap();
/** Der Baum eines Helden samt allem, was in daten/spaet.json dazukommt: dritte Art, Meistertalente und Ausbauten. */
export function vollerBaum(daten, id) {
  const alt = daten.talente?.[id], neu = daten.spaet?.helden[id]; if (!alt || !neu) return alt ?? null; if (volle.has(alt)) return volle.get(alt);
  const spaet = (k) => ({ ...k, spaet: true }), b = { ...alt, marken: { ...alt.marken, ...neu.marken }, aeste: alt.aeste.map((a) => ({ ...a, meister: neu.meister[a.id]?.map(spaet) })), abschluss: [...alt.abschluss, neu.art], ausbau: neu.ausbau.map(spaet), ende: neu.ende }; volle.set(alt, b); return b;
}

/** Bedingungen, die an einer Regel stehen dürfen. Alle müssen gelten. */
const WENN = {
  marke: (t, id, g) => !!g && t.hatMarke(id, g), flug: (t, v, g) => !!g && !!g.daten.flug === v, boss: (t, v, g) => !!g && !!g.daten.leben === v, elite: (t, v, g) => !!g && (!!g.elite || !!g.daten.leben) === v,
  gebremst: (t, v, g) => !!g && g.bremszeit > 0 === v, betaeubt: (t, v, g) => !!g && (g.betaeubt > 0 || g.fadenBis > t.zeit || g.froschBis > t.zeit) === v, gift: (t, v, g) => !!g && g.giftzeit > 0 === v, bruch: (t, v, g) => !!g && g.bruch > 0 === v,
  unterLp: (t, n, g) => !!g && g.lp < g.maxLp * n, ueberLp: (t, n, g) => !!g && g.lp > g.maxLp * n, nah: (t, r, g) => !!g && weit(g, t.h) <= r, fern: (t, r, g) => !!g && weit(g, t.h) >= r, vorn: (t, n, g) => !!g && g.rest < n,
  dicht: (t, n, g) => !!g && t.spiel.umkreis(g.x, g.y, 1.6).length >= n, einzeln: (t, r, g) => !!g && t.spiel.umkreis(g.x, g.y, r).length <= 1, folge: (t, n, g) => !!g && t.letztes === g.nr && t.folge >= n, wechsel: (t, v, g) => !!g && (t.letztes !== g.nr) === v,
  unter: (t, n) => t.h.lp < t.h.maxLp * n, ueber: (t, n) => t.h.lp > t.h.maxLp * n, mana: (t, n) => t.h.mana >= t.h.maxMana * n, steht: (t, s) => t.h.ruhe >= s || t.stehtNoch > t.zeit, laeuft: (t, v) => (t.h.eilt || t.h.weg.length > 0 || t.h.ruhe < 0.4) === v,
  bedraengt: (t, n) => t.spiel.umkreis(t.h.x, t.h.y, 2).length >= n, rausch: (t, v) => !!t.h.rausch === v, tuerme: (t, n) => t.spiel.tuerme.filter((q) => q.daten.typ && weit(q, t.h) <= 3).length >= n, helfer: (t, n) => t.helfer().length >= n,
  kurve: (t, r) => !!kurvenziel(t.h, r), frisch: (t, s) => t.zeit - (t.zauberUm ?? -99) <= s,
  ult: (t, v) => !!t.ult === v, ruhig: (t, s) => t.zeit - (t.zauberUm ?? t.wellenAb ?? 0) >= s, vorrat: (t, [id, n]) => (t.vorrat.get(id) ?? 0) >= n, allein: (t, r) => !t.neben(r), begleitet: (t, r) => t.neben(r), viele: (t, [n, r]) => t.spiel.umkreis(t.h.x, t.h.y, r).length >= n, wenige: (t, [n, r]) => t.spiel.umkreis(t.h.x, t.h.y, r).length <= n,
};
const TUT = {
  marke(t, e, z) { for (const g of z) t.markiere(e.id, g, e.dauer); },
  schaden(t, e, z) { for (const g of z) t.h.kette.abgeleitet(g, t.h.schaden * e.wert, e.typ ?? 'held'); if (e.r && z.length) t.spiel.melde('talent', { form: 'ring', x: z[0].x, y: z[0].y, r: e.r, farbe: t.farbe }); },
  mana(t, e) { for (const h of t.wen(e)) h.fuelleMana(e.wert); }, heile(t, e) { for (const h of t.wen(e)) { const vor = h.lp; h.heile(h.maxLp * e.wert); if (h.lp > vor + 1) t.spiel.melde('talent', { form: 'heilt', x: h.x, y: h.y, summe: h.lp - vor, farbe: '#7af09a' }); } },
  schutz(t, e) { for (const h of t.wen(e)) h.talent.schirme(e.wert, e.dauer, `${t.h.id}-${e.id ?? e.wert}`); }, tempo(t, e) { for (const h of t.wen(e)) h.schwinge(`talent-${t.h.id}-${e.id ?? ''}`, e.wert, e.dauer, e.max ?? 1); },
  hieb(t, e) { for (const h of t.wen(e)) h.talent.staerke = { wert: e.wert, n: e.schlaege ?? 1, bis: t.zeit + (e.dauer ?? 8) }; },
  tuerme(t, e, z, g) { const p = e.um === 'ziel' && g ? g : t.h, l = t.spiel.tuerme.filter((q) => q.daten.typ && !q.daten.held && (!e.arten || e.arten.includes(q.art) || q.daten.kombi?.some((k) => e.arten.includes(k))) && weit(q, p) <= (e.r ?? 3)).sort((a, b) => weit(a, p) - weit(b, p)).slice(0, e.zahl ?? 99); if (l.length) t.tuerme.set(e.id ?? e.art, { tuerme: new Set(l), art: e.art, wert: e.wert, bis: t.zeit + e.dauer }); for (const q of l.slice(0, 4)) t.spiel.melde('talent', { form: 'turm', x: q.x, y: q.y, farbe: t.farbe }); },
  bremse(t, e, z) { for (const g of z) if (!g.daten.immun) t.spiel.bremse(g, 1 - e.wert, e.dauer); }, betaeube(t, e, z) { for (const g of z) if (!g.daten.immun) t.spiel.betaeube(g, e.dauer); }, bruch(t, e, z) { for (const g of z) t.spiel.brich(g, e.wert, e.dauer); },
  gift(t, e, z) { for (const g of z) t.spiel.vergifte(g, t.h.schaden * e.wert, e.dauer, null, t.h); }, mal(t, e, z) { for (const g of z) { if (g.malBis > t.zeit && g.mal > e.wert) continue; g.mal = e.wert; g.malBis = t.zeit + e.dauer; } }, schiebe(t, e, z) { for (const g of z) t.spiel.schiebe(g, e.wert, 5); },
  eile(t, e) { const h = t.h; for (const i of e.f ?? [0, 1, 2, 4]) if (h.abkling[i] > 0) h.abkling[i] = Math.max(0, h.abkling[i] - e.wert); },
  zone(t, e, z, g) { const p = e.um === 'selbst' || !g ? t.h : g; t.spiel.zonen.push({ x: p.x, y: p.y, r: e.r, rest: e.dauer, uhr: 0.2, schaden: t.h.schaden * (e.wert ?? 0), bremse: e.bremst ? 1 - e.bremst : undefined, heilt: e.heilt, farbe: e.farbe ?? t.farbe, held: t.h, talent: true }); },
  /** Eine eigene Fähigkeit wirkt schwächer noch einmal. Das löst weder Talente noch weitere Nachklänge aus. */
  wieder(t, e, z) { const f = t.h.gelernt[e.f] ? t.h.faehigkeit(e.f) : null; if (f) wiederhole(t.h, f, t.h.gelernt[e.f], { nach: e.nach ?? 0.6, anteil: e.wert, weiter: !!e.weiter, stumm: true }, z); },
  /** Hat gerade kein Turm ein Ziel, warten die Schüsse bis zu vier Sekunden darauf. */
  salve(t, e, z, g) { if (turmsalve(t.h, { r: e.r ?? 4, zahl: e.zahl ?? 1, anteil: e.wert, ziel: e.gleich ? g : null })) return; const bis = e.bis ?? t.zeit + 4; if (t.zeit < bis) TUT.danach(t, { nach: 0.4, tut: [{ ...e, bis }] }, z, g); },
  einschlag(t, e, z) { const s = t.spiel; z.forEach((g, i) => { s.melde('talent', { form: 'ring', x: g.x, y: g.y, r: e.r, farbe: t.farbe }); s.spaeter.push({ um: s.zeit + (e.nach ?? 0.6) + i * 0.25, ziel: g, nr: g.nr, x: g.x, y: g.y, r: e.r, menge: t.h.schaden * e.wert, held: t.h, bild: e.bild ?? 'meteor', form: e.form, farbe: e.farbe ?? t.farbe, still: true, rand: e.rand }); }); },
  kette(t, e, z, g) { if (g && !g.weg) t.h.kette.kette(g, { schaden: t.h.schaden * e.wert, ziele: e.zahl, weite: e.weite ?? 2, abfall: e.abfall ?? 1 }); },
  schild(t, e) { for (const h of t.wen(e)) { const n = h.maxLp * e.wert; if (h.deckung?.bis > t.zeit && (h.deckung.anteil || h.deckung.punkte > n)) continue; h.deckung = { punkte: n, bis: t.zeit + e.dauer }; t.spiel.melde('talent', { form: 'schild', x: h.x, y: h.y, farbe: t.farbe }); } },
  ruf(t, e, z, g) { const s = t.spiel, h = t.h, p = e.um === 'ziel' && g ? g : h; for (let i = 0; i < (e.zahl ?? 1); i++) { const a = i * 2.4 + 0.6, x = p.x + Math.cos(a) * 0.8, y = p.y + Math.sin(a) * 0.8; s.melde('ruf', { x, y, farbe: t.farbe }); s.schatten.hole({ x, y, rest: e.dauer * (1 + h.rudelzeit), held: h, schaden: h.schaden * e.wert * (1 + h.rudel), figur: e.figur ?? 'ghul', asche: null, folgt: null, flaeche: e.flaeche ?? 0, warte: 0, winkel: a, ziel: null, ...(e.bremst ? { bremst: e.bremst } : {}), ...(e.wacht ? { anker: { x: p.x, y: p.y }, wacht: e.wacht } : {}) }); } },
  sammle(t, e) { t.vorrat.set(e.id, Math.min(e.max, (t.vorrat.get(e.id) ?? 0) + (e.zahl ?? 1))); }, leere(t, e) { t.vorrat.delete(e.id); },
  /** Dieselben Wirkungen ein Stück später, am selben Gegner oder an dem, der dann dort steht. */
  danach(t, e, z, g) { t.plan.push({ um: t.zeit + e.nach, tut: e.tut, g, nr: g?.nr, x: (g ?? t.h).x, y: (g ?? t.h).y }); },
  laenger(t, e) { for (const s of t.helfer()) s.rest += e.wert; }, steht(t, e) { t.stehtNoch = t.zeit + e.dauer; },
};
const WANN = ['zauber', 'schlag', 'tod', 'schmerz', 'not', 'welle', 'verbrauch', 'turmtreffer', 'stand', 'ultende', 'bund'];
const IMMER = ['schaden', 'zauber', 'schutz'];
/** Werte des Helden, die ein Knoten fest erhöhen darf. */
const WERTE = ['lauf', 'manaReg', 'lpReg', 'ruestung', 'raub', 'dornen', 'eile', 'rudel', 'rudelzeit', 'reichweite', 'ausweichen', 'zauberkraft', 'turmKraft', 'bauTempo', 'bossSchaden', 'feuerkraft', 'turmKrit', 'manaTreffer', 'goldTod', 'finder', 'sicht'];

/** Prüft die Wirkung eines Knotens. Liefert den Fehler als Satz oder null. */
export function kennt(k, faehigkeiten = null) {
  for (const r of k.regeln ?? []) {
    if (r.immer ? !IMMER.includes(r.immer) : !WANN.includes(r.wann)) return `unbekannter Auslöser ${r.immer ?? r.wann}`;
    for (const b of Object.keys(r.wenn ?? {})) if (!WENN[b]) return `unbekannte Bedingung ${b}`; const tut = (r.tut ?? []).flatMap((e) => [e, ...(e.tut ?? [])]); for (const e of tut) if (!TUT[e.was]) return `unbekannte Wirkung ${e.was}`; if (!r.immer && !r.tut?.length) return 'Regel ohne Wirkung';
  }
  for (const n of Object.keys(k.werte ?? {})) if (!WERTE.includes(n)) return `unbekannter Wert ${n}`; if (faehigkeiten) for (const [i, v] of Object.entries(k.faehig ?? {})) { for (const n of [...Object.keys(v.faktor ?? {}), ...Object.keys(v.plus ?? {})]) if (faehigkeiten[i]?.[n] === undefined) return `Fähigkeit ${i} hat kein ${n}`; for (const n of Object.keys(v.effekt?.faktor ?? {})) if (faehigkeiten[i]?.effekt?.[n] === undefined) return `Fähigkeit ${i} hat keinen Effektwert ${n}`; }
  if (!k.regeln && !k.werte && !k.faehig && !k.variante && !k.eigen && !k.steigert) return 'ohne Wirkung'; const fehlt = /undefined/.test(JSON.stringify(setzeEin({ r: k.regeln, w: k.werte, f: k.faehig, u: k.ulti }, new Proxy(k.w ?? {}, { get: (o, n) => (n in o ? o[n] : 'undefined') }))));
  return fehlt ? 'verweist auf eine Zahl, die es nicht gibt' : null;
}

export class Heldentalente {
  constructor(h) { this.h = h; this.spiel = h.spiel; this.baum = vollerBaum(h.spiel.daten, h.id); this.auswahl = []; this.zurueck = false; this.farbe = this.baum?.farbe ?? '#ffd24a'; this.raus = []; this.eigen = new Eigenheit(this); this.leer(); this.baue(); }
  get zeit() { return this.spiel.zeit; }
  get regelsatz() { return this.spiel.daten.talente.regeln; }
  /** Alles, was nur vorübergehend gilt. */
  leer() { this.marken = new Map(); this.schirme_ = new Map(); this.tuerme = new Map(); this.pausen = new Map(); this.wellen = new Map(); this.zaehler = new Map(); this.staerke = null; this.letztes = null; this.folge = 0; this.stehtNoch = -1; this.tief = false; this.vorrat = new Map(); this.plan = []; this.ult = null; this.wirkt = {}; this.eigen.uhren.clear(); this.eigen.plan.length = 0; }

  // ---------- Punkte und Auswahl ----------
  punkteBei(stufe) { return this.baum ? this.regelsatz.stufen.filter((n) => n <= stufe).length : 0; }
  /** Späte Punkte gibt es im Endlosspiel für alle Helden zugleich, ein Nachzügler bekommt die fälligen auf einmal. */
  get wellen_() { return this.baum?.ausbau ? this.spiel.daten.spaet.regeln.wellen : []; }
  get spaetePunkte() { const n = this.wellen_.length ? this.spiel.abgeschlossen : 0; return this.wellen_.filter((w) => n >= w - 1).length; }
  get naechsteWelle() { const n = this.spiel.abgeschlossen; return this.wellen_.find((w) => n < w - 1) ?? null; }
  get punkte() { return this.punkteBei(this.h.stufe) + this.spaetePunkte; }
  get frei() { return this.punkte - this.auswahl.length; }
  get naechsteStufe() { return this.regelsatz.stufen.find((n) => n > this.h.stufe) ?? null; }
  lage(ohneZeit = false) {
    const h = this.h, ab = this.regelsatz.abschlussStufe; return { punkte: this.punkte, sperre: (k) => (k.spaet ? (this.spaetePunkte ? null : `Ab der Pause vor Welle ${this.wellen_[0]}`) : !k.variante ? null : h.stufe < ab ? `Erst ab Stufe ${ab}` : !ohneZeit && !h.gelernt[3] ? `Lerne zuerst ${h.faehigkeit(3).name}` : null) };
  }
  hindernis(id, auswahl = this.auswahl) { return hindernis(this.baum, auswahl, id, this.lage()) ?? (this.spiel.zustand === 'bauen' ? null : 'Nur zwischen den Wellen'); }
  /** Lohnt sich ein Blick in den Baum? */
  get wartet() { return this.frei > 0; }
  lerne(id) { const grund = this.hindernis(id); if (grund) return { ok: false, grund }; this.auswahl.push(id); this.baue(); this.h.rechne(); this.spiel.melde('heldtalent', { h: this.h, id }); return { ok: true }; }
  /** Der Weg, der zum Spielstil passt. Die Ultimate-Variante bleibt immer dem Spieler überlassen. */
  vorschlag(stil = this.h.stil) {
    const a = this.baum.aeste, wahl = (i) => a[i].knoten[(a[i].rat?.[stil] ?? 0) + 1].id, w = (i) => a[i].knoten[0].id, v = (i) => a[i].knoten[3].id, l = stil === 'angriff' ? [w(0), wahl(0), v(0), w(2), wahl(2), v(2)] : stil === 'schutz' ? [w(1), wahl(1), v(1), w(2), wahl(2), v(2)] : [w(0), w(1), wahl(0), w(2), wahl(1), wahl(2)];
    const m = a.flatMap((q) => (q.meister ? [(q.meister.find((k) => k.rat === stil) ?? q.meister[0]).id] : [])), fertig = (i) => l.includes(v(i)) || this.auswahl.includes(v(i)), reif = m.filter((_, i) => fertig(i));
    const neu = [], alle = [...this.auswahl], lage = { ...this.lage(), punkte: this.punkte }; for (const id of [...l, ...reif, ...a.flatMap((_, i) => [w(i), wahl(i), v(i)]), ...m]) if (!alle.includes(id) && !hindernis(this.baum, alle, id, lage)) { alle.push(id); neu.push(id); } return neu;
  }
  /** Was der Vorschlag jetzt lernt. Ab drei Talenten bleibt ein Punkt für die Art der stärksten Fähigkeit zurück, im Endlosspiel auch einer für ihren Ausbau. */
  jetzt(stil) { const l = this.vorschlag(stil), da = this.auswahl.length, sparen = (this.variante < 0 ? 1 : 0) + (this.spaetePunkte && this.ausbau < 0 ? 1 : 0); let n = 0; while (n < l.length && this.frei - n > (da + n >= 3 ? sparen : 0)) n++; return l.slice(0, n); }
  uebernimm(stil) { let n = 0; for (const id of this.jetzt(stil)) if (this.lerne(id).ok) n++; return n; }
  get variante() { return this.baum?.abschluss.findIndex((k) => this.auswahl.includes(k.id)) ?? -1; }

  get ausbau() { return this.baum?.ausbau?.findIndex((k) => this.auswahl.includes(k.id)) ?? -1; }
  /** Warum sich diese Entscheidung nicht zurücknehmen lässt, sonst null. Nur Meistertalent, Ausbau und Art, einmal je Held und Partie. */
  zurueckHindernis(id) { const f = this.baum && finde(this.baum, id); return !f || f.i < 5 || !this.auswahl.includes(id) ? 'Das lässt sich nicht zurücknehmen' : this.zurueck ? 'Schon einmal zurückgenommen' : this.spiel.zustand !== 'bauen' || this.spiel.vorbei ? 'Nur zwischen den Wellen' : null; }
  nimmZurueck(id) { const grund = this.zurueckHindernis(id); if (grund) return { ok: false, grund }; const weg = finde(this.baum, id).i === 9 ? [id, ...this.baum.ausbau?.map((k) => k.id) ?? []] : [id]; this.auswahl = this.auswahl.filter((k) => !weg.includes(k)); this.zurueck = true; this.baue(); this.h.rechne(); return { ok: true }; }

  /** Übersetzt die gewählten Knoten in Regeln. */
  baue() {
    this.nach = Object.fromEntries(WANN.map((w) => [w, []])); this.immer = Object.fromEntries(IMMER.map((w) => [w, []])); this.werte = []; this.faehig = {}; this.ulti = null; this.fertig = {};
    for (const k of [...this.auswahl.map((id) => finde(this.baum, id)?.knoten), ...(this.h.veteran?.knoten ?? [])]) { if (!k) continue; const id = k.id; const e = (v) => setzeEin(v, k.w ?? {}); (k.regeln ?? []).forEach((r, i) => { const q = { ...e(r), id: `${id}-${i}` }; (q.immer ? this.immer[q.immer] : this.nach[q.wann]).push(q); }); if (k.werte) this.werte.push(e(k.werte)); for (const [i, v] of Object.entries(k.faehig ?? {})) (this.faehig[i] ??= []).push(k.stelle === +i ? { ...e(v), name: k.name, text: fuelle(k.text, k.w) } : e(v)); if (k.variante) this.ulti = { art: k.variante, name: k.name, text: fuelle(k.text, k.w), w: k.w ?? {}, werte: e(k.ulti ?? {}) }; }
    this.eigen.baue(this.auswahl.map((id) => finde(this.baum, id)?.knoten)); this.turmwart = this.nach.turmtreffer.length > 0;
  }
  /** Basis und Meisterwahl stehen schon in `f`. Danach kommt, was Talente an der Fähigkeit ändern, bei der vierten zuletzt die Variante. */
  veredle(i, f) {
    if (!f || (!this.faehig[i] && !(i === 3 && this.ulti))) return f; const alt = this.fertig[i]; if (alt?.aus === f) return alt.f;
    let n = f; for (const v of this.faehig[i] ?? []) { n = veraendere(n, v); if (v.name) n.zusatz = [n.zusatz, `<b>${v.name}:</b> ${v.text}`].filter(Boolean).join(' '); } if (i === 3 && this.ulti) n = { ...veraendere(n, this.ulti.werte), variante: this.ulti.art, v: this.ulti.w, zusatz: [f.zusatz, `<b>${this.ulti.name}:</b> ${this.ulti.text}`].filter(Boolean).join(' ') }; this.fertig[i] = { aus: f, f: n }; return n;
  }
  /** Feste Zuschläge, am Ende von Held.rechne. */
  zaehle() { for (const w of this.werte) for (const [k, n] of Object.entries(w)) this.h[k] += n; if (this.werte.length) { this.h.ausweichen = Math.min(0.6, this.h.ausweichen); this.h.eile = Math.min(0.5, this.h.eile); } }

  // ---------- Marken ----------
  markiere(id, g, dauer) { this.marken.set(id, { g, nr: g.nr, bis: this.zeit + dauer }); this.spiel.melde('talent', { form: 'marke', x: g.x, y: g.y, farbe: this.farbe }); }
  hatMarke(id, g) { const m = this.marken.get(id); return !!m && m.nr === g.nr && m.bis > this.zeit; }
  /** Zeigt der Grafik, wer gerade eine Marke trägt. */
  markierte() { const l = []; for (const [id, m] of this.marken) if (m.bis > this.zeit && !m.g.weg && m.g.nr === m.nr) l.push({ id, g: m.g }); return l; }

  // ---------- Ereignisse ----------
  neben(r) { return this.spiel.helden.some((q) => q !== this.h && q.lebt && weit(q, this.h) <= r); }
  helfer() { return this.spiel.schatten.aktiv.filter((s) => !s.weg && s.held === this.h && s.eigen !== 'gefaehrte'); }
  wen(e) {
    const h = this.h, l = this.spiel.helden.filter((q) => q.lebt); if (e.wen === 'alle') return l.filter((q) => q === h || weit(q, h) <= (e.r ?? 99)); if (e.wen === 'schwach') return l.length ? [l.reduce((a, b) => (b.lp / b.maxLp < a.lp / a.maxLp ? b : a))] : [];
    if (e.wen === 'verbuendeter') return [l.filter((q) => q !== h && weit(q, h) <= (e.r ?? 4)).sort((a, b) => weit(a, h) - weit(b, h))[0] ?? h].filter((q) => q.lebt); return h.lebt ? [h] : [];
  }
  ziele(e, g, alle) {
    const s = this.spiel, z = e.auf === 'alle' ? alle : e.auf === 'um' && g ? s.umkreis(g.x, g.y, e.r ?? 1.5, g).sort((a, b) => weit(a, g) - weit(b, g)) : e.auf === 'kurve' ? [kurvenziel(this.h, e.r)].filter(Boolean) : e.auf === 'einschlag' ? ((p) => (p?.held === this.h ? s.umkreis(p.x, p.y, e.r) : []))(s.zonen.at(-1)) : e.auf === 'umHeld' ? s.umkreis(this.h.x, this.h.y, e.r ?? 2).sort((a, b) => weit(a, this.h) - weit(b, this.h)) : e.auf === 'vorderster' ? s.gegner.aktiv.filter((q) => s.zielbar(q)).sort((a, b) => a.rest - b.rest) : g ? [g] : [];
    return z.filter((q) => !q.weg && (e.boden ? !q.daten.flug : true)).slice(0, e.zahl ?? (e.auf === 'vorderster' ? 1 : 99));
  }
  passt(r, g) { for (const k in r.wenn) if (!WENN[k](this, r.wenn[k], g)) return false; return true; }
  /** Ein Ereignis. Solange ein Talent wirkt, zählt nur noch der Verbrauch einer Marke. */
  ereignis(art, g = null, alle = g ? [g] : [], von = null, f = null) {
    if (art === 'zauber') this.eigen.auf('zauber', von, g, alle, f ?? this.h.faehigkeit(von));
    const l = this.nach[art]; if (!l.length || (this.tief && art !== 'verbrauch') || !this.h.lebt) return;
    for (const r of l) {
      if (r.f && !r.f.includes(von)) continue; if (r.marke && r.marke !== von) continue;
      if (r.einmal && this.wellen.get(r.id) === this.spiel.welle) continue; if (r.pause && (this.pausen.get(r.id) ?? -1) > this.zeit) continue; if (r.wenn && !this.passt(r, g)) continue;
      if (r.mind && alle.filter((q) => !q.weg).length < r.mind) continue; if (r.jeder) { const n = (this.zaehler.get(r.id) ?? 0) + 1; this.zaehler.set(r.id, n % r.jeder); if (n < r.jeder) continue; }
      if (r.einmal) this.wellen.set(r.id, this.spiel.welle); if (r.pause) this.pausen.set(r.id, this.zeit + r.pause); this.wirkt[r.id] = (this.wirkt[r.id] ?? 0) + 1;
      const vor = this.tief; this.tief = true; try { this.tue(r.tut, g, alle); } finally { this.tief = vor; }
    }
  }
  /** `je` vervielfacht eine Wirkung mit dem gesammelten Vorrat. */
  tue(tut, g, alle) { for (const q of tut) { const e = q.je ? { ...q, wert: q.wert * (this.vorrat.get(q.je) ?? 0) } : q; TUT[e.was](this, e, this.ziele(e, g, alle), g); } }
  /** Die stärkste Fähigkeit beginnt. Ihr Ende kommt, wenn nichts mehr von ihr läuft. */
  beginneUlt(f) { const d = this.baum?.ende ?? rangwert(f.dauer, this.h.gelernt[3]) ?? 2; this.ult = { bis: this.zeit + (f.ende ?? d), f }; }
  get ultLaeuft() { const h = this.h; return !!(h.rausch || h.sturm || h.visier || h.verwandelt?.zweite || (h.verwandelt?.bis > this.zeit && !h.verwandelt.aus)); }
  ultschritt() {
    const u = this.ult, s = this.spiel; if (u.bis > this.zeit || this.ultLaeuft) return; if (!this.nach.ultende.length && !this.eigen.d?.ultende) { this.ult = null; return; }
    // Steht gerade niemand in der Nähe, wartet das Nachspiel kurz.
    const da = s.gegner.aktiv.filter((g) => s.zielbar(g)), nah = da.filter((g) => weit(g, this.h) <= (u.f.reichweite ?? 4) + 1), g = nah.length ? dichteste(nah, s.gegner.aktiv, 1.6) : da.sort((a, b) => a.rest - b.rest)[0]; if (!g && this.zeit < u.bis + 6) return;
    this.ult = null; this.ereignis('ultende', g ?? null, g ? [g] : []); this.eigen.auf('ultende', g ?? null);
  }
  planschritt() { const l = this.plan.filter((p) => p.um <= this.zeit); if (!l.length) return; this.plan = this.plan.filter((p) => p.um > this.zeit); const s = this.spiel, vor = this.tief; this.tief = true; try { for (const p of l) { const g = p.g && !p.g.weg && p.g.nr === p.nr ? p.g : s.umkreis(p.x, p.y, 2.5).sort((a, b) => weit(a, p) - weit(b, p))[0] ?? null; this.tue(p.tut, g, g ? [g] : []); } } finally { this.tief = vor; } }
  /** Eine eigene Fähigkeit hat gewirkt. Trifft sie erst später, zählt die dichteste Gruppe in ihrer Reichweite. */
  zauber(i, f, getroffen, haupt) {
    if (i === 3) this.beginneUlt(f); if (!this.nach.zauber.length) this.zauberUm = this.zeit; const l0 = this.nach.zauber.length && this.nach.zauber.some((r) => r.wenn?.ruhig); if (!l0) this.zauberUm = this.zeit; if (!this.nach.zauber.length && !this.eigen.d?.zauber) return; const s = this.spiel; let l = getroffen.filter((g) => !g.weg); if (!l.length && !getroffen.length) { const nah = s.gegner.aktiv.filter((g) => s.zielbar(g) && weit(g, this.h) <= (f.reichweite ?? 3)); l = haupt && !haupt.weg ? [haupt] : nah.sort((a, b) => a.rest - b.rest).slice(0, 1); }
    this.ereignis('zauber', l[0] ?? null, l, i, f); this.zauberUm = this.zeit;
  }
  /** Zuschlag auf einen Treffer des Helden, bevor er rechnet. */
  mehr(g, echt) {
    let n = 0; if (echt) { const k = this.staerke; if (k && k.bis > this.zeit && k.n > 0) n += k.wert; } n += hebeHervor(this.h, g, echt); const l = echt ? this.immer.schaden : this.immer.zauber; for (const r of l) if (!r.wenn || this.passt(r, g)) n += r.je ? r.wert * (this.vorrat.get(r.je) ?? 0) : r.wert; return n + this.eigen.mehr(g, echt);
  }
  /** Nach einem echten Schlag. `lebte`: Das Ziel stand vor dem Schlag noch. */
  schlag(g, menge) {
    if (this.staerke && --this.staerke.n <= 0) this.staerke = null;
    const m = this.nach.schlag; for (const [id, q] of this.marken) if (q.nr === g.nr && q.bis > this.zeit && this.verbraucht(id)) { this.marken.delete(id); this.menge = menge; this.ereignis('verbrauch', g, [g], id); }
    this.eigen.auf('schlag', g, menge); if (m.length) this.ereignis('schlag', g); if (this.letztes === g.nr) this.folge++; else { this.letztes = g.nr; this.folge = 1; }
  }
  /** Nimmt ein Schlag diese Marke weg? Das steht im Baum bei der Marke. */
  verbraucht(id) { return this.baum.marken?.[id]?.durch === 'schlag'; }
  /** Der erste Turmtreffer auf eine Turmmarke. Liefert den Zuschlag für diesen Treffer. */
  turmtreffer(g) {
    for (const [id, q] of this.marken) if (q.nr === g.nr && q.bis > this.zeit && this.baum.marken?.[id]?.durch === 'turm') { this.marken.delete(id); let mehr = 0; for (const r of this.nach.turmtreffer) if (r.marke === id && r.mehr) mehr += r.mehr; this.ereignis('turmtreffer', g, [g], id); this.ereignis('verbrauch', g, [g], id); return mehr; } return 0;
  }
  schirme(wert, dauer, id) { const a = this.schirme_.get(id); this.schirme_.set(id, { wert: a && a.bis > this.zeit ? Math.max(a.wert, wert) : wert, bis: Math.max(a?.bis ?? 0, this.zeit + dauer) }); }
  /** Anteil, um den eingehender Schaden sinkt. */
  get schutz() { let n = this.eigen.schutz; for (const r of this.immer.schutz) if (!r.wenn || this.passt(r, null)) n += r.wert; for (const [k, q] of this.schirme_) if (q.bis > this.zeit) n += q.wert; else this.schirme_.delete(k); return Math.min(SCHUTZ_MAX, n); }
  /** Nach einem Treffer auf den Helden. `vor` sind seine Leben davor. */
  schmerz(von, vor) {
    this.eigen.auf('schmerz', von && !von.weg ? von : null, Math.max(0, vor - this.h.lp)); this.ereignis('schmerz', von && !von.weg ? von : null); const h = this.h;
    if (this.nach.not.length) for (const r of this.nach.not) if (vor >= h.maxLp * r.unter && h.lp < h.maxLp * r.unter && h.lp > 0 && !(r.einmal && this.wellen.get(r.id) === this.spiel.welle)) { if (r.einmal) this.wellen.set(r.id, this.spiel.welle); this.wirkt[r.id] = (this.wirkt[r.id] ?? 0) + 1; this.tue(r.tut, von, von ? [von] : []); }
  }
  turmbonus(t, art) { let n = 0; for (const [k, b] of this.tuerme) if (b.bis <= this.zeit) this.tuerme.delete(k); else if (b.art === art && b.tuerme.has(t)) n += b.wert; return n; }
  /** Zu Beginn jeder Welle. */
  welle() { this.vorrat.clear(); this.plan = []; this.wellenAb = this.zeit; this.eigen.welle(); this.ereignis('welle'); }
  schritt(dt = 0) { this.eigen.schritt(dt); if (this.spiel.zustand !== 'welle') { this.ult = null; this.plan.length = 0; return; } if (this.ult) this.ultschritt(); if (this.plan.length) this.planschritt(); if (this.nach.stand.length && this.spiel.zustand === 'welle') for (const r of this.nach.stand) if (this.h.ruhe >= r.nach && (!r.wenn || this.passt(r, null)) && !((this.pausen.get(r.id) ?? -1) > this.zeit)) { this.pausen.set(r.id, this.zeit + r.pause); this.wirkt[r.id] = (this.wirkt[r.id] ?? 0) + 1; this.tue(r.tut, null, []); } }

  // ---------- Speichern ----------
  sichere() { return { ...this.eigen.sichere(), ...this.sichereWahl() }; }
  sichereWahl() { return this.auswahl.length ? { talente: [...this.auswahl], ...(this.zurueck ? { talentzurueck: true } : {}) } : this.zurueck ? { talentzurueck: true } : {}; }
  /** Stände ohne Talente behalten alle Punkte ungenutzt. Was nicht zusammenpasst, kommt als Punkt zurück. */
  lade(liste, zurueck = false, eigenheit = null) { this.leer(); this.eigen.lade(eigenheit); this.zurueck = !!zurueck; const r = this.baum ? bereinige(this.baum, liste, this.lage(true)) : { auswahl: [], raus: [] }; this.auswahl = r.auswahl; this.raus = r.raus; this.baue(); }
}
