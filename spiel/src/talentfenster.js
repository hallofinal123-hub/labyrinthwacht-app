// Die Seite „Talente“ im Heldenfenster: der Baum der Wacht und je Held sein eigener. Antippen zeigt, was ein Talent bringt, erst „Lernen“ gibt den Punkt aus.
import { zeichen } from './zeichen.js';
import { alleKnoten, bereinige, finde, fuelle, hindernis } from './talente.js';
import { wachttext } from './wachtleiste.js';
import { STILE } from './spielstil.js';

const SCHMAL = matchMedia('(max-width:560px)'), mz = (n) => (n === 1 ? 'Punkt' : 'Punkte');
/** Womit das Fenster gerade arbeitet. `um` ist der Entwurf beim Umlernen, `weg` eine angezeigte Vorlage. */
const zustand = (f) => (f.tal ??= { baum: 'wacht', wahl: {}, ast: {}, um: null, weg: null, sicher: false });
/** Alles, was die Seite über den gezeigten Baum wissen muss, für die Wacht und für Helden gleich. */
function lage(f) {
  const s = f.app.spiel, t = zustand(f), h = t.baum === 'wacht' ? null : s.helden[+t.baum]; if (t.baum !== 'wacht' && !h?.talent.baum) { t.baum = 'wacht'; return lage(f); }
  const q = h ? h.talent : s.wacht, baum = h ? q.baum : q.d, auswahl = !h && t.um ? t.um : h ? q.auswahl : q.talente, frei = q.punkte - auswahl.length, sperre = h ? q.lage() : q.lage();
  const grund = (id) => hindernis(baum, auswahl, id, sperre) ?? (s.zustand === 'bauen' ? null : 'Nur zwischen den Wellen'); return { s, t, h, q, baum, auswahl, frei, grund, k: t.baum };
}
const machttext = (w, id) => wachttext(w.d.maechte[id]);
const textVon = ({ h, q }, k) => (h ? fuelle(k.text, k.w) : k.tut.macht ? machttext(q, k.tut.macht) : k.text);

/** Linien zwischen zwei Zeilen eines Asts. `auf` sagt, welche Verbindung gegangen ist. */
const linien = (art, auf) => { const p = { teilt: ['M50 0V5H25V16', 'M50 0V5H75V16'], eint: ['M25 0V11H50V16', 'M75 0V11H50V16'], gerade: ['M50 0V16'] }[art]; return `<svg class="tlinie" viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true">${p.map((d, i) => `<path d="${d}" class="${auf[i] ? 'auf' : ''}"/>`).join('')}</svg>`; };
function knoten(l, k, farbe) {
  const hat = l.auswahl.includes(k.id), g = hat ? null : l.grund(k.id), art = hat ? 'hat' : g ? (g === 'Kein Punkt frei' ? 'offen' : 'zu') : 'geht', an = l.t.wahl[l.k] === k.id, nr = l.t.weg && !l.h ? l.t.weg.indexOf(k.id) + 1 : 0;
  return `<button data-a="tknoten" data-w="${k.id}" class="tk ${art}${an ? ' an' : ''}" style="--s:${farbe}" aria-pressed="${an}" aria-label="${k.name}, ${hat ? 'gewählt' : g ?? 'kann gelernt werden'}"><span>${zeichen(k.zeichen, farbe)}<i>${hat ? '✓' : art === 'zu' ? zeichen('schloss', '#e8d8b0') : ''}</i></span><b>${k.name}</b>${nr ? `<em>${nr}</em>` : ''}</button>`;
}
const stand = (l, a) => [...a.knoten, ...(a.meister ?? [])].filter((q) => l.auswahl.includes(q.id)).length, umfang = (a) => a.knoten.length - 1 + (a.meister ? 1 : 0);
/** Solange es noch keinen späten Punkt gab, steht dabei, wann der erste kommt. */
const abWelle = (l) => (l.h.talent.spaetePunkte ? '' : `<b>${zeichen('schloss', '#e8d8b0')}vor Welle ${l.h.talent.wellen_[0]}</b>`);
function ast(l, a) {
  const hat = (i) => !!a.knoten[i] && l.auswahl.includes(a.knoten[i].id), k = (i) => knoten(l, a.knoten[i], a.farbe), n = stand(l, a), m = a.meister;
  return `<section class="tast" style="--s:${a.farbe}"><h3>${a.name}<small>${n}/${umfang(a)}</small></h3><div class="tr">${k(0)}</div>${linien('teilt', [hat(1), hat(2)])}<div class="tr zwei">${k(1)}${k(2)}</div>${linien('eint', [hat(3) && hat(1), hat(3) && hat(2)])}<div class="tr">${k(3)}</div>${a.knoten[4] ? `${linien('gerade', [hat(4)])}<div class="tr tschluss">${k(4)}</div>` : ''}${m ? `${linien('teilt', m.map((q) => l.auswahl.includes(q.id)))}<p class="tspaet">Meistertalent, eins von zwei${abWelle(l)}</p><div class="tr zwei">${m.map((q) => knoten(l, q, a.farbe)).join('')}</div>` : ''}</section>`;
}

