// Vorschau und Rückblick für das Endlosspiel: Was kommt, wo die eigene Aufstellung dagegen eine Lücke hat, und woran es lag. Ohne Grafik.
// Jeder Satz nennt nur, was sich aus Karte, Türmen und Helden nachrechnen lässt.
import { salvenzahl } from './zielkunst.js';
import { lockbar } from './gegnerkoennen.js';
import { nenne } from './regeln.js';
import { allewege } from './kunsthilfe.js';
export const HIMMEL_AB = 12; // ab hier lohnt das teure Himmelsfeuer als erster Rat gegen Flieger
const OBEN = 0.4; // so viel der Turmkraft sollte Flieger erreichen, sonst steht es in der Vorschau
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), LETZTES = 1 / 3, WORT = ['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
export const zahlwort = (n) => WORT[n] ?? `${n}`;

/** Die Flugroute als Punkte im Abstand eines halben Feldes. Flieger gehen geradeaus von Station zu Station. */
export function flugroute(s) {
  const l = [], f = s.feld, bahnen = f.routen ? f.aktiv.map((nr) => f.routen[nr]).map((r) => [r.tor.ort, f.etappen.slice(r.von, r.bis)]) : f.starts.map((tor) => [tor, f.etappen]); for (const [tor, etappen] of bahnen) { let von = { x: tor[0] + 0.5, y: tor[1] + 0.5 }; for (const [x, y] of etappen) { const zu = { x: x + 0.5, y: y + 0.5 }, n = Math.max(1, Math.ceil(weit(von, zu) * 2)); for (let i = 0; i < n; i++) l.push({ x: von.x + (zu.x - von.x) * i / n, y: von.y + (zu.y - von.y) * i / n }); von = zu; } l.push(von); }
  return l;
}
const deckt = (s, p, t) => weit(p, t) <= s.reichweite(t), anteil = (l, f) => (l.length ? l.filter(f).length / l.length : 0);
/** Die letzte Kurve vor dem Ausgang, sonst das Ende des Wegs. */
export function letzteKurve(s) { const w = allewege(s)[0]; for (let i = w.length - 2; i > 0; i--) if (w[i].x - w[i - 1].x !== w[i + 1].x - w[i].x || w[i].y - w[i - 1].y !== w[i + 1].y - w[i].y) return w[i]; return w.at(-1); }
export const bremst = (t) => !!(t.daten.bremse || t.daten.bann || t.daten.betaeubt || t.daten.wachen);
const letztes = (w) => w.slice(Math.floor(w.length * (1 - LETZTES)));

/** Was gegen diese Gruppen fehlt, das Dringendste zuerst: { art, text, ort, hilft: Turmarten }. */
export function luecken(s, gruppen) {
  const G = s.daten.gegner, arten = gruppen.map((g) => G[g.art]), l = [], wege = allewege(s), ende = wege.flatMap(letztes), kampf = s.tuerme.filter((t) => t.daten.typ), kurve = letzteKurve(s);
  if (arten.some((d) => d.unsichtbar)) {
    const augen = s.tuerme.filter((t) => t.daten.sicht), blind = (p) => !augen.some((t) => deckt(s, p, t)) && !s.helden.some((h) => h.lebt && weit(p, h) <= h.sicht), frei = wege.map((w) => 1 - anteil(w, blind)), n = Math.min(...frei);
    if (n < 0.35) { const w = wege[frei.indexOf(n)], p = letztes(w).find(blind) ?? w.find(blind); l.push({ art: 'sicht', text: n ? `Meuchler sind nur auf ${Math.round(n * 100)} % ihres Wegs zu sehen.` : 'Meuchler sieht auf ihrem ganzen Weg niemand.', ort: p, hilft: ['wacht'] }); }
  }
  if (arten.some((d) => d.flug)) {
    const route = flugroute(s), oben = kampf.filter((t) => t.daten.luft && route.some((p) => deckt(s, p, t))), n = anteil(route, (p) => oben.some((t) => deckt(s, p, t))), kraft = (q) => q.reduce((m, t) => m + s.turmSchaden(t) * (t.daten.takt ?? 1) * (t.daten.ziele ?? (t.daten.flaeche ? 2 : salvenzahl(t.daten, t.stufe))) * (t.daten.flugbonus ?? 1), 0), teil = kraft(oben) / (kraft(kampf) || 1);
    if (oben.length < 3 || n < 0.4 || teil < OBEN) l.push({ art: 'luft', text: oben.length < 3 ? `${oben.length === 1 ? 'Nur ein Turm trifft' : oben.length ? `Nur ${zahlwort(oben.length)} Türme treffen` : 'Kein Turm trifft'} Flieger auf ihrer Route.` : n < 0.4 ? `Flieger sind auf ${Math.round((1 - n) * 100)} % ihrer Route außer Reichweite.` : `Nur ${Math.round(teil * 100)} % deiner Turmkraft erreicht Flieger.`, ort: route.slice(Math.floor(route.length / 3)).find((p) => !oben.some((t) => deckt(s, p, t))) ?? route[Math.floor(route.length / 2)], hilft: [...(s.welle >= HIMMEL_AB && s.darfBauen('himmel') ? ['himmel'] : []), 'wacht', 'pfeil', 'blitz'] });
  }
  if (arten.some((d) => d.kann?.art === 'glut') && !s.tuerme.some((t) => bremst(t) && ende.some((p) => deckt(s, p, t)))) l.push({ art: 'bremse', text: 'An deiner letzten Kurve bremst niemand die Gegner.', ort: kurve, hilft: ['frost', 'bann'] });
  if (arten.some((d) => d.kann?.art === 'harz') && !s.tuerme.some((t) => t.daten.bann && wege.some((w) => w.some((p) => deckt(s, p, t))))) l.push({ art: 'bann', text: 'Kein Bannturm steht am Weg. Harztropfen heilen dann ungestört.', ort: wege[0][Math.floor(wege[0].length / 2)], hilft: ['bann'] });
  if (arten.some((d) => d.kann?.art === 'locken')) { const n = s.tuerme.filter((t) => lockbar(s, t)).length, oben = kampf.filter((t) => t.daten.luft).length; if (n && n > oben / 2) l.push({ art: 'lockung', text: `${n === 1 ? 'Ein Turm lässt' : `${n} deiner Türme lassen`} sich von Motten ablenken. Eine feste Zielwahl verhindert das.`, ort: s.tuerme.find((t) => lockbar(s, t)), hilft: [] }); }
  if (arten.some((d) => d.koennen?.art === 'bronzehall')) { const wer = [...kampf.filter((t) => !t.daten.boden)], viele = (p) => wer.filter((t) => deckt(s, p, t)).length + s.helden.length, da = wege.map((w) => w.map((p) => [viele(p), p])).flat().sort((a, b) => b[0] - a[0])[0]; if (da[0] < 3) l.push({ art: 'dreier', text: `Zugleich erreichen ihn höchstens ${zahlwort(da[0])} ${da[0] === 1 ? 'Angreifer' : 'verschiedene Angreifer'}. Drei braucht es.`, ort: da[1], hilft: ['pfeil', 'kanone', 'frost'] }); }
  return l;
}

/** Eine Welle für die Vorschau. */
export function blick(s, n) {
  const e = s.endlos, gruppen = e.zug(n); if (!gruppen) return null; const w = n > e.fest.length ? e.rhythmus.welle(n) : null, boss = gruppen.find((g) => s.daten.gegner[g.art].leben);
  if (s.front) { // Auf Karten mit wechselnden Fronten zählen die Wege dieser Welle, nicht die der nächsten.
    const f = s.feld, alt = f.aktiv, l = s.front.gruppen(n); f.stelleAktiv(l.map((g) => f.routeNr(g.route).nr)); try { return { n, gruppen: gruppen.map((g) => ({ ...g, ab: g.ab ?? 0 })), front: l, gesetz: e.gesetz(n), art: w?.art ?? null, thema: w?.thema ?? null, boss: boss?.art ?? null, luecken: luecken(s, gruppen) }; } finally { f.aktiv = alt; }
  }
  return { n, gruppen: gruppen.map((g) => ({ ...g, ab: g.ab ?? 0 })), gesetz: e.gesetz(n), art: w?.art ?? null, thema: w?.thema ?? null, boss: boss?.art ?? null, luecken: luecken(s, gruppen) };
}
/** Die nächsten `zahl` Wellen, auf Wunsch weiter bis zum nächsten Boss. */
export function ausblick(s, zahl = 3, bisBoss = false) {
  const l = []; for (let n = s.welle + 1; l.length < (bisBoss ? 8 : zahl); n++) { const b = blick(s, n); if (!b) break; l.push(b); if (bisBoss && l.length >= zahl && b.boss) break; } return l;
}

// ---------- Rückblick ----------
/** Merkt sich je Durchbruch, was wirklich gemessen wurde. */
export class Rueckblick {
  constructor(spiel) { this.spiel = spiel; this.leer(); this.letzter = null; }
  leer() { this.durch = []; }
  leck(g) {
    const s = this.spiel, d = g.daten; this.durch.push({ art: g.art, welle: g.welle, leben: d.leben ?? 1, rest: g.lp / g.maxLp, glut: d.kann?.art === 'glut' && g.k.holt === 0 && !g.k.aus, wo: g.k.zuendOrt ?? null, blind: !!d.unsichtbar && !(g.sichtBis > 0), schub: g.sturmBis > s.zeit, heil: g.harzBis > 0 });
  }
  /** Der Satz zur Welle, oder null, wenn niemand durchkam. */
  schliesse(welle) {
    const l = this.durch, s = this.spiel; this.leer(); if (!l.length) { this.letzter = null; return null; }
    const je = Object.entries(Object.groupBy(l, (q) => q.art)).sort((a, b) => b[1].reduce((n, q) => n + q.leben, 0) - a[1].reduce((n, q) => n + q.leben, 0)), [art, erste] = je[0], n = erste.length, name = nenne(s.daten.gegner[art], n), wer = (z) => (z === n ? 'Alle' : z === 1 ? 'Einer davon' : `${zahlwort(z)[0].toUpperCase()}${zahlwort(z).slice(1)} davon`), sagt = (z, einer, viele) => (n === 1 ? `Dieser Gegner ${einer}` : `${wer(z)} ${z === 1 ? einer : viele}`);
    const saetze = [`${n > 1 ? `${n} × ` : ''}${name} ${n > 1 ? 'kamen' : 'kam'} durch${je.length > 1 ? `, dazu ${l.length - n} ${l.length - n === 1 ? 'anderer' : 'andere'}` : ''}.`], glut = erste.filter((q) => q.glut), frost = s.tuerme.filter(bremst), hinter = glut.filter((q) => q.wo && frost.length && !frost.some((t) => weit(q.wo, t) <= s.reichweite(t)) && q.wo.rest < Math.min(...frost.map((t) => this.restBei(t))));
    if (hinter.length) saetze.push(sagt(hinter.length, 'zündete hinter deinem letzten bremsenden Turm.', 'zündeten hinter deinem letzten bremsenden Turm.')); else if (glut.length) saetze.push(sagt(glut.length, 'rannte mit gezündeter Glut.', 'rannten mit gezündeter Glut.'));
    const blind = erste.filter((q) => q.blind).length, heil = erste.filter((q) => q.heil).length; if (blind) saetze.push(sagt(blind, 'wurde nie enttarnt.', 'wurden nie enttarnt.')); if (heil) saetze.push(sagt(heil, 'hatte sich an Harz geheilt.', 'hatten sich an Harz geheilt.'));
    if (saetze.length === 1) saetze.push(`Übrig ${n === 1 ? 'waren' : 'waren im Schnitt'} noch ${Math.max(1, Math.round(erste.reduce((q, e) => q + e.rest, 0) / n * 100))} % Leben.`);
    this.letzter = { welle, art, text: saetze.join(' '), leben: l.reduce((q, e) => q + e.leben, 0) }; return this.letzter;
  }
  /** Restweg an der Stelle, die ein Turm noch erreicht: der kleinste. */
  restBei(t) { const s = this.spiel; let rest = Infinity; for (const w of allewege(s)) { let r = 0; for (let i = w.length - 1; i >= 0; i--) { if (i < w.length - 1) r += weit(w[i], w[i + 1]); if (weit(w[i], t) <= s.reichweite(t)) { rest = Math.min(rest, r); break; } } } return rest; }
}
