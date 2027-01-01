// Künste der sechs neuen Helden: Geschütz, Minen, Feueratem, Verwandlung und so weiter. Ohne Grafik.
// Jede Kunst bekommt den Helden, ihre Werte und die Gegner in Reichweite. Was sie austeilt, ist abgeleitet und löst nichts Weiteres aus.
import { salvenzahl, trifftArt } from './zielkunst.js';
import { weit, neben, stufe, melde, rufe, tuerme, mehr } from './kunsthilfe.js';
import { besteBahn, besterKegel, freieGruppe, sicherNeben } from './kunstziel.js';
import { KUNST5, HINDERT5, EIGEN5, TREFFER5, takt5 } from './kuenste5.js';
import { EIGEN3 } from './dritteart.js';
import { KUNST8, HINDERT8, takt8 } from './kuenste8.js';
import { KUNST9, HINDERT9, takt9 } from './kuenste9.js';
import { KUNST10, HINDERT10, takt10 } from './kuenste10.js';

/** Warum eine Kunst gerade nicht geht, sonst null. */
export const HINDERT = { ueberladung: (h, f) => (tuerme(h, f.turmweite).length ? null : 'Kein Turm in der Nähe'), ...HINDERT5, ...HINDERT8, ...HINDERT9, ...HINDERT10 };

