// Wie sich Türme bewegen: Der Kopf dreht mit Schwung, der Schuss stößt zurück, beim Bauen und Aufrüsten rastet der Aufbau kurz ein.
// Verändert nur das Bild, nie den Spielzustand. Wohin ein Turm zielt und wann er schießt, entscheidet allein das Spiel.

const PI = Math.PI, PI2 = PI * 2, klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), weich = (a, b, v) => { const t = klemm((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** flink: wie schnell der Kopf dreht. ruhe: wie stark der Schwung gedämpft ist, unter 1 schwingt er etwas nach. stoss: Weg des Rückstoßes in Feldern. nick: wie weit sich das Rohr hebt. beb: wie weit der ganze Turm mitgeht. */
const GRUND = { flink: 22, ruhe: 0.82, stoss: 0.05, nick: 0, beb: 0 };
export const TURMGANG = {
  himmel: { flink: 20, ruhe: 0.75, stoss: 0.1, nick: 0.07, beb: 0.014 }, pfeil: { flink: 26, stoss: 0.06, nick: 0.03 }, kanone: { flink: 20, ruhe: 0.75, stoss: 0.19, nick: 0.12, beb: 0 }, harpune: { flink: 19, ruhe: 0.75, stoss: 0.15, nick: 0.08, beb: 0.016 }, baliste: { flink: 20, ruhe: 0.75, stoss: 0.17, nick: 0.09, beb: 0.018 },
  seuchenmoerser: { flink: 18, ruhe: 0.75, stoss: 0.1, nick: 0.2, beb: 0.02 }, wacht: { flink: 26, stoss: 0.05, nick: 0.03 }, saeure: { flink: 20, stoss: 0.07, nick: 0.05 }, seelenbrecher: { flink: 19, stoss: 0.1, nick: 0.05, beb: 0.01 }, linse: { flink: 26, ruhe: 1, stoss: 0 }, spiegel: { ruhe: 1, stoss: 0.03 },
};
/** Sekunden. Kurz genug, dass schnelles Bauen nie auf das Bild wartet. */
export const DAUER = { bau: 0.2, stufe: 0.32 };

/** Rückstoß als Feder: nach rund 60 ms ganz hinten, nach weiteren 200 ms wieder vorn. */
const HART = 330, ZAEH = 34.5, STOSS = 50;

/** Dreht den Kopf wie eine träge Masse an einer Feder und rechnet den Rückstoß aus. Gibt { w, zurueck, nick } an. */
export function richte(m, art, t, { zeit, dt, ruhig }) {
  const G = { ...GRUND, ...TURMGANG[art] }, z = m.gang ??= { w: m.kopf.rotation.y, v: 0, x: 0, xv: 0, rueck: t.rueck, soll: t.winkel, still: 0, um: 0 };
  z.still = t.rueck > 0 || Math.abs(t.winkel - z.soll) > 1e-4 ? 0 : z.still + dt; z.soll = t.winkel; z.um += ((z.still > 3 && !ruhig ? 1 : 0) - z.um) * (1 - Math.exp(-dt * 1.5));
  const soll = PI / 2 - t.winkel + Math.sin(zeit * 0.45 + t.x * 2.1 + t.y) * 0.32 * z.um, schuss = t.rueck > z.rueck + 0.2; z.rueck = t.rueck;
  if (schuss) { let a = soll - z.w; a -= Math.round(a / PI2) * PI2; z.w += a * 0.6; } // beim Schuss zeigt das Rohr aufs Ziel
  if (schuss) z.xv += STOSS * Math.min(1, 1.1 / Math.max(0.6, t.daten.takt ?? 1));
  for (let rest = Math.min(dt, 0.1); rest > 0; rest -= 1 / 120) {
    const h = Math.min(rest, 1 / 120); let a = soll - z.w; a -= Math.round(a / PI2) * PI2; z.v += (a * G.flink * G.flink - 2 * G.ruhe * G.flink * z.v) * h; z.w += z.v * h; z.xv += (-HART * z.x - ZAEH * z.xv) * h; z.x += z.xv * h;
  }
  return { w: z.w, zurueck: z.x * G.stoss, nick: z.x * G.nick, beb: ruhig ? 0 : z.x * G.beb };
}

/** Bauen und Aufrüsten, q von 0 bis 1. Das Fundament sitzt sofort, der Aufbau setzt sich, der Kopf rastet zuletzt ein. */
export function baulage(q, stufe, ruhig) {
  if (q >= 1 || ruhig) return { hoch: 1, breit: 1, kopf: 0, glanz: 0, sitzt: true };
  const p = weich(0, 0.6, q), unten = stufe ? 0.93 : 0.3, feder = Math.sin(klemm((q - 0.5) / 0.5) * PI * 2) * (1 - q) * (stufe ? 0.08 : 0.16), f = weich(0.1, 0.72, q);
  return { hoch: unten + (1 - unten) * p + feder, breit: 1 - feder * 0.4, kopf: (1 - f * f) * 0.4, glanz: stufe ? Math.sin(q * PI) : 0, sitzt: q > 0.7 };
}
export const bauschritt = (m, dt) => dt / DAUER[m.stufe ? 'stufe' : 'bau'];
