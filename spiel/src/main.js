// Startpunkt: lädt die Daten, verbindet Logik, Bild, Ton und Bedienung und hält die Uhr.
import { Spiel } from './spiel.js';
import { Bild } from './zeichnen.js';
import { Bedienung } from './bedienung.js';
import { Ruhmhorn } from './ruhmhorn.js';
import { verbinde } from './katalog.js';
import { ton, klangFuer } from './ton.js';
import { Nachtwache } from './nachtwache.js';
import { pruefeStand } from './stand.js';
import { Plaetze, schluessel } from './plaetze.js';
import { karteFuer, neueSaat } from './wege.js';
import { grundart } from './bild3d/landschaften.js';
import { ladeLauf, neueFrontsaat, sichereLauf } from './fronten.js';
import { Bildtakt } from './takt.js';
import { Messer } from './messer.js';
import { legeSelbstAn } from './vorschlaege.js';
import { fundkarte, heldensatz, rahmen as zeichenbild } from './fundleiste.js';
import { zeichen } from './zeichen.js';
import { hilftWem, legeAn, legeZurueck, raeumeAuf } from './schnellzugriff.js';
import { Nebenbei } from './nebenbei.js';
import { Kleinbild } from './kleinbild.js';
import { Rangliste, laufVon, neuerLauf } from './rangliste.js';
import { Abgleich, merkeWeg } from './abgleich.js';
import { Ablage } from './ablage.js';
import { bereitePortrait, portrait, stelleVor } from './gegnerbuch.js';
import { richteUebung } from './uebung.js';
import { Auftragsbuch, richteAuftrag } from './auftrag.js';
import { SCHRIFT } from './einstellungen.js';
import { HINWEISE, Verlauf } from './wellenhilfe.js';
import { Merkliste } from './heldenwahl.js';
import { begleiter, bereiteAusstattung, bereiteBegleiter, bereiteGegner, fehlendeFormen, inRuhe, waermeGegner } from './vorwaermen.js';

/** Handys und Tablets: Dort zählt der Akku, deshalb beginnt die Grafik sparsamer. */
const handy = matchMedia('(pointer: coarse)').matches;
const TAKT = 1 / 60, merke = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
/** Ladebalken im Vorspann, siehe vorspann.js. */
const fortschritt = (a) => window.__vorspann?.schritt(a);
fortschritt(0.1); const namen = ['karten', 'kampf', 'tuerme', 'gegner', 'wellen', 'helden', 'gegenstaende', 'katalog', 'heldenbauten', 'endlos', 'schatz', 'kraefte', 'meister', 'edelsteine', 'wacht', 'talente', 'veteran', 'spaet', 'fronten', 'grenzland', 'grossmaechte'];
const daten = verbinde(Object.fromEntries(await Promise.all(namen.map(async (n) => [n, await (await fetch(new URL(`../daten/${n}.json`, import.meta.url))).json()])))); fortschritt(0.25);

