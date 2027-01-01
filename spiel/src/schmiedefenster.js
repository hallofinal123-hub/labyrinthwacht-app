// Die fünf Seiten der Schmiede: Rezepte, Veredeln, Kugeln, Runen, Forschung. Zeigt nur an, gerechnet wird in schmiede.js.
import { ROEM } from './ausbau.js';
import { zeichen } from './zeichen.js';
import { lies, aendere } from './ausruestung.js';
import { bild, nameVon, werteText, unterschied, proz } from './teiltexte.js';
import { forschungsseite } from './forschungsseite.js';
import { stelleHer, merkeZiel, nimmHerstellenZurueck } from './herstellen.js';

export const WERKBANK = { rezepte: 'Rezepte', veredeln: 'Veredeln', kugeln: 'Kugeln', runen: 'Runen', forschung: 'Forschung' };
export const splitter = (n) => `<span class="spl">${n}${zeichen('splitter', '#9ad8ff')}</span>`, gold = (n) => `<b class="gold">${n}${zeichen('muenze', '#f0c04a')}</b>`;
const kosten = (g, s) => `${g ? gold(g) : ''}${s ? splitter(s) : ''}`;
/** Eine Tat der Schmiede: Bild, Text, Knopf. */
const tat = (z, farbe, titel, text, a, knopf, geht, extra = '') => `<div class="eintrag tat">${`<span class="ding" style="--s:${farbe}">${zeichen(z, farbe)}</span>`}<p><b>${titel}</b><br>${text}</p><button data-a="${a}" ${extra} ${geht ? '' : 'disabled'} aria-label="${titel}">${knopf}</button></div>`;

/** Streifen mit allen Teilen, die sich hier verwenden lassen. */
const streifen = (h, wahl, passt, a = 'platz') => { const l = h.stellen().filter((p) => passt(p.id)); return l.length ? `<div class="faecher">${l.map((p) => `<button class="fach${wahl.some((w) => w && w.ort === p.ort && w.i === p.i) ? ' an' : ''}${p.ort === 'tasche' ? ' getragen' : ''}" data-a="${a}" data-o="${p.ort}" data-w="${p.i}" aria-label="${h.ding(p.id).name}">${bild(h, p.id)}</button>`).join('')}</div>` : ''; };

/** Die Sockel des gewählten Teils. Ein Tipp auf einen Sockel zeigt alle Runen, die hineinpassen: jede passt überall. */
export function sockelfeld(f, c) {
  const h = f.held, g = f.daten, q = lies(c), alle = q.runen.length + Math.max(0, h.werk.freieSockel(c)); if (!alle) return '';
  const da = Object.keys(g.runen).filter((k) => h.runen[k]), n = f.sockel, knopf = Array.from({ length: alle }, (_, i) => { const r = g.runen[q.runen[i]]; return `<button class="sockel${n === i ? ' an' : ''}" data-a="sockel" data-w="${i}" aria-label="Sockel ${i + 1}: ${r?.name ?? 'leer'}">${r ? `<span class="ding" style="--s:${r.farbe}">${zeichen(r.zeichen, r.farbe)}${r.stufe > 1 ? `<em>${ROEM[r.stufe - 1]}</em>` : ''}</span><small>${r.text}</small>` : '<span class="ding leer">+</span><small>Rune einsetzen</small>'}</button>`; }).join('');
  if (n === null || n >= alle) return `<div class="sockelreihe">${knopf}</div>`;
  return `<div class="sockelreihe">${knopf}</div><div class="runenwahl">${q.runen[n] ? '<button data-a="raus" class="raus">Herausnehmen</button>' : ''}${h.werk.veredelPreis(q.runen[n]) ? `<button data-a="sockelhoch" class="raus" ${h.splitter >= h.werk.veredelPreis(q.runen[n]) ? '' : 'disabled'}>Auf Stufe ${ROEM[g.runen[q.runen[n]].stufe]} veredeln ${splitter(h.werk.veredelPreis(q.runen[n]))}</button>` : ''}${da.map((k) => { const r = g.runen[k]; return `<button data-a="rein" data-w="${k}"><span class="ding" style="--s:${r.farbe}">${zeichen(r.zeichen, r.farbe)}<em>${h.runen[k]}</em></span><span><b>${r.name}</b><small>${r.text}</small></span></button>`; }).join('') || '<p>Du hast gerade keine Rune übrig. In der Schmiede prägst du dir eine.</p>'}${da.length ? '' : '<button data-a="zurschmiede" data-w="runen">Rune prägen</button>'}</div>`;
}

