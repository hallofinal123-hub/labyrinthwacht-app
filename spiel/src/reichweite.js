// Was ein Bau auf Karten mit Gelände wirklich erreicht: einzelne Wegfelder statt eines Kreises. Rechnet mit denselben Regeln wie die Zielwahl. Ohne Grafik.
import { direkt, hoehenfaktor, schussfaktor } from './gelaendewirkung.js';
import { nenne } from './regeln.js';

/** Punkte einer Route: am Boden die Wegfelder, für Flieger die gerade Linie von Station zu Station. */
export function routenpunkte(s, r, flug = false, fluss = undefined) {
  if (!flug) return s.feld.routenweg(r, fluss).map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })); const l = []; let von = r.tor.ort;
  for (const zu of [...r.punkte, r.ziel.ort]) { const n = Math.max(1, Math.round(Math.hypot(zu[0] - von[0], zu[1] - von[1]))); for (let i = 0; i < n; i++) l.push({ x: von[0] + (zu[0] - von[0]) * i / n + 0.5, y: von[1] + (zu[1] - von[1]) * i / n + 0.5 }); von = zu; } l.push({ x: von[0] + 0.5, y: von[1] + 0.5 }); return l;
}
/** Wie ein Punkt für diesen Bau liegt: frei, plus (von oben), minus (bergauf), fels (verdeckt), hang (nur bergauf zu weit) oder null (zu weit). */
export function lage(feld, d, von, p, r, flug = false) {
  const a = Math.hypot(p.x - von.x, p.y - von.y), f = schussfaktor(feld, d, von, p.x, p.y, flug); if (!f) return a <= r * hoehenfaktor(feld.hoeheBei(von.x, von.y), feld.hoeheBei(p.x, p.y)) ? 'fels' : null; if (a <= r * f) return f > 1 ? 'plus' : f < 1 ? 'minus' : 'frei'; return a <= r ? 'hang' : null;
}
/** Vorschau für einen Bau: alle Wegfelder der Routen, die er erreicht oder knapp nicht erreicht. */
export function bauvorschau(s, d, von, r, routen = s.feld.aktiv, fluss = undefined) {
  const da = new Map(), nurluft = !!d.nurluft; for (const nr of routen) for (const p of routenpunkte(s, s.feld.routen[nr], nurluft, fluss)) { const k = `${p.x} ${p.y}`; if (da.has(k)) continue; const l = lage(s.feld, d, von, p, r, nurluft); if (l) da.set(k, { ...p, art: l }); }
  const punkte = [...da.values()], n = (...a) => punkte.filter((p) => a.includes(p.art)).length; return { punkte, erreicht: n('frei', 'plus', 'minus'), plus: n('plus'), minus: n('minus'), fels: n('fels'), hang: n('hang'), hoehe: s.feld.hoeheBei(von.x, von.y) };
}
/** Der Grund in einem Satz, das Wichtigste zuerst. */
export function vorschausatz(v, d) {
  const l = [], tal = v.hoehe > 0 ? 'Talweg erreichbar' : 'Unterer Weg erreichbar'; if (v.plus) l.push(`${tal} · +12 % Reichweite`); else if (v.erreicht) l.push(`${v.erreicht} Wegfelder erreichbar`); else l.push('Erreicht den Weg hier nicht');
  if (v.fels) l.push(`Fels verdeckt ${v.fels > 6 ? 'die Kehre' : `${v.fels} ${v.fels > 1 ? 'Wegfelder' : 'Wegfeld'}`}`); if (v.minus || v.hang) l.push('bergauf −8 % Reichweite'); if (!direkt(d) && d.flaeche && d.tempo) l.push('schießt über Fels'); return l.join(' · ');
}

/** Abdeckung einer Route: Wie viele Türme jedes Wegfeld angreifen können. Rein geometrisch, ohne Schaden. `art`: boden, luft oder tarn. */
export function abdeckung(s, r, art = 'boden') {
  const flug = art === 'luft', wer = s.tuerme.filter((t) => t.daten.typ && (flug ? t.daten.luft : !t.daten.nurluft)), augen = s.tuerme.filter((t) => t.daten.sicht), weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const punkte = routenpunkte(s, r, flug).map((p) => { let n = 0; for (const t of wer) { const l = lage(s.feld, t.daten, t, p, s.reichweite(t), flug); if (l && l !== 'fels' && l !== 'hang') n++; } if (art === 'tarn' && !augen.some((t) => weit(p, t) <= s.reichweite(t)) && !s.helden.some((h) => h.lebt && weit(p, h) <= h.sicht)) n = 0; return { ...p, n }; });
  const teil = (n) => punkte.filter((p) => p.n >= n).length / (punkte.length || 1); return { punkte, eins: teil(1), drei: teil(3) };
}
export const ABDECKARTEN = { boden: 'Bodengegner', luft: 'Flieger', tarn: 'Getarnte' };
/** Welche Abdeckung für die nächste Gruppe zählt. */
export const passendeArt = (s, g) => { const G = s.daten.gegner, l = g?.eintraege ?? []; return l.length && l.every((e) => G[e.art].flug) ? 'luft' : l.length && l.every((e) => G[e.art].unsichtbar) ? 'tarn' : 'boden'; };

