// Wirkungen von Gegenständen, die nicht am einzelnen Treffer hängen: was beim Schlag dazukommt, beim Tod eines Gegners,
// nach einer Fähigkeit, im Takt oder beim Einstecken. Werte und Texte stehen in daten/schatz.json.
// Alle Schäden laufen über `abgeleitet` und lösen deshalb nichts Weiteres aus.

import { nachLauf, werktakt } from './schmiedewerk.js';
const fern = (h, g) => Math.hypot(g.x - h.x, g.y - h.y);
const nahe = (h, weite) => h.spiel.gegner.aktiv.filter((g) => h.spiel.zielbar(g) && fern(h, g) <= weite);
/** Knall an einem Ort: Schaden an allen ringsum. */
const knall = (h, x, y, r, schaden, bild = 'explosion') => { h.spiel.melde(bild, { x, y, r }); for (const g of h.kette.umkreis(x, y, r)) h.kette.abgeleitet(g, schaden); };
/** Helfer, der eine Zeit lang mitkämpft. */
export const helfer = (h, x, y, { dauer, schaden, figur }) => h.spiel.schatten.hole({ held: h, x, y, rest: dauer * (1 + h.rudelzeit), knall: 0, schaden: (schaden + h.schaden * 0.3) * (1 + h.rudel), figur, asche: null, folgt: null, flaeche: 0, warte: 0, winkel: 0, ziel: null });
/** Die Stelle, an der die meisten Gegner dicht beieinander stehen. */
const dichteste = (h, weite, r) => { let b = null, hoch = 0; for (const g of nahe(h, weite)) { const n = h.kette.umkreis(g.x, g.y, r).length; if (n > hoch) { hoch = n; b = g; } } return b; };

/** Anteil, um den ein echter Schlag gegen dieses Ziel stärker wird. */
export const MEHR = {
  erstschlag: (h, g, e) => (g.lp >= g.maxLp ? e.anteil : 0),
  hinrichten: (h, g, e) => (g.lp < g.maxLp * e.ab ? e.anteil : 0),
  gegenGebremst: (h, g, e) => (g.bremszeit > 0 || g.bannRest > 0 ? e.anteil : 0),
  gegenBetaeubt: (h, g, e) => (g.betaeubt > 0 || g.haltBis > h.spiel.zeit ? e.anteil : 0),
  fokus: (h, g, e) => (h.befehl.gemeint === g ? e.anteil : 0),
  gegenFlieger: (h, g, e) => (g.daten.flug ? e.anteil : 0),
  gegenVergiftet: (h, g, e) => (g.giftzeit > 0 ? e.anteil : 0),
  wucht: (h, g, e) => Math.min(e.max, Math.max(0, g.wert - g.bruch) * e.anteil),
  anlauf: (h, g, e) => Math.min(e.felder, h.geritten) * e.jeFeld,
  verbissen(h, g, e) { const v = h.verbiss; if (v?.nr === g.nr) v.n = Math.min(e.max, v.n + 1); else h.verbiss = { nr: g.nr, n: 0 }; return h.verbiss.n * e.anteil; },
};

/** Wenn der Held einen Gegner selbst besiegt. */
export const TOD = {
  seelen(h, g, e) { if (h.seelen < e.max) { h.seelen++; h.schaden *= (1 + h.wucht + e.je) / (1 + h.wucht); h.wucht += e.je; } },
  raserei: (h, g, e) => h.schwinge('raserei', e.wert, e.dauer, e.max),
  nachhall(h, g, e) { if (h.kette.wuerfle(e.id, e.chance)) knall(h, g.x, g.y, e.radius, e.schaden); },
};

