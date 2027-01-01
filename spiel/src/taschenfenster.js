// Die Tasche: Figur mit neun Plätzen ringsum, Reiter Neu, Besser und Alles, Lager, Fundkiste und das flache Infofeld. Zeigt nur an, getan wird in heldenfenster.js.
import { zeichen } from './zeichen.js';
import { lies } from './ausruestung.js';
import { bild, nameVon, werteText, satzText, komma } from './teiltexte.js';
import { besterWechsel, wechsel } from './bewertung.js';
import { heldbild, kurz } from './heldenzeilen.js';
import { sockelfeld, splitter } from './schmiedefenster.js';
import { hilftWem, kandidaten, neue } from './schnellzugriff.js';
import { setfolge } from './ausruestungsplan.js';
import { planknoepfe, planseite, setzeilen } from './planseite.js';

const schlicht = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Reihenfolge der Plätze zum Vorlesen: Kopf, Waffe, Rüstung und so weiter. Wo sie stehen, sagt stil.css. */
const PUPPE = [1, 0, 2, 7, 3, 8, 4, 6, 5];
const FUND = [['0', 'behalten'], ['1v', 'Gewöhnliches verkaufen'], ['2v', 'bis Ungewöhnlich verkaufen'], ['1z', 'Gewöhnliches zerlegen'], ['2z', 'bis Ungewöhnlich zerlegen']];
const punkt = (h, c) => (c && h.neu.has(c) ? '<i class="frisch" aria-label="neu"></i>' : '');
const zahlen = (w, n = 3) => { const z = kurz(w, n), dazu = w.gewinnt ? (w.verliert ? 'tauscht die Sonderwirkung' : 'dazu eine Sonderwirkung') : w.verliert ? 'verliert eine Sonderwirkung' : ''; return [z, dazu].filter(Boolean).join(', ') || 'kaum anders'; };

/** Alles aus Lager und Fundkiste mit seiner Stelle. */
const vorrat = (h) => ['lager', 'kiste'].flatMap((ort) => h[ort].map((c, i) => ({ c, ort, i }))).filter((q) => q.c);

/** Eine Zeile: Bild und Unterschied wählen das Teil aus, der Knopf legt es gleich an. */
function zeile(f, { c, ort, i, held, w }) {
  const h = f.held, s = f.app.spiel, an = f.wahl?.ort === ort && f.wahl.i === i, zwei = s.helden.length > 1, gut = w && w.urteil !== 'schlechter' && w.plus > 0;
  return `<div class="tzeile${an ? ' an' : ''}"><button data-a="platz" data-o="${ort}" data-w="${i}" aria-label="${h.ding(c).name} ansehen">${bild(h, c)}${punkt(h, c)}<span>${nameVon(h, c)}<small>${w ? zahlen(w) : h.ding(c).lesbar ? 'Zum Lesen' : 'Hilft gerade keinem'}</small></span></button>${w ? `<button class="legt${gut ? ' gruen' : ''}" data-a="nimm" data-o="${ort}" data-w="${i}" data-w2="${s.helden.indexOf(held)}:${w.platz}">${zwei ? heldbild(f.app, held.id) : ''}Anlegen</button>` : ''}</div>`;
}

/** Was unter dem gewählten Reiter liegt, als Zeilen. Bei „Alles“ ohne gewählten Platz null, dann stehen Kacheln da. */
function zeilen(f) {
  const h = f.held, s = f.app.spiel, ziel = f.lagerfilter.stelle;
  if (ziel !== null) return vorrat(h).filter((q) => h.plaetzeFuer(q.c).includes(ziel)).map((q) => ({ ...q, held: h, w: wechsel(h, q.c, ziel) })).sort((a, b) => b.w.plus - a.w.plus);
  if (f.reiter === 'besser') return kandidaten(s).map((k) => ({ ...vorrat(h).find((q) => q.c === k.code), held: k.held, w: k.w }));
  if (f.reiter === 'neu') { const l = neue(h); return vorrat(h).filter((q, n, a) => l.includes(q.c) && a.findIndex((z) => z.c === q.c) === n).map((q) => { const k = hilftWem(s, q.c); return { ...q, held: k?.held, w: k?.w }; }).sort((a, b) => (b.w?.plus ?? -1) - (a.w?.plus ?? -1)); }
  return null;
}

