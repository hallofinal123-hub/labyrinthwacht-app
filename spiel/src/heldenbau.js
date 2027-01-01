// Heldenbauten: je Held zwei Gebäude, von denen eines pro Partie stehen darf. Ohne Grafik.
// Dazu kommen ab Rang IV des eigenen Baus Ahnenbauten: Gebäude anderer Helden, jedes mit eigener Uhr (`ahnen`).
// Ein Gebäude hat eine eigene Grundwirkung (`takt`) und eine Zusammenarbeit mit seinem Helden (`bei` Ereignis).
// Alles, was ein Gebäude austeilt, geht direkt über `Spiel.schade` und löst deshalb nie weitere Treffereffekte aus.
import { bevor } from './kuenste8.js';
import { bahnpunkte } from './kunstziel.js';
import { mehr } from './kunsthilfe.js';
import { ladeAuf } from './kuenste9.js';
import { BAU10 } from './heldenbau10.js';
import { VOLL, gabenschritt, mitwachsend, pruefeGaben, waechst } from './heldengaben.js';

const weite = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const RANG = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
/** Was auch Ahnenbauten bemerken. Alles andere gehört zu den Fähigkeiten des eigenen Helden. */
const FUER_ALLE = new Set(['tod', 'turmangriff', 'turmtreffer', 'angegriffen']);
/** Mittleres Leben derer, die gerade auf der Karte sind. Daran misst sich, wer als dick gilt. */
const mittlereslp = (s) => { let n = 0, sum = 0; for (const g of s.gegner.aktiv) if (!g.weg && !g.daten.leben) { n++; sum += g.maxLp; } return n ? sum / n : Infinity; };

/** Prüft beim Start, dass jeder Eintrag zu einem Helden gehört und eine Wirkung hat. */
export function pruefeHeldenbauten({ bauten, regeln }, helden) {
  pruefeGaben({ bauten, regeln });
  for (const [id, b] of Object.entries(bauten)) { if (!helden[b.held]) throw new Error(`Heldenbau ${id}: Den Helden „${b.held}“ gibt es nicht`); if (!WIRKT[id]) throw new Error(`Heldenbau ${id}: Es fehlt die Wirkung`); }
  for (const h of Object.keys(helden)) if (Object.values(bauten).filter((b) => b.held === h).length !== 2) throw new Error(`Held ${h} braucht genau zwei Heldenbauten`);
}

export class Heldenbau {
  constructor(spiel, ahne = false) { this.spiel = spiel; this.ahne = ahne; this.ahnen = []; this.turm = null; this.fest = null; this.laedt = false; this.leere(); }
  get alle() { return this.spiel.daten.heldenbauten.bauten; }
  get regeln() { return this.spiel.daten.heldenbauten.regeln; }
  get stufen() { return this.regeln.raenge; }
  /** Der eigene Bau und alle Ahnenbauten, die gerade stehen. */
  get stehende() { return this.turm ? [this, ...this.ahnen] : this.ahnen; }
  mitArt(art) { return this.stehende.find((b) => b.turm.art === art) ?? null; }
  von(t) { return this.stehende.find((b) => b.turm === t) ?? null; }
  eigen(art) { return this.alle[art].held === this.spiel.haupt?.id; }
  setze(t) { if (this.eigen(t.art)) { this.turm = t; return; } const b = new Heldenbau(this.spiel, true); b.turm = t; this.ahnen.push(b); }
  entferne(t) { if (this.turm === t) this.turm = null; else this.ahnen = this.ahnen.filter((b) => b.turm !== t); }
  /** Was ein Rang kostet. Ahnenbauten sind teurer. */
  preis(art, stufe) { const r = this.stufen[stufe], a = this.regeln.ahnen; return !r || this.eigen(art) ? r : stufe ? { ...r, gold: Math.round(r.gold * a.preis / 5) * 5 } : { ...r, gold: a.bau, holz: a.holz }; }
  /** So viele Ahnenbauten erlaubt der Rang des eigenen Baus. */
  get ahnenplaetze() { return this.turm ? this.regeln.ahnen.ab.filter((n) => this.turm.stufe >= n).length : 0; }
  ahnenHindernis(art) {
    const s = this.spiel, b = this.alle[art], ab = this.regeln.ahnen.ab, frei = this.ahnenplaetze, da = this.ahnen.find((q) => q.turm.daten.held === b.held); if (!s.haupt) return 'Dieser Bau gehört zu einem anderen Helden';
    if (da) return da.turm.art === art ? `${b.name} steht schon` : 'Von diesem Ahnen steht schon ein Bau'; if (this.laedt) return null;
    if (!frei) return `Gehört einem anderen Helden. Bauten der anderen Helden gibt es ab Rang ${RANG[ab[0]]} deines Heldenbaus`;
    if (this.ahnen.length >= frei) return ab[frei] ? `Der nächste Ahnenplatz kommt mit Rang ${RANG[ab[frei]]} deines Heldenbaus` : `Alle ${ab.length} Ahnenplätze sind besetzt`; return s.zustand !== 'bauen' ? 'Heldenbauten stellst du zwischen zwei Wellen auf' : null;
  }
  /** Die beiden Gebäude des gewählten Helden. */
  get auswahl() { const h = this.spiel.haupt; return h ? Object.keys(this.alle).filter((k) => this.alle[k].held === h.id) : []; }
  /** Erste Welle mit einem Boss. Erst wenn sie ganz besiegt ist, darf gebaut werden. */
  get abWelle() { const d = this.spiel.daten; return d.wellen.wellen.findIndex((w) => w.some((g) => d.gegner[g.art].leben)) + 1; }
  get frei() { return this.spiel.abgeschlossen >= this.abWelle; }

  /** Warum dieser Bau gerade nicht geht, sonst null. */
  hindernis(art) {
    const s = this.spiel; if (!this.eigen(art)) return this.ahnenHindernis(art);
    if (!this.frei) return `Erst nach Welle ${this.abWelle}, wenn der erste Boss besiegt ist`;
    if (this.fest && this.fest !== art) return `Für diese Partie steht ${this.alle[this.fest].name} fest`;
    if (this.turm) return 'Dein Heldenbau steht schon'; if (s.zustand !== 'bauen') return 'Heldenbauten stellst du zwischen zwei Wellen auf'; return null;
  }
  /** Warum der nächste Rang noch nicht geht, sonst null. */
  sperre(t) { const r = this.stufen[t.stufe + 1]; return !r ? 'Höchster Rang' : this.spiel.abgeschlossen < r.welle ? `Rang ${RANG[t.stufe + 1]} ab Welle ${r.welle}` : !this.eigen(t.art) && !((this.turm?.stufe ?? 0) > t.stufe + 1) ? (r === this.stufen.at(-1) ? 'Höchster Rang für Ahnen' : `Erst eigener Bau Rang ${RANG[t.stufe + 2]}`) : null; }

