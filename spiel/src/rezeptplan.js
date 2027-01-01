// Rechnet für das Rezeptbuch: Gesamtpreis, offener Betrag, Wege und was beim Schmieden wirklich verbraucht wird. Ohne Grafik.
import { lies, saetze } from './ausruestung.js';
import { plane } from './herstellen.js';

const speicher = new WeakMap();
/** Je Spieldaten einmal: Rezepte nach Ergebnis und nach Zutat, dazu der volle Preis jedes Teils. */
export function buch(g) {
  let b = speicher.get(g); if (b) return b; b = { wird: new Map(), aus: new Map(), preis: new Map() }; speicher.set(g, b);
  g.rezepte.forEach((r, i) => { if (!b.wird.has(r.wird)) b.wird.set(r.wird, []); b.wird.get(r.wird).push(i); for (const z of new Set(r.aus)) { if (!b.aus.has(z)) b.aus.set(z, []); if (!b.aus.get(z).includes(r.wird)) b.aus.get(z).push(r.wird); } }); return b;
}
/** Lässt sich das Teil für Gold kaufen, wenn auch vielleicht nicht in dieser Welle? */
const ware = (g, id) => !!g.dinge[id].laden || g.dinge[id].meister === 'grund';
/** Ganzer Preis von den Grundteilen an, über den billigsten Weg. `fund` zählt Zutaten, die es nur als Beute gibt. */
export function gesamt(g, id, weg = null) {
  const b = buch(g), key = weg === null ? id : `${id}|${weg}`; if (b.preis.has(key)) return b.preis.get(key); let best = weg === null && ware(g, id) ? { gold: g.dinge[id].preis, fund: 0 } : null;
  b.preis.set(key, { gold: 0, fund: 1 }); for (const i of best ? [] : weg === null ? b.wird.get(id) ?? [] : [weg]) { const r = g.rezepte[i], q = r.aus.reduce((n, z) => { const p = gesamt(g, z); return { gold: n.gold + p.gold, fund: n.fund + p.fund }; }, { gold: r.gold, fund: 0 }); if (!best || q.fund < best.fund || (q.fund === best.fund && q.gold < best.gold)) best = q; }
  best ??= { gold: 0, fund: 1 }; b.preis.set(key, best); return best;
}
/** Was von einem Weg noch zu zahlen ist, wenn die vorhandenen Teile hineinwandern. Ein Teil zählt nur einmal. */
export function offen(s, i) {
  const g = s.daten.gegenstaende, b = buch(g), hat = [...s.held.lager, ...s.helden.flatMap((h) => h.tasche)].filter((c) => c && !lies(c).schloss).map((c) => lies(c).basis);
  const zahle = (r, tief) => r.aus.reduce((n, z) => { const k = hat.indexOf(z); if (k >= 0) { hat.splice(k, 1); return n; } if (ware(g, z)) return { gold: n.gold + g.dinge[z].preis, fund: n.fund }; const l = b.wird.get(z); if (!l || tief > 4) return { gold: n.gold, fund: n.fund + 1 }; const w = l.reduce((a, q) => (gesamt(g, z, q).fund < gesamt(g, z, a).fund || (gesamt(g, z, q).fund === gesamt(g, z, a).fund && gesamt(g, z, q).gold < gesamt(g, z, a).gold) ? q : a)), q = zahle(g.rezepte[w], tief + 1); return { gold: n.gold + q.gold, fund: n.fund + q.fund }; }, { gold: r.gold, fund: 0 });
  return zahle(g.rezepte[i], 0);
}

const setzahl = (h, tasche) => saetze(tasche.filter(Boolean).map((k) => ({ id: k, ...h.ding(k) })), h.spiel.daten.gegenstaende).zahl;
/** Welche Stücke genau verschwinden, was dabei verloren geht und was zurückkommt. */
export function verbrauch(s, p) {
  const g = s.daten.gegenstaende, teile = p.da.map((q) => { const l = lies(q.id); return { id: q.id, wo: q.ort === 'lager' ? 'aus dem Lager' : `trägt ${q.held.daten.name}`, getragen: q.ort === 'tasche', plus: l.plus, zusatz: l.zusatz, runen: l.runen, plan: !!q.garnitur }; }), saetzeWeg = [];
  for (const h of s.helden) { const weg = p.da.filter((q) => q.ort === 'tasche' && q.held === h).map((q) => q.i); if (!weg.length) continue; const vor = setzahl(h, h.tasche), nach = setzahl(h, h.tasche.map((c, i) => (weg.includes(i) ? null : c))); for (const [k, n] of Object.entries(vor)) for (const ab of Object.keys(g.saetze[k]?.boni ?? {})) if (n >= +ab && (nach[k] ?? 0) < +ab) saetzeWeg.push(`${h.daten.name} verliert Set ${g.saetze[k].name}, ${ab} Teile`); }
  return { teile, runen: teile.flatMap((t) => t.runen), saetzeWeg };
}

const WIRKUNG = {
  angriff: ['Angriff', (d, t) => d.schaden || d.tempo || d.krit || /mehr Schaden|Treffer/.test(t)], schutz: ['Schutz', (d, t) => d.ruestung || d.lp || d.ausweichen || /Schild|weniger weh/.test(t)],
  zauber: ['Fähigkeiten', (d, t) => d.mana || d.zauberkraft || d.eile || d.manaReg || /Mana|Fähigkeit/.test(t)], heilung: ['Heilung', (d, t) => d.lpReg || /[Hh]eil/.test(t)],
  kontrolle: ['Bremsen und Halten', (d, t) => d.bremsaura || /langsamer|bremst|Bremst|fest|betäub/.test(t)], tuerme: ['Türme', (d, t) => d.turmKraft || d.bauTempo || /Turm|Türme/.test(t)], kraft: ['Aktive Kraft', (d) => !!d.kraft],
};
export const WIRKUNGEN = Object.fromEntries(Object.entries(WIRKUNG).map(([k, [n]]) => [k, n]));
const texte = new WeakMap();
/** Aller Text eines Teils, für Suche und Wirkungsfilter. */
export function volltext(g, id) { let m = texte.get(g); if (!m) texte.set(g, m = new Map()); if (!m.has(id)) { const d = g.dinge[id]; m.set(id, [d.name, d.text ?? '', ...(d.effekte ?? []).map((e) => (typeof e === 'string' ? g.effekte[e] : e)?.text ?? ''), d.kraft?.name ?? '', d.kraft?.text ?? ''].join(' ')); } return m.get(id); }
export const wirkt = (g, id, art) => !!WIRKUNG[art]?.[1](g.dinge[id], volltext(g, id));

/** Alle Ergebnisse mit ihren Wegen und dem Stand dazu. Der beste Weg steht vorn: machbar, dann vollständig, dann billig. */
export function stand(s) {
  const g = s.daten.gegenstaende; return [...buch(g).wird].map(([id, l]) => {
    const wege = l.map((i) => { const r = g.rezepte[i], p = plane(s, r); return { i, r, p, geht: p.machbar && s.gold >= p.gold, fehlt: p.kauf.filter((k) => !k).length }; }).sort((a, b) => b.geht - a.geht || (b.geht && b.p.bereit) - (a.geht && a.p.bereit) || a.p.fehlt.length - b.p.fehlt.length || a.fehlt - b.fehlt || a.p.gold - b.p.gold || a.i - b.i);
    return { id, wege, geht: wege[0].geht, eine: wege.some((w) => !w.geht && w.p.fehlt.length === 1), nah: 1 - wege[0].p.fehlt.length / wege[0].r.aus.length, ziel: s.ziele.includes(id) };
  });
}
