// Ordnung für alles, was man im Feld liest: Schadenszahlen, Meldungen, Lebensbalken und Schilde. Nichts davon liegt übereinander. Ohne three.js, damit es sich prüfen lässt.
// Gerechnet wird in Sehwinkeln (Breite durch Entfernung). So gilt dasselbe bei jedem Zoom und an jeder Stelle des Feldes.

/** Kleinste Schrift im Feld in Bildpunkten der Seite: normale Zahl, wichtiger Treffer, Meldung. */
export const KLEINST = [12.5, 15, 17];
/** Wie wichtig eine Zahl ist. Größere verdrängen kleinere, nie umgekehrt. */
export const klasse = (gross) => (gross < 0.8 ? 0 : gross < 1.25 ? 1 : 2);
/** Anteil der Schrifthöhe an der Bildhöhe und Bildseite einer Zahl, siehe `schrift` in texturen.js. */
const HOCH = 0.475, BREIT = 0.95, KEGEL = 72 / 128;
/** So weit steigt eine Zahl je Sekunde. Alle gleich schnell, deshalb holt keine die andere ein. */
export const STEIGT = 0.45, DAUER = 1.1;

/** Liegen zwei Rechtecke [links, unten, rechts, oben] übereinander? `luft` ist der Abstand, der frei bleiben soll. */
export const trifft = (a, b, luft = 0) => a[0] < b[2] + luft && b[0] < a[2] + luft && a[1] < b[3] + luft && b[1] < a[3] + luft;

/** Blick der Kamera: rechnet einen Ort in Sehwinkel um. `hoehe`: Höhe des Bilds in Bildpunkten der Seite. */
export class Blick {
  constructor() { this.m = null; this.f = 1; this.seite = 1; this.hoehe = 0; this.p = [0, 0, 1]; }
  stelle(kamera, hoehe) { this.m = kamera.matrixWorldInverse.elements; this.f = kamera.projectionMatrix.elements[5]; this.seite = 1 / kamera.projectionMatrix.elements[0]; this.hoehe = hoehe; }
  get bereit() { return !!this.m && this.hoehe > 0; }
  /** [rechts, hoch, Entfernung]. Das Feld wird wiederverwendet. */
  ort(x, y, z) { const m = this.m, p = this.p, d = p[2] = Math.max(0.01, -(m[2] * x + m[6] * y + m[10] * z + m[14])); p[0] = (m[0] * x + m[4] * y + m[8] * z + m[12]) / d; p[1] = (m[1] * x + m[5] * y + m[9] * z + m[13]) / d; return p; }
  /** Bildpunkte je Feldlänge in dieser Entfernung. */
  punkte(d) { return this.hoehe * this.f / 2 / d; }
}

/** Faktor für eine Zahl, damit ihre Schrift mindestens die kleinste lesbare Größe hat. `passt`: Verkleinerung langer Wörter. */
export function lesbarGross(blick, d, gross, passt = 1) { const px = HOCH * KEGEL * passt * blick.punkte(d); return Math.max(gross, KLEINST[klasse(gross)] / Math.max(px, 0.01)); }

/** Ausweichstellen in Schriftbreiten und Schrifthöhen: erst darüber, dann daneben. */
const STELLEN = [[0, 0], [0, 1], [0, 2], [0.55, 1], [-0.55, 1], [1.05, 0], [-1.05, 0], [0.55, 3], [-0.55, 3], [0, 3], [1.05, 2], [-1.05, 2], [0, 4], [1.05, 4], [-1.05, 4]];

/** Sucht einer Zahl einen freien Platz. `da`: Zahlen {r, klasse}, `fest`: Rechtecke der Balken. Liefert {x, y, r, weg} in Sehwinkeln oder null, wenn nichts frei ist. `weg`: unwichtigere Zahlen, die dafür gehen. */
export function findePlatz(u, v, breit, hoch, wichtig, da, fest = [], rand = Infinity) {
  const luft = hoch * 0.08, mu = Math.max(0, rand - breit / 2), mitte = Math.max(-mu, Math.min(mu, u)); let ersatz = null;
  for (const [i, [a, b]] of STELLEN.entries()) {
    const x = Math.max(-mu, Math.min(mu, mitte + a * (breit + luft))), y = v + b * (hoch + luft), r = [x - breit / 2, y - hoch / 2, x + breit / 2, y + hoch / 2]; let zahl = false, weg = null;
    for (const q of da) if (trifft(r, q.r, luft)) { if (q.klasse >= wichtig) { zahl = true; break; } (weg ??= []).push(q); }
    if (zahl) continue; const frei = !fest.some((q) => trifft(r, q)); if (frei && !weg) return { x, y, r, weg: null };
    const wert = (weg ? 4 + weg.length : 0) + (frei ? 0 : 2) + i * 0.1; if ((!weg || wichtig > 0) && (!ersatz || wert < ersatz.wert)) ersatz = { x, y, r, weg, wert };
  }
  return ersatz;
}

/** Reihen, um die ein Balken nach oben rücken darf. */
const REIHEN = 3, WARTET = 0.35;
/**
 * Verteilt Lebensbalken samt Schild. Jedes Schild `s`: {u, v, links, rechts, unten, oben, reihe (alles Sehwinkel), rang, nr, merk}. `merk` bleibt am Gegner und hält Reihe und Sichtbarkeit fest, damit nichts flackert.
 * Danach sagt `s.zeigt`, ob es zu sehen ist, und `s.stufe`, um wie viele Reihen es höher steht. Rang 3 und mehr ist immer zu sehen.
 */
export function ordneBalken(liste, zeit) {
  liste.sort((a, b) => b.rang - a.rang || (b.merk.an ? 1 : 0) - (a.merk.an ? 1 : 0) || a.nr - b.nr); const fest = [];
  const kasten = (s, k) => [s.u - s.links, s.v - s.unten + k * s.reihe, s.u + s.rechts, s.v + s.oben + k * s.reihe], frei = (r, luft) => !fest.some((q) => trifft(r, q, luft));
  for (const s of liste) {
    const m = s.merk, war = m.an; let stufe = -1, r;
    if (war) { r = kasten(s, m.stufe); if (frei(r, 0)) stufe = m.stufe; if (stufe > 0 && frei(kasten(s, 0), s.reihe * 0.6)) stufe = 0; } // zurück nach unten erst, wenn reichlich Platz ist
    if (stufe < 0 && (war || s.rang > 1 || !(zeit < m.warte))) for (let k = 0; k < REIHEN && stufe < 0; k++) if (frei(kasten(s, k), war ? 0 : s.reihe * 0.05)) stufe = k;
    if (stufe < 0 && s.rang >= 3) stufe = war ? m.stufe : 0;
    s.zeigt = stufe >= 0; s.stufe = Math.max(0, stufe); if (war && !s.zeigt) m.warte = zeit + WARTET; m.an = s.zeigt; m.stufe = s.stufe; if (s.zeigt) fest.push(kasten(s, s.stufe));
  }
  return fest;
}
/** Breite und Höhe einer Zahl in Feldlängen. `anteil`: Breite der Schrift im Bild. */
export const zahlmass = (gross, anteil, passt) => [BREIT * gross * anteil, HOCH * gross * KEGEL * passt * 0.92];
