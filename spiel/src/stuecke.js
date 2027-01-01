// Eine Seite aus Stücken. Neu gebaut wird nur, was sich geändert hat, und von langen Listen steht nur da, was in Sicht ist.
const JE = 5, VORLAUF = 500;
const fest = (t) => (typeof t === 'function' ? t() : t).replace(/(\d) (%|s\b)/g, '$1\u00a0$2');

export class Stuecke {
  /** @param rolle das Element, das rollt */
  constructor(rolle) { this.rolle = rolle; this.da = []; this.teile = []; this.wirt = null; rolle.addEventListener('scroll', () => this.fuelle(), { passive: true }); }
  /** Beginnt eine leere Seite in `wirt`. */
  beginne(wirt) { this.wirt = wirt; this.da = []; this.teile = []; }
  baue(html, vor) { const v = document.createElement('template'); v.innerHTML = html; const knoten = [...v.content.childNodes]; this.wirt.insertBefore(v.content, vor); return { html, knoten }; }
  /** Zeigt die Stücke: Text oder eine Funktion, die ihn erst liefert, wenn das Stück gebraucht wird. `bis` nennt ein Stück, das sicher dastehen soll. */
  zeige(teile, bis = 0) {
    this.teile = teile; const zahl = Math.min(teile.length, Math.max(this.da.length, JE, bis + 1)); this.gebaut = 0;
    for (const s of this.da.splice(zahl)) for (const k of s.knoten) k.remove();
    for (let i = 0; i < zahl; i++) {
      const html = fest(teile[i]), alt = this.da[i]; if (alt?.html === html) continue; this.gebaut++;
      if (!alt) { this.da.push(this.baue(html, null)); continue; }
      let nach = null; for (let j = i; j < this.da.length && !nach; j++) nach = this.da[j].knoten[0] ?? null; this.da[i] = this.baue(html, nach); for (const k of alt.knoten) k.remove();
    }
  }
  /** Ergänzt so viele Stücke, dass unter dem Sichtbaren noch etwas Vorrat steht. */
  fuelle(oben = this.rolle.scrollTop) { while (this.da.length < this.teile.length && this.rolle.scrollHeight < oben + this.rolle.clientHeight + VORLAUF) this.zeige(this.teile, this.da.length + JE - 1); }
}
