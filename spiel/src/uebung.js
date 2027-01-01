// Übung gegen einen großen Boss: sofort die letzte Welle, mit so viel Gold, Holz und Erfahrung, wie man bis dahin regulär hätte. Nichts davon wird gespeichert.
export function richteUebung(s, art) {
  const u = s.daten.endlos.uebung, h = s.held, melde = s.melde; s.melde = () => {}; // Einrichten ist kein Spielereignis
  s.uebung = { art, plan: [{ ...u.begleitung }, { art, anzahl: 1, abstand: 1, ab: 3 }] };
  s.welle = s.letzte - 1; s.gold = u.gold; s.holz = u.holz; s.wacht.rechneAb(); if (h) { while (h.stufe < u.stufe) h.steigeAuf(); h.splitter = u.splitter; h.lp = h.maxLp; h.mana = h.maxMana; }
  s.melde = melde; return s;
}
