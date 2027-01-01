// Verbindet Knöpfe, Finger, Maus und Tastatur mit der Spiellogik.
import { WAGNISPREIS } from './endlos.js';
import { liedheld } from './veteranenfenster.js';
import { Gegnerbuch } from './gegnerbuch.js';
import { status, verstaerker } from './turmstatus.js';
import { Wechsel } from './wechsel.js';
import { Zurueck } from './zurueck.js';
import { Fundleiste } from './fundleiste.js';
import { packe, lies, setzeEin } from './mitnahme.js';
import { ZIELWAHL, nenne } from './regeln.js';
import { setzeZeichen, zeichen } from './zeichen.js';
import { Heldenfenster } from './heldenfenster.js';
import { Vorbereitung } from './vorbereitung.js';
import { Menueszene } from './menueszene.js';
import { Spielmenue } from './spielmenue.js';
import { Anleitung } from './anleitung.js';
import { Einstellungen } from './einstellungen.js';
import { Uebersicht } from './uebersicht.js';
import { Wahl, bautext, preisText, steinbild } from './wahl.js';
import { RANG as BAURANG } from './heldenbau.js';
import { Heldentrupp } from './heldentrupp.js';
import { Startmenue } from './startmenue.js';
import { Plaetzefenster } from './plaetzefenster.js';
import { Ranglistefenster } from './ranglistefenster.js';
import { FENSTER } from './nebenbei.js';
import { VERSION } from './version.js';
import { Langdruck } from './langdruck.js';
import { Schnelltasche } from './schnellzugriff.js';
import { Vorschlagsleiste } from './vorschlaege.js';
import { abhilfe } from './wellenhilfe.js';
import { mauerplaetze, bessererPlatz } from './bauhinweis.js';
import { Ausbaupfeile } from './ausbaupfeile.js';
import { Stubenfenster } from './stubenfenster.js';
import { Ausblickfenster } from './ausblickfenster.js';
import { ROEM, angebote, turmname } from './ausbau.js';
import { naechstesVorbild } from './spezial.js';
import { Kraftziel } from './kraftziel.js';
import { Frontanzeige } from './frontanzeige.js';
import { Wachtleiste } from './wachtleiste.js';
import { Ruhmhorn } from './ruhmhorn.js';
const $ = (id) => document.getElementById(id);
const RANG = ROEM, BEDENKZEIT = 2500, HUB = 62; // so weit steht die Vorschau über dem Finger
/** So nah (Bildpunkte) am ersten Tipp zählt der zweite als derselbe, auch knapp neben der Kachel. */
const NAHTIPP = 26;
/** So viele Türme stehen auf der ersten Seite der Bauleiste. */
const SEITE = 10;
const MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;
const TASTENHILFE = `1 bis 0: Turm wählen, bleibt gewählt bis Esc
V: zwischen beiden Turmseiten blättern
Q W E R D: Fähigkeiten, J K: fremde Fähigkeiten, F: Trank, G: Beute sofort holen, I: Schnelltasche, B: Heldenbau
U: Ausbauen, Umschalt+U: Liste aller Ausbauten, X: Verkaufen, Z: Zielwahl, Strg+Z: Zurück
Umschalt+A, S, D, F: Befehle der Wacht, O: Talente
\${HORN}: Großes Horn, dann 1 bis 3, Eingabe ruft
Leertaste: Pause, T: Tempo, N: nächste Welle
Umschalt+W: Wechselstube, Umschalt+E: Ausblick, F1 bis F4: Held 1 bis 4
Tab: Held zeigen, X ohne gewählten Turm: Held wechseln, H: Heldenfenster, M: Menü
Y: Verfolgen, C: Halten, L: Patrouille
Rechtsklick: Held schicken, Mausrad: Zoom
F8: kleines Bild, das Spiel läuft nebenbei weiter`;
const BILD = {
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>', weiter: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3v18l15-9z"/></svg>',
};

/** Was ein Turm neben oder statt Schaden tut, mit den Werten seiner Stufe. */
const sonderText = ({ daten: d, stufe: n, warte: w, torwarte = 0 }) => { const warte = d.typ ? torwarte : w, p = (v) => `${Math.round(v * 100)} %`; return d.zieht ? `, zieht ${`${d.zieht[n]}`.replace('.', ',')} Felder` : d.wachen ? `, hält ${`${d.wachen.dauer[n]}`.replace('.', ',')} s auf` : d.bann ? `Kein Schild, keine Heilung, ${p(d.bann[n])} mehr Schaden` : d.spiegelt ? `Wiederholt den stärksten Nachbarn mit ${p(d.spiegelt[n])}` : d.zoll ? `${p(d.zoll[n])} mehr Gold je Gegner` : d.tor ? `Alle ${d.tor[n]} s ein Gegner zurück${warte > 0 ? `, bereit in ${Math.ceil(warte)} s` : ''}` : ''; };

export class Bedienung {
  constructor(app) {
    this.app = app; this.art = null; this.wahl = null; this.geist = null; this.probe = null;
    const t = app.daten.tuerme; this.arten = Object.keys(t).filter((k) => t[k].kosten && !t[k].kombi); this.kombi = Object.keys(t).filter((k) => t[k].kombi); this.blatt = 0;
    // Zwei Seiten: die zehn Grundtürme mit dem Heldenbau, dahinter die elf Spezialtürme mit dem Kombi-Buch, dort stehen sieben in einer Reihe.
    const knopf = (k, i) => `<button class="bau" id="bau-${k}" data-blatt="${+(i >= SEITE)}" data-taste="${i < 2 * SEITE ? (i % SEITE + 1) % 10 : ''}"><canvas width="128" height="128"></canvas><b${t[k].kurz ? ` data-k="${t[k].kurz}"` : ''}>${t[k].name}</b><em>${t[k].kosten}${t[k].holz ? `<u>${zeichen('holz', '#d99a55')}${t[k].holz}</u>` : ''}</em></button>`;
    $('auswahl').innerHTML = `${this.arten.slice(0, SEITE).map(knopf).join('')}<button class="bau" id="hbau" data-blatt="0" data-taste="B" aria-label="Heldenbau"></button>${this.arten.slice(SEITE).map((k, i) => knopf(k, i + SEITE)).join('')}<button class="bau buchknopf" id="bkombi" data-blatt="1" aria-label="Kombi-Türme ansehen">${zeichen('buch', '#ffd24a')}<b>Kombis</b></button><button class="bau blaettern" id="bmehr" data-taste="V"></button>`;
    $('bmehr').onclick = () => this.blaettere(); $('bkombi').onclick = () => this.auswahl.buch(this.kombi[0]); this.blaettere(0);
    for (const k of this.arten) { const b = $(`bau-${k}`); (this.baubilder ??= []).push(() => app.bild.symbol(b.firstChild, k)); this.ziehbar(b, k); } /* gemalt werden sie erst, wenn das Startmenü steht, siehe main.js */
    this.kraftziel = new Kraftziel(this); this.wacht = new Wachtleiste(app, this); this.horn = new Ruhmhorn(app, this); this.szene = new Menueszene(app.bild, app.daten.helden.helden); this.fenster = new Heldenfenster(app, this); this.vorbereitung = new Vorbereitung(app, this); this.anleitung = new Anleitung(app, this); this.auswahl = new Wahl(app, this); this.gegnerbuch = new Gegnerbuch(app, this); this.einstellungen = new Einstellungen(app); this.uebersicht = new Uebersicht(app, $('uebersicht'));
    $('los').onclick = () => { if (app.spiel.starteWelle()) this.abwahl(); };
    $('tstein').onclick = () => { if (this.wahl) this.auswahl.steine(this.wahl); }; $('tziel').onclick = () => this.naechsteZielwahl(); this.haltbar($('tausbau')); $('tgleich').onclick = () => this.ausbauenAlle(); $('tverkauf').onclick = () => this.verkaufen(); $('tumzug').onclick = () => this.beginneUmzug();
    $('wagnis').onclick = () => { const e = app.spiel.endlos; if (e.wage()) this.sage(e.gewagt ? e.angebot.gesetz.text : 'Wagnis zurückgenommen'); }; $('bzu').onclick = () => this.abwahl(); $('zurueck').onclick = () => this.nimmZurueck(); $('ganz').onclick = () => this.wechsleBlick(); $('menue').onclick = () => this.menue();
    $('pause').onclick = () => { app.pause = !app.pause; this.sage(app.pause ? 'Pause. Bauen geht trotzdem.' : 'Weiter'); };
    $('tempo').onclick = () => { app.tempo = app.tempo % 3 + 1; $('tempo').textContent = `${app.tempo}x`; };
    this.langdruck = new Langdruck(app, this); for (const z of document.querySelectorAll('[data-z]')) setzeZeichen(z);
    this.trupp = new Heldentrupp(app, this); this.fronten = new Frontanzeige(app, this); this.pfeile = new Ausbaupfeile(app, this); this.stube = new Stubenfenster(app, this); $('stube').onclick = () => this.stube.zeige(); this.ausblick = new Ausblickfenster(app, this); $('ausblick').onclick = () => { this.ausblick.weit = false; this.ausblick.zeige(); }; this.rat = new Vorschlagsleiste(app, this); this.funde = new Fundleiste($('funde'), $('buehne')); this.schnell = new Schnelltasche(app, this); this.haupt = new Startmenue(app, this); this.spielmenue = new Spielmenue(app, this);
    document.addEventListener('click', (e) => { if (e.target.closest?.('button')?.closest('.mschirm,#plaetze,#regler,#rang,#daumen')) app.ton.spiele('tipp'); }, true); this.schritt = new Zurueck(app, this); this.wechsel = new Wechsel(app, this); this.plaetze = new Plaetzefenster(app, this); this.rang = new Ranglistefenster(app); for (const b of document.querySelectorAll('header [data-w]')) b.onclick = () => this.zeigeVorrat(b.dataset.w);
    // Brechen die Knöpfe oben auf schmalen Handys um, rücken Banner und Funde darunter.
    new ResizeObserver(() => $('buehne').style.setProperty('--zeilen', `${Math.max(58, $('oben').offsetHeight + 12)}px`)).observe($('oben'));
    this.maus(); addEventListener('keydown', (e) => this.taste(e));
  }

