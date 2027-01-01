// Der Held: Attribute, Bewegung, Angriff, Fähigkeiten, Inventar. Ohne Grafik.
import { esseAb } from './herstellen.js';
import { STILE, verteilePunkte, lohntZauber } from './spielstil.js';
import { Trefferkette } from './treffer.js';
import { schaden } from './regeln.js';
import { werteVon, lies as liesCode, passt, saetze } from './ausruestung.js';
import { Schmiede } from './schmiede.js';
import { besterWechsel, verteile } from './bewertung.js';
import { Befehl } from './befehl.js';
import { achtLeer, schwur, klug8 } from './kuenste8.js';
import { haut9, schmerz9, ultwucht } from './kuenste9.js';
import { haut10, klug10, leer10, panzer10 } from './kuenste10.js';
import { bossDa, reserviere, reserviert } from './absprache.js';
import { sammleKraefte, kraftWerte, EIGENE, lohnt } from './kraefte.js';
import { KUNST, HINDERT, kunstTakt } from './kuenste.js';
import { reite } from './kuenste5.js';
import { dichteste, mauern } from './kunsthilfe.js';
import { besteBahn, flaechenort, freieGruppe, sicherNeben } from './kunstziel.js';
import { heldenschuss, verloren } from './zielkunst.js';
import { EIGENE_ZAHL, FREMD_MAX, fremdeFaehigkeit, fremdRang, lehrer, neueSteine } from './fremde.js';
import { Heldentalente } from './heldentalente.js';
import { rettetHelden } from './eigenheit.js';
import { Veteran, vorauswahl, hagelform, nachVeteran, veteranTakt, veteranLeer, liedtuerme } from './veteran.js';
import { ERSATZ, starte, variantTakt, schlagVariante, wurfVariante } from './varianten.js';
import { sammleWerk, vorSchlag, mildere, nachSchmerz, nachZauber, heileMit, erstweite, werkpanzer } from './schmiedewerk.js';
import { vorVerlust, quellzauber } from './legendenkraft.js';
import { TOD, ZAUBER, SCHMERZ, takt, landung, falle, wirfStern } from './beigaben.js';

const ATTR = ['str', 'agi', 'int'];
/** Abstand eines Punkts von einer Strecke. */
const strecke = (p, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, q = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - ax - dx * q, p.y - ay - dy * q); };
/** Mehr als die Hälfte jedes Treffers steckt niemand mit dauernden Fähigkeiten weg. */
const HAERTE_MAX = 0.5;
const wert = (v, stufe) => (Array.isArray(v) ? v[stufe - 1] : v);

/** Das gehört allen Helden zusammen: Lager, Fundkiste, Runen, Splitter, Tränke und Rollen. `neu` nennt Funde, die der Spieler noch nicht angesehen hat. */
const GEMEINSAM = ['splitter', 'runen', 'lager', 'traenke', 'rollen', 'gekauft', 'gedenk', 'kiste', 'neu'];

export class Held {
  /** @param erster Der schon vorhandene Held, dessen Lager mitbenutzt wird */
  constructor(spiel, id, erster = null) {
    const d = spiel.daten; this.spiel = spiel; this.id = id; this.daten = d.helden.helden[id]; this.regeln = d.helden.regeln; this.dinge = d.gegenstaende.dinge;
    this.stufe = 1; this.ep = 0; this.punkte = 1; this.bonus = { str: 0, agi: 0, int: 0 }; this.gelernt = this.daten.faehigkeiten.map(() => 0); this.abkling = this.daten.faehigkeiten.map(() => 0); this.auto = true; this.autotrank = true; this.meister = null; this.stil = 'ausgewogen';
    this.gemein = erster?.gemein ?? { splitter: 0, runen: {}, lager: Array(d.gegenstaende.lager).fill(null), traenke: 1, rollen: 0, gekauft: {}, gedenk: neueSteine(), kiste: [], neu: new Set() }; this.fremd = []; this.gipfel = 0; this.vollendet = {}; this.garnituren = [null, null]; this.garnitur = 0; this.gerettet = false; this.lichtAb = 0; this.seelen = 0; this.buffs = {}; this.uhren = {}; this.gelaufen = 0; this.geritten = 0; this.zauberzahl = 0; this.plaetze = d.gegenstaende.plaetze; this.werk = new Schmiede(this);
    this.tasche = Array(d.gegenstaende.tasche).fill(null); this.schutzBis = -1; this.erweckt = null;
    this.kette = new Trefferkette(spiel, this); this.rausch = null; this.deckung = null; const [px, py] = d.karte.held ?? [5, 5]; this.x = px + 0.5; this.y = py + 0.5; this.posten = { x: this.x, y: this.y }; this.weg = []; this.winkel = Math.PI / 2; this.eilt = false; this.kraftUhr = {}; this.letzteWelle = -1; this.befehl = new Befehl(this);
    this.warte = 0; this.holtAus = 0; this.ziel = null; this.tot = 0; this.treffer = 0; this.schlaege = 0; this.summe = 0; this.ruhe = 0; this.naheUhr = 0; this.spurUhr = 0; this.sicher = 0; this.ladung = null;
    this.veteran = new Veteran(this); this.talent = new Heldentalente(this); this.rechne(); this.lp = this.maxLp; this.mana = this.maxMana;
  }

  /** Das Ziel zählt nur, solange im Speicherplatz noch derselbe Gegner steckt. */
  get ziel() { return this._ziel?.nr === this._zielNr ? this._ziel : null; }
  set ziel(g) { this._ziel = g; this._zielNr = g?.nr; }

  get lebt() { return this.tot <= 0; }
  /** Eine Fähigkeit samt der Wahl, die auf Stufe 10 getroffen wurde, und danach den Talenten. */
  faehigkeit(i) { return i >= EIGENE_ZAHL ? this.grundfaehigkeit(i) : this.talent.veredle(i, this.grundfaehigkeit(i)); }
  grundfaehigkeit(i) {
    if (i >= EIGENE_ZAHL) { const id = this.fremd[i - EIGENE_ZAHL]; return id ? (this.fremdBuch ??= {})[id] ??= fremdeFaehigkeit(this, id) : null; }
    const f = this.spiel.daten.helden.faehigkeiten[this.daten.faehigkeiten[i]], v = this.daten.meister; if (this.meister === null || v?.faehigkeit !== i) return f;
    if (this._meister?.nr !== this.meister) { const w = v.wahlen[this.meister]; this._meister = { nr: this.meister, f: { ...f, ...w.werte, ...(w.werte.effekt ? { effekt: { ...f.effekt, ...w.werte.effekt } } : {}), zusatz: w.text } }; } return this._meister.f;
  }
  /** Ab Stufe 10 verändert eine Wahl eine der alten Fähigkeiten. Sie gilt für das ganze Spiel. */
  get darfWaehlen() { return this.meister === null && !!this.daten.meister && this.stufe >= this.regeln.meisterAb; }
  waehleMeister(n) { if (!this.darfWaehlen || !this.daten.meister.wahlen[n]) return false; this.meister = n; this.rechne(); this.spiel.melde('aufstieg', this); return true; }
  /** Werte eines Teils aus Tasche oder Lager, auch veredelt. */
  ding(code) { return werteVon(code, this.dinge, this.spiel.daten.gegenstaende); }
  maxStufe(i) { return i === 3 ? 2 : 3; }
  abStufe(i) { const n = this.gelernt[i]; return i === 3 ? this.regeln.ultimativAb * (n + 1) - n : i === 4 ? this.regeln.fuenfteAb + n * 3 : n * 2 + 1; }

