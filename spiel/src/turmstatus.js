// Was ein Turm gerade tut: Zeilen für die Turmanzeige, Kontrolle in Worten und was bei einer Verbindung bleibt. Ohne DOM.
import { ROEM } from './ausbau.js';
import { randwert, spezstand } from './spezial.js';
const zahl = (v, n = 1) => `${+v.toFixed(n)}`.replace('.', ','), proz = (v) => `${Math.round(v * 100)} %`, weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const STUFE = ROEM, viele = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`;

/** Türme, denen dieser Helfer gerade nützt. Ein stehender Spiegel hat genau einen: sein Vorbild. */
export function nutzer(s, t) {
  const d = t.daten; if (d.spiegelt && t.vorbild) return [t.vorbild];
  if (!d.aura && !d.spiegelt) return []; const r = s.reichweite(t); return s.tuerme.filter((q) => q !== t && q.daten.typ && weit(q, t) <= r);
}
/** Eine kurze Zeile zum Zustand. Leer heißt: nichts Besonderes. */
export const status = (s, t) => [grundstatus(s, t), spezstand(s, t)].filter(Boolean).join(', ');
function grundstatus(s, t) {
  const d = t.daten, r = s.reichweite(t), nah = () => s.gegner.aktiv.filter((g) => !g.weg && !(g.liegt > 0) && weit(g, t) <= r), wartet = t.warte > 0.05 ? Math.ceil(t.warte) : 0;
  if (d.held || t.art === 'barrikade') return '';
  if (d.boden) return wartet ? `Schnappt in ${wartet} s wieder zu` : 'Scharf';
  if (d.wachen) { const frei = d.wachen.zahl - (t.wachen?.filter((w) => w.ziel).length ?? 0); return frei ? `${frei} von ${d.wachen.zahl} Wachen frei` : d.wachen.zahl > 2 ? 'Alle Wachen halten jemanden auf' : 'Beide Wachen halten jemanden auf'; }
  if (d.tor && !d.typ) return wartet ? '' : 'Bereit, wartet auf einen Bodengegner';
  if (d.zoll && !d.typ && !d.aura) return `Bisher ${t.eingenommen ?? 0} Gold zusätzlich`;
  if (d.spiegelt) return t.vorbild ? `Spiegelt gerade: ${t.vorbild.daten.name} ${STUFE[t.vorbild.stufe]}` : 'Kein Turm daneben, den er spiegeln kann';
  if (d.aura && !d.typ && !d.bann) return nutzer(s, t).length ? '' : 'Kein Turm in Reichweite, der etwas davon hat';
  if (d.bann && !d.typ) {
    const l = nah(); if (!l.length) return 'Gerade kein Gegner im Umkreis'; const teile = [], n = (f) => l.filter(f).length, a = n((g) => g.daten.schildAlle), b = n((g) => g.daten.heilt || g.daten.koennen?.heilt), c = n((g) => g.daten.untot && !g.stand), e = n((g) => g.daten.koennen);
    if (a) teile.push(viele(a, 'Schild', 'Schilde')); if (b) teile.push(viele(b, 'Heilung', 'Heilungen')); if (c) teile.push(`Aufstehen von ${c}`); if (e) teile.push('Bosskraft'); return teile.length ? `Unterdrückt: ${teile.join(', ')}` : `Schwächt ${viele(l.length, 'Gegner', 'Gegner')}`;
  }
  if (!d.typ) return ''; const l = nah();
  if (d.strahl) return t.fokus && !t.fokus.weg && t.glut > 1 ? `Ladung ${proz(t.glut)}` : l.length ? '' : 'Gerade kein Ziel';
  if (d.gift) { const g = l.filter((q) => q.giftzeit > 0); if (g.length) return `Gift auf ${g.length}, bis ${Math.round(Math.max(...g.map((q) => q.gift)))} je Sekunde`; }
  if (d.bruch && d.bruch[t.stufe]) { const g = l.filter((q) => q.bruchzeit > 0); if (g.length) return `Rüstung −${zahl(Math.max(...g.map((q) => q.bruch)))} bei ${g.length}`; }
  if (l.length && !l.some((g) => s.zielbar(g))) return 'Gegner hier sind unsichtbar';
  if (l.length && !d.luft && l.every((g) => g.daten.flug)) return 'Trifft keine Flieger';
  if (l.length && d.nurluft && !l.some((g) => g.daten.flug)) return 'Wartet auf Flieger';
  if (l.length && d.typ === 'magie' && !t.edel.durch && l.every((g) => g.daten.immun)) return 'Magie prallt an Golems ab';
  return '';
}
/** Woher ein Turm seinen Zuschlag hat, jede Quelle einzeln. Mehrere Schreine zählen nicht zusammen, nur der stärkste wirkt. */
export function verstaerker(s, t) {
  if (!t.daten.typ || t.daten.held) return ''; const teil = (name, a, b) => (a > 0.004 || b > 0.004 ? `${name} ${[a > 0.004 ? `+${proz(a)} Schaden` : '', b > 0.004 ? `+${proz(b)} Tempo` : ''].filter(Boolean).join(', ')}` : ''), l = [];
  for (const h of s.helden) if (h.lebt) l.push(teil(h.daten.name, s.heldenaura(h, t, 'schaden'), s.heldenaura(h, t, 'tempo')));
  const wert = (b, art) => b.daten.aura[art][b.stufe] * randwert(s, b, t) * s.hilfskraft(b) * (1 + b.edel[art]), da = s.tuerme.filter((b) => b.daten.aura && b !== t && weit(b, t) <= s.reichweite(b)); if (da.length) l.push(teil('Schrein', Math.max(...da.map((b) => wert(b, 'schaden'))), Math.max(...da.map((b) => wert(b, 'tempo')))));
  return l.filter(Boolean).join('; ');
}
/** Wie ein Turm Gegner aufhält, in wenigen Worten. */
export function kontrolle(d, stufe) {
  const l = []; if (d.bremse) l.push(`bremst auf ${proz(d.bremse)}, ${zahl(d.bremsdauer)} s`); if (d.starr) l.push(`${proz(d.starr)}: hält ${zahl(d.starrdauer)} s fest`); if (d.stampft) l.push(`${proz(d.chance)}: betäubt ${zahl(d.betaeubt * (1 + Math.min(5, stufe) * 0.25))} s`);
  if (d.zieht) l.push(`zieht ${zahl(d.zieht[stufe])} Felder zurück`); if (d.wachen) l.push(`hält ${zahl(d.wachen.dauer[stufe])} s auf`); if (d.tor) l.push('schickt zurück'); return l.join(', ') || 'keine';
}
const WIRKT = [['krit', 'kritische Treffer'], ['bremse', 'Bremsen'], ['starr', 'Festhalten'], ['gift', 'Gift'], ['wolke', 'Giftwolke'], ['bruch', 'Rüstungsbruch'], ['sicht', 'Enttarnen'], ['flugbonus', 'Zuschlag gegen Flieger'], ['stampft', 'Betäubung'], ['ziele', 'Kettenblitz'], ['flaeche', 'Flächentreffer'], ['umkreis', 'Gruppenwirkung'], ['luft', 'Treffer auf Flieger'], ['salve', 'mehrere Ziele'], ['zieht', 'Zurückziehen'], ['tor', 'Zurückschicken'], ['wachen', 'Wachen'], ['aura', 'Stärkung der Nachbarn'], ['bann', 'Bann'], ['zoll', 'Zoll'], ['strahl', 'Dauerstrahl'], ['bossfaktor', 'Zuschlag gegen Bosse'], ['seele', 'Seelenschaden']];
const hat = (d, k) => (Array.isArray(d[k]) ? d[k].some(Boolean) : !!d[k]);
/** Was eine Verbindung behält und was sie aufgibt, gemessen an den Türmen, die wirklich dastehen. */
export function verbindung(alle, daten) {
  const alt = WIRKT.filter(([k]) => alle.some((t) => hat(t.daten, k))), bleibt = alt.filter(([k]) => hat(daten, k)).map((k) => k[1]), weg = alt.filter(([k]) => !hat(daten, k)).map((k) => k[1]), neu = WIRKT.filter((k) => hat(daten, k[0]) && !alt.includes(k)).map((k) => k[1]);
  const steine = alle.reduce((n, t) => n + t.steine.filter(Boolean).length, 0), plus = alle.reduce((n, t) => n + (t.plus ?? 0), 0), fuehrt = alle.reduce((a, b) => (b.stufe > a.stufe ? b : a)), hoch = fuehrt.stufe, l = alle.filter((t) => t !== fuehrt && t.extra).map((t) => t.extra), summe = (k) => l.reduce((n, x) => n + x[k], 0), e = l.length ? { gold: summe('gold'), holz: summe('holz'), splitter: summe('splitter') } : null; return { bleibt, weg, neu, steine, plus, hoch: hoch > 5 ? hoch : 0, zurueck: e ? [e.gold && `${e.gold} Gold`, e.holz && `${e.holz} Holz`, e.splitter && `${e.splitter} Splitter`].filter(Boolean).join(', ') : '' };
}
