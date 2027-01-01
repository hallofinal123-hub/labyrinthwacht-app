// Die Knöpfe der Wacht: am PC in der freien Mitte der oberen Leiste, auf dem Handy in einer eigenen Zeile über Held und Türmen.
// So bleibt die Bauleiste im Kampf frei, samt Name und Erklärung des gewählten Turms.
import { zeichen } from './zeichen.js';
import { fuelle } from './talente.js';
const $ = (id) => document.getElementById(id);
const BREIT = matchMedia('(min-width:820px) and (min-height:480px)'), MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Zustände der Knöpfe in Worten, für die Erklärung und für Vorleseprogramme. */
export const LAGE = { bereit: 'Bereit', aktiv: 'Wirkt gerade', energie: 'Zu wenig Energie', abkling: 'Klingt ab', sperre: 'Kurz gesperrt', benutzt: 'Schon eingesetzt', ziel: 'Kein Ziel', ruhe: 'Nur im Kampf' };
export const wachttext = (f) => fuelle(f.text, f);

export class Wachtleiste {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.ids = Object.keys(app.daten.wacht.befehle); this.vorschau = null; this.war = {}; const e = this.ort = document.createElement('div'); e.id = 'wacht'; e.setAttribute('role', 'group'); e.ariaLabel = 'Befehle der Wacht';
    const knopf = (i) => `<button class="wbef" data-i="${i}" id="wbef${i}"><span></span><i></i><small></small><em></em></button>`;
    e.innerHTML = `<button id="wbaum" aria-label="Talente der Wacht"><span>${zeichen('schild', '#ffd24a')}</span><b></b><em hidden></em></button><div id="wkraft" role="img"><i></i><span></span></div>${[0, 1, 2, 3].map(knopf).join('')}`;
    this.stelle(); BREIT.addEventListener('change', () => this.stelle());
    e.onclick = (q) => { const b = q.target.closest('button'); if (!b) return; if (b.id === 'wbaum') this.ui.fenster.zeigeTalente('wacht'); else if (q.detail === 0 || !this.zug) this.gib(+b.dataset.i); this.zug = false; };
    // Wer beim Drücken wegzieht, will nicht auslösen.
    e.addEventListener('pointerdown', (q) => { const b = q.target.closest('.wbef'); this.zug = false; if (!b) return; this.ab = [q.clientX, q.clientY]; this.zeigeZiele(+b.dataset.i); });
    e.addEventListener('pointermove', (q) => { if (this.ab && Math.hypot(q.clientX - this.ab[0], q.clientY - this.ab[1]) > 14) { this.zug = true; this.vorschau = null; } });
    for (const art of ['pointerup', 'pointercancel', 'blur']) addEventListener(art, () => { if (art === 'pointercancel') this.zug = true; this.ab = null; this.vorschau = null; });
    if (MAUS) { e.addEventListener('pointerover', (q) => { const b = q.target.closest('.wbef'); if (b) this.zeigeZiele(+b.dataset.i); }); e.addEventListener('pointerleave', () => { this.vorschau = null; }); }
  }
  get breit() { return BREIT.matches; }
  /** Am PC oben, sonst über der Bauleiste. Es gibt die Knöpfe nur einmal. */
  stelle() { if (BREIT.matches) document.querySelector('header>i').after(this.ort); else $('leiste').prepend(this.ort); document.body.classList.toggle('wachtoben', BREIT.matches); this.app.passe?.(); }
  idVon(i) { return i < 3 ? this.ids[i] : this.app.spiel.wacht.macht; }

  /** Mit dem Talent Nachsicht leuchten die Ziele, solange der Finger auf dem Knopf liegt oder die Maus darüber steht. */
  zeigeZiele(i) { const w = this.app.spiel.wacht; this.vorschau = this.idVon(i) === 'stillstand' && w.w.nachsicht && !w.hindernis('stillstand') ? 'stillstand' : null; }
  get ziele() { return this.vorschau ? this.app.spiel.wacht.vorschau(this.vorschau).ziele : []; }

  gib(i) {
    const w = this.app.spiel.wacht, id = this.idVon(i); this.vorschau = null; if (!id) { this.ui.sage(`Den vierten Platz öffnet ein Schlussstein im Talentbaum, frühestens nach Welle ${w.d.gross.abWelle}`); return; }
    const r = w.wirke(id), f = w.befehl(id); this.ui.sage(r.ok ? `${f.name}: ${r.text}` : `${f.name}: ${r.grund}`); this.app.wecke?.();
  }
  /** Umschalt+A, S, D und F. Dauerndes Drücken löst nur einmal aus. */
  taste(e) { const i = e.shiftKey ? 'asdf'.indexOf(e.key.toLowerCase()) : -1; if (i < 0 || e.key.length !== 1) return false; e.preventDefault(); if (!e.repeat) this.gib(i); return true; }

  /** Erklärung beim langen Drücken. */
  erklaere(i) {
    const w = this.app.spiel.wacht, id = this.idVon(i); if (!id) return `<b>Vierter Platz</b>Hier steht nach Welle ${w.d.gross.abWelle} deine große Macht, wenn du im Talentbaum einen Schlussstein wählst.`;
    const f = w.befehl(id), h = w.hindernis(id), l = w.laeuft[id], n = !h ? w.vorschau(id).n : 0; return `<b>${f.name}</b>${wachttext(f)}<small>${[l ? `Wirkt noch ${Math.ceil(l.rest)} s` : h ? h.grund : id === 'eid' ? 'Bereit' : `Bereit, trifft ${n}`, `${f.kosten} Energie`, f.gross ? `danach wieder in ${w.d.gross.pause} Wellen` : `alle ${f.abkling} s, einmal je Welle`, `Umschalt+${'ASDF'[i]}`].slice(0, MAUS ? 4 : 3).join(' · ')}</small>`;
  }

  aktualisiere() {
    const s = this.app.spiel, w = s.wacht, an = this.app.laeuft, kampf = an && s.zustand === 'welle', e = this.ort; if (this.fuer !== w) { this.fuer = w; this.war = {}; }
    e.classList.toggle('kampf', kampf); e.hidden = !an;
    const punkte = w.frei + this.ui.fenster.freieTalente(), k = $('wkraft'); this.ui.setze('wbaum', `<span>${zeichen('schild', '#ffd24a')}</span><b>${Math.floor(w.energie)}</b>${punkte > 0 && !kampf ? `<em>${punkte}</em>` : ''}`); $('wbaum').ariaLabel = `Talente der Wacht, ${w.energie} Energie${punkte > 0 ? `, ${punkte} freie Punkte` : ''}`;
    const breite = `${w.energie / w.d.energie.max * 100}%`; if (k._w !== breite) { k._w = breite; k.firstChild.style.width = breite; k.lastChild.textContent = `${w.energie}`; k.ariaLabel = `Wachtenergie ${w.energie} von ${w.d.energie.max}`; }
    for (let i = 0; i < 4; i++) {
      const b = $(`wbef${i}`), id = this.idVon(i); b.hidden = i === 3 && !id; if (!id) continue; const f = w.befehl(id), l = w.laeuft[id], h = w.hindernis(id), art = l ? 'aktiv' : h?.art ?? 'bereit';
      if (b._id !== id) { b._id = id; b.style.setProperty('--s', f.farbe); b.children[0].innerHTML = zeichen(f.zeichen, f.farbe); }
      // Bereit geworden: genau einmal kurz aufleuchten.
      if (this.war[id] && this.war[id] !== 'bereit' && this.war[id] !== 'ruhe' && this.war[id] !== 'aktiv' && art === 'bereit' && !this.app.ruhig) { b.classList.remove('wfrisch'); void b.offsetWidth; b.classList.add('wfrisch'); } this.war[id] = art;
      const rest = l ? l.rest : art === 'abkling' ? w.uhr[id] : art === 'sperre' ? w.sperre : 0, voll = l ? l.dauer ?? l.rest : art === 'abkling' ? f.abkling : w.d.sperre;
      const text = rest > 0 ? `${Math.ceil(rest)}` : art === 'energie' ? `−${f.kosten - w.energie}` : art === 'benutzt' ? (f.gross ? `W${w.grossAb}` : '✓') : art === 'ziel' ? '–' : '', hoch = rest > 0 && !l ? `${Math.min(50, Math.round(rest / voll * 50)) * 2}%` : '0%', kosten = `${f.kosten}`, klasse = `wbef ${art}${b.classList.contains('wfrisch') ? ' wfrisch' : ''}`;
      if (b.className !== klasse) b.className = klasse; if (b._h !== hoch) { b._h = hoch; b.children[1].style.height = hoch; } if (b._t !== text) { b._t = text; b.children[2].textContent = text; } if (b._k !== kosten) { b._k = kosten; b.children[3].textContent = kosten; }
      const name = `${f.name}, ${kosten} Energie, ${LAGE[art]}`; if (b.ariaLabel !== name) b.ariaLabel = name;
    }
  }
}