  /** Berechnet alle abgeleiteten Werte neu. Aufrufen, wenn sich Stufe, Ausrüstung oder ein Rausch ändert. */
  rechne() {
    const r = this.regeln, d = this.daten, dinge = this.tasche.filter(Boolean).map((k) => ({ id: k, ...this.ding(k) })), satz = saetze(dinge, this.spiel.daten.gegenstaende), summe = (k) => dinge.reduce((n, i) => n + (i[k] ?? 0), satz.boni[k] ?? 0);
    this.satz = satz; for (const k of ['wucht', 'zauberkraft', 'eile', 'dornen', 'bauTempo', 'zinsen', 'rudel', 'standkraft', 'bossSchaden', 'bremsaura', 'feuerkraft', 'zuendet', 'ausbauRabatt', 'halberTurm', 'echo', 'rettet', 'lernen', 'standheilung', 'manaschild', 'turmKraft', 'turmKrit', 'laufkraft', 'lauftempo', 'finder', 'geizkraft', 'trankkraft', 'blutTempo', 'wanderheilung', 'rudelzeit', 'ohneAbkling', 'freizauber', 'goldTod', 'todeszeit', 'notschutz', 'kugelglueck', 'sternenfall', 'frostkraft', 'frostwache', 'wundkraft', 'einzeln', 'gemeinschaft', 'mauerkraft', 'mauerschutz', 'steinkraft', 'splitterTod', 'steinTod', 'trankteilt', 'letzter', 'trankWelle', 'kraftEile', 'kraftEcho', 'fremdkraft', 'fremdeile', 'fremdrang', 'fremdnach']) this[k] = summe(k);
    this.gelernt.length = this.abkling.length = EIGENE_ZAHL + this.fremd.length; this.fremd.forEach((_, i) => { this.gelernt[EIGENE_ZAHL + i] = fremdRang(this); this.abkling[EIGENE_ZAHL + i] ??= 0; });
    this.kraefte = sammleKraefte(dinge); this.zauberkraft += this.vollendung('geist'); this.turmKraft += this.vollendung('wacht'); this.finder += this.vollendung('spuersinn'); this.eile = Math.min(0.5, this.eile); this.holzAlle = Math.min(Infinity, ...dinge.map((i) => i.holzAlle ?? Infinity)); this.glut = dinge.find((i) => i.glut)?.glut ?? null; this.spur = dinge.find((i) => i.spur)?.spur ?? null; this.reichweite = d.reichweite + summe(d.geschoss ? 'reichweite' : 'nahweite');
    this.attr = Object.fromEntries(ATTR.map((a) => [a, Math.floor(d.basis[a] + d.wachstum[a] * (Math.min(this.stufe, r.stufeMax) - 1) + this.bonus[a])]));
    const { str, agi, int } = this.attr, altLp = this.maxLp, altMana = this.maxMana, b = this.rausch, s = b?.stufe;
    this.maxLp = (r.lpBasis + str * r.lpJeStaerke + summe('lp')) * (1 + this.spiel.endlos.bonus('leib') + this.vollendung('leben')); if (dinge.some((i) => i.fluch)) this.maxLp *= this.spiel.daten.gegenstaende.schmiede.fluch.leben; this.lpReg = r.lpRegBasis + str * r.lpRegJeStaerke + summe('lpReg');
    this.maxMana = int * r.manaJeIntelligenz + summe('mana'); this.manaReg = r.manaRegBasis + int * r.manaRegJeIntelligenz + this.stufe * r.manaRegJeStufe + summe('manaReg');
    this.ruestung = d.ruestung + agi * r.ruestungJeBeweglichkeit + summe('ruestung') + (b ? wert(b.daten.mehrRuestung, s) ?? 0 : 0);
    this.lauf = d.lauftempo + summe('lauf'); this.raub = dinge.reduce((n, i) => n + (i.raub?.[d.geschoss ? 'fern' : 'nah'] ?? i.raub ?? 0), 0); this.luft = !!d.geschoss || dinge.some((i) => i.luft); this.ausweichen = Math.min(0.6, summe('ausweichen')); this.sicht = Math.max(r.sichtNah ?? 0, ...dinge.map((i) => i.sicht ?? 0)); this.abwehr = Math.min(...dinge.map((i) => i.abwehr ?? Infinity), Infinity);
    this.aura = { schaden: 0, tempo: 0, weite: 0, radius: 0 }; this.effekte = []; this.flink = 0; this.haerte = 0; this.manaTreffer = summe('manaTreffer'); this.manaschild = Math.min(0.6, this.manaschild); this.todeszeit = Math.min(0.75, this.todeszeit); this.ohneAbkling = Math.min(0.5, this.ohneAbkling);
    this.turmRausch = { schaden: b ? wert(b.daten.turmSchaden, s) ?? 0 : 0, tempo: b ? wert(b.daten.turmTempo, s) ?? 0 : 0 };
    this.gelernt.forEach((n, i) => {
      const f = this.faehigkeit(i), mehr = f?.fremd ? 1 + this.fremdkraft : 1; if (!n) return;
      if (f.turmhilfe) { const a = this.aura; this.aura = { ...a, schaden: a.schaden + wert(f.turmhilfe, n) * mehr, radius: Math.max(a.radius, f.hilfsradius), farbe: a.farbe ?? f.farbe }; } // Dauernde Fähigkeiten, die nebenbei den Türmen helfen
      if (f.art === 'aura') { const a = this.aura; this.aura = { schaden: a.schaden + (wert(f.schaden, n) ?? 0) * mehr, tempo: a.tempo + (wert(f.tempo, n) ?? 0) * mehr, weite: a.weite + (wert(f.weite, n) ?? 0) * mehr, radius: Math.max(a.radius, f.radius), farbe: a.farbe ?? f.farbe }; this.manaReg += wert(f.manaReg, n) ?? 0; this.lpReg += wert(f.lpReg, n) ?? 0; this.ruestung += wert(f.ruestung, n) ?? 0; }
      for (const [k, v] of Object.entries(f.werte ?? {})) this[k] += wert(v, n);
      if (f.effekt) this.effekte.push({ ...Object.fromEntries(Object.entries(f.effekt).map(([k, v]) => [k, ['schaden', 'jeSekunde'].includes(k) ? wert(v, n) * mehr : wert(v, n)])), id: `f${i}` });
      if (f.glut && !(this.glut?.schaden > wert(f.glut.schaden, n))) this.glut = { radius: f.glut.radius, schaden: wert(f.glut.schaden, n) };
    });
    if (b) { if (b.daten.luft) this.luft = true; this.reichweite += b.daten.weiter ?? 0; if (b.daten.schlagEffekt) this.effekte.push({ ...Object.fromEntries(Object.entries(b.daten.schlagEffekt).map(([k, v]) => [k, wert(v, s)])), id: 'rausch' }); }
    this.talent.zaehle();
    // Wahlweise wie im Original: nur die Kugel mit dem höchsten Vorrang wirkt.
    const alle = this.spiel.daten.gegenstaende.effekte, elementar = (ding) => (ding.effekte ?? []).some((k) => (alle[k] ?? k).gruppe === 'elemental_orb'), vorrang = r.stapeln === 'ein-orb' && dinge.filter(elementar).sort((a, b) => b.rang - a.rang)[0];
    dinge.forEach((ding, i) => (ding.effekte ?? []).forEach((k, n) => { const e = typeof k === 'string' ? alle[k] : k; if (!vorrang || ding === vorrang || e.gruppe !== 'elemental_orb') this.effekte.push({ ...e, ...this.mitWucht(e), id: `${e.schluessel ?? k}${i}-${n}`, kugel: ding.platz === 'kugel' }); })); this.werk2 = sammleWerk(this.effekte);
    // Angriffsintervall = Grundzeit / (1 + Tempo), wie in Warcraft III
    this.tempo = Math.min(r.tempoMax, Math.max(r.tempoMin, agi * r.tempoJeBeweglichkeit + summe('tempo') + this.flink + this.vollendung('hand') + this.aura.tempo + (b ? wert(b.daten.mehrTempo, s) ?? 0 : 0)));
    this.grundzeit = Math.max(r.grundzeitMin, (d.grundzeit - summe('grundzeit')) * (b ? wert(b.daten.grundzeitFaktor, s) ?? 1 : 1));
    this.intervall = this.grundzeit / (1 + this.tempo); this.ausholzeit = d.ausholen * this.intervall;
    this.wucht += this.ruestung * summe('panzerkraft') + this.lauf * this.laufkraft + this.seelen * (this.effekte.find((e) => e.art === 'seelen')?.je ?? 0); this.grundschaden = d.schaden + this.attr[d.haupt];
    this.schaden = this.grundschaden * (1 + this.wucht) * (1 + this.spiel.endlos.bonus('held') + this.vollendung('klinge')) * (1 + (this.spiel.relikte?.kelch ?? 0)) * (1 + this.aura.schaden + (b ? wert(b.daten.mehrSchaden, s) ?? 0 : 0));
    if (altLp) { this.lp = Math.min(this.maxLp, Math.max(1, this.lp + Math.max(0, this.maxLp - altLp))); this.mana = Math.min(this.maxMana, this.mana + Math.max(0, this.maxMana - altMana)); }
  }

  /** Auch der Schaden der Treffereffekte wächst mit den Prozenten, aber nur zum Teil: Er hängt nicht vom Helden ab. */
  mitWucht(e) { const f = 1 + this.wucht * this.spiel.daten.gegenstaende.effektAnteil; return this.wucht ? { ...(e.schaden ? { schaden: e.schaden * f } : {}), ...(e.jeSekunde ? { jeSekunde: e.jeSekunde * f } : {}) } : {}; }
  // ---------- Stufen und Fähigkeiten ----------
  epFuer(stufe) { const r = this.regeln; return Math.round((r.epBasis + r.epJeStufe * (Math.min(stufe, r.stufeMax) - 1)) * r.epGipfel ** Math.max(0, stufe - r.stufeMax + 1)); }
  erhalteEp(n) { n *= 1 + this.lernen; this.ep += n; while (this.ep >= this.epFuer(this.stufe)) { this.ep -= this.epFuer(this.stufe); this.steigeAuf(); } }
  /** Bis zur Höchststufe gibt es Fähigkeitspunkte, danach je Stufe einen Gipfelpunkt. */
  steigeAuf() { this.stufe++; if (this.stufe > this.regeln.stufeMax) this.gipfel++; else this.punkte++; this.rechne(); this.lp = Math.max(this.lp, this.maxLp * 0.5); this.fuelleMana(this.maxMana * this.regeln.manaAufstieg); this.spiel.melde('aufstieg', this); }