  /** Solange ein Fenster offen ist, wartet das Spiel. */
  get haelt() { return this.fenster.offen || this.auswahl.offen || this.vorbereitung.offen || this.haupt.offen || this.spielmenue.offen || this.plaetze.offen || this.rang.offen || this.einstellungen.offen || $('karte').classList.contains('an'); }

  menue() { this.spielmenue.zeige(); }
  tastenkarte() { this.karte('Tasten', TASTENHILFE.replace('${HORN}', this.app.horntaste.toUpperCase()), [['Zurück', () => this.menue()]]); }

  /** Fenster stellen (PC) oder das kleine Bild (Handy). Was das Gerät nicht kann, steht nicht da. */
  fensterwahl() {
    const n = this.app.nebenbei, g = n.geraet, s = n.stand, wieder = (f) => () => { f(); setTimeout(() => this.fensterwahl(), 150); }, zurueck = ['Zurück', () => this.menue()];
    if (this.app.kleinbild?.kann) { this.karte('Nebenbei spielen', 'Das Spiel läuft in einem kleinen Fenster weiter, das über allen anderen Programmen bleibt. Du kannst es verschieben und größer ziehen. Dort kannst du anhalten und die nächste Welle rufen. Gebaut wird hier im großen Fenster.', [['Jetzt klein machen (F8)', () => this.app.macheKlein()], zurueck]); return; }
    if (!g) { this.karte('Nebenbei spielen', 'Im Browser am Handy geht das kleine Bild nicht. In der Android-App läuft das Spiel als kleines Bild weiter, wenn du sie mitten im Spiel verlässt.', [zurueck]); return; }
    if (!n.stellbar) { this.karte('Nebenbei spielen', 'Verlässt du die App mitten im Spiel, läuft es als kleines Bild in einer Ecke weiter. Dort kannst du anhalten und die nächste Welle rufen. Bauen geht erst wieder, wenn du es antippst und vergrößerst, das lässt Android nicht anders zu. Du kannst das Spiel auch in den geteilten Bildschirm legen, dort geht alles.', [['Jetzt klein machen', () => this.app.macheKlein()], zurueck]); return; }
    this.karte('Fenster', 'Das Spiel läuft weiter, während du woanders arbeitest. Dieselbe Taste noch einmal stellt das Fenster zurück.', [...FENSTER.filter(([k]) => k !== 'anderer' || s.zwei).map(([k, name, taste]) => [`${s.art === k ? 'Zurück aus: ' : ''}${name}${taste ? ` (${taste})` : ''}`, wieder(() => g.fenster(k))]), [`Immer im Vordergrund: ${s.vorn ? 'an' : 'aus'}`, wieder(() => g.vorn(!s.vorn))], ['Zurück', () => this.menue()]]);
  }

  /** Android hat das kleine Bild nicht gezeigt. Meist ist es für diese App abgeschaltet. */
  keinBild() {
    const g = this.app.nebenbei.geraet; this.karte('Das kleine Bild kam nicht', 'Wahrscheinlich ist es für diese App abgeschaltet. Schau in den Einstellungen von Android bei Labyrinthwacht unter „Bild-im-Bild“ nach und erlaube es dort.', [...(g?.bildEinstellung ? [['Einstellung öffnen', () => g.bildEinstellung()]] : []), ['Weiterspielen', () => {}]]);
  }

  /** Im Endlosspiel alle fünf Wellen: einer von drei Segen. */
  segen() { const e = this.app.spiel.endlos; this.karte('Wähle einen Segen', 'Er gilt für den Rest dieses Spiels.', e.auswahl.map((k) => { const q = e.d.segen[k]; return [q.name, () => { if (e.waehle(k)) this.sage(`${q.name}: ${q.text}`); }, `${zeichen(q.zeichen, q.farbe)}<span>${q.name}<small>${q.text}${e.segen[k] ? `, schon ${e.segen[k]} ×` : ''}</small></span>`]; })); }

  /** Blättert in der Bauleiste. */
  blaettere(n = 1 - this.blatt) { this.blatt = n; $('auswahl').classList.toggle('sieben', !!n); for (const b of $('auswahl').children) if (b.dataset.blatt) b.hidden = +b.dataset.blatt !== n; $('bmehr').innerHTML = `${zeichen('mehr', '#ffd24a')}<b>${n ? 'Zurück' : 'Mehr'}</b>`; $('bmehr').ariaLabel = n ? 'Zurück zu den Grundtürmen' : 'Weitere Türme'; $('bmehr').classList.toggle('zurueck', !!n); }

