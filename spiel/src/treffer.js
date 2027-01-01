// Trefferkette: was passiert, wenn der Held zuschlägt. Reihenfolge je Treffer:
// kritisch? -> Grundschaden (Typ x Rüstung) -> Lebensraub -> Zusatzeffekte -> Folgen beim Tod.
//
// Schleifensperre: Nur echte Schläge tragen `kannAusloesen: true`. Alles, was ein Effekt selbst
// austeilt, läuft über `abgeleitet` mit `kannAusloesen: false` und kann nichts Weiteres auslösen.
import { MEHR, TREFFER } from './beigaben.js';
import { KUNSTTREFFER } from './kuenste.js';
import { achtkraft, achtTreffer } from './kuenste8.js';
import { kraft9, treffer9 } from './kuenste9.js';
import { kraft10, treffer10 } from './kuenste10.js';
import { nachTreffer, schlagMehr } from './schmiedewerk.js';
import { direkterTreffer } from './legendenkraft.js';

/** Mittlere Trefferquote, wenn die Chance bei jedem Fehlversuch um c steigt. */
function quote(c) {
  let offen = 1, versuche = 0;
  for (let n = 1; offen > 1e-9 && n < 5000; n++) { const p = Math.min(1, c * n); versuche += n * offen * p; offen *= 1 - p; }
  return 1 / versuche;
}

const merker = new Map();
/** Startwert für den Pechschutz (PRD), so dass im Mittel genau `chance` herauskommt. */
export function prdStart(chance) {
  if (chance >= 1) return 1; if (chance <= 0) return 0;
  if (!merker.has(chance)) { let a = 0, b = chance; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (quote(m) < chance) a = m; else b = m; } merker.set(chance, (a + b) / 2); }
  return merker.get(chance);
}

export class Trefferkette {
  constructor(spiel, held) { this.spiel = spiel; this.held = held; this.fehl = new Map(); this.zaehler = new Map(); this.bereit = new Map(); }

  /** Würfelt mit Pechschutz: je länger nichts kam, desto wahrscheinlicher. */
  wuerfle(schluessel, chance = 1) {
    if (chance >= 1) return true; if (chance <= 0) return false; if (this.held.regeln.pechschutz === false) return this.spiel.zufall() < chance;
    const n = (this.fehl.get(schluessel) ?? 0) + 1, ja = this.spiel.zufall() < prdStart(chance) * n;
    this.fehl.set(schluessel, ja ? 0 : n); return ja;
  }

  /** Zählt Treffer. Liefert nur bei jedem soundsovielten true. */
  jeder(e) { const n = (this.zaehler.get(e.id) ?? 0) + 1; this.zaehler.set(e.id, n % e.jeder); return n >= e.jeder; }