  /** Kleine Verbesserungen für den Rest des Spiels, je eine für einen Gipfelpunkt. */
  vollendung(k) { return (this.vollendet[k] ?? 0) * this.spiel.daten.helden.vollendung[k].wert; }
  vollende(k) { if (this.gipfel < 1 || !this.spiel.daten.helden.vollendung[k]) return false; this.gipfel--; this.vollendet[k] = (this.vollendet[k] ?? 0) + 1; this.rechne(); return true; }
  /** Gibt es etwas zu verteilen oder zu wählen? Überzählige Punkte zählen nicht. */
  get wartetAufWahl() { return this.darfWaehlen || this.gipfel > 0 || (this.punkte > 0 && this.gelernt.some((_, i) => this.kannLernen(i))) || (this.gedenk.n > 0 && this.fremd.length < FREMD_MAX); }
  /** Der Spieler lenkt immer nur einen Helden. Der andere kämpft und zaubert von selbst. */
  get allein() { return this.spiel.held !== this; }
  /** Verteilt freie Punkte sinnvoll nach dem Spielstil. */
  lerneSelbst() { verteilePunkte(this); }

  kannLernen(i) { return i < EIGENE_ZAHL && this.punkte > 0 && this.gelernt[i] < this.maxStufe(i) && this.stufe >= this.abStufe(i); }
  /** Zuschlag aus der Umgebung: allein, zu zweit, zwischen Türmen oder mit vielen Edelsteinen. */
  get lage() {
    if (!(this.einzeln || this.gemeinschaft || this.mauerkraft || this.steinkraft)) return 0; const s = this.spiel, um = (weite) => s.helden.some((h) => h !== this && h.lebt && Math.hypot(h.x - this.x, h.y - this.y) <= weite);
    return (this.einzeln && !um(5) ? this.einzeln : 0) + (this.gemeinschaft && um(4) ? this.gemeinschaft : 0) + (this.mauerkraft ? Math.min(0.45, this.mauerkraft * s.tuerme.filter((t) => Math.hypot(t.x - this.x, t.y - this.y) <= 3).length) : 0) + (this.steinkraft ? Math.min(0.5, this.steinkraft * s.tuerme.reduce((n, t) => n + t.steine.filter(Boolean).length, 0)) : 0);
  }
  /** Warum die Kraft eines Gegenstands gerade nicht geht, sonst null. */
  kraftHindernis(k) { const u = this.kraftRest(k); return !this.lebt ? 'Dein Held ist gefallen' : u > 0 ? `Noch ${Math.ceil(u)} s` : null; }
  /** Restliche Wartezeit. Legendäre Schmiedestücke teilen sie mit dem anderen Helden, sonst ließe sich die Kraft durch Weitergeben verdoppeln. */
  kraftRest(k) { return k.legende ? Math.max(0, ...this.spiel.helden.map((h) => h.kraftUhr[k.id] ?? 0)) : this.kraftUhr[k.id] ?? 0; }
  /** Volle Wartezeit mit Eile und Kraftspule. Bei legendären Schmiedestücken fällt sie nie unter 60 %. */
  kraftDauer(k) { const f = (1 - this.eile) * (1 - Math.min(0.5, this.kraftEile)); return k.k.abkling * (k.legende ? Math.max(0.6, f) : f); }
  /** Wirkt die Fähigkeit eines Gegenstands. */
  wirkeKraft(k, echo = false, ort = null) {
    const grund = echo ? null : this.kraftHindernis(k); if (grund) return { ok: false, grund }; const f = kraftWerte(this, k.k);
    if (EIGENE[f.art]) { const r = EIGENE[f.art](this, f, ort); if (r === false || typeof r === 'string') return { ok: false, grund: r || 'Das bringt gerade nichts' }; } else { const r = this.entfalte(f, 1); if (!r.ok) return r; }
    this.spiel.melde('zauber', { x: this.x, y: this.y, farbe: f.farbe }); if (echo) return { ok: true }; this.kraftUhr[k.id] = this.kraftDauer(k);
    if (this.kraftEcho && !f.allein && this.kette.wuerfle('kraftEcho', this.kraftEcho) && this.wirkeKraft(k, true).ok) this.spiel.melde('echo', { x: this.x, y: this.y }); return { ok: true };
  }
  /** Schaden eines Schlags. Wer lange steht, schlägt mit den passenden Stiefeln härter. */
  get hieb() { return (1 + this.lage) * this.schaden * (1 + (this.geizkraft ? Math.min(this.geizkraft, this.spiel.gold / 4000) : 0)) * (this.trankBis > this.spiel.zeit ? 1 + this.trankkraft : 1) * (this.standkraft && this.ruhe >= 2 ? 1 + this.standkraft : 1); }
  lerne(i) { if (!this.kannLernen(i)) return false; this.punkte--; this.gelernt[i]++; this.rechne(); return true; }

  /** Warum eine Fähigkeit gerade nicht geht, sonst null. */
  hindernis(i) {
    const f = this.faehigkeit(i);
    if (!this.gelernt[i]) return 'Noch nicht gelernt'; if (f.art === 'aura' || f.art === 'passiv') return 'Wirkt immer'; if (!this.lebt) return 'Dein Held ist gefallen';
    if (this.abkling[i] > 0) return `Noch ${Math.ceil(this.abkling[i])} s`; if (this.mana < f.mana) return `Es fehlen noch ${Math.ceil(f.mana - this.mana)} Mana`;
    if (f.art === 'licht') { if (this.spiel.leben >= this.spiel.maxLeben) return 'Es fehlt kein Leben'; if (this.spiel.welle < this.lichtAb) return `Erst ab Welle ${this.lichtAb} wieder`; }
    if (f.art === 'pakt' && this.lp <= this.maxLp * (f.preis + (f.opfer ?? 0) + 0.1)) return 'Zu wenig Leben'; if (f.opfer && this.lp <= this.maxLp * (f.opfer + 0.1)) return 'Zu wenig Leben'; if (f.form === 'fleck' && !this.spiel.gegner.aktiv.some((g) => this.spiel.zielbar(g) && !g.daten.flug && Math.hypot(g.x - this.x, g.y - this.y) <= f.reichweite)) return 'Kein Bodengegner in Reichweite'; return HINDERT[f.art]?.(this, f) ?? null;
  }

  wirke(i, echo = false) {
    const grund = this.hindernis(i); if (grund) return { ok: false, grund };
    const f = this.faehigkeit(i), s = this.spiel, k = this.kette, von = { x: this.x, y: this.y }; this.trefferliste = []; const r = this.entfalte(f, this.gelernt[i], () => { if (!echo) this.zauberzahl++; if (!(this.freizauber && this.zauberzahl % this.freizauber === 0)) this.mana -= f.mana; if (f.opfer && !echo) this.lp -= this.maxLp * f.opfer; this.abkling[i] = this.ohneAbkling && !echo && i !== 3 && k.wuerfle('zeitsand', this.ohneAbkling) ? 0.5 : f.abkling * (1 - this.eile) * (f.fremd ? 1 - Math.min(0.5, this.fremdeile) : 1); }), getroffen = this.trefferliste; this.trefferliste = null; if (!r.ok) return r; if (!echo && !f.fremd) { this.talent.zauber(i, f, getroffen, r.haupt); for (const q of s.helden) if (q !== this && q.talent.nach.bund.length) q.talent.ereignis('bund', getroffen.find((g) => !g.weg) ?? null, getroffen.filter((g) => !g.weg), i); nachVeteran(this, f, this.gelernt[i], getroffen, von); }
    // Kugel des Echos: Die Fähigkeit wirkt gleich noch einmal, ohne Mana und Abklingzeit.
    if (this.echo && !echo && k.wuerfle('echo', this.echo)) { const mana = this.mana, warte = this.abkling[i]; this.abkling[i] = 0; this.mana = Infinity; this.wirke(i, true); this.mana = mana; this.abkling[i] = warte; s.melde('echo', { x: this.x, y: this.y }); }
    if (!echo && f.fremd && this.fremdnach) for (let q = 0; q < EIGENE_ZAHL; q++) this.abkling[q] = Math.max(0, this.abkling[q] - this.fremdnach);
    if (!echo) { if (this.werk2) nachZauber(this, getroffen, r.haupt); if (s.legenden.length) quellzauber(s, this); for (const e of this.effekte) ZAUBER[e.art]?.(this, e); if (this.sternenfall) { const g = s.gegner.aktiv.filter((n) => s.zielbar(n) && Math.hypot(n.x - this.x, n.y - this.y) <= 4).sort((a, b) => b.lp - a.lp)[0]; if (g) wirfStern(this, g, this.sternenfall); } }
    s.melde('zauber', { x: this.x, y: this.y, farbe: f.farbe }); if (f.wumms) ultwucht(this, f); if (this === s.haupt) s.heldenbau.ereignis('faehigkeit', { f, ziel: r.haupt }); return { ok: true };
  }

