// Wachtaufträge: kleine freiwillige Partien mit festen Bedingungen und festem Zufall. Sie liegen neben dem Hauptspiel wie die Bossübung,
// mit eigenem Stand und eigener Bestmarke. Gold, Beute und Talente bleiben im Auftrag.
import { Spiel } from './spiel.js';
import { karteFuer } from './wege.js';
import { pruefeStand } from './stand.js';

/** Jede Angabe stammt aus den Regeln des Hauptspiels: Karte, Grad, Held, erlaubte Türme, Zahl der Wellen, Saat für den Zufall. */
export const AUFTRAEGE = {
  bogenwacht: { name: 'Die Bogenwacht', text: 'Kein Pulver, kein Blitz: Halte die Lichtung nur mit Pfeil, Frost und Wachturm.', karte: 'wald', grad: 'normal', held: 'waldlaeufer', tuerme: ['barrikade', 'pfeil', 'frost', 'wacht'], wellen: 12, saat: 1227 },
  muehle01: { name: 'MUEHLE-01', text: 'Sechs Übungswellen an der Mühlenklamm. Vor jeder Welle siehst du, durch welches Tor sie kommt.', karte: 'front-muehle', grad: 'normal', held: 'waldlaeufer', tuerme: ['barrikade', 'pfeil', 'kanone', 'frost', 'wacht', 'gift', 'blitz', 'donner', 'linse', 'falle'], wellen: 6, saat: 101, front: [
    { muster: 'einzel', lehre: 'Tippe einen Pfeilturm an und prüfe die Waldkuppe: Hell ist, was er erreicht.', gruppen: [{ art: 'ghul', anzahl: 8, abstand: 1.1, route: 'A' }] },
    { muster: 'einzel', lehre: 'Derselbe Turm sieht hinter dem Felsrücken weniger. Die Kehre im Steinbruch braucht eigene Türme.', gruppen: [{ art: 'ghul', anzahl: 9, abstand: 1.1, route: 'B' }] },
    { muster: 'staffel', lehre: 'Führe beide Gruppen am Damm zusammen oder halte sie auseinander. Eine Barrikade im Durchlass genügt.', gruppen: [{ art: 'ritter', anzahl: 5, abstand: 1.4, route: 'A' }, { art: 'luchs', anzahl: 6, abstand: 0.9, route: 'B', ab: 8 }] },
    { muster: 'flankenwechsel', lehre: 'Der Stollen ist neu. Schick deinen Helden schon jetzt hinüber.', gruppen: [{ art: 'ghul', anzahl: 7, abstand: 1, route: 'C' }, { art: 'skelett', anzahl: 7, abstand: 0.8, route: 'A', ab: 6 }] },
    { muster: 'zange', lehre: 'Welcher Durchlass lässt deine Türme länger feuern?', gruppen: [{ art: 'skelett', anzahl: 8, abstand: 0.8, route: 'B' }, { art: 'ghul', anzahl: 7, abstand: 0.9, route: 'C' }] },
    { muster: 'zange', lehre: 'Die Starken kommen aus dem Wald, die Schnellen aus dem Stollen. Was bleibt als Reserve an der Mühle?', gruppen: [{ art: 'ritter', anzahl: 9, abstand: 1.1, route: 'A' }, { art: 'luchs', anzahl: 8, abstand: 0.7, route: 'C' }] },
  ] },
};
const STAND = 'labyrinth-auftrag', BEST = 'labyrinth-auftrag-best', MODUL = 2147483647;

/** Zufall, dessen Zustand sich sichern lässt. Gleiche Saat und gleiche Züge ergeben die gleiche Partie. */
export function festerZufall(saat) { const f = () => (f.stand = f.stand * 16807 % MODUL) / MODUL; f.stand = saat % MODUL || 1; return f; }