export const seiten = {
  rezepte: (f) => f.buch.seite(f),

  veredeln(f) {
    const h = f.held, g = f.daten, r = g.schmiede, w = f.wahl, c = w && h[w.ort][w.i], d = c && h.ding(c), s = f.app.spiel, kopf = `${streifen(h, [w], (k) => h.ding(k).platz)}`;
    if (!d?.platz) return `<p class="tipp">Wähle ein Teil. Gold umrandet ist, was dein Held gerade trägt.</p>${kopf || '<p>Du hast noch keine Teile. Beute und Laden liefern welche.</p>'}`;
    const q = lies(c), p = h.werk.aufwertPreis(c), gleich = h.werk.gleiche(c).length, aus = h.werk.ausbeute(c), kann = (gd, sp) => s.gold >= gd && h.splitter >= sp, plus = p && w.ort === 'tasche' ? unterschied(h, aendere(c, { plus: q.plus + 1 }), w.i) : '';
    return `${kopf}<div class="info fest"><p>${nameVon(h, c)}${w.ort === 'tasche' ? ', angelegt' : ''}<br>${werteText(h, c)}</p></div>
      ${tat('hammer', '#ffc86a', p ? `Aufwerten auf +${q.plus + 1}` : 'Voll aufgewertet', p ? `Jede Stufe hebt alle Werte um ${proz(r.jeStufe)}.${plus ? `<ul class="diff">${plus}</ul>` : ''}` : 'Mehr als +5 geht nicht.', 'aufwerten', p ? kosten(p.gold, p.splitter) : '✓', p && kann(p.gold, p.splitter))}
      ${p && h.splitter < p.splitter ? `<div class="info fest"><p>Dir fehlen noch ${splitter(p.splitter - h.splitter)}. Es gibt sie nach jeder Welle, von Anführern und Bossen und fürs Zerlegen.</p><p class="zeile"><span></span><button data-a="zumzerlegen">Teile zerlegen</button>${f.app.spiel.endlos.an ? `<button class="gruen" data-a="zurstube">Fehlendes tauschen</button>` : ''}</p></div>` : ''}
      ${aus.length ? tat('stern', '#c77dff', `Drei gleiche verschmelzen (${Math.min(3, gleich)}/3)`, `Daraus wird${aus.length > 1 ? ' eins davon' : ''}: ${aus.map((k) => h.dinge[k].name).join(', ')}.`, 'verschmelzen', kosten(r.verschmelzGold), gleich > 2 && kann(r.verschmelzGold, 0)) : ''}
      ${tat('aura', '#9dffb0', 'Umschmieden', `Eine zufällige Zusatzeigenschaft${q.zusatz ? `. Sie ersetzt: ${g.zusaetze[q.zusatz].text}` : ', etwa +90 Leben oder +7 % Angriffstempo'}.`, 'umschmieden', kosten(r.umGold, r.umSplitter), kann(r.umGold, r.umSplitter))}
      ${tat('schaedel', '#ff6a7a', q.fluch ? 'Verflucht' : f.sicher === 'verfluchen' ? 'Wirklich verfluchen?' : 'Verfluchen', q.fluch ? 'Der Fluch bleibt für immer.' : 'Verdoppelt alle Werte. Dein Held hat dafür nur noch halbes Leben, solange er es trägt. Lässt sich nicht lösen.', 'verfluchen', q.fluch ? '✓' : kosten(r.fluch.gold, r.fluch.splitter), !q.fluch && kann(r.fluch.gold, r.fluch.splitter))}
      ${tat('splitter', '#9ad8ff', f.sicher === 'zerlegen' ? 'Wirklich zerlegen?' : 'Zerlegen', q.schloss ? 'Das Teil ist geschützt.' : `Das Teil ist danach weg${q.runen.length ? ', die Runen bekommst du zurück' : ''}.`, 'zerlegen', `+${splitter(h.werk.splitterVon(c))}`, !q.schloss)}`;
  },

  kugeln(f) {
    const h = f.held, r = f.daten.schmiede, paar = f.paar.filter((p) => p && h[p.ort][p.i]), alle = h.werk.mischbar(), [a, b] = paar.map((p) => h[p.ort][p.i]), neu = a && b && lies(a).basis !== lies(b).basis ? `${lies(a).basis}&${lies(b).basis}${Math.min(lies(a).plus, lies(b).plus) ? `+${Math.min(lies(a).plus, lies(b).plus)}` : ''}` : null, geht = neu && f.app.spiel.gold >= r.mischGold && h.splitter >= r.mischSplitter;
    return `<p class="tipp">Zwei verschiedene Kugeln werden eine. Sie wirkt mit ${proz(r.mischAnteil)} von beiden und braucht nur einen Platz.</p>${alle.length ? streifen(h, paar, (c) => alle.some((p) => p.id === c), 'kugel') : '<p>Du hast noch keine Kugel, die sich mischen lässt.</p>'}
      ${neu ? `<div class="info fest"><p>${bild(h, neu)}${nameVon(h, neu)}<br>${werteText(h, neu)}</p><p class="zeile"><span></span><button data-a="mischen" ${geht ? '' : 'disabled'}>Mischen ${kosten(r.mischGold, r.mischSplitter)}</button></p></div>` : a && b ? '<p>Nimm zwei verschiedene Kugeln.</p>' : alle.length ? `<p>${a ? 'Jetzt noch eine zweite.' : 'Wähle zwei Kugeln.'}</p>` : ''}`;
  },

  runen(f) {
    const h = f.held, g = f.daten, r = g.schmiede, w = f.wahl, c = w && h[w.ort][w.i], taugt = c && h.ding(c).platz, frei = taugt ? h.werk.freieSockel(c) : 0, teile = streifen(h, [w], (k) => h.ding(k).platz);
    const liste = Object.entries(g.runen).filter(([k, q]) => (q.stufe === 1 && !q.alt) || h.runen[k]).map(([k, q]) => { const n = h.runen[k] ?? 0; return `<div class="eintrag rune"><span class="ding" style="--s:${q.farbe}">${zeichen(q.zeichen, q.farbe)}${q.stufe > 1 ? `<em>${ROEM[q.stufe - 1]}</em>` : ''}</span><p><b>${q.name}</b> ${n ? `× ${n}` : ''}<br>${q.text}</p><span class="taten">${n && frei > 0 ? `<button data-a="rune" data-w="${k}" class="gruen" aria-label="${q.name} einsetzen">Einsetzen</button>` : ''}${n > 2 && q.mehr ? `<button data-a="verstaerken" data-w="${k}" aria-label="Drei ${q.name} verstärken">3 zu ${ROEM[q.stufe]}</button>` : ''}${n && h.werk.veredelPreis(k) ? `<button data-a="runehoch" data-w="${k}" ${h.splitter >= h.werk.veredelPreis(k) ? '' : 'disabled'} aria-label="${q.name} auf Stufe ${ROEM[q.stufe]} veredeln">Auf ${ROEM[q.stufe]} ${splitter(h.werk.veredelPreis(k))}</button>` : ''}${q.stufe === 1 ? `<button data-a="praegewahl" data-w="${k}" ${h.splitter >= r.runeWahl ? '' : 'disabled'} aria-label="${q.name} prägen">Prägen ${splitter(r.runeWahl)}</button>` : ''}</span></div>`; }).join('');
    return `<p class="tipp">Jede Rune passt in jedes Teil. Gewöhnliche bis seltene Teile haben einen Sockel, epische zwei, legendäre drei. Herausnehmen kostet nichts. Drei gleiche werden eine stärkere, bis Stufe V. Ab Stufe III kannst du eine einzelne auch mit Splittern veredeln.</p>${teile || '<p>Noch hast du kein Teil.</p>'}${taugt ? `<div class="info fest"><p>${nameVon(h, c)}</p>${sockelfeld(f, c)}</div>` : ''}
      ${tat('stern', '#b48aff', 'Zufällige Rune prägen', 'Billiger, aber du weißt nicht, welche es wird. Anführer und Bosse lassen auch Runen fallen.', 'praegen', kosten(0, r.runeSplitter), h.splitter >= r.runeSplitter)}${liste}`;
  },

  forschung: (f) => forschungsseite(f),
};

