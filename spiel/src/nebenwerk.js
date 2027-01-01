// Rechnet neben dem Bild: verteilt Aufträge an einen eigenen Arbeiter (Web Worker). Darf oder kann keiner laufen, rechnet das Spiel selbst, je einen Auftrag pro Pause.

/** In der Einzeldatei steckt der Arbeiter als Text in der Seite, sonst liegt er als Datei daneben. */
export function neuerArbeiter(name, ort) {
  if (typeof Worker === 'undefined' || typeof document === 'undefined') return null;
  const t = document.getElementById(`arbeiter-${name}`); return t ? new Worker(URL.createObjectURL(new Blob([t.textContent], { type: 'text/javascript' }))) : new Worker(ort, { type: 'module' });
}
export class Nebenwerk {
  /** `baue` liefert den Arbeiter oder null, `rechne(art, teile)` macht dieselbe Arbeit im Spiel. */
  constructor(baue, rechne) { this.hier = rechne; this.wartet = []; this.offen = new Map(); this.nr = 0; try { this.arbeiter = baue(); } catch { this.arbeiter = null; } if (this.arbeiter) { this.arbeiter.onmessage = ({ data }) => this.fertig(data); this.arbeiter.onerror = () => this.falleZurueck(); } }
  /** Rechnet der Arbeiter nebenher? Sonst muss das Spiel selbst rechnen. */
  get nebenher() { return !!this.arbeiter; }
  /** Liefert das Ergebnis später. Eilige Aufträge kommen als Nächste dran. */
  rechne(art, teile, eilig = false) {
    return new Promise((gut, schlecht) => {
      const a = { nr: ++this.nr, art, teile, gut, schlecht };
      if (this.arbeiter) { this.offen.set(a.nr, a); this.arbeiter.postMessage({ nr: a.nr, art, teile, eilig }); } else { if (eilig) this.wartet.unshift(a); else this.wartet.push(a); this.selbst(); }
    });
  }
  selbst() { if (this.laeuft) return; this.laeuft = true; setTimeout(async () => { const a = this.wartet.shift(); if (a) await this.mache(a); this.laeuft = false; if (this.wartet.length) this.selbst(); }, 4); }
  async mache(a) { try { a.gut(await this.hier(a.art, a.teile)); } catch (f) { a.schlecht(f); } }
  /** Was der Arbeiter nicht schafft, etwa weil ihm eine Fähigkeit des Browsers fehlt, macht das Spiel. */
  fertig({ nr, x, fehler }) { const a = this.offen.get(nr); if (!a) return; this.offen.delete(nr); if (fehler) { this.wartet.push(a); this.selbst(); } else a.gut(x); }
  falleZurueck() { this.arbeiter?.terminate?.(); this.arbeiter = null; this.wartet.unshift(...this.offen.values()); this.offen.clear(); if (this.wartet.length) this.selbst(); }
}

/** Gegenseite im Arbeiter. Die Warteschlange liegt hier, so geht es auch dann ohne Lücke weiter, wenn das Spiel gerade ein langes Bild malt. */
export function bediene(rechne, trage = (x) => (x.buffer ? [x.buffer] : [])) {
  const wartet = [], takt = new MessageChannel(); let laeuft = false;
  const einer = async () => {
    const a = wartet.shift(); if (!a) { laeuft = false; return; }
    try { const x = await rechne(a.art, a.teile); self.postMessage({ nr: a.nr, x }, trage(x)); } catch (f) { self.postMessage({ nr: a.nr, fehler: String(f) }); }
    takt.port2.postMessage(0); // zwischen zwei Aufträgen kommen neue an, eilige rücken vor
  };
  takt.port1.onmessage = einer; self.onmessage = ({ data }) => { if (data.eilig) wartet.unshift(data); else wartet.push(data); if (!laeuft) { laeuft = true; einer(); } };
}
