// Hilfe zur nächsten Welle: Was fehlt, was der Aufbau schon abdeckt, wo Platz für Abhilfe ist, und der Verlauf der letzten Wellen. Ohne Grafik.
// Lücken rechnet nur wellenblick.js. Hier entsteht kein zweites Urteil und nichts greift ins Spiel ein.
import { flugroute, luecken, zahlwort } from './wellenblick.js';
import { allewege } from './kunsthilfe.js';
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), gross = (t) => t[0].toUpperCase() + t.slice(1);
/** Wie viel das Spiel von sich aus sagt. Der Ausblick bleibt in jeder Stufe offen. */
export const HINWEISE = { aus: 'Aus', kompakt: 'Kompakt', viel: 'Ausführlich' };

/** Lücken gegen die nächste Welle als Vorschläge. Was die frühe Warnung schon sagt (`gesagt`), bleibt weg. */
export function wellenhinweise(s, zahl = 1, gesagt = null) {
  if (s.zustand !== 'bauen' || !s.held || !s.tuerme.some((t) => t.daten.typ)) return []; const n = s.welle + 1, g = s.endlos.zug(n); if (!g) return [];
  return luecken(s, g).filter((l) => l.art !== gesagt).slice(0, zahl).map((l, i) => ({ art: 'luecke', id: `luecke-${l.art}-${Math.floor(s.welle / 5)}`, held: s.held, welle: n, luecke: l, wert: 15 - i }));
}

/** Was der Aufbau gegen diese Gruppen schon leistet. Steht nur da, wo die Gefahr wirklich kommt und keine Lücke bleibt. */
export function gedeckt(s, gruppen, offen = luecken(s, gruppen)) {
  const arten = gruppen.map((g) => s.daten.gegner[g.art]), fehlt = new Set(offen.map((l) => l.art)), l = [];
  if (arten.some((d) => d.unsichtbar) && !fehlt.has('sicht')) l.push('Meuchler werden auf deinem Weg enttarnt.');
  if (arten.some((d) => d.flug) && !fehlt.has('luft')) { const r = flugroute(s), n = s.tuerme.filter((t) => t.daten.typ && t.daten.luft && r.some((p) => weit(p, t) <= s.reichweite(t))).length; l.push(`${gross(zahlwort(n))} Türme treffen Flieger auf ihrer Route.`); }
  return l;
}

/** Freie, erlaubte Plätze neben dem Weg, von denen dieser Turm die Stelle erreicht. Der nächste zuerst. */
export function plaetzeFuer(s, art, ort, zahl = 3) {
  const d = s.daten.tuerme[art], r = d.reichweite + s.daten.tuerme.stufen.reichweite[0], weg = new Set(allewege(s).flat().map((p) => `${Math.floor(p.x)},${Math.floor(p.y)}`)), l = [];
  for (let y = Math.floor(ort.y - r); y <= ort.y + r; y++) for (let x = Math.floor(ort.x - r); x <= ort.x + r; x++) { const n = weit({ x: x + 0.5, y: y + 0.5 }, ort); if (n <= r && s.feld.innen(x, y) && !weg.has(`${x},${y}`) && !s.turmAuf(x, y)) l.push([n, x, y]); }
  const aus = []; for (const [, x, y] of l.sort((a, b) => a[0] - b[0])) { if (aus.length >= zahl) break; if (s.pruefeBau(art, x, y).ok) aus.push([x, y]); } return aus;
}

/** Der erste Turm, der gegen die Lücke hilft und Platz hat. Sagt dazu, was an Gold und Holz noch fehlt. */
export function abhilfe(s, l) {
  for (const art of l.hilft) { const d = s.daten.tuerme[art], plaetze = plaetzeFuer(s, art, l.ort); if (plaetze.length) return { art, name: d.name, gold: s.grundpreis(art), holz: s.bauHolz(art), fehltGold: Math.max(0, Math.ceil(s.grundpreis(art) - s.gold)), fehltHolz: Math.max(0, s.bauHolz(art) - s.holz), plaetze }; }
  return null;
}