  leere() { this.warte = 0; this.uhr = 0; this.ladung = 0; this.pause = -1; this.ziel = null; this.zielNr = 0; this.waechter = null; this.toene = []; this.durch = new Map(); this.schnell = false; this.schnellBis = -1; this.spaeter = []; this.gabenuhr = 4; this.nachhall = 0; }
  /** Zu Beginn einer Welle steht die Wahl fest. Ladungen gelten nur innerhalb des Kampfs. */
  beginne(ausDerRuhe) { for (const b of this.ahnen) b.beginne(ausDerRuhe); if (this.turm) this.fest = this.turm.art; if (ausDerRuhe) { this.leere(); if (this.turm) this.warte = (this.w('abkling') || 0) * 0.4; } }

  /** Wert für den aktuellen Rang. */
  w(k) {
    const t = this.turm, v = t.daten.werte[k] ?? t.daten[k], liste = Array.isArray(v), n = liste ? v[Math.min(t.stufe, VOLL)] : v, m = this.spiel.haupt?.veteran?.bauwert(t.art, k, n) ?? n;
    return !liste || t.stufe <= VOLL ? m : waechst(this.regeln, k, m, t.stufe) * (mitwachsend(k) ? this.spiel.endlos.heldenkraft : 1); // erst das Bündnis des Veteranen, dann der Rang
  }
  /** Womit die eigene Kraft ab Rang V rechnet. */
  get gabenkraft() { return this.regeln.gabenkraft[this.turm.stufe] * this.spiel.endlos.heldenkraft; }
  get r() { return this.w('reichweite'); }
  /** Der Held ist da und nah genug für die Zusammenarbeit. */
  get heldNah() { const h = this.spiel.haupt; return !!h?.lebt && (weite(h, this.turm) <= this.r || h.veteran.ueberall(this.turm.art)); }
  nah(p, r = this.r) { return weite(p, this.turm) <= r; }
  gueltig(g) { return this.spiel.zielbar(g) && (this.turm.daten.luft || !g.daten.flug) && !(g.daten.immun && this.turm.daten.angriff === 'magie'); }
  ziele(ort = this.turm, r = this.r) { return this.spiel.gegner.aktiv.filter((g) => this.gueltig(g) && weite(g, ort) <= r); }
  vorderster(liste = this.ziele()) { return liste.reduce((a, g) => (!a || g.rest < a.rest ? g : a), null); }
  staerkster(liste = this.ziele()) { return liste.reduce((a, g) => (!a || g.lp > a.lp ? g : a), null); }
  dicht(r, liste = this.ziele()) { let best = null, n = 0; for (const g of liste) { const k = liste.reduce((q, m) => q + (weite(g, m) <= r), 0); if (k > n) { n = k; best = g; } } return best; }
  triff(g, menge, typ = this.turm.daten.angriff) { const s = this.spiel; s.urheber = this.turm; const n = s.schade(g, menge * s.forschungskraft, typ); this.turm.summe += n; return n; }
  /** Höchstens einmal je `sek`. */
  darf(sek) { if (this.pause > this.spiel.zeit) return false; this.pause = this.spiel.zeit + sek; return true; }
  /** Meldung für Bild und Ton. form: impuls, strahl, flaeche, warnung, wurf oder bund (Zusammenarbeit). */
  zeige(form, ziele = [], extra = {}) {
    const t = this.turm; t.rueck = 1; if (ziele[0]) t.winkel = Math.atan2(ziele[0].y - t.y, ziele[0].x - t.x);
    this.spiel.melde(form === 'bund' ? 'heldenbund' : 'heldenbau', { bau: t.art, form, x: t.x, y: t.y, r: this.r, farbe: t.daten.farbe, klang: t.daten.klang, ziele: ziele.map((g) => ({ x: g.x, y: g.y, flug: !!g.daten?.flug })), ...extra });
  }
  /** Das nächstgelegene Stück des aktuellen Wegs. Bei Gleichstand das frühere, damit die Wahl eindeutig bleibt. */
  wegstueck() {
    const f = this.spiel.feld, t = this.turm; if (this.wegZu === f.fluss && this.wegVon === t) return this.stelle; this.wegZu = f.fluss; this.wegVon = t; this.stelle = null; let nah = this.r;
    for (const [x, y] of f.wegfelder()) { const d = Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y); if (d < nah - 1e-6) { nah = d; this.stelle = { x: x + 0.5, y: y + 0.5 }; } } return this.stelle;
  }
  /** Bodengegner auf dem Wegstück. */
  darauf() { const p = this.wegstueck(); return p ? this.spiel.gegner.aktiv.filter((g) => !g.weg && !(g.liegt > 0) && !g.daten.flug && weite(g, p) <= 0.55) : []; }

  /** Was Runas, Volkas und Arics Gebäude ihrem Helden gerade geben: Zuschlag auf Schaden oder weiterer Wurf. */
  gibt(h, was) { const t = this.turm; if (!t || h !== this.spiel.haupt) return 0; if (was === 'schaden') return t.art === 'kugelgiesserei' && this.heldNah ? this.w('mehr') : t.art === 'trophaeenhalle' && this.trophaeenWelle === this.spiel.welle ? this.trophaeen * this.w('je') : 0; return was === 'weite' && t.art === 'wurfplatz' && this.heldNah ? this.w('weit') : 0; }

  schritt(dt) { for (const b of this.stehende) b.laufe(dt); }
  laufe(dt) {
    const t = this.turm; t.rueck = Math.max(0, t.rueck - dt * 2.2); if (this.spiel.zustand !== 'welle') return;
    this.warte -= dt; WIRKT[t.art].immer?.(this, dt); if (this.warte <= 0 && WIRKT[t.art].takt?.(this) !== false) this.warte = this.w('abkling'); gabenschritt(this, dt);
  }
  /** Echte Ereignisse aus der Simulation: faehigkeit, heldwirkung, heldtreffer, angegriffen, tod, turmangriff, turmtreffer. */
  ereignis(art, e) { if (this.spiel.zustand === 'welle') for (const b of this.stehende) if (!b.ahne || FUER_ALLE.has(art)) WIRKT[b.turm.art].bei?.[art]?.(b, e); }
  /** Der Spähturm lässt Türme in seiner Nähe weiter schießen, nach Ilkas Späherblick noch weiter. */
  weitblick(t) { const q = this.stehende.find((b) => b.turm.art === 'spaehturm'), b = q?.turm; return q && weite(b, t) <= q.r ? q.w('weite') + (q.schnellBis > this.spiel.zeit ? q.w('mehrweite') : 0) : 0; }
  /** Der Werkhof macht Türme in seiner Nähe stärker, doppelt, solange Hilda dabei ist. */
  zuarbeit(t) { const q = this.stehende.find((b) => b.turm.art === 'werkhof'), b = q?.turm; return q && t !== b && weite(b, t) <= q.r ? q.w('kraft') * (q.heldNah ? 2 : 1) : 0; }
  /** Anteil der nächsten Ladung für die Anzeige, 0 bis 1. */
  get fuellung() { const t = this.turm; if (!t || this.spiel.zustand !== 'welle') return 0; const n = this.w('noetig'); if (n) return Math.min(1, this.ladung / n); const a = this.w('abkling'); return a ? Math.min(1, Math.max(0, 1 - this.warte / a)) : 1; }
}

