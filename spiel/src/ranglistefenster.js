// Fenster „Rangliste“: beste und letzte Partien, antippen zeigt Helden, Ausrüstung und Türme.
import { REGELSATZ, alteMarken, satzVon } from './rangliste.js';
import { heldbild } from './heldenzeilen.js';
import { werteVon } from './ausruestung.js';
import { wannText } from './plaetze.js';
const $ = (id) => document.getElementById(id), rein = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ENDE = { sieg: 'gewonnen', verloren: 'verloren', laeuft: 'noch offen' };
export const dauerText = (s) => (s < 60 ? 'unter 1 Minute' : s < 3600 ? `${Math.round(s / 60)} Minuten` : `${Math.floor(s / 3600)} Std. ${Math.round((s % 3600) / 60)} Min.`);

/** Ältere Regelsätze: Ihre Spiele bleiben stehen, zählen aber für sich. */
const FRUEHER = { 1: { titel: 'Vor Version 1.18', kurz: 'vor 1.18', text: 'Noch ohne Befehle der Wacht und Talente, deshalb getrennt gewertet.' }, 2: { titel: 'Vor den späten Talenten', kurz: 'ohne späte Talente', text: 'Noch ohne Meistertalente, dritte Art und Ausbau ab Welle 31, deshalb getrennt gewertet.' }, 3: { titel: 'Vor den eigenen Talentbäumen', kurz: 'alte Talente', text: 'Noch mit den alten Talentbäumen, deshalb getrennt gewertet.' } };
export class Ranglistefenster {
  constructor(app) {
    this.app = app; this.art = 'beste'; this.karte = ''; this.grad = ''; this.auf = null; $('gzu').onclick = () => this.schliesse(true);
    $('ginhalt').onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'art') { this.art = b.dataset.w; this.auf = null; } else this.auf = this.auf === b.dataset.w ? null : b.dataset.w; this.male(); };
    $('ginhalt').onchange = (e) => { if (e.target.dataset.f) { this[e.target.dataset.f] = e.target.value; this.auf = null; this.male(); } };
  }
  get offen() { return $('rang').classList.contains('an'); }
  zeige(danach) { this.danach = danach; this.auf = null; this.male(); $('rang').classList.add('an'); $('rang').firstElementChild.scrollTop = 0; }
  schliesse(zurueck) { $('rang').classList.remove('an'); if (zurueck) this.danach?.(); }

  male() {
    const { app } = this, d = app.daten, r = app.rangliste, l = r.zeilen({ art: this.art, karte: this.karte, grad: this.grad }), alt = alteMarken(app.bestwerte(), r.alle).filter((m) => (!this.karte || m.karte === this.karte) && (!this.grad || m.grad === this.grad));
    const ort = (e) => `${rein(d.karten[e.karte]?.name ?? 'Alte Karte')}, ${rein(d.wellen.grade[e.grad]?.name ?? '')}`, wahl = (f, name, o) => `<select data-f="${f}" aria-label="${name}"><option value="">${name}</option>${Object.entries(o).map(([k, q]) => `<option value="${k}"${this[f] === k ? ' selected' : ''}>${rein(q.name)}</option>`).join('')}</select>`;
    const koepfe = (e) => e.helden.filter((h) => d.helden.helden[h.id]).map((h) => heldbild(app, h.id)).join(''), v = r.vergleich();
    const oben = v ? `<p class="letztes">Letztes Spiel: <b>Welle ${v.letztes.welle}</b>, ${ort(v.letztes)}, ${wannText(v.letztes.wann)}. ${!v.bestes ? 'Hier hast du noch kein anderes Spiel zum Vergleichen.' : v.bestes.welle > v.letztes.welle ? `Dein bestes hier: Welle ${v.bestes.welle}.` : v.bestes.welle === v.letztes.welle ? 'Genauso weit wie dein bestes hier.' : `Das ist dein bestes hier, vorher Welle ${v.bestes.welle}.`}</p>` : '';
    $('ginhalt').innerHTML = `${oben}<div class="garten">${[['beste', 'Beste'], ['letzte', 'Letzte']].map(([k, n]) => `<button data-a="art" data-w="${k}" aria-pressed="${this.art === k}"${this.art === k ? ' class="an"' : ''}>${n}</button>`).join('')}</div><div class="garten">${wahl('karte', 'Alle Karten', d.karten)}${wahl('grad', 'Jede Schwierigkeit', d.wellen.grade)}</div>${
      l.map((e, i) => `${this.art === 'beste' && satzVon(e) < REGELSATZ && (!i || satzVon(l[i - 1]) !== satzVon(e)) ? `<h3>${FRUEHER[satzVon(e)].titel}</h3><p>${FRUEHER[satzVon(e)].text}</p>` : ''}<div class="rzeile"><button data-a="auf" data-w="${rein(e.lauf)}" aria-expanded="${this.auf === e.lauf}"><b class="rnr">${this.art === 'beste' ? l.slice(0, i + 1).filter((q) => satzVon(q) === satzVon(e)).length : i + 1}</b><span class="rkopf">${koepfe(e)}</span><span><b>Welle ${e.welle}</b> <i class="${e.ende}">${ENDE[e.ende] ?? ''}</i><small>${ort(e)}</small><small>${wannText(e.wann)}${satzVon(e) < REGELSATZ ? `, ${FRUEHER[satzVon(e)].kurz}` : ''}</small></span></button>${this.auf === e.lauf ? this.einzeln(e) : ''}</div>`).join('') || (alt.length ? '' : `<p>${r.alle.length ? 'Dazu gibt es noch kein Spiel.' : 'Noch kein Spiel. Nach der ersten geschafften Welle steht es hier.'}</p>`)}${
      alt.length ? `<h3>Von früher</h3><p>Datum und Aufstellung wurden damals noch nicht gespeichert.</p>${alt.map((m) => `<p class="alt"><b>Welle ${m.welle}</b> ${ort(m)}</p>`).join('')}` : ''}`;
  }
  einzeln(e) {
    const { daten: d } = this.app, g = d.gegenstaende, turm = ([art, weg, n]) => { const t = d.tuerme[art] ?? d.heldenbauten.bauten[art]; return t && `<li>${n} × ${rein(t.name)}${weg !== null && d.tuerme.wege[art]?.[weg] ? ` (${rein(d.tuerme.wege[art][weg].name)})` : ''}</li>`; };
    return `<div class="reinzeln">${e.helden.map((h) => `<p><b>${rein(d.helden.helden[h.id]?.name ?? 'Held')}, Stufe ${+h.stufe || 1}</b></p><ul>${(h.dinge ?? []).map((c) => { const t = werteVon(c, g.dinge, g); return t ? `<li>${rein(t.name)}</li>` : ''; }).join('') || '<li>ohne Ausrüstung</li>'}</ul>`).join('')}<p><b>Türme</b></p><ul>${e.tuerme.map(turm).filter(Boolean).join('') || '<li>keine</li>'}</ul><p>${e.leben} Leben übrig, gespielt: ${dauerText(e.dauer ?? 0)}</p></div>`;
  }
}
