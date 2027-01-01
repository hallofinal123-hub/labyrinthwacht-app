// Was sich an einem Turm verbessern lässt. Pfeil, Zähler, Liste, Vorschau und Kauf fragen alle hier. Ohne Grafik.
import { RANG } from './heldenbau.js';
import { AB, spezliste } from './spezial.js';
export const ROEM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const NULL = { gold: 0, holz: 0, splitter: 0 };

/** Der Name eines Turms mit Stufe und Verstärkung, zum Beispiel „Frost VI +2“. */
export const turmname = (t, daten = null) => `${t.daten.name}${t.art === 'barrikade' ? '' : ` ${t.daten.held ? RANG[t.stufe] : ROEM[t.stufe]}`}${t.plus ? ` +${t.plus}` : ''}${daten && t.spez !== null && t.spez !== undefined ? `, ${daten.tuerme.spezial.bauwerke[t.art].wege[t.spez].name}` : ''}`;
/** Was fehlt, als Satz: „Noch 70 Gold und 1 Holz“. */
export function fehltText(f) { const l = [f.gold && `${f.gold} Gold`, f.holz && `${f.holz} Holz`, f.splitter && `${f.splitter} Splitter`].filter(Boolean); return l.length ? `Noch ${l.length > 2 ? `${l.slice(0, -1).join(', ')} und ${l.at(-1)}` : l.join(' und ')}` : ''; }

/** Kosten in Worten, nur was wirklich anfällt. */
export const kostenWort = (p) => [p.gold && `${p.gold} Gold`, p.holz && `${p.holz} Holz`, p.splitter && `${p.splitter} Splitter`].filter(Boolean).join(', ');
/** Was zu einer Verbindung fehlt: „Noch nötig: Blitz VI, 2 × Pfeil VI“. */
export const teilnamen = (d, art) => { const n = {}; for (const k of d.tuerme[art].kombi) n[k] = (n[k] ?? 0) + 1; return Object.entries(n).map(([k, z]) => `${z > 1 ? `${z} × ` : ''}${d.tuerme[k].name}`).join(', '); };
export const kombifehlt = (d, k) => { const n = {}; for (const f of k.fehlt) n[f.art] = (n[f.art] ?? 0) + 1; return `Noch nötig: ${Object.entries(n).map(([a, z]) => `${z > 1 ? `${z} × ` : ''}${d.tuerme[a].name} VI`).join(', ')}`; };

/** Alle Schritte nach vorn für diesen Turm. `geht`: jetzt erlaubt und bezahlbar. `grund`: was außer Material im Weg steht. `fehlt`: das fehlende Material. */
export function angebote(s, t) {
  const l = [], haben = { gold: s.gold, holz: s.holz, splitter: s.haupt?.splitter ?? 0 };
  const dazu = (id, name, preis, grund, mehr = {}) => { const p = { gold: preis.gold ?? 0, holz: preis.holz ?? 0, splitter: preis.splitter ?? 0 }, fehlt = Object.fromEntries(Object.keys(NULL).filter((k) => p[k] > haben[k]).map((k) => [k, p[k] - haben[k]])); l.push({ id, name, preis: p, grund: grund ?? null, fehlt, geht: !grund && !Object.keys(fehlt).length && !s.vorbei, ...mehr }); };
  if (t.art === 'barrikade') return l;
  if (t.daten.held) { const r = s.heldenbau.preis(t.art, t.stufe + 1); if (r) dazu('stufe', `Rang ${RANG[t.stufe + 1]}`, { gold: r.gold, holz: r.holz }, s.heldenbau.sperre(t)); return l; }
  const gold = s.ausbauPreis(t), wege = gold ? s.wegwahl(t) : null;
  if (wege) wege.forEach((w, i) => dazu(`weg${i}`, `Stufe ${ROEM[t.stufe + 1]}: ${w.name}`, { gold, holz: s.ausbauHolz(t) }, null, { weg: i }));
  else if (gold) dazu('stufe', `Stufe ${ROEM[t.stufe + 1]}`, { gold, holz: s.ausbauHolz(t) });
  const h = s.hoeher(t), liste = spezliste(s, t.art);
  if (t.stufe >= AB && t.spez === null) liste.forEach((w, i) => dazu(`wahl${i}`, `Spezialisierung: ${w.name}`, {}, null, { spez: i, stufe: t.stufe }));
  else if (h) (h.wahl ? [0, 1] : [t.spez]).forEach((i) => dazu(h.wahl ? `spez${i}` : 'hoeher', `Stufe ${ROEM[h.stufe]}: ${liste[i].name}`, h, h.sperre, { spez: i, stufe: h.stufe }));
  const kombis = s.kombis(t); // alle fertigen und die nächstliegende, der Rest steht im Kombi-Fenster
  for (const k of kombis.filter((q, i) => q.bereit || i === kombis.findIndex((x) => !x.bereit))) dazu(`kombi-${k.art}`, `Kombi: ${k.daten.name}`, { gold: k.daten.kosten, holz: k.daten.holz }, k.bereit ? null : k.sperre ?? kombifehlt(s.daten, k), { kombi: k.art });
  if (t.daten.kombi) { const b = s.buende(t)[0]; if (b) dazu('bund', `${b.neu ? `Stern ${b.sterne}` : 'Mehr Kraft'}: mit ${b.turm.daten.name} verbinden`, { gold: b.daten.kosten, holz: b.daten.holz }, null, { bund: b.turm }); }
  const plus = s.steine.verstaerkPreis(t); if (plus) dazu('plus', `Verstärken auf +${t.plus + 1}`, { gold: plus });
  return l;
}

