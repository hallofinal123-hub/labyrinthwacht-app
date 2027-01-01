// Regeln für die Heldenauswahl: suchen, filtern, merken und zwei Helden nebeneinanderstellen. Ohne Grafik.
// Alles kommt aus den Spieldaten. Kein Held steht hier mit Namen.
import { Spiel } from './spiel.js';

export const HAUPT = { str: ['Stärke', 'faust', '#ff9a7a'], agi: ['Beweglichkeit', 'feder', '#9fe08a'], int: ['Intelligenz', 'stern', '#9fc4ff'] };
/** Je Gruppe gilt höchstens eine Wahl, die Gruppen zusammen. `m` ist die Merkliste. */
export const GRUPPEN = {
  weite: { nah: ['Nahkampf', (h) => !h.geschoss], fern: ['Fernkampf', (h) => !!h.geschoss] },
  haupt: Object.fromEntries(Object.entries(HAUPT).map(([k, [name]]) => [k, [name, (h) => h.haupt === k]])),
  merk: { fav: ['Favoriten', (h, id, m) => m.fav.includes(id)], zuletzt: ['Zuletzt', (h, id, m) => m.zuletzt.includes(id)] },
};
export const LEER = { text: '', weite: null, haupt: null, merk: null };
const schlicht = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');

/** Alle Helden, auf die Suche und Filter zugleich passen, in der Reihenfolge der Daten. „Zuletzt gespielt“ beginnt mit dem letzten. */
export function finde(helden, filter, merkliste) {
  const worte = schlicht(filter.text).split(/\s+/).filter(Boolean), wahl = Object.keys(GRUPPEN).filter((g) => filter[g]).map((g) => GRUPPEN[g][filter[g]][1]);
  const l = Object.keys(helden).filter((id) => {
    const h = helden[id], text = schlicht(`${h.name} ${h.klasse} ${HAUPT[h.haupt][0]} ${h.geschoss ? 'Fernkampf' : 'Nahkampf'}`).split(/\s+/); return worte.every((w) => text.some((t) => t.startsWith(w) || (w.length > 2 && t.includes(w)))) && wahl.every((f) => f(h, id, merkliste));
  });
  return filter.merk === 'zuletzt' ? l.sort((a, b) => merkliste.zuletzt.indexOf(a) - merkliste.zuletzt.indexOf(b)) : l;
}
export const gefiltert = (f) => !!f.text.trim() || Object.keys(GRUPPEN).some((g) => f[g]);

const PLATZ = 'labyrinth-helden', ZULETZT = 6;
/** Favoriten und zuletzt gespielte Helden. Bleibt auf dem Gerät und berührt weder Spielstand noch Rangliste. */
export class Merkliste {
  constructor(merke, helden) {
    this.merke = merke; let o = null; try { o = JSON.parse(merke(PLATZ) ?? 'null'); } catch { /* beginnt leer */ }
    const gut = (l) => (Array.isArray(l) ? [...new Set(l)].filter((id) => typeof id === 'string' && Object.hasOwn(helden, id)) : []); this.fav = gut(o?.fav); this.zuletzt = gut(o?.zuletzt).slice(0, ZULETZT);
  }
  sichere() { this.merke(PLATZ, JSON.stringify({ fav: this.fav, zuletzt: this.zuletzt })); }
  /** Setzt oder löst den Stern. Liefert, ob er jetzt steht. */
  wechsle(id) { const an = !this.fav.includes(id); this.fav = an ? [...this.fav, id] : this.fav.filter((k) => k !== id); this.sichere(); return an; }
  gespielt(id) { this.zuletzt = [id, ...this.zuletzt.filter((k) => k !== id)].slice(0, ZULETZT); this.sichere(); }
}

// ---------- Was ein Held kann ----------
const FEST = new Set(['schlaf', 'netz', 'wurzeln', 'tanz', 'schlussstein']), HELFER = new Set(['ruf', 'geschuetz', 'spiegelbild']);
/** Jede Aussage hängt an einem Wert der Fähigkeit, nicht an ihrem Text. */
const KANN = [
  ['Stärkt Türme', (f) => !!(f.turmTempo || f.turmSchaden || (f.art === 'aura' && (f.schaden || f.tempo)))],
  ['Hält Gegner fest', (f) => !!(f.betaeubt || f.friert || FEST.has(f.art) || (f.art === 'zone' && f.haelt))],
  ['Bremst Gegner', (f) => !!(f.bremse || f.bremst || f.effekt?.bremse)],
  ['Holt Leben der Stadt zurück', (f) => f.art === 'wunder' || f.art === 'licht'],
  ['Ruft Helfer', (f) => HELFER.has(f.art) || !!f.begleiter],
];
/** Kurze Aussagen, jede mit den Fähigkeiten, von denen sie kommt. Was erst später frei wird, zählt mit. */
export function kann(daten, id) {
  const h = daten.helden.helden[id], l = h.faehigkeiten.map((q) => daten.helden.faehigkeiten[q]); return [{ text: h.geschoss ? 'Trifft Flieger' : 'Angriff nur am Boden', durch: [] }, ...KANN.map(([text, f]) => ({ text, durch: l.filter(f).map((q) => q.name) })).filter((q) => q.durch.length)];
}

const zahl = (n, k = 0) => n.toFixed(k).replace('.', ',');
const WERTE = [['Leben', (h) => h.maxLp, 0], ['Mana', (h) => h.maxMana, 0], ['Rüstung', (h) => h.ruestung, 1], ['Schaden je Treffer', (h) => h.schaden, 0], ['Angriffe je Sekunde', (h) => 1 / h.intervall, 2], ['Reichweite in Feldern', (h) => h.reichweite, 1], ['Lauftempo', (h) => h.lauf, 1]];
/** Ein Held auf Stufe 1 ohne Ausrüstung, gerechnet mit den Regeln des Spiels. */
export function steckbrief(daten, id) {
  const h = new Spiel(daten, () => {}, id).held; return { id, werte: WERTE.map(([name, f, k]) => ({ name, n: +f(h).toFixed(k), text: zahl(f(h), k) })), kann: kann(daten, id), faehigkeiten: h.daten.faehigkeiten.map((q) => daten.helden.faehigkeiten[q]), arten: h.talent.baum?.abschluss.map((a) => a.name) ?? [], bauten: Object.values(daten.heldenbauten.bauten).filter((b) => b.held === id).map((b) => b.name) };
}