export const KUNST = {
  geschuetz(h, f, w, { dicht }) {
    const da = h.spiel.schatten.aktiv.filter((s) => !s.weg && s.eigen === 'geschuetz' && s.held === h); if (da.length >= w('hoechstens')) da.sort((a, b) => a.rest - b.rest)[0].rest = 0;
    const z = dicht(1.6), a = Math.atan2(z.y - h.y, z.x - h.x) + (da.length % 2 ? 0.9 : -0.9), da2 = f.beimZiel ? sicherNeben(h, z, 1) : null, x = da2?.x ?? h.x + Math.cos(a) * 0.95, y = da2?.y ?? h.y + Math.sin(a) * 0.95;
    h.spiel.melde('ruf', { x, y, farbe: f.farbe }); rufe(h, 'geschuetz', x, y, { figur: 'geschuetz', rest: w('dauer') * (1 + h.rudelzeit), schaden: (w('schaden') + h.schaden * 0.2) * (1 + h.rudel), weite: f.weite, takt: f.takt, farbe: f.farbe });
  },
  /** Minen liegen auf dem Weg nahe beim Helden, am liebsten kurz vor den vordersten Gegnern. */
  mine(h, f, w, { nah }) {
    const s = h.spiel, belegt = s.zonen.filter((z) => z.mine), vorn = nah.filter((g) => !g.daten.flug).sort((a, b) => a.rest - b.rest)[0] ?? nah[0];
    const orte = s.feld.wegfelder().map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })).filter((p) => weit(p, h) <= f.reichweite && !belegt.some((z) => weit(z, p) < 0.7)).sort((a, b) => weit(a, vorn) - weit(b, vorn)).filter((p, i) => i % 2 === 0).slice(0, w('anzahl'));
    for (const p of orte) s.zonen.push({ ...p, r: 0.42, mine: true, radius: f.radius, rest: f.dauer, uhr: 0, schaden: w('schaden'), betaeubt: f.betaeubt, farbe: f.farbe, figur: 'mine', held: h });
  },
  ueberladung(h, f, w) {
    // Gezählt wird, was der Turm gerade wirklich ausrichtet: Schaden je Sekunde mal erreichbare Ziele. Gelähmte und Türme ohne Ziel kommen zuletzt.
    const s = h.spiel, wert = new Map(), l = tuerme(h, f.turmweite); for (const t of l) { const r = s.reichweite(t), d = t.daten, da = s.gegner.aktiv.filter((g) => s.zielbar(g) && trifftArt(d, g) && !(g.daten.immun && d.typ === 'magie' && !t.edel.durch) && weit(g, t) <= r).length, viele = d.flaeche || d.umkreis || d.stampft || d.boden ? 6 : d.ziele ?? salvenzahl(d, t.stufe); wert.set(t, t.lahmBis > s.zeit ? -1 : s.turmSchaden(t) * d.takt * (0.01 + Math.min(da, viele))); } l.sort((a, b) => wert.get(b) - wert.get(a)); l.length = Math.min(l.length, f.tuerme ?? 1);
    h.ueber = { tuerme: l, bis: s.zeit + f.dauer, tempo: w('tempo') }; for (const t of l) { melde(h, 'ladung', t, { farbe: f.farbe }); melde(h, 'draht', h, { zx: t.x, zy: t.y, farbe: f.farbe }); }
  },
  atem(h, f, w, { nah }) {
    const a = besterKegel(h, nah, f.winkel); h.winkel = a; melde(h, 'kegel', h, { winkel: a, breit: f.winkel, r: f.reichweite, farbe: f.farbe });
    for (const g of nah) { const d = Math.abs(((Math.atan2(g.y - h.y, g.x - h.x) - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (d > f.winkel && weit(g, h) > 0.6) continue; h.entzuende(g); h.spiel.vergifte(g, w('jeSekunde'), f.dauer, null, h); h.kette.abgeleitet(g, w('schaden')); }
  },
  sturz(h, f, w, { dicht }) {
    const z = dicht(f.radius), { x, y } = z; h.spiel.melde('sprung', { x: h.x, y: h.y, zx: x, zy: y, farbe: f.farbe }); Object.assign(h, sicherNeben(h, z, 0.4)); h.ziel = z; h.holtAus = 0; h.spiel.melde('stampf', { x, y, r: f.radius });
    for (const g of h.kette.umkreis(x, y, f.radius)) { h.spiel.betaeube(g, f.betaeubt); h.kette.abgeleitet(g, w('schaden') + h.schaden * f.wucht); }
  },
  chi(h, f, w, { nah }) {
    const s = h.spiel, l = f.reichweite + 0.8, a = besteBahn(h, nah, l, 0.75, (g) => s.zielbar(g)), zx = h.x + Math.cos(a) * l, zy = h.y + Math.sin(a) * l; melde(h, 'chi', h, { zx, zy, farbe: f.farbe });
    for (const g of s.gegner.aktiv) if (s.zielbar(g) && neben(g, h.x, h.y, zx, zy) < 0.75) h.kette.abgeleitet(g, w('schaden')); for (const q of s.helden) if (weit(q, h) <= 5) q.heile(q.maxLp * w('heilt'));
  },
  faeuste(h, f, w) { const n = w('anzahl'); h.sturm = { rest: n, uhr: 0, i: 0, faktor: w('faktor'), r: f.reichweite, art: f.variante, schon: new Map() }; h.schutzBis = Math.max(h.schutzBis, h.spiel.zeit + n * TAKT); h.spiel.melde('rausch', { x: h.x, y: h.y, farbe: f.farbe }); },
  schlaf(h, f, w, { nah }) {
    const s = h.spiel, { x, y } = freieGruppe(h, nah, f.radius); melde(h, 'schlaf', { x, y }, { r: f.radius, farbe: f.farbe });
    for (const g of h.kette.umkreis(x, y, f.radius)) { s.betaeube(g, w('dauer')); mehr(s, g, w('mehr'), w('dauer')); h.kette.abgeleitet(g, w('schaden')); }
  },
  tanz(h, f, w, { nah }) {
    const s = h.spiel; melde(h, 'tanz', h, { r: f.reichweite, farbe: f.farbe }); if (!(s.turmhast?.bis > s.zeit && s.turmhast.wert > w('turmTempo'))) s.turmhast = { bis: s.zeit + f.nachklang, wert: w('turmTempo') };
    for (const g of nah) { s.betaeube(g, w('dauer')); g.tanzBis = s.zeit + w('dauer') * (g.daten.leben ? 0.5 : 1); h.kette.abgeleitet(g, w('schaden')); }
  },
  /** Das Netz holt auch Flieger aus dem Takt, anders als Wurzeln. */
  netz(h, f, w, { nah }) { const { x, y } = freieGruppe(h, nah, f.radius); melde(h, 'netz', { x, y }, { r: f.radius, farbe: f.farbe }); for (const g of h.kette.umkreis(x, y, f.radius)) { h.spiel.betaeube(g, w('dauer') * (g.daten.flug ? f.flieger : 1)); h.kette.abgeleitet(g, w('schaden')); } },
  /** Die Herde rennt dem Zug vom Ziel her entgegen. */
  stampede(h, f, w, { nah }) {
    const s = h.spiel, v = [...nah].sort((a, b) => a.rest - b.rest)[0], weg = s.feld.wegVon(v).map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })); let i = 0, d = Infinity; weg.forEach((p, k) => { const q = weit(p, v); if (q < d - 1e-6) { d = q; i = k; } });
    const bahn = weg.slice(0, Math.min(weg.length, i + 6)).reverse().slice(0, 30); melde(h, 'herde', bahn[0], { farbe: f.farbe });
    for (let q = 0; q < w('anzahl'); q++) rufe(h, 'herde', bahn[0].x, bahn[0].y, { figur: 'eber', rest: 14, schaden: (w('schaden') + h.schaden * 0.4) * (1 + h.rudel), bahn, i: 1, wartet: q * 0.22, seit: ((q % 3) - 1) * 0.26, schon: new Set(), felder: f.felder, betaeubt: f.betaeubt });
  },
  gebraeu(h, f, w, { nah }) {
    const s = h.spiel, n = w('anzahl'); for (let q = 0; q < n; q++) { const g = nah[Math.floor(s.zufall() * nah.length) % nah.length], sud = SUD[q % SUD.length]; s.spaeter.push({ um: s.zeit + 0.4 + q * 0.4, ziel: g, nr: g.nr, x: g.x, y: g.y, r: f.radius, menge: w('schaden'), held: h, bild: 'kunst', form: 'flasche', farbe: sud.farbe, still: true, nach: (z) => sud.tue(s, z, h, w('jeSekunde')) }); }
  },
  frosch(h, f, w, { nah }) {
    const s = h.spiel, l = [...nah].sort((a, b) => zaehigkeit(b) - zaehigkeit(a)), z = l.filter((g) => !g.daten.leben && !g.daten.flug && !(g.froschBis > s.zeit)).slice(0, f.ziele ?? 1); if (!z.length) z.push(l[0]);
    for (const g of z) { const echt = !g.daten.leben && !g.daten.flug; melde(h, 'frosch', g, { farbe: f.farbe }); s.bremse(g, f.bremse, w('dauer')); mehr(s, g, w('mehr'), w('dauer')); if (echt) { g.froschBis = s.zeit + w('dauer'); s.brich(g, g.wert, w('dauer')); } h.kette.abgeleitet(g, w('schaden')); }
  },
  ...KUNST5, ...KUNST8, ...KUNST9, ...KUNST10,
};
const TAKT = 0.12, NACHSATZ = 2.2;
/** Leben, das hinter Rüstung steckt: Dort bringt es am meisten, sie ganz zu nehmen. */
const zaehigkeit = (g) => g.lp * (1 + 0.06 * Math.max(0, g.wert - g.bruch));
/** Die drei Flaschen des großen Gebräus. */
export const SUD = [
  { farbe: '#ff8a2e', tue: (s, g, h, n) => s.vergifte(g, n, 4, null, h) },
  { farbe: '#8ae0ff', tue: (s, g) => { s.betaeube(g, 0.7); if (!g.daten.immun) s.bremse(g, 0.55, 3); } },
  { farbe: '#c8f04a', tue: (s, g) => s.brich(g, 10, 5) },
];