const app = {
  daten, ton, handy, plaetze: new Plaetze(merke), oeffne, loesche, tempo: 1, pause: false, laeuft: false, spiel: null, neu, auto: merke('labyrinth-auto') === '1', auswahl: { held: 'krieger', karte: 'wald', grad: 'normal', wechselnd: true, saat: neueSaat(), modus: 'klassisch', front: 'front-muehle', grenz: 'grenz-honig', frontsaat: neueFrontsaat(), ...JSON.parse(merke('labyrinth-auswahl') ?? '{}') },
  grafik: merke('labyrinth-grafik') ?? 'auto', ruhig: (merke('labyrinth-ruhig') ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? '1' : '0')) === '1',
  stelleGrafik(k) { this.grafik = k; merke('labyrinth-grafik', k); this.bilder = null; try { localStorage.removeItem('labyrinth-bilder'); } catch { /* gilt dann nur jetzt */ } bild.waehleGuete?.(k); gesagt = bild.guete?.stufe ?? 0; stelleTakt(); },
  pfeilart: ['bauen', 'immer', 'aus'].includes(merke('labyrinth-pfeile')) ? merke('labyrinth-pfeile') : 'bauen', stellePfeile(k) { this.pfeilart = k; merke('labyrinth-pfeile', k); }, grossepfeile: merke('labyrinth-pfeile-gross') === '1', schaltePfeile() { this.grossepfeile = !this.grossepfeile; merke('labyrinth-pfeile-gross', this.grossepfeile ? '1' : '0'); },
  anzeige: merke('labyrinth-anzeige') === '1', schalteAnzeige() { this.anzeige = !this.anzeige; merke('labyrinth-anzeige', this.anzeige ? '1' : '0'); messer.zeige(this.anzeige); },
  bilder: merke('labyrinth-bilder'), get bilderJetzt() { return takt.wahl; }, stelleBilder(k) { this.bilder = k; merke('labyrinth-bilder', k); stelleTakt(); },
  stelleTon(k, v) { ton.stelle(k, v); merke('labyrinth-klang', JSON.stringify(ton.werte)); },
  stelleRuhe(an) { this.ruhig = bild.ruhig = an; merke('labyrinth-ruhig', an ? '1' : '0'); document.body.classList.toggle('ruhig', an); },
  schrift: merke('labyrinth-schrift') ?? 'normal', stelleSchrift(k) { this.schrift = k; merke('labyrinth-schrift', k); stelleSchrift(); },
  zeitlupe: merke('labyrinth-zeitlupe') === '1', schalteZeitlupe() { this.zeitlupe = !this.zeitlupe; merke('labyrinth-zeitlupe', this.zeitlupe ? '1' : '0'); }, horntaste: Ruhmhorn.sperre(merke('labyrinth-horntaste') ?? 'a') ? 'a' : merke('labyrinth-horntaste') ?? 'a', stelleHorntaste(k) { this.horntaste = k; merke('labyrinth-horntaste', k); },
  selbstsammeln: merke('labyrinth-selbstsammeln') !== '0', selbstan: merke('labyrinth-selbstan') === '1', selbstlern: merke('labyrinth-selbstlern') === '1', selbstkauf: merke('labyrinth-selbstkauf') === '1', schalte(k) { this[k] = !this[k]; merke(`labyrinth-${k}`, this[k] ? '1' : '0'); if (k === 'selbstlern' && this[k]) for (const h of this.spiel.helden) h.lerneSelbst(); },
  kennt: (k) => merke(`labyrinth-${k}`) === '1',
  einmal(k) { const neu = merke(`labyrinth-${k}`) !== '1'; merke(`labyrinth-${k}`, '1'); return neu; },
  get autotrank() { return +(merke('labyrinth-trank') ?? 1) % 3; }, stelleAutotrank(n) { merke('labyrinth-trank', n); for (const h of this.spiel.helden) h.autotrank = n; },
  schalteTon() { ton.stumm = !ton.stumm; merke('labyrinth-stumm', ton.stumm ? '1' : '0'); }, warnzeichen: merke('labyrinth-warnzeichen') !== '0', hinweise: Object.hasOwn(HINWEISE, merke('labyrinth-hinweise') ?? '') ? merke('labyrinth-hinweise') : 'kompakt', stelleHinweise(k) { this.hinweise = k; merke('labyrinth-hinweise', k); if (this.spiel.zustand === 'bauen') ui.rat.suche(); }, schalteWarnzeichen() { this.warnzeichen = !this.warnzeichen; merke('labyrinth-warnzeichen', this.warnzeichen ? '1' : '0'); }, schalteAuto() { this.auto = !this.auto; merke('labyrinth-auto', this.auto ? '1' : '0'); }, warten: merke('labyrinth-warten') === '1', schalteWarten() { this.warten = !this.warten; merke('labyrinth-warten', this.warten ? '1' : '0'); const s = this.spiel; if (!this.warten && s.endlos.an && s.zustand === 'bauen') s.countdown = daten.wellen.bauzeit; }, gelernt() { merke('labyrinth-gelernt', '1'); },
};
app.verlauf = new Verlauf(merke, daten); app.merkliste = new Merkliste(merke, daten.helden.helden); app.rangliste = new Rangliste(merke); app.plaetze.beiLeere = (text) => merkeWeg(merke, text); app.lauf = neuerLauf();
/** Legt Karte und Schwierigkeit für das nächste Spiel fest. */
/** `weg` fehlt nur bei Ständen von früher, siehe wege.js. */
function stelleEin({ karte = 'wald', grad = 'normal', weg, frontsaat, front } = {}) { daten.frontsaat = front?.saat ?? frontsaat ?? 1; app.karte = daten.karten[karte] ? karte : 'wald'; app.weg = weg; daten.karte = karteFuer(daten.karten, app.karte, weg); daten.grad = daten.wellen.grade[grad] ? grad : 'normal'; }
ton.stumm = merke('labyrinth-stumm') === '1'; try { for (const [k, v] of Object.entries(JSON.parse(merke('labyrinth-klang') ?? '{}'))) if (k in ton.werte && isFinite(v)) ton.stelle(k, v); } catch { /* Vorgaben behalten */ }
/** Vergrößert Menüs und Fenster. Auf schmalen Handys nur so weit, dass noch 320 Punkte Breite bleiben. */
function stelleSchrift() { const g = Math.max(1, Math.min((SCHRIFT[app.schrift] ?? SCHRIFT.normal)[1], innerWidth / 320)); document.documentElement.style.setProperty('--gross', g.toFixed(3)); }
stelleSchrift(); addEventListener('resize', stelleSchrift);
const takt = new Bildtakt(); app.takt = takt;
const nebenbei = app.nebenbei = new Nebenbei(app, { wahl: merke('labyrinth-nebenbei') }); app.stelleNebenbei = (k) => { nebenbei.stelle(k); merke('labyrinth-nebenbei', k); };
const messer = new Messer(document.getElementById('messung'));
/** Ohne eigene Wahl: „Akku schonen“ und „Minimal“ 30 Bilder, auf dem Handy 60, am PC so viele wie der Bildschirm zeigt. */
function stelleTakt() { takt.setze(app.bilder ?? (['sparsam', 'akku'].includes(app.grafik) ? '30' : handy ? '60' : 'max')); }
stelleTakt();
const istBoss = (e) => !!daten.gegner[e.art].leben;
let ui, bild, stand = null, gemeldet = null;
/** Was am Wellenende nicht im selben Bild fertig sein muss. Je Bild läuft ein Auftrag, sonst stockt es. Liefert er wahr, geht er im nächsten Bild weiter. */
const danach = [];
function gleichDanach(e, tat) { const s = app.spiel; if (e.frueh) tat(); else danach.push(() => app.spiel === s && s.zustand === 'bauen' && tat()); }
/** Vorschläge neu suchen, verteilt auf die nächsten Bilder. */
function sucheInRuhe(frisch) { let lauf = null; gleichDanach({}, () => (lauf ??= ui.rat.inRuhe(frisch))()); }

