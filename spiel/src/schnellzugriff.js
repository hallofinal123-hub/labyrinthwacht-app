// Schneller Zugriff auf Funde: was wem hilft, mit einem Tipp anlegen und wieder zurücknehmen, dazu die Schnelltasche am Feldrand.
import { besterWechsel, stoertSet, verteile } from './bewertung.js';
import { rueckeNach } from './beute.js';
import { heldbild, knapp } from './heldenzeilen.js';
import { bild } from './teiltexte.js';
const $ = (id) => document.getElementById(id);
const LOHNT = 0.02, HOECHSTENS = 8;
const nein = (grund) => ({ ok: false, grund });

/** Wo ein Teil liegt: erst das Lager, dann die Fundkiste. */
function finde(h, code) { for (const ort of ['lager', 'kiste']) { const i = h[ort].indexOf(code); if (i >= 0) return { ort, i }; } return null; }
/** Wem das Teil am meisten bringt, sonst null. Ein wirkendes Set löst es nie auf. */
export function hilftWem(s, code) {
  let b = null; if (!s.held?.ding(code)?.platz) return null; for (const held of s.helden) { const w = besterWechsel(held, code); if (w && w.plus > LOHNT && w.urteil !== 'schlechter' && !stoertSet(held, w) && w.plus > (b?.w.plus ?? 0)) b = { held, code, w }; } return b;
}
/** Alles aus Lager und Fundkiste, was einem Helden hilft, das Beste zuerst. Gleiche Teile stehen einmal da. */
export const kandidaten = (s) => (s.held ? [...new Set([...s.held.lager, ...s.held.kiste].filter(Boolean))].map((c) => hilftWem(s, c)).filter(Boolean).sort((a, b) => b.w.plus - a.w.plus) : []);
/** Neue Funde, die noch da sind. */
export const neue = (h) => [...h.neu].filter((c) => finde(h, c));

/** Legt ein Teil aus Lager oder Fundkiste an. Das alte nimmt dessen Stelle ein, deshalb braucht es keinen freien Platz. */
export function legeAn(s, held, code, platz = besterWechsel(held, code)?.platz) {
  const wo = finde(held, code); if (!wo) return nein('Das Teil liegt nicht mehr im Lager'); if (!held.plaetzeFuer(code).includes(platz)) return nein('Das lässt sich nicht anlegen');
  const alt = held.tasche[platz]; held.tasche[platz] = code; held[wo.ort][wo.i] = alt; held.neu.delete(code); held.rechne(); held.kiste = held.kiste.filter(Boolean); rueckeNach(s); return { ok: true, held, platz, code, alt, name: held.ding(code).name };
}
/** Nimmt `legeAn` zurück, solange das Teil noch getragen wird und das alte noch da ist. */
export function legeZurueck(s, v) {
  const h = v.held, wo = v.alt && finde(h, v.alt); if (!s.helden.includes(h) || h.tasche[v.platz] !== v.code || (v.alt && !wo)) return nein('Das geht nicht mehr');
  h.tasche[v.platz] = v.alt; if (wo) h[wo.ort][wo.i] = v.code; else { const i = h.lager.indexOf(null); if (i >= 0) h.lager[i] = v.code; else h.kiste.push(v.code); } h.rechne(); return { ok: true };
}
/** „Beste anlegen“ für alle Helden, auch aus der Fundkiste. Teile in `ohne` bleiben liegen. Liefert, wer wie viel bekommen hat. */
export function legeAlle(s, ohne = null) {
  const n = verteile(s.helden, { ohne }).map((e) => e.held); for (let i = 0; i < 20; i++) { const k = kandidaten(s).find((q) => s.held.kiste.includes(q.code) && !ohne?.has(q.code)); if (!k || !legeAn(s, k.held, k.code).ok) break; n.push(k.held); }
  for (const c of s.helden.flatMap((h) => h.tasche)) if (c && !finde(s.held, c)) s.held.neu.delete(c); return s.helden.map((h) => [h, n.filter((q) => q === h).length]).filter(([, z]) => z);
}
export const legeAlleText = (l) => (l.length ? `Angelegt: ${l.map(([h, z]) => `${z} für ${h.daten.name}`).join(', ')}` : 'Besser geht es mit deinen Teilen gerade nicht');
/** Zerlegt mit einem Tipp, was keiner mehr braucht. */
export function raeumeAuf(s) { const r = s.held.werk.zerlegeAlle(s.held.werk.raeumbar()); if (r.ok) rueckeNach(s); return r; }
export const raeumeText = (r) => (r.ok ? `${r.zahl} ${r.zahl > 1 ? 'Teile' : 'Teil'} zerlegt: +${r.splitter} Splitter. In der Tasche kannst du es zurücknehmen.` : 'Hier gibt es nichts, was sicher weg kann');

