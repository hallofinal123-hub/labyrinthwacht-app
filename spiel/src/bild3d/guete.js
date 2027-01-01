// Entscheidet, wie viel Grafik ein Gerät bekommt. Kennt weder Szene noch Browser, damit es sich prüfen lässt.
/** Von schön nach schnell: erst weniger Zierde, dann Leuchten und Schatten, zuletzt die Auflösung.
 * `jedes`: Schatten werden nur bei jedem wievielten Bild neu berechnet, `gruen`: Anteil des Unterwuchses.
 * `fein` malt auf groben Bildschirmen in anderthalbfacher Auflösung und rechnet herunter. */
export const STUFEN = [
  { dichte: 2, fein: 1.5, leuchten: true, schatten: 2048, jedes: 1, zierde: 1, gruen: 1, wind: true },
  { dichte: 2, fein: 1.5, leuchten: true, schatten: 2048, jedes: 2, zierde: 0.5, gruen: 1, wind: true },
  { dichte: 1.5, fein: 1, leuchten: false, schatten: 1024, jedes: 3, zierde: 0.5, gruen: 0.45, wind: true },
  { dichte: 1.2, fein: 1, leuchten: false, schatten: 512, jedes: 4, zierde: 0.35, gruen: 0.3, wind: false },
  { dichte: 1, fein: 1, leuchten: false, schatten: 0, jedes: 1, zierde: 0.35, gruen: 0.12, wind: false },
];
export const GUETE = {
  auto: { name: 'Automatisch', text: 'Passt sich deinem Gerät an. Auf dem Handy höchstens „Ausgewogen“, das schont den Akku.' },
  hoch: { name: 'Hoch', text: 'Alles an. Braucht am meisten Strom.', stufe: 0 },
  ausgewogen: { name: 'Ausgewogen', text: 'Scharf und mit Schatten, aber kein Leuchten und weniger Wetter.', stufe: 2 },
  akku: { name: 'Akku schonen', text: '30 Bilder je Sekunde, einfache Schatten, etwas gröbere Auflösung. Gut für lange Partien unterwegs.', stufe: 3 },
  sparsam: { name: 'Minimal', text: 'Ohne Schatten, grobe Auflösung, 30 Bilder je Sekunde. Für schwache Geräte und den letzten Rest Akku.', stufe: 4 },
};
/** Kurzer Name jeder Stufe, für die Anzeige im Spiel. */
export const STUFENNAME = ['Hoch', 'Hoch, weniger Wetter', 'Ausgewogen', 'Akku schonen', 'Minimal'];
const LANGSAM = 0.027, FLOTT = 0.0195, FENSTER = 90; // Sekunden je Bild, Bilder je Urteil

export class Guete {
  constructor(wahl = 'auto', handy = false) { this.oben = handy ? 2 : 0; this.setze(wahl); }
  setze(wahl) { this.wahl = GUETE[wahl] ? wahl : 'auto'; this.stufe = this.grund = GUETE[this.wahl].stufe ?? this.oben; this.geduld = 25; this.neu(); }
  neu() { this.summe = this.bilder = this.ruhig = this.seit = 0; }

  /** Meldet ein Bild mit seiner echten Dauer. soll: gewünschte Dauer. Liefert true, wenn sich die Stufe geändert hat. */
  melde(dt, soll = 1 / 60) {
    if (this.wahl === 'hoch' || dt <= 0) return false; // „Hoch“ ist ein ausdrücklicher Wunsch. Alle anderen dürfen herunter, aber nie über die Wahl hinaus.
    if (dt > 1.5) { this.neu(); return false; } // Tab war weg, kein langsames Gerät
    this.seit += dt; if (this.seit < 1.2) return false; // Aufwärmen nach Start und Wechsel
    this.summe += dt; this.bilder++;
    if (this.bilder < FENSTER && this.summe < 4) return false; // sehr langsame Geräte nicht 90 Bilder warten lassen
    const mittel = this.summe / this.bilder; const q = soll * 60; this.ruhig = mittel < FLOTT * q ? this.ruhig + this.summe : 0; this.summe = this.bilder = 0;
    if (mittel > LANGSAM * q && this.stufe < STUFEN.length - 1) {
      if (this.probe) this.geduld = Math.min(600, this.geduld * 3); // der Aufstieg war zu viel, länger warten
      this.stufe += mittel > 0.06 * q && this.stufe < STUFEN.length - 2 ? 2 : 1; this.probe = false; this.neu(); return true;
    }
    if (this.probe && this.seit > 20) this.probe = false;
    if (this.stufe > this.grund && this.ruhig >= this.geduld) { this.stufe--; this.probe = true; this.neu(); return true; }
    return false;
  }
}
