// Spiellogik ohne Grafik. Einheiten: Kacheln und Sekunden.
// Zustände: bauen -> welle -> bauen ... -> gewonnen | verloren
// bauen: Türme, Laden, Schmiede, Fähigkeitspunkte. welle: Kampf im festen Takt.
// Takt: Erscheinen -> Gegner laufen -> Held -> Türme -> Geschosse -> Beute -> Abschlussprüfung.
import { bundwerte, vorhanden, erbwirkung, buende, binde, ladeBund } from './bund.js';
import { Grenzland } from './grenzland.js';
import { turmtreffer3, tod3 } from './dritteart.js';
import { tod9 } from './kuenste9.js';
import { direkt10, lampe10, tod10 } from './kuenste10.js';
import { AB, angriffsfaktor, bildfaktor, darfSchiessen, kampfbonus, nachEinschlag, nachKette, nachSchuss, nachStampf, nachTreffer, nachZug, randwert, seelenfaktor, spezbeginn, spezdaten, speztakt, speztod, spezschaden, spezwerte, spiegelwahl, trefferfaktor, zielzuschlag, zugmehr } from './spezial.js';
import { dichteste } from './kunsthilfe.js';
import { Wechselstube } from './wechselstube.js';
import { Endlos } from './endlos.js';
import { feldFuer } from './frontfeld.js';
import { Fronten } from './fronten.js';
import { FURT, RUNTER, trifftHin } from './gelaendewirkung.js';
import { Pool } from './pool.js';
import { heilanteil, turmsieg, schlichtTrifft, windschuss } from './kuenste8.js';
import { schaden, ZIELWAHL } from './regeln.js';
import { EIGEN, mineSchritt } from './kuenste.js';
import { ZIELE_MAX } from './herstellen.js';
import { Held } from './held.js';
import { bossSchritt } from './bosse.js';
import { lasseFallen, beuteSchritt, hebeAuf } from './beute.js';
import { STANDVERSION } from './stand.js';
import { haeltAusgang } from './eigenheit.js';
import { Heldenbau } from './heldenbau.js';
import { Relikte } from './relikte.js';
import { Edelsteine, LEER } from './edelsteine.js';
import { meisterkraefte } from './meisterkraft.js';
import { eile, einschlag, folgeziel, nebenziele, rechneSchuss, salvenzahl, trifftArt } from './zielkunst.js';
import { brandtakt, gegnerTod, laufwerk, turmschuss } from './schmiedewerk.js';
import { direkterTreffer, haeltAuf, legendentakt, trugbilder } from './legendenkraft.js';
import { Wacht } from './wacht.js';
import { Forschung } from './forschung.js';
import { Grossmacht } from './grossmacht.js';
import { blueteFaellt, bluetenSchritt, direkt, gegnerSchritt, gelaufen, gelockt, huelle, stoere, tropfenSchritt } from './gegnerkoennen.js';