/** Läuft in jedem Takt des Helden: Fauststurm und Gefährten. Liefert true, solange er nicht normal zuschlagen soll. */
export function kunstTakt(h, dt) {
  takt5(h, dt); takt8(h, dt); takt9(h); takt10(h);
  h.gelernt.forEach((n, i) => {
    if (!n) return; const f = h.faehigkeit(i), b = f.begleiter; if (!b) return; const da = h.gefaehrten = (h.gefaehrten ?? []).filter((s) => !s.weg && s.eigen === 'gefaehrte' && s.held === h);
    if (da.length < stufe(b.anzahl, n)) { const a = h.winkel + 2.4 + da.length * 1.5; da.push(rufe(h, 'gefaehrte', h.x + Math.cos(a) * 0.8, h.y + Math.sin(a) * 0.8, { figur: b.figur, rest: 9, platz: da.length })); } for (const s of da) { s.rest = 9; s.schaden = (stufe(b.schaden, n) + h.schaden * stufe(b.anteil, n)) * (1 + h.rudel); }
  });
  const f = h.sturm; if (!f) return false; if ((f.uhr -= dt) > 0) return true; f.uhr += TAKT;
  const s = h.spiel; let l = s.gegner.aktiv.filter((g) => s.zielbar(g) && weit(g, h) <= f.r);
  // Ist ringsum niemand mehr, setzt er zum Nächsten nach. Findet er keinen, hält er die übrigen Schläge kurz zurück.
  if (!l.length) { const g = s.gegner.aktiv.filter((q) => s.zielbar(q) && weit(q, h) <= f.r + NACHSATZ).sort((a, b) => weit(a, h) - weit(b, h))[0]; if (g) { s.melde('sprung', { x: h.x, y: h.y, zx: g.x, zy: g.y }); Object.assign(h, sicherNeben(h, g, 0.6)); h.weg = []; l = [g]; } else if ((f.geduld ??= 8) > 0) { f.geduld--; h.schutzBis = Math.max(h.schutzBis, s.zeit + f.rest * TAKT); return true; } }
  if (l.length) { const g = f.art === 'punktstoss' ? l.reduce((a, b) => (b.lp > a.lp ? b : a)) : f.art === 'windrad' ? l.reduce((a, b) => ((f.schon.get(b.nr) ?? 0) < (f.schon.get(a.nr) ?? 0) ? b : a)) : l[f.i++ % l.length]; f.schon.set(g.nr, (f.schon.get(g.nr) ?? 0) + 1); h.winkel = Math.atan2(g.y - h.y, g.x - h.x); s.melde('ausholen', h); s.melde('hieb', { x: g.x, y: g.y, von: h }); h.kette.abgeleitet(g, h.schaden * f.faktor, 'held'); }
  if (--f.rest <= 0) h.sturm = null; return true;
}
/** Um wie viel schneller die Tiere eines Helden zubeißen. */
const hatz = (s) => 1 + (s.held?.rausch?.daten.rudelTempo ? stufe(s.held.rausch.daten.rudelTempo, s.held.rausch.stufe) : 0);