/** Name, Güte und die wichtigsten Werte eines Teils in einer Spalte. */
const spalte = (f, c, titel) => { const h = f.held; return `<div>${c ? `${bild(h, c)}<p>${titel ? `<small>${titel}</small> ` : ''}${nameVon(h, c)}<span>${werteText(h, c)}</span></p>` : '<p class="frei">Kommt auf einen freien Platz</p>'}</div>`; };

/** Das flache Feld unten zum gewählten Teil. */
function info(f) {
  const h = f.held, g = f.daten, s = f.app.spiel, w = f.wahl, c = w && h[w.ort][w.i], d = c && h.ding(c);
  if (f.mehr) return f.mehrfeld();
  if (!d && !h.lager.some(Boolean)) return '';
  if (!d) return '<p class="tipp">Tippe auf einen Platz oben, dann siehst du nur, was darauf passt. Doppelt tippen legt ein Teil gleich an oder ab.</p>';
  if (f.sockel !== null) return `<div class="info fest"><p>${nameVon(h, c)}</p>${sockelfeld(f, c)}</div>`;
  const trage = w.ort === 'tasche', zu = lies(c).schloss, stelle = f.lagerfilter.stelle, q = !trage && d.platz ? (stelle !== null && h.plaetzeFuer(c).includes(stelle) ? wechsel(h, c, stelle) : besterWechsel(h, c)) : null, andere = s.helden.filter((e) => e !== h);
  const knopf = (e, r, haupt) => (r ? `<button class="${haupt && r.urteil !== 'schlechter' ? 'gruen' : ''}" data-a="nimm" data-o="${w.ort}" data-w="${w.i}" data-w2="${s.helden.indexOf(e)}:${r.platz}">${andere.length ? heldbild(f.app, e.id) : ''}<span>${andere.length ? `<small>für</small>${e.daten.name}` : 'Anlegen'}</span></button>` : '');
  const gross = trage ? `<button data-a="schiebe"><span>Ins Lager</span></button>${andere.map((e) => knopf(e, besterWechsel(e, c), false)).join('')}` : d.lesbar ? '<button class="gruen" data-a="lies"><span>Lesen</span></button>' : `${knopf(h, q, true)}${andere.map((e) => { const r = besterWechsel(e, c); return knopf(e, r, r?.plus > 0.02); }).join('')}`;
  const orte = q ? h.plaetzeFuer(c).filter((o) => o !== q.platz && h.tasche[o]) : [], klein = d.platz ? `<button data-a="schuetze" class="eck${zu ? ' an' : ''}" aria-pressed="${zu}" aria-label="${zu ? 'Schutz aufheben' : 'Vor Verkauf schützen'}">${zeichen('schloss', zu ? '#ffd24a' : '#fff')}</button><button data-a="zerlegeeins" ${zu ? 'disabled' : ''}>${f.sicher === 'zerlegeeins' ? 'Wirklich?' : 'Zerlegen'}<br>${splitter(`+${h.werk.splitterVon(c)}`)}</button>` : '';
  return `<div class="info fest neu${f.voll ? ' voll' : ''}"><div class="paar">${spalte(f, c, w.ort === 'kiste' ? 'Kiste:' : '')}${q ? spalte(f, q.alt, 'trägt:') : ''}</div>${q ? `<p class="unter">${zahlen(q, 4)}</p>${setzeilen(setfolge(h, c, q))}` : ''}
    ${f.voll ? `<div class="alles">${!trage && andere.length ? `<ul class="planwerte">${s.helden.filter((e) => e !== h).map((e) => [e, besterWechsel(e, c)]).filter(([, r]) => r).map(([e, r]) => `<li>${e.daten.name}<span>${zahlen(r, 2)}</span></li>`).join('')}</ul>` : ''}<p>${g.seltenheit[d.seltenheit].name}${d.platz ? `, ${g.platznamen[d.platz]}` : ''}${satzText(h, c)}${f.eignung(lies(c).basis)}</p>${d.platz ? sockelfeld(f, c) : ''}<p class="zeile">${orte.map((o) => `<button data-a="nimm" data-o="${w.ort}" data-w="${w.i}" data-w2="${s.helden.indexOf(h)}:${o}">Statt ${h.ding(h.tasche[o]).name}</button>`).join('')}${d.platz && w.ort !== 'kiste' ? '<button data-a="zurschmiede" data-w="veredeln">Schmiede</button>' : ''}<button data-a="verkaufe" ${zu ? 'disabled' : ''}>${f.sicher === 'verkaufe' ? 'Wirklich?' : 'Verkaufen'} <b class="gold">+${h.wertVon(c)}</b></button></p></div>` : ''}
    <div class="gross">${gross}${klein.replaceAll('<button', '<button data-klein')}<button data-klein data-a="voll" aria-expanded="${!!f.voll}">${f.voll ? 'Weniger' : 'Mehr'}</button></div></div>`;
}

