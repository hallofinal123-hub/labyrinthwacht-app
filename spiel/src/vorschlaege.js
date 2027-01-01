// Nach der Welle höchstens drei Vorschläge am Feldrand. Ein Tipp erledigt den Vorschlag, ein Wisch zur Seite räumt ihn weg.
import { HIMMEL_AB } from './wellenblick.js';
import { besterWechsel, stoertSet, verteile } from './bewertung.js';
import { plane, stelleHer, kaufeFuer } from './herstellen.js';
import { heldbild, kurz } from './heldenzeilen.js';
import { raeumeAuf, raeumeText } from './schnellzugriff.js';
import { zeichen } from './zeichen.js';
import { bauhinweise } from './bauhinweis.js';
import { naechsterTipp, wellenhinweise } from './wellenhilfe.js';
const $ = (id) => document.getElementById(id), FINGER = globalThis.matchMedia?.('(pointer: coarse)').matches;
const ACHTUNG = ['warnung', 'bauhinweis', 'luecke'], HOECHSTENS = 3, LOHNT = 0.05; // erst ab rund fünf Prozent lohnt ein Hinweis

const RUFE = 2, FLIEGT = 0.3; // zwei Wellen vorher, und mindestens drei Zehntel des Turmgolds soll in die Luft schießen können
/** Fehlt etwas gegen die nächsten beiden Wellen? Unsichtbare brauchen Sicht, Flieger genug Türme, die nach oben schießen. */
export function warnung(s) {
  const kampf = s.tuerme.filter((t) => t.daten.typ && !t.daten.held), gold = (l) => l.reduce((n, t) => n + t.bezahlt, 0), oben = kampf.filter((t) => t.daten.luft), nah = s.daten.helden.regeln.sichtNah ?? 0;
  const blind = !s.tuerme.some((t) => t.daten.sicht) && !s.helden.some((h) => h.sicht > nah), flach = oben.length < (s.welle < 15 ? 2 : 3) || gold(oben) < gold(kampf) * FLIEGT;
  for (let n = s.welle + 1; n <= s.welle + RUFE; n++) for (const g of s.endlos.plan(n) ?? []) {
    const d = s.daten.gegner[g.art], fehlt = d.unsichtbar && blind ? 'sicht' : d.flug && flach ? 'luft' : null;
    if (fehlt) return { art: 'warnung', id: `warnung-${fehlt}-${n}`, held: s.held, fehlt, welle: n, gegner: d.name, turm: fehlt === 'luft' && s.welle >= HIMMEL_AB && s.darfBauen('himmel') && s.gold >= s.daten.tuerme.himmel.kosten && s.holz >= s.daten.tuerme.himmel.holz ? 'himmel' : 'wacht', wert: 20 };
  } return null;
}

/** Texte zum einen nächsten Schritt für Neue. */
export const TIPPS = { ausbau: ['Tipp: Türme ausbauen', 'Hier siehst du, welche du jetzt verbessern kannst'], wacht: ['Tipp: Befehle der Wacht', 'Sie helfen dir mitten in der Welle. Hier tippen'], tasche: ['Tipp: Neues in der Tasche', 'Vergleiche es mit dem, was dein Held trägt'] };
/** Was sich gerade lohnt, das Beste zuerst, auf Wunsch nur für einen Helden. `hinweise` stellt, wie viel zur Welle gesagt wird, `kennt` führt über die Tipps Buch. Kennt keine Anzeige, damit es sich prüfen lässt. */
export function vorschlaege(...a) { const lauf = stueckweise(...a); let r; do r = lauf.next(); while (!r.done); return r.value; }
function* stueckweise(s, nur = null, { hinweise = 'kompakt', kennt = null } = {}) {
  const l = [], helden = nur ? [nur] : s.helden; if (!s.held) return l;
  if (!nur && (s.held.kiste.length || !s.held.lager.includes(null))) { const n = s.held.werk.raeumbar(); if (n.length) l.push({ art: 'raeumen', id: `raeumen-${s.held.kiste.length}-${n.length}`, held: s.held, zahl: n.length, splitter: n.reduce((a, i) => a + s.held.werk.splitterVon(s.held.lager[i]), 0), wert: 9 }); }
  if (!nur && hinweise !== 'aus') { const w = warnung(s); if (w) l.push(w); yield; l.push(...bauhinweise(s)); yield; l.push(...wellenhinweise(s, hinweise === 'viel' ? 2 : 1, w?.fehlt)); const t = kennt && naechsterTipp(s, kennt); if (t) l.push(t); yield; }
  for (const h of helden) if (h.darfWaehlen) l.push({ art: 'wahl', id: `wahl-${h.id}`, held: h, wert: 3 }); else if (h.punkte > 0 && h.gelernt.some((_, i) => h.kannLernen(i))) l.push({ art: 'punkte', id: `punkte-${h.id}`, held: h, wert: 2 });
  const teile = []; for (const h of helden) { yield; s.held.lager.forEach((code) => { if (!code) return; const w = besterWechsel(h, code); if (w && w.plus > LOHNT && w.urteil !== 'schlechter' && !stoertSet(h, w)) teile.push({ art: 'anlegen', id: `an-${h.id}-${code}`, held: h, code, w, wert: w.plus }); }); }
  const plaetze = new Set(), codes = new Set(); for (const t of teile.sort((a, b) => b.wert - a.wert)) { const p = `${t.held.id}${t.w.platz}`; if (plaetze.has(p) || codes.has(t.code)) continue; plaetze.add(p); codes.add(t.code); l.push(t); }
  let werk = null; for (const r of s.daten.gegenstaende.rezepte) { yield; const p = plane(s, r); if (!p.bereit || s.gold < p.gold || p.vermisst.length) continue; const ziel = s.ziele.includes(r.wird); for (const h of helden) { const w = besterWechsel(h, r.wird); if (w && !stoertSet(h, w) && w.urteil !== 'schlechter' && (ziel || w.plus > LOHNT) && (!werk || w.plus + ziel > werk.wert)) werk = { art: 'herstellen', id: `werk-${r.wird}`, held: h, rezept: r, w, gold: p.gold, wert: w.plus + ziel }; } }
  if (werk) l.push(werk); return l.sort((a, b) => b.wert - a.wert).slice(0, HOECHSTENS);
}

