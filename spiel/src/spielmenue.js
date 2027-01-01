// Menü im laufenden Spiel: oben Schalter und Nachschlagen, unten beim Daumen „Weiterspielen“. Solange es offen ist, wartet das Spiel.
import { VERSION } from './version.js';
import { zeichen } from './zeichen.js';
import { zeigeWeitergeben } from './weitergeben.js';
const $ = (id) => document.getElementById(id), MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Schalter mit Wort und Riegel. `aria-checked` trägt den Zustand, der Riegel zeigt ihn. */
export const schalter = (id, text, klein = '') => `<button id="${id}" class="mschalter" role="switch" aria-checked="false"><span><b>${text}</b>${klein ? `<small>${klein}</small>` : ''}</span><em></em><i></i></button>`;
export const stelleSchalter = (b, an) => { b.setAttribute('aria-checked', String(!!an)); b.querySelector('em').textContent = an ? 'an' : 'aus'; };

export class Spielmenue {
  constructor(app, ui) { this.app = app; this.ui = ui; this.baue(); }
  get offen() { return $('spielmenue').classList.contains('an'); }
  schliesse() { $('spielmenue').classList.remove('an'); }

  baue() {
    const { app: a, ui } = this, kachel = (id, bild, farbe, text) => `<button id="${id}" class="mklein">${zeichen(bild, farbe)}<span>${text}</span></button>`;
    $('spielmenue').innerHTML = `<div class="mrolle2"><h1>Menü</h1>
      <h2>Schnell umschalten</h2><div class="mschalterreihe">${schalter('smton', 'Ton')}${schalter('smauto', 'Wellen starten von allein')}${schalter('smwarn', 'Warnzeichen zur Welle')}</div>
      <h2>Nachschlagen und einstellen</h2><nav class="mreihe">${kachel('smbuch', 'buch', '#9fc4ff', 'Turmbuch')}${kachel('smgegner', 'maske', '#e8c8a0', 'Gegnerbuch')}${kachel('smhilfe', 'faust', '#ffd9a0', 'Anleitung')}${kachel('smwarum', 'schaedel', '#ff9a8a', 'Warum durch?')}${MAUS ? kachel('smtasten', 'mehr', '#c8d4e0', 'Tasten') : ''}${kachel('smregler', 'zahnrad', '#c8d4e0', 'Einstellungen')}${kachel('smfenster', 'haus', '#a8e0c0', 'Fenster')}${kachel('smmit', 'schatz', '#d9a05a', 'Mitnehmen')}<button id="smteilen" class="mklein mbreit">${zeichen('teilen', '#e6d9b8')}<span>App weitergeben</span></button></nav></div>
      <div class="mtafel2"><div class="mzwei"><button id="smneu" class="mneben"><span><b>Neues Spiel</b><small></small></span></button><button id="smheim" class="mneben"><span><b>Zum Startmenü</b><small></small></span></button></div>
      <button id="smweiter" class="mhaupt mweiter"><canvas width="128" height="128"></canvas><span><b>Weiterspielen</b><small></small></span></button><p class="mversion">${VERSION}</p></div>`;
    const wieder = () => { a.laeuft = true; this.zeige(); }, weg = (id, tue) => { $(id).onclick = () => { this.schliesse(); tue(); }; };
    weg('smweiter', () => {}); $('smton').onclick = () => { a.schalteTon(); this.zeichne(); }; $('smauto').onclick = () => { a.schalteAuto(); this.zeichne(); }; $('smwarn').onclick = () => { a.schalteWarnzeichen(); this.zeichne(); };
    weg('smbuch', () => { ui.auswahl.buch(); ui.auswahl.her = wieder; }); weg('smgegner', () => ui.gegnerbuch.zeige(null, wieder)); weg('smhilfe', () => ui.anleitung.starte()); weg('smwarum', () => { ui.auswahl.durchbrueche(); ui.auswahl.her = wieder; }); if (MAUS) weg('smtasten', () => ui.tastenkarte());
    weg('smregler', () => { ui.einstellungen.danach = wieder; ui.einstellungen.zeige(); }); weg('smfenster', () => ui.fensterwahl()); weg('smmit', () => ui.mitnahme(wieder)); weg('smteilen', () => zeigeWeitergeben(ui, wieder)); weg('smneu', () => ui.vorbereitung.zeige(true, wieder)); weg('smheim', () => (a.spiel.uebung ? a.beendeUebung(true) : ui.haupt.zeige(wieder)));
  }
  zeige() {
    const { app: a } = this, s = a.spiel, d = a.daten, mitten = s.zustand === 'welle', sicher = s.auftrag ? `Der Auftrag bleibt gespeichert${mitten ? `, Stand vor Welle ${s.welle}` : ''}, dein Spiel wartet` : s.uebung ? 'Übung beenden, dein Spiel wartet' : !s.welle && !s.tuerme.length ? 'Noch nichts gebaut' : mitten ? `Gespeichert ist der Stand vor Welle ${s.welle}` : 'Dein Stand bleibt gespeichert';
    $('smweiter').querySelector('small').textContent = `${s.held ? `${s.held.daten.name}, Stufe ${s.held.stufe}, ` : ''}${d.karte.name}, ${d.wellen.grade[d.grad].name}\n${mitten ? `Mitten in Welle ${s.welle}` : s.welle ? `Welle ${s.welle} geschafft` : 'Vor der ersten Welle'}`;
    $('smheim').querySelector('b').textContent = s.auftrag ? 'Auftrag verlassen' : s.uebung ? 'Übung beenden' : 'Zum Startmenü'; $('smneu').hidden = !!s.uebung; for (const id of ['smneu', 'smheim']) $(id).querySelector('small').textContent = sicher; const c = $('smweiter').querySelector('canvas'); c.getContext('2d').clearRect(0, 0, 128, 128); if (s.held) a.bild.symbol?.(c, `held-${s.held.id}`);
    $('smwarum').hidden = !s.lecks.length; $('smfenster').hidden = !(a.nebenbei.stellbar || a.nebenbei.kannSchweben || a.kleinbild?.kann || (!a.nebenbei.geraet && /Android/.test(navigator.userAgent))); this.zeichne(); $('spielmenue').classList.add('an'); $('spielmenue').firstElementChild.scrollTop = 0;
  }
  zeichne() { const a = this.app; stelleSchalter($('smton'), !a.ton.stumm); stelleSchalter($('smauto'), a.auto); stelleSchalter($('smwarn'), a.warnzeichen); }
}