  /** Führt eine Fähigkeit aus, gleich ob sie vom Helden oder von einem Gegenstand kommt. @param zahle wird aufgerufen, sobald feststeht, dass sie trifft */
  entfalte(f, n, zahle = () => {}, nurdiese = null) {
    const s = this.spiel, k = this.kette, w = (x) => (wert(f[x], n) ?? 0) * (['schaden', 'jeSekunde', 'faktor'].includes(x) ? 1 + this.zauberkraft + (f.feuer ? this.feuerkraft : 0) + (f.fremd ? this.fremdkraft : 0) : 1), rudel = 1 + this.rudel;
    const gezielt = ['hammer', 'kette'].includes(f.art), nah = nurdiese ?? vorauswahl(this, f, s.gegner.aktiv.filter((g) => (f.alles || s.zielbar(g)) && !(gezielt && g.daten.immun) && (f.weltweit || Math.hypot(g.x - this.x, g.y - this.y) <= (f.reichweite ?? 0))), n);
    if ((f.reichweite || f.weltweit) && !nah.length) return { ok: false, grund: 'Kein Gegner in Reichweite' };
    const dicht = (r) => dichteste(nah, s.gegner.aktiv, r);
    let haupt = null; const staerkster = () => nah.reduce((a, b) => (b.lp * (verloren(s, b) ? 0 : 1) > a.lp * (verloren(s, a) ? 0 : 1) ? b : a));
    // Eine Ultimate-Variante kann den Ablauf ganz ersetzen. Sonst läuft die bisherige Kunst, und die Variante ergänzt sie danach.
    zahle(); const eigen = f.variante ? ERSATZ[f.variante] : null, art = eigen ? null : f.art; if (eigen) eigen(this, f, w, { nah, dicht, n }); if (KUNST[art]) KUNST[art](this, f, w, { nah, dicht });
    if (art === 'hammer') for (const g of nah.sort((a, b) => b.lp - a.lp).slice(0, f.wuerfe ?? 1)) { s.melde('hammer', { x: g.x, y: g.y, von: this }); s.betaeube(g, w('betaeubt')); k.abgeleitet(g, w('schaden')); }
    if (art === 'kette') k.kette(haupt = dicht(2), { schaden: w('schaden'), ziele: w('ziele'), abfall: f.abfall });
    if (f.laedt) { this.ladung = { bis: s.zeit + f.laedt.dauer, tempo: f.laedt.tempo, radius: f.laedt.radius }; s.melde('ladung', { x: this.x, y: this.y, r: f.laedt.radius, farbe: f.farbe }); }
    if (art === 'hagel') { const o = hagelform(this, f, nah) ?? { ziele: nah, faktor: () => 1, x: this.x, y: this.y, r: f.reichweite }; s.melde('hagel', { x: o.x, y: o.y, r: o.r ?? 0.6, form: o.form, zx: o.zx, zy: o.zy, breit: o.breit, ziele: o.ziele.map((g) => ({ x: g.x, y: g.y })) }); for (const g of o.ziele) { k.abgeleitet(g, w('schaden') * o.faktor(g)); for (let q = 1; q < (f.wellen ?? 1); q++) s.spaeter.push({ um: s.zeit + q * 0.8, ziel: g, nr: g.nr, x: g.x, y: g.y, r: 0.5, menge: w('schaden') * 0.5 * o.faktor(g), bild: 'hagel', held: this }); }
      if (f.bleibt) { const p = dicht(1.6); s.zonen.push({ x: p.x, y: p.y, r: 1.7, rest: f.bleibt, uhr: 0.5, schaden: w('schaden') * 0.35, farbe: f.farbe, regen: true, held: this }); } }
    if (art === 'nova') { const { x, y } = freieGruppe(this, nah, f.radius); s.melde('eis', { x, y, r: f.radius }); for (const g of k.umkreis(x, y, f.radius)) { s.betaeube(g, w('friert')); s.bremse(g, f.bremse, f.bremsdauer + w('friert')); k.abgeleitet(g, w('schaden')); } }
    if (art === 'meteor') { const g = dicht(f.radius); for (let q = 0; q < w('anzahl'); q++) s.spaeter.push({ um: s.zeit + 0.5 + q * 0.35, ziel: g, nr: g.nr, x: g.x, y: g.y, r: f.radius, menge: w('schaden'), held: this, sucht: 2.5, dicht: true }); }
    if (art === 'zone') { const p = f.direkt ? dicht(f.radius) : f.ort === 'gruppe' ? flaechenort(this, f, nah, Math.min(8, w('dauer')), !!f.haelt) ?? dicht(f.radius) : this; if (f.deckt) for (const q of s.helden) if (q.lebt && !(q.deckung?.bis > s.zeit) && Math.hypot(q.x - this.x, q.y - this.y) <= 3.5) q.deckung = { anteil: f.deckt, schwer: true, bis: s.zeit + w('dauer') + 1, von: this }; const zone = { x: p.x, y: p.y, r: f.radius, rest: w('dauer'), uhr: 0, schaden: w('schaden'), bremse: wert(f.bremse, n), heilt: w('heilt'), farbe: f.farbe, folgt: f.ort === 'folgt', ort: f.ort, figur: f.figur, regen: f.regen, held: this, haelt: w('haelt'), mal: w('mal'), bruch: w('bruch') }; s.zonen.push(zone);
      if (f.zweites) { const fern = nah.filter((g) => Math.hypot(g.x - p.x, g.y - p.y) > f.radius)[0], a = s.zeit * 2; s.zonen.push({ ...zone, x: fern?.x ?? p.x + Math.cos(a) * 1.4, y: fern?.y ?? p.y + Math.sin(a) * 1.4 }); } }
    if (art === 'sprung') { const g = haupt = staerkster(), vx = this.x, vy = this.y; if (f.bahn) for (const n of s.gegner.aktiv) if (n !== g && s.zielbar(n) && strecke(n, vx, vy, g.x, g.y) < 0.8) k.abgeleitet(n, this.schaden * w('faktor') * 0.6, 'held'); if (f.sicher) this.sicher = f.sicher; s.melde('sprung', { x: this.x, y: this.y, zx: g.x, zy: g.y }); const da = sicherNeben(this, g, 0.6); this.x = da.x; this.y = da.y; this.ziel = g; this.holtAus = 0; s.betaeube(g, f.betaeubt); const { x, y } = g; this.kette.treffe(g, { menge: this.schaden * w('faktor') }); if (f.aufprall) { s.melde('stampf', { x, y, r: f.aufprall }); for (const n of k.umkreis(x, y, f.aufprall, g)) { s.schiebe(n, 1, 5); k.abgeleitet(n, this.schaden * w('faktor') * 0.4, 'held'); } } }
    if (art === 'fluch') { const { x, y } = dicht(f.radius); s.melde('fluch', { x, y, r: f.radius, farbe: f.farbe }); for (const g of k.umkreis(x, y, f.radius)) { s.brich(g, w('bruch'), f.dauer); s.vergifte(g, w('jeSekunde'), f.dauer, null, this); if (f.erbt || !(g.erbe?.bis > s.zeit)) g.erbe = { rest: !f.erbt, held: this, bis: s.zeit + f.dauer, jeSekunde: w('jeSekunde'), bruch: w('bruch'), dauer: f.dauer, farbe: f.farbe }; } }
    if (art === 'richten') { const g = staerkster(); s.melde('lichtsaeule', { x: g.x, y: g.y, farbe: f.farbe }); k.abgeleitet(g, w('schaden') + (g.maxLp - g.lp) * w('fehlend') * (g.daten.leben ? 0.4 : 1)); }
    if (art === 'wurzeln') { const { x, y } = freieGruppe(this, nah, f.radius); s.melde('wurzeln', { x, y, r: f.radius }); for (const g of k.umkreis(x, y, f.radius)) { if (!g.daten.flug) s.betaeube(g, w('dauer')); k.abgeleitet(g, w('schaden')); } }
    if (art === 'ruf') for (let q = 0; q < w('anzahl'); q++) { const a = q * 2.4; s.melde('ruf', { x: this.x + Math.cos(a) * 0.9, y: this.y + Math.sin(a) * 0.9, farbe: f.farbe }); s.schatten.hole({ x: this.x + Math.cos(a) * 0.9, y: this.y + Math.sin(a) * 0.9, rest: w('dauer') * (1 + this.rudelzeit), held: this, schaden: (w('schaden') + this.schaden * 0.3) * rudel, figur: f.figur, asche: null, folgt: null, flaeche: f.flaeche ?? 0, warte: 0, winkel: 0, ziel: null }); }
    if (art === 'griff') { const g = [...nah].sort((a, b) => a.rest - b.rest).find((g) => s.ziehe(g, Math.max(1, Math.round(w('felder'))), this)) ?? staerkster(); k.abgeleitet(g, w('schaden')); }
    if (art === 'wunder') { const vor = s.leben; s.leben = Math.min(s.maxLeben, s.leben + w('leben')); this.heile(this.maxLp); s.melde('wunder', { x: this.x, y: this.y, r: f.reichweite, leben: s.leben - vor }); for (const g of nah) k.abgeleitet(g, w('schaden')); }
    if (art === 'rausch') { this.rausch = { daten: f, stufe: n, rest: w('dauer'), ...(f.nurZwei ? { zwei: liedtuerme(this, f) } : {}) }; this.rechne(); this.heile(this.maxLp * (f.heilt ?? 0.25)); if (f.schutz) this.schutzBis = s.zeit + w('schutz'); s.melde('rausch', { x: this.x, y: this.y, farbe: f.farbe }); for (let q = 0; q < w('ruft'); q++) { const a = this.winkel + 2 + q * 1.3, x = this.x + Math.cos(a), y = this.y + Math.sin(a); s.melde('ruf', { x, y, farbe: f.farbe }); s.schatten.hole({ x, y, rest: w('dauer') * (1 + this.rudelzeit), held: this, schaden: (w('schaden') + this.schaden * 0.3) * rudel, figur: 'wolf', asche: null, folgt: null, flaeche: 0, warte: 0, winkel: a, ziel: null }); } }
    if (art === 'riss') { const l = f.reichweite + 0.6, a = besteBahn(this, nah, l, 0.7, (g) => !g.daten.flug), zx = this.x + Math.cos(a) * l, zy = this.y + Math.sin(a) * l; s.melde('riss', { x: this.x, y: this.y, zx, zy, farbe: f.farbe }); for (const g of s.gegner.aktiv) if (!g.weg && !g.daten.flug && strecke(g, this.x, this.y, zx, zy) < 0.7) { s.bremse(g, f.bremse, f.dauer); k.abgeleitet(g, w('schaden')); } }
    if (art === 'mal') { const g = haupt = staerkster(); g.mal = w('mehr'); g.malBis = s.zeit + f.dauer; s.melde('mal', { x: g.x, y: g.y, farbe: f.farbe }); k.abgeleitet(g, w('schaden')); }
    if (art === 'zurueck') { s.melde('zeitriss', { x: this.x, y: this.y, r: f.reichweite, farbe: f.farbe }); for (const g of nah) { s.schiebe(g, w('felder'), f.tempo); if (w('schaden')) k.abgeleitet(g, w('schaden')); } }
    if (art === 'licht') { const vor = s.leben; s.leben = Math.min(s.maxLeben, s.leben + 1); this.lichtAb = s.welle + f.alle - n + 1; const wund = s.helden.filter((q) => q.lebt).sort((a, b) => a.lp / a.maxLp - b.lp / b.maxLp)[0] ?? this; wund.heile(wund.maxLp * 0.5); s.melde('lichtsaeule', { x: wund.x, y: wund.y, farbe: f.farbe }); s.melde('wunder', { x: this.x, y: this.y, r: 2, leben: s.leben - vor }); }
    if (art === 'pakt') { const p = dicht(f.radius); this.lp -= this.maxLp * f.preis; s.melde('fluch', { x: p.x, y: p.y, r: f.radius, farbe: f.farbe }); for (const g of k.umkreis(p.x, p.y, f.radius)) k.abgeleitet(g, w('schaden') + this.maxLp * f.preis * 0.5); }
    if (f.variante) starte(this, f, w, { nah, dicht, n }); return { ok: true, haupt };
  }