/** Licht, Bewegung und Klang der Umgebung. Hört nur zu und verändert das Spiel nie. */
const wacht = app.nachtwache = new Nachtwache((was, name, laut, seite) => { if (was === 'ruf') ton.rufe(name, laut, seite); else if (was === 'abbruch') ton.brichRuf(name); else if (was === 'gefahr') bild?.gelaende?.szenen?.gefahr(); });
function melde(art, e) {
  if (!app.laeuft) return;
  if (art === 'vorwelle') { sichereStand(); return; }
  wacht.melde(art, e); if ((art === 'gegnerkraft' && e.art === 'hallbruch') || (art === 'tot' && e.daten.leben)) ton.brichHammer();
  ui.horn.melde(art, e); bild.effekt(art, e); const bosswelle = art === 'welle' && app.spiel.plan.some(istBoss); ton.spiele(bosswelle ? 'boss' : art === 'ende' ? (app.spiel.zustand === 'gewonnen' ? 'sieg' : 'niederlage') : klangFuer(art, e), e);
  if (bosswelle) { const k = app.spiel.plan.find(istBoss).art; ui.warne(`Boss: ${daten.gegner[k].name}`, false, null, portrait(app, k)); }
  if (art === 'leck') ui.warne(`Durchgebrochen! Noch ${app.spiel.leben} Leben`, true, { x: e.x, y: e.y });
  if (art === 'wunder' && e?.leben !== 0) ui.sage('Verlorene Leben kehren zurück');
  if (art === 'wachtpunkt') ui.sage('Neuer Wachtpunkt: im Wachtbaum einlösen'); if (art === 'spaetpunkt') ui.sage(e.nr === 1 ? 'Später Talentpunkt für jeden Helden: Meistertalente und Ausbau sind offen' : 'Später Talentpunkt für jeden Helden'); if (art === 'eid') ui.warne('Letzter Eid: ein Gegner am Ausgang abgefangen');
  if (!app.spiel.uebung) { if (art === 'welle') app.verlauf.beginne(app.lauf, e.nummer); if (art === 'bonus' || art === 'ende') app.verlauf.halte(app.lauf, app.spiel, art === 'bonus' ? e : null); }
  if (art === 'rueckblick' && app.spiel.front?.vorfall && app.hinweise !== 'aus') { const v = app.spiel.front.vorfall; danach.push(() => ui.funde.zeige({ id: `rueck-${e.welle}`, bild: portrait(app, e.art) || zeichen('schaedel', '#ff8a6a'), name: `<b>Welle ${e.welle}: ${e.leben} Leben verloren</b>`, text: v.saetze.join(' '), knopf: 'Weg zeigen', tat: () => ({ satz: ui.fronten.zeigeRoute(v.route) ? 'Der Weg leuchtet auf dem Feld' : 'Das Spiel läuft nicht mehr' }), lang: true })); }
  else if (art === 'rueckblick' && app.hinweise !== 'aus') danach.push(() => ui.funde.zeige({ id: `rueck-${e.welle}`, bild: portrait(app, e.art) || zeichen('schaedel', '#ff8a6a'), name: `<b>Welle ${e.welle}: ${e.leben} Leben verloren</b>`, text: e.text, zusatz: 'Mehr im Ausblick', lang: true }));
  if (art === 'wagnis') ui.warne(`Wagnis geschafft: +${e.gold} Gold`);
  if (art === 'bonus' || art === 'ende') { merkeBest(); if (!app.spiel.uebung) app.rangliste.halte(app.spiel, { lauf: app.lauf, karte: app.karte, grad: daten.grad, ende: app.spiel.zustand === 'gewonnen' ? 'sieg' : app.spiel.zustand === 'verloren' ? 'verloren' : 'laeuft' }); }
  if (art === 'bonus') ui.sage(`${e.frueh ? 'Früh gerufen' : app.hinweise === 'viel' && !app.spiel.endlos.rueckblick.durch.length ? 'Welle geschafft, niemand kam durch' : 'Welle geschafft'}: +${e.summe} Gold${e.splitter ? `, +${e.splitter} Splitter` : ''}`);
  if (art === 'fund') zeigeFund(e);
  if (art === 'bonus' && app.spiel.heldenbau.frei && app.spiel.heldenbau !== gemeldet) { gemeldet = app.spiel.heldenbau; if (app.spiel.held && !gemeldet.turm) ui.warne('Heldenbau freigeschaltet'); }
  if (['rune', 'relikt', 'steinfund', 'erinnerung', 'rolle'].includes(art)) ui.funde.zeige(fundkarte(app.spiel, art, e));
  if (art === 'phoenix') ui.warne(`Phönixfeder: Die Stadt steht mit ${e.summe} Leben wieder auf`);
  if (art === 'stadtschild') ui.sage('Der Spiegel der Stadt hat den Durchbruch abgefangen');
  if (art === 'rettung') ui.warne(`Herz der Wache: +${e.summe} Leben für die Stadt`);
  if (art === 'zinsen') ui.sage(`Zinsen: +${e.summe} Gold`);
  if (art === 'zielbereit') ui.warne(`${daten.gegenstaende.dinge[e.id].name}: Alle Zutaten sind da`);
  if (art === 'bonus') { if (e.frueh) { ui.rat.frisch(); ui.rat.male(); } else sucheInRuhe(true); }
  if (art === 'aufstieg' && app.selbstlern) e.lerneSelbst();
  if (art === 'aufstieg') ui.sage(`${app.spiel.helden.length > 1 ? `${e.daten.name}: ` : ''}Stufe ${e.stufe}! ${e.stufe > e.regeln.stufeMax ? 'Neuer Gipfelpunkt' : app.selbstlern ? 'Punkt verteilt' : 'Neuer Punkt für Fähigkeiten'}`);
  if (art === 'zweiter') ui.warne(`${e.daten.name} steht dir bei`);
  if (art === 'bonus') for (const [k, n] of [['dritter', 'dritte'], ['vierter', 'vierte']]) if (app.spiel.heldenplatz === daten.helden[k] && app.spiel.welle + 1 === daten.helden[k].abWelle) ui.warne(`Der ${n} Heldenplatz ist frei`);
  if (art === 'gelenkt') ui.sage(`Du lenkst jetzt ${e.daten.name}`);
  if (art === 'bosskraft') ui.sage(e.form === 'bronzehall' ? `${e.name}: Triff ihn jetzt mit ${daten.gegner[e.g.art].koennen.quellen} verschiedenen Türmen oder Helden` : e.form === 'geweihbluete' ? `${e.name}: Tippe die goldene Blüte an und zerstöre sie` : `${e.g.daten.name}: ${e.name}`);
  if (art === 'bonus' && app.spiel.zustand !== 'gewonnen') gleichDanach(e, () => stelleVor(app, ui));
  if (art === 'not') ui.warne(`${e.daten.name} in Not! ${e.traenke ? 'Trank nehmen oder weglaufen' : 'Weglaufen oder Trank kaufen'}`, true);
  if (art === 'heldtot') ui.warne(`${e.daten.name} ${e.erweckt ? 'steht dank Ankh gleich wieder auf' : `ist gefallen und kehrt in ${Math.ceil(e.tot)} s zurück`}`);
  if (['bau', 'verkauf'].includes(art)) { ui.pruefe(); if (app.spiel.zustand === 'bauen') ui.rat.suche(); }
  if (art === 'ende' && app.spiel.auftrag) {
    const s = app.spiel, { id, name, wellen } = s.auftrag, sieg = s.zustand === 'gewonnen', neu = app.auftraege.melde(s), heim = () => app.beendeUebung(true); app.auftraege.vergiss(); ui.abwahl(); ui.auswahl.schliesse();
    ui.karte(sieg ? 'Auftrag erfüllt' : 'Durchgebrochen', `${name}: ${sieg ? `alle ${wellen} Wellen aufgehalten, ${Math.ceil(s.leben)} Leben übrig.` : `Welle ${s.welle} von ${wellen} war zu stark.`}${neu ? ' Deine neue Bestmarke für diesen Auftrag.' : ''}`, [['Noch einmal', () => app.beginneAuftrag(id)], ['Zurück', heim]], heim);
  } else if (art === 'ende' && app.spiel.uebung) {
    const { art: b } = app.spiel.uebung, name = daten.gegner[b].name, sieg = app.spiel.zustand === 'gewonnen'; ui.abwahl(); ui.auswahl.schliesse();
    ui.karte(sieg ? 'Boss besiegt' : 'Durchgebrochen', sieg ? `${name} ist gefallen, ${app.spiel.leben} Leben übrig. Die Übung zählt nicht für Bestmarke und Rangliste.` : daten.gegner[b].tipp, [['Noch einmal üben', () => app.uebe(b)], ['Zurück', () => app.beendeUebung(true)]]);
  } else if (art === 'ende') {
    vergiss(); gleicheBald(); const s = app.spiel, sieg = s.zustand === 'gewonnen'; ui.abwahl(); ui.auswahl.schliesse();
    const zeige = () => ui.karte(sieg ? 'Stadt gerettet' : 'Durchgebrochen', sieg ? `Alle ${s.letzte} Wellen aufgehalten, ${s.leben} Leben übrig.` : `Welle ${s.welle} war zu stark${rekord ? ', trotzdem deine neue Bestmarke' : `. Deine Bestmarke hier: ${app.best()} geschafft`}. Dein Labyrinth war ${Math.round(s.feld.laenge())} Felder lang.`, [...(sieg ? [['Endlos weiterspielen', () => { gemeldet = null; s.endlos.starte(); ui.sage('Ab jetzt hat jede Welle ein Gesetz. Wie weit kommst du?'); }]] : []), ...(s.front && !s.grenzland ? [['Gleicher Plan', () => { stellePlan(s.front.saat); neu(); }], ['Neuer Plan', () => { stellePlan(neueFrontsaat()); neu(); }]] : [['Nochmal spielen', () => neu()]]), ...(!sieg && s.lecks.length ? [['Warum durchgebrochen?', () => { ui.auswahl.durchbrueche(); ui.auswahl.danach = zeige; }]] : []), ['Rangliste', () => ui.rang.zeige(zeige)], ['Andere Wahl treffen', () => ui.vorbereitung.zeige(true, () => { app.laeuft = true; zeige(); })], ['Zum Startmenü', () => ui.haupt.zeige()]], () => ui.haupt.zeige()); zeige();
  }
}
/** Karte zum Fund. Hilft das Teil jemandem und trägt es noch keiner, steht „Anlegen“ darauf. */
let gewarntVoll = -1;
function zeigeFund(e) {
  const s = app.spiel, k = fundkarte(s, 'fund', e, e.id ? heldensatz(s, e.id, app.selbstan ? legeSelbstAn : null) : ''); if (!k) return;
  const wer = e.id && s.held.neu.has(e.id) && (s.held.lager.includes(e.id) || e.kiste) ? hilftWem(s, e.id) : null; if (e.kiste && !wer) k.zusatz = 'Wartet in der Fundkiste'; if (e.wunsch) k.zusatz = `Für dein Wunschstück${k.zusatz ? `. ${k.zusatz}` : ''}`;
  if (wer) Object.assign(k, { tat: () => { const r = legeAn(app.spiel, wer.held, e.id); return r.ok ? { satz: `${wer.held.daten.name} trägt es jetzt`, zurueck: () => legeZurueck(app.spiel, r) } : { satz: r.grund }; } }); ui.funde.zeige(k);
  if (e.kiste && s.zustand === 'welle' && gewarntVoll !== s.welle) {
    gewarntVoll = s.welle; const l = s.held.werk.raeumbar(), n = l.reduce((a, i) => a + s.held.werk.splitterVon(s.held.lager[i]), 0); if (!l.length) ui.warne('Lager voll, Beute wartet in der Fundkiste');
    else ui.funde.zeige({ id: 'raeumen', bild: zeichenbild('splitter', '#9ad8ff'), name: '<b>Lager voll</b>', text: `${l.length} ${l.length > 1 ? 'einfache Teile' : 'einfaches Teil'} zerlegen`, zusatz: `Bringt ${n} Splitter`, knopf: 'Aufräumen', tat: () => { const r = raeumeAuf(app.spiel); return r.ok ? { satz: `+${r.splitter} Splitter`, zurueck: () => app.spiel.held.werk.nimmZurueck() } : { satz: 'Hier gibt es nichts mehr zu zerlegen' }; } });
  } if (s.zustand === 'bauen') sucheInRuhe(false);
}
/** Bestmarke je Karte und Grad: wie viele Wellen geschafft sind. Bleibt nur auf diesem Gerät. */
let rekord = false;
const bestwerte = () => { try { return JSON.parse(merke('labyrinth-best') ?? '{}') ?? {}; } catch { return {}; } };
app.bestwerte = bestwerte;
app.best = (karte = app.karte, grad = daten.grad) => bestwerte()[`${karte}-${grad}`] ?? 0;
function merkeBest() { if (app.spiel.uebung) return; const s = app.spiel, n = s.zustand === 'verloren' ? s.welle - 1 : s.welle; if (n > app.best()) { rekord = true; merke('labyrinth-best', JSON.stringify({ ...bestwerte(), [`${app.karte}-${daten.grad}`]: n })); } }
/** Noch einmal auf derselben Karte für wechselnde Fronten, mit dem alten oder einem neuen Angriffsplan. */
function stellePlan(saat) { Object.assign(app.auswahl, { modus: 'fronten', front: app.karte, grad: daten.grad, frontsaat: saat }); }
/** Karte, Grad und Weg, wie sie im Startbildschirm stehen. */
function gewaehlt() { const { karte, grad, wechselnd, saat, modus, front, frontsaat, grenz } = app.auswahl; if (modus === 'fronten' && daten.karten[front]?.tore) return { karte: front, grad, weg: 0, frontsaat }; if (modus === 'grenzlande' && daten.karten[grenz]?.sonder) return { karte: grenz, grad, weg: 0, frontsaat: 1 }; return { karte, grad, weg: wechselnd ? saat : 0 }; }
/** Fängt ein neues Spiel auf einem freien Platz an. Sind alle belegt, fragt erst das Fenster, welcher weichen soll. */
function neu(platz) {
  const i = Number.isInteger(platz) ? platz : app.plaetze.freier(); if (i < 0) { app.laeuft = false; ui.plaetze.zeige(neu); return; } if (platz === i) app.plaetze.leere(i); app.plaetze.waehle(i); gemerkt = ''; rekord = false; app.lauf = neuerLauf();
  stelleEin(gewaehlt()); if (app.auswahl.wechselnd) app.auswahl.saat = neueSaat(); merke('labyrinth-auswahl', JSON.stringify(app.auswahl)); app.merkliste.gespielt(app.auswahl.held); app.spiel = new Spiel(daten, melde, app.auswahl.held); if (app.spiel.held) app.spiel.held.autotrank = app.autotrank; zeigeKarte();
  ui.abwahl(); ui.rat.leere(); ui.funde.leere(); ui.schnell.schliesse(); ui.fenster.schliesse(); gewarntVoll = -1; stand = null; app.pause = false; app.laeuft = true; if (merke('labyrinth-gelernt') !== '1') ui.anleitung.starte(); else ui.sage(`${daten.karte.name}, ${daten.wellen.grade[daten.grad].name}`);
}
function zeigeKarte() { nebenbei.form(app.spiel.feld.b, app.spiel.feld.h); bild.setzeKarte(app.spiel.feld, daten.karte.gelaende); ton.ort(grundart(daten.karte.gelaende), daten.karte.breite); }

