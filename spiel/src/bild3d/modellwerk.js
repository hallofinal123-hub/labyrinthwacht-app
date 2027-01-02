// Holt eine Modelldatei und lässt sie neben dem Spiel auspacken, damit beim Start und beim Blättern nichts stockt. Darf kein Arbeiter laufen, rechnet das Spiel selbst.
import { Nebenwerk, neuerArbeiter } from '../nebenwerk.js';
import { AUSPACKER } from './formrechnen.js';
let werk = null;
/** `art` steht in AUSPACKER, `datei` liegt unter daten/. Was man gleich sehen will, ist eilig. */
export async function lade(art, datei, { eilig = false, teile = [] } = {}) {
  const a = await fetch(new URL(`../../daten/${datei}`, import.meta.url)); if (!a.ok) throw new Error(a.status); const text = await a.text();
  werk ??= new Nebenwerk(() => (typeof createImageBitmap === 'undefined' ? null : neuerArbeiter('modell', new URL('../modellarbeiter.js', import.meta.url))), (w, q) => AUSPACKER[w](...q)); return werk.rechne(art, [text, ...teile], eilig);
}
