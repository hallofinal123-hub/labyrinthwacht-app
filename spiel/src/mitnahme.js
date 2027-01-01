// Spielstand mitnehmen: packt alles, was dieses Spiel auf dem Gerät gemerkt hat, in einen Text zum Kopieren, und setzt ihn anderswo wieder ein.
import { pruefeStand } from './stand.js';
import { istStand } from './plaetze.js';
const KOPF = 'LW1.', VORNE = 'labyrinth-', NICHT = new Set(['labyrinth-stand-defekt', 'labyrinth-vorher']), HOECHSTENS = 4e6;
/** Der Zugang zum Abgleich gehört zu diesem Gerät und verlässt es nie. */
const darf = (k) => !NICHT.has(k) && !k.startsWith('labyrinth-abgleich');
const durch = async (bytes, strom) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(strom)).arrayBuffer());

export function sammle(speicher) { const o = {}; for (let i = 0; i < speicher.length; i++) { const k = speicher.key(i); if (k.startsWith(VORNE) && darf(k)) o[k] = speicher.getItem(k); } return o; }

/** Alles Gemerkte als Text. gzip bringt eine Prüfsumme mit, ein halb kopierter Text fällt also auf. */
export async function packe(speicher) {
  const b = await durch(new TextEncoder().encode(JSON.stringify(sammle(speicher))), new CompressionStream('gzip')); let s = ''; for (const n of b) s += String.fromCharCode(n); return KOPF + btoa(s);
}

/** Liest einen Text und prüft ihn. Wirft einen verständlichen Fehler und ändert nichts. */
export async function lies(text, daten) {
  const t = String(text).replace(/\s+/g, ''); if (!t) throw new Error('Füge zuerst den kopierten Text ein.'); if (!t.startsWith(KOPF)) throw new Error('Das ist kein Spielstand aus Labyrinthwacht.'); if (t.length > HOECHSTENS) throw new Error('Der Text ist zu lang.');
  let o; try { o = JSON.parse(new TextDecoder().decode(await durch(Uint8Array.from(atob(t.slice(KOPF.length)), (c) => c.charCodeAt(0)), new DecompressionStream('gzip')))); } catch { throw new Error('Der Text ist unvollständig. Kopiere ihn noch einmal ganz.'); }
  if (!o || typeof o !== 'object' || !Object.entries(o).every(([k, v]) => k.startsWith(VORNE) && darf(k) && typeof v === 'string')) throw new Error('Der Text enthält keinen Spielstand.');
  const l = Object.keys(o).filter((k) => istStand(k) && o[k]); let fehler; const gut = l.filter((k) => { try { pruefeStand(daten, JSON.parse(o[k])); return true; } catch (e) { fehler ??= e; return false; } }); if (l.length && !gut.length) throw fehler; return o; // ein einzelner alter Platz hält die übrigen nicht auf
}

/** Ersetzt das Gemerkte. Das Bisherige bleibt unter eigenem Namen liegen. Geht etwas schief, gilt wieder das Alte. */
export function setzeEin(speicher, neu) {
  const alt = sammle(speicher), leere = () => Object.keys(sammle(speicher)).forEach((k) => speicher.removeItem(k)), fuelle = (o) => Object.entries(o).forEach(([k, v]) => speicher.setItem(k, v));
  try { leere(); fuelle(neu); } catch (e) { leere(); fuelle(alt); throw e; }
  try { speicher.setItem('labyrinth-vorher', JSON.stringify(alt)); } catch { /* kein Platz für die Sicherung */ }
}
