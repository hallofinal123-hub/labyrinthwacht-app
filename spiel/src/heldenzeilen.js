// Für jeden Helden eine Zeile: Bringt dieses Teil etwas, was ändert sich, was wird dafür abgelegt. Ein Tipp legt gleich an.
// Dieselben Zeilen stehen in Schmiede, Laden, Lager und bei den Vorschlägen nach der Welle.
import { besterWechsel } from './bewertung.js';
import { aenderungen } from './teiltexte.js';

const URTEIL = { besser: 'besser', schlechter: 'schlechter', gleich: 'kaum anders', anders: 'andere Wirkung' };
const bilder = new Map();
/** Bild eines Helden als Adresse, je Held einmal gezeichnet. */
export function heldbild(app, id) {
  if (!bilder.has(id)) { const c = document.createElement('canvas'); c.width = c.height = 96; app.bild.symbol(c, `held-${id}`); app.passe?.(); bilder.set(id, c.toDataURL()); } return `<img class="kopf" src="${bilder.get(id)}" alt="">`;
}
const figuren = new Map();
/** Der Held in voller Größe für die Mitte der Tasche, je Held einmal gezeichnet. Ohne 3D oder vor dem Laden sein Bild aus der Leiste. */
export function maleFigur(app, id, ziel, ersatz) {
  let c = figuren.get(id); if (!c) { c = document.createElement('canvas'); c.width = ziel.width; c.height = ziel.height; if (app.bild.figur?.(c, `held-${id}`)) { figuren.set(id, c); app.passe?.(); } else c = null; }
  const g = ziel.getContext('2d'), b = ziel.width; g.clearRect(0, 0, b, ziel.height); if (c) g.drawImage(c, 0, 0); else g.drawImage(ersatz, 0, (ziel.height - b) / 2, b, b);
}
/** Übernimmt ein schon gezeichnetes Bild aus der Leiste, dann muss kein Fenster darauf warten. */
export function merkeBild(id, canvas) { if (!bilder.has(id)) bilder.set(id, canvas.toDataURL()); }
/** Hilft das Teil diesem Helden? Bei „andere Wirkung“ zählt die Schätzung, damit nichts Brauchbares im Filter fehlt. */
export const hilft = (h, code) => { const w = besterWechsel(h, code); return !!w && (w.urteil === 'besser' || (w.urteil === 'anders' && w.plus > 0)); };
/** Die wichtigsten Zahlen in Kürze. */
export const kurz = (w, n = 3) => aenderungen(w).slice(0, n).map((q) => `<span class="${q.gut ? 'gut' : 'schlecht'}">${q.name} <b>${q.wert}</b></span>`).join(', ');

const KNAPP = { Angriffskraft: 'Angriff', Fähigkeiten: 'Zauber', Abklingzeit: 'Bereit', 'Leben je Sekunde': 'Heilung', 'Mana je Sekunde': 'Mana/s', Reichweite: 'Weite', Lauftempo: 'Laufen', Ausweichen: 'Meiden', 'Set-Boni': 'Set' };
/** Der wichtigste Gewinn in zwei kurzen Wörtern, für kleine Kacheln. */
export const knapp = (w) => { const q = aenderungen(w).find((e) => e.gut); return q ? `<b>${q.wert.replace(' schneller', '')}</b>${KNAPP[q.name] ?? q.name}` : '<b>neu</b>Wirkung'; };

/** @param o.tat Aktion beim Antippen, o.w ihr Wert, o.zu sperrt den Knopf, o.nur zeigt nur diese Helden, o.frage der Knopf wartet auf den zweiten Tipp */
export function heldenzeilen(f, code, { tat, w = '', zu = false, nur = null, frage = null }) {
  const s = f.app.spiel, zeilen = s.helden.map((h, i) => {
    const q = (!nur || nur(h)) && besterWechsel(h, code); if (!q) return ''; const zahlen = kurz(q), dazu = [q.gewinnt && (q.verliert ? 'tauscht die Sonderwirkung' : 'dazu eine Sonderwirkung'), q.verliert && !q.gewinnt && 'verliert eine Sonderwirkung'].filter(Boolean).join(', ');
    return `<button class="fuer ${q.urteil}" data-a="${tat}" data-w="${w}" data-o="${i}" ${zu ? 'disabled' : ''}>${heldbild(f.app, h.id)}<span><b>${frage === i ? 'Wirklich für' : 'Für'} ${h.daten.name}</b> <em>${URTEIL[q.urteil]}</em><small>${[zahlen, dazu].filter(Boolean).join(', ')}${zahlen || dazu ? '<br>' : ''}${q.alt ? `statt ${h.ding(q.alt).name}` : 'auf einen freien Platz'}</small></span></button>`;
  }).join(''); return zeilen && `<div class="fuerwen">${zeilen}</div>`;
}

/** Filter über Rezepten und Waren: geht jetzt, hilft dem einen, hilft dem anderen, alles. */
export const filterleiste = (f, seite, zahl) => `<div class="hilft" role="group" aria-label="Filtern">${[['jetzt', 'Geht jetzt'], ...f.app.spiel.helden.map((h, i) => [`${i}`, `Hilft ${h.daten.name}`]), ['alles', 'Alles']].map(([k, n]) => `<button data-a="hilft" data-w="${k}" class="${f.hilft[seite] === k ? 'an' : ''}" aria-pressed="${f.hilft[seite] === k}">${n}<small>${zahl(k)}</small></button>`).join('')}</div>`;