/** Nach jeder Fähigkeit. */
export const ZAUBER = {
  zauberheilung: (h, e) => h.heile(h.maxLp * e.wert),
  zauberschwung: (h, e) => h.schwinge('zauber', e.wert, e.dauer),
  nachbrand(h, e) { h.nachbrand = { n: e.schlaege, schaden: e.schaden, radius: e.radius }; },
  turmhast(h, e) { h.spiel.turmhast = { wert: e.wert, bis: h.spiel.zeit + e.dauer }; },
  entrueckt(h, e) { h.schutzBis = Math.max(h.schutzBis, h.spiel.zeit + e.dauer); },
  sternregen(h, e) { const l = nahe(h, e.weite); for (let i = 0; i < e.zahl && l.length; i++) wirfStern(h, l[Math.floor(h.spiel.zufall() * l.length)], e.schaden, i); },
};
export const wirfStern = (h, g, menge, i = 0) => h.spiel.spaeter.push({ held: h, um: h.spiel.zeit + 0.3 + i * 0.15, ziel: g, nr: g.nr, x: g.x, y: g.y, r: 0.5, menge, bild: 'sternfall', held: h });

/** Alle paar Sekunden, solange Gegner da sind. Liefert false, wenn gerade kein Ziel da war: dann bleibt die Wirkung bereit. */
export const TAKT = {
  helferruf(h, e) { if (!nahe(h, 4.5).length) return false; h.spiel.melde('ruf', { x: h.x + 0.7, y: h.y + 0.5, farbe: '#9ad86a' }); helfer(h, h.x + 0.7, h.y + 0.5, e); },
  gewitter(h, e) { const l = nahe(h, e.weite); if (!l.length) return false; h.kette.kette(l.sort((a, b) => b.lp - a.lp)[0], { ...e, abfall: 1, weite: 2.4 }); },
  schildhaut(h, e) { if (h.deckung?.punkte >= e.wert) return false; h.deckung = { punkte: e.wert, bis: h.spiel.zeit + 99 }; },
  falkenstoss(h, e) { const l = nahe(h, e.weite); if (!l.length) return false; const g = l.reduce((a, b) => (b.lp > a.lp ? b : a)); h.spiel.melde('falkenstoss', { x: g.x, y: g.y, von: h }); h.kette.abgeleitet(g, h.schaden * e.anteil, 'held'); },
  dornenfeld(h, e) { if (h.ruhe < e.steht) return false; const l = h.kette.umkreis(h.x, h.y, e.weite).filter((g) => !g.daten.flug); if (!l.length) return false; for (const g of l) { h.spiel.melde('ranke', { x: g.x, y: g.y }); h.kette.abgeleitet(g, e.schaden); } },
  komet(h, e) { const g = dichteste(h, e.weite, e.radius); if (!g) return false; h.spiel.spaeter.push({ held: h, um: h.spiel.zeit + 0.5, ziel: g, nr: g.nr, x: g.x, y: g.y, r: e.radius, menge: e.schaden, held: h }); },
};

/** Wenn der Held einen Schlag einsteckt. */
export const SCHMERZ = {
  zorn: (h, g, e) => h.schwinge('zorn', e.wert, e.dauer, e.max),
  kaltehaut(h, g, e) { if (g && !g.daten.immun) h.spiel.bremse(g, e.bremse, e.dauer); },
  rankenhaut(h, g, e) { if (g && !g.daten.flug && h.kette.wuerfle(e.id, e.chance)) { h.spiel.melde('ranke', { x: g.x, y: g.y }); h.spiel.betaeube(g, e.dauer); } },
};