/** Höchstens ein nächster Schritt für Neue. `kennt(id)` sagt, was erledigt oder weggewischt ist. */
export function naechsterTipp(s, kennt) {
  if (s.zustand !== 'bauen' || s.welle < 2 || !s.held) return null; const w = s.wacht, neu = s.held.lager.some((c) => c && s.held.neu.has(c));
  const tipp = !kennt('tipp-ausbau') && !s.tuerme.some((t) => t.stufe) && s.tuerme.some((t) => { const p = t.daten.typ && !t.daten.held && s.ausbauPreis(t); return p && s.gold >= p && s.holz >= s.ausbauHolz(t); }) ? 'ausbau'
    : !kennt('tipp-wacht') && !Object.keys(w.benutzt).length && Object.values(w.d.befehle).some((f) => w.energie >= f.kosten) ? 'wacht' : !kennt('tipp-tasche') && neu ? 'tasche' : null;
  return tipp && { art: 'tipp', id: `tipp-${tipp}`, tipp, held: s.held, wert: 1.5 };
}

const PLATZ = 'labyrinth-verlauf', WELLEN = 12, SPIELE = 6;
/** Die letzten Wellen je Spiel. Liegt neben den Spielständen auf dem Gerät und ändert an ihnen nichts. */
export class Verlauf {
  constructor(merke, daten) { this.merke = merke; this.gegner = daten.gegner; let o = null; try { o = JSON.parse(merke(PLATZ) ?? 'null'); } catch { /* beginnt leer */ } this.alle = Array.isArray(o) ? o.filter((q) => typeof q?.lauf === 'string' && Array.isArray(q.wellen)).slice(0, SPIELE) : []; }
  gut(q) { return Number.isInteger(q?.n) && q.n > 0 && Number.isFinite(q.leben) && Array.isArray(q.durch) && q.durch.every(([k, z, v]) => Object.hasOwn(this.gegner, k) && z > 0 && v >= 0); }
  /** Neueste Welle zuerst. Nach dem Laden eines älteren Stands zählt nur, was bis dahin geschah. */
  liste(lauf, bis = Infinity) { return (this.alle.find((q) => q.lauf === lauf)?.wellen ?? []).filter((q) => this.gut(q) && q.n <= bis).sort((a, b) => b.n - a.n); }
  /** Beginnt eine Welle, gilt ein früherer Versuch derselben Welle nicht mehr. */
  beginne(lauf, n) { const e = this.alle.find((q) => q.lauf === lauf); if (!e?.wellen.some((q) => q.n >= n)) return; e.wellen = e.wellen.filter((q) => q.n < n); this.merke(PLATZ, JSON.stringify(this.alle)); }
  /** Am Ende einer Welle. Kam eine früh gerufene Welle erst später durch, wird ihr Eintrag nachgetragen. */
  halte(lauf, s, lohn = null) {
    const je = Object.groupBy(s.endlos.rueckblick.durch, (q) => q.welle ?? s.welle), l = this.liste(lauf, s.welle), von = (n) => Object.entries(Object.groupBy(je[n] ?? [], (q) => q.art)).map(([k, q]) => [k, q.length, q.reduce((m, e) => m + e.leben, 0)]);
    for (const q of l) if (je[q.n] && q.n !== s.welle) q.durch = von(q.n); const alt = l.find((q) => q.n === s.welle), neu = { n: s.welle, durch: alt && !je[s.welle] ? alt.durch : von(s.welle), leben: Math.max(0, s.leben), ...(lohn ? { gold: lohn.summe, splitter: lohn.splitter, holz: s.daten.wellen.holz.jeWelle } : {}) };
    const wellen = [neu, ...l.filter((q) => q.n !== s.welle)].slice(0, WELLEN); this.alle = [{ lauf, wellen }, ...this.alle.filter((q) => q.lauf !== lauf)].slice(0, SPIELE); this.merke(PLATZ, JSON.stringify(this.alle));
  }
}
