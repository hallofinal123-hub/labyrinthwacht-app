// Der Bereich „Veteran“ auf der Heldenseite: drei Entscheidungen mit Preis, Wirkung und Rat. Gerechnet wird in veteran.js.
import { zeichen } from './zeichen.js';
import { fehltText } from './ausbau.js';
import { allewege } from './kunsthilfe.js';
import { veraendere } from './heldentalente.js';
import { hagelvorschau } from './veteran.js';

const kosten = (p) => [p.gold && `${p.gold} Gold`, p.holz && `${p.holz} Holz`, p.splitter && `${p.splitter} Splitter`].filter(Boolean).join(', ');
const FRAGE = ['Eine Fähigkeit umbauen', 'Bündnis schließen', 'Pakt eingehen'];
const zahl = (n) => n.toFixed(2);

/** Syras zwei Flächen auf der echten Karte, von ihrem Standort aus. */
function flaeche(h, knoten) {
  const s = h.spiel, setz = Object.fromEntries(Object.entries(knoten.faehig[0].setz).map(([k, v]) => [k, typeof v === 'string' && v[0] === '$' ? knoten.w[v.slice(1)] : v])), f = veraendere(h.grundfaehigkeit(0), { setz }), wege = allewege(s), o = hagelvorschau(h, f, wege.flat()); if (!o) return '<p class="schwach">Stell Syra näher an den Weg, dann siehst du hier die Fläche.</p>';
  const form = o.form === 'fleck' ? `<circle cx="${zahl(o.x)}" cy="${zahl(o.y)}" r="${o.r}"/>` : `<line x1="${zahl(o.x)}" y1="${zahl(o.y)}" x2="${zahl(o.zx)}" y2="${zahl(o.zy)}" stroke-width="${o.breit * 2}"/>`;
  return `<svg class="vkarte" viewBox="${zahl(h.x - 7)} ${zahl(h.y - 4.5)} 14 9" role="img" aria-label="Fläche auf der Karte">${wege.map((w) => `<polyline class="vweg" points="${w.map((p) => `${p.x},${p.y}`).join(' ')}"/>`).join('')}${s.tuerme.map((t) => `<rect x="${t.kx + 0.15}" y="${t.ky + 0.15}" width=".7" height=".7"/>`).join('')}<g class="vform">${form}</g><circle class="vheld" cx="${zahl(h.x)}" cy="${zahl(h.y)}" r=".35"/></svg>`;
}

function stufe(h, i) {
  const v = h.veteran, st = v.stufen[i], l = v.auswahl(i), da = v.wahl[i], zeit = h.spiel.abgeschlossen < st.ab - 1, fehlt = v.fehlt(i), kopf = i === 0 ? `${h.grundfaehigkeit(v.d.faehigkeit).name} umbauen` : FRAGE[i];
  const karte = (k, n) => `<div class="eintrag vwahl"><span class="ding" style="--s:${da === n ? '#ffd24a' : '#666'}">${zeichen(k.zeichen, v.d.farbe)}</span><p><b class="gold">${k.name}</b><br>${k.text}${k.nachteil ? `<br><span class="fehlt">Nachteil: ${k.nachteil}</span>` : ''}${k.rat ? `<br><small>${k.rat}</small>` : ''}</p>${v.d.umbau[n]?.faehig?.[0]?.setz?.form && i === 0 ? flaeche(h, v.d.umbau[n]) : ''}${da === null ? knopf(n) : ''}</div>`;
  const knopf = (n) => { const g = v.sperre(i, n); return zeit ? '' : `<button data-a="veteran" data-w="${i}" data-w2="${n}" class="gruen" ${v.geht(i, n) ? '' : 'disabled'}>${g ?? (Object.keys(fehlt).length ? fehltText(fehlt) : `Wählen für ${kosten(st)}`)}</button>`; };
  if (da !== null) return `<h3>${kopf}</h3>${karte(l[da], da)}${v.korrigiert ? '' : `<p class="zeile"><button data-a="vzurueck" data-w="${i}" ${h.spiel.zustand === 'bauen' ? '' : 'disabled'}>Zurücknehmen</button><small>Einmal je Held und Partie, die Kosten kommen ganz zurück.</small></p>`}`;
  return `<h3>${kopf} <small>${zeit ? `ab der Pause vor Welle ${st.ab}, ` : ''}${kosten(st)}</small></h3>${l.map(karte).join('')}`;
}
/** Der ganze Bereich. Vor der ersten Freigabe zugeklappt. */
export function veteranenbereich(h) {
  const v = h.veteran; if (!v?.d) return ''; const offen = h.spiel.abgeschlossen >= v.stufen[0].ab - 1, n = v.wahl.filter((w) => w !== null).length;
  return `<details class="veteran" ${offen ? 'open' : ''}><summary>Veteran <small>${offen ? `${n} von 3 gewählt` : `ab der Pause vor Welle ${v.stufen[0].ab}`}</small></summary><p class="tipp">Drei späte Entscheidungen, nur für diese Partie. Du musst nichts nehmen, sie bleiben offen.</p>${[0, 1, 2].map((i) => stufe(h, i)).join('')}</details>`;
}
export function tueVeteran(h, a, i, n) {
  if (a === 'vzurueck') { const r = h.veteran.korrigiere(i); return r.ok ? 'Zurückgenommen, alles kommt zurück' : r.grund; }
  const r = h.veteran.waehle(i, n); return r.ok ? `Gewählt: ${h.veteran.auswahl(i)[n].name}` : r.fehlt ? fehltText(r.fehlt) : r.grund;
}

/** Melias Umbau „Zwei Stimmen“: am Turm festlegen, ob er das Kriegslied bekommt. */
export const liedheld = (s, t) => (t.daten.typ && !t.daten.held ? s.helden.find((h) => h.veteran.wahl[0] !== null && h.veteran.d.umbau[h.veteran.wahl[0]].faehig?.[0]?.setz?.nurZwei) ?? null : null);
export const liedfeld = (s, t) => { const h = liedheld(s, t); if (!h) return ''; const an = h.veteran.singt(t); return `<section class="schritt"><h2>Kriegslied von ${h.daten.name}</h2><p>${an ? 'Dieser Turm bekommt das Lied.' : `Gewählt: ${h.veteran.lied.length} von 2 Türmen.`} Er muss beim Singen in Reichweite stehen.</p><div class="menge"><button data-lied>${an ? 'Lied wegnehmen' : 'Lied hierher'}</button></div></section>`; };
