// Farben des Abends, für das 3D-Bild und die einfache Draufsicht dieselben.
/** Vom Spätnachmittag (Aussehen der Karte) über Kupfergold in die blaue Stunde, danach der erste Morgen. Faktoren auf die Eigenfarben jeder Karte. */
export const ABEND = [
  { bei: 0, sonne: [1.02, 1, 0.96], himmel: [1, 1, 1], dunst: [1, 1, 1], tief: 1 },
  { bei: 0.55, sonne: [1.22, 0.86, 0.54], himmel: [1.08, 0.97, 0.98], dunst: [1.3, 0.94, 0.72], tief: 0.74 },
  { bei: 1, sonne: [0.56, 0.71, 1.12], himmel: [0.8, 0.98, 1.46], dunst: [0.62, 0.76, 1.12], tief: 0.86 },
];
export const MORGEN = { sonne: [1.1, 0.9, 0.86], himmel: [0.98, 0.98, 1.14], dunst: [1.2, 0.92, 0.94], tief: 0.72 };
/** Wie stark der Abend eine Karte färbt. Was schon Nacht ist, bleibt sich treu. */
export const MASS = { wald: 1, frost: 0.8, duene: 1, glut: 0.45, moor: 0.35, klamm: 1, herbst: 0.9, sterne: 0.35, kueste: 0.95 };
const misch = (a, b, t) => a + (b - a) * t;

/** Schreibt die Faktoren für einen Zeitpunkt in `z`, ohne neue Objekte anzulegen. */
export function stimmung(tag, morgen, mass, z = { sonne: [1, 1, 1], himmel: [1, 1, 1], dunst: [1, 1, 1], tief: 1 }) {
  let i = 0; while (i < ABEND.length - 2 && tag > ABEND[i + 1].bei) i++; const a = ABEND[i], b = ABEND[i + 1], t = Math.min(1, Math.max(0, (tag - a.bei) / (b.bei - a.bei)));
  for (const n of ['sonne', 'himmel', 'dunst']) for (let k = 0; k < 3; k++) z[n][k] = 1 + (misch(misch(a[n][k], b[n][k], t), MORGEN[n][k], morgen) - 1) * mass;
  z.tief = 1 + (misch(misch(a.tief, b.tief, t), MORGEN.tief, morgen) - 1) * mass; return z;
}
