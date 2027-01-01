// Rangliste: jede Partie mit Datum, Helden, Ausrüstung und Türmen. Eine Partie hat eine Kennung (lauf) und wird nach jeder Welle fortgeschrieben.
const ORT = 'labyrinth-rangliste', HOECHSTENS = 80, JE_BESTE = 3;
/** Regelsatz der Partie. 2: mit Befehlen der Wacht und Talenten (ab 1.18.0). Einträge ohne Angabe stammen von davor und werden getrennt gewertet. */
export const REGELSATZ = 4, satzVon = (e) => (Number.isFinite(e?.regel) ? e.regel : 1);
export const neuerLauf = (wann = Date.now()) => `${wann.toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
/** Kennung eines Stands. Stände von früher haben keine, ihre ergibt sich aus dem Inhalt und ist auf jedem Gerät dieselbe. */
export function laufVon(stand, text) { if (stand?.lauf) return stand.lauf; let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0; return `alt-${h.toString(36)}`; }

const besser = (a, b) => satzVon(b) - satzVon(a) || b.welle - a.welle || (b.ende === 'sieg') - (a.ende === 'sieg') || b.leben - a.leben || a.wann - b.wann;
const gueltig = (e) => e && typeof e === 'object' && typeof e.lauf === 'string' && ['welle', 'wann', 'leben'].every((k) => Number.isFinite(e[k])) && Array.isArray(e.helden) && Array.isArray(e.tuerme);
/** Der weiter gespielte Eintrag gewinnt, bei gleicher Welle der spätere. */
const weiter = (a, b) => (!a || b.welle > a.welle || (b.welle === a.welle && b.wann > a.wann) ? b : a);

/** Zwei Listen zusammen, jede Partie einmal. Ist die Liste voll, bleiben die neuesten und von jeder Karte und Schwierigkeit die besten. */
export function vereine(...listen) {
  const m = new Map(); for (const e of listen.flat()) if (gueltig(e)) m.set(e.lauf, weiter(m.get(e.lauf), e)); const alle = [...m.values()].sort((a, b) => b.wann - a.wann); if (alle.length <= HOECHSTENS) return alle;
  const halt = new Set(), je = new Map(); for (const e of [...alle].sort(besser)) { const k = `${e.karte}-${e.grad}-${satzVon(e)}`, n = je.get(k) ?? 0; if (n < JE_BESTE) { je.set(k, n + 1); halt.add(e); } } const frei = Math.max(0, HOECHSTENS - halt.size); let n = 0; return alle.filter((e) => halt.has(e) || n++ < frei);
}

export class Rangliste {
  constructor(merke) { this.merke = merke; this.uhr = new Map(); }
  get alle() { try { return vereine(JSON.parse(this.merke(ORT) ?? '[]')); } catch { return []; } }
  setze(liste) { this.merke(ORT, JSON.stringify(vereine(liste))); }
  /** Schreibt die laufende Partie fort. `ende`: laeuft, sieg oder verloren. */
  halte(s, { lauf, karte, grad, ende = 'laeuft', wann = Date.now() }) {
    const vor = this.alle.find((e) => e.lauf === lauf), z = this.uhr.get(lauf) ?? s.zeit, dauer = (vor?.dauer ?? 0) + Math.max(0, s.zeit - z); this.uhr.set(lauf, s.zeit);
    const zahl = new Map(); for (const t of s.tuerme) { const k = `${t.art}|${t.weg ?? ''}`; zahl.set(k, (zahl.get(k) ?? 0) + 1); }
    const e = { lauf, karte, grad, regel: REGELSATZ, wann, welle: s.zustand === 'verloren' ? s.welle - 1 : s.welle, leben: Math.max(0, s.leben), ende, dauer: Math.round(dauer), helden: s.helden.map((h) => ({ id: h.id, stufe: h.stufe, dinge: h.tasche.filter(Boolean) })), tuerme: [...zahl].map(([k, n]) => { const [art, weg] = k.split('|'); return [art, weg === '' ? null : +weg, n]; }).sort((a, b) => b[2] - a[2]) };
    this.setze([...this.alle.filter((q) => q.lauf !== lauf), e]); return e;
  }
  /** art: beste oder letzte. */
  zeilen({ art = 'beste', karte = null, grad = null } = {}) { const l = this.alle.filter((e) => (!karte || e.karte === karte) && (!grad || e.grad === grad)); return art === 'beste' ? l.sort(besser) : l; }
  /** Das neueste Spiel und das beste andere auf derselben Karte und Schwierigkeit, nach denselben Regeln. */
  vergleich() { const letztes = this.alle[0]; if (!letztes) return null; return { letztes, bestes: this.zeilen({ karte: letztes.karte, grad: letztes.grad }).find((e) => e.lauf !== letztes.lauf && satzVon(e) === satzVon(letztes)) ?? null }; }
}
/** Bestmarken aus der Zeit vor der Rangliste, die noch keine Partie erreicht hat. */
export function alteMarken(best, liste) { return Object.entries(best).map(([k, welle]) => { const i = k.lastIndexOf('-'); return { karte: k.slice(0, i), grad: k.slice(i + 1), welle }; }).filter((m) => m.welle > 0 && !liste.some((e) => e.karte === m.karte && e.grad === m.grad && e.welle >= m.welle)); }