/** Zustände mit Stärke und Dauer: Feld der Stärke, Feld der Zeit, Vergleich (über 0 heißt a ist stärker), Ruhewert. */
const ZUSTAND = { gift: ['gift', 'giftzeit', (a, b) => a - b, 0], bruch: ['bruch', 'bruchzeit', (a, b) => a - b, 0], bremse: ['bremse', 'bremszeit', (a, b) => b - a, 1] };
const abstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Spiel {
  /** @param daten Inhalt der JSON-Dateien  @param melde Funktion (art, werte) für Ton und Effekte
   *  @param held Kennung aus helden.json oder null  @param zufall Zufallsquelle, für Tests austauschbar */
  constructor(daten, melde = () => {}, held = null, zufall = Math.random) {
    this.daten = daten; this.melde = melde; this.helden = []; this.lenkt = 0;
    this.feld = feldFuer(daten.karte); this.grad = daten.wellen.grade[daten.grad] ?? {}; this.zonen = []; // Bodenflächen, die eine Zeit lang wirken
    this.gegner = new Pool(() => ({}));
    this.schuesse = new Pool(() => ({}));
    this.nummer = 0; this.tuerme = []; this.plan = []; this.spaeter = []; this.zufall = zufall;
    this.beute = new Pool(() => ({})); this.beute.hole = (w) => Pool.prototype.hole.call(this.beute, { alter: 0, flug: 0, warte: 0.6, splitter: 0, plus: 0, ...w }); this.selbstsammeln = true; this.selbstkauf = false; this.schatten = new Pool(() => ({})); this.schatten.hole = (w) => Pool.prototype.hole.call(this.schatten, { eigen: null, fest: false, anker: null, bremst: 0, wacht: 0, gross: undefined, breit: undefined, turm: undefined, ...w }); this.filter = 0; this.zerlegtFund = false; this.pech = 0; // Beute unter diesem Rang wird gleich verkauft
    this.gold = this.grad.gold ?? daten.wellen.start.gold; this.leben = this.maxLeben = this.grad.leben ?? daten.wellen.start.leben;
    this.holz = daten.wellen.holz.start; this.forschung = Object.fromEntries(Object.keys(daten.wellen.forschung).map((k) => [k, 0])); this.zinsUhr = 0; this.lehre = new Forschung(this);
    this.welle = 0; this.zeit = 0; this.zustand = 'bauen'; this.countdown = null; // vor Welle 1 ohne Zeitdruck
    this.legenden = []; this.braende = []; this.schuetze = null; this.urheber = null; this.dauernd = false; this.tropfen = []; // laufende Kräfte der Schmiedestücke, brennende Gegner und der Turm, der gerade trifft
    this.ziele = []; this.letztesWerk = null; // Rezepte, für die Zutaten öfter fallen, und das letzte Herstellen zum Zurücknehmen
    this.endlos = new Endlos(this); this.stube = new Wechselstube(this); this.relikte = new Relikte(this); this.steine = new Edelsteine(this); this.wacht = new Wacht(this); this.gross = new Grossmacht(this); if (held) this.helden = [new Held(this, held)]; this.heldenbau = new Heldenbau(this); this.lecks = [];
    this.front = daten.karte.tore ? new Fronten(this, daten.frontsaat) : null; this.front?.richteWege(); this.grenzland = daten.karte.sonder ? new Grenzland(this) : null;
  }

  /** Der Held, den der Spieler gerade lenkt. */
  get held() { return this.helden[this.lenkt] ?? null; }
  set held(h) { this.helden = h ? [h] : []; this.lenkt = 0; }
  /** Der erste Held. An ihm hängen die Heldenbauten. */
  get haupt() { return this.helden[0] ?? null; }
  /** Wechselt den gelenkten Helden. */
  lenke(h) { const i = this.helden.indexOf(h); if (i < 0 || i === this.lenkt) return false; this.lenkt = i; this.melde('gelenkt', h); return true; }
  /** Regeln für den nächsten freien Heldenplatz, null, wenn alle besetzt sind. */
  get heldenplatz() { const h = this.daten.helden; return [null, h.zweiter, h.dritter, h.vierter][this.helden.length] ?? null; }
  /** Warum gerade kein weiterer Held kommt, sonst null. */
  get zweitHindernis() {
    const r = this.heldenplatz; if (!this.haupt) return 'Es gibt keinen Helden'; if (!r) return 'Vier Helden sind das Höchste';
    if (this.welle + (this.zustand === 'bauen' ? 1 : 0) < r.abWelle) return `Ab Welle ${r.abWelle}`; if (this.gold < r.gold) return `Es fehlen noch ${r.gold - this.gold} Gold`; if (this.holz < r.holz) return `Es fehlt noch ${r.holz - this.holz} Holz`; return this.haupt.splitter < (r.splitter ?? 0) ? `Es fehlen noch ${r.splitter - this.haupt.splitter} Splitter` : null;
  }
  /** Ein weiterer Held kommt dazu: einige Stufen tiefer, mit eigener Ausrüstung und gemeinsamem Lager. */
  rufe(id) {
    const r = this.heldenplatz, a = this.haupt, grund = this.zweitHindernis ?? (!this.daten.helden.helden[id] ? 'Den Helden gibt es nicht' : this.helden.some((q) => q.id === id) ? 'Der Held ist schon da' : null); if (grund) return { ok: false, grund };
    this.gold -= r.gold; this.holz -= r.holz; a.splitter -= r.splitter ?? 0; const h = new Held(this, id, a); this.helden.push(h); while (h.stufe < Math.min(h.regeln.stufeMax, r.hoechstStufe ?? Infinity, a.stufe - r.stufenWeniger)) { h.stufe++; h.punkte++; } h.autotrank = a.autotrank; h.rechne(); h.lerneSelbst(); h.lp = h.maxLp; h.mana = h.maxMana;
    const p = this.freiNeben(a.posten, this.helden.length > 3 ? 1 : 0); h.x = p.x; h.y = p.y; h.posten = { ...p }; this.melde('heldda', h); this.melde('zweiter', h); return { ok: true, held: h };
  }
  /** Ein freies Feld neben p. `n` überspringt so viele, damit sich vier Helden nicht auf dasselbe stellen. */
  freiNeben(p, n = 0) { const f = this.feld; let da = null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [2, 0], [0, 2]]) { const x = Math.floor(p.x) + a, y = Math.floor(p.y) + b; if (f.innen(x, y) && !f.zu[f.i(x, y)]) { da = { x: x + 0.5, y: y + 0.5 }; if (!n--) return da; } } return da ?? { ...p }; }

  get letzte() { return this.auftrag ? this.auftrag.wellen : this.endlos.an ? Infinity : this.daten.wellen.wellen.length; }
  get vorbei() { return this.zustand === 'gewonnen' || this.zustand === 'verloren'; }
  /** Die höchste Welle, von der kein Gegner mehr kommt oder lebt. Stimmt auch bei früh gerufenen Wellen. */
  get abgeschlossen() { if (this.zustand === 'bauen') return this.welle; let n = this.welle + 1; for (const p of this.plan) n = Math.min(n, p.welle); for (const g of this.gegner.aktiv) if (!g.weg) n = Math.min(n, g.welle); return n - 1; }
  /** Grunddaten eines Turms oder Heldenbaus. */
  bauDaten(art) { return this.daten.tuerme[art] ?? this.heldenbau.alle[art]; }
  turmAuf(x, y) { return this.tuerme.find((t) => t.kx === x && t.ky === y); }

  // ---------- Bauen ----------
  kosten(art, x, y) {
    const alt = this.turmAuf(x, y);
    return (this.heldenbau.alle[art] ? this.heldenbau.preis(art, 0).gold : this.grundpreis(art)) - (alt?.art === 'barrikade' ? alt.bezahlt : 0);
  }
  /** Mit drei Teilen des Baumeister-Sets kostet der erste Turm jeder Welle die Hälfte. */
  halbiert(art) { return this.helden.some((h) => h.halberTurm) && !this.halbVerbraucht && art !== 'barrikade' && !this.heldenbau.alle[art] && !this.daten.tuerme[art].kombi; }
  grundpreis(art) { return this.daten.tuerme[art].kombi ? this.kombipreis(art) : this.lehre.bauen(Math.ceil(this.daten.tuerme[art].kosten * (this.halbiert(art) ? 0.5 : 1)), art); }

  /** Holz, das der Bau kostet. */
  bauHolz(art) { return this.heldenbau.alle[art] ? this.heldenbau.preis(art, 0).holz : this.daten.tuerme[art].kombi ? this.kombiholz(art) : this.daten.tuerme[art].holz ?? 0; }

  /** Im Wachtauftrag sind nur manche Türme erlaubt. */
  darfBauen(art) { return !this.auftrag || this.auftrag.tuerme.includes(art); }

  pruefeBau(art, x, y) {
    if (!this.darfBauen(art)) return { ok: false, grund: 'Gehört nicht zu diesem Auftrag' };
    const grund = this.heldenbau.alle[art] && this.heldenbau.hindernis(art); if (grund) return { ok: false, grund };
    const alt = this.turmAuf(x, y), boden = this.bauDaten(art).boden, max = this.bauDaten(art).hoechstens;
    if (max && vorhanden(this, art) >= max) return { ok: false, grund: `Mehr als ${max} davon geht nicht` };
    if (boden) { const f = this.feld; return alt || !f.innen(x, y) || f.sperre[f.i(x, y)] || f.zu[f.i(x, y)] ? { ok: false, grund: alt ? 'Hier steht schon etwas' : 'Hier kannst du nicht bauen' } : { ok: true, fluss: f.fluss }; }
    if (alt) return alt.art === 'barrikade' && art !== 'barrikade' ? { ok: true, fluss: this.feld.fluss, alt } : { ok: false, grund: 'Hier steht schon ein Turm' };
    return this.feld.pruefe(x, y, this.gegner.aktiv.filter((g) => !g.daten.ding));
  }

  baue(art, x, y) {
    if (this.vorbei) return { ok: false, grund: 'Das Spiel ist vorbei' };
    const p = this.pruefeBau(art, x, y);
    if (!p.ok) return p;
    const preis = this.kosten(art, x, y);
    if (this.gold < preis) return { ok: false, grund: 'Dafür fehlt noch Gold' };
    const holz = this.bauHolz(art);
    if (this.holz < holz) return { ok: false, grund: `Dafür brauchst du ${holz} Holz` };
    const fertig = this.lehre.fertigbau(art); if (fertig) this.lehre.fertigWeg = true; if (this.halbiert(art)) this.halbVerbraucht = true; this.gold -= preis; this.holz -= holz;
    if (p.alt) this.tuerme.splice(this.tuerme.indexOf(p.alt), 1);
    else if (!this.bauDaten(art).boden) this.feld.setze(x, y, true, p.fluss);
    const t = this.stelleHin(art, x, y, { ...(this.daten.tuerme[art]?.kombi ? { stufe: this.daten.tuerme.stufen.vollAb } : fertig ? { stufe: 1, fertig } : {}), bezahlt: (p.alt?.bezahlt ?? 0) + preis, holz, unter: p.alt && !p.alt.neu ? { bezahlt: p.alt.bezahlt, neu: false } : null }); // eine alte Barrikade kommt bei Rücknahme zurück
    this.melde('bau', t);
    return { ok: true, turm: t };
  }

  stelleHin(art, x, y, werte) {
    const t = { art, daten: this.bauDaten(art), kx: x, ky: y, x: x + 0.5, y: y + 0.5, stufe: 0, warte: 0, winkel: -Math.PI / 2, rueck: 0,
      ziel: 'erster', bezahlt: 0, holz: 0, weg: null, neu: true, unter: null, summe: 0, steine: [], edel: LEER, plus: 0, spez: null, sw: null, z: {}, ...werte };
    this.tuerme.push(t); if (this.heldenbau.alle[art]) this.heldenbau.setze(t); return t;
  }

  ausbauPreis(t) {
    if (t.daten.held) return this.heldenbau.sperre(t) ? 0 : this.heldenbau.preis(t.art, t.stufe + 1).gold;
    const f = this.daten.tuerme.stufen.preis[t.stufe];
    return t.art !== 'barrikade' && !t.daten.kombi && f ? Math.round(t.daten.kosten * f * (1 - this.ausbaurabatt) / 5) * 5 : 0;
  }
  ausbauHolz(t) { return t.daten.held ? this.heldenbau.preis(t.art, t.stufe + 1)?.holz ?? 0 : this.daten.tuerme.stufen.holz[t.stufe] ?? 0; }
  /** Die beiden Meisterwege, wenn mit dem nächsten Ausbau einer gewählt werden muss. */
  wegwahl(t) { return t.weg === null && t.stufe + 1 === this.daten.tuerme.stufen.wegAb ? this.daten.tuerme.wege[t.art] ?? null : null; }
  /** Der Meisterweg überschreibt einzelne Grundwerte des Turms. */
  setzeWeg(t, weg) { const w = this.daten.tuerme.wege[t.art]?.[weg]; if (w) { t.weg = weg; t.daten = { ...this.daten.tuerme[t.art], ...w.werte, name: w.name, text: w.text }; } if (t.spez !== null) this.setzeSpez(t, t.spez); }
  /** Die Spezialisierung ab Stufe VII ändert den Turm noch einmal, auf Grundlage seines Meisterwegs. */
  setzeSpez(t, spez) {
    const w = this.daten.tuerme.wege[t.art]?.[t.weg], sw = spez === null ? null : spezwerte(this.daten, t.art, spez, t.stufe); t.spez = sw ? spez : null; t.sw = sw; t.z = {};
    if (!t.daten.held) t.daten = bundwerte(this.daten, t, spezdaten({ ...this.daten.tuerme[t.art], ...(w ? { ...w.werte, name: w.name, text: w.text } : {}) }, sw));
  }

  // ---------- Stufen VII bis IX ----------
  /** Was die nächste Stufe über VI kostet und ab wann es sie gibt. Null: gibt es hier nicht. */
  hoeher(t) {
    const p = this.daten.tuerme.spezial, b = p.bauwerke[t.art], q = b && this.endlos.an && t.stufe >= this.daten.tuerme.stufen.vollAb ? p.stufen[t.stufe - AB + 1] : null; if (!q) return null; const k = b.preis ?? 1;
    return { stufe: t.stufe + 1, ab: q.ab, gold: Math.round(q.gold * k * (1 - this.ausbaurabatt) / 5) * 5, holz: q.holz, splitter: q.splitter, sperre: this.abgeschlossen + 1 < q.ab ? `Ab Welle ${q.ab}` : null, wahl: t.spez === null };
  }
  /** Alle Rabatte rechnet forschung.js zusammen. */
  get ausbaurabatt() { return this.lehre.rabatt('ausbau'); }
  /** Baut auf VII, VIII oder IX aus. Auf VII gehört die Wahl dazu. */
  steigere(t, spez = t.spez) {
    if (this.vorbei || !this.steht(t)) return false; const p = this.hoeher(t), h = this.haupt; if (!p || p.sperre || !spezwerte(this.daten, t.art, spez, p.stufe) || (t.spez !== null && spez !== t.spez)) return false;
    if (this.gold < p.gold || this.holz < p.holz || (p.splitter && !(h?.splitter >= p.splitter))) return false;
    this.gold -= p.gold; this.holz -= p.holz; if (p.splitter) h.splitter -= p.splitter; t.bezahlt += p.gold; t.holz += p.holz; t.extra = { gold: (t.extra?.gold ?? 0) + p.gold, holz: (t.extra?.holz ?? 0) + p.holz, splitter: (t.extra?.splitter ?? 0) + p.splitter }; t.stufe = p.stufe; this.setzeSpez(t, spez); this.melde('ausbau', t); return true;
  }
  /** Die andere Spezialisierung, nur in der Bauphase. Beim ersten Mal kostenlos. Das Gold zählt nicht zum Verkaufswert. */
  umlernpreis(t) { return t.sw ? (t.umgelernt ? this.daten.tuerme.spezial.umlernen : 0) : null; }
  lerneUm(t) {
    const p = this.umlernpreis(t); if (p === null || this.vorbei || !this.steht(t)) return { ok: false, grund: 'Hier gibt es nichts zu wechseln' }; if (this.zustand !== 'bauen') return { ok: false, grund: 'Wechseln geht nur zwischen den Wellen' }; if (this.gold < p) return { ok: false, grund: `Noch ${p - this.gold} Gold` };
    this.gold -= p; t.umgelernt = (t.umgelernt ?? 0) + 1; this.setzeSpez(t, 1 - t.spez); this.melde('ausbau', t); return { ok: true, turm: t };
  }
  /** Ein Kombi-Turm, der eine Stufe über VI übernommen hat, wählt seine Spezialisierung ohne Aufpreis. */
  waehleSpez(t, spez) { if (this.vorbei || !this.steht(t) || t.spez !== null || t.stufe < AB || !spezwerte(this.daten, t.art, spez, t.stufe)) return false; this.setzeSpez(t, spez); this.melde('ausbau', t); return true; }

  /** Steht genau dieser Turm noch? Schützt vor doppeltem Verkauf und alten Verweisen. */
  steht(t) { return !!t && this.turmAuf(t.kx, t.ky) === t; }

  /** Alle Türme derselben Art und Stufe, auf demselben Meisterweg. `geht` sagt, für wie viele Gold und Holz reichen. */
  gleiche(t) {
    const preis = this.ausbauPreis(t), holz = this.ausbauHolz(t), liste = !preis || t.daten.held || this.wegwahl(t) ? [] : [t, ...this.tuerme.filter((q) => q !== t && q.art === t.art && q.stufe === t.stufe && q.weg === t.weg)];
    return { liste, preis, holz, geht: liste.length ? Math.min(liste.length, Math.floor(this.gold / preis), holz ? Math.floor(this.holz / holz) : Infinity) : 0 };
  }
  /** Baut so viele davon aus, wie der Vorrat hergibt. Der gewählte Turm kommt zuerst. */
  ausbauenAlle(t) { let n = 0; for (const q of this.gleiche(t).liste) { if (!this.ausbauen(q)) break; n++; } return n; }
  ausbauen(t, weg = 0) {
    if (this.vorbei || !this.steht(t)) return false;
    const preis = this.ausbauPreis(t), holz = this.ausbauHolz(t), wahl = this.wegwahl(t); if (wahl && !(Number.isInteger(weg) && wahl[weg])) return false;
    if (!preis || this.gold < preis || this.holz < holz) return false;
    if (wahl) this.setzeWeg(t, weg);
    this.gold -= preis; this.holz -= holz; t.bezahlt += preis; t.holz += holz; t.stufe++;
    this.melde('ausbau', t);
    return true;
  }

  /** In der Bauphase frisch Gebautes gibt es voll zurück, sonst den Verkaufsanteil. */
  verkaufswert(t) { return t.neu || this.helden.some((h) => h.lebt && h.talent.eigen.auf('vollerpreis', t)) ? t.bezahlt - (t.unter?.bezahlt ?? 0) : Math.floor(t.bezahlt * (this.relikte.wert('verkaufMinus') > 0 ? 0.5 : this.daten.wellen.verkauf)); }

  verkaufe(t) {
    if (this.vorbei || !this.steht(t)) return false;
    this.gold += this.verkaufswert(t); if (!t.neu) for (const h of this.helden) if (h.lebt && h.talent.eigen.auf('vollerpreis', t)) { h.talent.eigen.buch.zieht = 1; break; } if (t.neu && t.fertig) this.lehre.fertigWeg = false; if (t.neu) { this.holz += t.holz; if (this.haupt) this.haupt.splitter += t.extra?.splitter ?? 0; } this.steine.leere(t);
    this.tuerme.splice(this.tuerme.indexOf(t), 1);
    if (t.daten.held) this.heldenbau.entferne(t);
    if (t.neu && t.unter) this.stelleHin('barrikade', t.kx, t.ky, t.unter); else if (!t.daten.boden) this.feld.setze(t.kx, t.ky, false);
    this.melde('verkauf', t);
    return true;
  }

  // ---------- Kombi-Türme ----------
  /** Welche Verbindungen dieser Turm eingehen kann. Die übrigen Teile dürfen überall auf dem Feld stehen: fertige zuerst, dann die nächsten. `teile` sind die Türme, die verbraucht würden, `fehlt` nennt, was noch nicht da oder noch nicht auf VI ist. */
  kombis(t) {
    const voll = this.daten.tuerme.stufen.vollAb, liste = []; if (t.stufe < voll || t.daten.kombi || t.daten.held) return liste;
    for (const [art, d] of Object.entries(this.daten.tuerme)) if (d.kombi?.includes(t.art) && this.darfBauen(art)) {
      const rest = [...d.kombi], teile = [], fehlt = []; rest.splice(rest.indexOf(t.art), 1);
      for (const k of rest) { const n = this.tuerme.filter((q) => q.art === k && q !== t && !teile.includes(q)).sort((a, b) => (b.stufe >= voll) - (a.stufe >= voll) || (a.stufe >= voll ? a.stufe - b.stufe || a.plus - b.plus : b.stufe - a.stufe) || abstand(a, t) - abstand(b, t))[0]; if (n) teile.push(n); if (!(n?.stufe >= voll)) fehlt.push({ art: k, turm: n ?? null }); }
      const genug = d.hoechstens && vorhanden(this, art) >= d.hoechstens ? `Mehr als ${d.hoechstens} davon geht nicht` : null; liste.push({ art, daten: d, teile, fehlt, sperre: genug, bereit: !fehlt.length && !genug });
    }
    return liste.sort((a, b) => b.bereit - a.bereit || a.fehlt.length - b.fehlt.length || a.daten.kombi.length - b.daten.kombi.length);
  }
  /** Verbindet alle Teile. Bezahlte Stufen über VI: Die höchste geht mit, die der anderen kommen voll zurück. Hier steht danach der Kombi-Turm, auf den anderen Feldern bleibt je eine Barrikade, damit sich der Weg nicht ändert. Was auf dem Weg lag, verschwindet. */
  verschmelze(t, art) {
    if (this.vorbei || !this.steht(t)) return { ok: false, grund: 'Der Turm steht nicht mehr' }; const k = this.kombis(t).find((q) => q.art === art); if (!k?.bereit) return { ok: false, grund: k?.sperre ?? `Es fehlt: ${k ? k.fehlt.map((f) => `${this.daten.tuerme[f.art].name} VI`).join(', ') : 'der Partner'}` };
    if (this.gold < k.daten.kosten) return { ok: false, grund: 'Dafür fehlt noch Gold' }; if (this.holz < k.daten.holz) return { ok: false, grund: `Dafür brauchst du ${k.daten.holz} Holz` };
    this.gold -= k.daten.kosten; this.holz -= k.daten.holz; const alle = [t, ...k.teile], fuehrt = alle.reduce((a, b) => (b.stufe > a.stufe ? b : a)), ort = t.daten.boden ? k.teile.find((q) => !q.daten.boden) ?? t : t;
    for (const q of alle) { const e = q !== fuehrt && q.extra; if (e) { this.gold += e.gold; this.holz += e.holz; if (this.haupt) this.haupt.splitter += e.splitter; q.bezahlt -= e.gold; q.holz -= e.holz; } this.steine.leere(q); this.tuerme.splice(this.tuerme.indexOf(q), 1); }
    const mauern = alle.filter((q) => q !== ort && !q.daten.boden), zahl = (f) => alle.reduce((n, q) => n + f(q), 0);
    const neu = this.stelleHin(art, ort.kx, ort.ky, { bezahlt: zahl((q) => q.bezahlt) + k.daten.kosten - 4 * mauern.length, holz: zahl((q) => q.holz) + k.daten.holz, stufe: fuehrt.stufe, ...(fuehrt.extra ? { extra: fuehrt.extra } : {}), ziel: t.ziel, neu: false, summe: zahl((q) => q.summe), wellen: Math.max(...alle.map((q) => q.wellen ?? 0)) }); for (const q of mauern) this.stelleHin('barrikade', q.kx, q.ky, { bezahlt: 4, neu: false }); this.melde('verschmolzen', neu); return { ok: true, turm: neu };
  }
  buende(t) { return buende(this, t); }
  binde(t, partner) { return binde(this, t, partner); }
  /** Direktkauf: alle Teile bis VI und das Verbinden, dazu ein Aufschlag. Rabatte aus der Forschung zählen wie bei den Teilen, die von Helden und Relikten nicht. So bleibt er immer teurer als seine Einzeltürme. */
  kombipreis(art) { const t = this.daten.tuerme, f = t.stufen.preis, r = 1 - this.lehre.rabatt('ausbau', true), teil = (k) => this.lehre.bauen(t[k].kosten, k, true) + f.reduce((n, q) => n + Math.round(t[k].kosten * q * r / 5) * 5, 0); return Math.ceil((t[art].kombi.reduce((n, k) => n + teil(k), 0) + t[art].kosten) * t.stufen.direkt / 5) * 5; }
  kombiholz(art) { const t = this.daten.tuerme, je = t.stufen.holz.reduce((a, b) => a + b, 0); return t[art].kombi.reduce((n, k) => n + (t[k].holz ?? 0) + je, t[art].holz); }

  turmSchaden(t) { return t.daten.schaden * (t.stufe < AB ? 1 : spezschaden(this.daten, t.art, t.stufe)) * (this.welle < 34 ? 1 : kampfbonus(this, t)) * this.daten.tuerme.stufen.schaden[t.stufe] * (1 + this.aura(t, 'schaden')) * (1 + this.heldenbau.zuarbeit(t)) * (1 + t.edel.schaden) * this.verstaerkt(t) * this.forschungskraft * this.lehre.kraft(t) * this.erfahrung(t) * (1 + this.endlos.bonus('tuerme')) * (this.relikte.aktiv ? this.relikte.turm(t) : 1); }
  /** Die Forschungen für alle Türme vervielfachen einander: Geschärfte Waffen, Belagerungskunst und die Ewige Schmiede. Gilt auch für Heldenbauten. */
  get forschungskraft() { const f = this.daten.wellen.forschung; return (1 + this.forschung.waffen * f.waffen.wert) * (1 + this.forschung.belagerung * f.belagerung.wert) * (1 + this.forschung.ewig * f.ewig.wert); }
  /** Jede überstandene Welle macht einen Turm ein wenig stärker. */
  erfahrung(t) { const e = this.daten.tuerme.erfahrung; return 1 + Math.min(e.max, (t.wellen ?? 0) * e.jeWelle); }
  /** Faktor aus den Verstärkungen nach Stufe VI. */
  verstaerkt(t) { return t.plus ? this.daten.edelsteine.verstaerkung.schaden ** t.plus : 1; }
  /** Dasselbe für Türme, die nur helfen: Sie wachsen langsamer. */
  hilfskraft(t) { return 1 + t.plus * this.daten.edelsteine.verstaerkung.helfer; }
  /** Bonus für einen Turm: Heldenaura plus den stärksten Schrein in der Nähe. Ein Turm mit Stern stärkt auch sich selbst, sonst verlöre er durch das Verbinden den Schrein des anderen. */
  aura(t, art) {
    let banner = 0, summe = 0;
    for (const b of this.tuerme) if (b.daten.aura && (b !== t || t.bund) && abstand(b, t) <= this.reichweite(b)) banner = Math.max(banner, b.daten.aura[art][b.stufe] * (b === t ? this.daten.tuerme.stufen.bund.selbst : 1) * randwert(this, b, t) * this.hilfskraft(b) * (1 + b.edel[art]));
    for (const h of this.helden) if (h.lebt) summe += this.heldenaura(h, t, art); const hast = art === 'tempo' ? (this.turmhast?.bis > this.zeit ? this.turmhast.wert : 0) + (this.turmzorn?.bis > this.zeit ? this.turmzorn.wert : 0) : 0;
    return summe + hast + banner + (art === 'tempo' ? t.edel.tempo + (t.ruf?.bis > this.zeit ? t.ruf.tempo : 0) : 0);
  }
  /** Was ein lebender Held einem Turm gibt: Aura, Rausch und Ausrüstung. */
  heldenaura(h, t, art) {
    const a = abstand(h, t); return (h.aura[art] && a <= h.aura.radius ? h.aura[art] : 0) + (h.rausch && (h.rausch.zwei ? h.rausch.zwei.includes(t) : a <= (h.rausch.daten.turmRadius ?? Infinity)) ? h.turmRausch[art] : 0) + (a > 3 ? 0 : art === 'schaden' ? h.turmKraft : h.bauTempo) + (art === 'tempo' && h.ladung && h.ladung.bis > this.zeit && a <= h.ladung.radius ? h.ladung.tempo : 0) + (art === 'tempo' && h.ueber && h.ueber.bis > this.zeit && h.ueber.tuerme.includes(t) ? h.ueber.tempo : 0) + (art === 'tempo' && h.banner && h.banner.bis > this.zeit && abstand(h.banner, t) <= h.banner.r ? h.banner.tempo * (abstand(h, h.banner) > h.banner.r ? h.banner.fern : 1) : 0) + (art === 'tempo' ? laufwerk(h, a) : 0) + h.talent.turmbonus(t, art);
  }

  /** Forschung kostet Holz und gilt für den Rest des Spiels. Regeln in forschung.js. */
  erforsche(k) { return this.lehre.erforsche(k); }
  /** Was Hildas Aura und der Spähturm einem Turm an Reichweite geben. */
  weitblick(t) { if (t.daten.held || t.daten.boden || t.daten.spiegelt) return 0; let n = this.heldenbau.weitblick(t); for (const h of this.helden) if (h.aura.weite && h.lebt && abstand(h, t) <= h.aura.radius) n += h.aura.weite; for (const h of this.helden) if (h.lebt && h.talent.tuerme.size) n += h.talent.turmbonus(t, 'weite'); return n; }
  reichweite(t) { return this.grundreichweite(t) + this.weitblick(t) + (this.grenzland?.weite(t) ?? 0) + t.edel.weite + this.wacht.weite(t) + (t.daten.boden || t.daten.spiegelt ? 0 : this.relikte.wert('weite')); }
  grundreichweite(t) { return t.daten.boden || t.daten.spiegelt ? t.daten.reichweite : t.daten.held ? t.daten.reichweite[t.stufe] : t.daten.reichweite + this.daten.tuerme.stufen.reichweite[t.stufe]; }

  // ---------- Wellen ----------
  get darfStarten() { return !this.vorbei && !this.plan.length && this.welle < this.letzte; }

  starteWelle() {
    if (!this.darfStarten) return false;
    if (this.zustand === 'bauen') this.melde('vorwelle', {}); // letzter vollständiger Stand zum Sichern
    if (this.zustand === 'welle') this.zahleRunde(this.daten.wellen.fruehbonus);
    this.heldenbau.beginne(this.zustand === 'bauen'); if (this.zustand === 'bauen') for (const t of this.tuerme) t.anfang = t.summe; this.welle++; this.zustand = 'welle'; this.countdown = null; spezbeginn(this);
    for (const t of this.tuerme) { t.neu = false; t.unter = null; }
    this.endlos.beginne(); const gruppen = this.endlos.zug(this.welle), boss = this.endlos.istBoss(gruppen), gesetz = this.endlos.aktiv;
    const mal = (g) => (this.endlos.an ? 1 : (this.grad.wellen?.[this.welle] ?? 1) * (this.daten.gegner[g.art].flug ? this.grad.flug ?? 1 : 1)); // Grade dürfen einzelne Wellen und alle Flieger härter oder weicher machen
    gruppen.forEach((g, i) => { for (let k = 0; k < g.anzahl; k++) this.plan.push({ art: g.art, um: this.zeit + (g.ab ?? 0) + k * g.abstand, welle: this.welle, quelle: g.beute, zaeh: (g.zaeh ?? 1) * mal(g), gesetz, elite: !boss && !i && k < (gesetz?.anfuehrer ?? 1) && this.welle >= this.daten.wellen.anfuehrer.ab }); });
    const neu = this.plan.filter((g) => g.welle === this.welle); this.endlos.verteile(neu, this.welle); this.front?.verteile(neu, this.welle, this.zeit); this.grenzland?.beginne(this.welle); this.gross.ruhm.beginne(this.welle, neu); this.plan.sort((a, b) => a.um - b.um);
    this.melde('welle', { nummer: this.welle }); for (const h of this.helden) h.talent.welle();
    return true;
  }

  zahleRunde(extra = 0) {
    const r = this.daten.wellen.rundenbonus, summe = Math.round((r.basis + r.jeWelle * this.welle) * this.endlos.goldmal(this.welle)) + extra;
    this.gold += summe; this.holz += this.daten.wellen.holz.jeWelle; this.halbVerbraucht = false; this.lehre.rundeVorbei();
    const h = this.held, splitter = h ? this.rundensplitter() : 0; if (h) h.splitter += splitter; const zins = Math.max(0, ...this.helden.map((q) => q.zinsen)); if (zins) { const z = Math.min(60, Math.floor(this.gold * zins)); if (z) { this.gold += z; this.melde('zinsen', { summe: z }); } } if (this.helden.some((q) => this.welle % q.holzAlle === 0)) this.holz++;
    if (this.helden.some((q) => q.trankWelle) && h.traenke < this.daten.gegenstaende.trankMax) h.traenke++;
    this.melde('bonus', { summe, splitter: splitter + (this.kopfsplitter ?? 0), frueh: extra > 0 }); this.kopfsplitter = 0;
  }

  /** Sichere Splitter nach jeder Welle. Alle paar Wellen wird es einer mehr, bis zu einer Obergrenze. */
  rundensplitter() { const r = this.daten.gegenstaende.schmiede; return r.jeWelle + Math.min(r.mehrMax, Math.floor(this.welle / r.mehrAlle)) + this.relikte.wert('splitter'); }

  erzeuge({ art, welle, quelle, elite = false, gesetz = null, zaeh = 1, lp: fest = null, route = null, gruppe = null, luft = null }) {
    const d = this.daten.gegner[art], bahn = this.front && (this.feld.routeNr(route) ?? this.feld.routen[0]), tor = luft && bahn ? this.daten.karte.sonder[luft] : bahn ? bahn.tor.ort : this.feld.starts[(this.nummer + 1) % this.feld.starts.length], [sx, sy] = tor, k = this.feld.i(sx, sy);
    const v = this.daten.wellen, beute = elite ? 'elite_creep' : quelle ?? d.beute, [von, bis] = this.daten.gegenstaende.funde.sources[beute].goldDropRange, lp = fest ?? (elite ? v.anfuehrer.lp : 1) * (this.grad.lp ?? 1) * (this.daten.karte.lp ?? 1) * zaeh * d.lp * v.wachstum ** (Math.min(welle, v.spaetAb) - 1) * v.wachstumSpaet ** Math.max(0, Math.min(welle, v.wellen.length) - v.spaetAb) * this.daten.endlos.wachstum ** Math.max(0, welle - v.wellen.length) * (gesetz?.lp ?? 1) * (this.helden.length > 1 ? 1 + this.daten.helden.zweiter.zaeher : 1);
    return this.gegner.hole({ nr: ++this.nummer, nach: {}, naht: 0, werk: null, tor, art, daten: d, x: sx + 0.5, y: sy + 0.5, kachel: k, zielKachel: k, etappe: bahn ? bahn.von + (luft ? bahn.punkte.findIndex(([a, b]) => a === sx && b === sy) + 1 : 0) : 0, rolle: -1, rolleAn: false, gruppe, lp, maxLp: lp, wert: d.wert,
      welle, elite, eile: gesetz?.tempo ?? 1, kalt: gesetz?.kalt ?? 1, quelle: beute, traege: 0, giftStapel: 0, stapelBis: 0, bann: 0, bannRest: 0, bannDauer: 1, bannBis: -1,
      bremse: 1, bremszeit: 0, bruch: 0, bruchzeit: 0, betaeubt: 0, gift: 0, giftzeit: 0, giftTurm: null, giftHeld: null, brand: 0, malBis: 0, mal: 0, wundBis: 0, wund: 0, fluchBis: 0, fluch: 0, stummBis: 0, erbe: null, rueck: 0, rueckTempo: 0, zugSperre: 0, zugMal: 0, hakenBis: 0, hakenMal: 0, sogBis: 0, gezogenBis: 0, bruchAb: 0, funkeAb: 0, erste: null, haltBis: 0, wachen: null, schlagpause: 0, hieb: 0, geburt: this.zeit, sichtBis: -1, liegt: 0, stand: false, schutzBis: 0, treffer: 0, nebelBis: 0, froschBis: 0, fadenBis: 0, landetBis: 0, torMal: 0, tanzBis: 0, k: {}, platten: d.kann?.platten ?? 0, marsch: 0, marschBis: 0, harzBis: 0, huelle: 0, huelleBis: 0, von: null, sturmBis: 0, sturm: 1, kraftUhr: undefined, brut: 0, rasend: 0, gl: null,
      gold: Math.round((von + (bis - von) * this.zufall()) * this.daten.gegenstaende.massstab.gold * (gesetz?.gold ?? 1) * (1 + this.daten.wellen.beuteWachstum * (welle - 1)) * this.endlos.goldmal(welle)),
      kraft: (d.schlag ?? 0) * v.schlagWachstum ** (Math.min(welle, v.schlagSpaetAb) - 1) * v.schlagWachstumSpaet ** Math.max(0, welle - v.schlagSpaetAb), winkel: Math.PI / 2, rest: bahn ? this.feld.routenlaenge(bahn) : this.feld.laenge(), phase: (this.zeit * 7) % 6, spur: [] });
  }

  // ---------- Simulation ----------
  schritt(dt) {
    if (this.vorbei) return;
    this.zeit += dt;
    if (this.zustand === 'bauen' && this.countdown !== null && (this.countdown -= dt) <= 0) this.starteWelle();
    while (this.plan.length && this.plan[0].um <= this.zeit) { const p = this.plan.shift(); const g = this.erzeuge(p); this.gross.ruhm.erschienen(g); this.front?.erschienen(p.gruppe); this.grenzland?.erschienen(g); }
    if (this.zustand === 'welle') this.gross.ruhm.takt(dt); this.zahleZinsen(dt); this.enttarne();
    for (const g of this.gegner.aktiv) this.bewege(g, dt); this.grenzland?.schritt(); tropfenSchritt(this); this.lehre.takt();
    if (this.selbstkauf && !this.vorbei) this.held?.fuelleGurt(); for (const h of this.helden) h.schritt(dt); this.dauernd = true; brandtakt(this); this.dauernd = false; legendentakt(this, dt); this.spaetere(); this.dauernd = true; this.zonenSchritt(dt); this.dauernd = false; this.schattenSchritt(dt);
    this.helfer(dt); if (this.zustand === 'welle') { meisterkraefte(this, dt); speztakt(this, dt); } for (const t of this.tuerme) if (t.daten.typ) this.feuere(t, dt);
    this.heldenbau.schritt(dt); if (this.zustand === 'welle') { this.wacht.schritt(dt); this.gross.schritt(dt); }
    for (const s of this.schuesse.aktiv) this.fliege(s, dt);
    this.gegner.raeumeAuf(); this.schuesse.raeumeAuf(); this.schatten.raeumeAuf(); beuteSchritt(this, dt);
    if (this.leben <= 0) { this.zustand = 'verloren'; this.gross.raeume(); this.melde('ende', {}); return; }
    if (this.zustand === 'welle' && !this.plan.length && !this.gegner.aktiv.length) {
      this.wacht.beende(); this.tropfen = []; if (this.welle >= this.letzte) { this.zustand = 'gewonnen'; this.gross.raeume(); this.melde('ende', {}); return; }
      this.zahleRunde(); this.steine.schliesseAb(); this.endlos.schliesseAb();
      for (const h of this.helden) if (h.talent.eigen.d?.ende) h.talent.eigen.auf('ende');
      this.zustand = 'bauen'; this.grenzland?.beende(); this.front?.schliesse(this.welle); this.countdown = this.daten.wellen.bauzeit; for (const t of this.tuerme) { t.zuletzt = t.summe - (t.anfang ?? t.summe); t.wellen = (t.wellen ?? 0) + 1; }
    }
  }

  bewege(g, dt) {
    g.treffer = Math.max(0, g.treffer - dt);
    if (g.bremszeit > 0 && (g.bremszeit -= dt) <= 0) { this.klingeAb(g, 'bremse'); g.traege = 0; }
    if (g.bannRest > 0) g.bannRest -= dt;
    if (g.liegt > 0) { if ((g.liegt -= dt) <= 0) this.melde('steht', g); return; }
    if (g.bruchzeit > 0 && (g.bruchzeit -= dt) <= 0) this.klingeAb(g, 'bruch');
    if (g.giftzeit > 0) { g.giftzeit -= dt; const vor = this.urheber; this.urheber = g.giftTurm; const n = this.schade(g, g.gift * dt, 'zauber', g.giftTurm ? null : g.giftHeld ?? this.haupt, true); this.urheber = vor; if (g.giftTurm) g.giftTurm.summe += n; if (g.giftzeit <= 0) this.klingeAb(g, 'gift'); }
    if (g.weg) return;
    if (g.daten.koennen) bossSchritt(this, g, dt); if (g.daten.ding) { bluetenSchritt(this, g); return; } if (g.daten.kann) gegnerSchritt(this, g, dt);
    if (g.betaeubt > 0) { g.betaeubt -= dt; return; }
    if (g.haltBis > this.zeit) { this.greifeHeldAn(g, dt); return; }
    if (g.rueck > 0) { this.laufeZurueck(g, dt); return; } if (g.fadenBis > this.zeit) return;
    this.greifeHeldAn(g, dt);
    let weg = g.daten.tempo * g.eile * (g.sturmBis > this.zeit ? g.sturm : 1) * (g.marschBis > this.zeit ? 1 + g.marsch : 1) * Math.min(g.bremse, g.bannRest > 0 ? 1 - g.bann * g.bannRest / g.bannDauer : 1) * (this.relikte.aktiv ? this.relikte.bremst(g) : 1) * dt;
    const f = this.feld; if (f.furt && !g.daten.flug && !g.daten.immun && f.furtBei(g.x, g.y)) weg *= 1 - (1 - FURT) * g.kalt; if (this.grenzland) weg *= this.grenzland.bremst(g); if (g.daten.kann) gelaufen(g, weg);
    while (weg > 0) {
      const zk = g.daten.flug ? f.i(...f.etappen[g.etappe]) : g.zielKachel;
      const zx = zk % f.b + 0.5, zy = Math.floor(zk / f.b) + 0.5, dx = zx - g.x, dy = zy - g.y, l = Math.hypot(dx, dy);
      if (l > weg) { g.x += dx / l * weg; g.y += dy / l * weg; g.winkel = Math.atan2(dy, dx); weg = 0; break; }
      g.x = zx; g.y = zy; g.kachel = zk; weg -= l; if (this.grenzland && !g.daten.flug) { this.grenzland.tritt(g, zk); if (g.weg) return; }
      if (zk === f.i(...f.etappen[g.etappe])) {
        if (f.endet(g.etappe++)) {
          if (this.legenden.length && haeltAuf(this, g)) return; if (haeltAusgang(this, g)) return; g.weg = true; this.gross.ruhm.verfalle(g); if (this.wacht.faengt(g) || this.relikte.haelt(g)) return; this.leben = Math.max(0, this.leben - (g.daten.leben ?? 1));
          this.relikte.nachLeck(); this.front?.leck(g); this.merkeLeck(g); this.endlos.rueckblick.leck(g); this.melde('leck', g); for (const h of this.helden) if (h.rettet && !h.gerettet && this.leben <= h.rettet) { h.gerettet = true; this.leben += h.rettet; this.melde('rettung', { x: h.x, y: h.y, summe: h.rettet }); } return;
        }
      }
      if (!g.daten.flug) { g.zielKachel = f.fluss[g.etappe].naechste[zk]; g.spur.push([zk, g.etappe]); if (g.spur.length > 12) g.spur.shift(); }
    }
    if (g.daten.flug) {
      let von = g, summe = 0;
      for (let e = g.etappe, ende = false; !ende; e++) { ende = f.endet(e); const b = { x: f.etappen[e][0] + 0.5, y: f.etappen[e][1] + 0.5 }; summe += abstand(von, b); von = b; }
      g.rest = summe;
    } else g.rest = f.rest(g.etappe, g.zielKachel) + Math.hypot(g.zielKachel % f.b + 0.5 - g.x, Math.floor(g.zielKachel / f.b) + 0.5 - g.y);
  }

  /** Schiebt einen Läufer auf seinem eigenen Weg zurück. Bosse nur ein Feld, Flieger gar nicht. Nach acht Malen wächst die Pause für Bosse, sonst kommt ein stark gebremster nie an und die Welle endet nicht. */
  schiebe(g, felder, tempo) { if (g.daten.flug || g.weg || g.liegt > 0 || g.spur.length < 2) return false; if (g.daten.leben) { if (g.zugSperre > this.zeit) return false; felder = Math.min(1, felder); g.zugSperre = this.zeit + 6 * Math.max(1, ++g.zugMal - 7); } g.rueck = Math.max(g.rueck, felder); g.rueckTempo = tempo; g.umkehr = false; return true; }
  /** Zug am Haken. Die Pause wächst mit jedem Zug, sonst hält die Harpune einen gebremsten Läufer für immer fest. Bosse haben ihre eigene Sperre. */
  hake(g, felder, von) { if (g.hakenBis > this.zeit || !this.schiebe(g, felder, 6)) return; g.gezogenBis = this.zeit + this.daten.wellen.forschung.amboss.nachzug; g.hakenBis = this.zeit + 5 * (g.daten.leben ? 1 : ++g.hakenMal); this.melde('haken', { von, x: g.x, y: g.y, nr: g.nr, ziel: g }); }
  laufeZurueck(g, dt) {
    const f = this.feld, ab = () => { const [k] = g.spur.pop(); g.zielKachel = k; g.etappe = g.spur.at(-1)?.[1] ?? g.etappe; }; if (!g.umkehr) { g.umkehr = true; ab(); }
    let weg = Math.min(g.rueck, g.rueckTempo * dt); g.rueck -= weg;
    while (weg > 0) { const p = g.spur.at(-1); if (!p || f.zu[p[0]]) { g.rueck = 0; break; } const zx = p[0] % f.b + 0.5, zy = Math.floor(p[0] / f.b) + 0.5, dx = zx - g.x, dy = zy - g.y, l = Math.hypot(dx, dy); if (l > weg) { g.x += dx / l * weg; g.y += dy / l * weg; break; } g.x = zx; g.y = zy; g.kachel = p[0]; weg -= l; if (g.spur.length < 2) { g.zielKachel = f.fluss[p[1]].naechste[p[0]]; g.etappe = p[1]; g.rueck = 0; break; } ab(); }
    if (g.rueck <= 1e-6) { g.rueck = 0; g.umkehr = false; } if (f.zu[g.zielKachel] || g.zielKachel < 0) g.zielKachel = g.kachel; g.rest = f.rest(g.etappe, g.zielKachel) + Math.hypot(g.zielKachel % f.b + 0.5 - g.x, Math.floor(g.zielKachel / f.b) + 0.5 - g.y);
  }

  zielwert(t, g) { return ZIELWAHL[t.ziel].wert(g, abstand(g, t)); }
  /** Erreicht der Turm diesen Gegner von hier? Höhe und Felsrücken zählen nur für direkte Schüsse auf Bodenziele, siehe gelaendewirkung.js. */
  trifftBei(t, g, r = this.reichweite(t), zugabe = 0) { return trifftHin(this.feld, t.daten, t, g.x, g.y, r, g.daten.flug, zugabe); }
  waehleZiel(t) {
    const lock = t.lockung && gelockt(this, t); if (lock) return lock; const r = this.reichweite(t), wert = ZIELWAHL[t.ziel].wert, weitest = (r * RUNTER) ** 2 + 1e-6; // weiter trifft auch von der Anhöhe keiner
    let bester = null, hoch = -Infinity;
    for (const g of this.gegner.aktiv) {
      const fx = g.x - t.x, fy = g.y - t.y; if (fx * fx + fy * fy > weitest) continue;
      if (!this.zielbar(g) || (!trifftArt(t.daten, g) && !(g.landetBis > this.zeit && !t.daten.nurluft)) || (g.daten.immun && t.daten.typ === 'magie' && !t.edel.durch) || (t.daten.zieht && g.daten.leben && g.zugSperre > this.zeit)) continue;
      const a = abstand(g, t);
      if (!this.trifftBei(t, g, r)) continue;
      const schon = (t.daten.bremse && g.bremszeit > 0.5) || (t.daten.gift && g.giftzeit > 1) || (t.daten.bruch && g.bruchzeit > 1) || (t.daten.zieht && (g.hakenBis > this.zeit || g.spur.length < 3));
      const w = wert(g, a) - (schon ? 1000 : 0) + (t.daten.bossfaktor || t.daten.seele ? (g.daten.leben ? 1e6 : g.elite ? 5e5 : 0) : 0) + this.wacht.vorrang(t, g) + zielzuschlag(this, t, g) + eile(this, t, g) - (g.daten.ding ? 5e6 : 0); // Frost, Gift und Fluchdorn verteilen sich
      if (w > hoch) { hoch = w; bester = g; }
    }
    return bester;
  }

  /** Wohin ein Turm schaut, der noch lädt. Das ist nur fürs Auge, deshalb sucht er höchstens alle 0,2 Sekunden neu. Vor jedem Schuss wählt er frisch. */
  blickziel(t) {
    let b = t.blick; if (b?.g && !b.g.weg && b.g.nr === b.nr && b.bis > this.zeit) return b.g; if (b && !b.g && b.bis > this.zeit) return null;
    const g = this.waehleZiel(t); if (!b) t.blick = b = {}; b.g = g; b.nr = g?.nr; b.bis = this.zeit + 0.2; return g;
  }

  feuere(t, dt) {
    t.warte -= dt; t.rueck = Math.max(0, t.rueck - dt * 6); const d = t.daten;
    if (t.lahmBis > this.zeit) { t.fokus = t.rest = null; return; } if (d.wachen) { this.wache(t, dt); if (!d.mitwachen) return; }
    if (t.warte > 0 && !d.strahl && !d.held && !t.lockung) { if (t.wind && windschuss(this, t)) return; const z = this.blickziel(t); if (z) t.winkel = Math.atan2(z.y - t.y, z.x - t.x); return; }
    // Der Strahl bleibt auf seinem Ziel, solange er es erreicht. Alle anderen wählen vor jedem Schuss neu.
    const halt = d.strahl && t.fokus && !t.fokus.weg && t.fokus.nr === t.fokusNr && this.zielbar(t.fokus) && this.trifftBei(t, t.fokus, this.reichweite(t), 0.2), g = halt ? t.fokus : this.waehleZiel(t);
    if (t.wind && windschuss(this, t)) return;
    // Reißt der Blick nur kurz ab, bleibt ein Teil der Ladung. Ein anderes Ziel beginnt bei null.
    if (d.strahl && !halt) { const alt = t.fokus ? t.glut : 0; if (t.fokus && t.glut > 1) t.rest = { nr: t.fokusNr, glut: t.glut, bis: this.zeit + d.strahl.haelt }; t.fokus = g; if (g) { t.glut = t.rest?.nr === g.nr && t.rest.bis > this.zeit ? Math.max(1, t.rest.glut * d.strahl.bleibt) : 1; t.rest = null; t.fokusNr = g.nr; if (t.sw?.bleibt && alt > 1) { t.glut = Math.max(t.glut, alt * t.sw.bleibt); t.spezZahl = (t.spezZahl ?? 0) + 1; } } }
    if (!g) return;
    t.winkel = Math.atan2(g.y - t.y, g.x - t.x);
    if (t.warte > 0 || !darfSchiessen(this, t, g)) return; t.schussUm = this.zeit;
    const tempo = 1 + this.aura(t, 'tempo') + (this.grenzland?.tempo(t) ?? 0) + this.lehre.tempo(t), eil = this.wacht.tempo(t); t.warte = 1 / (d.takt * (tempo + eil)); if (eil) this.wacht.zaehler.schuesse += eil / (tempo + eil); t.rueck = 1; if (!d.strahl || (t.zahl = ((t.zahl ?? 0) + 1) % 4) === 0) this.heldenbau.ereignis('turmangriff', t);
    this.loese(t, g); this.lehre.schuss(t); if (d.strahl) t.glut = Math.min(d.strahl.max, t.glut + d.strahl.je);
    for (const s of this.tuerme) if (s.daten.spiegelt && (s.vorbild === t || (s.z.beideBis > this.zeit && s.z.vorher === t))) { s.rueck = 1; s.winkel = Math.atan2(g.y - s.y, g.x - s.x); this.loese(t, g, s, (s.vollBis > this.zeit ? 1 : Math.min(1, s.daten.spiegelt[s.stufe] + (s.sw?.plus ?? 0) + s.edel.schaden * 0.5)) * bildfaktor(this, s)); }
  }

  /** Ein Angriff mit den Werten von `t`, der von `ort` ausgeht. Ein Spiegel steht woanders und trifft nur mit einem Anteil. */
  loese(t, g, ort = t, anteil = 1) {
    const d = t.daten; this.urheber = t; if (ort === t) { if (this.haupt) anteil *= turmschuss(this, t, g); anteil *= angriffsfaktor(this, t, g); } this.schuetze = ort; if (this.relikte.aktiv && ort === t && !d.strahl) anteil *= this.relikte.schuss(t); const turmKrit = d.strahl ? 0 : this.helden.reduce((n, h) => n + (h.turmKrit && h.lebt && abstand(h, ort) <= 3 ? h.turmKrit : 0), 0); if (turmKrit && this.zufall() < turmKrit) { anteil *= 2; this.melde('turmkrit', { x: g.x, y: g.y, summe: 0 }); }
    if (d.boden) { this.melde('falle', { x: ort.x, y: ort.y, turm: ort }); for (const n of this.umkreis(ort.x, ort.y, 0.8)) if (!n.daten.flug) this.triff(n, t, anteil, ort); return; }
    if (d.strahl) { ort.strahlBis = this.zeit + 0.3; ort.strahlZiel = g; stoere(this, g, t); ort.summe += this.schade(g, this.turmSchaden(t) * t.glut * anteil * trefferfaktor(this, t, g, ort), d.typ, null, true, t.edel); this.beigabe(g, t, ort, 2); nachTreffer(this, t, g, ort); if ((ort.strahlzehn = ((ort.strahlzehn ?? 0) + 1) % 4) === 0) direkt10(this, g, null, t); this.melde('strahl', { von: ort, x: g.x, y: g.y, glut: t.glut }); return; }
    if (d.stampft) { this.stampfe(t, ort, anteil); return; }
    if (d.ziele) {
      const kalt = d.nurGebremst, alle = []; if (kalt) { this.melde('wolke', { x: g.x, y: g.y, r: d.umkreis, art: 'frost' }); for (const n of this.umkreis(g.x, g.y, d.umkreis)) if (!n.daten.immun) this.bremse(n, d.bremse, d.bremsdauer); }
      const punkte = this.springe(ort, g, d.ziele, 2, (n, k) => { this.erstarre(n, d); alle.push(n); ort.summe += this.schade(n, this.turmSchaden(t) * anteil * trefferfaktor(this, t, n, ort) * d.abfall ** k * this.bosskraft(n, t) * (kalt && n.bremszeit > 0 ? kalt : 1), d.typ, null, false, t.edel); this.beigabe(n, t, ort); nachTreffer(this, t, n, ort); direkt10(this, n, null, t); if (!k) this.heldenbau.ereignis('turmtreffer', { g: n, t }); if (kalt && !n.weg && !n.daten.immun) for (const q of this.umkreis(n.x, n.y, 1)) if (!q.daten.immun) this.bremse(q, d.bremse, d.bremsdauer); }, kalt ? (n) => n.bremszeit > 0 : undefined, d.typ === 'magie' && !t.edel.durch);
      this.melde('blitz', { x: g.x, y: g.y, punkte, farbe: kalt ? '#8af0ff' : '#8a84ff', weg: t.weg, art: d.schein ?? t.art }); if (ort === t) nachKette(this, t, alle); return;
    }
    // Artillerie zielt auf den Boden, alles andere verfolgt sein Ziel.
    const zahl = salvenzahl(d, t.stufe), ziele = [g, ...nebenziele(this, t, g, zahl - 1)]; if (d.raketen || d.buendelt) for (let i = 0, n = ziele.length; ziele.length < zahl; i++) ziele.push(ziele[i % n]); // übrige Raketen fliegen noch einmal auf dieselben Ziele
    for (const z of ziele) { const o = d.vorhalt ? einschlag(this, t, z, abstand(z, ort) / d.tempo) : z, last = d.flaeche ? 0 : rechneSchuss(this, t, z, anteil); z.naht += last; this.schuesse.hole({ schlicht: null, turm: t, konto: ort, anteil, held: null, tempo: d.tempo, art: d.schein ?? t.art, gegner: d.flaeche ? null : z, nr: z.nr, last, x: ort.x, y: ort.y - 0.3, zx: o.x, zy: o.y, winkel: ort.winkel }); }
    ort.salve = ziele.length; this.melde('schuss', ort); if (ort === t) nachSchuss(this, t, g, ziele);
  }

  /** Türme, die nicht angreifen: Bann, Torstein und Spiegel. */
  helfer(dt) {
    for (const t of this.tuerme) {
      const d = t.daten, uhr = d.typ ? 'torwarte' : 'warte'; if (!d.typ && (d.bann || d.tor)) t.rueck = Math.max(0, t.rueck - dt * 2);
      if (d.bann) for (const g of this.umkreis(t.x, t.y, this.reichweite(t))) { g.stummBis = this.zeit + 0.3; if (!(g.wundBis > this.zeit) || g.wund <= d.bann[t.stufe] * this.hilfskraft(t) * randwert(this, t, g)) { g.wund = d.bann[t.stufe] * this.hilfskraft(t) * randwert(this, t, g); g.wundBis = this.zeit + 0.3; } }
      if (d.spiegelt) t.vorbild = spiegelwahl(this, t, this.spiegelbar(t));
      if (d.tor && (t[uhr] = (t[uhr] ?? 0) - dt * (1 + t.edel.tempo)) <= 0) { // ein Torstein, der auch angreift, hat dafür eine eigene Uhr
        const g = this.umkreis(t.x, t.y, this.reichweite(t)).filter((n) => this.darfZurueck(n) && (!t.sw?.ab || n.rest <= this.feld.laengeVon(n) * t.sw.ab)).sort((a, b) => a.rest - b.rest)[0]; if (!g) { t[uhr] = 0; continue; }
        if (t.z.mehr > 0) { t.z.mehr--; t[uhr] = 0.6; } else t[uhr] = d.tor[t.stufe] * (t.sw?.lade ?? 1); if (t.sw) { t.spezZahl = (t.spezZahl ?? 0) + 1; const q = t.sw.mit && this.umkreis(g.x, g.y, t.sw.mit, g).filter((n) => this.darfZurueck(n)).sort((a, b) => a.rest - b.rest)[0]; if (q) this.melde('tor', { x: t.x, y: t.y, vx: q.x, vy: q.y, ...this.versetze(q) }); if (t.sw.nachzug) g.nachzug = { t, w: t.sw, um: this.zeit, bis: this.zeit + 8 }; if (t.sw.bremsdauer && !g.daten.immun) this.bremse(g, t.sw.bremse, t.sw.bremsdauer); } t.rueck = 1; this.melde('tor', { x: t.x, y: t.y, vx: g.x, vy: g.y, ...this.versetze(g) });
      }
    }
  }
  /** Türme, die ein Spiegel wiederholen darf, der stärkste zuerst. Ein Spiegel greift nicht an und gehört deshalb nie dazu. */
  spiegelbar(t) { return this.tuerme.filter((n) => n.daten.typ && !n.daten.wachen && !n.daten.held && abstand(n, t) <= t.daten.reichweite).map((n) => ({ n, w: this.turmSchaden(n) * n.daten.takt * (n.daten.ziele ? 3 : 1) * (n.daten.nurluft ? 1e-6 : 1) })).sort((a, b) => b.w - a.w); }
  /** Drachenbaliste: Bosse trifft der volle Faktor, Anführer einer Welle der halbe Zuschlag. */
  bosskraft(g, t) { const f = t.daten.bossfaktor ?? t.daten.flugboss; return !f ? 1 : g.daten.leben ? f : g.elite ? (t.sw?.begleiter ? f : 1 + (f - 1) / 2) : 1; }
  /** Seelenbrecher: Mit jedem Treffer nimmt ein Boss von allem mehr Schaden. Mehrere Türme teilen sich dieselbe Obergrenze. */
  siegle(g, t) { const d = t.daten.siegel; if (!g.daten.leben && !(t.sw?.laenger && g.elite)) return; const alt = g.siegelBis > this.zeit ? g.siegel : 0; g.siegel = Math.max(alt, Math.min(d.max, alt + d.je)); g.siegelBis = this.zeit + d.dauer + (t.sw?.laenger ?? 0); }
  /** Nimmt einen Anteil des vollen Lebens. Rüstung und Verwundbarkeit zählen dabei nicht, Schilde schon. */
  nimmSeele(g, anteil, t) { if (g.weg || g.liegt > 0 || this.geschuetzt(g)) return 0; const s = Math.min(g.lp, g.maxLp * anteil * this.hilfskraft(t)); g.lp -= s; if (g.lp <= 1e-6) this.stirbt(g, null); return s; }
  /** Torsteine schicken denselben Gegner höchstens dreimal zurück. Sonst halten mehrere davon eine Welle für immer fest. */
  darfZurueck(g) { return !g.daten.flug && !g.daten.leben && g.torMal < 3 && this.zielbar(g); }
  /** Setzt einen Läufer an den Anfang seiner Etappe: zum letzten Wegpunkt oder zum Eingang. */
  versetze(g) { g.torMal++; const f = this.feld, [x, y] = f.anfang(g.etappe, g), k = f.i(x, y); Object.assign(g, { x: x + 0.5, y: y + 0.5, kachel: k, zielKachel: f.fluss[g.etappe].naechste[k], rueck: 0, umkehr: false }); g.spur.length = 0; g.rest = f.rest(g.etappe, k); return { zx: g.x, zy: g.y }; }

  /** Zwei Wachen halten Bodengegner auf, jeden nur einmal, und schlagen dabei zu. */
  wache(t, dt) {
    const d = t.daten; t.wachen ??= Array.from({ length: d.wachen.zahl }, (_, i) => ({ x: t.x, y: t.y, i, ziel: null, winkel: 0 }));
    for (const w of t.wachen) {
      if (w.ziel && (w.ziel.weg || w.ziel.nr !== w.nr || w.bis <= this.zeit || abstand(w.ziel, t) > this.reichweite(t) + 0.6)) w.ziel = null;
      if (!w.ziel) { const g = this.umkreis(t.x, t.y, this.reichweite(t)).filter((n) => !n.daten.flug && !n.daten.leben && this.zielbar(n) && !n.wachen?.has(t)).sort((a, b) => a.rest - b.rest)[0]; if (g) { (g.wachen ??= new Set()).add(t); w.ziel = g; w.nr = g.nr; w.bis = this.zeit + d.wachen.dauer[t.stufe]; w.warte = 0.25; g.haltBis = Math.max(g.haltBis, w.bis); this.melde('wache', { x: g.x, y: g.y }); } }
      const z = w.ziel, zx = z ? z.x + (w.i ? 0.32 : -0.32) : t.x + (w.i ? 0.3 : -0.3), zy = z ? z.y + 0.12 : t.y + 0.34, dx = zx - w.x, dy = zy - w.y, l = Math.hypot(dx, dy), s = 5 * dt; if (l > s) { w.x += dx / l * s; w.y += dy / l * s; } else { w.x = zx; w.y = zy; } w.laeuft = l > s; w.winkel = z ? Math.atan2(z.y - w.y, z.x - w.x) : l > s ? Math.atan2(dy, dx) : Math.PI / 2;
      if (z && (w.warte -= dt) <= 0) { w.warte = 1 / (d.takt * (1 + this.aura(t, 'tempo'))); w.schlag = this.zeit; if (!d.mitwachen) t.rueck = 1; this.melde('wachhieb', { x: z.x, y: z.y }); this.triff(z, t, d.mitwachen ? 0.25 : 1); }
    }
  }

  fliege(s, dt) {
    if (s.gegner) { if (s.gegner.weg || s.gegner.nr !== s.nr) s.gegner = null; else { s.zx = s.gegner.x; s.zy = s.gegner.y; } }
    const dx = s.zx - s.x, dy = s.zy - s.y, l = Math.hypot(dx, dy), weg = s.tempo * dt;
    s.winkel = Math.atan2(dy, dx);
    if (l > weg) { s.x += dx / l * weg; s.y += dy / l * weg; return; }
    s.weg = true; if (s.gegner && s.last) s.gegner.naht = Math.max(0, s.gegner.naht - s.last);
    if (s.held) { if (s.gegner) s.held.kette.treffe(s.gegner, { menge: s.held.hieb * s.anteil, kannAusloesen: s.kannAusloesen }); if (s.gegner && !s.kannAusloesen && !s.gegner.weg) direkt10(this, s.gegner, s.held); return; }
    const d = s.turm.daten;
    if (s.schlicht) { schlichtTrifft(this, s); return; }
    if (d.flaeche) {
      const ort = { x: s.zx, y: s.zy }, alle = this.gegner.aktiv.filter((g) => !g.weg && (!g.daten.flug || d.luft || g.landetBis > this.zeit) && Math.hypot(g.x - s.zx, g.y - s.zy) <= d.flaeche); for (const g of alle) if (!g.weg) this.triff(g, s.turm, s.anteil, s.konto, ort);
      if (d.wolke) this.zonen.push({ x: s.zx, y: s.zy, r: d.flaeche * 0.9, rest: d.wolke.dauer, uhr: 0.4, schaden: this.turmSchaden(s.turm) * d.wolke.anteil * s.anteil, farbe: '#8ae04a', pfuetze: s.konto });
      this.melde('einschlag', { x: s.zx, y: s.zy, r: d.flaeche }); if (s.konto === s.turm) nachEinschlag(this, s.turm, ort, alle);
    } else if (s.gegner && d.umkreis) { this.melde('wolke', { x: s.zx, y: s.zy, r: d.umkreis, art: s.art }); for (const g of this.umkreis(s.zx, s.zy, d.umkreis)) if (this.zielbar(g)) this.triff(g, s.turm, s.anteil, s.konto); }
    else if (s.gegner) { const g = s.gegner, vor = s.konto.summe; this.triff(g, s.turm, s.anteil, s.konto, null, s.zusatz); if (s.zusatz) s.turm.spezSumme = (s.turm.spezSumme ?? 0) + s.konto.summe - vor; this.melde('turmtreffer', { x: s.zx, y: s.zy, art: s.art, winkel: s.winkel, flug: !!g.daten.flug }); }
  }

  /** Hält fest, was beim Durchbruch zu sehen war. Nennt nur Beobachtetes, keine vermutete Ursache. */
  merkeLeck(g) {
    const f = this.feld, ende = (f.routen ? f.routenweg(f.routeVon[g.etappe - 1]) : f.weg()).slice(-7), nah = (t) => t.daten.flug || ende.some(([x, y]) => Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y) <= this.reichweite(t)), dort = this.tuerme.filter((t) => t.daten.typ && nah(t)), trifft = dort.filter((t) => trifftArt(t.daten, g) && !(g.daten.immun && t.daten.typ === 'magie')), n = trifft.length, e = this.daten.gegner[g.art];
    const saetze = [`Kam mit ${Math.max(1, Math.ceil(g.lp))} von ${Math.round(g.maxLp)} Leben an.`]; if (g.lp >= g.maxLp) saetze.push('Hatte bis dahin keinen Schaden behalten.');
    saetze.push(n ? `Auf den letzten Feldern ${n > 1 ? `konnten ${n} Türme` : 'konnte ein Turm'} dieses Ziel treffen.` : dort.length ? `Auf den letzten Feldern half kein Turm: ${e.flug ? 'Dort steht nichts, was Flieger trifft.' : 'Magie prallt an Golems ab.'}` : 'Auf den letzten Feldern reichte kein Angriffsturm hin.');
    if (e.unsichtbar && !(g.sichtBis > this.zeit)) saetze.push('War dabei nicht enttarnt.'); if (this.geschuetzt(g)) saetze.push('Sein Schild war gerade aktiv.'); this.lecks.unshift({ name: e.name, welle: g.welle, saetze }); this.lecks.length = Math.min(3, this.lecks.length);
  }

  /** Bodenschlag: trifft alle Bodengegner ringsum und betäubt manchmal. */
  stampfe(t, ort = t, anteil = 1) {
    const alle = []; this.melde('stampf', { art: t.daten.schein ?? t.art, weg: t.weg, x: ort.x, y: ort.y, r: this.reichweite(t) });
    for (const g of this.umkreis(ort.x, ort.y, this.reichweite(t))) if (!g.daten.flug || t.daten.luft) { if (t.daten.bruch) this.brich(g, t.daten.bruch[t.stufe], t.daten.bruchdauer); if (t.daten.bremse && !g.daten.immun) this.bremse(g, t.daten.bremse, t.daten.bremsdauer); if (this.zufall() < t.daten.chance) this.betaeube(g, t.daten.betaeubt * (1 + Math.min(5, t.stufe) * 0.25)); alle.push(g); ort.summe += this.schade(g, this.turmSchaden(t) * anteil * trefferfaktor(this, t, g, ort), t.daten.typ, null, false, t.edel); this.beigabe(g, t, ort); nachTreffer(this, t, g, ort); direkt10(this, g, null, t); }
    if (ort === t) nachStampf(this, t, alle);
  }

  /** Lässt einen Blitz von Gegner zu Gegner springen, jeden höchstens einmal. Er sucht den Weg, auf dem es weitergeht. Liefert die Punkte für die Anzeige. */
  springe(von, ziel, ziele, weite, treffer, darf = () => true, meidetGolems = false) {
    const getroffen = new Set(), punkte = [{ x: von.x, y: von.y, hoch: 1 }]; let g = ziel;
    while (g && getroffen.size < ziele) {
      const { x, y } = g; punkte.push({ x, y, flug: g.daten.flug }); treffer(g, getroffen.size); getroffen.add(g);
      g = getroffen.size < ziele ? folgeziel(this, x, y, weite, (n) => !getroffen.has(n) && this.zielbar(n) && darf(n), meidetGolems, ziele - getroffen.size) : null;
    }
    return punkte;
  }

  umkreis(x, y, r, ohne) { return this.gegner.aktiv.filter((g) => !g.weg && !(g.liegt > 0) && g !== ohne && Math.hypot(g.x - x, g.y - y) <= r); }

  triff(g, t, anteil = 1, konto = t, ort = null, zusatz = false) {
    const d = t.daten; anteil *= zusatz ? 1 : trefferfaktor(this, t, g, konto, ort); this.schuetze = konto; this.urheber = t;
    if (d.bruch) this.brich(g, d.bruch[t.stufe], d.bruchdauer); if (d.siegel) this.siegle(g, t);
    if (d.gift) this.vergifte(g, this.turmSchaden(t) / d.schaden * d.gift * anteil, d.giftdauer, konto);
    if (d.zieht) { const n = d.zieht[t.stufe] * (anteil < 1 ? 0.5 : 1) + (konto === t ? zugmehr(this, t, g) : 0), vor = g.hakenBis; if (n > 0) this.hake(g, n, konto); if (konto === t && g.hakenBis !== vor) nachZug(this, t, g); }
    if (d.bremse && !g.daten.immun) this.bremse(g, t.daten.bremse, t.daten.bremsdauer);
    this.erstarre(g, d); for (const h of this.helden) { if (h.talent.turmwart) anteil *= 1 + h.talent.turmtreffer(g); if (h.verwandelt) turmtreffer3(h, g); } const krit = d.krit && this.zufall() < d.krit ? d.kritFaktor : 1, echt = this.schade(g, this.turmSchaden(t) * anteil * krit * (g.daten.flug ? d.flugbonus ?? 1 : 1) * this.bosskraft(g, t), d.typ, null, false, t.edel) + (d.seele && g.daten.leben ? this.nimmSeele(g, d.seele[t.stufe] * anteil * (konto === t ? seelenfaktor(this, t, g) : 1), t) : 0); this.beigabe(g, t, konto); if (!zusatz) nachTreffer(this, t, g, konto);
    konto.summe += echt; if (!zusatz && !d.wachen) direkt10(this, g, null, t); this.heldenbau.ereignis('turmtreffer', { g, t }); if (krit > 1) this.melde('turmkrit', { x: g.x, y: g.y, summe: echt });
  }
  /** Was die Edelsteine eines Turms jedem Treffer mitgeben. */
  beigabe(g, t, konto, mal = 1) { if (t.daten.erbe && !g.weg) erbwirkung(this, g, t, konto, mal); const e = t.edel; if (!e.trifft || g.weg) return; if (e.bremse && !g.daten.immun) this.bremse(g, 1 - Math.min(0.6, e.bremse), 1.5); if (e.gift) this.vergifte(g, this.turmSchaden(t) * e.gift * mal, 3, konto); }
  /** Manche Meisterwege halten ihr Ziel mit einer Chance kurz ganz fest. */
  erstarre(g, d) { if (d.starr && !g.daten.immun && this.zufall() < d.starr) this.betaeube(g, d.starrdauer); }

  // ---------- Zustände der Gegner ----------
  /** Kann man diesen Gegner gerade anvisieren? Flächentreffer brauchen das nicht. */
  zielbar(g) { return !g.weg && !(g.liegt > 0) && (!this.verhuellt(g) || g.sichtBis > this.zeit); }
  /** Unsichtbar von Natur aus oder im Schleier der Nebelkönigin. */
  verhuellt(g) { return !!g.daten.unsichtbar || g.nebelBis > this.zeit; }
  geschuetzt(g) { const d = g.daten; return !!d.schildAlle && g.bannBis < this.zeit && !(g.stummBis > this.zeit) && (this.zeit - g.geburt) % d.schildAlle > d.schildAlle - d.schildDauer; }

  /** Wachtürme und der Sehstein machen Unsichtbare für kurze Zeit angreifbar. */
  enttarne() {
    const quellen = this.tuerme.filter((t) => t.daten.sicht).map((t) => [t, this.reichweite(t)]); for (const h of this.helden) if (h.lebt && h.sicht) quellen.push([h, h.sicht]);
    for (const g of this.gegner.aktiv) if (this.verhuellt(g) && quellen.some(([q, r]) => abstand(q, g) <= r)) g.sichtBis = this.zeit + 0.6;
  }

  zahleZinsen(dt) {
    const w = this.daten.wellen, n = this.forschung.zinsen; if (!n || this.zustand !== 'welle' || (this.zinsUhr += dt) < w.zinsTakt) return;
    this.zinsUhr = 0; const z = w.forschung.zinsen, summe = Math.min(z.grenze[n - 1], Math.floor(this.gold * Math.min(n, z.spaetAb) * z.wert)); if (summe) { this.gold += summe; this.melde('zinsen', { summe }); }
  }

  /** Gemeinsame Regel für Gift (auch Brand), Rüstungsbruch und Bremse: Das Stärkste wirkt mit seiner eigenen Dauer und seinem Verursacher.
   *  Gleich Starkes frischt auf. Schwächeres, das länger hält, wirkt erst danach für seine Restzeit. */
  lege(g, art, wert, dauer, quelle = null) {
    const [w, z, mehr] = ZUSTAND[art], merke = (v, d, q) => { const n = g.nach[art]; if (!n || n.bis <= this.zeit || mehr(v, n.wert) >= 0) g.nach[art] = { wert: v, bis: this.zeit + d, quelle: q }; };
    if (g[z] > 0) { const d = mehr(wert, g[w]); if (Math.abs(d) < 1e-9) { if (dauer <= g[z]) return; } else if (d < 0) { if (dauer > g[z]) merke(wert, dauer, quelle); return; } else if (g[z] > dauer) merke(g[w], g[z], g.giftTurm); }
    g[w] = wert; g[z] = dauer; if (art === 'gift') g.giftTurm = quelle;
  }
  klingeAb(g, art) {
    const [w, z, , ruhe] = ZUSTAND[art], n = g.nach[art]; g.nach[art] = null; g[w] = ruhe; g[z] = 0;
    if (n && n.bis > this.zeit) { g[w] = n.wert; g[z] = n.bis - this.zeit; if (art === 'gift') g.giftTurm = n.quelle; }
  }
  /** `turm` ist der Verursacher, null steht für den Helden. */
  vergifte(g, jeSekunde, dauer, turm, held = null) { if (held) g.giftHeld = held; this.lege(g, 'gift', jeSekunde, dauer, turm); }
  bremse(g, anteil, dauer) { if (g.kalt < 1) anteil = 1 - (1 - anteil) * g.kalt; this.lege(g, 'bremse', anteil, dauer); }
  /** Bannen bremst stark, lässt gleichmäßig nach und löst auf Wunsch Schutzschilde. Magieimmune merken nichts davon. */
  banne(g, anteil, dauer, loest) { if (g.daten.immun) return; g.bann = anteil; g.bannRest = g.bannDauer = dauer; if (loest) g.bannBis = this.zeit + dauer; this.melde('bannen', { x: g.x, y: g.y }); }
  /** Rüstungsbruch wirkt auch für Türme und kann unter null gehen. */
  brich(g, wert, dauer) { this.lege(g, 'bruch', wert, dauer); }
  /** Bosse sind nur halb so lange betäubt und danach kurz geschützt. */
  betaeube(g, dauer) { if (g.daten.leben) { if (g.schutzBis > this.zeit) return; dauer /= 2; g.schutzBis = this.zeit + dauer + 1.5; } g.betaeubt = Math.max(g.betaeubt, dauer); if (g.hieb > 0) this.melde('ausholen', { g, x: g.x, y: g.y, r: this.daten.wellen.bosshieb.trifft, dauer: g.hieb + g.betaeubt }); } // Der angesagte Hieb kommt um die Betäubung später, die Warnung zeigt das

  /** Einziger Weg, auf dem Gegner Schaden nehmen. Liefert den tatsächlich gemachten Schaden. */
  schade(g, menge, typ, held = null, still = false, edel = null) {
    const eigen = this.wachtschlag; this.wachtschlag = false; if (g.weg || g.liegt > 0) return 0; const zu = this.geschuetzt(g), prallt = g.daten.immun && typ === 'magie';
    if (zu || prallt) { if (!edel?.durch) { if (!zu) this.melde('abprall', { x: g.x, y: g.y }); return 0; } menge *= edel.durch; if (prallt) typ = 'zauber'; } if (edel?.bannt && (g.daten.immun || g.daten.schildAlle)) menge *= 1 + edel.bannt; if (g.fluchBis > this.zeit) menge *= 1 + g.fluch;
    if (g.siegelBis > this.zeit) menge *= 1 + g.siegel; if (g.malBis > this.zeit) menge *= 1 + g.mal; if (g.wundBis > this.zeit) menge *= 1 + g.wund; if (g.wundenBis > this.zeit) menge *= 1 + g.wunden * g.wundJe; if (this.relikte.aktiv && !eigen) menge *= this.relikte.gegen(g, !held);
    if (g.gl?.lampe) menge *= lampe10(this, g, held); if (held) menge *= this.endlos.heldenkraft; // Einzige Stelle, an der die Heldenkraft dazukommt: Schläge, Fähigkeiten, Gift und Beigaben laufen alle hier durch
    if (!still && !this.dauernd) menge = direkt(this, g, menge, held ?? this.urheber);
    const roh = huelle(this, g, schaden(this.daten.kampf.matrix, menge, typ, g.daten.ruestung, g.wert - g.bruch)), s = Math.min(g.lp, roh);
    g.lp -= s; if (g.daten.leben) this.gross.ruhm.schwelle(g); if (!still) g.treffer = 0.12; if (held) held.summe += s;
    // Echte Turmtreffer bringen ihre Steine mit. Ein Strahl zählt nur jedes vierte Mal.
    if (edel) this.turmtreffer = s;
    if (edel && this.legenden.length && (!still || (this.schuetze.strahlzahl = ((this.schuetze.strahlzahl ?? 0) + 1) % 4) === 0)) direkterTreffer(this, g, this.schuetze, s);
    if (g.lp <= 1e-6 && !g.weg) this.stirbt(g, held, roh - s);
    return s;
  }

  /** Einziger Weg, auf dem Gegner Leben zurückbekommen. `orte` nennt, wo ein einzelner Heilversuch wirkt. Ohne `orte` hat der Aufrufer schon gefragt, was davon ankommt. */
  heile(g, menge, orte = null, harz = null) { if (orte) menge *= heilanteil(this, orte, harz); const n = Math.max(0, Math.min(g.maxLp - g.lp, menge)); g.lp += n; return n; }

  stirbt(g, held, rest = 0) {
    const d = g.daten; if (d.ding) { blueteFaellt(this, g); return; }
    const stumm = g.stummBis > this.zeit; if (d.untot && !g.stand && !stumm) { g.stand = true; g.liegt = d.liegedauer; g.lp = g.maxLp * d.untot; g.giftzeit = g.betaeubt = g.bremszeit = 0; g.bremse = 1; g.nach = {}; this.melde('faellt', g); return; }
    if (!held && !this.dauernd) turmsieg(this, this.urheber); g.weg = true; this.gross.ruhm.sieg(g); this.heldenbau.ereignis('tod', { g }); tod3(this, g, held); tod9(this, g, held); tod10(this, g); this.verzolle(g); if (this.welle > 33) speztod(this, g); this.gold += g.gold; if (this.goldrausch?.bis > this.zeit) this.gold += Math.round(g.gold * this.goldrausch.wert); if (d.leben) this.holz += this.daten.wellen.holz.jeBoss; const { jeBoss, jeAnfuehrer } = this.daten.gegenstaende.schmiede; if (this.held && (d.leben || g.elite)) { const n = d.leben ? jeBoss : jeAnfuehrer; this.held.splitter += n; this.kopfsplitter = (this.kopfsplitter ?? 0) + n; } this.melde('tot', g); if (this.relikte.aktiv) this.relikte.tod(g, rest); this.relikte.fund(g.quelle, { x: g.x, y: g.y }); this.steine.fund(g.quelle, { x: g.x, y: g.y });
    if (d.heilt && !stumm) { const ziele = this.umkreis(g.x, g.y, d.heilradius, g).filter((n) => n.lp < n.maxLp && !n.daten.ding); const teil = ziele.length ? heilanteil(this, [g, ...ziele]) : 1; for (const n of ziele) this.heile(n, n.maxLp * d.heilt * teil); this.melde('heilung', { x: g.x, y: g.y, r: d.heilradius, ziele: ziele.map(({ x, y }) => ({ x, y })) }); }
    if (g.erbe?.bis > this.zeit) { const n = this.umkreis(g.x, g.y, 2.2, g).filter((q) => !(q.erbe?.bis > this.zeit)).sort((a, b) => abstand(a, g) - abstand(b, g))[0]; const e = g.erbe, dauer = e.rest ? (e.bis - this.zeit) * 0.5 : e.dauer; if (n && dauer > 0.5) { this.brich(n, e.bruch, dauer); this.vergifte(n, e.jeSekunde, dauer, null, e.held); if (!e.rest) n.erbe = { ...e, bis: this.zeit + dauer }; this.melde('fluchsprung', { x: g.x, y: g.y, zx: n.x, zy: n.y, farbe: g.erbe.farbe }); } }
    if (!this.haupt) return; for (const h of this.helden) if (h.talent.eigen.d?.tod) h.talent.eigen.auf('tod', g, held, rest); gegnerTod(this, g);
    for (const h of this.helden) if (h.lebt && (held === h || abstand(h, g) <= h.regeln.epUmkreis)) h.erhalteEp(d.ep * (1 + this.forschung.ruhm * this.daten.wellen.forschung.ruhm.wert));
    if (g.brand > 0) { this.melde('explosion', { x: g.x, y: g.y, r: 1.2 }); const { kette } = held ?? this.haupt; for (const n of kette.umkreis(g.x, g.y, 1.2)) kette.abgeleitet(n, g.brand); }
    if (held) held.besiegt?.(g); const h = held; if (held) for (const e of h.effekte) if (e.art === 'schatten' && this.schatten.aktiv.length < e.max && h.kette.wuerfle(e.id, e.chance)) this.schatten.hole({ held: h, x: g.x, y: g.y, rest: e.dauer * (1 + h.rudelzeit), knall: e.knall ?? 0, schaden: (e.schaden + h.schaden * 0.3) * (1 + h.rudel), figur: e.figur ?? 'ghul', asche: null, folgt: null, flaeche: 0, warte: 0, winkel: 0, ziel: null });
    lasseFallen(this, g);
  }

  /** Das beste Zollhaus in Reichweite legt seinen Anteil dazu. Bruchteile sammelt es an. */
  verzolle(g) { let b = null; for (const t of this.tuerme) if (t.daten.zoll && abstand(t, g) <= this.reichweite(t) && (!b || t.stufe > b.stufe)) b = t; if (!b) return; b.rest = (b.rest ?? 0) + g.gold * b.daten.zoll[b.stufe]; const n = Math.floor(b.rest); if (!n) return; b.rest -= n; b.rueck = 1; b.eingenommen = (b.eingenommen ?? 0) + n; this.gold += n; this.melde('zoll', { x: b.x, y: b.y, summe: n }); }

  naechsterHeld(g) { let bester = null, nah = Infinity; for (const h of this.legenden.length ? [...this.helden, ...trugbilder(this)] : this.helden) if (h.lebt) { const a = abstand(g, h); if (a < nah) { nah = a; bester = h; } } return bester; }
  /** Gegner schlagen im Vorbeilaufen nach dem Helden, bleiben aber nicht stehen. */
  greifeHeldAn(g, dt) {
    if (g.froschBis > this.zeit) return; const h = this.naechsterHeld(g), q = this.daten.wellen.bosshieb; g.schlagpause -= dt * (1 - g.traege);
    if (g.hieb > 0) { // Ein Boss holt sichtbar aus. Wer rechtzeitig weggeht, wird nicht getroffen.
      if ((g.hieb -= dt) > 0) return; g.hieb = 0; g.schlagpause = q.pause; if (!h?.lebt) return; if (abstand(g, h) > q.trifft) { this.melde('ausgewichen', { x: h.x, y: h.y }); return; }
    } else {
      if (!h?.lebt || g.schlagpause > 0 || !g.kraft || abstand(g, h) > (g.daten.leben ? q.reichweite : 0.95)) return;
      if (g.daten.leben) { g.hieb = q.ausholen; this.melde('ausholen', { g, x: g.x, y: g.y, r: q.trifft, dauer: q.ausholen }); return; } g.schlagpause = 1.2;
    }
    if (h === this.haupt) this.heldenbau.ereignis('angegriffen', { g }); h.erleide(g.kraft, g); this.melde('gegenschlag', { x: h.x, y: h.y });
  }

  spaetere() {
    for (const e of this.spaeter) if (e.um <= this.zeit) { e.fertig = true; if (e.ziel && !e.ziel.weg && e.ziel.nr === e.nr) { e.x = e.ziel.x; e.y = e.ziel.y; } else if (e.sucht) { const n0 = this.umkreis(e.x, e.y, e.sucht).filter((g) => this.zielbar(g)).sort((a, b) => b.lp - a.lp), [n] = e.dicht && n0.length ? [dichteste(n0, this.gegner.aktiv, e.r)] : n0; if (n) { e.ziel = n; e.nr = n.nr; e.x = n.x; e.y = n.y; } } this.melde(e.bild ?? 'meteor', { ...e, ziele: [e] }); const { kette } = e.held ?? this.haupt; for (const g of kette.umkreis(e.x, e.y, e.r)) { e.nach?.(g); kette.abgeleitet(g, e.menge * (e.rand !== undefined && g.nr !== e.nr ? e.rand : 1)); } }
    this.spaeter = this.spaeter.filter((e) => !e.fertig);
  }

  /** Bodenflächen: zweimal je Sekunde Schaden, dazu Bremse oder Heilung. */
  zonenSchritt(dt) {
    for (const z of this.zonen) {
      const h = z.held ?? this.haupt; z.rest -= dt; if (z.folgt) { z.x = h.x; z.y = h.y; if (!h.lebt) z.rest = 0; } if (z.mine) { if (z.rest > 0) mineSchritt(this, z); continue; }
      if ((z.uhr -= dt) > 0 || z.rest <= 0) continue; z.uhr += 0.5; this.melde('zone', z);
      if (z.pfuetze) { const bremst = z.pfuetze.sw?.bremst; for (const g of this.umkreis(z.x, z.y, z.r)) if (!g.daten.flug) { z.pfuetze.summe += this.schade(g, z.schaden * 0.5, 'zauber', null, true); if (bremst && !g.daten.immun) this.bremse(g, bremst, 0.7); } continue; }
      if (z.spez) { const l = this.umkreis(z.x, z.y, z.r).filter((g) => !g.daten.flug && !g.daten.immun); for (const g of l) this.bremse(g, z.bremse, 0.6); if (l.length) z.trifft?.(l); continue; }
      if (z.turm) { for (const g of this.umkreis(z.x, z.y, z.r)) if (!g.daten.flug) { this.bremse(g, z.bremse, 0.7); this.heldenbau.von(z.turm)?.triff(g, z.schaden * 0.5); } continue; }
      const alle = h.kette.umkreis(z.x, z.y, z.r); h.stumm = !!z.stumm; for (const g of alle) { if (z.bremse && !g.daten.immun) this.bremse(g, z.bremse, 0.7); if (z.mal) { g.mal = z.mal; g.malBis = this.zeit + 0.7; } if (z.haelt && !g.daten.flug && !(z.schon ??= new Set()).has(g.nr)) { z.schon.add(g.nr); this.betaeube(g, z.haelt); } if (z.feuer) h.entzuende(g); if (z.bruch) this.brich(g, z.bruch, 0.7); if (z.schaden) h.kette.abgeleitet(g, z.schaden * 0.5 * (z.jeZiel?.(g, alle) ?? 1)); } h.stumm = false;
      if (z.heilt) for (const q of this.helden) if (Math.hypot(q.x - z.x, q.y - z.y) <= z.r) q.heile(q.maxLp * z.heilt * 0.5);
    }
    this.zonen = this.zonen.filter((z) => z.rest > 0);
  }

  /** Reißt einen Läufer einige Kacheln auf seinem eigenen Weg zurück. Zugebaute Kacheln werden übersprungen. */
  ziehe(g, felder, von = this.held) {
    if (g.daten.flug || g.daten.leben) return false; const f = this.feld;
    for (let i = Math.max(0, g.spur.length - 1 - felder); i < g.spur.length - 1; i++) {
      const [k, e] = g.spur[i]; if (f.zu[k] || !isFinite(f.fluss[e].weite[k]) || f.fluss[e].naechste[k] < 0) continue;
      this.melde('griff', { x: g.x, y: g.y, von }); g.spur.length = i + 1; g.x = k % f.b + 0.5; g.y = Math.floor(k / f.b) + 0.5; g.kachel = k; g.etappe = e; g.zielKachel = f.fluss[e].naechste[k]; return true;
    }
    return false;
  }

  /** Beschworene Schatten laufen zum nächsten Gegner und schlagen zu. Sie lösen nichts aus. */
  schattenSchritt(dt) {
    for (const s of this.schatten.aktiv) {
      const { kette } = s.held ?? this.haupt; s.rest -= dt; s.warte -= dt; if (s.rest <= 0) { s.weg = true; if (s.knall) { this.melde('explosion', { x: s.x, y: s.y, r: 1.3 }); for (const g of kette.umkreis(s.x, s.y, 1.3)) kette.abgeleitet(g, s.schaden * s.knall); } continue; } if (EIGEN[s.eigen]) { EIGEN[s.eigen](this, s, dt); continue; }
      let ziel = null, nah = 4; const mit = s.folgt && !s.folgt.weg ? s.folgt.letztes : null; if (mit && this.zielbar(mit) && mit.nr === s.folgt.letztesNr) { ziel = mit; nah = abstand(s, mit); } else for (const g of this.gegner.aktiv) { const a = abstand(s, g); if (this.zielbar(g) && a < nah && (!s.anker || abstand(g, s.anker) <= s.wacht)) { nah = a; ziel = g; } }
      s.letztes = ziel; s.letztesNr = ziel?.nr; if (!ziel) continue; s.winkel = Math.atan2(ziel.y - s.y, ziel.x - s.x);
      if (s.fest) { if (nah <= s.flaeche && s.warte <= 0) { s.warte = 1; this.melde('stampf', { x: s.x, y: s.y, r: s.flaeche }); for (const g of kette.umkreis(s.x, s.y, s.flaeche)) kette.abgeleitet(g, s.schaden, 'normal'); } continue; }
      if (s.bremst && nah <= 0.7 && s.warte <= 0 && !ziel.daten.immun) this.bremse(ziel, 1 - s.bremst, 1.2);
      if (nah > 0.7) { s.x += Math.cos(s.winkel) * 2.6 * dt; s.y += Math.sin(s.winkel) * 2.6 * dt; } else if (s.warte <= 0) { s.warte = 1; if (s.asche) { this.heldenbau.von(s.asche)?.triff(ziel, s.schaden); } else for (const g of s.flaeche ? kette.umkreis(ziel.x, ziel.y, s.flaeche) : [ziel]) kette.abgeleitet(g, s.schaden, 'normal'); }
    }
  }

  /** Holt alles Liegende sofort. Was nicht ins Lager passt, kommt in die Fundkiste. */
  sammle() { let n = 0; for (const e of this.beute.aktiv) if (!e.weg && this.held && hebeAuf(this, e)) n++; this.beute.raeumeAuf(); return n; }

  // ---------- Speichern (nur zwischen Wellen sinnvoll) ----------
  sichere() {
    return { v: this.gross.benutzt ? STANDVERSION : this.heldenbau.ahnen.length || this.heldenbau.turm?.stufe > 2 ? 10 : 9, gold: this.gold, leben: this.leben, welle: this.welle, holz: this.holz, forschung: { ...this.forschung }, ...this.lehre.sichere(), ...(this.halbVerbraucht ? { halb: true } : {}), ...this.endlos.sichere(), ...(this.front?.sichere() ?? {}), ...this.relikte.sichere(), ...this.steine.sichere(), ...this.wacht.sichere(), ...this.gross.sichere(), ...(this.heldenbau.fest ? { heldenbau: this.heldenbau.fest } : {}), ...(this.held ? { held: structuredClone(this.haupt.sichere()), ...(this.helden[1] ? { held2: structuredClone(this.helden[1].sichere()), lenkt: this.lenkt } : {}), ...(this.helden[2] ? { held3: structuredClone(this.helden[2].sichere()) } : {}), ...(this.helden[3] ? { held4: structuredClone(this.helden[3].sichere()) } : {}), filter: this.filter, ...(this.zerlegtFund ? { zerlegt: true } : {}), pech: this.pech, ...(this.ziele.length ? { ziele: [...this.ziele] } : {}), liegt: this.beute.aktiv.map(({ id, gold, x, y, rest, plus }) => ({ id, gold, x, y, rest, ...(plus ? { plus } : {}) })) } : {}),
      tuerme: this.tuerme.map(({ art, kx, ky, stufe, ziel, bezahlt, weg, holz, neu, unter, steine, plus, wellen, spez, umgelernt, extra, vorbildOrt, bund, sterne, fertig }) => ({ ...(fertig && neu ? { fertig } : {}), ...(bund ? { bund: [...bund], sterne } : {}), ...(spez !== null ? { spez } : {}), ...(umgelernt ? { umgelernt } : {}), ...(extra ? { extra: { ...extra } } : {}), ...(vorbildOrt ? { vorbildOrt } : {}), art, kx, ky, stufe, ziel, bezahlt, weg, holz, neu, unter, ...(steine.some(Boolean) ? { steine: [...steine] } : {}), ...(plus ? { plus } : {}), ...(wellen ? { wellen } : {}) })) };
  }

  lade(d) {
    this.welle = d.welle; // Zuerst: Davon hängen die späten Talentpunkte der Helden ab.
    this.endlos.lade(d.endlos); this.front?.lade(d.front); this.relikte.lade(d.relikte); this.steine.lade(d.steine, d.steinkauf); // Erst der Held: An ihm hängen die Heldenbauten.
    if (d.held) { this.held = new Held(this, d.held.id); this.held.lade(d.held); for (const q of [d.held2, d.held3, d.held4]) if (q && this.daten.helden.helden[q.id] && !this.helden.some((h) => h.id === q.id)) { const h = new Held(this, q.id, this.haupt); this.helden.push(h); h.lade(q); } this.lenkt = this.helden[d.lenkt] ? d.lenkt : 0; }
    this.gold = this.holz = 1e9; this.welle = d.welle; const fest = d.heldenbau; this.heldenbau.fest = fest && this.heldenbau.alle[fest]?.held === this.haupt?.id ? fest : null;
    this.heldenbau.laedt = true; for (const t of d.tuerme) { const r = this.baue(t.art, t.kx, t.ky); if (r.ok) this.setzeWeg(r.turm, t.weg ?? (t.stufe >= this.daten.tuerme.stufen.wegAb ? 0 : null)); if (r.ok) Object.assign(r.turm, { holz: t.holz ?? 0, stufe: t.stufe, ziel: t.ziel, bezahlt: t.bezahlt, neu: t.neu ?? false, unter: t.unter ?? null, plus: Math.max(0, Math.floor(t.plus ?? 0)), wellen: Math.max(0, Math.floor(t.wellen ?? 0)), ...(t.fertig ? { fertig: true } : {}), ...(t.umgelernt ? { umgelernt: t.umgelernt } : {}), ...(t.extra ? { extra: { gold: 0, holz: 0, splitter: 0, ...t.extra } } : {}), ...(Array.isArray(t.vorbildOrt) ? { vorbildOrt: t.vorbildOrt } : {}) }); if (r.ok) Object.assign(r.turm, ladeBund(this.daten, t)); if (r.ok && (t.stufe >= AB || r.turm.bund)) this.setzeSpez(r.turm, t.stufe >= AB && [0, 1].includes(t.spez) ? t.spez : null); if (t.steine) { const alle = t.steine.filter((c) => this.steine.kennt(c)); if (r.ok) { const n = this.steine.plaetze(r.turm); r.turm.steine = alle.slice(0, n); this.steine.rechne(r.turm); alle.splice(0, n); } for (const c of alle) this.steine.gib(c); } }
    this.heldenbau.laedt = false;
    if (d.held) { this.filter = d.filter ?? 0; this.zerlegtFund = !!d.zerlegt; this.pech = d.pech ?? 0; this.ziele = (Array.isArray(d.ziele) ? d.ziele : []).filter((id) => this.daten.gegenstaende.rezepte.some((r) => r.wird === id)).slice(0, ZIELE_MAX); for (const e of d.liegt ?? []) { const id = this.held.kenne(e.id); if (id || e.gold) this.beute.hole({ splitter: 0, ...e, id }); } }
    this.holz = d.holz ?? 0; Object.assign(this.forschung, d.forschung); this.lehre.lade(d.forschungslauf); this.gold = d.gold; this.leben = d.leben; this.halbVerbraucht = !!d.halb; this.welle = d.welle; this.wacht.lade(d.wacht, d.welle); this.gross.lade(d.gross); this.front?.richteWege();
  }
}
