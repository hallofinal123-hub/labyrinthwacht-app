// Entscheidet, wann das nächste Bild gemalt wird. Kennt weder Szene noch Browser, damit es sich prüfen lässt.
// Der Bildschirm ruft bis zu 120-mal je Sekunde. Gemalt wird nur, was man sieht: im Kampf so viel wie gewählt, in ruhiger Bauzeit
// halb so viel, in Pause und Fenstern fast nichts. Das Spiel selbst rechnet in festen Schritten und läuft immer gleich schnell.
export const BILDER = { 30: '30', 60: '60', max: 'Maximum' };
const BAU = 30, FERN = 30, RUHE = 1, NACH = 1500; // Bilder je Sekunde in ruhiger Bauzeit und im Stillstand, Millisekunden Nachlauf nach einem Tipp

export class Bildtakt {
  constructor(wahl = '60') { this.wahl = BILDER[wahl] ? String(wahl) : '60'; this.faelligAb = 0; this.wachBis = 0; this.geweckt = true; this.lage = ''; this.letztes = -1e9; this.fern = false; }
  setze(wahl) { this.wahl = BILDER[wahl] ? String(wahl) : '60'; this.geweckt = true; }
  /** Eine Berührung, Taste oder Größenänderung: sofort wieder flüssig malen. */
  wecke() { this.geweckt = true; }
  /** Ein anderes Fenster ist vorn: höchstens 30 Bilder, das Spiel läuft gleich schnell weiter. */
  stelleFern(an) { if (this.fern !== an) { this.fern = an; this.geweckt = true; } }
  get grenze() { const g = this.wahl === 'max' ? Infinity : +this.wahl; return this.fern ? Math.min(FERN, g) : g; }

  /** Bilder je Sekunde, die in dieser Lage gebraucht werden. lage: kampf, bau, menue oder ruhe. */
  rate(lage, jetzt) {
    if (lage === 'kampf') return this.grenze; if (lage === 'menue') return jetzt < this.wachBis ? this.grenze : Math.min(BAU, this.grenze); // die Szene hinter dem Startmenü: beim Anfassen flüssig, sonst sparsam
    if (jetzt < this.wachBis) return lage === 'ruhe' ? Math.min(BAU, this.grenze) : this.grenze;
    return lage === 'ruhe' ? RUHE : Math.min(BAU, this.grenze);
  }

  /** Ist zum Zeitpunkt `jetzt` (Millisekunden) ein Bild fällig? Zählt mit, damit der Schnitt auch auf 90-Hz-Schirmen stimmt. */
  faellig(jetzt, lage) {
    if (this.geweckt || lage !== this.lage) { this.wachBis = jetzt + NACH; this.geweckt = false; this.lage = lage; this.faelligAb = Math.min(this.faelligAb, jetzt + 17); }
    const r = this.r = this.rate(lage, jetzt), schritt = 1000 / r; if (jetzt + 1.5 < this.faelligAb && this.faelligAb - jetzt <= schritt) return false;
    this.faelligAb = Math.max(this.faelligAb + schritt, jetzt + schritt * 0.5); if (this.faelligAb - jetzt > schritt * 1.5) this.faelligAb = jetzt + schritt; this.letztes = jetzt; return true;
  }
  /** So lange darf die Schleife schlafen, statt bei jedem Bildschirmtakt nachzufragen. */
  schlaf(jetzt) { return Math.max(0, this.faelligAb - jetzt - 12); }
  /** Läuft gerade die volle gewählte Bildrate? Nur dann sagt die Bilddauer etwas über das Gerät. */
  get voll() { return this.r === this.grenze; }
}