  /** Ein Treffer des Helden. */
  treffe(ziel, { menge, typ = this.held.daten.typ, kannAusloesen = true }) {
    if (ziel.weg) return 0;
    const h = this.held, liste = kannAusloesen ? h.effekte : []; h.trefferliste?.push(ziel);
    let faktor = 1;
    if (h.bossSchaden && ziel.daten.leben) menge *= 1 + h.bossSchaden;
    if (kannAusloesen) { let mehr = 0; for (const e of liste) { const f = MEHR[e.art]; if (f) mehr += f(h, ziel, e); } if (h.werk2) mehr += schlagMehr(h, ziel); if (h.frostkraft && ziel.bremszeit > 0) mehr += h.frostkraft; if (h.wundkraft && ziel.lp < ziel.maxLp / 2) mehr += h.wundkraft; menge *= 1 + mehr; }
    menge *= 1 + h.talent.mehr(ziel, kannAusloesen); menge *= 1 + achtkraft(h, ziel) + kraft9(h, ziel) + kraft10(h, ziel, kannAusloesen);
    if (kannAusloesen && h.sicher > 0) { h.sicher--; faktor = 2.5; }
    for (const e of liste) if (e.art === 'krit' && (!e.nur || ziel.bremszeit > 0) && this.wuerfle(e.id, e.steht ? e.chance * Math.min(4, Math.floor(h.ruhe / e.steht * 4)) / 4 : e.chance)) faktor = Math.max(faktor, e.faktor);
    const { x, y } = ziel, voll = this.spiel.schade(ziel, menge * faktor, typ, h), echt = voll / this.spiel.endlos.heldenkraft; // Folgeschäden aus `echt` bekommen die Heldenkraft selbst noch einmal, Lebensraub bleibt ohne sie
    this.spiel.melde(faktor > 1 ? 'krit' : 'schaden', { x, y, summe: voll, faktor, typ });
    if (h.raub && kannAusloesen) h.heile(echt * h.raub); if (h.manaTreffer && kannAusloesen) h.mana = Math.min(h.maxMana, h.mana + h.manaTreffer);
    if (kannAusloesen && h.nachbrand?.n > 0) { h.nachbrand.n--; flaeche(this, ziel, { art: 'feuer', typ: 'magie', ...h.nachbrand }, 0); }
    for (const e of liste) {
      const wirkung = WIRKUNG[e.art];
      if (!wirkung || (this.bereit.get(e.id) ?? 0) > this.spiel.zeit || !this.wuerfle(e.id, h.kugelglueck && e.kugel && e.chance < 1 ? Math.min(0.9, e.chance * 2) : e.chance)) continue;
      if (e.abkling) this.bereit.set(e.id, this.spiel.zeit + e.abkling);
      const r = wirkung(this, ziel, e, echt, menge * faktor); if (r !== false && e.id[0] === 'f' && e.id.length === 2 && this.held === this.spiel.haupt) this.spiel.heldenbau.ereignis('heldwirkung', { e, ziel: r?.ort ?? ziel });
    }
    if (kannAusloesen && h.werk2) nachTreffer(h, ziel, echt, menge * faktor);
    if (kannAusloesen && this.spiel.legenden.length) direkterTreffer(this.spiel, ziel, h, echt);
    if (kannAusloesen) { h.talent.schlag(ziel, menge * faktor); achtTreffer(h, ziel, echt); treffer9(h, ziel); treffer10(h, ziel); }
    if (kannAusloesen && this.held === this.spiel.haupt) this.spiel.heldenbau.ereignis('heldtreffer', { ziel, menge: menge * faktor });
    return echt;
  }

  /** Schaden aus einem Effekt: löst nichts Weiteres aus. */
  abgeleitet(ziel, menge, typ = 'zauber') { return this.treffe(ziel, { menge, typ, kannAusloesen: false }); }

  umkreis(x, y, r, ohne) { return this.spiel.umkreis(x, y, r, ohne); }

  /** Kettenblitz: springt je Gegner höchstens einmal. */
  kette(ziel, { schaden, ziele, weite = 2, abfall = 1, typ, bruch, bruchdauer }) {
    const punkte = this.spiel.springe(this.held, ziel, ziele, weite, (g, n) => { if (bruch) this.spiel.brich(g, bruch, bruchdauer); this.abgeleitet(g, schaden * abfall ** n, typ); });
    this.spiel.melde('blitz', { x: ziel.x, y: ziel.y, punkte, farbe: bruch ? '#d060ff' : '#8ad0ff' });
  }
}

const flaeche = (k, ziel, e, menge, zusatz) => {
  const { x, y } = ziel;
  const feuer = e.licht ? 1 : 1 + k.held.feuerkraft; for (const g of k.umkreis(x, y, e.radius)) { if (!e.licht) k.held.entzuende(g); if (e.brand) g.brand = Math.min(e.brandMax * e.brand, (g.brand ?? 0) + e.brand); zusatz?.(g); k.abgeleitet(g, (e.schaden + (g === ziel ? 0 : menge * (e.anteil ?? 0))) * feuer, e.typ); }
  k.spiel.melde('feuer', { x, y, r: e.radius, flug: ziel.daten.flug, dampf: e.art === 'dampf', licht: e.licht });
};

