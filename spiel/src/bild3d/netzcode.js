// Liest Formen im Zug-Format: Jedes Dreieck schließt an eine eben benutzte Kante an, und jeder neue Punkt wird aus dem Nachbardreieck
// vorhergesagt. Gespeichert ist nur, was davon abweicht. Verlustfrei und rund zwei Fünftel kleiner als Unterschiede in fester Reihenfolge.
// Das Gegenstück zum Schreiben steht in werkzeuge/netzcode.mjs. Ohne three.js, damit es auch im Arbeiter neben dem Spiel läuft.
export const KANTEN = 15, PUNKTE = 29, FERN = 63, ZWILLING = 64;

/** Die zuletzt benutzten Punkte und Kanten. Schreiber und Leser führen dieselbe Liste, deshalb genügt eine kleine Nummer. */
export class Gedaechtnis {
  constructor() { this.p = new Int32Array(PUNKTE); this.k = new Int32Array(KANTEN * 3); this.leere(); }
  leere() { this.np = this.nk = 0; }
  /** Holt den Punkt an Stelle `z` nach vorn. Ist er neu (`z` < 0), rückt er vorne nach. */
  vorn(v, z) { const p = this.p; let i = z < 0 ? Math.min(this.np, PUNKTE - 1) : z; if (z < 0 && this.np < PUNKTE) this.np++; for (; i > 0; i--) p[i] = p[i - 1]; p[0] = v; }
  /** Nimmt Kante `i` weg (oder keine) und stellt `n` neue nach vorn, jede mit dem Punkt gegenüber. */
  kanten(i, n, neu) {
    const k = this.k; if (i >= 0) this.nk--; else i = this.nk; const lang = Math.min(KANTEN, this.nk + n);
    // Einzeln geschoben, denn für so kurze Stücke ist copyWithin viel langsamer. Hinter der weggenommenen Kante rückt eine weniger weit.
    for (let j = lang - n - 1, z; j >= 0; j--) { const von = (j >= i ? j + 1 : j) * 3; z = (j + n) * 3; k[z] = k[von]; k[z + 1] = k[von + 1]; k[z + 2] = k[von + 2]; }
    for (let j = 0; j < n * 3; j++) k[j] = neu[j]; this.nk = lang;
  }
}

/** `b`: ausgepackte Bytes, `laengen`: Dreiecke je Stück. `arten` je Spalte: 0 setzt das Nachbardreieck fort, 1 nimmt den Wert des Nachbarpunkts, 2 die Mitte beider Nachbarn.
 * Ergebnis wie früher: alle Spalten hintereinander und drei Punkte je Dreieck. */
export function liesNetz(b, laengen, arten) {
  const sicht = new DataView(b.buffer, b.byteOffset, b.byteLength), n = sicht.getUint32(0, true), np = sicht.getUint32(4, true), nf = sicht.getUint32(8, true); let t = 0; for (const l of laengen) t += l;
  let zug = 12, ruf = zug + t, fern = ruf + np; const rest = fern + 3 * nf, ecken = new Int32Array(t * 3), g = new Gedaechtnis(), p = g.p, k = g.k, neu = new Int32Array(9), vor = new Int32Array(n * 4); let zahl = 0, e = 0; // vor: je Punkt die Nachbarn a, b, den gegenüber und einen am selben Ort, −1 heißt keinen
  const hole = (x, y, z) => {
    const q = b[ruf++]; let v;
    if (q > 0 && q < FERN) { v = p[q - 1]; g.vorn(v, q - 1); return v; }
    if (q === FERN) { v = zahl - 1 - (b[fern] | b[fern + nf] << 8 | b[fern + 2 * nf] << 16); fern++; g.vorn(v, -1); return v; }
    v = zahl++; const o = v * 4; vor[o] = x; vor[o + 1] = y; vor[o + 2] = z; vor[o + 3] = q >= ZWILLING ? p[q - ZWILLING] : -1; g.vorn(v, -1); return v;
  };
  for (const l of laengen) {
    g.leere();
    for (let i = 0; i < l; i++) {
      const c = b[zug++];
      if (c < KANTEN) { const x = k[c * 3], y = k[c * 3 + 1], d = hole(x, y, k[c * 3 + 2]); ecken[e++] = y; ecken[e++] = x; ecken[e++] = d; neu[0] = x; neu[1] = d; neu[2] = y; neu[3] = d; neu[4] = y; neu[5] = x; g.kanten(c, 2, neu); continue; }
      const x = hole(-1, -1, -1), y = hole(x, -1, -1), d = hole(y, -1, -1); ecken[e++] = x; ecken[e++] = y; ecken[e++] = d; neu[0] = x; neu[1] = y; neu[2] = d; neu[3] = y; neu[4] = d; neu[5] = x; neu[6] = d; neu[7] = x; neu[8] = y; g.kanten(-1, 3, neu);
    }
  }
  return { werte: liesWerte(b, rest, n, arten, vor), ecken, punkte: n };
}
/** Spalte für Spalte: Vorhersage aus den Nachbarn plus gespeicherte Abweichung. */
function liesWerte(b, rest, n, arten, vor) {
  const werte = new Int32Array(n * arten.length);
  for (let s = 0; s < arten.length; s++) {
    const w = werte.subarray(s * n, (s + 1) * n), i = rest + 3 * s * n, j = i + n, h = j + n, art = arten[s], ort = s < 3;
    for (let v = 0, o = 0; v < n; v++, o += 4) {
      const r = b[i + v] | b[j + v] << 8 | b[h + v] << 16, x = vor[o], y = vor[o + 1]; let q;
      if (ort && vor[o + 3] >= 0) q = w[vor[o + 3]]; else if (x < 0) q = v ? w[v - 1] : 0; else if (y < 0 || art === 1) q = w[x]; else q = art === 0 ? w[x] + w[y] - w[vor[o + 2]] : w[x] + w[y] >> 1;
      w[v] = q + ((r >>> 1) ^ -(r & 1));
    }
  }
  return werte;
}