/** Flaches Feld am unteren Rand mit den besten Teilen. Das Spiel läuft dabei weiter. */
export class Schnelltasche {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.e = $('schnell'); this.offen = false; this.zahl = 0; this.geprueft = 0; this.e.onclick = (q) => { const b = q.target.closest('button'); if (b) this.tue(b.dataset); };
  }
  zeige() { if (!this.app.spiel.held || !this.app.laeuft) return; this.ui.abwahl(); this.offen = true; this.letztes = null; this.geprueft = 0; this.male(); this.e.hidden = false; }
  schliesse() { this.offen = false; this.e.hidden = true; }
  wechsle() { if (this.offen) this.schliesse(); else this.zeige(); }
  tue({ a, i }) {
    const s = this.app.spiel; let text = ''; if (a === 'zu') { this.schliesse(); return; } if (a === 'tasche') { this.schliesse(); this.ui.fenster.zeige('tasche'); return; }
    if (a === 'alle') { text = legeAlleText(legeAlle(s)); this.letztes = null; } if (a === 'raeume') text = raeumeText(raeumeAuf(s));
    if (a === 'rueck') { const r = legeZurueck(s, this.letztes); text = r.ok ? 'Zurückgenommen' : r.grund; this.letztes = null; }
    if (a === 'lege') { const k = this.liste[+i], r = k && legeAn(s, k.held, k.code); if (r) { text = r.ok ? `${r.held.daten.name} trägt jetzt: ${r.name}` : r.grund; this.letztes = r.ok ? r : this.letztes; } }
    if (text) this.ui.sage(text); this.male();
  }
  male() {
    const s = this.app.spiel, h = s.held, n = h.kiste.length; this.liste = kandidaten(s).slice(0, HOECHSTENS); const raum = n && h.werk.raeumbar().length, zwei = s.helden.length > 1;
    const html = `<div class="skopf"><b>${this.liste.length ? 'Beste Teile' : 'Gerade hilft nichts Neues'}</b>${this.letztes ? '<button data-a="rueck">Rückgängig</button>' : raum ? `<button data-a="raeume">${raum} zerlegen</button>` : ''}${this.liste.length > 1 ? '<button data-a="alle" class="gruen">Alle anlegen</button>' : ''}<button data-a="tasche">Tasche</button><button data-a="zu" aria-label="Schnelltasche schließen">✕</button></div>${this.liste.length ? `<div class="steile">${this.liste.map((k, i) => `<button data-a="lege" data-i="${i}" aria-label="${h.ding(k.code).name} für ${k.held.daten.name} anlegen">${bild(h, k.code)}<span>${zwei ? heldbild(this.app, k.held.id) : ''}<small>${knapp(k.w)}</small></span></button>`).join('')}</div>` : ''}`;
    if (html !== this.alt) { this.alt = html; this.e.innerHTML = html; }
  }
  /** Zählt neue Teile, die jemandem helfen, und hält das offene Feld frisch. Während der Welle ändern sich die Werte dauernd, deshalb nur jede halbe Sekunde. */
  aktualisiere() {
    const s = this.app.spiel, h = s.held, jetzt = performance.now(); if (!h || !this.app.laeuft || this.ui.haelt) { if (this.offen && (!h || !this.app.laeuft || this.ui.fenster.offen)) this.schliesse(); if (!h) this.zeigeZahl(0); return; }
    const stand = `${h.neu.size} ${s.helden.map((q) => q.tasche)} ${h.lager} ${h.kiste}`; if (jetzt - this.geprueft < (stand === this.stand ? 2000 : 250)) return; this.geprueft = jetzt; this.stand = stand;
    this.zeigeZahl(neue(h).slice(-12).filter((c) => hilftWem(s, c)).length); if (this.offen) this.male();
  }
  zeigeZahl(n) {
    if (n === this.zahl) return; this.zahl = n; for (const e of [$('wechsel'), $('hbild')]) { if (n) e.dataset.neu = n; else delete e.dataset.neu; }
    if (n && this.app.einmal('schnelltasche')) this.ui.sage(`Neues hilft deinem Helden. Halte den ${matchMedia('(pointer:coarse)').matches ? 'Taschenknopf' : 'Heldenkopf'} gedrückt für die besten Teile.`, 5000);
  }
}
