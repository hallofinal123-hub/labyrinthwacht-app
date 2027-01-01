// Funde kurz einblenden: kleine Karten oben links im Spielfeld mit Bild, Name und Werten. Höchstens drei zugleich, der Rest wartet kurz.
// Gleiche Funde zählen auf einer Karte hoch, Gold und Splitter werden zusammengerechnet.
import { zeichen } from './zeichen.js';
import { steinbild } from './wahl.js';
import { bild, nameVon, werteText } from './teiltexte.js';
import { besterWechsel } from './bewertung.js';
import { kurz } from './heldenzeilen.js';

const DAUER = 4200, DRANG = 2200, WAHL = 7000, WAHLDRANG = 4500; // Karten mit Knopf bleiben länger stehen
export const rahmen = (z, farbe) => `<span class="ding" style="--s:${farbe}">${zeichen(z, farbe)}</span>`, titel = (name, farbe) => `<b style="color:${farbe}">${name}</b>`;

/** Was zu einem Fund auf der Karte steht. `zusatz` ist der Satz zum Helden, siehe `fuerWen`. */
export function fundkarte(spiel, art, e, zusatz = '') {
  const d = spiel.daten, g = d.gegenstaende;
  if (art === 'fund' && e.id) { const h = spiel.held; return { id: `ding-${e.id}`, bild: bild(h, e.id), name: nameVon(h, e.id), text: werteText(h, e.id).split('<br>')[0], zusatz }; }
  if (art === 'fund') return e.splitter ? { id: 'splitter', bild: rahmen('splitter', '#9ad8ff'), menge: e.splitter, name: titel('Splitter', '#9ad8ff'), text: 'Ein Teil wurde zerlegt' } : { id: 'gold', bild: rahmen('muenze', '#ffd24a'), menge: e.gold, name: titel('Gold', '#ffd24a'), text: 'Aus der Beute' };
  if (art === 'steinfund') { const farbe = d.edelsteine.arten[e.code.slice(0, -1)].farbe; return { id: `stein-${e.code}`, bild: steinbild(d, e.code), name: titel(spiel.steine.name(e.code), farbe), text: spiel.steine.text(e.code) }; }
  if (art === 'rune') { const r = g.runen[e.rune]; return { id: `rune-${e.rune}`, bild: rahmen(r.zeichen, r.farbe), name: titel(r.name, r.farbe), text: r.text }; }
  if (art === 'relikt') { const r = g.relikte[e.id]; return { id: `relikt-${e.id}`, bild: rahmen(r.zeichen, r.farbe), name: titel(r.name, r.farbe), text: `Relikt: ${r.text}`, zusatz: e.wirkt ? '' : 'Unter „Relikte“ kannst du es einsetzen.', lang: true }; }
  if (art === 'erinnerung') return { id: art, bild: rahmen('echo', '#c8a8ff'), name: titel('Erinnerungsstein', '#c8a8ff'), text: 'Dein Held kann eine fremde Fähigkeit lernen', lang: true };
  if (art === 'rolle') return { id: art, bild: rahmen('buch', '#ffe0a0'), name: titel('Rezeptrolle', '#ffe0a0'), text: 'Einmal schmieden ist gratis' };
  return null;
}
/** Wem hilft das Teil am meisten? Muss vor dem Anlegen gefragt werden, danach gibt es keinen Unterschied mehr. */
export function fuerWen(spiel, code) {
  let b = null; if (!spiel.held?.ding(code)?.platz) return null; for (const h of spiel.helden) { const w = besterWechsel(h, code); if (w && w.plus > 0.02 && w.plus > (b?.w.plus ?? 0)) b = { h, w, zahlen: kurz(w, 2) }; } return b;
}

/** Der Satz zum Helden. `lege` legt das Teil an, wenn es klar besser ist, und liefert wie `legeSelbstAn`, wer es trägt. */
export function heldensatz(spiel, code, lege = null) {
  const wer = fuerWen(spiel, code), an = wer && lege?.(spiel, code), traegt = spiel.helden.find((h) => h.tasche.includes(code) && !h.lager.includes(code) && !h.kiste.includes(code));
  if (an) return `${an.held.daten.name} trägt es jetzt${an.held === wer.h ? `: ${wer.zahlen}` : ''}`; if (traegt) return `${traegt.daten.name} trägt es jetzt`; // Ein leerer Platz füllt sich beim Aufheben von selbst
  return wer ? `Gut für ${wer.h.daten.name}: ${wer.zahlen}` : '';
}