/** Führt einen Vorschlag aus und liefert den Satz dazu. Die große Wahl bleibt beim Spieler. */
export function erledige(s, v) {
  const wer = v.held.daten.name, traegt = (id) => `${wer} trägt jetzt: ${v.held.ding(id).name}`; let r;
  if (v.art === 'raeumen') return raeumeText(raeumeAuf(s)); if (v.art === 'punkte') { v.held.lerneSelbst(); return `${wer} hat gelernt`; }
  if (v.art === 'anlegen') { const n = s.held.lager.indexOf(v.code), w = n >= 0 && besterWechsel(v.held, v.code); return w && v.held.legeAn(n, w.platz) ? traegt(v.code) : null; }
  if (v.art === 'herstellen') { r = stelleHer(s, v.rezept, v.held); return r.ok ? traegt(r.id) : r.grund; }
  if (v.art === 'kaufen') { r = kaufeFuer(s, v.code, v.held); return r.ok ? traegt(v.code) : r.grund; } return null;
}

export class Vorschlagsleiste {
  constructor(app, ui) { this.app = app; this.ui = ui; this.weg = new Set(); this.genug = new Set(); this.liste = []; this.e = $('vorschlag'); this.wischbar(); }
  /** Nach jeder geschafften Welle neu. */
  frisch() { this.weg.clear(); this.finde(); }
  get wunsch() { return [this.app.spiel, null, { hinweise: this.app.spiel.auftrag ? 'aus' : this.app.hinweise, kennt: (k) => this.app.kennt(k) }]; }
  nimm(liste) { this.lauf = null; this.liste = liste.filter((v) => !this.weg.has(v.id) && !this.genug.has(v.id)); }
  finde() { if (this.genugVon !== this.app.spiel) { this.genug.clear(); this.genugVon = this.app.spiel; } this.nimm(vorschlaege(...this.wunsch)); }
  /** Dasselbe wie `frisch` oder `suche`, aber über mehrere Bilder verteilt. Liefert den Auftrag, wahr heißt: noch nicht fertig. Wer inzwischen selbst sucht oder leert, hat Vorrang. */
  inRuhe(frisch, ms = 2) {
    if (frisch) this.weg.clear(); if (this.genugVon !== this.app.spiel) { this.genug.clear(); this.genugVon = this.app.spiel; } const lauf = this.lauf = stueckweise(...this.wunsch);
    return () => { if (this.lauf !== lauf) return false; const bis = performance.now() + ms; let r; do r = lauf.next(); while (!r.done && performance.now() < bis); if (!r.done) return true; this.nimm(r.value); this.male(); return false; };
  }
  suche() { this.finde(); this.male(); }
  leere() { this.lauf = null; if (this.liste.length) { this.liste = []; this.male(); } }
  male() {
    const s = this.app.spiel; this.e.innerHTML = this.liste.map((v, i) => { const wer = v.held.daten.name, [titel, text] = { tipp: () => TIPPS[v.tipp], luecke: () => [`Welle ${v.welle}: ${v.luecke.text}`, 'Tippen zeigt die Stelle auf der Karte'], warnung: () => [`Welle ${v.welle}: ${v.fehlt === 'sicht' ? 'Unsichtbare kommen' : `${v.gegner} ${v.gegner.endsWith('n') ? 'fliegen' : 'fliegt'} an`}`, v.fehlt === 'sicht' ? 'Du hast noch keinen Wachturm. Hier tippen' : 'Zu wenig Türme schießen nach oben. Hier tippen'], bauhinweis: () => (v.fehlt === 'mauer' ? ['Dein Weg ist noch kurz', 'Mauern halten Gegner länger vor den Türmen. Zeig mir, wo'] : [`${v.turm.daten.name} steht zu weit weg`, `${v.felder ? `Trifft nur ${v.felder === 1 ? 'ein Wegfeld' : 'zwei Wegfelder'}` : 'Trifft den Weg gar nicht'}. Zeig mir einen besseren Platz`]), raeumen: () => [`Lager voll: ${v.zahl} ${v.zahl > 1 ? 'Teile' : 'Teil'} zerlegen`, `Bringt ${v.splitter} Splitter. Seltenes und Geschütztes bleibt.`], wahl: () => [`${wer} hat eine Wahl offen`, 'Tippen zum Aussuchen'], punkte: () => [`${v.held.punkte > 1 ? `${v.held.punkte} Punkte` : 'Ein Punkt'} für ${wer}`, 'Tippen verteilt sie sinnvoll'], anlegen: () => [`${v.held.ding(v.code).name} für ${wer}`, kurz(v.w, 2) || 'neue Wirkung'], herstellen: () => [`${s.held.dinge[v.rezept.wird].name} herstellen für ${wer}`, `${v.gold} Gold${kurz(v.w, 1) && `, ${kurz(v.w, 1)}`}`] }[v.art]();
      return `<div data-i="${i}"${ACHTUNG.includes(v.art) ? ' class="achtung"' : ''}><button class="tun">${ACHTUNG.includes(v.art) ? zeichen({ sicht: 'auge', luft: 'pfeileoben', mauer: 'mauer', platz: 'fadenkreuz', bremse: 'flocke', bann: 'schild', lockung: 'fadenkreuz', dreier: 'fadenkreuz' }[v.fehlt ?? v.luecke.art] ?? 'auge', '#ffb45a') : heldbild(this.app, v.held.id)}<span><b>${titel}</b><small>${text.replaceAll('</span>, ', ',</span> ')}</small></span></button><button class="fort" aria-label="Vorschlag wegräumen">${'✕'}</button></div>`; }).join(''); this.e.hidden = !this.liste.length;
  }
  tue(i) {
    const v = this.liste[i], s = this.app.spiel, ui = this.ui; if (!v) return; this.weg.add(v.id); if (v.art === 'warnung') ui.zeigeTurm(v.turm); else if (v.art === 'bauhinweis') ui.zeigeBauplatz(v); else if (v.art === 'luecke') ui.zeigeLuecke(v.luecke); else if (v.art === 'tipp') { this.app.einmal(v.id); ({ ausbau: () => ui.pfeile.liste(), wacht: () => ui.sage(FINGER ? 'Die drei Zeichen neben dem Schild wirken im Kampf und kosten Energie. Drücke lange darauf, dann steht da, was sie tun.' : 'Die drei Zeichen neben dem Schild wirken im Kampf und kosten Energie. Tasten: Umschalt+A, S und D.', 6500), tasche: () => ui.fenster.zeige('tasche') })[v.tipp](); } else if (v.art === 'wahl') { s.lenke(v.held); ui.fenster.zeige('held'); }
    else { const text = erledige(s, v); if (text) ui.sage(text); }
    this.suche();
  }
  wischbar() {
    let von = null; const e = this.e, zeile = (q) => q.target.closest('[data-i]');
    e.onpointerdown = (q) => { const z = zeile(q); von = z && { z, x: q.clientX, id: q.pointerId, weit: false }; };
    e.onpointermove = (q) => { if (!von || q.pointerId !== von.id) return; const dx = q.clientX - von.x; if (!von.weit && Math.abs(dx) > 12) { von.weit = true; try { e.setPointerCapture(q.pointerId); } catch { /* nicht nötig */ } } if (von.weit) { von.z.style.transform = `translateX(${dx}px)`; von.z.style.opacity = 1 - Math.min(0.8, Math.abs(dx) / 200); } };
    e.onpointerup = (q) => { const v = von; von = null; if (!v?.weit) return; this.stumm = performance.now() + 80; if (Math.abs(q.clientX - v.x) > 60) this.raeume(+v.z.dataset.i); else v.z.style.transform = v.z.style.opacity = ''; };
    e.onpointercancel = () => { if (von) von.z.style.transform = von.z.style.opacity = ''; von = null; };
    e.onclick = (q) => { const z = zeile(q); if (!z || performance.now() < (this.stumm ?? 0)) return; if (q.target.closest('.fort')) this.raeume(+z.dataset.i); else this.tue(+z.dataset.i); };
  }
  raeume(i) { const v = this.liste[i]; if (v?.art === 'tipp') this.app.einmal(v.id); (['bauhinweis', 'luecke'].includes(v?.art) ? this.genug : this.weg).add(v?.id); // Weggewischte Bauhinweise kommen frühestens fünf Wellen später wieder
    this.suche(); }
}

/** Beute, die klar besser ist und nichts Wichtiges verdrängt, legt sich von selbst an. Nur wenn der Spieler das einschaltet. */
export function legeSelbstAn(s, code) { return verteile(s.helden, { ab: 0.04, nur: code, sicher: true })[0] ?? null; }