  abwahl() { this.kraftziel?.lass(); this.horn?.lass(); this.pfeile?.zurueck(); this.art = this.wahl = this.geist = this.probe = this.vormerk = this.sicher = this.umzieht = null; }
  /** Der gewählte Turm liegt in der Hand. Der nächste Platz wird wie beim Bauen gewählt, kostet aber nichts. */
  beginneUmzug() { const t = this.wahl, grund = t && this.app.spiel.lehre.umzugHindernis(t); if (!t) return; if (grund) { this.sage(grund); return; } this.abwahl(); this.art = t.art; this.umzieht = t; this.sage(`${t.daten.name} zieht um. Tippe auf den neuen Platz, auch auf eine Barrikade`, 4200); }
  /** Lässt gute Plätze auf dem Feld aufleuchten: für die nächsten Mauern oder für einen Turm, der den Weg kaum trifft. */
  zeigeBauplatz(v) {
    const s = this.app.spiel, b = this.app.bild, orte = v.fehlt === 'mauer' ? mauerplaetze(s) : [bessererPlatz(s, v.turm)].filter(Boolean); if (!orte.length) { this.sage('Gerade ist kein besserer Platz frei'); return; }
    if (v.fehlt === 'mauer') { if (this.art !== 'barrikade') this.nimm('barrikade'); } else this.abwahl();
    if (b.vergroessert) b.blickeAuf(...orte[0]); for (let i = 0; i < 7; i++) setTimeout(() => { if (this.app.spiel === s) for (const [x, y] of orte) if (!s.feld.zu[s.feld.i(x, y)]) b.effekt('ziel', { x: x + 0.5, y: y + 0.5 }); }, i * 650);
    this.sage(v.fehlt === 'mauer' ? 'Hier verlängern Mauern den Weg am meisten' : `Hier trifft ${v.turm.daten.name} mehr vom Weg. Verkaufe ihn und bau ihn dort neu`, 4600);
  }
  /** Lässt die Lücke aufleuchten. Hilft ein Turm und hat er dort Platz, leuchten auch die Plätze, und reicht das Gold, liegt er schon in der Hand. Gebaut wird erst, wenn der Spieler tippt. */
  zeigeLuecke(l) {
    const s = this.app.spiel, b = this.app.bild, a = abhilfe(s, l), satz = !a ? '' : a.fehltGold || a.fehltHolz ? ` ${a.name} hilft, dafür fehlen noch ${[a.fehltGold && `${a.fehltGold} Gold`, a.fehltHolz && `${a.fehltHolz} Holz`].filter(Boolean).join(' und ')}.` : ` ${a.name} hilft und passt auf die Felder, die aufleuchten.`; this.abwahl();
    if (a && !a.fehltGold && !a.fehltHolz) { const k = $(`bau-${a.art}`); if (k?.dataset.blatt) this.blaettere(+k.dataset.blatt); this.nimm(a.art); }
    if (b.vergroessert) b.blickeAuf(l.ort.x - 0.5, l.ort.y - 0.5); for (let i = 0; i < 7; i++) setTimeout(() => { if (this.app.spiel !== s) return; if (i < 3 || !a) b.effekt('ziel', { x: l.ort.x, y: l.ort.y }); else for (const [x, y] of a.plaetze) if (!s.feld.zu[s.feld.i(x, y)]) b.effekt('ziel', { x: x + 0.5, y: y + 0.5 }); }, i * 650);
    this.sage(l.text + satz, 5200);
  }
  /** Wählt einen Turm in der Leiste aus und blättert dorthin, damit man ihn gleich setzen kann. */
  zeigeTurm(k) { const b = $(`bau-${k}`); if (b?.dataset.blatt) this.blaettere(+b.dataset.blatt); if (this.art !== k) this.nimm(k); const d = this.app.daten.tuerme[k], fehlt = d.kosten - this.app.spiel.gold; this.sage(fehlt > 0 ? `${d.name}: Es fehlen noch ${Math.ceil(fehlt)} Gold` : `${d.name} gewählt. Tippe auf ein Feld am Weg`, 4000); }
  nimm(k) { const neu = this.art === k ? null : k; this.abwahl(); this.art = neu; }
  /** Vor Stufe IV fragt der Ausbau erst nach dem Meisterweg. */
  ausbauen(weg) {
    const s = this.app.spiel, t = this.wahl; if (!t) return; const preis = s.ausbauPreis(t); if (t.daten.held && !preis) { this.sage(s.heldenbau.sperre(t)); return; }
    if (weg === undefined && !s.wegwahl(t) && (angebote(s, t).length > 1 || t.sw || s.hoeher(t) || liedheld(s, t))) { this.pfeile.vorschau(t); return; } // Mehrere Wege: alle zeigen, keiner versteckt den anderen
    if (!preis && s.steine.verstaerkbar(t) && !s.kombis(t).some((k) => k.bereit) && !s.buende(t).length) { const p = s.steine.verstaerkPreis(t); if (s.steine.verstaerke(t)) this.sage(`${t.daten.name} verstärkt: Stufe VI +${t.plus}`); else this.sage(this.fehlt(p)); return; }
    if (!preis && (s.kombis(t).length || t.daten.kombi)) { this.auswahl.kombi(t); return; } if (s.wegwahl(t) && weg === undefined) { this.auswahl.meisterweg(t); return; }
    if (!preis) this.sage('Mehr geht hier nicht'); else if (s.gold < preis || s.holz < s.ausbauHolz(t)) this.sage(this.fehlt(preis, s.ausbauHolz(t)));
    else { s.ausbauen(t, weg); if (weg !== undefined) this.sage(`${t.daten.name}: ${t.daten.text}`); }
  }
  /** Kurz drücken baut eine Stufe aus, gedrückt halten immer weiter, solange Gold da ist. Vor dem Meisterweg hält es an. */
  haltbar(b) {
    let uhr = 0, zahl = 0; const halt = () => { clearTimeout(uhr); uhr = 0; }, weiter = () => { const s = this.app.spiel, t = this.wahl; if (!t || s.wegwahl(t) || !s.ausbauPreis(t) || !s.ausbauen(t)) { halt(); if (zahl) this.sage(`${t?.daten.name ?? 'Turm'} jetzt Stufe ${RANG[t?.stufe ?? 0]}`); return; } zahl++; uhr = setTimeout(weiter, 230); };
    b.onpointerdown = (e) => { zahl = 0; halt(); if (!e.button && this.wahl && !this.wahl.daten.held) uhr = setTimeout(weiter, 420); }; for (const art of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(art, halt); b.onclick = () => { if (!zahl) this.ausbauen(); zahl = 0; };
  }
  ausbauenAlle() { const s = this.app.spiel, t = this.wahl; if (!t) return; const n = s.ausbauenAlle(t); this.sage(n ? `${n} × ${t.daten.name} jetzt Stufe ${RANG[t.stufe]}` : this.fehlt(s.ausbauPreis(t), s.ausbauHolz(t))); }
  /** Sagt genau, was noch fehlt. */
  fehlt(gold, holz = 0) { const s = this.app.spiel, g = gold - s.gold, h = holz - s.holz; return `Es fehlen noch ${[g > 0 && `${g} Gold`, h > 0 && `${h} Holz`].filter(Boolean).join(' und ')}${h > 0 && g <= 0 ? '. Holz gibt es für jede geschaffte Welle' : ''}`; }
  /** Preis in Worten für Vorleseprogramme, mit dem Zustand. */
  preiswort(gold, holz = 0) { const s = this.app.spiel; return `${gold} Gold${holz ? ` und ${holz} Holz` : ''}${s.gold < gold || s.holz < holz ? ', reicht nicht' : ''}`; }
  /** Ausgebaute Türme verkauft erst der zweite Druck. */
  get fragtNach() { return !!this.wahl && this.sicher?.t === this.wahl && performance.now() - this.sicher.um < BEDENKZEIT; }
  verkaufen() {
    const t = this.wahl; if (!t) return;
    if (t.stufe && !t.neu && !this.fragtNach) { this.sicher = { t, um: performance.now() }; this.sage(`${t.daten.name} ${RANG[t.stufe]} verkaufen? Zum Bestätigen noch einmal drücken.`); return; }
    this.app.spiel.verkaufe(t); this.wahl = this.sicher = null;
  }
  naechsteZielwahl() { const v = this.wahl; if (v?.sw?.art === 'treu') { const n = naechstesVorbild(this.app.spiel, v); this.sage(n ? `Spiegelt jetzt: ${turmname(n)}` : 'Kein Turm daneben'); return; } if (this.wahl?.daten.held) { if (this.app.spiel.heldenbau.eigen(this.wahl.art)) this.auswahl.heldenbau(); else this.auswahl.ahnen(this.wahl.daten.held); return; } const k = Object.keys(ZIELWAHL); if (this.wahl?.daten.typ) this.wahl.ziel = k[(k.indexOf(this.wahl.ziel) + 1) % k.length]; }

  /** Ein Turmknopf lässt sich antippen oder aufs Feld ziehen. */
  ziehbar(b, k) {
    let von = null, zieht = false; const ort = (e) => ({ clientX: e.clientX, clientY: e.clientY - (e.pointerType === 'mouse' ? 0 : HUB) }), aufFeld = (e) => { const r = $('feld').getBoundingClientRect(), p = ort(e); return p.clientX > r.left && p.clientX < r.right && p.clientY > r.top && p.clientY < r.bottom; };
    b.onpointerdown = (e) => { if (e.button) return; von = [e.clientX, e.clientY]; zieht = false; try { b.setPointerCapture(e.pointerId); } catch { /* nicht nötig */ } };
    b.onpointermove = (e) => { if (!von || !this.app.laeuft) return; if (!zieht && Math.hypot(e.clientX - von[0], e.clientY - von[1]) > 12) { zieht = true; this.abwahl(); this.art = k; } if (zieht) { this.geist = aufFeld(e) ? this.app.bild.kachel(ort(e), this.app.spiel, true) : null; this.pruefe(); } };
    b.onpointerup = (e) => { const los = zieht; von = null; if (!los) return; if (aufFeld(e)) this.baueHier(this.app.bild.kachel(ort(e), this.app.spiel, true)); this.abwahl(); this.gezogen = performance.now(); };
    b.onpointercancel = () => { if (zieht) this.abwahl(); von = null; zieht = false; }; b.onclick = () => { if (performance.now() - (this.gezogen ?? -999) > 300) this.nimm(k); };
  }

  /** Feld: tippen, ziehen mit Vorschau, zwei Finger oder Mausrad zum Vergrößern. */
  maus() {
    const c = $('feld'), finger = new Map(), bild = () => this.app.bild; let mehrere = false;
    const ort = (e, f) => ({ clientX: e.clientX, clientY: e.clientY - (f?.weit && this.art && e.pointerType !== 'mouse' ? HUB : 0) }), kachel = (e, f) => bild().kachel(ort(e, f), this.app.spiel, !!this.art);
    const zielt = (e) => { if (!this.kraftziel.an) return false; const p = bild().feldpunkt(e, this.app.spiel); if (p) this.kraftziel.zeige(p); return true; };
    const zeige = (e, f) => { if (this.horn.an) { this.horn.bewege(e, f); return; } if (zielt(e) || !this.art) return; const k = kachel(e, f); if (k.x !== this.geist?.x || k.y !== this.geist?.y) { this.geist = k; this.pruefe(); } };
    const paar = () => { const [a, b] = [...finger.values()]; return { weite: Math.hypot(a.x - b.x, a.y - b.y), clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }; };
    c.oncontextmenu = (e) => e.preventDefault(); c.onwheel = (e) => { e.preventDefault(); bild().zoome?.(Math.exp(-e.deltaY * 0.0014), e); };
    // Meldet das Gerät das Ende einer Berührung nicht (Anruf, Benachrichtigung, App-Wechsel), darf der alte Finger das Feld nicht sperren.
    const vergissFinger = () => { finger.clear(); mehrere = false; this.vormerk = null; }; addEventListener('blur', vergissFinger); document.addEventListener('visibilitychange', vergissFinger);
    c.onpointerdown = (e) => { if (e.button === 2) return; if (e.isPrimary) { finger.clear(); mehrere = false; } finger.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, weit: false }); if (finger.size > 1) { mehrere = true; this.geist = this.probe = this.vormerk = null; } else zeige(e); try { c.setPointerCapture(e.pointerId); } catch { /* nicht nötig */ } };
    c.onpointermove = (e) => {
      const f = finger.get(e.pointerId), b = bild(); if (!f) { zeige(e); return; }
      if (finger.size === 2 && b.zoome) { const vor = paar(), boden = b.bodenpunkt(vor); f.x = e.clientX; f.y = e.clientY; const nach = paar(); b.zoome(nach.weite / Math.max(20, vor.weite), nach); b.folge(boden, nach); return; }
      const alt = { clientX: f.x, clientY: f.y }; f.x = e.clientX; f.y = e.clientY; f.weit ||= Math.hypot(f.x - f.x0, f.y - f.y0) > (e.pointerType === 'mouse' ? 12 : 18); if (mehrere) return;
      if (f.weit && b.vergroessert && !this.kraftziel.an && !(this.horn.an && this.horn.zieht()) && (!this.art || e.pointerType === 'mouse')) { b.folge(b.bodenpunkt(alt), e); return; } zeige(e, f);
    };
    c.onpointerleave = c.onpointercancel = (e) => { if (finger.delete(e.pointerId) && !finger.size) mehrere = false; if (!this.vormerk) this.geist = this.probe = null; };
    c.onpointerup = (e) => {
      if (e.button === 2) { if (this.horn.brichAb()) return; this.schicke(bild().kachel(e, this.app.spiel, true)); return; }
      const f = finger.get(e.pointerId); finger.delete(e.pointerId); if (mehrere) { if (!finger.size) mehrere = false; return; }
      if (this.horn.an && this.app.laeuft) { this.horn.tippe(e, f); return; }
      if (this.kraftziel.an && this.app.laeuft) { zielt(e); if (this.kraftziel.ort) this.kraftziel.nimm(this.kraftziel.ort); return; } // Finger auflegen, Vorschau schieben, loslassen
      const geschoben = f?.weit && (this.art ? e.pointerType === 'mouse' && bild().vergroessert : true); const finge = e.pointerType !== 'mouse' && !f?.weit, v = this.vormerk, k = finge && v && this.art && Math.hypot(e.clientX - v.px, e.clientY - v.py) < NAHTIPP ? { x: v.x, y: v.y } : kachel(e, f); if (finge && this.merkeVor(k, e)) return; if (!geschoben) { const p = this.pfeile.treffer(e, this.app.spiel.turmAuf(k.x, k.y)); if (p) this.pfeile.tippe(p); else this.tippe(k); } this.vormerk = null; if (e.pointerType !== 'mouse') this.geist = this.probe = null; else this.pruefe();
    };
  }

  /** Vorschau: Darf man hier bauen, und wie läuft danach der Weg? */
  pruefe() { const u = this.umzieht; this.probe = this.art && this.geist ? (u ? this.app.spiel.lehre.pruefeUmzug(u, this.geist.x, this.geist.y) : this.app.spiel.pruefeBau(this.art, this.geist.x, this.geist.y)) : null; if (this.probe?.ok && this.wechselt(this.probe.fluss) && this.app.einmal('wechsel')) this.sage('Der Weg nähme eine andere Strecke: Folge den gelben Pfeilen'); }
  /** Führt der neue Weg woanders entlang, obwohl er gleich lang bleibt? */
  wechselt(fluss, alt = this.app.spiel.feld.fluss) { const f = this.app.spiel.feld; if (fluss === alt) return false; if (f.routen) return f.aktiv.some((nr) => { const r = f.routen[nr]; if (Math.abs(f.routenlaenge(r, fluss) - f.routenlaenge(r, alt)) > 0.3) return false; const da = new Set(f.routenweg(r, alt).map(String)); return f.routenweg(r, fluss).filter((k) => !da.has(String(k))).length > 5; }); if (Math.abs(f.laenge(fluss) - f.laenge(alt)) > 0.3) return false; const vorher = new Set(f.weg(alt).map(String)); return f.weg(fluss).filter((k) => !vorher.has(String(k))).length > 5; }

  /** Mit dem Finger zeigt der erste Tipp nur die Vorschau, der zweite auf dasselbe Feld baut. */
  merkeVor({ x, y }, e) {
    const s = this.app.spiel, t = s.turmAuf(x, y), alt = this.vormerk; if (!this.app.laeuft || !this.art || (alt?.x === x && alt.y === y) || (t && !(t.art === 'barrikade' && this.art !== 'barrikade'))) return false;
    if (this.geheNaeher({ x, y })) return true; if (!this.bezahlbar(x, y)) return true; this.geist = this.vormerk = { x, y, px: e?.clientX, py: e?.clientY }; this.pruefe(); if (!this.probe?.ok) { this.sage(this.probe?.grund ?? 'Hier kannst du nicht bauen'); return true; }
    if (s.front) { const v = this.fronten.bausatz(); this.sage(`${v ? `${v}. ` : ''}${this.fronten.wegsatz(this.probe.fluss, s.feld.fluss)}Noch einmal tippen zum ${this.umzieht ? 'Umziehen' : 'Bauen'}`, 5000); return true; }
    const plus = s.feld.laenge(this.probe.fluss) - s.feld.laenge(); this.sage(`${plus > 0.3 ? `Weg ${plus.toFixed(1).replace('.', ',')} Felder länger. ` : ''}Noch einmal tippen zum ${this.umzieht ? 'Umziehen' : 'Bauen'}`); return true;
  }

  /** Auf großen Karten sind Kacheln in der Gesamtansicht zu klein zum Bauen. Der erste Tipp führt dann in die Gegend. */
  get zuklein() { const b = this.app.bild; return !!this.app.spiel.front && !b.vergroessert && (b.nahzoom ?? 1) > 1 && b.punkt(1, 5)[0] - b.punkt(0, 5)[0] < 24; }
  geheNaeher({ x, y }) { if (!this.zuklein) return false; this.vormerk = this.geist = this.probe = null; this.app.bild.naheran({ x, y }); this.sage(this.art ? 'Jetzt das Feld wählen' : 'Näher dran. „Ganzes Feld“ führt zurück', 2600); return true; }

  tippe({ x, y }) {
    const s = this.app.spiel, t = s.turmAuf(x, y);
    if (!this.app.laeuft) return; if ((this.art || t) && this.geheNaeher({ x, y })) return;
    this.trupp.offen = false; if (this.trupp.nimmPunkt({ x, y })) return;
    if (this.art && !(t && !(t.art === 'barrikade' && this.art !== 'barrikade'))) { if (this.bezahlbar(x, y)) this.baueHier({ x, y }); return; }
    const alt = this.wahl, feind = !t && !alt && this.feindBei(x, y); if (feind) { this.greifAn(feind); return; } const zweiter = !t && s.helden.find((h) => h !== s.held && Math.hypot(h.x - x - 0.5, h.y - y - 0.5) < 0.75); if (zweiter && !alt) { s.lenke(zweiter); return; }
    this.abwahl(); this.wahl = t && t !== alt ? t : null;
    if (!t && !alt) this.schicke({ x, y });
  }

  /** Der Gegner unter dem Finger, den mindestens ein gemeinter Held angreifen kann. */
  feindBei(x, y) { const s = this.app.spiel, l = this.trupp.gemeint.filter((h) => h.lebt); let bester = null, nah = 0.85; for (const g of s.gegner.aktiv) { const d = Math.hypot(g.x - x - 0.5, g.y - y - 0.5); if (d < nah && l.some((h) => h.erreicht(g))) { nah = d; bester = g; } } return bester; }
  greifAn(g) { let n = 0; for (const h of this.trupp.gemeint) if (h.befehl.greifAn(g)) n++; if (n) { this.app.bild.effekt('angriff', { x: g.x, y: g.y }); this.sage(`${this.trupp.wer()}: Angriff auf ${g.daten.name}`); } }
  /** Ein Wert oben führt dorthin, wo man ihn braucht. */
  zeigeVorrat(k) {
    const s = this.app.spiel, f = this.fenster; if (!this.app.laeuft || this.auswahl.offen || this.einstellungen.offen || this.vorbereitung.offen) return;
    if (s.held && k === 'traenke' && !f.offen) f.trinke(); else if (s.held && { splitter: 1, steine: 1, traenke: 1, gold: 1, holz: 1 }[k]) { if (k === 'holz') f.bank = 'forschung'; if (k === 'splitter') f.bank = 'veredeln'; f.zeige({ splitter: 'schmiede', steine: 'steine', traenke: 'laden', gold: 'laden', holz: 'schmiede' }[k]); }
    else if (!f.offen) this.sage(k === 'leben' ? `Die Stadt hat noch ${s.leben} von ${s.maxLeben} Leben` : k === 'welle' ? (s.endlos.an ? `Welle ${s.welle} im Endlosspiel` : `Welle ${s.welle} von ${s.letzte}`) : `${s.gold} Gold`);
  }

  /** Reicht es für den gewählten Bau nicht, wird er abgewählt. Sonst nähme das Feld weder Bau noch Laufbefehl an. */
  bezahlbar(x = -1, y = -1) {
    if (this.umzieht) return true;
    const s = this.app.spiel, preis = s.kosten(this.art, x, y), holz = s.bauHolz(this.art); if (s.gold >= preis && s.holz >= holz) return true;
    this.sage(this.fehlt(preis, holz)); this.abwahl(); return false;
  }

  baueHier({ x, y }) {
    if (this.umzieht) { const s = this.app.spiel, t = this.umzieht, r = s.lehre.zieheUm(t, x, y); if (!r.ok) { this.sage(r.grund); return; } this.letzter = null; this.abwahl(); this.sage(`${t.daten.name} ist umgezogen`); return; }
    const s = this.app.spiel, vorher = s.feld.laenge(), alt = s.feld.fluss, mauer = s.turmAuf(x, y)?.art === 'barrikade', holz = s.bauHolz(this.art), preis = s.kosten(this.art, x, y), r = s.baue(this.art, x, y); if (!r.ok) { this.sage(s.pruefeBau(this.art, x, y).ok && !s.vorbei ? this.fehlt(preis, holz) : r.grund); return; }
    this.letzter = { t: r.turm, mauer }; if (!r.turm.daten.held && (s.gold < s.kosten(this.art, -1, -1) || s.holz < holz)) this.abwahl(); if (r.turm.daten.held) { this.art = this.geist = this.probe = this.vormerk = null; this.sage(['dornenspalier', 'grabanker', 'wurzelherz'].includes(r.turm.art) && !s.heldenbau.von(r.turm).wegstueck() ? `${r.turm.daten.name} reicht hier nicht bis zum Weg. Nimm ihn zurück und stelle ihn näher heran.` : `${r.turm.daten.name} steht.${s.heldenbau.eigen(r.turm.art) ? ' Mit dem Start der Welle ist die Wahl fest.' : ''}`); return; } const plus = s.feld.laenge() - vorher, je = s.front ? this.fronten.wegsatz(s.feld.fluss, alt) : ''; if (je) this.sage(je.slice(0, -2)); else if (!s.front && plus > 0.3) this.sage(`Weg ${plus.toFixed(1).replace('.', ',')} Felder länger`); else if (this.wechselt(s.feld.fluss, alt)) this.sage('Der Weg nimmt jetzt eine andere Strecke');
  }

  /** Letzten Bau zurücknehmen, solange er noch voll erstattet wird. */
  get darfZurueck() { const l = this.letzter; return !!l && l.t.neu && l.t.stufe === (l.t.fertig ? 1 : l.t.daten.kombi ? this.app.daten.tuerme.stufen.vollAb : 0) && this.app.spiel.tuerme.includes(l.t); }
  nimmZurueck() { if (!this.darfZurueck) return; const s = this.app.spiel, { t, mauer } = this.letzter; this.abwahl(); s.verkaufe(t); if (mauer && !s.turmAuf(t.kx, t.ky)) s.baue('barrikade', t.kx, t.ky); this.letzter = null; this.sage('Zurückgenommen'); }

  /** Schickt den Helden los. */
  schicke({ x, y }) {
    const h = this.app.spiel.held; if (!this.app.laeuft) return;
    const alle = this.trupp.gemeint; if (!h) this.sage('Wähle zuerst einen Turm'); else if (alle.every((q) => !q.lebt)) this.sage(`${h.daten.name} kehrt in ${Math.ceil(h.tot)} s zurück`); else if (alle.filter((q, n) => { const p = n ? this.app.spiel.freiNeben({ x: x + 0.5, y: y + 0.5 }, alle.length > 3 ? n - 1 : 0) : { x, y }; return q.geheZu(Math.floor(p.x), Math.floor(p.y)); }).length) this.app.bild.effekt('ziel', { x: x + 0.5, y: y + 0.5 }); if (this.app.spiel.front && h?.lebt && h.weg.length) this.sage(`${h.daten.name} ist in ${Math.ceil(h.weg.reduce((n, p, i, l) => n + Math.hypot(p.x - (l[i - 1]?.x ?? h.x), p.y - (l[i - 1]?.y ?? h.y)), 0) / h.lauf)} s dort`);
  }

  /** Rückt den Helden ins Bild und lässt seinen Ring aufleuchten. */
  /** Zwischen dem ganzen Feld und der nahen Ansicht wechseln. Die nahe Ansicht folgt dem Helden. */
  wechsleBlick() { const b = this.app.bild, h = this.app.spiel.held; if (b.vergroessert) { this.altblick = { ...b.sicht, karte: b.kartenname }; b.ganzesFeld(); } else if (this.app.spiel.front && this.altblick?.karte === b.kartenname && b.sicht) { const { karte, ...q } = this.altblick; Object.assign(b.sicht, q); b.stelleKamera(); } else b.naheran?.(h?.lebt ? { x: h.x - 0.5, y: h.y - 0.5 } : undefined); }
  zeigeBlick() { const b = this.app.bild, g = $('ganz'), text = b.vergroessert ? 'Ganzes Feld' : 'Näher ran', masse = `${b.masse}${b.kartenname}`; if (this.blickmasse !== masse) { this.blickmasse = masse; this.nahbar = (b.nahzoom ?? 1) > 1; } g.hidden = !b.vergroessert && !this.nahbar; if (g.textContent !== text) g.textContent = text; }
  zeigeHeld() { const h = this.app.spiel.held; if (!h?.lebt) return; if (this.app.bild.vergroessert) this.app.bild.blickeAuf(h.x - 0.5, h.y - 0.5); this.app.bild.effekt('ziel', { x: h.x, y: h.y }); }

  taste(e) {
    if (e.key === 'F8' && !e.repeat && this.app.kleinbild?.kann) { e.preventDefault(); if (this.app.kleinbild.offen) this.app.kleinbild.schliesse(); else if (this.app.laeuft && !this.haelt) this.app.macheKlein(); return; } if (this.app.kleinbild?.offen) return;
    if (e.target?.tagName === 'TEXTAREA') return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); this.nimmZurueck(); return; }
    if (this.haelt && e.key === 'Escape') { this.zurueck(); return; } if (this.auswahl.offen || (this.haelt && !this.fenster.offen)) return;
    if (!this.app.laeuft || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase(), art = /^\d$/.test(k) && this.arten[(+k + 9) % 10 + this.blatt * SEITE], f = this.fenster, h = this.app.spiel.held;
    if (k === ' ' || k === 'tab') e.preventDefault();
    if (h && k === 'h') { if (f.offen) f.schliesse(); else f.zeige(f.seite); return; }
    if (f.offen) return;
    if (e.shiftKey && k === 'u') { this.pfeile.liste(); return; } if (e.shiftKey && k === 'w') { this.stube.zeige(); return; } if (e.shiftKey && k === 'e') { this.ausblick.zeige(); return; } if (/^f[1-4]$/.test(k)) { const z = this.app.spiel.helden[+k[1] - 1]; if (z) { e.preventDefault(); this.trupp.waehle(+k[1] - 1); } return; }
    if (this.horn.taste(e) || this.wacht.taste(e)) return; if (k === 'escape' && this.kraftziel.lass()) { this.sage('Abgebrochen, die Kraft bleibt bereit'); return; }
    if (h && e.shiftKey && /^Digit[1-9]$/.test(e.code)) { e.preventDefault(); f.kraft(+e.code[5] - 1); return; }
    if (h && 'qwerdjk'.includes(k)) { f.taste('qwerdjk'.indexOf(k)); return; } if (k === 'v') { this.blaettere(); return; } if (h && k === 'f') { f.trinke(); return; } if (h && k === 'g') { f.sammle(); return; } if (k === 'o') { f.zeigeTalente(); return; } if (h && k === 'i') { this.schnell.wechsle(); return; } if (h && k === 'b') { this.auswahl.heldenbau(); return; }
    if (art) this.nimm(art); else if (k === 'u') this.ausbauen(); else if (k === 's' || (k === 'x' && this.wahl) || k === 'delete') this.verkaufen(); else if (k === 'z') this.naechsteZielwahl();
    else if (k === 'n') $('los').click(); else if (k === 'p' || k === ' ') $('pause').click(); else if (k === 't') $('tempo').click(); else if (k === 'tab') this.zeigeHeld(); else if (k === 'x') this.fenster.wechsleHeld(); else if (k === 'm') this.menue(); else if (k === '0') this.wechsleBlick(); else if (k === 'y') this.trupp.gib('jagen'); else if (k === 'c') this.trupp.gib('halten'); else if (k === 'l') this.trupp.gib('streife'); else if (k === 'escape') { this.schnell.schliesse(); this.trupp.schliesse(); this.abwahl(); }
  }

  /** Höchstens zwei Warnzeichen für die nächste Welle, das Dringendste zuerst. */
  warnungen(w) {
    const e = w.map((g) => this.app.daten.gegner[g.art]), l = [[(q) => q.leben, 'Boss', 'schaedel', '#ff8a6a'], [(q) => q.flug, 'Flieger', 'pfeile', '#9ad8ff'], [(q) => q.unsichtbar, 'Tarnung', 'auge', '#d0a0ff'], [(q) => q.immun, 'Magie prallt ab', 'kristall', '#c0c8d8'], [(q) => q.schildAlle, 'Schild', 'schild', '#8ab8ff'], [(q) => q.untot, 'Steht wieder auf', 'maske', '#e8e4d0'], [(q) => q.kann?.art === 'trommel', 'Treibt an', 'stiefel:blitz', '#ffcf7a'], [(q) => q.kann?.art === 'harz', 'Heilspur', 'tropfen', '#ffb03a'], [(q) => q.kann?.art === 'platten', 'Platten', 'schild', '#e0954a'], [(q) => q.kann?.art === 'glut', 'Glut', 'flamme', '#ff8a3a']];
    return l.filter(([f]) => e.some(f)).slice(0, 2).map(([, name, z, farbe]) => `<i class="warnz">${zeichen(z, farbe)}${name}</i>`).join('');
  }

  /** Wie hoch eine Meldung gerade ist, damit die nächste darunter Platz findet. Erst im nächsten Bild gelesen, vorher müsste der Browser dafür alles neu ausmessen. */
  merkeHoehe(name, el) {
    if (!this.hoehen) { this.hoehen = new Map(); requestAnimationFrame(() => { const l = [...this.hoehen].map(([n, e]) => [n, `${e.offsetHeight + 6}px`]); this.hoehen = null; for (const [n, h] of l) $('buehne').style.setProperty(n, h); }); } this.hoehen.set(name, el);
  }
  sage(text, dauer = 2600) { const h = $('hinweis'); h.textContent = text; h.classList.add('an'); this.merkeHoehe('--hinweis', h); clearTimeout(this.uhr); this.uhr = setTimeout(() => h.classList.remove('an'), dauer); }
  /** Wichtige Meldung groß oben im Bild, damit sie auch ohne Ton ankommt. */
  warne(text, rot = false, ort = null, bild = '') { const w = $('warnung'); const springt = !!ort && !!this.app.bild.vergroessert; w.classList.toggle('springt', springt); w.textContent = text; if (bild) w.insertAdjacentHTML('afterbegin', bild); w.classList.toggle('mitbild', !!bild); if (springt) { const k = document.createElement('button'); k.textContent = 'Zeigen'; k.onclick = () => this.app.bild.blickeAuf?.(ort.x - 0.5, ort.y - 0.5); w.append(k); } w.classList.toggle('rot', rot); w.classList.remove('an'); if (rot) $('buehne').classList.remove('leck');
    // Zwei Bilder später wieder an, dann beginnt die Bewegung von vorn, ohne dass der Browser mitten im Spiel alles ausrechnen muss.
    const nr = this.wnr = (this.wnr ?? 0) + 1; requestAnimationFrame(() => requestAnimationFrame(() => { if (nr !== this.wnr) return; w.classList.add('an'); if (rot) $('buehne').classList.add('leck'); })); this.merkeHoehe('--warnung', w); clearTimeout(this.wuhr); this.wuhr = setTimeout(() => { w.classList.remove('an'); $('buehne').classList.remove('leck'); }, 2400); }
  /** Fenster mit Überschrift, Text und Knöpfen [Beschriftung, Funktion]. */
  /** Stand als Text kopieren oder einsetzen, für den Wechsel zwischen Link, Handy-App und PC. */
  /** Handy und PC verbinden: Repo und Schlüssel eintragen, geprüft wird sofort. */
  geraete(danach, meldung = '') {
    const a = this.app, z = a.zugang(); if (z) { this.karte('Verbundene Geräte', `Spielstände, Rangliste und Bestmarken gleichen sich von selbst ab, nach jeder Welle und beim Verlassen.${a.abgleich?.fehler ? ` Zuletzt ging es nicht: ${a.abgleich.fehler.message}` : ''}`, [['Jetzt abgleichen', async () => { await a.gleiche(); this.geraete(danach); }], ['Dieses Gerät trennen', () => { a.trenneAbgleich(); danach(); }], ['Zurück', danach]]); return; }
    const k = document.createElement('div'); k.id = 'mtext'; k.className = 'zugang'; k.innerHTML = '<label>Privates GitHub-Repo<input id="zrepo" autocapitalize="off" autocomplete="off" spellcheck="false"></label><label>Schlüssel<input id="zschl" type="password" autocomplete="off" spellcheck="false"></label>'; const repo = this.zugangRepo ?? (window.__konto ? `${window.__konto}/labyrinthwacht-staende` : '');
    this.karte('Handy und PC verbinden', meldung || 'Trage auf beiden Geräten dasselbe Repo und deinen Schlüssel ein. Der Schlüssel bleibt auf dem Gerät.', [['Verbinden', async () => { const w = { repo: k.querySelector('#zrepo').value.trim(), schluessel: k.querySelector('#zschl').value.trim() }; this.zugangRepo = w.repo; if (!w.schluessel) { this.geraete(danach, 'Der Schlüssel fehlt noch.'); return; } this.karte('Einen Moment …', 'Ich prüfe die Verbindung.', []); try { await a.verbinde(w); this.geraete(danach); } catch (e) { if (a.zugang()) a.trenneAbgleich(); this.geraete(danach, e.message); } }], ['Zurück', danach]]);
    $('kp').after(k); k.querySelector('#zrepo').value = repo;
  }

  mitnahme(danach) {
    const f = document.createElement('textarea'); f.id = 'mtext'; f.spellcheck = false; f.placeholder = 'Kopierten Text hier einfügen'; f.setAttribute('aria-label', 'Spielstand als Text');
    const zeige = (text) => {
      this.karte('Spielstand mitnehmen', text, [
        ['Kopieren', async () => { let gut = false; try { f.value = await packe(localStorage); zeige('Einen Moment …'); try { await navigator.clipboard.writeText(f.value); gut = true; } catch { f.select(); gut = document.execCommand('copy'); } } catch { /* unten steht, was zu tun ist */ } zeige(gut ? 'Kopiert. Öffne das Spiel auf dem anderen Gerät, geh dort auf „Spielstand mitnehmen“ und füge den Text ein.' : 'Kopieren ging nicht von allein. Markiere den Text im Feld und kopiere ihn selbst.'); }],
        ['Text einsetzen', async () => { try { const o = await lies(f.value, this.app.daten); this.karte('Wirklich einsetzen?', 'Alle Stände auf diesem Gerät werden durch die eingefügten ersetzt.', [['Ja, einsetzen', () => { this.app.laeuft = false; try { setzeEin(localStorage, o); location.reload(); } catch { zeige('Auf diesem Gerät ist kein Platz zum Speichern. Es bleibt alles beim Alten.'); } }], ['Abbrechen', () => zeige(anfang)]]); } catch (e) { zeige(e.message); } }],
        ['Zurück', danach],
      ]); $('kknoepfe').before(f);
    }, anfang = 'Kopiere deine Stände hier und füge sie auf dem anderen Gerät ein. Bestmarken und Einstellungen kommen mit.';
    zeige(anfang);
  }

  /** Einen Schritt zurück, siehe zurueck.js. Die Android-App ruft das bei ihrer Zurück-Geste auf. */
  zurueck() { return this.schritt.gehe(); }

  /** `zurueck`: was „Zurück“ tut. Ohne Angabe gilt der Knopf „Zurück“ oder „Abbrechen“. */
  karte(titel, text, knoepfe, zurueck = knoepfe.find(([k]) => k === 'Zurück' || k === 'Abbrechen')?.[1]) {
    $('mtext')?.remove(); this.kartezurueck = zurueck; $('karte').classList.toggle('mitzurueck', !!zurueck);
    $('kt').textContent = titel; $('kp').textContent = text; $('kknoepfe').replaceChildren(...knoepfe.map(([name, tue, bild], i) => { const b = document.createElement('button'); b.textContent = name; if (name === 'Zurück') b.className = 'rueck'; if (bild) { b.innerHTML = bild; b.classList.add('mitbild'); } b.id = `kb${i || ''}`; b.onclick = () => { $('karte').classList.remove('an'); tue(); }; return b; })); $('karte').classList.add('an');
  }

  /** Schreibt nur, was sich geändert hat. */
  setze(id, html) { const e = $(id); if (e._alt !== html) { e._alt = html; e.innerHTML = html; } }

  aktualisiere() {
    const { spiel: s, daten: d } = this.app; this.anleitung.pruefe(); this.uebersicht.male();
    this.setze('leben', `${s.leben}`); this.setze('gold', s.gold < 1e5 ? `${s.gold}` : `${Math.floor(s.gold / 1000)}k`); this.setze('holz', `${s.holz}`); this.setze('welle', s.endlos.an ? `${s.welle}` : `${s.welle}/${s.letzte}`);
    const kurz = (n) => (n < 1e4 ? `${n}` : `${Math.floor(n / 1000)}k`); this.setze('splitter', kurz(s.held?.splitter ?? 0)); this.setze('steine', `${s.steine.zahl}`); this.setze('traenke', `${s.held?.traenke ?? 0}`); this.trupp.aktualisiere();
    $('buehne').classList.toggle('pause', this.app.pause); $('zurueck').hidden = !this.darfZurueck; this.zeigeBlick();
    this.setze('pause', this.app.pause ? BILD.weiter : BILD.pause); $('pause').ariaLabel = this.app.pause ? 'Weiter' : 'Pause';
    for (const k of this.arten) { const b = $(`bau-${k}`); b.classList.toggle('an', this.art === k); b.classList.toggle('zu', !s.darfBauen(k)); b.classList.toggle('arm', s.gold < s.grundpreis(k) || s.holz < (d.tuerme[k].holz ?? 0)); b.ariaPressed = this.art === k; const e = b.lastElementChild.firstChild, p = `${s.grundpreis(k)}`; if (e.data !== p) e.data = p; const wort = `${d.tuerme[k].name}, ${s.darfBauen(k) ? this.preiswort(s.grundpreis(k), d.tuerme[k].holz) : 'in diesem Auftrag nicht erlaubt'}`; if (b._l !== wort) { b._l = wort; b.ariaLabel = wort; } }
    const an = s.endlos.angebot; $('wagnis').hidden = !an || !this.app.laeuft; if (an) { this.setze('wagnis', `${zeichen(an.gesetz.zeichen, an.gesetz.farbe)}<span>Wagnis: ${an.gesetz.name}<small>${s.endlos.gewagt ? 'angenommen' : `+${an.gold} Gold, +${an.splitter} Splitter${an.preis ? `, ${WAGNISPREIS[an.preis]}` : ''}`}</small></span>`); $('wagnis').classList.toggle('an', s.endlos.gewagt); $('wagnis').ariaPressed = s.endlos.gewagt; }
    const ruhig = this.app.laeuft && s.zustand === 'bauen' && !this.wahl && !this.art && !this.trupp.offen && !this.schnell.offen; if (s.zustand === 'welle' && s.plan.length) this.rat.leere(); $('vorschlag').classList.toggle('leise', !ruhig);
    if (s.endlos.auswahl && this.app.laeuft && s.zustand === 'bauen' && !this.haelt) this.segen();
    this.fenster.aktualisiere((id, html) => this.setze(id, html)); this.schnell.aktualisiere(); this.wacht.aktualisiere(); this.horn.aktualisiere(); this.fronten.aktualisiere(); this.pfeile.aktualisiere(); const bauzeit = s.zustand === 'bauen' && this.app.laeuft, st = s.endlos.an && bauzeit, au = bauzeit && !s.uebung && (s.endlos.an || s.welle > 0); if ($('stube').hidden === st) $('stube').hidden = !st; if ($('ausblick').hidden === au) $('ausblick').hidden = !au; if (st) this.setze('stube', `${zeichen('waage', '#ffd24a')}<span>Tauschen</span>`); if (au) this.setze('ausblick', `${zeichen('spaehblick', '#9ad8ff')}<span>Ausblick</span>`);
    const t = this.wahl, a = this.art && s.bauDaten(this.art), holz = (n) => (n ? ` <span class="holz">${n}${zeichen('holz', '#d99a55')}</span>` : ''), kl = $('leiste').classList; kl.toggle('turm', !!t); kl.toggle('baut', !!a);
    const knapp = a && !a.held && !this.umzieht && (s.gold < s.grundpreis(this.art) || s.holz < s.bauHolz(this.art)) ? `<span class="mangel">${this.fehlt(s.grundpreis(this.art), s.bauHolz(this.art))}.</span> ` : ''; if (a) this.setze('btext', this.umzieht ? `<b>${a.name} zieht um</b>${this.geist && !this.probe?.ok && this.probe?.grund || 'Wähle den neuen Platz. Auf einer Barrikade tauschen beide.'}` : a.held ? `<b>${a.name} ${preisText(s.kosten(this.art), s.bauHolz(this.art))}</b>${bautext(a, a.text)}` : `<b>${a.name} <span class="preis">${s.grundpreis(this.art)}</span>${holz(s.bauHolz(this.art))}</b>${knapp}${(s.front && this.geist && (this.probe?.ok ? this.fronten.bausatz() : this.probe?.grund)) || a.text}`);
    if (t && this.waehlt && d.tuerme.wege[t.art]) for (const i of [0, 1]) { const w = d.tuerme.wege[t.art][i]; this.setze(`weg${i}`, `<b>${zeichen(w.zeichen, w.farbe)}${w.name}</b><span>${w.text}</span>`); }
    if (t) {
      const preis = s.ausbauPreis(t), kampf = t.daten.typ, bau = !!t.daten.held, stufen = t.art !== 'barrikade', kombis = preis || bau ? [] : t.daten.kombi ? s.buende(t) : s.kombis(t), kombi = kombis.find((k) => k.bereit) ?? kombis[0], bretter = s.ausbauHolz(t), mehr = kombi?.bereit ? 0 : s.steine.verstaerkPreis(t), kraft = t.stufe >= d.tuerme.stufen.vollAb && !bau ? d.edelsteine.meisterkraft[t.art] : null, fach = s.steine.plaetze(t);
      $('turm').classList.toggle('mitstein', fach > 0); $('tstein').hidden = !fach; if (fach) this.setze('tstein', `Steine<br><span class="fach">${Array.from({ length: fach }, (_, i) => steinbild(d, t.steine[i])).join('')}</span>`);
      const lage = [t.spez !== null && t.spez !== undefined ? d.tuerme.spezial.bauwerke[t.art].wege[t.spez].name : '', status(s, t), verstaerker(s, t), s.front && this.fronten.bausatz()].filter(Boolean).join('<br>'); this.setze('tinfo', `<b>${t.daten.name}${stufen ? ` ${RANG[t.stufe]}` : ''}${t.plus ? ` +${t.plus}` : ''}</b>${bau ? bautext(t.daten, t.daten.text, t.stufe) : kampf ? `${d.kampf.angriff[kampf]}, ${Math.round(s.turmSchaden(t))} Schaden${t.daten.typ && !t.daten.zieht && !t.daten.wachen && sonderText(t) ? `<br>${sonderText(t)}` : sonderText(t)}${t.daten.typ && t.daten.aura ? `<br>Türme im Umkreis: +${Math.round(t.daten.aura.schaden[t.stufe] * 100)} % Schaden, +${Math.round(t.daten.aura.tempo[t.stufe] * 100)} % Tempo` : ''}` : sonderText(t) ? sonderText(t) : t.daten.aura ? `+${Math.round(t.daten.aura.schaden[t.stufe] * 100)} % Schaden, +${Math.round(t.daten.aura.tempo[t.stufe] * 100)} % Tempo für ${s.tuerme.filter((q) => q.daten.typ && Math.hypot(q.x - t.x, q.y - t.y) <= s.reichweite(t)).length} Türme` : 'Nur Mauer'}${lage ? `<br><small class="lage">${lage}</small>` : ''}${kampf && !bau && t.wellen ? `<br><small>Erfahrung: +${Math.round((s.erfahrung(t) - 1) * 100)} % Schaden</small>` : ''}${bau && s.heldenbau.regeln.gabentakt[t.stufe] ? `<br><small class="kraft">${t.daten.gabe.name}, alle ${s.heldenbau.regeln.gabentakt[t.stufe]} s</small>` : ''}${kraft ? `<br><small class="kraft">${kraft.name}, alle ${kraft.alle} s</small>` : ''}${t.zuletzt !== undefined && (kampf || bau) ? `<br><small>Letzte Welle: ${Math.round(t.zuletzt).toLocaleString('de-DE')} Schaden</small>` : ''}`);
      this.setze('tziel', bau && !s.heldenbau.eigen(t.art) ? 'Ahnenbau<br><span class="preis">ansehen</span>' : bau ? `Wirkung<br><span class="preis">${s.heldenbau.heldNah ? 'Held ist nah' : 'Held fehlt'}</span>` : kampf ? `Ziel<br><span class="preis">${ZIELWAHL[t.ziel].name}</span>` : t.sw?.art === 'treu' ? 'Vorbild<br><span class="preis">wechseln</span>' : 'Kein Ziel'); $('tziel').disabled = !kampf && !bau && t.sw?.art !== 'treu';
      this.setze('tausbau', preis ? `${bau ? `Rang ${BAURANG[t.stufe + 1]}` : s.wegwahl(t) ? 'Meisterweg' : 'Ausbau'}<br><span class="preis">${preis}</span>${holz(bretter)}` : bau ? s.heldenbau.sperre(t) : kombi && !mehr ? `Kombi<br>${kombi.bereit ? `<span class="preis">${kombi.daten.kosten}</span>${holz(kombi.daten.holz)}` : '<small>ansehen</small>'}` : mehr ? `Stärken<br><span class="preis">${mehr}</span>` : stufen ? 'Höchste Stufe' : 'Kein Ausbau'); const wegeda = bau || s.wegwahl(t) ? 0 : angebote(s, t).length; const hoch = bau ? null : s.hoeher(t), oben = !!(hoch || t.sw); if (oben) this.setze('tausbau', hoch ? `Stufe ${ROEM[hoch.stufe]}<br><small>${hoch.sperre ?? (wegeda > 1 ? `${wegeda} Wege` : 'ansehen')}</small>` : 'Aufgabe<br><small>ansehen</small>'); else if (wegeda > 1) this.setze('tausbau', `Ausbau<br><small>${wegeda} Wege</small>`); $('tausbau').disabled = !preis && !kombi && !mehr && !oben && !t.daten.kombi; if (t.daten.kombi && !preis && !kombi && !mehr && !oben) this.setze('tausbau', 'Stärker<br><small>ansehen</small>'); $('tausbau').classList.toggle('lockt', !!kombi?.bereit); $('tausbau').classList.toggle('arm', (!!preis && (s.gold < preis || s.holz < bretter)) || (!preis && mehr > s.gold && wegeda < 2)); if (wegeda > 1 || oben) $('tausbau').classList.toggle('arm', !angebote(s, t).some((q) => q.geht));
      const gl = s.gleiche(t), n = Math.max(1, gl.geht); $('tgleich').hidden = gl.liste.length < 2; $('turm').classList.toggle('mitgleich', gl.liste.length > 1); if (gl.liste.length > 1) { this.setze('tgleich', `${gl.geht >= gl.liste.length || !gl.geht ? `Alle ${gl.liste.length}` : `${n} von ${gl.liste.length}`}<br><span class="preis">${gl.preis * (gl.geht || gl.liste.length)}</span>${holz(gl.holz * (gl.geht || gl.liste.length))}`); $('tgleich').classList.toggle('arm', !gl.geht); }
      const geht = !!s.lehre.n('umzug') && !s.lehre.umzugHindernis(t); if ($('tumzug').hidden === geht) $('tumzug').hidden = !geht;
      this.setze('tverkauf', `${t.neu ? 'Zurück' : this.fragtNach ? 'Wirklich?' : 'Verkauf'}<br><span class="preis">+${s.verkaufswert(t)}</span>`);
    }
    const w = s.endlos.zug(s.welle + 1), los = $('los'); los.disabled = !s.darfStarten;
    if (s.plan.length) this.setze('los', `Welle ${s.welle} rückt an`);
    else if (!w) this.setze('los', 'Letzte Welle läuft');
    else {
      const zeichenListe = this.app.warnzeichen ? this.warnungen(w) : ''; const rest = s.countdown !== null ? ` (${Math.ceil(s.countdown)} s)` : '';
      this.setze('los', `Welle ${s.welle + 1} ${s.zustand === 'welle' ? 'früh rufen' : 'starten'}${rest}${s.endlos.gesetz(s.welle + 1) ? `<i class="warnz">${zeichen(s.endlos.gesetz(s.welle + 1).zeichen, s.endlos.gesetz(s.welle + 1).farbe)}${s.endlos.gesetz(s.welle + 1).name}</i>` : zeichenListe}<small>${w.map((g) => { const e = d.gegner[g.art]; return w.length > 1 ? `${g.anzahl > 1 ? `${g.anzahl} ` : ''}${nenne(e, g.anzahl)}` : `${g.anzahl} ${nenne(e, g.anzahl)}: ${e.eigenschaft}, Rüstung ${d.kampf.ruestung[e.ruestung].toLowerCase()}${e.wert ? ` ${e.wert}` : ''}`; }).join(' und ')}</small>`);
    }
  }
}
