// Reine Kampfregeln nach Warcraft-III-Vorbild. Kennt weder Spielfeld noch Grafik.

/** Schadensfaktor durch den Rüstungswert R. Negative Werte erhöhen den Schaden. */
export function ruestungsFaktor(r) {
  return r >= 0 ? 1 / (1 + 0.06 * r) : 2 - 0.94 ** -r; // 1/(1+0,06R) = 1 - (0,06R)/(1+0,06R)
}

/** Endschaden aus Grundschaden, Typentabelle und Rüstungswert. */
export function schaden(matrix, basis, angriff, ruestung, wert) {
  return basis * matrix[angriff][ruestung] * ruestungsFaktor(wert);
}

/** Vergleichswerte der Zielprioritäten. Der größte Wert gewinnt. */
/** Name einer Gegnerart passend zur Anzahl. */
export const nenne = (d, n) => (n === 1 ? d.einer : d.viele) ?? d.name;
export const ZIELWAHL = {
  erster: { name: 'Vorderster', wert: (g) => -g.rest },
  letzter: { name: 'Hinterster', wert: (g) => g.rest },
  naechster: { name: 'Nächster', wert: (g, abstand) => -abstand },
  staerkster: { name: 'Stärkster', wert: (g) => g.lp },
  schwaechster: { name: 'Schwächster', wert: (g) => -g.lp },
};
