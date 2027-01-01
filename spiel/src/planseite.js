// Die Vorschau „Ausrüstung planen“ in der Tasche: je Held vorher und nachher, jedes Teil einzeln an- und abwählbar. Gerechnet wird in ausruestungsplan.js.
import { bild, nameVon } from './teiltexte.js';
import { heldbild } from './heldenzeilen.js';
import { planUmkehrbar } from './ausruestungsplan.js';

const rund = (n) => Math.round(n).toLocaleString('de-DE'), WERTE = [['Schaden je Sekunde', (m) => m.kraft, rund], ['Leben', (m) => m.leben, rund], ['Rüstung', (m) => m.ruestung, (n) => n.toFixed(1).replace('.', ',')]];
/** Gewonnene und verlorene Set-Boni als Zeilen. */
export const setzeilen = (l) => l.map((q) => `<p class="setfolge ${q.gut ? 'gut' : 'schlecht'}">${q.gut ? 'Neu' : 'Verliert'}: ${q.name} ${q.von} → ${q.zu} Teile, ${q.text}</p>`).join('');

export function planseite(f) {
  const p = f.plan, h = f.held, ohne = [...p.ohne], held = (q) => {
    const werte = WERTE.map(([name, wert, text]) => [name, text(wert(q.vor)), text(wert(q.nach)), wert(q.nach) - wert(q.vor)]).filter(([, a, b]) => a !== b);
    return `<section class="plan"><h2>${heldbild(f.app, q.held.id)}${q.held.daten.name}</h2>${q.teile.length ? `<ul class="planwerte">${werte.map(([n, a, b, d]) => `<li>${n}<b class="${d > 0 ? 'gut' : 'schlecht'}">${a} → ${b}</b></li>`).join('')}</ul>${setzeilen(q.saetze)}
      ${q.teile.map((t) => `<div class="tzeile"><button disabled>${bild(h, t.code)}<span>${nameVon(h, t.code)}<small>${t.von ? (['Lager', 'Fundkiste'].includes(t.von) ? `aus ${t.von === 'Lager' ? 'dem Lager' : 'der Fundkiste'}` : `von ${t.von}`) : ''}${t.statt ? `, statt ${h.ding(t.statt).name}` : ', auf einen freien Platz'}${t.garnitur ? '<br>Gehört auch zur anderen Garnitur' : ''}</small></span></button><button class="legt" data-a="planweg" data-w="${t.code}" aria-label="${h.ding(t.code).name} weglassen">Weglassen</button></div>`).join('')}` : '<p class="tipp">Trägt schon das Beste.</p>'}</section>`;
  };
  return [`<div class="plankopf"><h2>Ausrüstung planen</h2><p class="tipp">${p.zahl ? 'Das ist eine Vorschau, noch ist nichts angelegt. Alte Teile gehen ins Lager.' : ohne.length ? 'Ohne die weggelassenen Teile bleibt alles, wie es ist.' : 'Besser geht es mit deinen Teilen gerade nicht.'}</p></div>`, ...p.helden.map(held),
    ohne.length ? `<section class="plan"><h2>Weggelassen</h2>${ohne.map((c) => `<div class="tzeile"><button disabled>${bild(h, c)}<span>${nameVon(h, c)}<small>bleibt liegen</small></span></button><button class="legt" data-a="planweg" data-w="${c}" aria-label="${h.ding(c).name} doch anlegen">Doch anlegen</button></div>`).join('')}</section>` : '',
    `<div class="planfuss"><button data-a="planzu">Abbrechen</button><button class="gruen" data-a="plannimm" ${p.zahl ? '' : 'disabled'}>${p.zahl ? `${p.zahl} ${p.zahl > 1 ? 'Teile' : 'Teil'} anlegen` : 'Nichts anzulegen'}</button></div>`];
}
/** Knöpfe neben der Figur: gleich anlegen, vorher ansehen, zurücknehmen. */
export const planknoepfe = (f) => `<button data-a="bestes">Beste anlegen</button>${planUmkehrbar(f.app.spiel, f.rueck) ? '<button data-a="planrueck">Zurücknehmen</button>' : '<button data-a="plan">Vorher ansehen</button>'}`;
