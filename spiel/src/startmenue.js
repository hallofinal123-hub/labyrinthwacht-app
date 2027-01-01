// Startmenü: Nichts läuft los, bevor man hier wählt. Dahinter steht der zuletzt gespielte Held am Lagerfeuer. Zeigt auch die Version und in den Apps, ob es eine neuere gibt.
import { wahlkarte } from './grenzland.js';
import { VERSION } from './version.js';
import { ANZAHL, wannText } from './plaetze.js';
import { zeichen } from './zeichen.js';
import { AUFTRAEGE, zeigeAuftrag } from './auftrag.js';
import { zeigeWeitergeben } from './weitergeben.js';
const $ = (id) => document.getElementById(id);

export class Startmenue {
  constructor(app, ui) { this.app = app; this.ui = ui; this.neuerung = null; this.baue(); }
  get offen() { return $('haupt').classList.contains('an'); }
  /** Gibt es ein angefangenes Spiel? */
  get kann() { const s = this.app.spiel; return !s.uebung && !s.vorbei && !!s.held && (s.welle > 0 || s.tuerme.length > 0); }
  neuesSpiel() { this.schliesse(); this.ui.vorbereitung.zeige(true, null); }
  zurueck() { const h = this.her; if (!h) return false; this.her = null; this.schliesse(); h.tue(); return true; }
  schliesse() { $('haupt').classList.remove('an'); }

