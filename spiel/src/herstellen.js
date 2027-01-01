// Herstellen, Kaufen und gleich Anlegen, auch für den anderen Helden. Prüft erst alles, zahlt dann. Ohne Grafik.
import { lies } from './ausruestung.js';
import { besterWechsel } from './bewertung.js';

const nein = (grund, mehr = {}) => ({ ok: false, grund, ...mehr });
/** So viele Rezepte lassen sich als Ziel merken. Ihre fehlenden Zutaten fallen öfter. */
export const ZIELE_MAX = 3;
const MERKLISTE = ['tasche', 'garnituren'];

/** Führt der Händler dieses Teil gerade? */
export const kaufbar = (h, id) => !!h.dinge[id].laden || (h.dinge[id].meister ? h.schmiedeteile().includes(id) : h.angebot().includes(id));

/** Ab welcher Welle die Esse heiß genug für dieses Stück ist, 0 heißt: jetzt schon. */
export function esseAb(s, id) { const g = s.daten.gegenstaende, ab = g.meister?.handel.abWelle?.[g.dinge[id].meister] ?? 0; return (s.zustand === 'welle' ? s.welle : s.welle + 1) >= ab ? 0 : ab; }

/** Was ein Rezept braucht: wo die Zutaten liegen, was fehlt und was es kostet. Das Lager geht vor, der andere Held kommt zuletzt. */
export function plane(spiel, rezept, held = spiel.held) {
  const weit = (p) => (p.ort === 'lager' ? 0 : p.held === held ? 1 : 2), plan = held.fuerGarnitur(), vorrat = [...held.lager.map((id, i) => ({ id, ort: 'lager', i, held, garnitur: plan.has(i) })), ...spiel.helden.flatMap((h) => h.tasche.map((id, i) => ({ id, ort: 'tasche', i, held: h })))]
    .filter((p) => p.id && !lies(p.id).schloss).sort((a, b) => weit(a) + !!a.garnitur * 3 - weit(b) - !!b.garnitur * 3 || a.id.length - b.id.length);
  const hat = rezept.aus.map((z) => { const k = vorrat.findIndex((p) => lies(p.id).basis === z); return k < 0 ? null : vorrat.splice(k, 1)[0]; }), da = hat.filter(Boolean), fehlt = rezept.aus.filter((_, k) => !hat[k]), kauf = fehlt.map((id) => (kaufbar(held, id) ? id : null));
  let gold = spiel.held.schmiedepreis(rezept), zutaten = 0; const zahl = {}; for (const id of kauf) if (id) { const d = held.ding(id), n = (held.gekauft[id] ?? 0) + (zahl[id] ?? 0); zutaten += Math.round(d.preis * (d.teurer ?? 1) ** n); zahl[id] = (zahl[id] ?? 0) + 1; } gold += zutaten;
  // Was der Spieler vermissen würde. Danach fragt das Spiel einmal nach.
  const vermisst = da.flatMap((p) => { const name = held.ding(p.id).name; return [p.ort === 'tasche' && `${p.held.daten.name} gibt ${name} her`, p.garnitur && `${name} gehört zu einer Garnitur`, p.ort === 'lager' && lies(p.id).plus > 0 && `${name} ist aufgewertet`].filter(Boolean).slice(0, 1); });
  const ab = esseAb(spiel, rezept.wird); return { rezept, hat, da, fehlt, kauf, gold, zutaten, vermisst, ab, bereit: !fehlt.length && !ab, machbar: kauf.every(Boolean) && !ab };
}

/** Der Stand vor dem Herstellen, damit es sich zurücknehmen lässt. */
const bild = (s) => JSON.stringify([s.helden.map((h) => MERKLISTE.map((k) => h[k])), s.held.lager, s.held.runen, s.held.rollen, s.held.gekauft, s.held.kiste]);
function merke(s) { return { gold: s.gold, helden: s.helden.map((h) => ({ h, werte: structuredClone(Object.fromEntries(MERKLISTE.map((k) => [k, h[k]]))) })), lager: [...s.held.lager], kiste: [...s.held.kiste], runen: { ...s.held.runen }, rollen: s.held.rollen, gekauft: { ...s.held.gekauft } }; }