  // ---------- Leben ----------
  heile(n) { if (!this.lebt) return; const zuviel = this.lp + n - this.maxLp; if (zuviel > 1) for (const h of this.spiel.helden ?? []) if (h.talent.eigen.d?.ueberheilt && h.lebt) h.talent.eigen.auf('ueberheilt', this, zuviel); if (this.werk2 && (this.werk2.heilung || this.werk2.heilt)) heileMit(this, n); else this.lp = Math.min(this.maxLp, this.lp + n); }
  fuelleMana(n) { if (this.lebt) this.mana = Math.min(this.maxMana, this.mana + n); }
  /** Ein Trank füllt Leben und Mana zugleich und geht, sobald eins von beiden fehlt. */
  get brauchtTrank() { return this.lp < this.maxLp - 0.5 || this.mana < this.maxMana - 0.5; }
  trinke() { const g = this.spiel.daten.gegenstaende; if (!this.lebt || !this.traenke || !this.brauchtTrank) return false; this.traenke--; this.heile(this.maxLp * g.trankHeilung); this.fuelleMana(this.maxMana * g.trankMana); if (this.trankteilt) for (const h of this.spiel.helden) if (h !== this) { h.heile(h.maxLp * g.trankHeilung); h.fuelleMana(h.maxMana * g.trankMana); } if (this.trankkraft) this.trankBis = this.spiel.zeit + 10; this.spiel.melde('trank', this); return true; }
  /** Rüstung aus den Mauern ringsum. */
  get mauerwall() { return this.mauerschutz ? Math.min(12, this.mauerschutz * mauern(this, 3).length) : 0; }
  erleide(menge, von = null) {
    if (!this.lebt || this.spiel.zeit < this.schutzBis) return;
    if (this.kette.wuerfle('ausweichen', this.ausweichen)) { this.spiel.melde('daneben', this); for (const e of this.effekte) if (e.art === 'konter') this.sicher = Math.max(this.sicher, e.schlaege); return; }
    if (this.talent.eigen.auf('weicht', von && !von.weg ? von : null, menge) === true) { this.spiel.melde('daneben', this); return; }
    for (const e of this.effekte) SCHMERZ[e.art]?.(this, von && !von.weg ? von : null, e);
    if (isFinite(this.abwehr) && this.spiel.zeit >= (this.abwehrAb ?? -99) + this.abwehr) { this.abwehrAb = this.spiel.zeit; this.spiel.melde('abgewehrt', this); return; }
    // Schutz durch einen Heldenbau: entweder ein Anteil des nächsten Treffers oder ein Vorrat an Punkten.
    const d = this.deckung; if (d && d.bis < this.spiel.zeit) this.deckung = null; else if (d?.anteil) { if (!d.schwer || von?.daten?.leben) { if (d.von) d.halb = d.anteil; else menge *= 1 - d.anteil; this.deckung = null; this.spiel.melde('abgewehrt', this); } } else if (d) { const weg = Math.min(d.punkte, menge); menge -= weg; d.punkte -= weg; if (d.punkte <= 0) this.deckung = null; this.spiel.melde('abgewehrt', this); }
    if (this.dornen && von && !von.weg) this.kette.abgeleitet(von, menge * this.dornen, 'normal');
    // Nahkämpfer stehen vorn und halten mehr aus. Kein einzelner Schlag nimmt mehr als einen festen Teil des Lebens, sonst bliebe keine Zeit zum Handeln.
    const r = this.regeln, nah = !this.daten.geschoss, n = schaden(this.spiel.daten.kampf.matrix, menge, 'normal', 'held', this.ruestung + this.mauerwall + werkpanzer(this) + panzer10(this)) * (nah ? 1 - r.nahkampfSchutz : 1);
    const boss = !von || !!von.daten?.leben; let weg = Math.min(n, this.maxLp * (boss ? (nah ? r.trefferMaxBoss : r.trefferMaxBossFern) : r.trefferMax));
    // Im Gedränge kommen nicht alle zugleich an ihn heran: je Sekunde höchstens ein fester Teil des Lebens.
    if (!boss) { if (this.spiel.zeit >= (this.drangBis ?? 0)) { this.drangBis = this.spiel.zeit + 1; this.drang = 0; } weg = Math.min(weg, Math.max(0, this.maxLp * r.gedraengeMax - this.drang)); this.drang += weg; }
    if (d?.halb) { d.von.verhindert = (d.von.verhindert ?? 0) + weg * d.halb; weg *= 1 - d.halb; } // Der Schildwall nimmt vom Hieb eines Bosses den versprochenen Teil, auch wenn die Obergrenze greift
    if (this.notschutz && this.lp < this.maxLp * 0.35) weg *= 1 - this.notschutz; if (this.manaschild) { const m = Math.min(this.mana, weg * this.manaschild); this.mana -= m; weg -= m; }
    const vorher = this.lp; weg *= (1 - this.spiel.endlos.heldenschutz) * (1 - this.talent.schutz) * (1 - Math.min(HAERTE_MAX, this.haerte)); if (this.werk2?.mildern) weg = mildere(this, weg); if (this.spiel.legenden.length) weg = vorVerlust(this.spiel, this, weg); if (this.spiel.helden.some((q) => q.acht?.band)) weg = schwur(this, weg); weg = haut10(this, haut9(this, weg)); this.lp -= weg; this.treffer = 0.12; if (this.lp > 0) { this.talent.schmerz(von, vorher); if (this.werk2?.schmerz) nachSchmerz(this, von && !von.weg ? von : null, weg); } if (this.lp > 0) { schmerz9(this, von); this.pruefeNot(); }
    if (this.lp <= 0 && rettetHelden(this.spiel, this)) { this.lp = Math.max(this.lp, 1); return; }
    if (this.lp <= 0 && this.letzter && this.letzteWelle !== this.spiel.welle) { this.letzteWelle = this.spiel.welle; this.lp = this.maxLp * 0.1; this.schutzBis = this.spiel.zeit + 2; this.spiel.melde('echo', { x: this.x, y: this.y }); return; }
    if (this.lp <= 0) {
      const kreuz = this.tasche.findIndex((k) => k && this.ding(k).wiederkehr); this.erweckt = kreuz >= 0 ? this.ding(this.tasche[kreuz]).wiederkehr : null; if (this.erweckt) this.tasche[kreuz] = null;
      this.lp = 0; this.tot = this.erweckt ? this.erweckt.nach : Math.min(this.regeln.wiederkehrMax, this.regeln.wiederkehrBasis + this.stufe * this.regeln.wiederkehrJeStufe) * (1 - this.todeszeit); falle(this); this.not = false; this.rausch = null; this.sturm = null; this.verwandelt = null; veteranLeer(this); achtLeer(this); leer10(this); this.talent.leer(); this.holtAus = 0; this.weg = []; this.rechne(); this.lp = 0; this.spiel.melde('heldtot', this); }
  }
  /** Unter 30 % Leben: einmal warnen und, wenn gewünscht, selbst einen Trank nehmen. */
  pruefeNot() { const tief = this.lp < this.maxLp * this.regeln.notAb; if (!tief) { if (this.lp > this.maxLp * 0.5) this.not = false; return; } if (this.autotrank && this.trinke()) return; if (!this.not) { this.not = true; this.spiel.melde('not', this); } }
  /** Wer es so einstellt, trinkt auch bei leerem Mana. Der letzte Trank bleibt für die Not. */
  pruefeMana(dt) {
    this.durst = this.mana < this.maxMana * this.regeln.manaNot && this.gelernt.some((n, i) => n && this.abkling[i] <= 0 && this.faehigkeit(i).mana > this.mana) ? (this.durst ?? 0) + dt : 0;
    if (this.durst > 1.5 && this.traenke > 1 && this.spiel.zustand === 'welle') { this.durst = 0; this.trinke(); }
  }
  /** Mit dem Ankh steht er an Ort und Stelle auf und ist kurz unverwundbar, sonst kehrt er zu seinem Posten zurück. */
  kehreZurueck() { const e = this.erweckt; this.tot = 0; this.lp = this.maxLp * (e?.lp ?? 1); this.mana = this.maxMana * (e?.mana ?? 1); this.schutzBis = this.spiel.zeit + (e?.schutz ?? this.regeln.wiederkehrSchutz); if (!e) { this.x = this.posten.x; this.y = this.posten.y; } this.erweckt = null; this.spiel.melde('heldda', this); }