  baue() {
    const { ui, app } = this, k = (id, bild, farbe, text) => `<button id="${id}" class="mklein">${zeichen(bild, farbe)}<span>${text}</span></button>`;
    $('haupt').innerHTML = `<h1 class="mlogo"><svg aria-hidden="true"><use href="#wappen"/></svg><b>Labyrinthwacht</b></h1><div class="mfenster" id="msfenster"></div><div class="mtafel">
      <button id="msweiter" class="mhaupt"><canvas width="128" height="128"></canvas><span><b></b><small></small><i class="mbalken"><u></u></i></span><svg class="mlos" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg></button>
      <div class="mzwei"><button id="msneu" class="mneben"><span><b>Neues Spiel</b><small>Held, Karte und Schwierigkeit wählen</small></span></button><button id="msgleich" class="mneben"><span><b>Noch einmal wie zuletzt</b><small></small></span></button></div>
      <nav class="mreihe">${k('msplaetze', 'schatz', '#d9a05a', 'Spielstände')}${k('msrang', 'krone', '#ffd24a', 'Rangliste')}${k('msbuch', 'buch', '#9fc4ff', 'Turmbuch')}${k('msgegner', 'schaedel', '#ff9a8a', 'Gegnerbuch')}${k('msauftrag', 'schild', '#a8e0c0', 'Auftrag')}${k('msregler', 'zahnrad', '#c8d4e0', 'Einstellungen')}</nav>
      <p id="msabgleich" role="status" hidden></p><div id="msneuerung" role="status" hidden><span></span><button></button></div><div class="munten"><button id="msteilen" class="mklein mbreit">${zeichen('teilen', '#e6d9b8')}<span>App weitergeben</span></button><button id="msteaser" class="mklein mbreit"><svg class="z" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM10 9v6l5-3z" fill="#e6d9b8" fill-rule="evenodd"/></svg><span>Teaser ansehen</span></button><p class="mversion">${VERSION}</p></div></div>`;
    const heim = () => this.zeige();
    $('msweiter').onclick = () => { if (!this.kann) { this.neuesSpiel(); return; } this.her = null; this.schliesse(); app.laeuft = true; }; $('msneu').onclick = () => this.neuesSpiel();
    $('msgleich').onclick = () => { Object.assign(app.auswahl, this.zuletzt); this.schliesse(); app.neu(); };
    $('msplaetze').onclick = () => { this.schliesse(); ui.plaetze.zeige(); }; $('msrang').onclick = () => { this.schliesse(); ui.rang.zeige(heim); };
    $('msbuch').onclick = () => { this.schliesse(); ui.auswahl.buch(); ui.auswahl.her = heim; }; $('msgegner').onclick = () => { this.schliesse(); ui.gegnerbuch.zeige('ghul', heim); }; $('msregler').onclick = () => { this.schliesse(); ui.einstellungen.danach = heim; ui.einstellungen.zeige(); };
    $('msteaser').onclick = () => window.__vorspann?.zeige(); $('msteaser').hidden = !window.__vorspann;
    $('msauftrag').onclick = () => { this.schliesse(); const l = Object.entries(AUFTRAEGE), wahl = () => ui.karte('Welcher Auftrag?', 'Kleine Partien mit festen Bedingungen. Dein Spielstand wartet so lange.', [...l.map(([id, a]) => [a.name, () => zeigeAuftrag(app, ui, id, wahl), `<span>${a.name}<small>${a.text}</small></span>`]), ['Zurück', heim]]); wahl(); }; $('msteilen').onclick = () => { this.schliesse(); zeigeWeitergeben(ui, heim); }; $('msneuerung').lastChild.onclick = () => this.neuerung?.tue?.();
  }
  zeige(tue = null) {
    if (this.app.spiel.uebung) { this.app.beendeUebung(); tue = null; }
    const { app: a, ui } = this, s = a.spiel, d = a.daten, kann = this.kann; if (tue) this.her = { tue, spiel: s }; if (this.her && (this.her.spiel !== s || !kann)) this.her = null;
    a.laeuft = false; this.schliesse(); let w = null; try { w = JSON.parse(localStorage.getItem('labyrinth-auswahl')); } catch { /* dann gibt es kein „wie zuletzt“ */ }
    this.zuletzt = w && d.helden.helden[w.held] && d.karten[wahlkarte(w)] && d.wellen.grade[w.grad] ? w : null;
    const b = $('msweiter'), held = kann ? s.held.id : d.helden.helden[a.auswahl.held] ? a.auswahl.held : 'krieger', [titel, klein] = [b.querySelector('b'), b.querySelector('small')];
    titel.textContent = kann ? 'Weiterspielen' : 'Neues Spiel'; klein.textContent = kann ? `${s.held.daten.name}, Stufe ${s.held.stufe}\n${d.karte.name}, ${d.wellen.grade[d.grad].name}\n${s.zustand === 'welle' ? `Mitten in Welle ${s.welle}` : s.welle ? `Welle ${s.welle} von ${s.endlos?.an ? 'endlos vielen' : s.letzte} geschafft` : 'Aufbau begonnen'}` : 'Held, Karte und Schwierigkeit wählen';
    b.querySelector('.mbalken').hidden = !kann || !s.welle; b.querySelector('u').style.width = `${Math.min(100, s.welle / s.letzte * 100)}%`; const c = b.querySelector('canvas'); c.getContext('2d').clearRect(0, 0, 128, 128); a.bild.symbol?.(c, `held-${held}`);
    $('msneu').hidden = !kann; $('msgleich').hidden = !this.zuletzt; if (this.zuletzt) $('msgleich').querySelector('small').textContent = `${d.helden.helden[w.held].name}, ${w.modus === 'fronten' ? `${d.karten[w.front].name}, Plan ${w.frontsaat}` : d.karten[wahlkarte(w)].name}, ${d.wellen.grade[w.grad].name}`;
    $('msplaetze').querySelector('span').innerHTML = `Spielstände<small>${a.plaetze.zahl} von ${ANZAHL}</small>`; $('haupt').classList.add('an'); this.melde(this.neuerung); this.zeigeAbgleich(); this.ui.szene.zeige(held, $('msfenster'), 0); a.passe?.(); a.wecke?.();
  }
  zeigeAbgleich() { const g = this.app.abgleich, p = $('msabgleich'); p.hidden = !g; if (g) p.textContent = g.fehler ? `Abgleich: ${g.fehler.message}` : g.wann ? `Abgeglichen: ${wannText(g.wann)}` : 'Abgleich läuft …'; }
  melde(n) { this.neuerung = n; const k = $('msneuerung'); k.hidden = !n; k.lastChild.hidden = !n?.knopf; if (n) { k.firstChild.textContent = n.text; k.lastChild.textContent = n.knopf ?? ''; } }
}