/** Stellt her. `fuer` legt gleich an, ohne Angabe kommt das Teil ins Lager. Fehlt Platz oder Gold, bleibt alles, wie es war. */
export function stelleHer(spiel, rezept, fuer = null, { trotzdem = false } = {}) {
  const h = spiel.held, p = plane(spiel, rezept, fuer ?? h); if (p.ab) return nein(`Die Esse ist erst ab Welle ${p.ab} heiß genug dafür. Die Zutaten kannst du schon sammeln.`); if (!p.machbar) return nein(`Es fehlt: ${h.dinge[p.fehlt.find((id) => !kaufbar(h, id))].name}`);
  if (spiel.gold < p.gold) return nein(`Es fehlen noch ${p.gold - spiel.gold} Gold`); if (p.vermisst.length && !trotzdem) return nein(`${p.vermisst.join(', ')}. Zum Herstellen noch einmal tippen.`, { frage: true });
  const vorher = merke(spiel); for (const q of p.da) { h.werk.gibRunen(q.id); q.held.werk.tausche(q.ort, q.i, null); } for (const q of spiel.helden) q.rechne();
  const w = fuer && besterWechsel(fuer, rezept.wird), braucht = !fuer || w?.alt, frei = h.lager.indexOf(null);
  if ((fuer && !w) || (braucht && frei < 0)) { stelleWieder(spiel, vorher); return nein(fuer && !w ? 'Das lässt sich nicht anlegen' : 'Das Lager ist voll. Räume erst einen Platz frei.'); }
  if (fuer) { if (w.alt) h.lager[frei] = w.alt; fuer.tasche[w.platz] = rezept.wird; fuer.rechne(); } else h.lager[frei] = rezept.wird;
  spiel.gold -= p.gold; if (h.rollen) h.rollen--; for (const id of p.fehlt) h.gekauft[id] = (h.gekauft[id] ?? 0) + 1;
  spiel.ziele = spiel.ziele.filter((k) => k !== rezept.wird); spiel.letztesWerk = { vorher, danach: bild(spiel), bezahlt: p.gold, id: rezept.wird, welle: spiel.welle }; spiel.melde('geschmiedet', { id: rezept.wird }); return { ok: true, id: rezept.wird, statt: w?.alt ?? null, gold: p.gold };
}
function stelleWieder(s, v) { for (const { h, werte } of v.helden) Object.assign(h, structuredClone(werte)); Object.assign(s.held, { lager: [...v.lager], kiste: [...v.kiste], runen: { ...v.runen }, rollen: v.rollen, gekauft: { ...v.gekauft } }); for (const h of s.helden) h.rechne(); }

/** Lässt sich das letzte Herstellen noch zurücknehmen? Nur solange an der Ausrüstung nichts anderes geschehen ist. */
export const umkehrbar = (s) => !!s.letztesWerk && s.letztesWerk.welle === s.welle && s.letztesWerk.vorher.helden.length === s.helden.length && s.letztesWerk.danach === bild(s);
export function nimmHerstellenZurueck(s) { if (!umkehrbar(s)) return nein('Das geht nicht mehr'); const l = s.letztesWerk; s.letztesWerk = null; stelleWieder(s, l.vorher); s.gold += l.bezahlt; return { ok: true, id: l.id }; }

/** Kauft ein Teil und legt es gleich an. Das alte kommt ins Lager. */
export function kaufeFuer(spiel, id, fuer) {
  const h = spiel.held, preis = h.preis(id), w = besterWechsel(fuer, id); if (!w) return nein('Das lässt sich nicht anlegen'); if (spiel.gold < preis) return nein(`Es fehlen noch ${preis - spiel.gold} Gold`);
  const frei = h.lager.indexOf(null); if (w.alt && frei < 0) return nein('Das Lager ist voll. Räume erst einen Platz frei.'); if (w.alt) h.lager[frei] = w.alt; fuer.tasche[w.platz] = id; fuer.rechne();
  spiel.gold -= preis; h.gekauft[id] = (h.gekauft[id] ?? 0) + 1; spiel.melde('kauf', { id }); return { ok: true, statt: w.alt };
}

/** Merkt ein Rezept als Ziel oder vergisst es wieder. */
export function merkeZiel(spiel, id) { const da = spiel.ziele.includes(id); if (!da && spiel.ziele.length >= ZIELE_MAX) return nein(`Höchstens ${ZIELE_MAX} Ziele auf einmal`); spiel.ziele = da ? spiel.ziele.filter((k) => k !== id) : [...spiel.ziele, id]; return { ok: true, an: !da }; }
/** Zutaten, die für die gemerkten Ziele noch fehlen, auch die für Zwischenstufen. */
export function gesucht(spiel) {
  const l = spiel.daten.gegenstaende.rezepte, aus = new Set(), schon = new Set(), suche = (id, tief) => { if (schon.has(id)) return; schon.add(id); for (const r of l) if (r.wird === id && (!r.neben || !tief)) for (const z of plane(spiel, r).fehlt) { aus.add(z); if (tief < 3) suche(z, tief + 1); } }; for (const id of spiel.ziele) suche(id, 0); return aus;
}
