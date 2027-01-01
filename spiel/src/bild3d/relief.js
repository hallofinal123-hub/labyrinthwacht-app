// Sichtbare Höhen der Karten mit Gelände. Das Bild rechnet überall wie auf ebenem Boden, erst zum Schluss hebt `hub` alles auf die Fläche darunter.
// Eine Stelle für alles: Bodennetz, Wegsteine, Türme, Figuren, Effekte und der Tipp auf den Boden lesen dieselbe Höhe.
export const STUFE = 0.6, RUECKEN = 1.15, WASSERTIEF = 0.62, FURTTIEF = 0.17;
/** Wasserspiegel über Flüssen und Furten. */
export const SPIEGEL = { wasser: -0.2, furt: -0.075 };
const SEITEN = [[1, 0], [-1, 0], [0, 1], [0, -1]];

let aktiv = null;
/** Höhe des Bodens an einer Stelle der Szene. Auf ebenen Karten immer 0. */
export const boden = (x, z) => (aktiv ? aktiv.bei(x, z) : 0);
export const stelleRelief = (r) => { aktiv = r; };

export class Relief {
  /** `rand`: Breite einer Böschung. Sie liegt immer auf dem tieferen Feld, so wie das Bodennetz sie malt. */
  constructor(feld, rand = 0.25) {
    this.f = feld; this.b = feld.b; this.h = feld.h; this.rand = rand; const n = feld.b * feld.h; this.flach = new Uint8Array(n); this.oben = 0; this.tief = 0;
    for (let i = 0; i < n; i++) { const x = i % feld.b, y = Math.floor(i / feld.b), h = feld.hoehe[i]; this.oben = Math.max(this.oben, h * STUFE + (feld.grat[i] ? RUECKEN : 0)); this.tief = Math.min(this.tief, h * STUFE - WASSERTIEF); let eben = !feld.rampe[i] && !feld.grat[i] && !feld.furt[i] && !feld.wasser[i]; for (let dy = -1; dy <= 1 && eben; dy++) for (let dx = -1; dx <= 1; dx++) if (feld.innen(x + dx, y + dy)) { const k = feld.i(x + dx, y + dy); if (feld.hoehe[k] > h || feld.rampe[k]) { eben = false; break; } } this.flach[i] = eben ? 1 : 0; }
  }
  /** Fläche eines Felds ohne seine Böschungen. u und v von 0 bis 1. */
  platte(x, y, u, v) {
    const f = this.f, k = f.i(x, y), h = f.hoehe[k]; if (!f.rampe[k]) return h * STUFE; let ab = 0, t = 0;
    for (const [dx, dy] of SEITEN) { if (!f.innen(x + dx, y + dy)) continue; const n = f.i(x + dx, y + dy), d = f.hoehe[n] - h; if (!d || f.grat[n]) continue; const q = dx ? (dx > 0 ? u : 1 - u) : dy > 0 ? v : 1 - v; if (Math.abs(d) > Math.abs(ab) || (Math.abs(d) === Math.abs(ab) && q > t)) { ab = d; t = q; } }
    return (h + ab * t) * STUFE;
  }
  bei(X, Z) {
    const f = this.f, a = X + this.b / 2, c = Z + this.h / 2; if (a < 0 || c < 0 || a > this.b || c > this.h) return 0;
    const x = Math.min(this.b - 1, Math.floor(a)), y = Math.min(this.h - 1, Math.floor(c)), k = f.i(x, y); if (this.flach[k]) return f.hoehe[k] * STUFE;
    const u = a - x, v = c - y, r = this.rand; let y0 = this.platte(x, y, u, v); const grund = y0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || !f.innen(x + dx, y + dy)) continue; const p = dx ? (dx > 0 ? 1 - u : u) : 0, q = dy ? (dy > 0 ? 1 - v : v) : 0, d = Math.max(p, q); if (d >= r) continue;
      const n = this.platte(x + dx, y + dy, dx ? (dx > 0 ? 0 : 1) : u, dy ? (dy > 0 ? 0 : 1) : v); if (n > grund) y0 = Math.max(y0, grund + (n - grund) * (1 - d / r));
    }
    const sorte = f.grat[k] ? f.grat : f.wasser[k] ? f.wasser : f.furt[k] ? f.furt : null; if (!sorte) return y0;
    let innen = 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const da = f.innen(x + dx, y + dy), n = da ? f.i(x + dx, y + dy) : k; if (sorte[n] || (sorte === f.furt && f.wasser[n]) || (sorte === f.wasser && f.furt[n])) continue; innen = Math.min(innen, Math.max(dx ? (dx > 0 ? 1 - u : u) : 0, dy ? (dy > 0 ? 1 - v : v) : 0) / r); }
    return y0 + innen * (sorte === f.grat ? RUECKEN * (0.86 + 0.14 * Math.sin(a * 5.1 + Math.sin(c * 3.7) * 1.4)) : sorte === f.wasser ? -WASSERTIEF : -FURTTIEF);
  }
  /** Wo ein Blickstrahl den sichtbaren Boden zuerst trifft. Ein Tipp auf eine Böschung meint deshalb nie das Feld dahinter. */
  trifft({ origin: o, direction: r }) {
    if (r.y > -0.01) return null; const bis = (o.y - this.tief + 0.05) / -r.y; let vor = Math.max(0, (o.y - this.oben - 0.05) / -r.y); const schritt = 0.06, ueber = (t) => o.y + r.y * t - this.bei(o.x + r.x * t, o.z + r.z * t);
    for (let t = vor; t <= bis + schritt; t += schritt) { if (ueber(t) > 0) { vor = t; continue; } let a = vor, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (ueber(m) > 0) a = m; else b = m; } return { x: o.x + r.x * b, z: o.z + r.z * b }; }
    return { x: o.x + r.x * bis, z: o.z + r.z * bis };
  }
}
