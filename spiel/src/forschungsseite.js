// Die Forschungsseite der Schmiede: vier Zweige, Stufen, Wahlen nebeneinander. Zeigt nur an, gerechnet wird in forschung.js.
import { zeichen } from './zeichen.js';
import { proz } from './teiltexte.js';

const ZWEIGE = { bau: ['Baukunst', 'Türme werden billiger'], krieg: ['Kriegskunst', 'Türme machen mehr Schaden'], lehre: ['Turmlehren', 'Türme lernen etwas Neues'], stadt: ['Stadt', 'Gold und Erfahrung'] };
const WAHL = { bauabschluss: 'Abschluss: wähle eins von zwei', schule: 'Waffenschule: wähle eine von drei', kriegsabschluss: 'Abschluss: wähle eins von zwei' };
/** Diese Zahlen sind Stück, Sekunden oder Felder, alle anderen Anteile. */
const ROH = new Set(['jeder', 'pause', 'felder']);
export const forschungstext = (d) => d.text.replace(/\{(\w+)\}/g, (_, k) => (ROH.has(k) ? `${d[k]}` : proz(d[k])));
const holz = (n) => `<b class="holz">${n}${zeichen('holz', '#d99a55')}</b>`;

/** Was die Stufe jetzt bringt und was die nächste brächte. */
export function wirkung(l, k) {
  const d = l.d[k], n = l.n(k); if (!d.wert || l.hoechstens(k) < 2) return ''; const an = (q) => (k === 'zinsen' ? `${proz(Math.min(q, d.spaetAb) * d.wert)} bis ${d.grenze[q - 1]} Gold` : proz(q * d.wert));
  return [n && `Jetzt ${an(n)}`, l.preis(k) && `${n ? 'danach' : 'Erste Stufe'} ${an(n + 1)}`].filter(Boolean).join(', ');
}
const punkte = (l, k) => { const m = l.hoechstens(k), n = l.n(k); return m === Infinity ? `<small>Stufe ${n}</small>` : m > 1 ? `<span class="fstufen" aria-label="Stufe ${n} von ${m}">${Array.from({ length: m }, (_, i) => `<i${i < n ? ' class="an"' : ''}></i>`).join('')}</span>` : ''; };
function karte(l, k, still) {
  const d = l.d[k], n = l.n(k), p = l.preis(k), zu = l.sperre(k), fehlt = p - l.spiel.holz, grund = p && (zu ? (zu === still ? '' : zu) : fehlt > 0 ? `Es ${fehlt > 1 ? 'fehlen' : 'fehlt'} noch ${fehlt} Holz` : ''), w = wirkung(l, k);
  return `<div class="fkarte${n ? ' an' : zu ? ' zu' : ''}"><span class="ding" style="--s:${n ? '#ffd24a' : '#666'}">${zeichen(d.zeichen, d.farbe)}</span><p><b>${d.name}</b>${punkte(l, k)}<span>${forschungstext(d)}</span>${w ? `<span class="fwert">${w}</span>` : ''}${grund ? `<span class="fgrund">${grund}</span>` : ''}</p><button data-a="forsche" data-w="${k}" ${!zu && p && fehlt <= 0 ? '' : 'disabled'} aria-label="${d.name} erforschen">${p ? holz(p) : '✓'}</button></div>`;
}

export function forschungsseite(f) {
  const s = f.app.spiel, l = s.lehre, r = l.r, arten = Object.keys(l.d), zweig = (z) => {
    const teile = []; let gruppe = null;
    for (const k of arten.filter((q) => l.d[q].zweig === z)) {
      const g = l.d[k].gruppe ?? null; if (g === gruppe && g) { teile.at(-1).push(k); continue; } gruppe = g; teile.push([k]);
    }
    return teile.map((t) => {
      const g = l.d[t[0]].gruppe; if (!g) return karte(l, t[0]); const frei = l.plaetze(g), da = l.gewaehlt(g).length, grund = t.map((k) => l.sperre(k)).find((q) => q?.startsWith('Erst ')) ?? '';
      const titel = g === 'lehre' ? `${da} von ${frei} gewählt${frei < r.lehren.frei + r.lehren.ab.length ? `. Weitere ab Welle ${r.lehren.ab.slice(Math.max(0, frei - r.lehren.frei)).join(' und ')}` : ''}` : WAHL[g];
      return `<div class="fgruppe"><h4>${titel}${grund ? `<small>${grund}</small>` : ''}</h4><div class="fwahl${t.length > 2 ? ' viele' : ''}">${t.map((k) => karte(l, k, grund)).join('')}</div></div>`;
    }).join('');
  };
  const zu = l.neuwahlHindernis, sicher = f.sicher === 'forschneu';
  return `<p class="tipp">Holz bringt jede geschaffte Welle, ab Welle ${r.holzextra.ab} jede ${{ 2: 'zweite', 3: 'dritte', 4: 'vierte' }[r.holzextra.alle]} eins mehr. Bosse bringen zwei extra. Du schaffst nicht alles, also such dir einen Weg aus.</p>${s.endlos.an ? '<p class="zeile"><span>Holz und Splitter kannst du jetzt auch tauschen.</span><button data-a="zurstube">Wechselstube</button></p>' : ''}
    ${Object.entries(ZWEIGE).map(([z, [name, satz]]) => `<section class="fzweig f-${z}"><h3>${name}<small>${satz}</small></h3>${zweig(z)}</section>`).join('')}
    <div class="zeile fneu"><span><b>Neu wählen</b><br>${zu ?? 'Gibt das Holz aller Wahlen zurück, einmal je Partie.'}</span><button data-a="forschneu" ${zu ? 'disabled' : ''}>${sicher ? 'Wirklich?' : 'Neu wählen'}</button></div>`;
}
