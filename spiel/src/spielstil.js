// Spielstil eines Helden: Angriff, Ausgewogen oder Schutz. Er lenkt die Bewertung der Ausrüstung, das Verteilen der Punkte
// und wann der nicht gelenkte Held zaubert. Ohne Grafik.

import { klug8 } from './kuenste8.js';
import { KLUG9 } from './kuenste9.js';
import { klug10, EINZELN10, FLAECHE10, OHNEZIEL10 } from './kuenste10.js';
export const STILE = {
  angriff: { name: 'Angriff', text: 'Schaden und Tempo zählen am meisten.', gewicht: { kraft: 1.2, halt: 0.45, zauber: 1.1 }, heilt: 0.5, gipfel: ['klinge', 'hand', 'geist'] },
  ausgewogen: { name: 'Ausgewogen', text: 'Schaden und Leben halten sich die Waage.', gewicht: { kraft: 1, halt: 1, zauber: 1 }, heilt: 0.65, gipfel: ['klinge', 'leben', 'geist', 'hand'] },
  schutz: { name: 'Schutz', text: 'Leben, Rüstung und Hilfe für andere zuerst.', gewicht: { kraft: 0.65, halt: 1.7, zauber: 0.9 }, heilt: 0.8, gipfel: ['leben', 'wacht', 'geist'] },
};
export const stilVon = (h) => STILE[h.stil] ?? STILE.ausgewogen;

/** Welche Fähigkeit als Nächstes dran ist: zuerst die stärkste, dann reihum, und was zum Stil passt eine Stufe früher. */
export function naechsteFaehigkeit(h) {
  const passt = (i) => h.stil !== 'ausgewogen' && !!h.faehigkeit(i).schutz === (h.stil === 'schutz'), rang = (i) => h.gelernt[i] - (passt(i) ? 1.5 : 0);
  return [3, ...[0, 1, 2, 4].sort((a, b) => rang(a) - rang(b))].find((i) => h.kannLernen(i));
}
/** Verteilt alle freien Punkte. Gipfelpunkte gehen reihum an das, was zum Stil passt. */
export function verteilePunkte(h) {
  for (let i; h.punkte && (i = naechsteFaehigkeit(h)) !== undefined;) h.lerne(i);
  while (h.gipfel > 0) { const k = stilVon(h).gipfel.reduce((a, b) => ((h.vollendet[b] ?? 0) < (h.vollendet[a] ?? 0) ? b : a)); if (!h.vollende(k)) break; }
}

const FLAECHE = new Set(['hagel', 'nova', 'zone', 'fluch', 'wurzeln', 'zurueck', 'riss', 'pakt', 'kette', 'atem', 'sturz', 'chi', 'schlaf', 'netz', 'mine', 'steinschlag', 'schlussstein', 'lanzenritt', 'zusammen', 'schuerhaken', 'ebbe', 'landwind', 'schwererspeer', 'loslassen', 'felswurf', 'blitzsprung', 'knallfunke', ...FLAECHE10]);
const EINZELN = new Set(['hammer', 'sprung', 'richten', 'mal', 'griff', 'frosch', 'zielschuss', 'faeden', 'lauschen', 'feinerriss', 'lotsenlicht', 'sternnadel', 'nagel', 'faellhieb', 'kampfansage', ...EINZELN10]);
const HEILT = new Set(['chi', 'licht', 'wunder', 'flut']);
/** Diese Künste helfen Helden oder Türmen. Ob sie sich lohnen, entscheidet allein ihre eigene Regel. */
const OHNEZIEL = new Set(['flut', 'schwurband', 'kurierlauf', 'ersatzsehne', 'glutpfanne', 'korrektur', 'windfenster', 'eisenschritt', 'kreide', 'vorzeichen', 'grosserknall', 'kreisen', 'grollen', ...OHNEZIEL10]);
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Lohnt sich die Fähigkeit gerade, wenn der Held allein entscheidet? */
export function lohntZauber(h, i) {
  const s = h.spiel, f = h.faehigkeit(i), l = s.gegner.aktiv.filter((g) => s.zielbar(g)), nah = l.filter((g) => f.weltweit || weit(g, h) <= (f.reichweite ?? 3)), boss = (g) => !!g.daten.leben;
  if (i !== 3) { if (!klug8(h, i) || KLUG9[f.art]?.(h, f) === false || !klug10(h, i)) return false; if (OHNEZIEL.has(f.art)) return true; }
  const heilt = HEILT.has(f.art) || f.heilt, verletzt = heilt && s.helden.some((q) => q.lebt && q.lp < q.maxLp * stilVon(h).heilt && weit(q, h) <= 5); if (verletzt) return true;
  if (i === 3) { if (nah.some(boss)) return true; return nah.length >= (l.some(boss) ? 8 : 4); } // Kommt noch ein Boss, hebt er sie dafür auf.
  if (f.deckt && l.some((g) => g.hieb > 0 && s.helden.some((q) => weit(g, q) <= 3))) return true; // Der große Hieb ist schon angesagt.
  if (!nah.length) return f.art === 'licht'; if (h.mana > h.maxMana * 0.75 || nah.some((g) => boss(g) || g.elite || g.rest < 3)) return true;
  if (FLAECHE.has(f.art)) { const r = f.radius ?? 1.6; return nah.some((g) => l.reduce((n, q) => n + (weit(q, g) <= r), 0) >= 3); }
  if (EINZELN.has(f.art)) return nah.some((g) => g.lp > h.schaden * 3); return nah.length >= 2;
}
