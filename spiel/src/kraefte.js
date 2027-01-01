// Fähigkeiten, die an Gegenständen hängen. Sie kosten kein Mana, nur Zeit, und werden mit der Stufe des Helden stärker.
import { LEGENDE, lohntLegende } from './legendenkraft.js';
const fern = (h, g) => Math.hypot(g.x - h.x, g.y - h.y);

/** Alle Kräfte der angelegten Teile, jedes Teil einmal. */
export function sammleKraefte(dinge) { const l = [], da = new Set(); for (const d of dinge) if (d.kraft && !da.has(d.kraft.name)) { da.add(d.kraft.name); l.push({ id: d.kraft.name, legende: !!LEGENDE[d.kraft.art], zeichen: d.zeichen, farbe: d.farbe, ding: d.name, k: d.kraft }); } return l; }
/** Die Fähigkeit mit den Werten der jetzigen Stufe. */
export const kraftWerte = (h, k) => ({ farbe: '#ffd24a', ...k, ...(k.max > 20 && k.jeStufe ? { max: k.max + k.jeStufe * h.stufe } : {}), ...(k.schaden ? { schaden: k.schaden + (k.jeStufe ?? 0) * h.stufe } : {}) });
export function kraftText(h, k) { const w = kraftWerte(h, k); return k.text.replace(/\{(\w+)(%?)\}/g, (_, q, p) => { const v = w[q]; return p ? `${Math.round(v * 100)} %` : `${Math.round(v * 10) / 10}`.replace('.', ','); }); }

/** Arten, die kein Held von sich aus kann. Liefert false, wenn es gerade nichts bringt. */
export const EIGENE = {
  ...LEGENDE,
  stille(h, f) { const s = h.spiel, l = s.gegner.aktiv.filter((g) => s.zielbar(g)); if (!l.length) return false; s.melde('zeitriss', { x: h.x, y: h.y, r: 6, farbe: f.farbe }); for (const g of l) s.betaeube(g, f.dauer * (g.daten.leben ? 0.5 : 1)); },
  wall(h, f) { const s = h.spiel; if (!s.gegner.aktiv.length) return false; for (const q of s.helden) if (q.lebt) { q.deckung = { punkte: q.maxLp * f.anteil, bis: s.zeit + f.dauer }; s.melde('zauber', { x: q.x, y: q.y, farbe: '#9ac8ff' }); } },
  heilen(h, f) { const s = h.spiel, wund = s.helden.some((q) => q.lebt && q.lp < q.maxLp * 0.98), l = h.kette.umkreis(h.x, h.y, f.radius); if (!wund && !l.length) return false; for (const q of s.helden) { q.heile(q.maxLp * f.anteil); if (q.lebt) s.melde('lichtsaeule', { x: q.x, y: q.y, farbe: f.farbe }); } s.melde('explosion', { x: h.x, y: h.y, r: f.radius }); for (const g of l) h.kette.abgeleitet(g, f.schaden * (1 + h.zauberkraft + h.feuerkraft)); },
  turmhast(h, f) { const s = h.spiel; if (!s.gegner.aktiv.length) return false; s.turmhast = { wert: f.wert, bis: s.zeit + f.dauer }; s.melde('wunder', { x: h.x, y: h.y, r: 3, leben: 0 }); },
  satz(h, f) { const s = h.spiel, g = s.gegner.aktiv.filter((n) => s.zielbar(n) && !n.daten.flug).sort((a, b) => a.rest - b.rest)[0]; if (!g) return false; s.melde('sprung', { x: h.x, y: h.y, zx: g.x, zy: g.y }); h.x = g.x; h.y = g.y; h.weg = []; h.befehl.weg = []; h.ziel = g; h.holtAus = 0; s.melde('stampf', { x: g.x, y: g.y, r: f.radius }); for (const n of h.kette.umkreis(g.x, g.y, f.radius)) h.kette.abgeleitet(n, f.schaden * (1 + h.zauberkraft)); },
  goldrausch(h, f) { const s = h.spiel; if (!s.gegner.aktiv.length) return false; s.goldrausch = { wert: f.wert, bis: s.zeit + f.dauer }; s.melde('rausch', { x: h.x, y: h.y, farbe: f.farbe }); },
};

/** Lohnt es sich gerade, wenn der Held selbst entscheidet? */
export function lohnt(h, f) {
  if (LEGENDE[f.art]) return lohntLegende(h, f);
  const s = h.spiel, l = s.gegner.aktiv.filter((g) => s.zielbar(g)), nah = l.filter((g) => fern(h, g) <= (f.reichweite ?? 3)), boss = l.some((g) => g.daten.leben), not = l.some((g) => g.rest < 3);
  if (f.art === 'heilen') return s.helden.some((q) => q.lebt && q.lp < q.maxLp * 0.5); if (f.art === 'satz') return !!l.length && not && !nah.some((g) => g.rest < 3);
  if (f.art === 'stille') return not || (boss && l.length > 3); if (f.art === 'wall') return nah.length >= 3 || (boss && nah.length > 0); if (['turmhast', 'goldrausch'].includes(f.art)) return l.length >= 6 || boss;
  return nah.length >= (f.abkling > 25 ? 4 : 2) || nah.some((g) => g.daten.leben || g.rest < 3);
}
