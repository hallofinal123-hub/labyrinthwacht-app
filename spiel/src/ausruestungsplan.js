// Ausrüstung planen: zeigt vorher, was „Beste anlegen“ täte, und übernimmt es in einem Zug. Ohne Grafik.
// Gerechnet wird mit denselben Regeln wie beim Anlegen (schnellzugriff.js), danach steht alles wieder wie vorher.
import { saetze } from './ausruestung.js';
import { miss } from './bewertung.js';
import { legeAlle } from './schnellzugriff.js';

const nein = (grund) => ({ ok: false, grund });
const lage = (s) => ({ taschen: s.helden.map((h) => [...h.tasche]), lager: [...s.held.lager], kiste: [...s.held.kiste] });
const abdruck = (s) => JSON.stringify([s.helden.map((h) => h.id), lage(s)]);
/** Alle Teile als sortierte Liste. Vorher und nachher muss sie gleich sein, sonst ginge etwas verloren oder käme doppelt. */
const bestand = (l) => JSON.stringify([...l.taschen.flat(), ...l.lager, ...l.kiste].filter(Boolean).sort());
function stelle(s, l) { s.helden.forEach((h, i) => { h.tasche = [...l.taschen[i]]; }); s.held.lager = [...l.lager]; s.held.kiste = [...l.kiste]; for (const h of s.helden) h.rechne(); }

/** Was sich an den Sets ändert, wenn ein Held diese Teile trägt: { name, von, zu, text, gut }. */
export function setwechsel(h, neu) {
  const g = h.spiel.daten.gegenstaende, zaehle = (t) => saetze(t.map((c) => c && h.ding(c)).filter(Boolean), g).zahl, vor = zaehle(h.tasche), nach = zaehle(neu), l = [];
  for (const k of new Set([...Object.keys(vor), ...Object.keys(nach)])) { const a = vor[k] ?? 0, b = nach[k] ?? 0; if (a === b) continue; for (const [ab, q] of Object.entries(g.saetze[k].boni)) if ((a >= +ab) !== (b >= +ab)) l.push({ name: g.saetze[k].name, von: a, zu: b, text: q.text, gut: b > a }); }
  return l;
}
/** Dasselbe für einen einzelnen Wechsel aus bewertung.js. */
export const setfolge = (h, code, w) => (w ? setwechsel(h, h.tasche.map((c, i) => (i === w.platz ? code : c))) : []);

/** Rechnet den Vorschlag aus. `ohne` nennt Teile, die nicht angelegt werden sollen. Am Spiel ändert das nichts. */
export function planeAusruestung(s, ohne = new Set()) {
  const vorher = lage(s), marke = abdruck(s), neu = new Set(s.held.neu), werte = s.helden.map((h) => ({ lp: h.lp, mana: h.mana, m: miss(h) })), melde = s.melde; let nachher, danach; const garnitur = new Set([...s.held.fuerGarnitur()].map((i) => vorher.lager[i]));
  s.melde = () => {}; try { legeAlle(s, ohne); nachher = lage(s); danach = s.helden.map(miss); } finally { stelle(s, vorher); s.helden.forEach((h, i) => { h.lp = werte[i].lp; h.mana = werte[i].mana; }); s.held.neu.clear(); for (const c of neu) s.held.neu.add(c); s.melde = melde; }
  // Woher ein Teil kommt: Jede Stelle zählt einmal, auch wenn zwei gleiche Teile da sind.
  const frei = [...vorher.lager.map((c) => [c, 'Lager']), ...vorher.kiste.map((c) => [c, 'Fundkiste'])], traeger = vorher.taschen.flatMap((t, i) => t.map((c, p) => ({ c, i, p }))).filter((q) => q.c && nachher.taschen[q.i][q.p] !== q.c);
  const woher = (c) => { let k = frei.findIndex(([q]) => q === c); if (k >= 0) return frei.splice(k, 1)[0][1]; k = traeger.findIndex((q) => q.c === c); return k < 0 ? '' : s.helden[traeger.splice(k, 1)[0].i].daten.name; };
  const helden = s.helden.map((h, i) => ({ held: h, vor: werte[i].m, nach: danach[i], saetze: setwechsel(h, nachher.taschen[i]), teile: nachher.taschen[i].map((code, platz) => ({ code, platz, statt: vorher.taschen[i][platz] })).filter((q) => q.code && q.code !== q.statt).map((q) => ({ ...q, von: woher(q.code), garnitur: garnitur.has(q.code) })) }));
  return { helden, vorher, nachher, marke, ohne, zahl: helden.reduce((n, q) => n + q.teile.length, 0) };
}

/** Übernimmt den Plan ganz oder gar nicht. Hat sich seitdem etwas geändert, bleibt alles, wie es ist. */
export function uebernimm(s, plan) {
  if (!plan.zahl) return nein('Der Vorschlag ändert nichts'); if (abdruck(s) !== plan.marke) return nein('Deine Teile haben sich inzwischen geändert'); if (bestand(plan.vorher) !== bestand(plan.nachher)) return nein('Der Vorschlag passt nicht zu deinen Teilen');
  stelle(s, plan.nachher); for (const h of plan.helden) for (const t of h.teile) s.held.neu.delete(t.code); return { ok: true, zahl: plan.zahl, zurueck: { stand: plan.vorher, marke: abdruck(s) } };
}
/** Führt `tat` aus und merkt sich den Stand davor, damit sich auch „Beste anlegen“ zurücknehmen lässt. */
export function mitRueckweg(s, tat) { const stand = lage(s), wert = tat(); return { wert, zurueck: { stand, marke: abdruck(s) } }; }
export const planUmkehrbar = (s, z) => !!z && abdruck(s) === z.marke;
/** Nimmt die Übernahme zurück, solange an der Ausrüstung nichts anderes geschehen ist. */
export function nimmPlanZurueck(s, z) { if (!planUmkehrbar(s, z)) return nein('Das geht nicht mehr, seitdem hat sich etwas geändert'); stelle(s, z.stand); return { ok: true }; }
