// Rechnet alle Klänge selbst aus: Rauschen, Filter, Hüllkurven. Keine Aufnahmen, keine fremden Dateien.
// Reine Zahlenfelder ohne Browser, damit Tests Spitzen, Länge und Unterschiede messen können.
export const RATE = 32000, TAU = Math.PI * 2;
export const wuerfel = (saat) => { let z = (saat * 7919 + 13) % 2147483647 || 1; return (a = 0, b = 1) => { z = z * 16807 % 2147483647; return a + z / 2147483647 * (b - a); }; };
export const leer = (sekunden, rate = RATE) => new Float32Array(Math.ceil(sekunden * rate));

/** Mischt `quelle(t, i)` ab `ab` Sekunden dazu. auf = Einschwingen, ab klingt es mit `hall` aus. */
export function lege(ziel, ab, dauer, laut, quelle, { auf = 0.002, hall = 5, rate = RATE, ring = false } = {}) {
  const n = Math.floor(dauer * rate), s = Math.floor(ab * rate);
  for (let i = 0; i < n; i++) { const k = ring ? (s + i) % ziel.length : s + i; if (k >= ziel.length) break; const t = i / rate, h = Math.min(1, t / auf) * Math.exp(-hall * t / dauer) * Math.min(1, (n - i) / (rate * 0.004)); ziel[k] += quelle(t, i) * h * laut; }
  return ziel;
}
/** Ton, der von einer Höhe zur anderen gleitet. obertoene: Lautstärke je Vielfachem. */
export function gleiten(von, nach, dauer, obertoene = [1], rate = RATE) { let p = 0; return (t) => { p += von * (nach / von) ** Math.min(1, t / dauer) / rate; let s = 0; for (let k = 0; k < obertoene.length; k++) if (obertoene[k]) s += Math.sin(TAU * p * (k + 1)) * obertoene[k]; return s; }; }
/** Rauschen durch einen Bandfilter, dessen Mitte wandern darf. */
export function rauschen(w, von, nach = von, dauer = 1, guete = 1, rate = RATE) {
  let a = 0, b = 0; const grenze = 0.9 * (Math.hypot(1 / guete, 2) - 1 / guete); return (t) => { const f = Math.min(rate * 0.22, von * (nach / von) ** Math.min(1, t / dauer)), g = Math.min(grenze, 2 * Math.sin(Math.PI * f / rate)), hoch = w(-1, 1) - a - b / guete; b += g * hoch; a += g * b; return b; };
}
/** Bringt den Klang auf eine feste Spitze und nimmt den Gleichanteil heraus. */
export function stimme(x, spitze = 0.8) { let m = 0, s = 0; for (const v of x) s += v; s /= x.length; for (let i = 0; i < x.length; i++) { x[i] -= s * Math.min(1, i / 200, (x.length - 1 - i) / 200); m = Math.max(m, Math.abs(x[i])); } if (m > 0) for (let i = 0; i < x.length; i++) x[i] *= spitze / m; return x; }
/** Kurze Rückwürfe wie von Felswänden. */
export function raum(x, zeiten, laut) { const o = x.slice(); let t = 0; for (const z of zeiten) { const d = Math.floor(z * RATE); t = 0; for (let i = d; i < x.length; i++) { t += (o[i - d] - t) * 0.35; x[i] += t * laut * (1 - z * 1.6); } } return x; }