/** 3D, wenn das Gerät es kann, sonst die einfache Draufsicht. */
async function baueBild(canvas, feld) {
  await Promise.race([document.fonts?.load("700 40px Cinzel").catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  try {
    const [fein, tuerme, gegner] = await Promise.all([fetch(new URL('../daten/modelle/liste.json', import.meta.url)).then((a) => a.json()).catch(() => ({})), import('./bild3d/turmmodelle.js').then((m) => m.Turmmodelle.lade()).finally(() => fortschritt(0.45)), import('./bild3d/gegnermodelle.js').then((m) => m.Gegnermodelle.lade(handy)).finally(() => fortschritt(0.55))]), b = new (await import('./bild3d/bild3d.js')).Bild3D(canvas, feld, daten.karte.gelaende, { guete: app.grafik, handy, ruhig: app.ruhig, baufarben: Object.fromEntries(Object.entries(daten.heldenbauten.bauten).map(([k, b]) => [k, b.farbe])), fein, tuerme, gegner }); fortschritt(0.75); await b.modelle.fein.ladeBilder(); fortschritt(0.85); return b;
  } catch (e) { console.warn('3D nicht verfügbar', e); const neu = canvas.cloneNode(); canvas.replaceWith(neu); const b = new Bild(neu, feld); b.daten = daten; return b; }
}

stelleEin(gewaehlt()); app.spiel = new Spiel(daten, melde);
bild = app.bild = await baueBild(document.getElementById('feld'), app.spiel.feld); bild.effekteJeSekunde = daten.gegenstaende.effekteJeSekunde; document.body.classList.toggle('ruhig', app.ruhig); bild.ruhig = app.ruhig; ui = app.ui = new Bedienung(app); fortschritt(0.93); ton.ort(grundart(daten.karte.gelaende), daten.karte.breite);
for (const art of ['pointerup', 'keydown', 'touchend']) addEventListener(art, () => ton.wecke(), { passive: true, capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) wecke(); });
document.addEventListener('visibilitychange', () => ton.verberge(document.hidden && !kleinbild.offen));
// Andere Fenster: weiterspielen, sparsamer malen, und der Klick zurück ins Spiel löst nichts aus.
for (const art of ['focus', 'blur']) addEventListener(art, (e) => { if (e.target === window) nebenbei.wechsle({ fern: art === 'blur' }); });
for (const art of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu']) addEventListener(art, (e) => { if (nebenbei.schlucke(art, e.pointerType, lage() !== 'ruhe' && !nebenbei.schwebt)) { e.stopImmediatePropagation(); e.preventDefault(); } }, { capture: true });
/** Von den Apps gerufen: Fenster ganz weg, Handy-Spiel schwebt als kleines Bild, Knöpfe am kleinen Bild. */
let blick = null;
window.__fenster = { weg: (an) => nebenbei.wechsle({ weg: an }), stand: (w) => { nebenbei.stand = w; }, taste: (k) => { if (k === 'pause') { app.pause = !app.pause; nebenbei.gehalten = false; wecke(); } else if (k === 'welle' && lage() === 'bau') document.getElementById('los').click(); nebenbei.melde(lage() === 'kampf', ui.haelt); },
  schwebt: (an) => { if (nebenbei.schwebt === an) return; nebenbei.schwebt = an; document.body.classList.toggle('schwebt', an); if (an) { blick = { ...bild.sicht }; ui.abwahl(); bild.ganzesFeld?.(); } else if (blick) Object.assign(bild.sicht ?? {}, blick); passe(); wecke(); } };
/** Kleines Bild im Browser am PC. Geht es zu, während die Seite verdeckt ist, steht das Spiel, bis jemand zurückkommt. */
const kleinbild = app.kleinbild = new Kleinbild({ taste: (k) => window.__fenster.taste(k), bei: (an) => { if (nebenbei.schwebt === an) passe(); else window.__fenster.schwebt(an); document.body.classList.toggle('bildweg', an); nebenbei.pruefe(); ton.verberge(document.hidden && !an); schlaeft?.(); bestelle(); } });
document.getElementById('bildher').onclick = () => kleinbild.schliesse();
/** Macht das Spiel klein, im Browser wie in der Handy-App. */
app.macheKlein = async () => { app.laeuft = true; if (kleinbild.kann) { if (!(await kleinbild.zeige(app.spiel.feld.b, app.spiel.feld.h))) ui.sage('Der Browser hat das kleine Bild nicht erlaubt'); } else nebenbei.macheKlein(lage() === 'kampf', () => ui.keinBild()); };
const buehne = document.getElementById('buehne'), passe = () => { const r = kleinbild.offen ? kleinbild.platz : buehne.getBoundingClientRect(); buehne.style.setProperty('--buehne', `${r.height}px`); if (!kleinbild.offen) ui.funde.hoehe = buehne.clientHeight; if (r.width && r.height) bild.passeAn(r.width, r.height, app.spiel.feld); };
app.passe = passe;
const waechter = new ResizeObserver(passe); waechter.observe(buehne); passe(); document.fonts?.ready.then(passe);

let gesagt = bild.guete?.stufe ?? 0; // eine Stufe wird nur einmal gemeldet, auch wenn die Automatik später noch einmal hin und her geht
bild.beiStufe = (n) => { if (n > gesagt) { gesagt = n; ui.sage('Grafik eine Stufe einfacher, damit es flüssig bleibt'); } };
messer.zeige(app.anzeige);
/** Kleine Bilder für Bücher und Fenster, je Bild ein paar. So geht das Fenster sofort auf. Sie entstehen kurz vor dem großen Bild, weil sie dessen Fläche mitbenutzen. */
const maler = []; app.maleNach = (auftraege) => { let weg = false; maler.push(...auftraege.map((f) => () => { if (!weg) f(); })); wecke(); return () => { weg = true; }; };
function maleKleines() { const bis = performance.now() + 6; while (maler.length) { try { maler.shift()(); } catch (e) { melden(e); } if (performance.now() > bis) break; } bild.ecke = false; }
let vorher = 0, rest = 0, gezeigt = 0, wechsel = false;
/** Ein Fehler in einem Bild darf das Spiel nicht anhalten: Das nächste Bild ist immer schon bestellt. */
function runde(jetzt) {
  try { const muss = bild.ecke || maler.length > 0; if (takt.faellig(jetzt, lage()) || bild.fest || muss) rechne(jetzt); } catch (e) { melden(e); }
  const pause = bild.fest || maler.length ? 0 : takt.schlaf(jetzt); if (pause > 8) { const w = kleinbild.takt, nr = w.setTimeout(() => { schlaeft = null; bestelle(); }, pause); schlaeft = () => { w.clearTimeout(nr); schlaeft = null; }; } else bestelle();
}
/** Bestellt das nächste Bild bei dem Fenster, das man sieht. Es gilt immer nur die letzte Bestellung. Die Zeit kommt immer von dieser Seite, jedes Fenster hat eine eigene Uhr. */
let bestellt = 0;
function bestelle() { const n = ++bestellt; kleinbild.takt.requestAnimationFrame((t) => { if (n === bestellt) runde(kleinbild.offen ? performance.now() : t); }); }
let schlaeft = null;
const lage = () => (app.gezeigt && window.__vorspann?.offen ? 'ruhe' : ui.szene.offen && !document.hidden ? (app.ruhig || ['sparsam', 'akku'].includes(app.grafik) ? 'ruhe' : 'menue') : !app.laeuft || app.pause || ui.haelt ? 'ruhe' : app.spiel.zustand === 'welle' ? 'kampf' : 'bau');
function wecke() { takt.wecke(); if (schlaeft) { schlaeft(); bestelle(); } }
app.wecke = wecke; setTimeout(() => app.maleNach(ui.baubilder), 1200); /* die Bilder der Bauleiste, sie hielten früher das Startmenü auf */ bild.beiEcke = ui.szene.wecke = wecke;
for (const art of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown', 'input', 'click', 'resize']) addEventListener(art, wecke, { passive: true, capture: true });
let fehlerZahl = 0;
function melden(e) { if (fehlerZahl++ < 5) console.error(e); if (fehlerZahl === 1) ui.sage(`Kleiner Fehler im Spiel: ${String(e.message).slice(0, 80)}`); }
const RUHE = 5; // so viele Sekunden bleiben mindestens, wenn du eine Auswahl schließt
let vorlauf = null, vorlaufAb = 0, bereit = new Set(), bereitFuer = null;
/** Baut die Gegner der nächsten beiden Wellen nach und nach vor, höchstens ein Stück je Bild und nie rund um Anfang oder Ende einer Welle. */
function baueVor(jetzt) {
  const s = app.spiel, fuer = `${bild.modelle.grob} ${!!bild.modelle.fremde}`; if (bereitFuer !== fuer) { bereitFuer = fuer; bereit = new Set(); vorlauf = null; } if (jetzt < vorlaufAb) return;
  if (vorlauf) { const bis = performance.now() + 1; let r; do r = vorlauf.next(); while (!r.done && performance.now() < bis); if (r.done) { vorlauf = null; vorlaufAb = jetzt + 200; } return; }
  for (const art of new Set(s.tuerme.map((t) => t.art))) if (bild.modelle.schiesst(art) && !bereit.has(`s-${art}`)) { bereit.add(`s-${art}`); bild.modelle.geschoss(art); return; }
  for (let n = s.welle + 1; n <= s.welle + 2; n++) for (const g of (s.uebung || (!s.endlos.an && n > s.letzte) ? null : s.endlos.plan(n)) ?? []) if (!bereit.has(g.art)) { bereit.add(g.art); vorlauf = bereiteGegner(bild, g.art, (art) => bereitePortrait(app, art)); return; }
  // Danach, was die Helden mitten im Kampf rufen oder anlegen können.
  for (const figur of begleiter(s)) if (!bereit.has(`b-${figur}`)) { bereit.add(`b-${figur}`); vorlauf = bereiteBegleiter(bild, figur); return; }
  for (const h of s.helden) for (const code of [...h.lager, ...h.kiste]) if (code && !bereit.has(`a-${code}`)) { bereit.add(`a-${code}`); vorlauf = bereiteAusstattung(bild, h, code); return; }
  vorlaufAb = jetzt + 1000;
}
let warm = null, stein = null, helden = 0, warmAb = 0, weiter = null, formen = [], formenAb = 0, reihum = false;
/** Je Landschaft einmal gleich zu Beginn, was in der Welle auftaucht. Den Rest nach und nach, wenn Held und Türme stehen, und noch einmal, sobald ein weiterer Held geladen ist. */
function waerme(jetzt) {
  if (!bild.gelaende) return; // einfache Draufsicht
  const n = bild.modelle.fein.stoffe.length, neu = warm !== bild.gelaende; if (neu) { warm = bild.gelaende; stein = waermeGegner(bild, app.spiel, 'ghul'); }
  if (neu || n !== helden) { helden = n; warmAb = jetzt + (neu ? 3000 : 1000); weiter = null; }
  else if (warmAb && jetzt > warmAb) { weiter ??= inRuhe(bild, stein); if (!weiter()) warmAb = 0; }
  if (formen.length && (reihum = !reihum)) formen.pop()(); else if (formen.length) baueVor(jetzt); /* abwechselnd, sonst warten die Gegner der nächsten Welle, bis alle Türme fertig sind */ else if (jetzt > formenAb) { formenAb = jetzt + 500; formen = fehlendeFormen(bild); if (!formen.length) baueVor(jetzt); } else baueVor(jetzt); // ein Körperteil je Bild
}
function rechne(jetzt) {
  let simuliert = 0; const echt = (jetzt - vorher) / 1000, dt = Math.min(0.1, echt), s = app.spiel, phase = s.zustand; vorher = jetzt; const tat = wechsel ? null : danach.shift(); if (tat?.()) danach.unshift(tat);
  ton.halte(app.pause && !ui.einstellungen.offen); ton.lage(s.vorbei ? 'aus' : s.zustand !== 'welle' ? 'ruhe' : s.plan.some(istBoss) || s.gegner.aktiv.some(istBoss) ? 'boss' : 'kampf');
  if (talentsatz && app.laeuft) { ui.sage(talentsatz); talentsatz = null; }
  if (app.laeuft && !app.pause && !ui.haelt) {
    if (s.endlos.an && s.zustand === 'bauen' && s.countdown !== null) { if (app.warten) s.countdown = null; else if (ui.wahl || ui.art || ui.schnell.offen || ui.trupp.offen) s.countdown = Math.max(s.countdown, RUHE); } // im Endlosspiel startet nichts, während du gerade etwas tust
    if (app.auto && app.spiel.zustand === 'bauen' && app.spiel.countdown > 3) app.spiel.countdown = 3;
    app.spiel.selbstsammeln = app.selbstsammeln; app.spiel.selbstkauf = app.selbstkauf; rest += dt * app.tempo * ui.horn.takt; const vor = performance.now(); while (rest >= TAKT) { rest -= TAKT; app.spiel.schritt(TAKT); } simuliert = performance.now() - vor; }
  const gerade = s.zustand !== phase; if (gerade) vorlaufAb = Math.max(vorlaufAb, jetzt + 1200);
  wacht.steht = app.pause; wacht.schritt(s, grundart(daten.karte.gelaende), dt, { steht: app.pause, ruhig: app.ruhig }); ton.atme(wacht.klang); bild.nachtwache = wacht;
  maleKleines(); const ab = performance.now(); bild.messen = takt.voll; bild.soll = 1 / Math.min(60, takt.grenze); if (app.laeuft && ui.szene.offen) { ui.szene.schliesse(); passe(); }
  try { if (ui.szene.offen) ui.szene.male(app.spiel, ui, jetzt / 1000, dt); else { waerme(jetzt); bild.male(app.spiel, ui, jetzt / 1000, dt, echt); const eng = gerade || tat ? false : undefined; ui.fronten.stelle(eng); ui.pfeile.stelle(eng); /* erst die Schilder, die Pfeile weichen ihnen aus */ /* Hat dieses Bild schon Anzeigen geändert, wird nur bei bewegter Kamera neu gemessen */ if (kleinbild.offen) kleinbild.male(bild.c); } } catch (e) { melden(e); }
  const gemalt = performance.now();
  if (bild.fest || wechsel || !gerade && (!takt.voll || jetzt - gezeigt > 60)) { gezeigt = jetzt; // Beginnt oder endet eine Welle, kommen die Anzeigen erst im nächsten Bild dran
    ui.aktualisiere(); nebenbei.melde(lage() === 'kampf', ui.haelt); if (kleinbild.offen) kleinbild.stelle({ leben: Math.ceil(s.leben), welle: document.getElementById('welle').textContent, pause: app.pause, ruft: lage() === 'bau', kampf: s.zustand === 'welle' }); document.body.classList.toggle('steht', app.pause); } // Anzeigen müssen nicht öfter als 16-mal je Sekunde neu
  if (app.anzeige) messer.melde(jetzt, { simulation: simuliert, zeichnen: gemalt - ab, anzeige: performance.now() - gemalt }, 1000 / Math.min(60, takt.grenze), bild.stufenname);
  wechsel = gerade;
}
// Stand zwischen zwei Wellen behalten, für Seiten-Updates und im Gerät, falls der Tab zugeht
/** Übung: Das laufende Spiel wartet solange unverändert. `her` führt danach dorthin zurück, wo man war. */
app.uebe = (art, her = null) => {
  const vor = app.spiel.uebung?.vor ?? { spiel: app.spiel, karte: app.karte, grad: daten.grad, weg: app.weg, frontsaat: daten.frontsaat, lauf: app.lauf, her }, held = vor.spiel.haupt?.id ?? app.auswahl.held; if (!vor.spiel.haupt) stelleEin(gewaehlt());
  app.spiel = richteUebung(new Spiel(daten, melde, held), art); app.spiel.uebung.vor = vor; app.spiel.held.autotrank = app.autotrank; if (app.selbstlern) app.spiel.held.lerneSelbst(); raeumeBild(); app.laeuft = true;
  ui.warne(`Übung: ${daten.gegner[art].name}`, false, null, portrait(app, art)); ui.sage('Bau in Ruhe auf und starte dann die Welle. Zurück geht es über das Menü.', 5000);
};
/** Ein Wachtauftrag läuft wie die Übung neben dem Spiel, mit eigenem Stand. Liefert den Grund, wenn es nicht geht. */
app.auftraege = new Auftragsbuch(merke);
app.beginneAuftrag = (id, alt = null, her = null) => {
  if (ui.haupt.kann && app.spiel.zustand === 'bauen') sichereStand(); // was seit dem letzten Sichern gebaut wurde, soll nicht am Auftrag hängen
  const vor = app.spiel.uebung?.vor ?? { spiel: app.spiel, karte: app.karte, grad: daten.grad, weg: app.weg, frontsaat: daten.frontsaat, lauf: app.lauf, her }; let s; try { s = richteAuftrag(daten, id, melde, alt); } catch (e) { stelleEin(vor); return e.message; }
  if (!alt) app.auftraege.vergiss(); app.karte = s.auftrag.karte; app.weg = 0; app.spiel = s; s.uebung.vor = vor; s.held.autotrank = app.autotrank; raeumeBild(); app.laeuft = true; ui.sage(`${s.auftrag.name}: ${s.auftrag.wellen} Wellen. Zurück geht es über das Menü.`, 5000); return null;
};
app.beendeUebung = (zeige = false) => { const v = app.spiel.uebung?.vor; if (!v) return; stelleEin(v); app.lauf = v.lauf; app.spiel = v.spiel; raeumeBild(); app.laeuft = false; if (zeige) (v.her ?? (() => ui.haupt.zeige()))(); };
function raeumeBild() { zeigeKarte(); document.getElementById('warnung').classList.remove('an'); ui.haupt.schliesse(); ui.abwahl(); ui.rat.leere(); ui.funde.leere(); ui.schnell.schliesse(); ui.fenster.schliesse(); app.pause = false; }
let gemerkt = '', gewarnt = false;
function sichereStand() {
  if (app.spiel.auftrag) app.auftraege.halte(app.spiel); if (app.spiel.uebung) return;
  stand = { ...app.spiel.sichere(), lauf: app.lauf, karte: app.karte, grad: daten.grad, ...(app.weg === undefined ? {} : { weg: app.weg }), ...(app.spiel.front && app.spiel.zustand === 'welle' ? { frontlauf: sichereLauf(app.spiel) } : {}) }; const text = JSON.stringify(stand); if (text === gemerkt) return; gemerkt = text; stand.wann = Date.now();
  gleicheBald();
  if (!app.plaetze.schreibe(JSON.stringify(stand)) && !gewarnt) { gewarnt = true; ui.sage('Der Browser speichert hier nichts. Dein Stand gilt nur, solange die Seite offen ist.'); }
}
setInterval(() => { if (app.laeuft && app.spiel.zustand === 'bauen' && (app.spiel.welle || app.spiel.tuerme.length || app.spiel.held?.tasche.some(Boolean) || app.spiel.held?.lager.some(Boolean))) sichereStand(); }, 400);
/** Auf Karten mit wechselnden Fronten bleibt auch eine laufende Welle erhalten: Wechselt man weg, stehen ausstehende Gruppen und alle Gegner im Stand. */
const sichereWelle = () => { if (app.laeuft && !app.spiel.vorbei && app.spiel.front && app.spiel.zustand === 'welle') sichereStand(); }; document.addEventListener('visibilitychange', () => { if (document.hidden) sichereWelle(); }); addEventListener('pagehide', sichereWelle);
function vergiss() { gemerkt = ''; app.plaetze.leere(); }
/** Lädt einen anderen Platz und spielt dort weiter. Liefert den Grund, wenn es nicht geht. */
function oeffne(i, neu = false) {
  const vor = { karte: app.karte, grad: daten.grad, weg: app.weg, frontsaat: daten.frontsaat }; let s, alt; if (!neu && i === app.plaetze.jetzt && ui.haupt.kann) { app.laeuft = true; return null; }
  try { alt = JSON.parse(app.plaetze.text(i)); s = ausStand(alt); app.lauf = laufVon(alt, app.plaetze.text(i)); } catch (e) { stelleEin(vor); return e.message; }
  app.plaetze.waehle(i); app.spiel = s; if (s.held) for (const h of s.helden) h.autotrank = app.autotrank; stand = alt; gemerkt = ''; gemeldet = null; rekord = false; zeigeKarte(); ui.abwahl(); ui.rat.leere(); ui.funde.leere(); ui.schnell.schliesse(); ui.fenster.schliesse(); gewarntVoll = -1; app.pause = false; app.laeuft = true; return null;
}
/** Löscht einen Platz. War es der laufende, beginnt dort nichts mehr von allein. */
function loesche(i) { app.plaetze.leere(i); if (i !== app.plaetze.jetzt) return; gemerkt = ''; stand = null; leeresSpiel(); }
function leeresSpiel() { app.lauf = neuerLauf(); stelleEin(gewaehlt()); app.spiel = new Spiel(daten, melde); zeigeKarte(); ui.abwahl(); }
/** Baut aus einem Stand ein Spiel. Wirft, wenn etwas daran nicht stimmt. */
function ausStand(alt) { pruefeStand(daten, alt); stelleEin(alt); const s = new Spiel(daten, melde); s.lade(alt); if (s.tuerme.length !== alt.tuerme.length) throw new Error('Nicht jeder Bau ließ sich aufstellen'); if (alt.frontlauf && s.front) ladeLauf(s, alt.frontlauf); pruefeTalente(s, alt); return s; }
/** Passt eine gespeicherte Talentwahl nicht mehr zu den Regeln, bleibt der Stand im Original liegen, und der Spieler erfährt es, sobald das Spiel läuft. */
let talentsatz = null;
function pruefeTalente(s, alt) {
  const n = (s.wacht.raus?.length ?? 0) + s.helden.reduce((a, h) => a + (h.talent.raus?.length ?? 0), 0); talentsatz = n ? `${n} ${n > 1 ? 'Talente passten nicht mehr, die Punkte sind' : 'Talent passte nicht mehr, der Punkt ist'} wieder frei` : null; if (n) { merke('labyrinth-stand-talente', JSON.stringify(alt)); console.warn('Talente zurückgegeben:', s.wacht.raus, s.helden.map((h) => h.talent.raus)); }
}
function start(alt) {
  let grund = null, veraltet = false, text = alt?.tuerme ? JSON.stringify(alt) : app.plaetze.text();
  if (text) try { alt = JSON.parse(text); app.spiel = ausStand(alt); app.lauf = laufVon(alt, text); } catch (e) {
    // Der alte Text bleibt unter eigenem Namen liegen, damit ihn nichts überschreibt.
    console.warn('Spielstand unlesbar:', e.message); merke('labyrinth-stand-defekt', text); grund = e.message; veraltet = !!e.veraltet; text = null; stelleEin(gewaehlt()); app.spiel = new Spiel(daten, melde);
  }
  if (text) { zeigeKarte(); stand = alt; ui.haupt.zeige(); }
  else if (veraltet) ui.karte('Größere Karten', `${grund}. Bitte fang ein neues Spiel an.`, [['Neues Spiel', () => ui.vorbereitung.zeige()]]);
  else if (grund) ui.karte('Stand nicht lesbar', `${grund}. Er bleibt auf diesem Gerät aufgehoben.`, [['Neues Spiel', () => ui.vorbereitung.zeige()], ['Noch einmal versuchen', () => location.reload()]]);
  else ui.haupt.zeige();
  bestelle(); if (abgleich) gleiche(); enthuelle();
}
/** Der Vorspann geht erst weg, wenn dahinter ein fertiges Bild steht: Held geladen (höchstens 2,5 Sekunden), dann zwei Bilder gemalt. Solange er noch läuft, ruht das Malen, damit er flüssig bleibt. */
async function enthuelle() {
  const held = ui.szene.held, bildlauf = () => new Promise((f) => { requestAnimationFrame(() => setTimeout(f)); setTimeout(f, 400); });
  await Promise.race([held ? bild.modelle?.fein?.lade(`held-${held}`)?.catch(() => {}) : null, new Promise((f) => setTimeout(f, 2500))]); wecke(); await bildlauf(); await bildlauf(); app.gezeigt = true; window.__vorspann?.fertig();
}
// Abgleich mit den eigenen anderen Geräten, nur in den Apps und erst nach dem Verbinden.
let abgleich = null, bald = 0, gefragt = 0;
const zugang = () => { try { return JSON.parse(merke('labyrinth-abgleich') ?? 'null'); } catch { return null; } };
function baueAbgleich() { const z = zugang(); try { abgleich = z ? new Abgleich(merke, app.ablage?.(z) ?? new Ablage(z), { beiStand: nachAbgleich, laufend: () => ((app.laeuft || app.spiel.zustand === 'welle') && ui.haupt.kann ? app.lauf : null) }) : null; } catch { abgleich = null; } app.abgleich = abgleich; }
function gleiche() { clearTimeout(bald); bald = 0; return abgleich ? abgleich.gleiche() : Promise.resolve(false); }
function gleicheBald() { if (abgleich && !bald) bald = setTimeout(gleiche, 5000); }
/** Neues vom anderen Gerät ist da. Im Startmenü steht danach die zuletzt gespielte Partie, mitten im Spiel wird gefragt. */
function nachAbgleich({ geaendert, ueberholt }) {
  if (ueberholt && ueberholt.wann !== gefragt) {
    gefragt = ueberholt.wann; const fern = JSON.parse(ueberholt.text), i = app.plaetze.jetzt;
    ui.karte('Woanders ging es weiter', `Auf dem anderen Gerät ist Welle ${fern.welle} geschafft, hier Welle ${stand?.welle ?? app.spiel.welle}. Bleibst du hier, legt sich der andere Stand auf einen eigenen Platz.`, [['Mit dem anderen weiterspielen', () => { merke(schluessel(i), ueberholt.text); app.laeuft = false; if (!oeffne(i, true)) gleiche(); }], ['Hier weiterspielen', () => {}]], () => {});
  } else if (geaendert.length && ui.haupt.offen && app.spiel.zustand !== 'welle') {
    const i = app.plaetze.letzter(); if (i >= 0) { if (!oeffne(i, true)) app.laeuft = false; } else if (geaendert.includes(app.lauf)) leeresSpiel(); ui.haupt.zeige();
  }
  if (ui.plaetze.offen && geaendert.length) ui.plaetze.male(); ui.haupt.zeigeAbgleich();
}
app.kannAbgleich = !!(window.Geraet?.netz || window.Capacitor); Object.assign(app, { zugang, gleiche, async verbinde(z) { const a = app.ablage?.(z) ?? new Ablage(z); await a.pruefe(); merke('labyrinth-abgleich', JSON.stringify(z)); baueAbgleich(); if (!(await gleiche())) throw abgleich.fehler; }, trenneAbgleich() { merke('labyrinth-abgleich', ''); clearTimeout(bald); bald = 0; baueAbgleich(); } });
baueAbgleich(); document.addEventListener('visibilitychange', () => gleiche()); addEventListener('focus', (e) => { if (e.target === window && abgleich && Date.now() - abgleich.wann > 20000) gleiche(); });
/** Das PC-Programm wartet beim Schließen kurz, bis der letzte Stand oben ist. */
window.__ende = async () => { if (abgleich && (bald || abgleich.laeuft)) { await gleiche(); await abgleich.laeuft; } return true; };
const hot = window.claude?.hot; hot?.snapshot?.(() => (app.spiel.vorbei ? {} : stand ?? {}));
if (hot?.ready) hot.ready(start); else start(hot?.data);
window.__app = app; // für die Browsertests