const ort = (g) => ({ x: g.x, y: g.y, daten: g.daten });
const zaehle = (b, n = 1) => { b.ladung += n; };
/** Der Blick auf eine Ladung, die sich aus Takt und Ereignissen füllt. */
const entlade = (b, noetig, tue) => { if (b.ladung >= noetig && tue()) b.ladung = 0; };

export const WIRKT = {
  schildwall: { takt(b) {
    const s = b.spiel, z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length) return false;
    for (const g of z) { s.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden')); } b.zeige('impuls', z);
    if (b.heldNah) { s.haupt.deckung = { anteil: b.w('schutz'), bis: s.zeit + 3 }; b.zeige('bund', [s.haupt], { schild: true }); }
  } },
  runenamboss: { takt(b) { const g = b.staerkster(); if (!g) return false; b.triff(g, b.w('schaden')); b.zeige('strahl', [g], { wucht: true }); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'spalten' || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const { x, y } = ziel, z = b.ziele(ziel, b.w('radius')).slice(0, b.w('ziele')); for (const g of z) b.triff(g, b.w('schaden') * b.w('welle')); b.zeige('bund', [b.spiel.haupt], { flaeche: { x, y, r: b.w('radius') } }); } } },
  falkenhorst: { takt(b) {
      const z = b.ziele(), flieger = z.filter((g) => g.daten.flug), g = flieger.length ? b.vorderster(flieger) : z.reduce((a, q) => (!a || q.daten.tempo > a.daten.tempo ? q : a), null); if (!g) return false;
      b.ziel = g; b.zielNr = g.nr; b.bis = b.spiel.zeit + b.w('marke'); b.triff(g, b.w('schaden') * (g.daten.flug ? b.w('flug') : 1)); b.zeige('wurf', [g], { falke: true }); },
    bei: { heldtreffer(b, { ziel, menge }) { if (ziel !== b.ziel || ziel.nr !== b.zielNr || b.bis < b.spiel.zeit) return; b.ziel = null; const { x, y, daten } = ziel; if (!ziel.weg) b.triff(ziel, Math.min(b.w('deckel'), menge * b.w('bonus')), 'held'); b.zeige('bund', [{ x, y, daten }], { falke: true }); } } },
  dornenspalier: { immer(b) {
      if (b.ladung <= 0) return; for (const g of b.darauf()) { if (b.ladung <= 0) break; if (b.durch.get(g) === g.nr) continue; b.durch.set(g, g.nr); b.ladung--; b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); const p = { x: g.x, y: g.y }; b.triff(g, b.w('schaden')); b.zeige('flaeche', [p], { r: 0.6, dornen: true }); } },
    takt(b) { if (!b.wegstueck()) return false; b.ladung = b.w('ladung'); b.durch.clear(); },
    bei: { faehigkeit(b, { f }) { if (f.art === 'hagel' && b.wegstueck() && b.darf(b.w('pause'))) { b.ladung = b.w('ladung'); b.durch.clear(); b.zeige('bund', [b.wegstueck()]); } } } },
  prismenturm: { takt(b) { const g = b.vorderster(); if (!g) return false; b.triff(g, b.w('schaden')); b.zeige('strahl', [g]); },
    bei: { faehigkeit(b, { f, ziel }) { if (f.art !== 'kette') return; const g = b.vorderster(b.ziele().filter((q) => q !== ziel)); if (!g) return; const p = { x: g.x, y: g.y, daten: g.daten }; b.triff(g, b.w('schaden') * b.w('funke')); b.zeige('bund', [p], { funke: true }); } } },
  sternwarte: { immer(b) {
      for (const e of b.spaeter) if (e.um <= b.spiel.zeit) { e.fertig = true; for (const g of b.spiel.umkreis(e.x, e.y, e.r)) if (!g.daten.flug) b.triff(g, b.w('schaden')); b.zeige('flaeche', [e], { r: e.r, stern: true }); } b.spaeter = b.spaeter.filter((e) => !e.fertig); },
    takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; const e = { x: g.x, y: g.y, r: b.w('radius'), um: b.spiel.zeit + (b.schnell ? b.w('schnell') : b.w('vorlauf')) }; b.spaeter.push(e); b.zeige(b.schnell ? 'bund' : 'warnung', [e], { r: e.r, dauer: e.um - b.spiel.zeit, warnung: true }); b.schnell = false; },
    bei: { faehigkeit(b, { f }) { if (f.art === 'nova') b.schnell = true; } } },
  sonnenbastion: { takt(b) {
    const s = b.spiel, h = s.haupt, z = b.ziele(); if (!z.length) return false; for (const g of z) b.triff(g, b.w('schaden')); b.zeige('impuls', z);
    if (b.heldNah && s.zeit >= h.schutzBis) { const weihe = s.zonen.some((q) => q.ort === 'held' && weite(q, h) <= q.r); h.deckung = { punkte: b.w('schild'), bis: s.zeit + b.w('dauer') + (weihe ? b.w('laenger') : 0) }; b.zeige('bund', [h], { schild: true }); }
  } },
  schwurgericht: { immer(b) { entlade(b, b.w('noetig'), () => { const g = b.staerkster(); if (!g) return false; const p = { x: g.x, y: g.y, daten: g.daten }; b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { saeule: true }); return true; }); },
    takt(b) { if (!b.ziele().length) return false; zaehle(b); },
    bei: { angegriffen(b, { g }) { if (b.nah(b.spiel.haupt) && !g.daten.flug) zaehle(b); }, heldwirkung(b, { e }) { if (e.art === 'feuer' && b.heldNah && b.darf(b.w('pause'))) { zaehle(b, b.w('plus')); b.zeige('bund', [b.spiel.haupt]); } } } },
  schattenloge: { takt(b) { const g = b.staerkster(b.ziele().filter((q) => q.lp < q.maxLp * b.w('schwelle'))); if (!g) return false; b.klinge(g, 'strahl'); },
    bei: { faehigkeit(b, { f, ziel }) { if (f.art === 'sprung' && ziel && b.gueltig(ziel) && b.nah(ziel) && b.darf(b.w('pause'))) { b.klinge(ziel, 'bund'); b.warte = b.w('abkling'); } } } },
  alchemistenpult: { takt(b) { const z = b.ziele(), g = b.vorderster(z.filter((q) => q.giftzeit <= 1)) ?? b.vorderster(z); if (!g) return false; b.spiel.vergifte(g, b.w('gift') * b.spiel.forschungskraft, b.w('dauer'), b.turm); b.zeige('wurf', [g], { gift: true }); },
    bei: { tod(b, { g }) { if (!(g.giftzeit > 0) || g.giftTurm || !b.nah(g) || b.pause > b.spiel.zeit) return; const n = b.ziele(g, b.w('weite')).sort((x, y) => weite(x, g) - weite(y, g))[0]; if (!n) return; b.darf(b.w('pause')); b.spiel.vergifte(n, g.gift * b.w('anteil'), b.w('dauer'), b.turm); b.zeige('bund', [n], { gift: true }); } } },
  quellkapelle: { immer(b, dt) {
      const h = b.spiel.haupt; if ((b.uhr += dt) >= b.w('alle')) { b.uhr = 0; b.ladung = Math.min(b.w('vorrat'), b.ladung + 1); }
      if (b.ladung >= 1 && b.heldNah && h.lp < h.maxLp * (1 - b.w('heilung'))) { b.ladung--; h.heile(h.maxLp * b.w('heilung')); b.zeige('bund', [h], { heil: true }); } },
    takt(b) { const g = b.vorderster(); if (!g) return false; b.triff(g, b.w('schaden')); b.zeige('strahl', [g]); },
    bei: { faehigkeit(b, { f }) { if (f.art === 'richten') b.ladung = Math.min(b.w('vorrat'), b.ladung + 1); } } },
  chor: { takt(b) {
      const s = b.spiel, segen = s.haupt?.lebt && s.haupt.rausch, frei = s.tuerme.filter((t) => t.daten.typ && b.nah(t) && !b.toene.includes(t)).sort((x, y) => s.gegner.aktiv.filter((g) => weite(g, y) < s.reichweite(y)).length - s.gegner.aktiv.filter((g) => weite(g, x) < s.reichweite(x)).length).slice(0, segen ? 2 : 1); if (!frei.length || !s.gegner.aktiv.length) return false;
      b.toene = [...b.toene.filter((t) => s.steht(t)), ...frei].slice(-4); b.zeige(segen ? 'bund' : 'impuls', frei, { ton: true }); },
    bei: { turmtreffer(b, { g, t }) { const i = b.toene.indexOf(t); if (i < 0 || g.weg) return; b.toene.splice(i, 1); const p = { x: g.x, y: g.y, daten: g.daten }; b.triff(g, b.w('schaden')); b.zeige('flaeche', [p], { r: 0.5, licht: true }); } } },
  ahnenpfahl: { takt(b) {
    const totem = b.spiel.zonen.find((z) => z.figur === 'totem' && b.nah(z)), r = totem ? b.w('weiter') : b.w('radius'), g = totem ? (b.ziele(totem, r).length ? totem : null) : b.dicht(r); if (!g) return false; const p = { x: g.x, y: g.y }; for (const q of b.ziele(p, r)) b.triff(q, b.w('schaden')); b.zeige(totem ? 'bund' : 'flaeche', [p], totem ? { flaeche: { ...p, r } } : { r, feuer: true });
  } },
  gewittertrommel: { immer(b) { const h = b.spiel.haupt; entlade(b, h?.lebt && h.rausch ? b.w('rausch') : b.w('noetig'), () => { const z = b.ziele(b.turm, b.r + 0.8).sort((x, y) => y.lp - x.lp).slice(0, b.w('ziele')); if (!z.length) return false; const p = z.map((g) => ({ x: g.x, y: g.y, daten: g.daten })); for (const g of z) b.triff(g, b.w('schaden')); b.zeige(h?.lebt && h.rausch ? 'bund' : 'strahl', p, { blitz: true }); return true; }); },
    takt(b) { if (!b.ziele(b.turm, b.r + 0.8).length) return false; zaehle(b); }, bei: { turmangriff(b, t) { if (b.nah(t)) b.ladung = Math.min(b.w('noetig'), b.ladung + 1); } } },
  fluchspiegel: { takt(b) { const g = b.staerkster(); if (!g) return false; b.spiel.brich(g, b.w('bruch'), b.w('dauer')); b.triff(g, b.w('schaden')); b.zeige('strahl', [g], { fluch: true }); if (b.schnell) { b.schnell = false; const n = b.staerkster(b.ziele().filter((q) => q !== g)); if (n) { b.spiel.brich(n, b.w('bruch') * b.w('anteil'), b.w('dauer')); b.zeige('bund', [n], { fluch: true }); } } },
    bei: { faehigkeit(b, { f }) { if (f.art === 'fluch') b.schnell = true; } } },
  aschenpforte: { immer(b) {
      const s = b.spiel, w = b.waechter; if (w && (w.weg || !w.asche)) b.waechter = null;
      const daemon = b.waechter && s.schatten.aktiv.find((q) => !q.weg && q.figur === 'daemon'); if (b.waechter) b.waechter.folgt = daemon ?? null;
      if (!b.waechter) entlade(b, b.w('noetig'), () => { if (!b.ziele().length) return false; const a = b.turm.winkel; b.waechter = s.schatten.hole({ held: null, x: b.turm.x + Math.cos(a) * 0.7, y: b.turm.y + Math.sin(a) * 0.7, rest: b.w('dauer'), schaden: b.w('schaden'), figur: 'skelett', flaeche: 0, warte: 0, winkel: a, ziel: null, asche: b.turm, folgt: null }); b.zeige('impuls', [b.waechter], { r: 0.9 }); return true; }); },
    takt(b) { if (!b.ziele().length) return false; b.ladung = Math.min(b.w('noetig'), b.ladung + 1); }, bei: { tod(b, { g }) { if (b.nah(g)) b.ladung = Math.min(b.w('noetig'), b.ladung + 1); } } },
  wurzelherz: { takt(b) { const p = b.wegstueck(); if (!p || !b.ziele(p, 1.6).length) return false; b.zone = { x: p.x, y: p.y, r: b.w('radius'), rest: b.w('dauer'), uhr: 0, schaden: b.w('schaden'), bremse: b.w('bremse'), farbe: b.turm.daten.farbe, turm: b.turm }; b.spiel.zonen.push(b.zone); b.zeige('flaeche', [p], { r: b.zone.r, wurzel: true }); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'wurzeln' || !b.zone || b.zone.rest <= 0 || b.zone.breit) return; b.zone.breit = true; b.zone.r += b.w('breiter'); b.zeige('bund', [b.zone], { flaeche: b.zone }); } } },
  hueterhain: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = { x: g.x, y: g.y }, wesen = b.spiel.schatten.aktiv.find((q) => !q.weg && q.figur === 'treant' && b.nah(q)); b.triff(g, b.w('schaden')); if (wesen && b.darf(b.w('pause'))) { for (const n of b.ziele(p, b.w('radius'))) if (n !== g) b.triff(n, b.w('schaden') * b.w('anteil')); b.zeige('bund', [p], { flaeche: { ...p, r: b.w('radius') } }); } else b.zeige('wurf', [p], { samen: true }); } },
  grabanker: { immer(b) {
    const da = new Set(b.darauf()); for (const g of da) { const m = b.durch.get(g), e = m?.nr === g.nr ? m : { nr: g.nr, zahl: 0, drin: false }; if (!e.drin) { e.drin = true; e.zahl++; b.durch.set(g, e); const p = { x: g.x, y: g.y, daten: g.daten }; if (e.zahl === 1) { b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('erster')); b.zeige('flaeche', [p], { r: 0.55, frost: true }); } if (e.zahl === 2) { b.triff(g, b.w('schaden')); b.zeige('bund', [p], { frost: true }); } } }
    for (const [g, e] of b.durch) if (g.weg || g.nr !== e.nr) b.durch.delete(g); else if (!da.has(g)) e.drin = false;
  } },
  knochenwacht: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = { x: g.x, y: g.y, daten: g.daten }; b.triff(g, b.w('schaden')); b.zeige('wurf', [p], { knochen: true }); },
    bei: { tod(b, { g }) { if (!b.nah(g)) return; const ghul = b.spiel.schatten.aktiv.find((q) => !q.weg && q.figur === 'ghul'), n = ghul && b.vorderster(b.ziele(ghul, 1.6)); if (!n || !b.darf(b.w('pause'))) return; b.naechster = { g: n, nr: n.nr }; } },
    immer(b) { const n = b.naechster; b.naechster = null; if (!n || n.g.weg || n.g.nr !== n.nr) return; const p = { x: n.g.x, y: n.g.y, daten: n.g.daten }; b.triff(n.g, b.w('hieb')); b.zeige('bund', [p], { knochen: true }); } },
  dampfkanone: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); }, bei: { mine(b, p) { if (b.nah(p) && b.darf(b.w('pause'))) b.platze(p, b.w('anteil'), 'bund'); } } },
  zahnradwerk: { takt(b) {
    const g = b.vorderster(); if (!g) return false; const z = b.ziele().sort((x, y) => x.rest - y.rest), n = b.spiel.schatten.aktiv.filter((q) => !q.weg && q.eigen === 'geschuetz' && b.nah(q)).length, p = ort(g); b.triff(g, b.w('schaden')); b.zeige('wurf', [p]);
    for (let i = 0; i < n; i++) { const q = z[(i + 1) % z.length]; if (q.weg) continue; const o = ort(q); b.triff(q, b.w('schaden') * b.w('anteil')); b.zeige('bund', [o], { klinge: true }); }
  } },
  gebetsglocke: { takt(b) { return b.laeute('impuls'); }, bei: { faehigkeit(b, { f }) { if (f.art === 'sprung' && b.heldNah && b.darf(b.w('pause'))) b.laeute('bund'); } } },
  uebungshof: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { wucht: true }); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'dreischlag' || ziel.weg || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const p = ort(ziel); b.triff(ziel, b.w('schaden') * b.w('anteil')); b.zeige('bund', [p], { klinge: true }); } } },
  klangorgel: { takt(b) { const z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); b.zeige('wurf', p); },
    bei: { heldwirkung(b, { e }) { if (e.art !== 'ohrwurm') return; const g = b.staerkster(); if (!g || !b.darf(b.w('pause'))) return; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('bund', [p], { funke: true }); } } },
  tanzboden: { takt(b) { const z = b.ziele(); if (!z.length) return false; for (const g of z) { b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden')); } b.zeige('impuls', z); },
    bei: { faehigkeit(b, { f }) { if (!['schlaf', 'tanz'].includes(f.art)) return; const z = b.ziele().filter((g) => g.betaeubt > 0); if (!z.length || !b.darf(b.w('pause'))) return; const p = z.map(ort); for (const g of z) b.triff(g, b.w('hieb')); b.zeige('bund', p, { klinge: true }); } } },
  drachenhort: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'atem') return; const g = b.dicht(b.w('radius')); if (g && b.darf(b.w('pause'))) b.platze(g, b.w('anteil'), 'bund'); } } },
  glutesse: { takt(b) { const p = b.wegstueck(); if (!p || !b.ziele(p, 1.6).length) return false; const drache = b.spiel.haupt?.lebt && b.spiel.haupt.rausch, z = { x: p.x, y: p.y, r: b.w('radius') + (drache ? b.w('breiter') : 0), rest: b.w('dauer'), uhr: 0, schaden: b.w('schaden'), bremse: b.w('bremse'), farbe: b.turm.daten.farbe, turm: b.turm }; b.spiel.zonen.push(z); b.zeige(drache ? 'bund' : 'flaeche', [p], drache ? { flaeche: z } : { r: z.r, feuer: true }); } },
  wolfsbau: { takt(b) { if (!b.ziele().length || b.woelfe >= b.w('hoechstens')) return false; b.wolf('impuls'); }, bei: { faehigkeit(b, { f }) { if (f.ruft && b.darf(b.w('pause'))) b.wolf('bund'); } } },
  hochsitz: { takt(b) { const z = b.ziele(), g = b.staerkster(z.filter((q) => q.daten.flug)) ?? b.staerkster(z); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden') * (g.daten.flug ? b.w('flug') : 1)); b.zeige('strahl', [p]); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'netz') return; const z = b.ziele().filter((g) => g.betaeubt > 0).sort((x, y) => y.lp - x.lp).slice(0, b.w('ziele')); if (!z.length || !b.darf(b.w('pause'))) return; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden') * b.w('anteil')); b.zeige('bund', p, { funke: true }); } } },
  braukessel: { takt(b) { const m = b.dicht(b.w('radius')); if (!m) return false; const p = ort(m), n = b.w('gift') * b.spiel.forschungskraft; for (const g of b.ziele(p, b.w('radius'))) b.spiel.vergifte(g, n, b.w('dauer'), b.turm); b.zeige('wurf', [p], { gift: true }); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'zone' || !f.bruch) return; const z = b.spiel.zonen.findLast((q) => q.bruch && !q.turm); if (z && b.nah(z) && b.darf(b.w('pause'))) b.platze(z, 1, 'bund', z.r); } } },
  schiessstand: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { wucht: true }); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'zielschuss') return; const g = b.staerkster(); if (!g || !b.darf(b.w('pause'))) return; const p = ort(g); b.triff(g, b.w('schaden') * b.w('anteil')); b.zeige('bund', [p], { klinge: true }); } } },
  spaehturm: { immer(b) { const s = b.spiel; for (const g of s.gegner.aktiv) if (s.verhuellt(g) && b.nah(g)) g.sichtBis = s.zeit + 0.6; }, takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p]); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'spaeherblick' || !b.darf(b.w('pause'))) return; b.schnellBis = b.spiel.zeit + b.w('dauer'); b.zeige('bund', [b.turm], { ton: true }); } } },
  steinbruch: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); }, bei: { faehigkeit(b, { f }) { if (f.art !== 'steinschlag') return; const g = b.dicht(b.w('radius')); if (g && b.darf(b.w('pause'))) b.platze(g, b.w('anteil'), 'bund'); } } },
  werkhof: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige(b.heldNah ? 'bund' : 'wurf', [p], { klinge: true }); } },
  spiegelkabinett: { takt(b) { const g = b.vorderster(); if (!g) return false; const z = b.ziele().sort((x, y) => x.rest - y.rest), n = Math.min(b.w('hoechstens'), b.spiel.schatten.aktiv.filter((q) => !q.weg && q.eigen === 'abbild' && b.nah(q)).length), p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p]);
    for (let i = 0; i < n; i++) { const q = z[(i + 1) % z.length]; if (q.weg) continue; const o = ort(q); b.triff(q, b.w('schaden') * b.w('anteil')); b.zeige('bund', [o], { funke: true }); } } },
  fechtboden: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { klinge: true }); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'doppelhieb' || ziel.weg || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const p = ort(ziel); b.triff(ziel, b.w('schaden') * b.w('anteil')); b.zeige('bund', [p], { klinge: true }); } } },
  stall: { takt(b) { return b.trample('flaeche', 1); }, bei: { faehigkeit(b, { f }) { if (f.art === 'lanzenritt' && b.ziele().length && b.darf(b.w('pause'))) b.trample('bund', b.w('anteil')); } } },
  turnierplatz: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { wucht: true }); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'anlauf' || ziel.weg || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const p = ort(ziel); b.triff(ziel, b.w('schaden') * b.w('anteil')); b.zeige('bund', [p], { klinge: true }); } } },
  puppenbuehne: { takt(b) { if (!b.ziele().length || b.woelfe >= b.w('hoechstens')) return false; b.wolf('impuls', 'marionette'); }, bei: { faehigkeit(b, { f }) { if (f.art === 'faeden' && b.darf(b.w('pause'))) b.wolf('bund', 'marionette'); } } },
  fadenspule: { takt(b) { const z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) { b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden')); } b.zeige('strahl', p); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'zusammen') return; const z = b.ziele(); if (!z.length || !b.darf(b.w('pause'))) return; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden') * b.w('anteil')); b.zeige('bund', p, { funke: true }); } } },
  schmelztiegel: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p]); },
    bei: { tod(b, { g }) { if (!b.nah(g)) return; const frosch = g.froschBis > b.spiel.zeit; b.ladung += frosch ? b.w('frosch') : 1; let n = 0; while (b.ladung >= b.w('noetig')) { b.ladung -= b.w('noetig'); n += b.w('gold'); } if (frosch) b.zeige('bund', [ort(g)], { gift: true }); if (n) { b.spiel.gold += n; b.spiel.melde('zoll', { x: b.turm.x, y: b.turm.y, summe: n }); } } } },
  // ---------- Heldenbauten der acht Helden aus 1.24.0 ----------
  meilenstein: { takt(b) { const g = b.vorderster(); if (!g) return false; b.triff(g, b.w('schaden')); b.zeige('strahl', [g]); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'wiedersehen' || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const p = ort(ziel); if (!ziel.weg) b.triff(ziel, b.w('hieb')); b.zeige('bund', [p]); } } },
  kreidebogen: { bogen(b, form, mehr = 0) { const p = b.wegstueck(); if (!p) return false; const r = b.w('radius') + mehr, z = b.ziele(p, r); if (!z.length) return false; for (const g of z) { b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden')); } b.zeige(form, [p], form === 'bund' ? { flaeche: { ...p, r } } : { r }); return true; },
    takt(b) { return WIRKT.kreidebogen.bogen(b, 'flaeche'); }, bei: { faehigkeit(b, { f }) { if (f.art === 'kreide' && b.pause <= b.spiel.zeit && WIRKT.kreidebogen.bogen(b, 'bund', b.w('breiter'))) b.darf(b.w('pause')); } } },
  stimmgabel: { takt(b) { const s = b.spiel, l = b.ziele().map((g) => ({ g, t: bevor(s, g) })).sort((x, y) => (x.t === y.t ? x.g.rest - y.g.rest : x.t - y.t)); if (!l.length) return false; const p = ort(l[0].g); b.triff(l[0].g, b.w('schaden')); b.zeige('strahl', [p]); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'gegenton' || !b.nah(ziel) || !b.darf(b.w('pause'))) return; const p = ort(ziel); if (!ziel.weg) b.triff(ziel, b.w('hieb')); b.zeige('bund', [p]); } } },
  hallkammer: { hall(b, form, anteil) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden') * anteil); b.zeige(form, p); return true; },
    takt(b) { return WIRKT.hallkammer.hall(b, 'impuls', 1); }, bei: { faehigkeit(b, { f }) { if (['lauschen', 'feinerriss'].includes(f.art) && b.pause <= b.spiel.zeit && WIRKT.hallkammer.hall(b, 'bund', b.w('anteil'))) b.darf(b.w('pause')); } } },
  windsack: { boe(b, form, z) { const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden') * (g.daten.flug ? b.w('flug') : 1)); b.zeige(form, p); }, reihe: (b) => b.ziele().sort((x, y) => !!y.daten.flug - !!x.daten.flug || x.rest - y.rest),
    takt(b) { const z = WIRKT.windsack.reihe(b).slice(0, 1); if (!z.length) return false; WIRKT.windsack.boe(b, 'wurf', z); },
    bei: { faehigkeit(b, { f }) { if (!['windfenster', 'seitenwind', 'himmelsbruecke'].includes(f.art)) return; const z = WIRKT.windsack.reihe(b).slice(0, b.w('ziele')); if (z.length && b.darf(b.w('pause'))) WIRKT.windsack.boe(b, 'bund', z); } } },
  lotsenfeuer: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); mehr(b.spiel, g, b.w('mehr'), b.w('dauer')); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { licht: true }); },
    bei: { faehigkeit(b, { f }) { if (f.art !== 'lotsenlicht') return; const g = b.ziele().find((q) => q.malBis > b.spiel.zeit) ?? b.vorderster(); if (!g || !b.darf(b.w('pause'))) return; const p = ort(g); b.triff(g, b.w('hieb')); b.zeige('bund', [p]); } } },
  kohlenkorb: { wirf(b, form) { const m = b.dicht(b.w('radius')); if (!m) return false; const p = ort(m); for (const g of b.ziele(p, b.w('radius'))) b.triff(g, b.w('schaden')); b.zeige(form, [p], form === 'bund' ? { flaeche: { x: p.x, y: p.y, r: b.w('radius') } } : { r: b.w('radius'), feuer: true }); return true; },
    takt(b) { return WIRKT.kohlenkorb.wirf(b, 'flaeche'); }, bei: { heldwirkung(b, { e }) { if (['kohle', 'restwaerme'].includes(e.art) && b.pause <= b.spiel.zeit && WIRKT.kohlenkorb.wirf(b, 'bund')) b.darf(b.w('pause')); } } },
  schmelzrinne: { takt(b) { const p = b.wegstueck(); if (!p || !b.ziele(p, 1.6).length) return false; b.zone = { x: p.x, y: p.y, r: b.w('radius'), rest: b.w('dauer'), uhr: 0, schaden: b.w('schaden'), farbe: b.turm.daten.farbe, turm: b.turm }; b.spiel.zonen.push(b.zone); b.zeige('flaeche', [p], { r: b.zone.r, feuer: true }); },
    bei: { faehigkeit(b, { f }) { if (!['schuerhaken', 'ofenauf'].includes(f.art)) return; const p = b.wegstueck(), z = p ? b.ziele(p, b.w('radius')) : []; if (!z.length || !b.darf(b.w('pause'))) return; for (const g of z) b.triff(g, b.w('hieb')); b.zeige('bund', [p], { flaeche: { ...p, r: b.w('radius') } }); } } },
  muschelbecken: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p]); },
    bei: { heldwirkung(b, { e }) { const s = b.spiel, h = s.haupt; if (!['ebbe', 'tau'].includes(e.art) || !b.heldNah || (h.deckung?.bis > s.zeit && !(h.deckung.punkte < b.w('schild'))) || !b.darf(b.w('pause'))) return; h.deckung = { punkte: b.w('schild'), bis: s.zeit + b.w('dauer') }; b.zeige('bund', [h], { schild: true }); } } },
  deichlicht: { welle(b, form, anteil) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) { b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden') * anteil); } b.zeige(form, p); return true; },
    takt(b) { return WIRKT.deichlicht.welle(b, 'impuls', 1); }, bei: { faehigkeit(b, { f }) { if (['ebbe', 'umkehr'].includes(f.art) && b.pause <= b.spiel.zeit && WIRKT.deichlicht.welle(b, 'bund', b.w('anteil'))) b.darf(b.w('pause')); } } },
  koecherbank: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('wurf', [p]); },
    bei: { heldwirkung(b, { e }) { if (e.art !== 'zusatzschuss') return; const g = b.staerkster(); if (!g || !b.darf(b.w('pause'))) return; const p = ort(g); b.triff(g, b.w('hieb')); b.zeige('bund', [p]); } } },
  wechselposten: { takt(b) { const l = b.ziele(), z = [...new Set([b.vorderster(l), b.staerkster(l)])].filter(Boolean); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); b.zeige('wurf', p); },
    bei: { faehigkeit(b, { f }) { if (!['kurierlauf', 'fliegenderwechsel'].includes(f.art)) return; const z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length || !b.darf(b.w('pause'))) return; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden') * b.w('anteil')); b.zeige('bund', p); } } },
  schwurstein: { takt(b) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); b.zeige('impuls', p); },
    bei: { faehigkeit(b, { f }) { const s = b.spiel, h = s.haupt; if (f.art !== 'schwurband' || !b.heldNah || (h.deckung?.bis > s.zeit && !(h.deckung.punkte < b.w('schild'))) || !b.darf(b.w('pause'))) return; h.deckung = { punkte: b.w('schild'), bis: s.zeit + b.w('dauer') }; b.zeige('bund', [h], { schild: true }); } } },
  kettenwacht: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.spiel.bremse(g, b.w('bremse'), b.w('dauer')); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { wucht: true }); },
    bei: { faehigkeit(b, { f }) { if (!['eisenschritt', 'einloesen'].includes(f.art)) return; const z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length || !b.darf(b.w('pause'))) return; const p = z.map(ort); for (const g of z) b.triff(g, b.w('hieb')); b.zeige('bund', p); } } },
  messingauge: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { saeule: true }); },
    bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'sterntreffer' || !b.nah(ziel) || !b.darf(b.w('pause'))) return; for (const g of b.ziele(ziel, b.w('radius'))) b.triff(g, b.w('schaden') * b.w('anteil')); b.zeige('bund', [ziel], { flaeche: { x: ziel.x, y: ziel.y, r: b.w('radius') } }); } } },
  himmelszirkel: { immer(b) { const l = b.spaeter; if (!l.length) return; b.spaeter = l.filter((e) => e.um > b.spiel.zeit); for (const e of l) if (e.um <= b.spiel.zeit) { for (const g of b.spiel.umkreis(e.x, e.y, e.r)) if (!g.daten.flug) b.triff(g, b.w('schaden')); b.zeige('flaeche', [e], { r: e.r, stern: true }); } },
    setze(b, form) { const g = b.dicht(b.w('radius')); if (!g) return false; const p = bahnpunkte(b.spiel, g, b.w('vorlauf')).at(-1), e = { x: p.x, y: p.y, r: b.w('radius'), um: b.spiel.zeit + b.w('vorlauf') }; b.spaeter.push(e); b.zeige(form, [e], { r: e.r, dauer: b.w('vorlauf'), warnung: true }); return true; },
    takt(b) { return WIRKT.himmelszirkel.setze(b, 'warnung'); }, bei: { faehigkeit(b, { f }) { if (f.art === 'vorzeichen' && b.pause <= b.spiel.zeit && WIRKT.himmelszirkel.setze(b, 'bund')) b.darf(b.w('pause')); } } },
  // ---------- Heldenbauten der sechs Helden aus 1.37.0 ----------
  speerschleuder: { schuss(b, form, menge) { const l = b.ziele(), luft = l.filter((g) => g.daten.flug), g = luft.length ? b.staerkster(luft) : b.vorderster(l); if (!g) return false; const p = ort(g); b.triff(g, menge * (g.daten.flug ? b.w('flug') : 1)); b.zeige(form, [p], { wucht: true }); return true; },
    takt(b) { return WIRKT.speerschleuder.schuss(b, 'wurf', b.w('schaden')); }, nach(b) { if (b.pause <= b.spiel.zeit && WIRKT.speerschleuder.schuss(b, 'bund', b.w('hieb'))) b.darf(b.w('pause')); },
    bei: { faehigkeit(b, { f }) { if (f.art === 'schwererspeer') WIRKT.speerschleuder.nach(b); }, heldwirkung(b, { e }) { if (e.art === 'absturz') WIRKT.speerschleuder.nach(b); } } },
  wurfplatz: { takt(b) { const z = b.ziele().sort((x, y) => x.rest - y.rest).slice(0, b.w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); b.zeige('wurf', p); } },
  schleifstein: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { klinge: true }); },
    bei: { faehigkeit(b, { f }) { if (!['faellhieb', 'kampfansage'].includes(f.art) || !b.heldNah || !b.darf(b.w('pause'))) return; const h = b.spiel.haupt; h.schaerfe = { mehr: b.w('mehr'), bis: b.spiel.zeit + 6 }; b.zeige('bund', [h], { klinge: true }); } } },
  trophaeenhalle: { takt(b) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('strahl', [p], { wucht: true }); },
    bei: { tod(b, { g }) { const s = b.spiel, dick = g.daten.leben || g.elite || g.maxLp >= 2.2 * mittlereslp(s); if (!dick || !b.nah(g, b.r + 1.5) || !s.haupt?.lebt) return; b.trophaeen = Math.min(b.w('hoechstens'), (b.trophaeenWelle === s.welle ? b.trophaeen : 0) + 1); b.trophaeenWelle = s.welle; b.zeige('bund', [ort(g)], { licht: true }); } } },
  kugelgiesserei: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); } },
  drehplatz: { drehe(b, form) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); b.zeige(form, p); return true; }, takt(b) { return WIRKT.drehplatz.drehe(b, 'impuls'); },
    immer(b) { const k = b.spiel.haupt?.buffs?.kugel; if (k && k.bis > b.spiel.zeit && b.heldNah) k.bis = Math.max(k.bis, b.spiel.zeit + 0.5); }, bei: { faehigkeit(b, { f }) { if (['kreisen', 'loslassen'].includes(f.art) && b.pause <= b.spiel.zeit && WIRKT.drehplatz.drehe(b, 'bund')) b.darf(b.w('pause')); } } },
  felskatapult: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); }, bei: { faehigkeit(b, { f }) { if (!['felswurf', 'grollen'].includes(f.art)) return; const g = b.dicht(b.w('radius')); if (g && b.darf(b.w('pause'))) b.platze(g, 1, 'bund'); } } },
  steinlager: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige('wurf', [p]); }, bei: { heldwirkung(b, { e }) { if (e.art !== 'dickerbrocken') return; const g = b.staerkster(); if (!g || !b.darf(b.w('pause'))) return; const p = ort(g); b.triff(g, b.w('hieb')); b.zeige('bund', [p], { wucht: true }); } } },
  sturmmast: { takt(b) { const g = b.vorderster(); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); b.zeige(b.heldNah ? 'bund' : 'strahl', [p]); if (b.heldNah) ladeAuf(b.spiel.haupt, b.w('ladung')); } },
  blitzableiter: { stoss(b, form, wo) { const z = b.ziele(), p = z.map(ort); for (const g of z) b.triff(g, b.w('schaden')); if (wo || z.length) b.zeige(form, wo ? [wo] : p, wo ? { schild: true } : {}); return z.length > 0; }, takt(b) { return WIRKT.blitzableiter.stoss(b, 'impuls'); },
    bei: { angegriffen(b) { const s = b.spiel, h = s.haupt; if (!b.heldNah || (h.deckung?.bis > s.zeit && !(h.deckung.punkte < b.w('schild'))) || !b.darf(b.w('pause'))) return; h.deckung = { punkte: b.w('schild'), bis: s.zeit + b.w('dauer') }; WIRKT.blitzableiter.stoss(b, 'bund', h); } } },
  raketenrampe: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); }, bei: { faehigkeit(b, { f }) { if (f.art !== 'knallfunke') return; const g = b.dicht(b.w('radius')); if (g && b.darf(b.w('pause'))) b.platze(g, 1, 'bund'); } } },
  pulverkammer: { takt(b) { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, 'flaeche'); }, bei: { heldwirkung(b, { e, ziel }) { if (e.art !== 'funkenknall' || !b.nah(ziel, b.r + 1) || !b.darf(b.w('pause'))) return; const p = ort(ziel), r = b.w('weiter'); for (const g of b.ziele(p, r)) b.triff(g, b.w('hieb')); b.zeige('bund', [p], { flaeche: { ...p, r } }); } } },
  ...BAU10,
};
Heldenbau.prototype.klinge = function (g, form) { const p = { x: g.x, y: g.y, daten: g.daten }; this.triff(g, this.w('schaden') * (g.daten.leben ? 0.5 : 1)); this.zeige(form, [p], { klinge: true }); };
/** Schaden im Umkreis eines Punkts, vom Takt oder aus der Zusammenarbeit. */
Heldenbau.prototype.platze = function (p, anteil, form, r = this.w('radius')) { const o = ort(p); for (const g of this.ziele(o, r)) this.triff(g, this.w('schaden') * anteil); this.zeige(form, [o], form === 'bund' ? { flaeche: { ...o, r } } : { r, feuer: true }); };
Heldenbau.prototype.laeute = function (form) { const z = this.ziele(); if (!z.length) return false; for (const g of z) { this.spiel.bremse(g, this.w('bremse'), this.w('dauer')); this.triff(g, this.w('schaden')); } this.zeige(form, z, { flaeche: { x: this.turm.x, y: this.turm.y, r: this.r } }); };
/** Wölfe aus dem Wolfsbau rechnen wie der Aschenwächter über das Gebäude ab. */
Object.defineProperty(Heldenbau.prototype, 'woelfe', { get() { return this.spiel.schatten.aktiv.filter((q) => !q.weg && q.asche === this.turm).length; } });
Heldenbau.prototype.wolf = function (form, figur = 'wolf') { const t = this.turm, a = t.winkel, w = this.spiel.schatten.hole({ held: null, x: t.x + Math.cos(a) * 0.7, y: t.y + Math.sin(a) * 0.7, rest: this.w('dauer'), knall: 0, schaden: this.w('schaden'), figur, flaeche: 0, warte: 0, winkel: a, ziel: null, asche: t, folgt: null }); this.zeige(form, [w], { r: 0.9 }); };
/** Ein Pferd prescht durch die dichteste Gruppe: Schaden und Bremse für alle Bodengegner dort. */
Heldenbau.prototype.trample = function (form, anteil) { const r = this.w('radius'), g = this.dicht(r); if (!g) return false; const p = ort(g), z = this.ziele(p, r); for (const g of z) { this.spiel.bremse(g, this.w('bremse'), this.w('dauer')); this.triff(g, this.w('schaden') * anteil); } this.zeige(form, [p], form === 'bund' ? { flaeche: { ...p, r } } : { r }); };