/** Zusätzliche Treffereffekte, gleiche Form wie WIRKUNG in treffer.js. */
export const TREFFER = {
  prall(k, ziel, e, echt, menge) { const g = k.umkreis(ziel.x, ziel.y, e.weite, ziel).filter((n) => k.held.erreicht(n))[0]; if (!g) return; k.spiel.melde('abpraller', { x: ziel.x, y: ziel.y, zx: g.x, zy: g.y }); k.abgeleitet(g, menge * e.anteil, k.held.daten.typ); },
  riese(k, ziel, e) { k.abgeleitet(ziel, ziel.maxLp * e.anteil * (ziel.daten.leben ? e.boss : 1), 'chaos'); },
  spaltwelle(k, ziel, e, echt, menge) { if (!k.jeder(e)) return; k.spiel.melde('stampf', { x: ziel.x, y: ziel.y, r: e.radius }); for (const g of k.umkreis(ziel.x, ziel.y, e.radius)) k.abgeleitet(g, menge * e.anteil, 'held'); },
  urteil(k, ziel, e) { if (!(ziel.malBis > k.spiel.zeit) || ziel.mal <= e.wert) { ziel.mal = e.wert; ziel.malBis = k.spiel.zeit + e.dauer; } },
  stoss(k, ziel, e) { if (k.spiel.schiebe(ziel, e.felder, 5)) k.spiel.melde('bash', { x: ziel.x, y: ziel.y }); },
  zeitraub(k, ziel, e) { const a = k.held.abkling; for (let i = 0; i < a.length; i++) a[i] = Math.max(0, a[i] - e.wert); },
  erdstoss(k, ziel, e) { if (!k.jeder(e)) return; k.spiel.melde('bash', { x: ziel.x, y: ziel.y }); if (!ziel.daten.immun) k.spiel.bremse(ziel, e.bremse, e.dauer); k.abgeleitet(ziel, e.schaden); },
  boe: (k, ziel, e) => k.held.schwinge('boe', e.wert, e.dauer),
  bluttrank(k, ziel, e) { k.held.heile(k.held.maxLp * e.wert); },
  wunde(k, ziel, e) { const zeit = k.spiel.zeit; ziel.wunden = ziel.wundenBis > zeit ? Math.min(e.max, ziel.wunden + 1) : 1; ziel.wundenBis = zeit + e.dauer; ziel.wundJe = e.wert; },
  einschlag: (k, ziel, e) => knall(k.held, ziel.x, ziel.y, e.radius, e.schaden),
  leere(k, ziel, e) { const { x, y } = ziel; k.spiel.melde('leere', { x, y, r: e.radius }); for (const g of k.umkreis(x, y, e.radius)) { k.spiel.betaeube(g, e.dauer); k.abgeleitet(g, e.schaden); } },
  sonnenschlag(k, ziel, e) { if (!k.jeder(e)) return; const { x, y } = ziel; k.spiel.melde('lichtsaeule', { x, y, farbe: '#ffe06a' }); for (const g of k.umkreis(x, y, e.radius)) k.abgeleitet(g, e.schaden); k.held.heile(k.held.maxLp * e.wert); },
};

/** Alles, was im Lauf der Zeit von selbst geschieht. */
export function takt(h, dt) {
  werktakt(h, dt); const s = h.spiel; if (!s.gegner.aktiv.length) return;
  for (const e of h.effekte) { const tu = TAKT[e.art]; if (!tu) continue; const ab = h.uhren[e.id] ?? s.zeit; if (ab <= s.zeit && tu(h, e) !== false) h.uhren[e.id] = s.zeit + e.alle; }
  if (h.frostwache && (h.frostUhr = (h.frostUhr ?? 0) - dt) <= 0) { const g = nahe(h, 3).filter((n) => !n.daten.immun).sort((a, b) => a.rest - b.rest)[0]; if (g) { h.frostUhr = 4; s.betaeube(g, 1); s.melde('eis', { x: g.x, y: g.y, r: 0.6 }); } }
}
/** Ankunft nach einem Lauf von mindestens zwei Feldern. */
export function landung(h) {
  for (const e of h.effekte) if (e.art === 'landung' && h.gelaufen >= 2 && (h.uhren[e.id] ?? 0) <= h.spiel.zeit) { h.uhren[e.id] = h.spiel.zeit + e.abkling; h.spiel.melde('stampf', { x: h.x, y: h.y, r: e.radius }); for (const g of h.kette.umkreis(h.x, h.y, e.radius)) if (!g.daten.flug) { h.spiel.betaeube(g, e.dauer); h.kette.abgeleitet(g, e.schaden); } }
  if (h.werk2?.landung && h.gelaufen >= 2) nachLauf(h);
  if (h.lauftempo && h.gelaufen >= 1) h.schwinge('lauf', h.lauftempo, 4);
}
/** Fällt der Held, reißt das Aschentuch andere mit. */
export function falle(h) { for (const e of h.effekte) if (e.art === 'aschestoss') knall(h, h.x, h.y, e.radius, e.schaden); }
