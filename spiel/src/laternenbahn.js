// Strecken für den Ritt der letzten Laternen: vom Ziel aus rückwärts über die aktuellen Wege. Ohne Grafik und ohne eigene Wegsuche.
// Eine Bahn ist eine Liste von Kacheln [x, y], das Ziel zuerst. Jede Stelle darauf hat eine Länge ab dem Ziel. Auch Gegner bekommen so eine Stelle,
// deshalb trifft der Zug nur, wer wirklich auf diesem Stück Weg läuft, und nie jemanden auf einer Schleife daneben.
const mitte = ([x, y]) => ({ x: x + 0.5, y: y + 0.5 }), weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Längen ab dem Ziel, je Kachel. Je Bahn nur einmal gerechnet. */
const laengen = new WeakMap();
export function masse(bahn) { let l = laengen.get(bahn); if (!l) { l = [0]; for (let i = 1; i < bahn.length; i++) l.push(l[i - 1] + Math.hypot(bahn[i][0] - bahn[i - 1][0], bahn[i][1] - bahn[i - 1][1])); laengen.set(bahn, l); } return l; }
/** Ort und Richtung (vom Ziel weg) an der Stelle s. */
export function ortVon(bahn, s) {
  const l = masse(bahn); let i = 1; while (i < bahn.length - 1 && l[i] < s) i++; const a = mitte(bahn[i - 1]), b = mitte(bahn[i]), t = Math.min(1, Math.max(0, (s - l[i - 1]) / (l[i] - l[i - 1]))); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, winkel: Math.atan2(b.y - a.y, b.x - a.x) };
}
/** Die Linie bis zur Länge `lang`, für die Vorschau. */
export function stelleAuf(bahn, lang, von = 0) { const l = masse(bahn), p = [ortVon(bahn, von)]; for (let i = 0; i < bahn.length; i++) if (l[i] > von && l[i] < lang) p.push(mitte(bahn[i])); p.push(ortVon(bahn, lang)); return p; }

export class Bahnen {
  constructor(spiel) { this.spiel = spiel; this.fluss = null; }
  /** Alle Bahnen des Felds, neu nach jeder Änderung der Wege. */
  get alle() {
    const f = this.spiel.feld; if (this.fluss === f.fluss) return this.liste; this.fluss = f.fluss; let l;
    if (f.routen) l = f.routen.map((r) => ({ nr: r.nr, name: `${r.tor.name} → ${r.ziel.name}`, ziel: r.ziel.name, zum: r.ziel.zum, punkte: [...f.routenweg(r)].reverse() }));
    else { const w = f.weg(), n = f.nebenweg(), eins = { nr: 0, name: 'Weg zum Ausgang', ziel: 'Ausgang', zum: 'zum Ausgang' }; l = [{ ...eins, punkte: [...w].reverse() }]; if (n?.length > 1) { const k = String(n.at(-1)), i = w.findIndex((p) => String(p) === k); if (i >= 0) l.push({ ...eins, nr: 1, name: 'Zweiter Eingang', punkte: [...n, ...w.slice(i + 1)].reverse() }); } }
    return this.liste = l.filter((b) => b.punkte.length > 1);
  }
  lang(bahn, f) { return Math.min(f.weite, masse(bahn).at(-1)); }

  /** Gegner am Boden auf dieser Bahn bis zur Länge `bis`, mit ihrer Stelle: [[gegner, stelle], ...]. */
  auf(bahn, bis, breite) {
    const f = this.spiel.feld, l = masse(bahn), orte = this.orte(bahn), aus = [];
    for (const g of this.spiel.gegner.aktiv) {
      if (g.daten.flug || g.daten.ding || !this.spiel.zielbar(g)) continue; let q = Infinity, nah = breite; // Gegner laufen zwischen zwei Kacheln: Beide kommen in Frage, die nähere Stelle gilt
      for (const k of g.kachel === g.zielKachel ? [g.kachel] : [g.zielKachel, g.kachel]) for (const i of orte.get(k) ?? []) { const m = mitte(bahn[i]); for (const j of [i - 1, i + 1]) { if (j < 0 || j >= bahn.length) continue; const n = mitte(bahn[j]), dx = n.x - m.x, dy = n.y - m.y, t = Math.min(1, Math.max(0, ((g.x - m.x) * dx + (g.y - m.y) * dy) / (dx * dx + dy * dy))), a = Math.hypot(g.x - m.x - dx * t, g.y - m.y - dy * t); if (a < nah - 1e-9) { nah = a; q = l[i] + (l[j] - l[i]) * t; } } }
      if (q <= bis) aus.push([g, q]);
    }
    return aus;
  }
  /** Kachelnummer -> Stellen in der Liste. Eine Kreuzung kommt mehrmals vor. */
  orte(bahn) { const f = this.spiel.feld; this.karte ??= new WeakMap(); let m = this.karte.get(bahn); if (!m) { m = new Map(); bahn.forEach(([x, y], i) => { const k = f.i(x, y); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }); this.karte.set(bahn, m); } return m; }

  /** Die Bahn zum Tipp: die nächste. Teilen sich mehrere den Weg dort, gilt die mit den meisten Gegnern. */
  bei(p, f) {
    let best = null; for (const b of this.alle) { let nah = Infinity; for (const k of b.punkte) nah = Math.min(nah, weit(mitte(k), p)); if (nah > 1.3) continue; const lang = this.lang(b.punkte, f), gegner = this.auf(b.punkte, lang, f.breite), q = { bahn: b, lang, gegner, nah }; if (!best || nah < best.nah - 0.05 || (nah < best.nah + 0.05 && gegner.length > best.gegner.length)) best = q; } return best;
  }
  /** Wohin es sich stattdessen lohnt. */
  rat(bahn, f) { const b = this.alle.filter((q) => q !== bahn).map((q) => [q, this.auf(q.punkte, this.lang(q.punkte, f), f.breite).length]).sort((a, c) => c[1] - a[1])[0]; return b?.[1] ? `Hier läuft niemand. Wähle den Weg ${b[0].zum}${b[0].zum === bahn.zum ? ` (${b[0].name})` : ''}` : 'Noch läuft hier niemand nah genug am Ziel'; }
  /** Die nächste Wegkachel zu einem Tipp, ohne Tore und Ziele zu meiden: Korr belegt kein Baufeld. */
  wegpunkt(p) { let o = null, nah = 1.3; for (const b of this.alle) for (const k of b.punkte) { const m = mitte(k), a = weit(m, p); if (a < nah) { nah = a; o = m; } } return o; }
  /** Nach einem Umbau: Bis wohin gilt die gewählte Strecke noch, vor und hinter der Stelle s? */
  pruefe(bahn, s, lang, ab) { const f = this.spiel.feld, l = masse(bahn); for (let i = 0; i < bahn.length; i++) if (f.zu[f.i(...bahn[i])]) { if (l[i] > s) return [ab, Math.min(lang, Math.max(s, l[i - 1] ?? 0))]; ab = Math.max(ab, Math.min(s, l[i + 1] ?? l[i])); } return [ab, lang]; }
}