/** Baut die Partie, auf Wunsch aus einem gesicherten Stand. Stellt Karte und Grad in `daten` um, wie jede andere Partie auch. Wer danach zurück will, stellt sie wieder ein. */
export function richteAuftrag(daten, id, melde = () => {}, alt = null) {
  const a = AUFTRAEGE[id]; if (!a) throw new Error('Diesen Auftrag gibt es nicht'); const eigen = Object.assign(daten, { karte: karteFuer(daten.karten, a.karte, 0), grad: a.grad, frontsaat: a.saat });
  if (alt) pruefeStand(eigen, alt.stand); const zufall = festerZufall(a.saat), s = new Spiel(eigen, melde, a.held, zufall); s.auftrag = { id, ...a }; s.uebung = { auftrag: id }; if (a.front) s.front.stelleUebung(a.front);
  if (alt) { s.lade(alt.stand); if (s.tuerme.length !== alt.stand.tuerme.length) throw new Error('Nicht jeder Bau ließ sich aufstellen'); zufall.stand = alt.zufall; } return s;
}
/** Stand zwischen zwei Wellen, samt dem Zustand des Zufalls. */
export const sichereAuftrag = (s) => ({ id: s.auftrag.id, zufall: s.zufall.stand, stand: s.sichere() });

/** Merkt sich den angefangenen Auftrag und die Bestmarken. merke(k) liest, merke(k, v) schreibt. */
export class Auftragsbuch {
  constructor(merke) { this.merke = merke; }
  lies(k) { try { const o = JSON.parse(this.merke(k) || 'null'); return o && typeof o === 'object' ? o : null; } catch { return null; } }
  /** Angefangener Auftrag, null wenn keiner oder keiner, der sich lesen lässt. */
  offen(id) { const o = this.lies(STAND); return o && o.id === id && AUFTRAEGE[id] && o.stand && Number.isFinite(o.zufall) ? o : null; }
  halte(s) { const t = JSON.stringify(sichereAuftrag(s)); if (t !== this.zuletzt) { this.zuletzt = t; this.merke(STAND, t); } }
  vergiss() { this.zuletzt = ''; this.merke(STAND, ''); }
  best(id) { const b = this.lies(BEST)?.[id]; return b && Number.isFinite(b.welle) ? b : null; }
  /** Trägt das Ergebnis ein. Es zählt erst die geschaffte Welle, dann die übrigen Leben. Liefert, ob es besser war. */
  melde(s) {
    const { id } = s.auftrag, sieg = s.zustand === 'gewonnen', neu = { welle: sieg ? s.welle : s.welle - 1, leben: Math.max(0, Math.ceil(s.leben)), sieg }, alt = this.best(id); if (alt && (alt.welle > neu.welle || (alt.welle === neu.welle && alt.leben >= neu.leben))) return false;
    this.merke(BEST, JSON.stringify({ ...this.lies(BEST), [id]: neu })); return true;
  }
}

/** Karte mit den Bedingungen, vom Startmenü aus. */
export function zeigeAuftrag(app, ui, id, zurueck) {
  const a = AUFTRAEGE[id], d = app.daten, b = app.auftraege.best(id), o = app.auftraege.offen(id), los = (alt) => () => { const grund = app.beginneAuftrag(id, alt, zurueck); if (grund) { ui.sage(grund); zurueck(); } };
  ui.karte(a.name, `${a.text}\n\n${d.helden.helden[a.held].name}, ${d.karten[a.karte].name}, ${d.wellen.grade[a.grad].name}, ${a.wellen} Wellen. Erlaubt: ${a.tuerme.map((t) => d.tuerme[t].name).join(', ')}.\n${b ? (b.sieg ? `Geschafft mit ${b.leben} Leben.` : `Bisher ${b.welle} von ${a.wellen} Wellen.`) : 'Noch nicht versucht.'} ${ui.haupt.kann ? 'Dein Spielstand wartet so lange. ' : ''}Gold und Beute bleiben im Auftrag.`,
    [...(o ? [[o.stand.welle ? `Weiter nach Welle ${o.stand.welle}` : 'Weiterbauen', los(o)], ['Von vorn beginnen', los(null)]] : [['Auftrag beginnen', los(null)]]), ['Zurück', zurueck]]);
}
