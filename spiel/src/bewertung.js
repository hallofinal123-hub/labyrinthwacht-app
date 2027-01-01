// Was ein Teil einem Helden bringt, gerechnet mit den Regeln des Helden statt mit dem Goldwert. Ohne Grafik.
// Pfeile, Heldenzeilen, „Beste anlegen“ und die Vorschläge nach der Welle fragen alle hier nach.
import { stilVon } from './spielstil.js';
import { lies } from './ausruestung.js';

/** Diese Wirkungen sind reiner Schaden und stecken ganz in der Angriffskraft. Alle übrigen zählen als Sonderwirkung. */
const REINER_SCHADEN = new Set(['krit', 'doppel', 'sternenlicht', 'spalten', 'feuer', 'gift', 'einschlag', 'spaltwelle', 'gewitter', 'komet', 'falkenstoss', 'dornenfeld']);
/** Kennwerte, die `miss` erfasst. Was ein Teil sonst noch kann, lässt sich nicht in Zahlen vergleichen. */
const GEMESSEN = new Set(['name', 'gruppe', 'zeichen', 'farbe', 'farbe2', 'seltenheit', 'preis', 'laden', 'rang', 'effekte', 'platz', 'satz', 'text', 'neu', 'fuer', 'teurer', 'fluch', 'veredelt', 'schaden', 'wucht', 'tempo', 'grundzeit', 'lauf', 'ruestung', 'lp', 'lpReg', 'mana', 'manaReg', 'ausweichen', 'zauberkraft', 'eile', 'reichweite', 'nahweite', 'standkraft', 'panzerkraft', 'laufkraft', 'raub', 'glut']);
/** Wie viel Angriff, Haltbarkeit und Zauberei einem Helden wert sind. */
const NEIGUNG = { nah: { kraft: 0.9, halt: 0.7, zauber: 0.35 }, fern: { kraft: 1, halt: 0.35, zauber: 0.4 }, int: { kraft: 0.7, halt: 0.35, zauber: 0.8 } };
/** Darunter gilt eine Änderung als „kaum anders“. */
export const KAUM = 0.012;

/** Schaden je Sekunde, den die Treffereffekte im Schnitt gegen ein Ziel dazugeben. */
function effektschaden(h) {
  const takt = 1 / h.intervall, menge = h.schaden; let n = h.glut?.schaden ?? 0;
  for (const e of h.effekte) {
    if (e.art === 'seelen') continue; let oft = takt * (e.chance ?? 1) / (e.jeder ?? 1); if (e.abkling) oft = 1 / (1 / Math.max(oft, 1e-6) + e.abkling); if (e.alle) oft = 1 / e.alle;
    if (e.art === 'krit') n += e.nur ? oft * menge * (e.faktor - 1) * 0.5 : oft * menge * (e.faktor - 1); else if (e.art === 'gift') n += e.jeSekunde * Math.min(e.max ?? 1, Math.max(1, e.dauer * takt)); else if (['doppel', 'sternenlicht', 'falkenstoss', 'spaltwelle'].includes(e.art)) n += oft * menge * e.anteil; else if (e.art === 'spalten') n += oft * menge * e.anteil * (h.daten.geschoss ? e.fern ?? 1 : 1) * 0.6;
    else if (e.schaden && !e.helfer && !['schatten', 'helferruf', 'nachhall', 'aschestoss', 'nachbrand', 'sternregen', 'landung'].includes(e.art)) n += oft * e.schaden * (e.art === 'blitz' ? 1.5 : 1);
  } return n;
}

/** Alle Kennwerte, nach denen verglichen wird. */
export const miss = (h) => { const kraft = h.schaden / h.intervall * (1 + (h.standkraft ?? 0)) + effektschaden(h); return { kraft, leben: h.maxLp, ruestung: h.ruestung, zauber: h.zauberkraft, eile: h.eile, weite: h.reichweite, lauf: h.lauf, reg: h.lpReg + Math.min(kraft, 900) * h.raub * 0.4, mana: h.maxMana, mreg: h.manaReg, aus: h.ausweichen, saetze: Object.values(h.satz.zahl).reduce((a, n) => a + (n > 1 ? n - 1 : 0), 0) }; };

/** Eine einzige Zahl daraus. Unterschiede sind grob Anteile: 0,1 heißt rund zehn Prozent besser. */
function punkte(h, m) {
  const w = NEIGUNG[h.daten.haupt === 'int' ? 'int' : h.daten.geschoss ? 'fern' : 'nah'], g = stilVon(h).gewicht, halt = m.leben * (1 + Math.max(0, m.ruestung) * 0.06) / (1 - m.aus) + m.reg * 12;
  return w.kraft * g.kraft * Math.log(m.kraft) + w.halt * g.halt * Math.log(halt) + w.zauber * g.zauber * Math.log((1 + m.zauber) / (1 - m.eile)) + m.weite * 0.12 + m.lauf * 0.05 + Math.log(m.mana) * 0.1 + Math.log(1 + m.mreg) * 0.12 + m.saetze * 0.04;
}