  // ---------- Bewegung ----------
  /** Schickt den Helden zu einer Kachel. Um Mauern läuft er herum, eingemauert klettert er darüber. */
  geheZu(x, y) {
    const f = this.spiel.feld; if (!this.lebt || !f.innen(x, y)) return false;
    this.posten = { x: x + 0.5, y: y + 0.5 }; this.weg = this.pfad(x, y); this.gelaufen = 0; this.ruhe = 0; this.holtAus = 0; this.ziel = null; this.heim = null; this.befehl.gelaufen(); return true;
  }

  pfad(x, y) {
    const f = this.spiel.feld, ziel = f.i(x, y), von = f.i(Math.floor(this.x), Math.floor(this.y)), fluss = f.flussfeld(f.heldenzu?.() ?? f.zu, ziel), liste = [];
    if (von !== ziel && isFinite(fluss.weite[von])) for (let k = fluss.naechste[von]; k >= 0; k = fluss.naechste[k]) { liste.push({ x: k % f.b + 0.5, y: Math.floor(k / f.b) + 0.5 }); if (k === ziel) break; }
    return liste.length ? liste : [{ x: x + 0.5, y: y + 0.5 }];
  }

  laufe(p, dt) { const dx = p.x - this.x, dy = p.y - this.y, l = Math.hypot(dx, dy), w = this.lauf * dt; if (l > 0.01) this.winkel = Math.atan2(dy, dx); this.gelaufen += Math.min(l, w); this.geritten += Math.min(l, w); if (l <= w) { this.x = p.x; this.y = p.y; return true; } this.x += dx / l * w; this.y += dy / l * w; return false; }

  // ---------- Takt ----------
  schritt(dt) {
    if (!this.lebt) { if ((this.tot -= dt) <= 0) this.kehreZurueck(); return; }
    this.heile(this.lpReg * dt); this.fuelleMana((this.manaReg + (this.spiel.zustand === 'bauen' ? this.maxMana / this.regeln.manaRuhe : 0)) * dt); if (this.autotrank === 2) this.pruefeMana(dt); this.treffer = Math.max(0, this.treffer - dt);
    this.laufeKraftUhr(dt);
    for (let i = 0; i < this.abkling.length; i++) this.abkling[i] = Math.max(0, this.abkling[i] - dt);
    if (this.rausch?.daten.gehtMit && this.weg.length && (this.rausch.gegangen ?? 0) < this.rausch.daten.gehtMit) this.rausch.gegangen = (this.rausch.gegangen ?? 0) + dt; else if (this.rausch && (this.rausch.rest -= dt) <= 0) { this.rausch = null; this.rechne(); }
    if (this.spiel.grenzland?.faehrt(this)) return; this.warte = Math.max(-dt, this.warte - dt); this.umgebung(dt); this.talent.schritt(dt); if (this.verwandelt) variantTakt(this, dt); if (this.heim || this.nachhall?.length) veteranTakt(this); if (kunstTakt(this, dt) && !this.weg.length) return;
    if (this.weg.length) { if (this.wanderheilung) this.heile(this.maxLp * this.wanderheilung * dt); if (this.laufe(this.weg[0], dt)) { this.weg.shift(); if (!this.weg.length) landung(this); } return; }
    const allein = this.allein; if (this.auto || allein) for (let i = 0; i < this.gelernt.length; i++) if (this.gelernt[i] && (allein ? !this.hindernis(i) && !(i === 3 && this.spart && !bossDa(this.spiel)) && lohntZauber(this, i) && !reserviert(this, i) : i !== 3 && !this.hindernis(i) && klug8(this, i) && klug10(this, i))) { if (this.wirke(i).ok && allein) reserviere(this, i); }
    if ((this.auto || allein) && this.kraefte.length && this.spiel.gegner.aktiv.length && (this.kraftBlick = (this.kraftBlick ?? 0) - dt) <= 0) { this.kraftBlick = 0.3; const k = this.kraefte.find((q) => !this.kraftHindernis(q) && lohnt(this, q.k)); if (k) this.wirkeKraft(k); }
    if (this.eilt && this.wanderheilung) this.heile(this.maxLp * this.wanderheilung * dt); this.eilt = false; this.kaempfe(dt);
  }

  /** Was die Ausrüstung ringsum bewirkt: Glutmantel, Bremsaura, Feuerspur. */
  umgebung(dt) {
    const s = this.spiel; if (this.eilt) this.ruhe = Math.max(0, this.ruhe - dt * 2); else if (!this.weg.length) this.ruhe += dt; if (this.standheilung && this.ruhe >= 2) this.heile(this.standheilung * dt); takt(this, dt);
    if (this.spur && (this.weg.length || this.eilt) && s.gegner.aktiv.length && (this.spurUhr -= dt) <= 0) { this.spurUhr = 0.35; s.zonen.push({ x: this.x, y: this.y, r: 0.75, rest: this.spur.dauer, uhr: 0, schaden: this.spur.schaden * (1 + this.feuerkraft), farbe: this.spur.dornen ? '#8ad05a' : this.spur.bremse ? '#9ae4ff' : '#ff7a2e', spur: true, feuer: !this.spur.bremse && !this.spur.dornen, bremse: this.spur.bremse, held: this }); }
    if (!(this.glut || this.bremsaura) || (this.naheUhr -= dt) > 0) return; this.naheUhr = 0.5;
    if (this.bremsaura) for (const g of s.umkreis(this.x, this.y, 1.6)) if (!g.daten.immun) s.bremse(g, 1 - this.bremsaura, 0.7);
    if (this.glut) for (const g of s.umkreis(this.x, this.y, this.glut.radius)) { this.entzuende(g); this.kette.abgeleitet(g, this.glut.schaden * (1 + this.feuerkraft) * 0.5); }
  }
  /** Kurzer Antrieb: mehr Angriffstempo für eine Zeit, je Quelle einzeln, auf Wunsch mehrfach. */
  schwinge(quelle, wert, dauer, max = 1) { const b = this.buffs[quelle], zeit = this.spiel.zeit; this.buffs[quelle] = { wert, bis: zeit + dauer, n: b && b.bis > zeit ? Math.min(max, b.n + 1) : 1 }; }
  get schwung() { let n = this.blutTempo ? this.blutTempo * (1 - this.lp / this.maxLp) : 0; for (const k in this.buffs) { const b = this.buffs[k]; if (b.bis > this.spiel.zeit) n += b.wert * b.n; } return n; }
  /** Was der Held selbst besiegt hat. */
  besiegt(g) { this.talent.ereignis('tod', g); if (this.stumm) { for (const e of this.effekte) TOD[e.art]?.(this, g, e); return; } if (this.splitterTod && this.kette.wuerfle('splitterTod', this.splitterTod)) this.splitter++; if (this.steinTod && this.kette.wuerfle('steinTod', this.steinTod)) this.spiel.steine.finde({ x: g.x, y: g.y }); if (this.goldTod) this.spiel.gold += this.goldTod; for (const e of this.effekte) TOD[e.art]?.(this, g, e); }
  /** Drei Teile des Glut-Sets: Was brennt, explodiert beim Tod. */
  entzuende(g) { if (this.zuendet) g.brand = Math.max(g.brand ?? 0, this.zuendet); }

  /** Nahkämpfer erreichen Flieger erst mit einer Kugel. */
  erreicht(g) { return this.spiel.zielbar(g) && (!g.daten.flug || this.luft); }
  inReichweite(g, zugabe = 0) { return Math.hypot(g.x - this.x, g.y - this.y) <= this.reichweite + (this.werk2?.weite ? erstweite(this) : 0) + (this.spiel.heldenbau?.gibt(this, 'weite') ?? 0) + g.daten.gross * 0.5 + zugabe; }