/** Verhalten der besonderen Mitkämpfer. */
export const EIGEN = {
  /** Trugbild des Schattenwechsels: steht nur da, bis es zerfällt. */
  trugbild(spiel, s) { if (!s.bild.lebt || spiel.zustand !== 'welle') s.weg = true; },
  /** Schattenpartner: nur Grundangriffe, ohne Ausrüstung und Folgen. */
  partner(spiel, s, dt) {
    const h = s.held; if (!h.lebt || spiel.zustand !== 'welle') { s.weg = true; return; } const r = Math.max(0.9, h.reichweite), g = spiel.gegner.aktiv.filter((q) => h.erreicht(q)).sort((a, b) => weit(a, s) - weit(b, s))[0]; if (!g || weit(g, s) > 7) return; s.winkel = Math.atan2(g.y - s.y, g.x - s.x);
    if (weit(g, s) > r) { s.x += Math.cos(s.winkel) * h.lauf * dt; s.y += Math.sin(s.winkel) * h.lauf * dt; return; } if (s.warte > 0) return; s.warte = s.takt; if (h.daten.geschoss) melde(h, 'schuss', s, { zx: g.x, zy: g.y, flug: g.daten.flug, farbe: '#c0b0ff' }); else melde(h, 'stich', g, { farbe: '#c0b0ff' }); h.kette.abgeleitet(g, s.schaden, h.daten.typ);
  },
  geschuetz(spiel, s) {
    if (s.warte > 0) return; const g = spiel.gegner.aktiv.filter((q) => spiel.zielbar(q) && weit(q, s) <= s.weite).sort((a, b) => a.rest - b.rest)[0]; if (!g) return;
    s.warte = s.takt; s.winkel = Math.atan2(g.y - s.y, g.x - s.x); melde(s.held, 'schuss', s, { zx: g.x, zy: g.y, flug: g.daten.flug, farbe: s.farbe }); s.held.kette.abgeleitet(g, s.schaden, 'normal'); s.held.talent.eigen.auf('kunst', 'geschuetz', { g, q: s });
  },
  gefaehrte(spiel, s, dt) {
    const h = s.held; if (!h.lebt || !spiel.helden.includes(h)) { s.weg = true; return; }
    let ziel = null, jagt = hatz(s) > 1, um = jagt ? 5.5 : 4.2, nah = um + (jagt ? 3 : 0); for (const g of spiel.gegner.aktiv) if (spiel.zielbar(g) && !g.daten.flug && weit(g, h) <= um) { const a = weit(g, s) - (g === h.ziel ? 1.5 : 0) + (jagt && g.rest >= 5 ? 3 : 0); /* auf der Hatz zuerst, wer fast durch ist */ if (a < nah) { nah = a; ziel = g; } }
    if (ziel?.nr !== s.beisst) { s.beisst = ziel?.nr; s.zeitpunkt = spiel.zeit + 1; s.warte = Math.min(s.warte, 0.2); } // neues Ziel: kurzer Spurt, sofort zubeißen
    const a = h.winkel + 2.5 + s.platz * 1.4, p = ziel ?? { x: h.x + Math.cos(a) * 0.9, y: h.y + Math.sin(a) * 0.9 }, l = weit(p, s); if (l > 0.12) s.winkel = Math.atan2(p.y - s.y, p.x - s.x);
    if (l > (ziel ? 0.65 : 0.12)) { const w = Math.min(l, (ziel && (jagt || s.zeitpunkt > spiel.zeit) ? 5.4 : 3.6) * dt); s.x += Math.cos(s.winkel) * w; s.y += Math.sin(s.winkel) * w; } else if (ziel && s.warte <= 0) { s.warte = 1 / hatz(s); spiel.melde('hieb', { x: ziel.x, y: ziel.y, von: h }); h.kette.abgeleitet(ziel, s.schaden * (h.talent.eigen.auf('biss', s, ziel) ?? 1), 'normal'); }
  },
  herde(spiel, s, dt) {
    if ((s.wartet -= dt) > 0) return; const p = s.bahn[s.i]; if (!p) { s.weg = true; return; }
    const v = s.bahn[s.i - 1], a = Math.atan2(p.y - v.y, p.x - v.x), qx = p.x - Math.sin(a) * s.seit, qy = p.y + Math.cos(a) * s.seit, l = Math.hypot(qx - s.x, qy - s.y), w = 5.2 * dt; s.winkel = Math.atan2(qy - s.y, qx - s.x); if (l <= w + 0.05) { s.x = qx; s.y = qy; s.i++; } else { s.x += Math.cos(s.winkel) * w; s.y += Math.sin(s.winkel) * w; }
    for (const g of spiel.gegner.aktiv) if (spiel.zielbar(g) && !g.daten.flug && weit(g, s) < (s.breit ?? 0.7) && !s.schon.has(g.nr)) { s.schon.add(g.nr); spiel.melde('bash', { x: g.x, y: g.y }); spiel.schiebe(g, s.felder, 5); spiel.betaeube(g, s.betaeubt); s.held.kette.abgeleitet(g, s.schaden, 'normal'); }
  },
  ...EIGEN5, ...EIGEN3,
};
/** Eine Mine wartet auf den ersten Bodengegner. */
export function mineSchritt(spiel, z) {
  const h = z.held; if (!spiel.gegner.aktiv.some((g) => spiel.zielbar(g) && !g.daten.flug && weit(g, z) <= 0.5)) return; z.rest = 0; spiel.melde('explosion', { x: z.x, y: z.y, r: z.radius });
  for (const g of h.kette.umkreis(z.x, z.y, z.radius)) { spiel.betaeube(g, z.betaeubt); h.entzuende(g); h.kette.abgeleitet(g, z.schaden); } if (h === spiel.haupt) spiel.heldenbau.ereignis('mine', { x: z.x, y: z.y }); h.talent.eigen.auf('kunst', 'mine', { z });
}
/** Zusatzeffekte je Treffer, gleiche Form wie WIRKUNG in treffer.js. `false` heißt: diesmal ist nichts passiert. */
export const KUNSTTREFFER = {
  dreischlag(k, ziel, e, echt, menge) { if (!k.jeder(e)) return false; const h = k.held; k.spiel.melde('kunst', { form: 'schlag', x: ziel.x, y: ziel.y, farbe: '#ffd86a' }); h.heile(h.maxLp * e.heilt); k.abgeleitet(ziel, menge * e.anteil, 'held'); },
  ohrwurm(k, ziel, e, echt, menge) { if (!k.jeder(e)) return false; const { x, y } = ziel; k.spiel.melde('kunst', { form: 'klang', x, y, r: e.radius, farbe: '#ff9ad8' }); for (const g of k.umkreis(x, y, e.radius)) { if (!g.daten.immun) k.spiel.bremse(g, e.bremse, e.dauer); k.abgeleitet(g, e.schaden + menge * 0.3); } },
  ...TREFFER5,
};