/** Hat ein Teil Wirkungen, die sich nicht in Zahlen fassen lassen? */
export function sonder(h, code) {
  const d = code && h.ding(code); if (!d) return 0; const alle = h.spiel.daten.gegenstaende.effekte, e = (d.effekte ?? []).map((k) => (typeof k === 'string' ? alle[k] : k)).filter((q) => !REINER_SCHADEN.has(q.art));
  return e.length + Object.keys(d).filter((k) => d[k] && !GEMESSEN.has(k) && !(k === 'luft' && h.daten.geschoss)).length;
}
/** Geschätzter Wert dieser Wirkungen. Damit wird nur sortiert, behauptet wird damit nichts. */
function schaetzung(h, code) { const n = sonder(h, code); if (!n) return 0; const d = h.ding(code), passend = d.fuer && d.fuer.length < 20 ? (d.fuer.includes(h.id) ? 1.25 : 0.6) : 1; return Math.min(0.32, (0.04 + d.preis / 5200) * passend * (n > 1 ? 1.2 : 1)); }

/** Rechnet kurz mit einer anderen Ausrüstung. Danach steht alles wie vorher. */
export function mitTasche(h, tasche, f) { const alt = h.tasche, { lp, mana } = h; h.tasche = tasche; h.rechne(); try { return f(h); } finally { h.tasche = alt; h.rechne(); h.lp = lp; h.mana = mana; } }

const lager = new WeakMap();
/** Merkt sich Ergebnisse, solange sich am Helden nichts ändert, was in die Werte eingeht. */
function gemerkt(h, schluessel, f) {
  const stand = `${h.tasche}|${h.stufe}|${h.gelernt}|${h.meister}|${h.bonus.str},${h.bonus.agi},${h.bonus.int}|${Object.values(h.vollendet)}|${h.rausch ? 1 : 0}|${h.stil}|${h.spiel.welle}|${h.seelen}`; let l = lager.get(h); if (l?.stand !== stand) lager.set(h, l = { stand, m: new Map() });
  if (!l.m.has(schluessel)) l.m.set(schluessel, f()); return l.m.get(schluessel);
}

/** Was sich ändert, wenn `code` auf `platz` liegt: Kennwerte vorher und nachher, Punkte und Urteil. */
export function wechsel(h, code, platz) {
  return gemerkt(h, `${code}>${platz}`, () => {
    const alt = h.tasche[platz], neu = [...h.tasche]; neu[platz] = code; const vor = miss(h), nach = mitTasche(h, neu, miss), zahlen = punkte(h, nach) - punkte(h, vor), a = sonder(h, code), b = sonder(h, alt), art = lies(code).basis === (alt && lies(alt).basis);
    // Mit Sonderwirkung auf einer Seite zählt nur, was eindeutig ist: Zahlen und Wirkung zeigen in dieselbe Richtung.
    const urteil = !a && !b || art ? (zahlen > KAUM ? 'besser' : zahlen < -KAUM ? 'schlechter' : 'gleich') : a && !b ? (zahlen >= -0.002 ? 'besser' : 'anders') : b && !a ? (zahlen <= 0.002 ? 'schlechter' : 'anders') : 'anders';
    return { platz, alt, vor, nach, zahlen, plus: zahlen + schaetzung(h, code) - schaetzung(h, alt), urteil, gewinnt: a > 0 && !art, verliert: b > 0 && !art };
  });
}
/** Der Platz, auf dem ein Teil am meisten bringt, sonst null. Ein freier Platz geht vor, wenn das Teil dort nützt. */
export function besterWechsel(h, code) {
  let b = null; for (const p of h.plaetzeFuer(code)) { const w = wechsel(h, code, p); if (!b || (!w.alt && b.alt && w.plus > 0) || (w.plus > b.plus && !(!b.alt && b.plus > 0 && w.alt))) b = w; } return b;
}
/** Löst der Wechsel den wirkenden Set-Bonus des alten Teils auf? */
export const stoertSet = (h, w) => { const s = w.alt && h.ding(w.alt).satz; return !!s && h.satz.zahl[s] > 1; };

/** Verteilt das Lager auf die genannten Helden: Jedes Teil geht dorthin, wo es am meisten bringt. Liefert, was angelegt wurde. */
export function verteile(helden, { ab = 0.02, nur = null, sicher = false, ohne = null } = {}) {
  const getan = []; for (let runde = 0; runde < 40; runde++) {
    let b = null; for (const h of helden) h.lager.forEach((c, i) => { if (!c || (nur && c !== nur) || ohne?.has(c)) return; const w = besterWechsel(h, c); if (!w || w.plus <= ab || stoertSet(h, w) || (sicher && w.urteil !== 'besser') || (b && w.plus <= b.w.plus)) return; b = { h, i, w, code: c }; });
    if (!b || !b.h.legeAn(b.i, b.w.platz)) break; getan.push({ held: b.h, code: b.code, w: b.w }); if (nur) break;
  } return getan;
}
