// Gegnerbuch, Wellenvorschau und Übung. Bilder kommen aus denselben Figuren wie auf dem Feld, Zahlen aus gegner.json und kampf.json.
import { nenne } from './regeln.js';
import { zeichen } from './zeichen.js';
import { gegner as male2d } from './figuren.js';
const $ = (id) => document.getElementById(id), komma = (n) => `${Math.round(n * 100) / 100}`.replace('.', ',');
/** Diese Werte sind Anteile und stehen als Prozent im Text. */
const ANTEIL = new Set(['minder', 'heilt', 'schwelle', 'schild', 'phase', 'bremst', 'lp']);

/** Der genaue Satz zu einer Fähigkeit, {name} wird durch den Wert aus den Daten ersetzt. */
export function genau(d) {
  const k = d.kann ?? d.koennen ?? {}; return (d.genau ?? '').replace(/\{(\w+)\}/g, (_, n) => { const v = k[n]; if (v === undefined) throw new Error(`${d.name}: ${n} fehlt`); return ANTEIL.has(n) || (n === 'tempo' && v < 1) ? `${Math.round(v * 100)}\u00a0%` : komma(v); });
}
/** In welchen der festen Wellen kommt er vor? */
export const wellenVon = (daten, art) => daten.wellen.wellen.flatMap((w, i) => (w.some((g) => g.art === art) ? [i + 1] : []));
/** Angriffsarten, die gegen seine Rüstung mehr oder weniger ausrichten, mit passenden Türmen. */
export function rat(daten, d) {
  const { matrix, angriff } = daten.kampf, namen = (typ) => Object.values(daten.tuerme).filter((t) => t.typ === typ && !t.kombi && t.name && (!d.flug || t.luft)).slice(0, 3).map((t) => t.name).join(', '), l = Object.entries(matrix).filter(([k]) => !['held', 'chaos'].includes(k) && (!d.immun || k !== 'magie')).map(([k, v]) => [k, v[d.ruestung]]);
  const wort = ([k, v]) => `${angriff[k]} ${Math.round(v * 100)}\u00a0%${namen(k) ? ` (${namen(k)})` : ''}`; return { gut: l.filter(([k, v]) => v > 1 && namen(k)).sort((a, b) => b[1] - a[1]).map(wort), schwach: l.filter(([, v]) => v < 0.75).sort((a, b) => a[1] - b[1]).map(([k]) => angriff[k]) };
}
/** Bosse, die man üben kann: die großen aus dem Endlosspiel. */
export const uebbar = (daten, art) => daten.endlos.bosse.gross.includes(art);

const fertig = new Map();
/** Bild eines Gegners als <img>, einmal gemalt und dann behalten. Leer, solange die Modelle noch laden. */
export function portrait(app, art, klasse = '') {
  const b = app.bild, k = `${b?.gegnerbild ? 3 : 2}-${art}`; if (!fertig.has(k)) {
    const c = document.createElement('canvas'); c.width = c.height = 160; if (b?.gegnerbild) { if (!b.gegnerbild(c, art)) return ''; } else { const d = app.daten.gegner[art], g = c.getContext('2d'), m = 62 / Math.max(26, d.gross * 64); g.translate(80, 92); g.scale(m, m); male2d(g, { art, daten: d, winkel: 0, phase: 0, bremse: 1, lp: 1, maxLp: 1 }, 0); }
    fertig.set(k, c.toDataURL());
  } return `<img class="gbild ${klasse}" src="${fertig.get(k)}" alt="" draggable="false">`;
}

/** Das Bild, wenn es schon gemalt ist, sonst ein leerer Platz. Den füllt das Gegnerbuch in den nächsten Bildern. */
const platzhalter = (app, art) => (!app.maleNach || fertig.has(`3-${art}`) || !app.bild?.gegnerbild ? portrait(app, art) : `<i class="gbild gwartet" data-bild="${art}"></i>`);

/** Malt das Bild im Voraus. Zurück kommt es erst, wenn der Browser Zeit hat, das Spiel wartet nicht darauf. */
export function bereitePortrait(app, art) {
  const b = app.bild, k = `3-${art}`; if (!b?.gegnerbild || fertig.has(k)) return; const c = document.createElement('canvas'); c.width = c.height = 160;
  if (b.gegnerbild(c, art)) c.toBlob((d) => { if (!d) return; const l = new FileReader(); l.onload = () => { if (!fertig.has(k)) fertig.set(k, l.result); }; l.readAsDataURL(d); });
}

/** Vorschau einer Welle: Figur, Anzahl, Name, Fähigkeit und was dagegen hilft. */
export const vorschau = (app, plan, kurz = false) => plan.map((g) => { const d = app.daten.gegner[g.art]; return `<div class="gzeile">${portrait(app, g.art)}<p><b>${g.anzahl > 1 ? `${g.anzahl} × ` : ''}${nenne(d, g.anzahl)}</b> <i>${d.eigenschaft}</i>${kurz && !d.tipp ? '' : `<br>${d.tipp}`}</p></div>`; }).join('');