/** Was das gewählte Talent bringt, was es kostet und warum es vielleicht noch nicht geht. */
function info(f, l) {
  const id = l.t.wahl[l.k], z = id && finde(l.baum, id); if (!z) return `<div class="info fest tinfo"><p class="tipp">Tippe auf ein Talent. Du siehst erst, was es bringt, und lernst es dann mit einem zweiten Knopf.</p></div>`;
  const { knoten: k, ast: a, i } = z, hat = l.auswahl.includes(id), g = hat ? null : l.grund(id), farbe = a?.farbe ?? l.baum.farbe, um = !l.h && l.t.um; let mehr = ''; const nutzen = [k.hilft && `<dt>Hilft</dt><dd>${k.hilft}</dd>`, a && k.verzicht && `<dt>Verzicht</dt><dd>${k.verzicht}</dd>`].filter(Boolean).join('');
  if (i === 10) mehr = `<p>${textVon(l, k)}</p><p class="tipp">Gilt für jede Art von ${l.h.grundfaehigkeit(3).name}.</p>`;
  else if (!a) { const u = l.h.grundfaehigkeit(3), n = Math.max(1, l.h.gelernt[3]); mehr = `<dl><dt>Bisher</dt><dd>${f.text(u, n)}</dd><dt>Danach</dt><dd>${textVon(l, k)}</dd><dt>Verzicht</dt><dd>${k.verzicht}</dd>${nutzen}</dl>`; }
  else if (k.tut?.macht) mehr = `<p>${textVon(l, k)}</p><p class="tipp">Kostet ${l.q.d.gross.kosten} Energie, danach wieder in ${l.q.d.gross.pause} Wellen. Nur ein Schlussstein. Ohne ihn hast du nach Welle 25 alle drei Befehle in jeder Welle besser: Der Punkt geht dann in einen anderen Ast.</p>`; else mehr = `<p>${textVon(l, k)}</p>`;
  if (nutzen && (a || i === 10)) mehr += `<dl>${nutzen}</dl>`;
  const knopf = um ? `<button data-a="tknopf" data-w="${id}" class="${hat ? '' : 'gruen'}" ${!hat && g ? 'disabled' : ''}>${hat ? 'Aus dem Entwurf nehmen' : 'In den Entwurf'}</button>` : hat ? (l.h && !l.h.talent.zurueckHindernis(id) ? `<button data-a="tzurueck" data-w="${id}">${l.t.sicher === id ? 'Wirklich zurücknehmen' : 'Zurücknehmen'}</button>` : '') : `<button data-a="tlerne" data-w="${id}" class="gruen" ${g ? 'disabled' : ''}>Lernen für 1 Punkt</button>`;
  const lage_ = hat ? (um ? 'Im Entwurf' : 'Gewählt') : g ? g : `Danach ${l.frei - 1 > 0 ? `${l.frei - 1} ${mz(l.frei - 1)} frei` : 'kein Punkt mehr frei'}`;
  return `<div class="info fest tinfo" style="--s:${farbe}"><b class="gold">${k.name}</b>${mehr}<p class="zeile"><span class="tstand ${hat ? 'ja' : g ? 'nein' : ''}">${lage_}</span>${knopf}</p></div>`;
}