export class Fundleiste {
  constructor(el, buehne) { this.el = el; this.buehne = buehne; this.da = []; this.warten = []; el.onclick = (e) => { const b = e.target.closest('button'), k = b && this.da.find((q) => q.el.contains(b)); if (k && !k.geht) this.tippe(k); }; }
  /** Der Knopf auf der Karte: erst „Anlegen“, danach „Rückgängig“. */
  tippe(k) { if (k.tat) { const r = k.tat(); k.tat = null; k.zurueck = r.zurueck ?? null; k.zusatz = r.satz; } else if (k.zurueck) { const r = k.zurueck(); k.zurueck = null; k.zusatz = r.ok ? 'Zurückgenommen' : r.grund; } else return; k.eilt = false; this.male(k); this.stelle(k); }
  leere() { clearTimeout(this.gleich); this.gleich = null; for (const k of this.da) clearTimeout(k.uhr); this.da = []; this.warten = []; this.el.replaceChildren(); }
  zeige(k) {
    if (!k) return; const alt = this.da.find((q) => q.id === k.id && !q.geht) ?? this.warten.find((q) => q.id === k.id);
    if (alt) { if (k.menge) alt.menge += k.menge; else alt.zahl++; if (k.zusatz) alt.zusatz = k.zusatz; if (k.tat) { alt.tat = k.tat; alt.zurueck = null; } if (alt.el) { alt.frisch = true; this.bald(); this.stelle(alt); } return; }
    this.warten.push({ ...k, zahl: 1 }); this.bald();
  }
  /** Karten kommen gesammelt gleich nach dem Bild. Fallen viele Gegner zugleich, schreibt so nicht jeder Fund für sich in die Seite. */
  bald() { this.gleich ??= setTimeout(() => { this.gleich = null; for (const k of this.da) if (k.frisch) this.male(k); this.fuelle(); }, 0); }
  /** `hoehe` setzt main.js, wenn sich die Bühne ändert. Hier zu messen, zwänge den Browser, sofort alles neu auszurechnen. */
  get platz() { const zeilen = this.buehne.querySelector?.('#oben')?.offsetHeight ?? 0, rat = this.buehne.querySelector?.('#vorschlag')?.offsetHeight ?? 0, hoch = (this.hoehe ?? this.buehne.clientHeight) - Math.max(0, zeilen - 58) - rat; // Knopfzeilen und Ankündigungen nehmen den Karten Platz weg
    if (hoch < 330) return 1; if (hoch < 380 && [...this.da, ...this.warten].some((k) => k.tat)) return 1; return hoch < 480 || [...this.da, ...this.warten].some((k) => k.tat) ? 2 : 3; }
  fuelle() {
    while (this.warten.length && this.da.length < this.platz) { const k = this.warten.shift(); k.el = document.createElement('div'); this.male(k); this.el.append(k.el); this.da.push(k); this.stelle(k); }
    if (this.warten.length) for (const k of this.da) if (!k.eilt) { k.eilt = true; this.stelle(k); } // Es drängt: Was steht, geht etwas früher
  }
  male(k) { k.frisch = false; const knopf = k.tat ? `<button class="gruen">${k.knopf ?? 'Anlegen'}</button>` : k.zurueck ? '<button>Rückgängig</button>' : ''; k.el.classList.toggle('mitknopf', !!knopf); k.el.innerHTML = `${k.bild}<p>${k.menge ? `<b class="menge">+${k.menge}</b> ` : ''}${k.name}${k.zahl > 1 ? ` × ${k.zahl}` : ''}<span>${k.text}</span>${k.zusatz ? `<small>${k.zusatz.replace(/(\d) %/g, '$1\u00a0%')}</small>` : ''}</p>${knopf}`; }
  stelle(k) { clearTimeout(k.uhr); k.uhr = setTimeout(() => { k.geht = true; k.el.classList.add('geht'); k.uhr = setTimeout(() => { k.el.remove(); this.da.splice(this.da.indexOf(k), 1); this.fuelle(); }, 200); }, k.tat ? (k.eilt ? WAHLDRANG : WAHL) : k.eilt ? DRANG : k.lang ? DAUER * 1.5 : DAUER); }
}
