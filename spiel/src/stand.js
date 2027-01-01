// Prüft einen gespeicherten Stand, bevor er geladen wird. Wirft einen verständlichen Fehler, statt still etwas zu verlieren.
/** 11 schreiben nur Stände mit verdientem Ruhm oder laufender Großmacht (1.47.0), sonst ginge beides in älteren Fassungen still verloren. 10 schreiben nur Stände mit Heldenbau ab Rang IV oder Ahnenbau (1.46.0), alle anderen 9. 9: Talentbäume mit Eigenheiten (1.45.0). Ältere Fassungen lehnen solche Stände ab, sonst verlören sie die neuen Talente. Alte Stände lädt diese Fassung weiter. */
export const STANDVERSION = 11;
/** Fassung der Angriffspläne für wechselnde Fronten, siehe fronten.js. */
export const PLANVERSION = 1;

export function pruefeStand(daten, stand) {
  const falsch = (text) => { throw new Error(text); };
  if (!stand || typeof stand !== 'object' || !Array.isArray(stand.tuerme)) falsch('Der Stand ist unvollständig');
  if ((stand.v ?? 1) > STANDVERSION) falsch('Der Stand stammt aus einer neueren Fassung des Spiels');
  if ((stand.v ?? 1) < 3 && stand.karte !== undefined) throw Object.assign(new Error('Die Karten sind jetzt mehr als doppelt so groß, dein alter Aufbau passt nicht mehr darauf'), { veraltet: true });
  if (stand.karte !== undefined && !daten.karten[stand.karte]) falsch('Die Karte des Stands gibt es nicht');
  if (stand.weg !== undefined && !(Number.isInteger(stand.weg) && stand.weg >= 0)) falsch('Der Weg des Stands ist unlesbar');
  if (stand.held && !daten.helden.helden[stand.held.id]) falsch('Den Helden des Stands gibt es nicht');
  for (const k of ['gold', 'leben', 'welle']) if (!Number.isFinite(stand[k])) falsch('Im Stand fehlen Werte');
  if (stand.front !== undefined && !(Number.isInteger(stand.front?.saat) && stand.front.saat > 0)) falsch('Der Angriffsplan des Stands ist unlesbar');
  if ((stand.front?.plan ?? 1) > PLANVERSION) falsch('Der Angriffsplan stammt aus einer neueren Fassung des Spiels');
  if (stand.frontlauf && !(Array.isArray(stand.frontlauf.plan) && Array.isArray(stand.frontlauf.gegner) && Array.isArray(stand.frontlauf.laufend) && stand.frontlauf.gegner.every((g) => daten.gegner[g.art]) && stand.frontlauf.plan.every((g) => daten.gegner[g.art]))) falsch('Die laufende Welle des Stands ist unlesbar');
  for (const t of stand.tuerme) if (!daten.tuerme[t.art]?.kosten && !daten.heldenbauten?.bauten[t.art]) falsch(`Den Bau „${t.art}“ gibt es nicht`);
}
