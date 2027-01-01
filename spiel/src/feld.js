// Raster und Wegsuche. Je Etappe (Wegpunkt 1, Wegpunkt 2, Ziel) gibt es ein Flussfeld:
// Entfernung und nächste Kachel für jede Kachel. Neu berechnet wird nur beim Bauen und Verkaufen.
export const RICHTUNGEN = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class Feld {
  constructor(karte) {
    this.blickfang = karte.blickfang ?? []; this.b = karte.breite; this.h = karte.hoehe;
    this.start = karte.start; this.starts = [karte.start, ...(karte.start2 ? [karte.start2] : [])]; this.etappen = [...karte.punkte, karte.ziel];
    this.zu = new Uint8Array(this.b * this.h);    // nicht begehbar
    this.sperre = new Uint8Array(this.b * this.h); // nicht bebaubar
    for (const [x, y] of [...karte.felsen, ...(karte.blickfang ?? []).flatMap((q) => Array.from({ length: q.b * q.h }, (_, i) => [q.x + i % q.b, q.y + Math.floor(i / q.b)]))]) this.zu[this.i(x, y)] = this.sperre[this.i(x, y)] = 1;
    for (const [x, y] of [...this.starts, ...this.etappen]) this.sperre[this.i(x, y)] = 1;
    this.richte?.(karte); // nur bei „Wechselnde Fronten“, siehe frontfeld.js
    this.fluss = this.berechne(this.zu);
  }

  // ---------- Was sich mehrere Routen teilen. Klassische Karten haben eine einzige. ----------
  /** Ist `e` die letzte Etappe? Danach steht der Gegner am Ziel. */
  endet(e) { return e + 1 >= this.etappen.length; }
  /** Kachel, an der die Etappe `e` eines Gegners beginnt: der letzte Wegpunkt oder sein Eingang. */
  anfang(e, g) { return e ? this.etappen[e - 1] : g?.tor ?? this.start; }
  /** Alle Wege als Listen von Kacheln. */
  wege(fluss = this.fluss) { return [this.weg(fluss), this.nebenweg(fluss)].filter((w) => w?.length > 1); }
  /** Alle Wegfelder, der Weg eines Gegners und dessen ganze Länge. */
  wegfelder() { return this.weg(); }
  wegVon() { return this.weg(); }
  laengeVon() { return this.laenge(); }
  /** Alle Orte, die verteidigt werden. */
  get zielorte() { return [this.etappen.at(-1)]; }

  i(x, y) { return y * this.b + x; }
  innen(x, y) { return x >= 0 && y >= 0 && x < this.b && y < this.h; }

  berechne(zu) { return this.etappen.map(([x, y]) => this.flussfeld(zu, this.i(x, y))); }

  /** Kürzeste Wege aller Kacheln zu einem Ziel. Schräg geht es nur, wenn keine Ecke geschnitten wird. */
  flussfeld(zu, ziel) {
    const weite = new Float32Array(zu.length).fill(Infinity);
    const naechste = new Int16Array(zu.length).fill(-1);
    const reihe = [ziel];
    weite[ziel] = 0;
    for (let k = 0; k < reihe.length; k++) {
      const a = reihe[k], ax = a % this.b, ay = (a - ax) / this.b;
      for (const [dx, dy] of RICHTUNGEN) {
        const x = ax + dx, y = ay + dy;
        if (!this.innen(x, y) || zu[this.i(x, y)]) continue;
        if (dx && dy && (zu[this.i(ax + dx, ay)] || zu[this.i(ax, ay + dy)])) continue;
        const n = this.i(x, y), w = weite[a] + (dx && dy ? Math.SQRT2 : 1);
        if (w < weite[n] - 1e-4) { weite[n] = w; naechste[n] = a; reihe.push(n); }
      }
    }
    return { weite, naechste };
  }

  /** Darf hier gebaut werden? Liefert bei Erfolg die schon berechneten neuen Flussfelder mit. */
  pruefe(x, y, gegner) {
    if (!this.innen(x, y) || this.sperre[this.i(x, y)] || this.zu[this.i(x, y)]) return { ok: false, grund: 'Hier kannst du nicht bauen' };
    const k = this.i(x, y), laeufer = gegner.filter((g) => !g.daten.flug);
    if (laeufer.some((g) => g.kachel === k || g.zielKachel === k)) return { ok: false, grund: 'Hier läuft gerade ein Gegner' };
    const zu = this.zu.slice();
    zu[k] = 1;
    const fluss = this.berechne(zu);
    if (!isFinite(this.laenge(fluss))) return { ok: false, grund: 'Das würde den Weg versperren' };
    if (laeufer.some((g) => !isFinite(fluss[g.etappe].weite[g.zielKachel]))) return { ok: false, grund: 'Das würde einen Gegner einsperren' };
    return { ok: true, fluss };
  }

  setze(x, y, belegt, fluss) {
    this.zu[this.i(x, y)] = belegt ? 1 : 0;
    this.fluss = fluss ?? this.berechne(this.zu);
  }

  /** Weglänge vom Eingang über alle Wegpunkte zum Ziel. Bei zwei Eingängen zählt der längere, so fällt auch ein versperrter auf. */
  laenge(fluss = this.fluss) {
    let von = this.start, summe = 0;
    this.etappen.forEach((bis, e) => { summe += fluss[e].weite[this.i(...von)]; von = bis; });
    const [, b] = this.starts; return b ? summe + Math.max(0, fluss[0].weite[this.i(...b)] - fluss[0].weite[this.i(...this.start)]) : summe;
  }

  /** Reststrecke ab einer Kachel in einer Etappe. */
  rest(etappe, kachel) {
    let summe = this.fluss[etappe].weite[kachel];
    for (let e = etappe + 1; e < this.etappen.length; e++) summe += this.fluss[e].weite[this.i(...this.etappen[e - 1])];
    return summe;
  }

  /** Der Weg als Liste von Kacheln, für die Anzeige. Je Flussfeld nur einmal berechnet, nicht verändern. */
  weg(fluss = this.fluss) {
    if (fluss.liste) return fluss.liste;
    const liste = [this.start];
    let k = this.i(...this.start);
    fluss.forEach((f, e) => {
      const ende = this.i(...this.etappen[e]);
      while (k !== ende && k >= 0) { k = f.naechste[k]; if (k >= 0) liste.push([k % this.b, Math.floor(k / this.b)]); }
    });
    return fluss.liste = liste;
  }

  /** Vom zweiten Eingang bis dorthin, wo er in den Weg mündet. */
  nebenweg(fluss = this.fluss) {
    if (!this.starts[1]) return null; if (fluss.neben) return fluss.neben; const f = fluss[0], ende = this.i(...this.etappen[0]), haupt = new Set(); for (let k = this.i(...this.start); k >= 0; k = f.naechste[k]) { haupt.add(k); if (k === ende) break; }
    const liste = []; for (let k = this.i(...this.starts[1]); k >= 0; k = f.naechste[k]) { liste.push([k % this.b, Math.floor(k / this.b)]); if (haupt.has(k)) break; } return fluss.neben = liste;
  }
}