/** Wann eine Gruppe bei freiem Lauf am Ziel wäre, in Spielsekunden ab Wellenbeginn. */
export function ankunft(s, g, fluss = undefined) { const G = s.daten.gegner, r = s.feld.routeNr(g.route), boden = s.feld.routenlaenge(r, fluss ?? s.feld.fluss), l = routenpunkte(s, r, true); if (g.luft) { const [x, y] = s.daten.karte.sonder[g.luft], i = l.findIndex((p) => p.x === x + 0.5 && p.y === y + 0.5); if (i > 0) l.splice(0, i); } let luft = 0; for (let i = 1; i < l.length; i++) luft += Math.hypot(l[i].x - l[i - 1].x, l[i].y - l[i - 1].y); return Math.min(...g.eintraege.map((e) => e.um + (G[e.art].flug ? luft : boden) / G[e.art].tempo)); }

/** Beide Durchlässe nebeneinander: Weglängen, Ankunft der nächsten Welle, wie viel davon die eigenen Türme erreichen. */
export function passvergleich(s) {
  const f = s.feld, gruppen = s.front.gruppen(s.welle + 1) ?? []; return f.paesse.map((p) => {
    const q = p.id === f.offen ? { ok: true, fluss: f.fluss } : f.pruefePass(p.id, s.gegner.aktiv); if (!q.ok) return { id: p.id, name: p.name, offen: false, ok: false, grund: q.grund };
    const wer = s.tuerme.filter((t) => t.daten.typ && !t.daten.nurluft), nrn = f.aktiv.filter((nr) => Math.abs(f.routenlaenge(f.routen[nr], q.fluss)) < Infinity), felder = nrn.flatMap((nr) => routenpunkte(s, f.routen[nr], false, q.fluss)), frei = felder.filter((x) => wer.some((t) => { const l = lage(f, t.daten, t, x, s.reichweite(t)); return l && l !== 'fels' && l !== 'hang'; })).length;
    return { id: p.id, name: p.name, offen: p.id === f.offen, ok: true, fluss: q.fluss, wege: nrn.map((nr) => ({ nr, tor: f.routen[nr].tor.id, lang: f.routenlaenge(f.routen[nr], q.fluss) })), an: gruppen.map((g) => ({ tor: g.tor, sek: ankunft(s, g, q.fluss) })), frei, felder: felder.length };
  });
}
/** Was ein Ausbau an dieser Stelle der Partie bringt, in einem Satz mit nachgerechneten Zahlen. */
export function ausbausatz(s, a) {
  const f = s.feld, G = s.daten.tuerme; if (a.art === 'platz') { const d = G.pfeil, r = d.reichweite, l = a.felder.map(([x, y]) => bauvorschau(s, d, { x: x + 0.5, y: y + 0.5 }, r, f.routen.map((q) => q.nr)).erreicht); return `${a.felder.length} Bauplätze auf der Anhöhe. Ein Pfeilturm erreicht dort bis zu ${Math.max(...l)} Wegfelder und schießt bergab 12 % weiter.`; }
  const [von, zu] = f.zielorte, weg = (zuf) => f.flussfeld(zuf, f.i(...zu)).weite[f.i(...von)], ohne = weg(f.heldenzu(null)), mit = weg(f.heldenzu(a.id)), h = s.held; return `Nur für deine Helden. Von ${f.ziele[0].name} zu ${f.ziele[1].name} sind es ${Math.round(mit)} statt ${Math.round(ohne)} Felder${h ? `, für ${h.daten.name} etwa ${Math.round(mit / h.lauf)} statt ${Math.round(ohne / h.lauf)} s` : ''}.`;
}
export const wortZahl = (s, k, n) => `${n} ${nenne(s.daten.gegner[k], n)}`;
