// Wohin eine Heldenfähigkeit am besten geht: Bahn, Bodenfläche, Landeplatz, freie Gruppe. Reine Rechnung ohne Grafik.
import { dichteste, neben, weit } from './kunsthilfe.js';

const festSeit = (s, g) => Math.max(g.betaeubt, g.haltBis - s.zeit, g.fadenBis - s.zeit, 0);
/** Laufrichtung und Tempo, so wie der Gegner jetzt unterwegs ist. */
const tempo = (s, g) => (g.rueck > 0 ? 0 : g.daten.tempo * g.eile * g.bremse * (g.bannRest > 0 ? 1 - g.bann : 1));

/** Punkte auf dem Weg, an denen ein Läufer in den nächsten Sekunden sein wird, je halbe Sekunde einer. */
export function bahnpunkte(s, g, dauer) {
  const l = [], v = tempo(s, g), f = s.feld; let ruhe = festSeit(s, g), x = g.x, y = g.y; if (g.daten.flug) { for (let t = 0; t <= dauer; t += 0.5) { const w = v * Math.max(0, t - ruhe); l.push({ x: x + Math.cos(g.winkel) * w, y: y + Math.sin(g.winkel) * w }); } return l; }
  let k = g.zielKachel, e = g.etappe; for (let t = 0; t <= dauer; t += 0.5) {
    l.push({ x, y }); let rest = ruhe >= 0.5 ? 0 : v * (0.5 - ruhe); ruhe = Math.max(0, ruhe - 0.5);
    while (rest > 0 && k >= 0) { const zx = k % f.b + 0.5, zy = Math.floor(k / f.b) + 0.5, d = Math.hypot(zx - x, zy - y); if (d > rest) { x += (zx - x) / d * rest; y += (zy - y) / d * rest; break; } x = zx; y = zy; rest -= d; if (k === f.i(...f.etappen[e])) { if (f.endet(e)) return l; e++; } const n = f.fluss[e].naechste[k]; if (!(n >= 0)) return l; k = n; }
  }
  return l;
}
/** Der Ort, an dem eine Bodenfläche die meiste Laufzeit der Gegner einfängt. Wer schon festsitzt, zählt weniger. Hält sie jeden nur einmal fest, zählt vor allem, wie viele hineinlaufen. */
export function flaechenort(h, f, nah, dauer, einmal = false) {
  const s = h.spiel, r = f.radius, spuren = s.gegner.aktiv.filter((g) => s.zielbar(g) && weit(g, h) <= f.reichweite + 4).slice(0, 60).map((g) => ({ p: bahnpunkte(s, g, dauer), w: (festSeit(s, g) > 1 && einmal ? 0.4 : 1) * (einmal && g.daten.flug ? 0 : 1) }));
  const orte = nah.slice(0, 14).flatMap((g) => bahnpunkte(s, g, 3)).filter((p, i) => i % 2 === 0 && weit(p, h) <= f.reichweite + 0.3); let bester = null, hoch = 0;
  for (const o of [...nah.slice(0, 20), ...orte]) { let n = 0; for (const { p, w } of spuren) { let z = 0; for (const q of p) if (weit(q, o) <= r) z++; if (z) n += w * (einmal ? 3 + Math.min(z, 4) * 0.5 : z); } if (n > hoch) { hoch = n; bester = o; } }
  return bester ? { x: bester.x, y: bester.y } : null;
}
/** Die Richtung, in der eine Bahn die meisten trifft. Bei Gleichstand die, auf der sie dem Helden näher sind. */
export function besteBahn(h, nah, lang, breit, darf = () => true) {
  const l = h.spiel.gegner.aktiv.filter((g) => !g.weg && !(g.liegt > 0) && darf(g) && weit(g, h) <= lang + breit); let beste = 0, hoch = -Infinity;
  for (const z of nah) for (const v of [-0.12, 0, 0.12]) { const a = Math.atan2(z.y - h.y, z.x - h.x) + v, ex = h.x + Math.cos(a) * lang, ey = h.y + Math.sin(a) * lang; let n = 0; for (const g of l) if (neben(g, h.x, h.y, ex, ey) < breit) n += 1 - weit(g, h) * 0.001; if (n > hoch + 1e-9) { hoch = n; beste = a; } }
  return beste;
}
/** Die Richtung, in der ein Kegel die meisten trifft. */
export function besterKegel(h, nah, halb) {
  let beste = 0, hoch = -1; const winkel = nah.map((g) => Math.atan2(g.y - h.y, g.x - h.x)); for (const m of winkel) for (const v of [0, -halb * 0.5, halb * 0.5, -halb * 0.98, halb * 0.98]) { const a = m + v; let n = 0; for (const b of winkel) if (Math.abs(((b - a + Math.PI * 5) % (Math.PI * 2)) - Math.PI) <= halb) n++; if (n > hoch) { hoch = n; beste = a; } }
  return beste;
}
/** Die dichteste Gruppe unter denen, die noch nicht länger festsitzen. Sitzen alle fest, zählt wieder jeder. */
export function freieGruppe(h, nah, r) {
  const s = h.spiel, frei = nah.filter((g) => festSeit(s, g) < 0.5); return frei.length ? dichteste(frei, s.gegner.aktiv.filter((g) => festSeit(s, g) < 0.5), r) : dichteste(nah, s.gegner.aktiv, r);
}
/** Ein begehbarer Platz neben dem Ziel. `hinter` heißt: dort, wo es herkommt. Nie in einer Mauer, nie außerhalb. */
export function sicherNeben(h, g, abstand) {
  const f = h.spiel.feld, geht = (x, y) => { const kx = Math.floor(x), ky = Math.floor(y); if (!f.innen(kx, ky)) return false; const i = f.i(kx, ky); return !f.zu[i]; };
  for (const v of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const a = g.winkel + v, x = g.x - Math.cos(a) * abstand, y = g.y - Math.sin(a) * abstand; if (geht(x, y)) return { x, y }; }
  if (geht(g.x, g.y)) return { x: g.x, y: g.y }; let bester = null, nah = Infinity; for (let y = Math.floor(g.y) - 3; y <= g.y + 3; y++) for (let x = Math.floor(g.x) - 3; x <= g.x + 3; x++) if (geht(x, y)) { const d = Math.hypot(x + 0.5 - g.x, y + 0.5 - g.y); if (d < nah) { nah = d; bester = { x: x + 0.5, y: y + 0.5 }; } } return bester ?? { x: h.x, y: h.y };
}
