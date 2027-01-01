// Fenster „Einstellungen“ mit vier Reitern. Jede Wahl gilt sofort und bleibt auf dem Gerät gespeichert.
import { GUETE } from './bild3d/guete.js';
import { REGLER } from './ton.js';
import { BILDER } from './takt.js';
import { PFEILE } from './ausbaupfeile.js';
import { TRINKT } from './heldenfenster.js';
import { HINWEISE } from './wellenhilfe.js';
import { schalter, stelleSchalter } from './spielmenue.js';
import { Ruhmhorn } from './ruhmhorn.js';
const $ = (id) => document.getElementById(id);
const REITER = { grafik: 'Grafik', ton: 'Ton', spiel: 'Spiel', bedienung: 'Bedienung' };
export const SCHRIFT = { normal: ['Normal', 1], gross: ['Groß', 1.15], riesig: ['Sehr groß', 1.3] };

export class Einstellungen {
  constructor(app) {
    this.app = app; this.reiter = 'grafik'; const wahl = (id, o) => `<div class="mwahl" id="${id}">${Object.entries(o).map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('')}</div>`;
    $('einhalt').innerHTML = `<section data-s="grafik"><h2>Grafik</h2>${wahl('eguete', Object.fromEntries(Object.entries(GUETE).map(([k, g]) => [k, g.name])))}<p id="egtext"></p><h2>Bilder je Sekunde</h2>${wahl('ebilder', BILDER)}<p>Weniger Bilder sparen Strom, das Spiel läuft gleich schnell.</p>
        ${schalter('eruhig', 'Ruhiges Bild', 'Ohne Wackeln und Übergänge, mit gedämpften Lichtblitzen.')}${schalter('emessung', 'Leistung anzeigen', 'Bilder je Sekunde, Rechenzeit je Bild und Grafikstufe.')}</section>
      <section data-s="ton">${schalter('estumm', 'Ton')}<div id="eregler">${Object.keys(REGLER).map((k) => `<label for="r-${k}">${REGLER[k]}</label><input type="range" id="r-${k}" min="0" max="100" step="5"><output id="o-${k}"></output>`).join('')}</div></section>
      <section data-s="spiel">${schalter('eselbstsammeln', 'Beute kommt von allein', 'Funde fliegen zum Helden. Ausgeschaltet holst du sie mit dem Knopf „Beute holen“.')}${schalter('eselbstan', 'Bessere Beute anlegen', 'Was klar besser ist und kein Set stört, legt sich selbst an.')}${schalter('eselbstlern', 'Punkte selbst verteilen', 'Nach dem Spielstil, die stärkste Fähigkeit zuerst. Große Wahlen bleiben bei dir.')}
        <h2>Der Held trinkt selbst</h2>${wahl('etrank', TRINKT.map((t) => t[0].toUpperCase() + t.slice(1)))}<p>Ein Trank füllt die Hälfte von Leben und Mana. Bei leerem Mana trinkt er nur, wenn noch ein zweiter Trank da ist.</p>
        ${schalter('eselbstkauf', 'Tränke nachkaufen', 'Füllt den Gürtel zum Ladenpreis auf, sobald ein Platz frei ist und das Gold reicht. Am Handy schaltet das auch der kleine Trankknopf auf dem Spielfeld.')}
        ${schalter('eneben', 'Im Hintergrund weiterspielen', 'Gilt, sobald du in ein anderes Fenster oder eine andere App klickst. Du hörst dann nur Warnungen. Ist das Spiel gar nicht mehr zu sehen, pausiert es immer.')}</section>
      <section data-s="bedienung"><h2>Schriftgröße</h2>${wahl('eschrift', Object.fromEntries(Object.entries(SCHRIFT).map(([k, [n]]) => [k, n])))}<p id="estext"></p><h2>Ausbaupfeile</h2>${wahl('epfeile', PFEILE)}<p>Ein goldener Pfeil steht über jedem Turm, den du jetzt verbessern kannst. Die Taste „Ausbau“ bleibt immer da.</p>${schalter('epfeilgross', 'Große Symbole', 'Zeichnet die Pfeile größer.')}<h2>Hinweise zur Welle</h2>${wahl('ehinweise', HINWEISE)}<p>Was deinem Aufbau gegen die nächste Welle fehlt und wer durchkam. Der Ausblick zeigt das immer, auch wenn die Hinweise aus sind.</p>${schalter('ewarn', 'Warnzeichen zur Welle', 'Zeigt vor der Welle, worauf du achten musst, zum Beispiel Flieger.')}<h2>Großes Horn</h2>${schalter('ezeitlupe', 'Langsam zielen', 'Während du das Ziel einer Großmacht wählst, läuft das Spiel mit einem Viertel des Tempos.')}<div class="mwahl" id="ehorn"><button></button></div><p id="ehorntext" role="status"></p>${schalter('eauto', 'Wellen starten von allein', 'Nach jeder Welle geht es kurz darauf weiter.')}</section>`;
    $('ereiter').innerHTML = Object.entries(REITER).map(([k, n]) => `<button role="tab" data-k="${k}">${n}</button>`).join('');
    for (const b of $('ereiter').children) b.onclick = () => { this.reiter = b.dataset.k; this.zeichne(); $('einhalt').scrollTop = 0; };
    const gruppe = (id, tue) => { for (const b of $(id).children) b.onclick = () => { tue(b.dataset.k); this.zeichne(); }; }, knopf = (id, tue) => { $(id).onclick = () => { tue(); this.zeichne(); }; };
    gruppe('ehinweise', (k) => app.stelleHinweise(k)); gruppe('epfeile', (k) => app.stellePfeile(k)); knopf('epfeilgross', () => app.schaltePfeile()); gruppe('ebilder', (k) => app.stelleBilder(k)); gruppe('eguete', (k) => app.stelleGrafik(k)); gruppe('etrank', (k) => app.stelleAutotrank(+k)); gruppe('eschrift', (k) => app.stelleSchrift(k));
    for (const k of Object.keys(REGLER)) { const r = $(`r-${k}`); r.oninput = () => { app.stelleTon(k, r.value / 100); this.zeichne(); }; r.onchange = () => { if (k === 'gesamt' || k === 'kampf') app.ton.spiele('kanone'); if (k === 'bedienung') app.ton.spiele('bau'); }; }
    knopf('estumm', () => app.schalteTon()); knopf('eruhig', () => app.stelleRuhe(!app.ruhig)); knopf('emessung', () => app.schalteAnzeige()); knopf('eselbstsammeln', () => app.schalte('selbstsammeln')); knopf('eselbstan', () => app.schalte('selbstan')); knopf('eselbstkauf', () => app.schalte('selbstkauf')); knopf('eselbstlern', () => app.schalte('selbstlern')); knopf('eneben', () => app.stelleNebenbei(app.nebenbei.wahl === 'pause' ? 'weiter' : 'pause')); knopf('ewarn', () => app.schalteWarnzeichen()); knopf('eauto', () => app.schalteAuto());
    knopf('ezeitlupe', () => app.schalteZeitlupe()); const horn = $('ehorn').firstChild; // Der Knopf wartet auf die nächste Taste. Esc lässt alles, wie es war.
    horn.onclick = () => { horn.textContent = 'Drücke die neue Taste'; $('ehorntext').textContent = 'Esc behält die alte.'; horn.onkeydown = (e) => { e.preventDefault(); e.stopPropagation(); const k = e.key.toLowerCase(), nein = k === 'escape' ? '' : Ruhmhorn.sperre(k); horn.onkeydown = null; if (nein === null) app.stelleHorntaste(k); this.zeichne(); if (nein) $('ehorntext').textContent = `${nein}.`; }; horn.focus(); };
    $('ezu').onclick = () => this.schliesse();
  }
  get offen() { return $('regler').classList.contains('an'); }
  zeige() { this.zeichne(); $('regler').classList.add('an'); }
  schliesse() { $('regler').classList.remove('an'); this.danach?.(); }
  zeichne() {
    const a = this.app, waehle = (id, k) => { for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.dataset.k === String(k))); };
    for (const b of $('ereiter').children) b.setAttribute('aria-selected', String(b.dataset.k === this.reiter)); for (const s of $('einhalt').children) s.hidden = s.dataset.s !== this.reiter;
    waehle('ehinweise', a.hinweise); waehle('ebilder', a.bilderJetzt); waehle('eguete', a.grafik); waehle('etrank', a.autotrank); waehle('eschrift', a.schrift); waehle('epfeile', a.pfeilart); $('egtext').textContent = a.bild.guete ? GUETE[a.grafik].text : 'Dein Gerät zeigt die einfache Draufsicht, die Wahl hat hier keine Wirkung.';
    $('ehorn').firstChild.textContent = `Taste: ${a.horntaste.toUpperCase()}`; $('ehorntext').textContent = 'Öffnet am PC die drei Großmächte und gibt den zweiten Befehl.'; $('estext').textContent = 'Vergrößert Text und Knöpfe in allen Menüs und Fenstern, das Spielfeld bleibt gleich.';
    for (const k of Object.keys(REGLER)) { $(`r-${k}`).value = Math.round(a.ton.werte[k] * 100); $(`o-${k}`).textContent = `${Math.round(a.ton.werte[k] * 100)}`; }
    for (const [id, an] of [['eselbstsammeln', a.selbstsammeln], ['eselbstan', a.selbstan], ['eselbstlern', a.selbstlern], ['eselbstkauf', a.selbstkauf], ['eneben', a.nebenbei.wahl === 'weiter'], ['emessung', a.anzeige], ['estumm', !a.ton.stumm], ['eruhig', a.ruhig], ['ewarn', a.warnzeichen], ['epfeilgross', a.grossepfeile], ['eauto', a.auto], ['ezeitlupe', a.zeitlupe]]) stelleSchalter($(id), an);
  }
}
