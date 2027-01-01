// Die Seite „Steine“: Vorrat, Kaufen und Herstellen, dazu alle Türme mit ihren Plätzen.
import { ROEM } from './ausbau.js';
import { zeichen } from './zeichen.js';
import { steinbild } from './wahl.js';
import { liesStein } from './edelsteine.js';
const RANG = ROEM;

export function seiteSteine(f) {
  const s = f.app.spiel, d = f.app.daten, e = s.steine, q = d.edelsteine, art = f.steinart ??= 'rubin', farbe = (c) => q.arten[liesStein(c).art].farbe, tuerme = e.traeger(), frei = tuerme.reduce((n, t) => n + e.plaetze(t) - t.steine.filter(Boolean).length, 0), preis = e.preis;
  return `<p class="zeile zweier"><button class="gruen" data-a="passend" ${e.zahl && tuerme.length ? '' : 'disabled'}>Passend einsetzen</button><button data-a="alleeins" ${e.liste.some((c) => e.vorrat[c] >= 3 && liesStein(c).guete < q.guete.length) ? '' : 'disabled'}>Alle verschmelzen</button></p>
    <h2>Vorrat ${e.zahl}</h2>${e.liste.map((c) => `<div class="eintrag rune">${steinbild(d, c)}<p><b style="color:${farbe(c)}">${e.name(c)}</b> × ${e.vorrat[c]}<br>${e.text(c)}</p><span class="taten">${liesStein(c).guete < q.guete.length ? `<button data-a="rstein" data-w="${c}" ${e.vorrat[c] < 3 ? 'disabled' : ''}>3 werden 1</button>` : ''}${e.veredelPreis(c) ? `<button data-a="steinhoch" data-w="${c}" ${(s.held?.splitter ?? 0) >= e.veredelPreis(c) ? '' : 'disabled'} aria-label="${e.name(c)} veredeln">Veredeln <b class="splitter">${zeichen('splitter', '#9ad8ff')}${e.veredelPreis(c)}</b></button>` : ''}</span></div>`).join('') || '<p class="tipp">Gerade keiner da. Jede geschaffte Welle bringt einen, Bosse und Anführer bringen mehr.</p>'}
    <h2>Neuer Stein</h2><div class="steinarten" role="group" aria-label="Steinart">${Object.keys(q.arten).map((k) => `<button data-a="steinart" data-w="${k}" class="${k === art ? 'an' : ''}" aria-pressed="${k === art}" aria-label="${q.arten[k].name}">${steinbild(d, `${k}1`)}</button>`).join('')}</div>
    <p class="tipp"><b style="color:${q.arten[art].farbe}">${e.name(`${art}1`)}:</b> ${e.text(`${art}1`)}</p>
    <p class="zeile zweier"><button data-a="steinkauf" ${s.gold >= preis ? '' : 'disabled'}>Kaufen <b class="gold">${preis}</b></button><button data-a="steinwerk" ${(s.held?.splitter ?? 0) >= q.herstellen ? '' : 'disabled'}>Herstellen <b class="splitter">${zeichen('splitter', '#9ad8ff')}${q.herstellen}</b></button></p>
    <h2>Türme mit Platz: ${frei} frei</h2>${tuerme.map((t) => `<button class="steinturm" data-a="steinturm" data-w="${s.tuerme.indexOf(t)}"><span>${t.daten.name} ${RANG[t.stufe]}${t.plus ? ` +${t.plus}` : ''}</span>${Array.from({ length: e.plaetze(t) }, (_, i) => steinbild(d, t.steine[i])).join('')}</button>`).join('') || '<p class="tipp">Ab Stufe II fasst ein Turm einen Stein, ab Stufe V zwei.</p>'}`;
}

/** Führt eine Tat dieser Seite aus und liefert den Satz dazu. */
export function tueSteine(f, a, w) {
  const s = f.app.spiel, e = s.steine; let r;
  if (a === 'steinart') { f.steinart = w; return ''; }
  if (a === 'rstein') { r = e.verschmelze(w); return r.ok ? `Neu: ${e.name(r.code)}` : r.grund; }
  if (a === 'steinhoch') { r = e.veredle(w); return r.ok ? `Veredelt: ${e.name(r.code)}` : r.grund; }
  if (a === 'alleeins') { const n = e.verschmelzeAlle(); return n ? `${n} ${n > 1 ? 'bessere Steine' : 'besserer Stein'}` : 'Dafür brauchst du drei gleiche'; }
  if (a === 'passend') { const n = e.setzeAlle(); return n ? `${n} ${n > 1 ? 'Steine' : 'Stein'} eingesetzt` : 'Es gibt nichts zu verbessern'; }
  if (a === 'steinkauf' || a === 'steinwerk') { r = a === 'steinkauf' ? e.kaufe(f.steinart) : e.stelleHer(f.steinart); return r.ok ? `Neu: ${e.name(r.code)}` : r.grund; }
  if (a === 'steinturm') { const t = s.tuerme[+w]; if (t) f.ui.auswahl.steine(t); return ''; }
  return null;
}