/** Ein Eintrag je Effektart. Neue Effekte kommen hier dazu, ihre Werte stehen in gegenstaende.json. */
/** Bjarns Umbau: Jeder zweite Rundumschlag landet beim hintersten Bodengegner. Liefert den neuen Ort, sonst null. */
function hintereReihe(k, ziel, e, echt) {
  const h = k.held, s = k.spiel; h.reihe = !h.reihe; if (h.reihe) return null; const z = s.umkreis(h.x, h.y, e.hinten, ziel).filter((g) => s.zielbar(g) && !g.daten.flug).sort((a, b) => b.rest - a.rest)[0]; if (!z) { h.reihe = true; return null; }
  const ort = { x: z.x, y: z.y, daten: z.daten }, n = echt * e.anteil * (1 + e.hintenmehr); for (const g of k.umkreis(ort.x, ort.y, e.radius)) if (!g.daten.flug) k.abgeleitet(g, n, 'chaos'); s.melde('spalten', { x: ort.x, y: ort.y, r: e.radius }); return { ort };
}
export const WIRKUNG = {
  ...TREFFER, ...KUNSTTREFFER,
  feuer: (k, ziel, e, echt, menge) => flaeche(k, ziel, e, menge),
  dampf: (k, ziel, e, echt, menge) => flaeche(k, ziel, e, menge, (g) => k.spiel.bremse(g, e.bremse, e.dauer)),
  frost(k, ziel, e) {
    if (!ziel.daten.immun || e.typ !== 'magie') { k.spiel.bremse(ziel, e.bremse, e.dauer); ziel.traege = e.traege ?? 0; }
    if (k.wuerfle(`${e.id}-eis`, e.friertChance ?? 0)) { k.spiel.betaeube(ziel, e.friert); k.spiel.melde('eis', { x: ziel.x, y: ziel.y, r: 0.6 }); }
    k.abgeleitet(ziel, e.schaden, e.typ);
  },
  gift(k, ziel, e) { const zeit = k.spiel.zeit; ziel.giftStapel = ziel.stapelBis > zeit ? Math.min(e.max ?? 1, ziel.giftStapel + 1) : 1; ziel.stapelBis = zeit + e.dauer; k.spiel.vergifte(ziel, e.jeSekunde * ziel.giftStapel, e.dauer, null, k.held); },
  blitz: (k, ziel, e) => k.kette(ziel, e),
  bruch: (k, ziel, e) => k.spiel.brich(ziel, e.wert, e.dauer),
  bash(k, ziel, e) { k.spiel.betaeube(ziel, e.dauer); k.spiel.melde('bash', { x: ziel.x, y: ziel.y }); k.abgeleitet(ziel, e.schaden); },
  bannen: (k, ziel, e) => k.spiel.banne(ziel, e.bremse, e.dauer, e.loest),
  /** Mit eigenem Typ zählt die Rüstung jedes Getroffenen, sonst der schon berechnete Schaden. */
  spalten(k, ziel, e, echt, menge) { if (e.hinten) { const o = hintereReihe(k, ziel, e, echt); if (o) return o; } const n = (e.typ ? menge : echt) * e.anteil * (k.held.daten.geschoss ? e.fern ?? 1 : 1); if (!n) return; for (const g of k.umkreis(ziel.x, ziel.y, e.radius, ziel)) if (!g.daten.flug || k.held.luft) k.abgeleitet(g, n, e.typ ?? 'chaos'); k.spiel.melde('spalten', { x: ziel.x, y: ziel.y, r: e.radius }); },
  doppel(k, ziel, e, echt, menge) { k.spiel.melde('hieb', { x: ziel.x, y: ziel.y, von: k.held }); k.abgeleitet(ziel, menge * e.anteil, k.held.daten.typ); },
  beben(k, ziel, e) { if (!k.jeder(e)) return; k.spiel.melde('stampf', { x: ziel.x, y: ziel.y, r: e.radius }); for (const g of k.umkreis(ziel.x, ziel.y, e.radius)) { k.spiel.betaeube(g, e.dauer); k.abgeleitet(g, e.schaden); } },
  wurzel(k, ziel, e) { if (!ziel.daten.flug) k.spiel.betaeube(ziel, e.dauer); k.spiel.melde('ranke', { x: ziel.x, y: ziel.y }); k.abgeleitet(ziel, e.schaden); },
  sternenlicht(k, ziel, e, echt, menge) { k.abgeleitet(ziel, menge * e.anteil); },
  gold(k, ziel, e) { k.spiel.gold += e.gold; k.spiel.melde('goldtreffer', { x: ziel.x, y: ziel.y, summe: e.gold }); },
};
