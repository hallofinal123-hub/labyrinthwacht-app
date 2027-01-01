// Fünf Plätze für Spielstände. Jeder Platz ist ein eigener Eintrag im Gerätespeicher, der erste heißt wie früher, damit alte Stände bleiben.
export const ANZAHL = 5;
export const schluessel = (i) => (i ? `labyrinth-stand-${i + 1}` : 'labyrinth-stand');
export const istStand = (k) => k === 'labyrinth-stand' || /^labyrinth-stand-[2-5]$/.test(k);

export class Plaetze {
  /** merke(k) liest, merke(k, v) schreibt. */
  constructor(merke) { this.merke = merke; const n = +(merke('labyrinth-platz') ?? 0); this.jetzt = Number.isInteger(n) && n >= 0 && n < ANZAHL ? n : 0; if (!this.belegt(this.jetzt)) { const l = this.letzter(); if (l >= 0) this.waehle(l); } }
  waehle(i) { this.jetzt = i; this.merke('labyrinth-platz', String(i)); }
  text(i = this.jetzt) { return this.merke(schluessel(i)) || null; }
  belegt(i) { return !!this.text(i); }
  /** Inhalt eines Platzes, null wenn frei, { defekt } wenn er sich nicht lesen lässt. */
  lies(i) { const t = this.text(i); if (!t) return null; try { const o = JSON.parse(t); return o && typeof o === 'object' && Array.isArray(o.tuerme) ? o : { defekt: true }; } catch { return { defekt: true }; } }
  /** Zuletzt gespielter Platz, -1 wenn alle frei sind. */
  letzter() { let b = -1, wann = -1; for (let i = 0; i < ANZAHL; i++) { const o = this.lies(i); if (o && !o.defekt && (o.wann ?? 0) > wann) { b = i; wann = o.wann ?? 0; } } return b; }
  /** Platz für ein neues Spiel: der jetzige, wenn er leer ist, sonst der erste freie. -1: alle belegt. */
  freier() { if (!this.belegt(this.jetzt)) return this.jetzt; for (let i = 0; i < ANZAHL; i++) if (!this.belegt(i)) return i; return -1; }
  /** Schreibt in den jetzigen Platz und liefert, ob es wirklich gespeichert ist. */
  schreibe(text) { this.merke(schluessel(this.jetzt), text); return this.text() === text; }
  leere(i = this.jetzt) { this.beiLeere?.(this.text(i)); this.merke(schluessel(i), ''); }
  get zahl() { let n = 0; for (let i = 0; i < ANZAHL; i++) n += this.belegt(i); return n; }
}

/** Wann zuletzt gespielt, in Worten. */
export function wannText(wann, jetzt = Date.now()) {
  if (!wann) return ''; const d = new Date(wann), h = new Date(jetzt), tag = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), t = Math.round((tag(h) - tag(d)) / 864e5), uhr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} Uhr`;
  return t <= 0 ? `heute, ${uhr}` : t === 1 ? `gestern, ${uhr}` : `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;
}
