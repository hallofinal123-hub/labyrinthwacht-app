// Fenster „Spielstände“: fünf Plätze laden, löschen oder für ein neues Spiel freimachen.
import { ANZAHL, wannText } from './plaetze.js';
const EIMER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
const $ = (id) => document.getElementById(id);

export class Plaetzefenster {
  constructor(app, ui) { this.app = app; this.ui = ui; this.frage = -1; this.ersatz = null; $('pzu').onclick = () => this.zurueck(); $('pmit').onclick = () => { this.schliesse(); ui.mitnahme(() => this.zeige()); }; $('pgeraete').onclick = () => { this.schliesse(); ui.geraete(() => this.zeige()); }; }
  get offen() { return $('plaetze').classList.contains('an'); }
  /** `ersatz(i)`: Alle Plätze sind belegt, einer soll dem neuen Spiel weichen. */
  zeige(ersatz = null) { this.ersatz = ersatz; this.frage = -1; $('plaetze').classList.add('an'); this.male(); $('plaetze').firstElementChild.scrollTop = 0; }
  schliesse() { $('plaetze').classList.remove('an'); }
  zurueck() { if (this.frage >= 0) { this.frage = -1; this.male(); return; } const e = this.ersatz; this.schliesse(); if (e) this.ui.vorbereitung.zeige(true); else this.ui.haupt.zeige(); }

  male() {
    const { app } = this, { plaetze: p, daten: d } = app, e = this.ersatz, frei = ANZAHL - p.zahl; $('ptext').textContent = e ? 'Alle fünf Plätze sind belegt. Welchen soll das neue Spiel ersetzen?' : p.zahl ? 'Tippe auf einen Stand, um ihn weiterzuspielen.' : 'Noch kein Stand. Ein neues Spiel legt sich hier von selbst ab.';
    $('puebertrag').hidden = !!e; $('pgeraete').hidden = !app.kannAbgleich; $('pgeraete').textContent = app.abgleich ? 'Verbundene Geräte' : 'Handy und PC verbinden';
    const knopf = (klasse, text, tue) => { const b = document.createElement('button'); b.className = klasse; b.textContent = text; b.onclick = tue; return b; }, text = (titel, klein) => { const s = document.createElement('span'), t = document.createElement('b'), k = document.createElement('small'); t.textContent = titel; k.textContent = klein; s.append(t, k); return s; };
    const karte = (i) => {
      const o = p.lies(i); if (!o) return []; const z = document.createElement('div'), held = d.helden.helden[o.held?.id]; z.className = `platz${i === p.jetzt ? ' jetzt' : ''}`;
      if (this.frage === i) { z.classList.add('frage'); z.append(text(e ? 'Diesen Stand ersetzen?' : 'Diesen Stand löschen?', 'Er ist danach nicht mehr da.'), knopf('weg', e ? 'Ersetzen' : 'Löschen', () => { this.frage = -1; if (e) { this.schliesse(); e(i); } else { app.loesche(i); this.male(); } }), knopf('', 'Behalten', () => { this.frage = -1; this.male(); })); return [z]; }
      const b = document.createElement('button'), kaputt = o.defekt || (!held && o.held); if (held) { const c = document.createElement('canvas'); c.width = c.height = 128; app.bild.symbol?.(c, `held-${o.held.id}`); b.append(c); }
      const s = kaputt ? text(`Platz ${i + 1}: nicht lesbar`, 'Er bleibt aufgehoben, bis du ihn löschst.') : text(held ? `${held.name}, Stufe ${o.held.stufe}` : `Platz ${i + 1}`, `${d.karten[o.karte]?.name ?? 'Alte Karte'}, ${d.wellen.grade[o.grad]?.name ?? ''}\n${o.welle ? `Welle ${o.welle} geschafft` : 'Aufbau begonnen'}${o.wann ? `, ${wannText(o.wann)}` : ''}`);
      if (!kaputt && i === p.jetzt) { const j = document.createElement('em'); j.textContent = 'zuletzt gespielt'; s.append(j); } b.append(s); z.append(b);
      if (e) b.onclick = () => { this.frage = i; this.male(); }; else if (o.defekt) b.disabled = true; else b.onclick = () => { const f = app.oeffne(i); if (f) { $('ptext').textContent = `${f}. Der Stand bleibt aufgehoben.`; return; } this.schliesse(); };
      if (!e) { const x = knopf('eimer', '', () => { this.frage = i; this.male(); }); x.innerHTML = EIMER; x.setAttribute('aria-label', `Stand auf Platz ${i + 1} löschen`); z.append(x); } return [z];
    };
    $('pliste').replaceChildren(...Array.from({ length: ANZAHL }, (_, i) => karte(i)).flat()); if (frei && !e) { const f = document.createElement('p'); f.className = 'pfrei'; f.textContent = frei === 1 ? 'Ein Platz ist noch frei.' : `${frei} Plätze sind frei.`; $('pliste').append(f); }
  }
}
