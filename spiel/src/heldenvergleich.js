// Beide Helden nebeneinander: Werte, Ausrüstung, freie Punkte und was als Nächstes hilft. Dazu die Wahl des Spielstils.
import { STILE } from './spielstil.js';
import { miss, besterWechsel, stoertSet } from './bewertung.js';
import { bild, proz } from './teiltexte.js';
import { kurz } from './heldenzeilen.js';
import { vorschlaege } from './vorschlaege.js';

const rund = (n) => Math.round(n).toLocaleString('de-DE');
const WERTE = [['Schaden je Sekunde', (h, m) => m.kraft, rund], ['Leben', (h) => h.maxLp, rund], ['Rüstung', (h) => h.ruestung, (n) => n.toFixed(1).replace('.', ',')], ['Mana', (h) => h.maxMana, rund], ['Fähigkeiten', (h) => h.zauberkraft, (n) => `+${proz(n)}`], ['Lebensraub', (h) => h.raub, proz]];

/** Was einem Helden gerade am meisten hilft: ein Vorschlag aus dem Lager oder der Schmiede, sonst die beste Ware, die das Gold hergibt. */
export function hilfe(s, h) {
  const v = vorschlaege(s, h)[0]; if (v) return v; let b = null;
  for (const [id, d] of Object.entries(h.dinge)) { if (!d.laden || !d.platz || s.gold < h.preis(id)) continue; const w = besterWechsel(h, id); if (w && w.plus > 0.05 && w.urteil !== 'schlechter' && !stoertSet(h, w) && (!b || w.plus > b.w.plus)) b = { art: 'kaufen', held: h, code: id, w, gold: h.preis(id) }; }
  return b;
}
const HILFE = {
  wahl: () => ['Wahl offen', 'Tippen zum Aussuchen'], punkte: (v) => [`${v.held.punkte} ${v.held.punkte > 1 ? 'Punkte' : 'Punkt'} frei`, 'Tippen verteilt sie'],
  anlegen: (v) => [`${v.held.ding(v.code).name} anlegen`, kurz(v.w, 1) || 'neue Wirkung'], herstellen: (v) => [`${v.held.dinge[v.rezept.wird].name} herstellen`, `${v.gold} Gold`], kaufen: (v) => [`${v.held.dinge[v.code].name} kaufen`, `${v.gold} Gold`],
};

/** Drei Knöpfe für den Spielstil des gelenkten Helden. */
export const stilwahl = (h) => `<div class="stilwahl"><b>Spielstil</b><div class="doppel drei" role="group" aria-label="Spielstil">${Object.entries(STILE).map(([k, q]) => `<button data-a="stil" data-w="${k}" class="${h.stil === k ? 'an' : ''}" aria-pressed="${h.stil === k}">${q.name}</button>`).join('')}</div><small>${STILE[h.stil].text} Danach richten sich Pfeile, Vorschläge und verteilte Punkte.</small></div>`;

/** Die Seite „Beide vergleichen“. */
export function vergleich(f) {
  const s = f.app.spiel, andere = s.helden.filter((h) => h !== s.held), l = s.helden.length > 2 ? [s.held, andere[(f.gegen ?? 0) % andere.length]] : s.helden, m = l.map(miss); f.hilfen = l.map((h) => hilfe(s, h));
  const zeilen = WERTE.map(([name, wert, text]) => { const w = l.map((h, i) => wert(h, m[i])), t = w.map(text); return `<li><b class="${t[0] !== t[1] && w[0] > w[1] ? 'vorn' : ''}">${t[0]}</b><span>${name}</span><b class="${t[0] !== t[1] && w[1] > w[0] ? 'vorn' : ''}">${t[1]}</b></li>`; }).join('');
  const spalte = (fn) => `<div class="paar">${l.map((h, i) => `<div>${fn(h, i)}</div>`).join('')}</div>`;
  const wechsel = s.helden.length > 2 ? `<p class="zeile"><span>${l[0].daten.name} neben ${l[1].daten.name}</span><button data-a="gegen">Mit ${andere[((f.gegen ?? 0) + 1) % andere.length].daten.name} vergleichen</button></p>` : '';
  return `${wechsel}<ul class="gegenueber">${zeilen}</ul>
    ${spalte((h) => `<div class="tracht">${h.tasche.map((c) => bild(h, c)).join('')}</div>`)}
    ${spalte((h) => `<p class="tipp">${STILE[h.stil].name}<br>${h.punkte ? `<b class="gold">${h.punkte} ${h.punkte > 1 ? 'Punkte' : 'Punkt'} frei</b>` : 'Alle Punkte verteilt'}${h.gipfel ? `<br><b class="gold">${h.gipfel} Gipfelpunkte frei</b>` : ''}</p>`)}
    <h2>Hilft als Nächstes</h2>${spalte((h, i) => { const v = f.hilfen[i]; if (!v) return '<p class="tipp">Gerade nichts. Neue Beute bringt mehr.</p>'; const [a, b] = HILFE[v.art](v); return `<button class="hilfe" data-a="hilfe" data-w="${i}"><b>${a}</b><small>${b}</small></button>`; })}`;
}
