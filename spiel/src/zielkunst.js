// Zielwahl der Türme im Feinen: wer schon verloren ist, wer noch frisch ist, wo ein Läufer gleich steht. Reine Rechnung ohne Grafik.
import { schaden } from './regeln.js';

/** Darf dieser Turm diesen Gegner überhaupt treffen? Manche schießen nicht nach oben, das Himmelsfeuer nur dorthin. */
export const trifftArt = (d, g) => (g.daten.flug ? !!d.luft : !d.nurluft);
/** So viele Geschosse hat eine Salve. Beim Himmelsfeuer wächst sie mit der Stufe. */
export const salvenzahl = (d, stufe) => d.raketen?.[stufe] ?? d.salve ?? 1;
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Ein Einzelschuss, der nur Schaden macht: Nur bei ihm ist ein Treffer auf einen Verlorenen ganz umsonst. */
const nurSchaden = (d) => d.tempo && !d.flaeche && !d.umkreis && !d.bremse && !d.gift && !d.bruch && !d.zieht && !d.seele;
/** Was ein Schuss voraussichtlich anrichtet. Kritische Treffer zählen nicht mit, sonst hält der Turm zu früh inne. */
export function rechneSchuss(s, t, g, anteil = 1) {
  const d = t.daten; if (g.daten.immun && d.typ === 'magie') return 0;
  return (g.platten > 0 ? 1 - g.daten.kann.minder : 1) * schaden(s.daten.kampf.matrix, s.turmSchaden(t) * anteil * (g.daten.flug ? d.flugbonus ?? 1 : 1) * s.bosskraft(g, t), d.typ, g.daten.ruestung, g.wert - g.bruch);
}
/** Dasselbe für den Grundangriff eines Helden, ohne alles, was er vielleicht auslöst. */
export const heldenschuss = (s, h, g, anteil) => (g.daten.immun && h.daten.typ === 'magie' ? 0 : schaden(s.daten.kampf.matrix, h.hieb * anteil, h.daten.typ, g.daten.ruestung, g.wert - g.bruch));
/** Fallen genug Geschosse in der Luft auf diesen Gegner, um ihn zu töten? Wer einen Schild hat oder aufsteht, ist nie verloren. */
export const verloren = (s, g) => g.naht >= (g.lp + g.huelle) * 1.02 && !s.geschuetzt(g) && !(g.daten.untot && !g.stand);
const fest = (s, g) => g.betaeubt > 0.1 || g.haltBis > s.zeit || g.fadenBis > s.zeit;

/** Zuschlag für die Zielwahl. Kleine Werte verschieben nur innerhalb der gewählten Reihenfolge, große gehen vor. */
export function eile(s, t, g) {
  const d = t.daten; let n = 0;
  if (nurSchaden(d) && verloren(s, g)) n -= 2e5;
  if (d.flugziel && g.daten.flug) n += 1e5; if (d.flugboss) n += g.daten.leben ? 1e6 : g.elite ? 1e5 : 0;
  if (d.starr && !d.ziele && fest(s, g)) n -= 500;
  // Zähes Gift: Anführer und Bosse werden nachgelegt, sobald ihres ausläuft, dazwischen kommen andere an die Reihe.
  if (d.zaehe && (g.daten.leben || g.elite) && g.giftzeit < 1.5) n += 3000;
  if (d.umkreis && t.warte <= 0 && (d.gift || d.bruch)) for (const q of s.gegner.aktiv) if (!q.weg && weit(q, g) <= d.umkreis && (d.gift ? q.giftzeit <= 1 : q.bruchzeit <= 1)) n += 1.5;
  return n;
}
/** Die übrigen Ziele einer Salve: verschiedene Gegner, Flieger zuerst beim Fliegerjäger, Verlorene zuletzt, sonst nach der Einstellung am Turm. */
export function nebenziele(s, t, erstes, zahl) {
  const r = s.reichweite(t), d = t.daten; if (zahl < 1) return [];
  return s.gegner.aktiv.filter((n) => n !== erstes && s.zielbar(n) && trifftArt(d, n) && s.trifftBei(t, n, r)).map((g) => [eile(s, t, g) + s.zielwert(t, g), g]).sort((a, b) => b[0] - a[0]).slice(0, zahl).map((q) => q[1]);
}
/** Wohin jemand läuft, wenn er einfach geradeaus weitergeht. An einer Kurve liegt der Schuss daneben, das ist Absicht. */
export function vorhalt(s, g, zeit) {
  if (g.daten.flug || g.betaeubt > zeit || g.haltBis > s.zeit || g.rueck > 0) return g;
  const v = g.daten.tempo * g.eile * g.bremse * Math.max(0, zeit - Math.max(0, g.betaeubt)); return { x: g.x + Math.cos(g.winkel) * v, y: g.y + Math.sin(g.winkel) * v };
}
/** Nächster Sprung eines Blitzes: lieber dorthin, wo es noch weitergeht, und erst zuletzt zu Golems, die Magie nicht spüren. */
export function folgeziel(s, x, y, weite, darf, meidetGolems, uebrig) {
  let bester = null, hoch = -Infinity; const l = s.gegner.aktiv.filter((n) => !n.weg && !(n.liegt > 0) && darf(n) && Math.hypot(n.x - x, n.y - y) <= weite * 2);
  for (const n of l) { const a = Math.hypot(n.x - x, n.y - y); if (a > weite) continue; const golem = meidetGolems && n.daten.immun, weiter = uebrig > 1 && l.some((q) => q !== n && weit(q, n) <= weite && !(meidetGolems && q.daten.immun)); const w = (golem ? -100 : 0) + (weiter ? 10 : 0) - a; if (w > hoch) { hoch = w; bester = n; } }
  return bester;
}
/** Einschlagpunkt eines Mörsers: so vorgehalten, dass das Ziel und möglichst viele aus seinem Trupp in der Fläche liegen. */
export function einschlag(s, t, g, zeit) {
  const r = t.daten.flaeche * 0.92, ort = (q) => { const p = vorhalt(s, q, zeit); return { x: p.x, y: p.y }; }, z = ort(g), nah = s.gegner.aktiv.filter((q) => q !== g && !q.weg && !q.daten.flug && weit(q, g) <= r * 2.5).map(ort).filter((q) => weit(q, z) <= r * 2);
  let bester = z, hoch = -Infinity; for (const p of [z, ...nah.map((q) => ({ x: (q.x + z.x) / 2, y: (q.y + z.y) / 2 }))]) { const n = nah.reduce((m, q) => m + (weit(q, p) <= r), 0) - weit(p, z) * 0.1; if (n > hoch) { hoch = n; bester = p; } }
  return bester;
}