/** Ast-Knöpfe fürs Hochformat: einer ist offen, die anderen zeigen ihren Stand. */
const uebersicht = (l, offen) => `<div class="tueber" role="tablist">${l.baum.aeste.map((a, i) => { const n = stand(l, a), neu = !!l.frei && [...a.knoten, ...(a.meister ?? [])].some((k) => !l.auswahl.includes(k.id) && !l.grund(k.id)); return `<button data-a="tast" data-w="${i}" role="tab" aria-selected="${i === offen}" class="${i === offen ? 'an' : ''}" style="--s:${a.farbe}"><b>${a.name}</b><span>${Array.from({ length: umfang(a) }, (_, q) => `<i class="${q < n ? 'voll' : ''}"></i>`).join('')}</span>${neu ? '<em aria-label="Hier geht etwas"></em>' : ''}</button>`; }).join('')}</div>`;
const namen = (baum, ids) => ids.map((id) => finde(baum, id)?.knoten.name).filter(Boolean).join(', ') || 'nichts';

const zahlwort = (n) => ({ 6: 'sechs', 10: 'zehn' })[n] ?? n;
function kopf(l) {
  const { h, q, frei, t } = l, p = frei === 1 ? '1 Punkt frei' : frei > 1 ? `${frei} Punkte frei` : 'Kein Punkt frei', naechst = h ? (h.talent.naechsteStufe ? `Der nächste kommt mit Stufe ${h.talent.naechsteStufe}.` : h.talent.naechsteWelle ? `Der nächste kommt vor Welle ${h.talent.naechsteWelle}.` : `Alle ${zahlwort(h.talent.punkte)} Punkte hast du schon.`) : q.naechsterPunkt ? `Der nächste kommt nach Welle ${q.naechsterPunkt}.` : 'Alle sieben Punkte hast du schon.';
  const raus = q.raus?.length ? `<p class="tipp warn">${q.raus.length === 1 ? 'Ein Talent aus diesem Spielstand passte' : `${q.raus.length} Talente aus diesem Spielstand passten`} nicht mehr. Der Punkt ist wieder frei, nichts ging verloren.</p>` : '';
  return `<p class="talkopf"><b class="${frei > 0 ? 'gold' : ''}">${p}</b> <span>${naechst}</span></p>${raus}${l.s.zustand === 'bauen' ? '' : '<p class="tipp warn">Gerade läuft eine Welle. Ansehen geht, lernen erst danach.</p>'}${!h && t.um ? `<div class="tentwurf"><p><b>Bisher:</b> ${namen(l.baum, q.talente)}<br><b>Neu:</b> ${namen(l.baum, t.um)}</p><p class="zeile"><button data-a="tumfertig" class="gruen" ${q.umlernHindernis(t.um) || !t.um.length ? 'disabled' : ''}>${t.sicher ? 'Wirklich so verteilen' : 'So neu verteilen'}</button><button data-a="tumweg">Alles lassen</button></p></div>` : ''}`;
}
/** Die Arten der vierten Fähigkeit und ihr Ausbau, unter den drei Ästen. */
function abschluss(l) {
  const { h, baum } = l, f = h.grundfaehigkeit(3), n = l.auswahl.length, ab = h.talent.regelsatz.abschlussStufe, frei = n >= baum.abschlussAb && h.stufe >= ab && h.gelernt[3];
  const hat = baum.abschluss.find((k) => l.auswahl.includes(k.id));
  return `<section class="tabschluss" style="--s:${baum.farbe}">${linien('gerade', [frei])}<h3>${f.name}${hat ? '' : ': Wähle eine Art oder lass sie, wie sie ist'}</h3><p class="tipp">${hat ? `Du hast ${hat.name} gewählt. ${h.talent.zurueck ? 'Das bleibt für diese Partie.' : 'Einmal je Partie kannst du eine späte Wahl zurücknehmen.'}` : frei ? 'Offen. Eine davon kostet einen Punkt.' : `Ab Stufe ${ab}, mit ${baum.abschlussAb} Talenten in den Ästen${h.gelernt[3] ? '' : ` und gelernter Fähigkeit „${f.name}“`}.`}</p><div class="tr ${baum.abschluss.length > 2 ? 'drei' : 'zwei'}">${baum.abschluss.map((k) => knoten(l, k, baum.farbe)).join('')}</div>${baum.ausbau ? `${linien('teilt', baum.ausbau.map((k) => l.auswahl.includes(k.id)))}<p class="tspaet">Ausbau, einer von zwei${abWelle(l)}</p><div class="tr zwei">${baum.ausbau.map((k) => knoten(l, k, baum.farbe)).join('')}</div>` : ''}</section>`;
}
function hilfen(l) {
  if (l.h) { const jetzt = l.h.talent.jetzt(); if (!jetzt.length || l.s.zustand !== 'bauen') return ''; const spart = l.frei > jetzt.length ? ` Dafür bleibt ein Punkt übrig.` : ''; return `<div class="tvorschlag"><p><b>Vorschlag für ${STILE[l.h.stil]?.name ?? 'Ausgewogen'}:</b> ${namen(l.baum, jetzt)}. Die Art${l.baum.ausbau && l.h.talent.spaetePunkte ? ' und den Ausbau' : ''} von ${l.h.grundfaehigkeit(3).name} suchst du immer selbst aus.${spart}</p><button data-a="tvorschlag">Vorschlag übernehmen</button></div>`; }
  const { q, t } = l; if (t.um) return ''; const um = q.talente.length ? `<div class="tvorschlag"><p>${q.umgelernt ? 'Du hast in dieser Partie schon neu verteilt.' : 'Einmal je Partie darfst du alle Punkte der Wacht neu verteilen.'}</p>${q.umgelernt ? '' : `<button data-a="tum" ${q.umlernHindernis() ? 'disabled' : ''}>Neu verteilen</button>`}</div>` : '';
  return `${um}<h2>Zwei Wege als Beispiel</h2>${q.d.vorlagen.map((v, i) => `<div class="tvorschlag"><p><b>${v.name}</b><br>${v.text}</p><button data-a="tweg" data-w="${i}" aria-pressed="${t.weg === v.wege}">${t.weg === v.wege ? 'Ausblenden' : 'Im Baum zeigen'}</button></div>`).join('')}`;
}

