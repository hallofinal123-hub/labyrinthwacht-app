// Was Höhe und Felsrücken an der Reichweite eines Turms ändern. Zielwahl, Bauvorschau und Abdeckung fragen alle hier. Auf klassischen Karten ändert sich nichts.
/** Direkter Schuss: ein Geschoss ohne Fläche oder ein Strahl. Mörser schießen im Bogen, Ketten, Stampfer, Auren und Bodenfallen behalten ihre Regeln. */
export const direkt = (d) => !!d.strahl || (!!d.tempo && !d.flaeche && !d.boden);
export const RUNTER = 1.12, HINAUF = 0.92, FURT = 0.85;
/** Genau ein Faktor: von der Anhöhe hinunter 1,12, bergauf 0,92, sonst 1. Von +1 nach −1 zählt nur einmal. */
export const hoehenfaktor = (von, nach) => (nach > von ? HINAUF : von > 0 && nach < von ? RUNTER : 1);
/** Faktor auf die Reichweite gegen ein Ziel an dieser Stelle, 0 heißt verdeckt. Luftziele zählen wie immer. */
export function schussfaktor(feld, d, von, x, y, flug = false) {
  if (!feld.hoehe || flug || !direkt(d)) return 1; if (!feld.sicht(von.x, von.y, x, y)) return 0; return hoehenfaktor(feld.hoeheBei(von.x, von.y), feld.hoeheBei(x, y));
}
/** Erreicht der Turm diesen Punkt? `r` ist seine wirkliche Reichweite nach allen Verbesserungen, ungerundet. `zugabe` hält einen Strahl etwas länger. */
export function trifftHin(feld, d, von, x, y, r, flug = false, zugabe = 0) {
  const a = Math.hypot(x - von.x, y - von.y); if (!feld.hoehe || flug || !direkt(d)) return a <= r + zugabe; if (a > r * RUNTER + zugabe) return false; const f = schussfaktor(feld, d, von, x, y); return f > 0 && a <= r * f + zugabe;
}