  kaempfe(dt) {
    if (this.daten.reitet && this.befehl.art !== 'halten' && !this.befehl.gemeint && reite(this, dt)) return;
    const frei = (g) => g && this.erreicht(g) && this.spiel.gegner.aktiv.includes(g), b = this.befehl;
    if (!frei(this.ziel) || (b.gemeint && b.gemeint !== this.ziel) || !b.bleibt(this.ziel)) { this.ziel = b.suche(); this.holtAus = 0; }
    // Fernkämpfer nehmen beim Verfolgen lieber jemanden, der schon in Reichweite ist.
    else if (this.daten.geschoss && !b.gemeint && this.holtAus <= 0 && !this.inReichweite(this.ziel, 0.2)) this.ziel = b.suche() ?? this.ziel;
    else if (this.verwandelt?.flieger && !this.ziel.daten.flug && !b.gemeint && this.holtAus <= 0) this.ziel = b.suche() ?? this.ziel; // Flieger zuerst
    const g = this.ziel;
    if (!g) { b.ohneZiel(dt); return; } b.leer = 0;
    if (!this.inReichweite(g, this.holtAus > 0 ? 0.6 : 0)) { this.holtAus = 0; b.folge(g, dt); return; }
    if (this.gelaufen >= 2) { landung(this); this.gelaufen = 0; }
    this.winkel = Math.atan2(g.y - this.y, g.x - this.x);
    // Erst ausholen, dann trifft der Schlag. Beides wird mit dem Tempo kürzer. Bei hohem Tempo auch mehrmals je Takt.
    if (this.holtAus > 0) { this.holtAus -= dt; if (this.holtAus <= 0) { this.holtAus = 0; this.schlage(g); } return; }
    for (let n = 0; this.warte <= 0 && n < 4; n++) { this.warte += this.intervall / (1 + this.schwung); this.spiel.melde('ausholen', this); if (this.ausholzeit > dt) { this.holtAus = this.ausholzeit; return; } if (g.weg) return; this.schlage(g); }
  }

  schlage(g) {
    if (this.werk2) vorSchlag(this); this.schlaege++; if (this.verwandelt) schlagVariante(this, g);
    if (!this.daten.geschoss) { this.spiel.melde('hieb', { x: g.x, y: g.y, von: this }); this.kette.treffe(g, { menge: this.hieb }); return; }
    const wirf = (ziel, anteil, echt) => { const last = heldenschuss(this.spiel, this, ziel, anteil); ziel.naht += last; this.spiel.schuesse.hole({ schlicht: null, last, turm: null, held: this, anteil, kannAusloesen: echt, art: `held-${this.id}`, gegner: ziel, nr: ziel.nr, x: this.x, y: this.y, zx: ziel.x, zy: ziel.y, winkel: this.winkel, tempo: this.daten.geschoss }); };
    wirf(g, 1, true); this.spiel.melde('heldschuss', this);
    for (const e of this.effekte) if (e.art === 'mehrschuss') this.spiel.gegner.aktiv.filter((n) => n !== g && this.spiel.zielbar(n) && this.inReichweite(n, 0.3)).sort((a, b) => verloren(this.spiel, a) - verloren(this.spiel, b) || a.rest - b.rest).slice(0, e.ziele).forEach((n) => wirf(n, e.anteil, false));
    if (this.verwandelt) wurfVariante(this, g, wirf);
  }

  // ---------- Inventar ----------
  /** Alle belegten Stellen, erst angelegt, dann Lager. */
  stellen() { return ['tasche', 'lager'].flatMap((ort) => this[ort].map((id, i) => ({ id, ort, i }))).filter((p) => p.id); }
  /** Plätze, auf die ein Teil passt. */
  plaetzeFuer(code) { const d = this.ding(code); return this.plaetze.map((p, i) => (passt(d, p) ? i : -1)).filter((i) => i >= 0); }
  freierPlatz(code) { return this.plaetzeFuer(code).find((i) => !this.tasche[i]) ?? -1; }
  /** Legt etwas ab: auf einen freien Ausrüstungsplatz, sonst ins Lager. Tränke und Folianten wirken sofort. */
  nimm(id) {
    const d = this.ding(id);
    if (d.sofort === 'trank') { if (this.traenke >= this.spiel.daten.gegenstaende.trankMax) return false; this.traenke++; return true; }
    if (d.sofort === 'foliant') { this.lies(d.foliant); return true; }
    const i = this.freierPlatz(id); if (i >= 0) { this.tasche[i] = id; this.rechne(); return true; }
    const j = this.lager.indexOf(null); if (j < 0) return false; this.lager[j] = id; return true;
  }
  lies({ werte, stufen }) { for (const a of ATTR) this.bonus[a] += werte[a] ?? 0; this.rechne(); for (let n = 0; n < stufen && this.stufe < this.regeln.stufeMax; n++) this.steigeAuf(); this.spiel.melde('buch', this); }
  /** Verbraucht einen Folianten aus Tasche oder Lager. */
  benutze(ort, i) { const d = this.ding(this[ort][i]); if (!d?.lesbar) return false; this[ort][i] = null; this.lies(d.foliant); return true; }
  /** Lagerstellen, die eine gespeicherte Garnitur noch braucht. Sie werden nie nebenbei zerlegt. */
  fuerGarnitur() {
    const stellen = new Set(); for (const h of new Set([this, ...this.spiel.helden])) h.garnituren.forEach((plan, n) => { if (!plan || n === h.garnitur) return; const da = [...h.tasche]; for (const c of plan) { if (!c) continue; const t = da.indexOf(c); if (t >= 0) { da[t] = null; continue; } const i = this.lager.findIndex((k, q) => k === c && !stellen.has(q)); if (i >= 0) stellen.add(i); } }); return stellen;
  }
  /** Räumt das Lager auf: nach Platz, Güte oder Seltenheit. Leere Stellen stehen am Ende. */
  sortiere(nach = 'platz') {
    const g = this.spiel.daten.gegenstaende, arten = [...new Set(this.plaetze)], stelle = (c) => { const i = arten.indexOf(this.ding(c).platz); return i < 0 ? 99 : i; }, rang = (c) => g.seltenheit[this.ding(c).seltenheit].rang, regel = { platz: (a, b) => stelle(a) - stelle(b), guete: () => 0, seltenheit: (a, b) => rang(b) - rang(a) }[nach];
    const l = this.lager.filter(Boolean).sort((a, b) => regel(a, b) || this.guete(b) - this.guete(a) || (a < b ? -1 : 1)); this.lager = [...l, ...Array(this.lager.length - l.length).fill(null)];
  }
  /** Bringt dieses Teil etwas? Neu, zum Helden passend und besser als das schwächste Getragene. */
  nuetzt(id) {
    const d = this.dinge[id]; if (!d.platz) return !!d.foliant; if (this.stellen().some((p) => liesCode(p.id).basis === id)) return false;
    return this.plaetzeFuer(id).some((p) => !this.tasche[p] || this.guete(this.tasche[p]) < this.guete(id));
  }
  /** Bringt dieses Teil aus dem Lager mehr als das, was der Held trägt? */
  verbessert(code) { return (besterWechsel(this, code)?.plus ?? 0) > 0.02; }
  /** Gibt ein Teil direkt an einen anderen Helden. Was der dort trug, kommt ins Lager. */
  gib(ort, i, an) {
    const code = this[ort][i], orte = code ? an.plaetzeFuer(code) : []; if (!orte.length) return { ok: false, grund: 'Das lässt sich nicht anlegen' };
    const p = besterWechsel(an, code).platz, alt = an.tasche[p], name = this.ding(code).name;
    if (ort === 'lager') an.legeAn(i, p); else { const frei = this.lager.indexOf(null); if (alt && frei < 0) return { ok: false, grund: 'Im Lager ist kein Platz' }; if (alt) this.lager[frei] = alt; this.tasche[i] = null; an.tasche[p] = code; this.rechne(); an.rechne(); }
    return { ok: true, name };
  }
  /** Wartezeiten laufen weiter, auch wenn das Teil gerade nicht angelegt ist. */
  laufeKraftUhr(dt) { for (const id in this.kraftUhr) if (this.kraftUhr[id] > 0) this.kraftUhr[id] -= dt; }
  /** Die Schmiedeteile, die der Händler vor dieser Welle führt. Nach drei Wellen war jedes einmal da. */
  schmiedeteile(welle = this.spiel.welle) { const m = this.spiel.daten.gegenstaende.meister, n = m.handel.jeWelle, r = Math.ceil(m.grund.length / n), i = welle % r; return m.grund.filter((_, k) => (k * 5 + Math.floor(k / r)) % r === i); }
  hatPlatz() { return this.tasche.includes(null) || this.lager.includes(null); }