/** Seltener Gebrauchtes hinter einem Knopf: sortieren, nach Güte zeigen, mehrere zerlegen, was mit neuen Funden passiert. */
function werkzeug(f) {
  const h = f.held, g = f.daten, s = f.app.spiel, fi = f.lagerfilter, wahl = (a, name, l, an) => `<select ${a} aria-label="${name}">${l.map(([v, n]) => `<option value="${v}" ${v === an ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return `<div class="werkzeug"><input class="buchsuche breit" type="search" data-lagersuche placeholder="Suchen: Name, Set, Platz oder Träger" aria-label="Teile suchen nach Name, Set, Platz oder Träger" autocomplete="off" autocapitalize="off" spellcheck="false"><button data-a="mehr">Mehrere zerlegen</button>${h.werk.letztes ? `<button data-a="zurueck" ${h.werk.hindernisZurueck ? 'disabled' : ''}>Zerlegen zurücknehmen</button>` : ''}
    <label>Sortieren${wahl('data-sortiere="1"', 'Lager sortieren', [['', 'wählen'], ['platz', 'nach Platz'], ['guete', 'nach Wert'], ['seltenheit', 'nach Güte']], '')}</label>
    <label>Zeigen${wahl('data-filter="seltenheit"', 'Nach Güte zeigen', [['', 'jede Güte'], ...Object.entries(g.seltenheit).map(([k, q]) => [k, q.name]), ['sonst', 'nur Folianten']], fi.seltenheit)}</label>
    <label>Neue Funde${wahl('data-fund="1"', 'Neue Funde', FUND, s.filter ? `${s.filter}${s.zerlegtFund ? 'z' : 'v'}` : '0')}</label></div>`;
}

export function seiteTasche(f) {
  if (f.plan) return planseite(f);
  const h = f.held, g = f.daten, s = f.app.spiel, w = f.wahl, fi = f.lagerfilter, da = h.lager.filter(Boolean).length, liegt = s.beute.aktiv.length;
  const platz = (i) => { const k = h.tasche[i], art = h.plaetze[i], an = fi.stelle === i || (w?.ort === 'tasche' && w.i === i); return `<button class="fach p${i}${an ? ' an' : ''}" data-a="platz" data-o="tasche" data-w="${i}" aria-label="${g.platznamen[art]}: ${k ? h.ding(k).name : 'leer'}">${k ? bild(h, k) : `<span class="ding leer">${zeichen(g.platzzeichen[art], '#8d816d')}<small>${g.platznamen[art]}</small></span>`}</button>`; };
  const saetze = Object.entries(h.satz.zahl), auf = f.auf.has('sets') && saetze.length, sets = saetze.map(([k, n]) => { const q = g.saetze[k]; return `<li style="--s:${q.farbe}"><b>${q.name} ${n}/3</b>${Object.entries(q.boni).map(([ab, b]) => `<span class="${n >= +ab ? 'gilt' : ''}">${ab} Teile: ${b.text}</span>`).join('')}</li>`; }).join('');
  const wert = (n, v) => `<li>${n}<b>${v}</b></li>`, garnitur = [0, 1].map((n) => `<button data-a="garnitur" data-w="${n}" class="${h.garnitur === n ? 'an' : ''}" aria-pressed="${h.garnitur === n}">Garnitur ${n + 1}</button>`).join('');
  const kopf = `<div class="tkopf"><div class="anzug"><div class="puppe"><canvas id="puppe" width="372" height="480"></canvas>${PUPPE.map(platz).join('')}</div>
    <div class="rechts"><div class="doppel" role="group" aria-label="Garnitur">${garnitur}</div>${planknoepfe(f)}<ul class="kurz">${wert('Schaden', Math.round(h.schaden))}${wert('je Sekunde', komma(1 / h.intervall, 2))}${wert('Leben', Math.round(h.maxLp))}${wert('Rüstung', komma(h.ruestung))}</ul>${saetze.length ? `<button class="satzkurz" data-a="klappe" data-w="sets" aria-expanded="${!!auf}" aria-label="Sets ansehen">${saetze.map(([k, n]) => `<span style="--s:${g.saetze[k].farbe}">${g.saetze[k].name} ${n}/3</span>`).join('')}</button>` : ''}</div></div>${auf ? `<ul class="sets">${sets}</ul>` : ''}
    <div class="lagerkopf tat3"><h2>Lager ${da}/${h.lager.length}</h2><button data-a="raeume">Aufräumen</button><button data-a="werkzeug" aria-expanded="${!!f.werkzeug}">Mehr ${f.werkzeug ? '▴' : '▾'}</button></div>${f.werkzeug && !f.mehr ? werkzeug(f) : ''}</div>`;
  const l = f.mehr || fi.suche ? null : zeilen(f), reiter = [['neu', `Neu <small>${neue(h).length}</small>`], ['besser', `Besser <small>${kandidaten(s).length}</small>`], ['alles', 'Alles']];
  const leiste = f.mehr ? '' : `<div class="reiter" role="group" aria-label="Lager zeigen">${reiter.map(([k, n]) => `<button data-a="reiter" data-w="${k}" class="${fi.stelle === null && f.reiter === k ? 'an' : ''}" aria-pressed="${fi.stelle === null && f.reiter === k}">${n}</button>`).join('')}${fi.stelle !== null ? `<button data-a="reiter" data-w="${f.reiter}" class="an" aria-label="Alles statt nur ${g.platznamen[h.plaetze[fi.stelle]]} zeigen">${g.platznamen[h.plaetze[fi.stelle]]} ✕</button>` : ''}</div>`;
  const worte = schlicht(fi.suche ?? '').split(/\s+/).filter(Boolean), findet = (c, wer = '') => { const d = c && h.ding(c), t = d && schlicht([d.name, d.satz && g.saetze[d.satz].name, d.platz && g.platznamen[d.platz], g.seltenheit[d.seltenheit].name, wer].filter(Boolean).join(' ')); return !!d && worte.every((q) => t.includes(q)); }, getragen = worte.length ? s.helden.flatMap((e) => e.tasche.filter((c) => c && findet(c, e.daten.name)).map((c) => `<li>${bild(h, c)}<span>${nameVon(h, c)}<small>trägt ${e.daten.name}</small></span></li>`)) : [];
  const zeigt = (c) => (!worte.length || findet(c)) && (!fi.seltenheit || (c && (fi.seltenheit === 'sonst' ? !h.ding(c).platz : h.ding(c).seltenheit === fi.seltenheit))), fach = (ort) => (c, i) => (zeigt(c) ? `<button class="fach${w?.ort === ort && w.i === i ? ' an' : ort === 'lager' && f.mehr?.has(i) ? ' weg' : ''}" data-a="platz" data-o="${ort}" data-w="${i}" ${c ? `aria-label="${h.ding(c).name}${h.neu.has(c) ? ', neu' : ''}"` : 'disabled'}>${bild(h, c)}${f.pfeil(c)}${punkt(h, c)}</button>` : '');
  const leer = fi.stelle !== null ? `Im Lager liegt nichts für: ${g.platznamen[h.plaetze[fi.stelle]]}.` : f.reiter === 'neu' ? 'Gerade ist nichts Neues da.' : 'Besser geht es mit deinen Teilen gerade nicht.';
  const mitte = l ? [`<div class="tzeilen">${l.map((q) => zeile(f, q)).join('') || `<p class="nichts">${leer}</p>`}</div>`] : [`<div class="faecher">${da ? '' : '<p class="nichts">Noch leer. Was Gegner fallen lassen, kommt von allein hierher.</p>'}${h.lager.map(fach('lager')).join('') || '<p class="nichts">Davon liegt nichts im Lager.</p>'}</div>`, h.kiste.length && !f.mehr ? `<p class="kistenkopf"><b>Fundkiste ${h.kiste.length}</b> Rückt nach, sobald im Lager Platz ist.</p><div class="faecher">${h.kiste.map(fach('kiste')).join('')}</div>` : '', getragen.length ? `<ul class="getragen">${getragen.join('')}</ul>` : ''];
  return [kopf, leiste, ...mitte, info(f), liegt && !f.app.selbstsammeln ? `<p class="zeile"><button data-a="sammle">Beute holen (${liegt})</button></p>` : ''];
}
