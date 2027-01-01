// Kleine Helfer, die sich alle Künste der Helden teilen. Ohne Grafik.
export const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** Abstand eines Punkts von einer Strecke. */
export const neben = (p, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, q = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - ax - dx * q, p.y - ay - dy * q); };
/** Wert für einen Rang. */
export const stufe = (v, n) => (Array.isArray(v) ? v[n - 1] : v);
export const melde = (h, form, p, e = {}) => h.spiel.melde('kunst', { form, x: p.x, y: p.y, ...e });
/** Stellt einen Mitkämpfer auf. `eigen` bestimmt, wie er sich verhält. */
export const rufe = (h, eigen, x, y, e) => h.spiel.schatten.hole({ held: h, eigen, x, y, knall: 0, asche: null, folgt: null, flaeche: 0, warte: 0, winkel: 0, ziel: null, ...e });
/** Angriffstürme in der Nähe des Helden. */
export const tuerme = (h, r) => h.spiel.tuerme.filter((t) => t.daten.typ && !t.daten.held && weit(t, h) <= r);
/** Alles, was wie eine Mauer steht: Türme und Barrikaden, keine Bodenfallen. */
export const mauern = (h, r) => h.spiel.tuerme.filter((t) => !t.daten.boden && weit(t, h) <= r);
/** Merkt den stärkeren Zuschlag auf jeden Schaden. */
export const mehr = (s, g, wert, dauer) => { if (g.malBis > s.zeit && g.mal > wert) return; g.mal = wert; g.malBis = s.zeit + dauer; };
/** Der Weg der Läufer als Punkte in Kachelmitte. */
const mitte = ([x, y]) => ({ x: x + 0.5, y: y + 0.5 });
export const wegpunkte = (s) => s.feld.weg().map(mitte);
/** Alle Wege: der zweite bei zwei Eingängen, bei „Wechselnde Fronten“ die der nächsten Angriffe. */
export const allewege = (s) => s.feld.wege().map((w) => w.map(mitte));

/** Der Kandidat mit den meisten Gegnern im Umkreis r. Zählt dieselben Gegner wie `Spiel.umkreis`, bei Gleichstand gewinnt der erste. Legt keine Listen an. */
export function dichteste(kandidaten, alle, r) {
  let beste = null, hoch = -1; const innen = r * r * (1 - 1e-9), aussen = r * r * (1 + 1e-9);
  for (const k of kandidaten) {
    let n = 0; for (const g of alle) { if (g.weg || g.liegt > 0) continue; const x = g.x - k.x, y = g.y - k.y, d = x * x + y * y; if (d <= innen || (d <= aussen && Math.hypot(x, y) <= r)) n++; }
    if (n > hoch) { hoch = n; beste = k; }
  }
  return beste;
}
/** Alle Stellen, an denen ein Weg abbiegt. */
export const kehren = (s) => allewege(s).flatMap((w) => w.filter((p, i) => i > 0 && i < w.length - 1 && (p.x - w[i - 1].x !== w[i + 1].x - p.x || p.y - w[i - 1].y !== w[i + 1].y - p.y)));