  /** Aus der Ausrüstung ins Lager, oder aus dem Lager auf den passenden Platz. Ist der belegt, wird mit dem schwächsten Teil getauscht. */
  verschiebe(ort, i) {
    const von = this[ort][i]; if (!von) return false;
    if (ort === 'tasche') { const j = this.lager.indexOf(null); if (j < 0) return false; this.lager[j] = von; this.tasche[i] = null; this.rechne(); return true; }
    const w = besterWechsel(this, von); return !!w && this.legeAn(i, w.platz);
  }
  /** Tauscht Lagerstelle `i` mit Ausrüstungsplatz `platz`. */
  legeAn(i, platz) { if (!this.lager[i] || !passt(this.ding(this.lager[i]), this.plaetze[platz])) return false; [this.tasche[platz], this.lager[i]] = [this.lager[i], this.tasche[platz]]; this.rechne(); return true; }
  /** Grobe Güte eines Teils zum Sortieren und für die Beute: sein Goldwert samt Veredelung, mit einem Aufschlag, wenn es zur Spielweise des Helden passt. */
  guete(code) { if (!code) return -1; const d = this.ding(code), fern = !!this.daten.geschoss, wehr = d.ruestung || d.lp || d.dornen; return d.preis * (d.fluch ? 1.3 : 1) * (wehr && !d.schaden && !d.effekte?.length ? (fern ? 0.8 : 1.1) : 1) * (d.fuer?.length < 20 ? (d.fuer.includes(this.id) ? 1.12 : 0.9) : 1) + (d.veredelt?.zusatz ? 12 : 0); }
  /** Füllt leere Plätze und tauscht klar Schwächeres. Teile eines wirkenden Sets bleiben. Liefert die Zahl der Änderungen. */
  legeBestesAn() { return verteile([this]).length; }
  /** Zwei Garnituren, etwa für Wellen und Bosse. Gewechselt wird nur zwischen den Wellen. */
  wechsleGarnitur(nr) {
    if (this.spiel.zustand === 'welle') return { ok: false, grund: 'Wechseln geht nur zwischen den Wellen' }; if (nr === this.garnitur) return { ok: true };
    this.garnituren[this.garnitur] = [...this.tasche]; this.garnitur = nr; const plan = this.garnituren[nr];
    if (plan) plan.forEach((c, p) => { if (!c || this.tasche[p] === c) return; const i = this.lager.indexOf(c); if (i >= 0) this.legeAn(i, p); }); this.rechne(); return { ok: true, neu: !plan };
  }

  /** Was der Händler vor dieser Welle dabeihat: vier Teile, zwei davon passend zum Helden. Hängt nur an Welle und Held. */
  angebot() {
    const s = this.spiel, g = s.daten.gegenstaende, n = s.welle + 1, frei = ['gewoehnlich', 'ungewoehnlich', 'selten', 'episch'].filter((r) => (g.funde.waveTierUnlocks[g.seltenheit[r].katalog] ?? 1) <= n + 2), l = Object.keys(this.dinge).filter((k) => this.dinge[k].fuer && !this.dinge[k].meister && frei.includes(this.dinge[k].seltenheit)), aus = [];
    for (let i = 0; i < 4 && l.length; i++) { const t = i < 2 ? l.filter((k) => this.dinge[k].fuer.includes(this.id)) : l, topf = t.length ? t : l, k = topf[s.endlos.wurf(n, 11 + i) % topf.length]; aus.push(k); l.splice(l.indexOf(k), 1); } return aus;
  }
  /** Füllt den Gürtel zum Ladenpreis auf, so weit das Gold reicht. Läuft still, damit es im Kampf nicht dauernd klingelt. Liefert, wie viele dazukamen. */
  fuelleGurt() {
    const frei = this.spiel.daten.gegenstaende.trankMax - this.traenke, preis = frei > 0 ? this.preis('trank') : 0; if (frei <= 0 || this.spiel.gold < preis) return 0;
    const n = Math.min(frei, Math.floor(this.spiel.gold / preis)); this.spiel.gold -= n * preis; this.gekauft.trank = (this.gekauft.trank ?? 0) + n; this.traenke += n; return n;
  }
  preis(id) { const d = this.ding(id); return Math.round(d.preis * (d.teurer ?? 1) ** (this.gekauft[id] ?? 0)); }
  kaufe(id) {
    const p = this.preis(id); if (this.spiel.gold < p) return { ok: false, grund: 'Dafür fehlt noch Gold' };
    if (!this.nimm(id)) return { ok: false, grund: 'Kein Platz mehr' };
    this.spiel.gold -= p; this.gekauft[id] = (this.gekauft[id] ?? 0) + 1; this.spiel.melde('kauf', { id }); return { ok: true };
  }
  wertVon(id) { return Math.floor(this.ding(id).preis * this.spiel.daten.gegenstaende.verkauf); }
  verkaufe(ort, i) { const id = this[ort][i]; if (!id || liesCode(id).schloss) return 0; this.werk.gibRunen(id); const g = this.wertVon(id); this[ort][i] = null; this.spiel.gold += g; this.rechne(); this.spiel.melde('kauf', { id }); return g; }

  /** Sucht die Zutaten eines Rezepts in Tasche und Lager. */
  zutaten(rezept) {
    const plaetze = this.stellen().filter((p) => !liesCode(p.id).schloss).sort((a, b) => a.id.length - b.id.length), da = [];
    for (const z of rezept.aus) { const k = plaetze.findIndex((p) => liesCode(p.id).basis === z); if (k >= 0) da.push(plaetze.splice(k, 1)[0]); }
    return da;
  }
  /** Eine Rezeptrolle ersetzt das Gold für einmal Schmieden. */
  schmiedepreis(rezept) { return this.rollen ? 0 : rezept.gold; }
  schmiede(rezept) {
    if (esseAb(this.spiel, rezept.wird)) return { ok: false, grund: 'Die Esse ist noch nicht heiß genug' };
    const da = this.zutaten(rezept); if (da.length < rezept.aus.length) return { ok: false, grund: 'Dir fehlen Zutaten' };
    if (this.spiel.gold < this.schmiedepreis(rezept)) return { ok: false, grund: 'Dafür fehlt noch Gold' };
    this.spiel.gold -= this.schmiedepreis(rezept); if (this.rollen) this.rollen--; for (const p of da) { this.werk.gibRunen(p.id); this[p.ort][p.i] = null; } this.rechne(); this.nimm(rezept.wird); this.spiel.melde('geschmiedet', { id: rezept.wird }); return { ok: true };
  }

  sichere() { const uhr = Object.fromEntries(Object.entries(this.kraftUhr).filter(([, n]) => n > 0.5).map(([k, n]) => [k, Math.ceil(n)])); const { id, stufe, ep, punkte, gipfel, vollendet, bonus, gelernt, auto, autotrank, tasche, lager, traenke, rollen, gekauft, posten, splitter, runen, garnituren, garnitur, meister, gerettet, lichtAb, seelen, fremd, gedenk, spart } = this; return { id, ...(spart ? { spart } : {}), stufe, ep, punkte, ...this.talent.sichere(), ...this.veteran.sichere(), ...(gipfel || Object.keys(vollendet).length ? { gipfel, vollendet } : {}), ...(fremd.length ? { fremd } : {}), bonus, gelernt: gelernt.slice(0, EIGENE_ZAHL), auto, autotrank, tasche, ...(this === this.spiel.haupt ? { lager, traenke, rollen, gekauft, splitter, runen, ...(this.kiste.length ? { kiste: this.kiste.filter(Boolean) } : {}), ...(gedenk.n || gedenk.funde || gedenk.gekauft ? { gedenk } : {}) } : {}), posten, ...this.befehl.sichere(), garnituren, garnitur, meister, gerettet, lichtAb, seelen, ...(Object.keys(uhr).length ? { kraftUhr: uhr } : {}), ...(this.stil === 'ausgewogen' ? {} : { stil: this.stil }) }; }
  /** Kennung eines Gegenstands, auch aus Spielständen vor dem Katalog. */
  kenne(id) { return id && this.ding(id) ? id : this.spiel.daten.gegenstaende.ersatz[id] ?? null; }
  /** Alte Stände kannten sechs gleiche Plätze. Jedes Teil sucht sich seinen Platz, der Rest kommt ins Lager. */
  lade(d) {
    const leer = { tasche: this.tasche, gelernt: this.gelernt.slice(0, EIGENE_ZAHL) }; const alle = this.lager; const { auftrag, streife, kiste, neu, talente, talentzurueck, eigenheit, veteran, ...rein } = structuredClone(d); if (Array.isArray(kiste)) this.kiste = kiste.map((c) => this.kenne(c)).filter(Boolean); Object.assign(this, rein); this.kraftUhr = Object.fromEntries(Object.entries(d.kraftUhr ?? {}).filter(([, n]) => n > 0 && n < 999)); if (!STILE[this.stil]) this.stil = 'ausgewogen'; this.vollendet = Object.fromEntries(Object.entries(d.vollendet ?? {}).filter(([k, n]) => this.spiel.daten.helden.vollendung[k] && n > 0)); this.gedenk = { ...neueSteine(), ...this.gedenk }; this.fremd = (d.fremd ?? []).filter((id) => lehrer(this.spiel.daten, id)).slice(0, FREMD_MAX); this.gelernt = leer.gelernt.map((_, i) => d.gelernt[i] ?? 0); this.veteran.lade(veteran); this.talent.lade(talente, talentzurueck, eigenheit); this.tasche = leer.tasche; this.lager = alle; const rest = [];
    d.tasche.forEach((c, i) => { const id = this.kenne(c); if (!id) return; if (d.tasche.length === this.plaetze.length && passt(this.ding(id), this.plaetze[i])) this.tasche[i] = id; else rest.push(id); }); d.lager?.forEach((c, i) => { const id = this.kenne(c); if (id) this.lager[i] = id; }); this.rechne(); for (const id of rest) if (!this.nimm(id)) this.kiste.push(id);
    this.spart = !!d.spart; this.befehl.lade({ auftrag, streife }); this.x = d.posten.x; this.y = d.posten.y; this.rechne(); this.lp = this.maxLp; this.mana = this.maxMana;
  }
}
for (const k of GEMEINSAM) Object.defineProperty(Held.prototype, k, { get() { return this.gemein[k]; }, set(v) { this.gemein[k] = v; } });
