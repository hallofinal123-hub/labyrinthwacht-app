// Zwei Hinweise beim Bauen: Der Weg ist noch zu kurz, oder ein Turm erreicht ihn kaum. Ohne Grafik, damit es sich prüfen lässt.
import { feldFuer } from './frontfeld.js';
const AB = 3, BIS = 30, JE = 0.08, KURZ = 2, KAUM = 2, MAUERN = 4; // ab der dritten geschafften Welle, der Weg soll je Welle 8 % länger werden, bis zum Doppelten, höchstens zwei Wegfelder in Reichweite
const RUND = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], urlaengen = new WeakMap();
/** Weglänge ohne jede Mauer. */
const urlaenge = (s) => { if (!urlaengen.has(s)) urlaengen.set(s, feldFuer(s.daten.karte).laenge()); return urlaengen.get(s); };
const wegfelder = (s) => s.feld.wege().flat();
/** So viele Wegfelder liegen in Reichweite. */
export const erreicht = (s, t, r = s.reichweite(t)) => wegfelder(s).filter(([x, y]) => Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y) <= r).length;

/** Freie Plätze, an denen Mauern den Weg am meisten verlängern. Ein Durchgang bewertet alle, danach zählt nur, was zusammen noch hilft. */
export function mauerplaetze(s, zahl = MAUERN) {
  const f = feldFuer(s.daten.karte), l = [], alle = []; f.zu.set(s.feld.zu); if (s.feld.routen) f.stelleAktiv(s.feld.aktiv); f.setze(...f.start, false); let da = f.laenge();
  const weg = f.weg(), schritt = weg.length > 130 ? 2 : 1, kand = new Set(weg.filter((_, i) => i % schritt === 0).flatMap(([x, y]) => [[0, 0], [1, 0], [-1, 0]].map(([a, b]) => `${x + a},${y + b}`)));
  for (const q of kand) { const [x, y] = q.split(',').map(Number), p = f.pruefe(x, y, []); if (p.ok) alle.push([f.laenge(p.fluss) + 0.05 * RUND.filter(([a, b]) => !f.innen(x + a, y + b) || f.zu[f.i(x + a, y + b)]).length, x, y]); }
  for (const [, x, y] of alle.sort((a, b) => b[0] - a[0]).slice(0, zahl * 6)) { if (l.length >= zahl) break; const p = f.pruefe(x, y, []), n = p.ok ? f.laenge(p.fluss) : 0; if (n > da - 0.01 && (n > da + 0.5 || !l.length)) { f.setze(x, y, true, p.fluss); da = n; l.push([x, y]); } }
  return l;
}

/** Ein besserer freier Platz für diesen Turm: möglichst nah am alten, mit viel Weg in Reichweite. Der Weg selbst bleibt frei. */
export function bessererPlatz(s, t, r = s.reichweite(t)) {
  const weg = wegfelder(s), zahl = (u, v) => { let n = 0; for (const [a, b] of weg) if (Math.hypot(a + 0.5 - u, b + 0.5 - v) <= r) n++; return n; }, belegt = new Set(weg.map(String)); let best = null, wert = erreicht(s, t, r) + 2;
  for (let y = 0; y < s.feld.h; y++) for (let x = 0; x < s.feld.b; x++) { const k = s.feld.i(x, y); if (s.feld.zu[k] || s.feld.sperre[k] || belegt.has(`${x},${y}`)) continue; const w = zahl(x + 0.5, y + 0.5) - Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y) * 0.1; if (w > wert) { wert = w; best = [x, y]; } }
  return best;
}

/** Hinweise zum Aufbau, der dringendste zuerst. */
export function bauhinweise(s) {
  const l = []; if (s.welle < AB || s.welle >= BIS || s.zustand !== 'bauen') return l; const block = Math.floor(s.welle / 5);
  const fern = s.tuerme.filter((t) => t.daten.typ && !t.daten.held && !t.daten.boden && !t.daten.nurluft).map((t) => [erreicht(s, t), t]).filter(([n]) => n <= KAUM).sort((a, b) => b[1].bezahlt - a[1].bezahlt || a[0] - b[0])[0];
  if (fern && bessererPlatz(s, fern[1])) l.push({ art: 'bauhinweis', id: `fern-${fern[1].x}-${fern[1].y}-${block}`, held: s.held, fehlt: 'platz', turm: fern[1], felder: fern[0], wert: 8 });
  if (s.gold >= 4 * s.daten.tuerme.barrikade.kosten && s.feld.laenge() < urlaenge(s) * Math.min(KURZ, 1 + JE * s.welle)) l.push({ art: 'bauhinweis', id: `mauer-${block}`, held: s.held, fehlt: 'mauer', wert: 7 });
  return l;
}
export const bauhinweis = (s) => bauhinweise(s)[0] ?? null;