/** Was nur dieser Held hat. Steht über dem Baum, weil die Äste darauf bauen. */
function eigenheit(l) {
  const e = l.h && l.baum.eigenheit; if (!e) return ''; const q = l.h.talent.eigen, st = q.an && q.stand;
  return `<div class="teigen" style="--s:${l.baum.farbe}"><b>${e.name}</b><p>${fuelle(e.text, e.w)}</p><small>${q.an ? (st?.[3] ? st[3] : st && st[1] > 1 ? `Gerade ${st[0]} von ${st[1]}` : 'Ist an') : 'Beginnt mit dem ersten Talent'}</small></div>`;
}

export function seiteTalente(f) {
  const l = lage(f), i = l.t.ast[l.k] ?? 0; if (l.q.raus?.length) l.q.gesehen = true;
  return [kopf(l), eigenheit(l), ...(SCHMAL.matches ? [uebersicht(l, i), `<div class="tbaum eins">${ast(l, l.baum.aeste[i])}</div>`] : [`<div class="tbaum">${l.baum.aeste.map((a) => ast(l, a)).join('')}</div>`]), l.h ? abschluss(l) : '', hilfen(l), info(f, l)];
}
/** Oben: die Wacht und jeder Held mit Namen und freien Punkten. */
export function talentwahl(f, bildVon) {
  const l = lage(f), s = l.s, punkt = (n) => (n > 0 ? `<em>${n}</em>` : ''), w = s.wacht; return `<div class="heldenwahl"><button data-a="tbaum" data-w="wacht" class="${l.k === 'wacht' ? 'an' : ''}"><span class="twappen">${zeichen('schild', '#ffd24a')}</span><span>Wacht<small>${w.energie} Energie</small></span>${punkt(w.frei)}</button>${s.helden.map((h, i) => (h.talent.baum ? `<button data-a="tbaum" data-w="${i}" class="${l.k === `${i}` ? 'an' : ''}">${bildVon(h.id)}<span>${h.daten.name}<small>Stufe ${h.stufe}</small></span>${punkt(h.talent.frei)}</button>` : '')).join('')}</div>`;
}
/** Knöpfe der Seite. Liefert eine Meldung oder nichts. */
export function tueTalente(f, a, w) {
  const l = lage(f), { t, h, q, baum } = l; if (a !== 'tumfertig' && a !== 'tzurueck') t.sicher = false;
  if (a === 'tbaum') { t.baum = w; t.um = null; } if (a === 'tast') t.ast[l.k] = +w; if (a === 'tknoten') t.wahl[l.k] = t.wahl[l.k] === w ? null : w;
  if (a === 'tlerne') { const r = q.lerne(w); return r.ok ? null : r.grund; }
  if (a === 'tzurueck' && h) { if (t.sicher !== w) { t.sicher = w; return 'Das geht nur einmal je Held und Partie. Zum Zurücknehmen noch einmal drücken.'; } t.sicher = false; const r = h.talent.nimmZurueck(w); return r.ok ? 'Zurückgenommen. Der Punkt ist wieder frei.' : r.grund; }
  if (a === 'tvorschlag' && h) { const n = h.talent.uebernimm(); return n ? `${n} ${n > 1 ? 'Talente' : 'Talent'} gelernt` : 'Gerade gibt es nichts zu verteilen'; }
  if (a === 'tweg') { const v = baum.vorlagen[+w].wege; t.weg = t.weg === v ? null : v; }
  if (a === 'tum') { t.um = []; t.wahl.wacht = null; return 'Entwurf: Verteile alle Punkte neu. Bis zum Bestätigen ändert sich nichts.'; } if (a === 'tumweg') t.um = null;
  if (a === 'tknopf' && t.um) { t.um = t.um.includes(w) ? bereinige(baum, t.um.filter((k) => k !== w), q.lage()).auswahl : l.grund(w) ? t.um : [...t.um, w]; }
  if (a === 'tumfertig' && t.um) { if (!t.sicher) { t.sicher = true; return 'Das geht nur einmal je Partie. Zum Verteilen noch einmal drücken.'; } t.sicher = false; const r = q.lerneUm(t.um); if (r.ok) t.um = null; return r.ok ? 'Neu verteilt. Energie und Abklingzeiten bleiben, wie sie waren.' : r.grund; }
  return null;
}
/** Zurück: erst die gewählte Karte, dann der Entwurf. Liefert true, wenn es etwas zu schließen gab. */
export function talenteZurueck(f) { const t = zustand(f); if (t.wahl[t.baum]) { t.wahl[t.baum] = null; return true; } if (t.um) { t.um = null; return true; } return false; }
export const oeffneTalente = (f, baum) => { const t = zustand(f); if (baum !== null) t.baum = `${baum}`; t.um = null; if (alleKnoten(f.app.daten.wacht).length && !(t.baum in t.ast)) t.ast[t.baum] = 0; };