/** Führt eine Tat aus und liefert den Satz dazu, oder null, wenn die Seite sie nicht kennt. */
export function tue(f, a, w, ort) {
  const h = f.held, p = f.wahl, k = h.werk, name = (id) => h.ding(id).name, satz = (r, text) => (r.ok ? text(r) : r.grund);
  const nachfrage = (was) => { if (f.sicher === was) { f.sicher = null; return false; } f.sicher = was; return true; };
  const imBuch = f.buch.tue(f, a, w, ort); if (imBuch !== null) return imBuch;
  if (a === 'kugel') { const i = f.paar.findIndex((q) => q.ort === ort && q.i === +w); if (i >= 0) f.paar.splice(i, 1); else f.paar = [...f.paar.slice(-1), { ort, i: +w }]; return ''; }
  if (a === 'her' || a === 'herfuer') {
    const s = f.app.spiel, r = f.daten.rezepte[+w], q = a === 'her' ? null : s.helden[+ort], marke = `her${w}-${q ? ort : 9}`, e = stelleHer(s, r, q, { trotzdem: f.sicher === marke }); f.sicher = e.frage ? marke : null;
    return satz(e, () => (q ? `${q.daten.name} trägt jetzt: ${name(r.wird)}` : `Im Lager: ${name(r.wird)}`));
  }
  if (a === 'forschneu') return !f.app.spiel.lehre.neuwahlHindernis && nachfrage(a) ? 'Alle Wahlen gehen zurück, das Holz kommt wieder. Das geht nur einmal je Partie. Zum Bestätigen noch einmal drücken.' : satz(f.app.spiel.lehre.waehleNeu(), (e) => `Du kannst neu wählen: +${e.holz} Holz`);
  if (a === 'herzurueck') return satz(nimmHerstellenZurueck(f.app.spiel), (e) => `Zurückgenommen: ${name(e.id)}`);
  if (a === 'ziel') return satz(merkeZiel(f.app.spiel, w), (e) => (e.an ? `Wunschstück gemerkt. Zutaten für ${name(w)} fallen jetzt öfter.` : 'Kein Wunschstück mehr'));
  if (a === 'aufwerten') return satz(k.werteAuf(p.ort, p.i), (r) => `Aufgewertet: ${name(r.id)}`);
  if (a === 'umschmieden') return satz(k.schmiedeUm(p.ort, p.i), (r) => `Umgeschmiedet: ${f.daten.zusaetze[lies(r.id).zusatz].text}`);
  if (a === 'verfluchen') return nachfrage(a) ? 'Der Fluch bleibt für immer. Zum Bestätigen noch einmal drücken.' : satz(k.verfluche(p.ort, p.i), (r) => `Verflucht: ${name(r.id)}`);
  if (a === 'zerlegen') { if (nachfrage(a)) return 'Das Teil ist danach weg. Zum Bestätigen noch einmal drücken.'; const r = k.zerlege(p.ort, p.i); if (r.ok) f.wahl = null; return satz(r, () => `Zerlegt: +${r.splitter} Splitter`); }
  if (a === 'verschmelzen') { const r = k.verschmelze(h[p.ort][p.i]); if (r.ok) { const n = h.stellen().find((q) => q.id === r.id); f.wahl = n ? { ort: n.ort, i: n.i } : null; } return satz(r, () => `Verschmolzen: ${name(r.id)}`); }
  if (a === 'mischen') { const r = k.mische(...f.paar); if (r.ok) f.paar = []; return satz(r, () => `Gemischt: ${name(r.id)}`); }
  if (a === 'rune') return satz(k.setzeRune(p.ort, p.i, w), () => `${f.daten.runen[w].name} eingesetzt`);
  if (a === 'praegewahl') return satz(k.waehleRune(w), () => `Geprägt: ${f.daten.runen[w].name}`);
  if (a === 'verstaerken') return satz(k.verstaerkeRune(w), (r) => `Verstärkt: ${f.daten.runen[r.rune].name}`);
  if (a === 'runehoch') return satz(k.veredleRune(w), (r) => `Veredelt: ${f.daten.runen[r.rune].name}`);
  if (a === 'praegen') return satz(k.praegeRune(), (r) => `Geprägt: ${f.daten.runen[r.rune].name}`);
  return null;
}