export class Gegnerbuch {
  constructor(app, ui) { this.app = app; this.ui = ui; }
  /** Alle Arten in drei Gruppen. Wer nur als Teil eines Bosses vorkommt, steht bei den Bossen. */
  gruppen() {
    const g = this.app.daten.gegner, gross = this.app.daten.endlos.bosse.gross, brut = new Set(gross.map((k) => g[k].koennen.gegner).filter(Boolean)); for (const k in g) if (g[k].ding) brut.add(k);
    const l = Object.keys(g); return [['Gegner', l.filter((k) => !g[k].leben && !brut.has(k))], ['Bosse', l.filter((k) => g[k].leben && !gross.includes(k))], ['Große Bosse und ihr Gefolge', [...gross, ...brut]]];
  }
  zeige(art = null, her = null) {
    const w = this.ui.auswahl, { daten: d } = this.app, s = this.app.spiel, naechste = s.endlos.plan(s.welle + 1)?.[0]?.art; if (her) this.her = her; const wahl = art ?? (this.app.laeuft && naechste) ?? 'ghul';
    w.oeffne('Gegnerbuch', 'Wer kommt, was er kann und was dagegen hilft. Das Spiel wartet.', 'gegnerbuch'); w.her = this.her;
    $('wkarten').innerHTML = `<div id="gdetail"></div>${this.gruppen().map(([t, l]) => `<h2>${t}</h2><nav>${l.map((k) => `<button data-art="${k}">${platzhalter(this.app, k)}<span>${d.gegner[k].name.split(',')[0]}</span></button>`).join('')}</nav>`).join('')}`;
    for (const b of $('wkarten').querySelectorAll('nav button')) b.onclick = () => { this.waehle(b.dataset.art); $('wahl').firstElementChild.scrollTop = 0; }; this.waehle(wahl);
    this.halt?.(); this.halt = this.app.maleNach?.([...$('wkarten').querySelectorAll('nav .gwartet')].map((q) => () => { if (q.isConnected) q.outerHTML = portrait(this.app, q.dataset.bild); }));
  }
  waehle(art) {
    const { daten: d } = this.app, g = d.gegner[art], r = rat(d, g), w = wellenVon(d, art), gross = uebbar(d, art); for (const b of $('wkarten').querySelectorAll('nav button')) { b.classList.toggle('an', b.dataset.art === art); b.ariaPressed = b.dataset.art === art; }
    const wo = g.ding ? 'Nur bei Skara' : d.endlos.bosse.gross.some((k) => d.gegner[k].koennen.gegner === art) ? 'Nur bei der Brutmutter' : gross ? 'Im Endlosspiel alle zehn Wellen einer der großen Bosse' : w.length > 6 ? `Ab Welle ${w[0]} immer wieder` : `Welle ${w.join(', ').replace(/, (\d+)$/, ' und $1')}`;
    $('gdetail').innerHTML = `${portrait(this.app, art, 'gross')}<div><h3>${g.name}</h3><p class="geigen">${g.eigenschaft} · Rüstung ${d.kampf.ruestung[g.ruestung].toLowerCase()} · ${g.tempo >= 1.6 ? 'schnell' : g.tempo >= 1.1 ? 'mittleres Tempo' : g.tempo ? 'langsam' : 'steht still'}${g.leben ? ` · kostet ${g.leben} Leben` : ''}</p><p class="rat">${g.tipp}</p>${g.genau ? `<p>${genau(g)}</p>` : ''}${r.gut.length ? `<p><b>Stark dagegen:</b> ${r.gut.join(', ')}</p>` : ''}${r.schwach.length ? `<p><b>Schwach:</b> ${r.schwach.join(', ')}</p>` : ''}<p class="gwo">${wo}</p>${gross ? '<button id="guebe" class="gruen">Diesen Boss üben</button>' : ''}</div>`;
    if (gross) $('guebe').onclick = () => { const her = this.her; this.ui.auswahl.her = null; this.ui.auswahl.schliesse(); this.app.uebe(art, her); };
  }
}

/** Karte vor der ersten Begegnung, einmal je Gerät. */
export function stelleVor(app, ui) {
  const s = app.spiel, plan = s.endlos.plan(s.welle + 1); if (!plan || s.uebung) return; for (const g of plan) { const d = app.daten.gegner[g.art]; if (!d.kann && !uebbar(app.daten, g.art)) continue; if (!app.einmal(`kennt-${g.art}`)) continue;
    ui.funde.zeige({ id: `gegner-${g.art}`, bild: portrait(app, g.art) || zeichen('schaedel', '#ff8a6a'), name: `<b>Neu in Welle ${s.welle + 1}: ${d.name}</b>`, text: d.tipp, zusatz: d.eigenschaft, lang: true }); }
}