/** 'jetzt': mindestens ein Kauf geht. 'spaeter': es gibt noch etwas, aber nicht jetzt. 'fertig': nichts mehr. 'keins': Bau ohne Stufen. */
export const lage = (t, l) => (t.art === 'barrikade' ? 'keins' : l.some((a) => a.geht) ? 'jetzt' : l.length ? 'spaeter' : 'fertig');
/** Der Satz in der Liste, wenn gerade nichts geht: das Nächstliegende. */
export function warum(l) { const a = l.find((q) => !q.grund) ?? l[0]; return !a ? 'Fertig' : a.grund ?? `${fehltText(a.fehlt)}`; }

/** Kauft genau diesen Schritt. Geprüft wird im Augenblick des Kaufs noch einmal, nicht nach dem, was angezeigt war. */
export function kaufe(s, t, id) {
  if (!s.steht(t)) return { ok: false, grund: 'Der Turm steht nicht mehr' }; const a = angebote(s, t).find((q) => q.id === id); if (!a) return { ok: false, grund: 'Das ist hier nicht mehr möglich' }; if (!a.geht) return { ok: false, grund: a.grund ?? fehltText(a.fehlt), fehlt: a.fehlt };
  if (a.bund) return s.binde(t, a.bund); if (a.kombi) return s.verschmelze(t, a.kombi); if (a.spez !== undefined) return { ok: id.startsWith('wahl') ? s.waehleSpez(t, a.spez) : s.steigere(t, a.spez), turm: t }; return { ok: id === 'plus' ? s.steine.verstaerke(t) : s.ausbauen(t, a.weg ?? 0), turm: t };
}

/** Übersicht über alle Türme, nur neu gerechnet, wenn sich etwas geändert hat, was den Ausbau betrifft. */
export class Ausbauliste {
  constructor() { this.marke = ''; this.liste = []; }
  hole(s) {
    let m = `${s.gold} ${s.holz} ${s.haupt?.splitter ?? 0} ${s.welle} ${s.zustand} ${s.abgeschlossen} ${s.endlos.an} ${s.ausbaurabatt} ${s.lehre.rabatt('staerken')}`; for (const h of s.helden) m += ` ${h.ausbauRabatt}`; for (const t of s.tuerme) m += `|${t.art}${t.kx},${t.ky},${t.stufe},${t.plus},${t.weg},${t.spez},${t.bund?.length ?? 0}`;
    if (this.marke === m && this.spiel === s) return this.liste; this.marke = m; this.spiel = s; this.liste = s.tuerme.map((t) => { const l = angebote(s, t); return { t, angebote: l, lage: lage(t, l) }; }).filter((e) => e.lage !== 'keins'); return this.liste;
  }
  jetzt(s) { return this.hole(s).filter((e) => e.lage === 'jetzt'); }
}
