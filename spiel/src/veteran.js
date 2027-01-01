// Die Veteranenwahl: drei späte Entscheidungen je Held und Partie. Umbau einer Grundfähigkeit, Bündnis mit Heldenbau oder Turmart, Pakt mit Nachteil. Ohne Grafik.
// Zahlen und Texte stehen in daten/veteran.json, in derselben Form wie die Talente. Heldentalente.baue liest beide, deshalb rechnen Anzeige und Kampf mit denselben Werten.
//
// Reihenfolge: Grundwert (samt Meisterwahl), dann Zuschläge und Faktoren der Talente, dann die der Veteranenwahl, zuletzt Sonderregeln wie Zielwahl, Ort und Nachhall.
import { trifftArt } from './zielkunst.js';
import { weit, tuerme, kehren, dichteste, neben } from './kunsthilfe.js';
import { besteBahn } from './kunstziel.js';
import { fuelle } from './talente.js';

const ART = ['umbau', 'bund', 'pakt'], boss = (g) => !!g.daten.leben;
const wert = (v, n) => (Array.isArray(v) ? v[n - 1] : v);

export class Veteran {
  constructor(h) { this.h = h; this.spiel = h.spiel; this.d = h.spiel.daten.veteran?.helden[h.id] ?? null; this.leer(); }
  leer() { this.wahl = [null, null, null]; this.korrigiert = false; this.lied = []; }
  get stufen() { return this.spiel.daten.veteran.regeln.stufen; }
  /** Die Auswahl einer Stufe, so wie das Fenster sie zeigt. */
  auswahl(i) {
    const d = this.d; if (!d) return []; const knoten = (k) => ({ id: k.id, name: k.name, zeichen: k.zeichen, text: fuelle(k.text, k.w), rat: fuelle(k.rat, k.w) });
    if (i === 0) return d.umbau.map(knoten); if (i === 2) return [{ ...knoten(d.pakt), rat: '', nachteil: fuelle(d.pakt.rat, d.pakt.w) }];
    const b = this.spiel.daten.heldenbauten.bauten, r = this.spiel.daten.veteran.regeln.turm, t = d.turm, namen = t.arten.map((k) => this.spiel.daten.tuerme[k].name), steht = this.spiel.heldenbau?.turm?.art;
    return [{ id: 'bau', name: 'Eigener Heldenbau', zeichen: 'haus', text: Object.entries(d.bau).filter(([k]) => !d.bau[steht] || k === steht).map(([k, [satz]]) => `<b>${b[k].name}:</b> ${satz}`).join('<br>'), rat: 'Hilft, wenn dein Heldenbau an der wichtigsten Stelle steht.' },
      { id: 'turm', name: t.name, zeichen: 'banner', text: `${t.wort} ${t.art === 'tempo' ? 'schießen' : 'treffen'} diese Türme bis ${`${t.r}`.replace('.', ',')} Felder um ${t.um === 'ziel' ? 'das Ziel' : this.h.daten.name} ${r.dauer} s lang ${Math.round(r[t.art] * 100)} % ${t.art === 'tempo' ? 'schneller' : 'härter'}: ${namen.join(', ')}.`, rat: `Hilft, wenn du mehrere davon gebaut hast.` }];
  }
  /** Warum diese Stufe gerade nicht geht, sonst null. Fehlendes Material zählt nicht dazu. */
  sperre(i, w = 0) {
    const s = this.spiel, st = this.stufen[i]; if (this.wahl[i] !== null) return 'Schon gewählt'; if (s.abgeschlossen < st.ab - 1) return `Ab der Pause vor Welle ${st.ab}`; if (s.zustand !== 'bauen') return 'Nur zwischen den Wellen';
    return i === 1 && w === 0 && this.h !== s.haupt ? 'Nur der erste Held hat einen Heldenbau' : null;
  }
  fehlt(i) { const p = this.stufen[i], s = this.spiel, h = { gold: s.gold, holz: s.holz, splitter: s.haupt.splitter }; return Object.fromEntries(Object.keys(h).filter((k) => p[k] > h[k]).map((k) => [k, p[k] - h[k]])); }
  geht(i, w = 0) { return !this.spiel.vorbei && !this.sperre(i, w) && !Object.keys(this.fehlt(i)).length; }
  /** Gibt es gerade etwas zu entscheiden, das auch bezahlbar ist? */
  get wartet() { return !!this.d && [0, 1, 2].some((i) => this.geht(i, i === 1 ? 1 : 0)); }
  waehle(i, w) {
    if (!this.auswahl(i)[w]) return { ok: false, grund: 'Das gibt es nicht' }; const grund = this.sperre(i, w); if (grund) return { ok: false, grund }; const fehlt = this.fehlt(i); if (Object.keys(fehlt).length) return { ok: false, grund: 'Dafür fehlt noch Material', fehlt };
    const p = this.stufen[i], s = this.spiel; s.gold -= p.gold; s.holz -= p.holz; s.haupt.splitter -= p.splitter; this.wahl[i] = w; this.uebernimm(); s.melde('heldtalent', { h: this.h, id: this.auswahl(i)[w].id }); return { ok: true };
  }
  /** Einmal je Held und Partie: Eine Entscheidung kommt zurück, und mit ihr alles, was sie gekostet hat. */
  korrigiere(i) {
    const s = this.spiel; if (this.wahl[i] === null) return { ok: false, grund: 'Hier ist noch nichts gewählt' }; if (this.korrigiert) return { ok: false, grund: 'Die Korrektur ist schon verbraucht' }; if (s.zustand !== 'bauen' || s.vorbei) return { ok: false, grund: 'Nur zwischen den Wellen' };
    const p = this.stufen[i]; s.gold += p.gold; s.holz += p.holz; s.haupt.splitter += p.splitter; this.wahl[i] = null; this.korrigiert = true; if (i === 0) this.lied = []; this.uebernimm(); return { ok: true };
  }
  uebernimm() { this.h.talent.baue(); this.h.rechne(); }

  /** Die gewählten Knoten in der Form der Talente. */
  get knoten() {
    const d = this.d, l = []; if (!d) return l; if (this.wahl[0] !== null) l.push({ ...d.umbau[this.wahl[0]], stelle: d.faehigkeit }); if (this.wahl[2] !== null) l.push(d.pakt);
    if (this.wahl[1] === 1) { const t = d.turm, r = this.spiel.daten.veteran.regeln.turm; l.push({ id: 'turmbund', regeln: [{ wann: 'zauber', f: [t.f], tut: [{ was: 'tuerme', id: 'turmbund', arten: t.arten, art: t.art, um: t.um, r: t.r, wert: r[t.art], dauer: r.dauer }] }] }); } return l;
  }
  /** Wert eines Heldenbaus nach dem Bündnis. */
  bauwert(art, k, v) { const b = this.wahl[1] === 0 && this.d?.bau[art]?.[1]; if (!b) return v; if (b.setz && k in b.setz) return b.setz[k]; if (b.plus?.[k]) return Math.round((v + b.plus[k]) * 1e4) / 1e4; return b.faktor?.[k] ? v * b.faktor[k] : v; }
  /** Das Bündnis trägt die Zusammenarbeit über die ganze Karte. */
  ueberall(art) { return this.wahl[1] === 0 && !!this.d?.bau[art]?.[1].ueberall; }

  /** Legt fest, welche zwei Türme das Kriegslied bekommen. Noch einmal antippen nimmt den Turm wieder heraus. */
  waehleLied(t) { const da = this.lied.findIndex(([x, y]) => x === t.kx && y === t.ky); if (da >= 0) this.lied.splice(da, 1); else { this.lied.push([t.kx, t.ky]); if (this.lied.length > 2) this.lied.shift(); } }
  singt(t) { return this.lied.some(([x, y]) => x === t.kx && y === t.ky); }

  sichere() { return this.wahl.some((w) => w !== null) || this.korrigiert ? { veteran: { wahl: [...this.wahl], ...(this.korrigiert ? { korrigiert: true } : {}), ...(this.lied.length ? { lied: this.lied.map((p) => [...p]) } : {}) } } : {}; }
  /** Unbekanntes fällt heraus. Ältere Stände haben noch nichts gewählt. */
  lade(d) { this.leer(); if (!this.d || !d) return; ART.forEach((_, i) => { const w = d.wahl?.[i]; if (Number.isInteger(w) && w >= 0 && w < (i === 2 ? 1 : 2)) this.wahl[i] = w; }); this.korrigiert = !!d.korrigiert; if (Array.isArray(d.lied)) this.lied = d.lied.filter((p) => Array.isArray(p) && p.length === 2).slice(0, 2); }
}

// ---------- Zielwahl ----------
/** Der gefährlichste Gegner in der Nähe einer Kurve, sonst null. */
export function kurvenziel(h, r) {
  const s = h.spiel, l = s.gegner.aktiv.filter((g) => s.zielbar(g) && !g.daten.flug && weit(g, h) <= r); if (!l.length) return null; const k = kehren(s).filter((p) => weit(p, h) <= r + 1);
  return l.filter((g) => k.some((p) => weit(p, g) <= 0.9)).sort((a, b) => boss(b) - boss(a) || !!b.elite - !!a.elite || b.lp - a.lp)[0] ?? null;
}
const WAHL = {
  vorn: (h, l) => l.sort((a, b) => a.rest - b.rest), hinten: (h, l) => l.sort((a, b) => b.rest - a.rest), stark: (h, l) => l.sort((a, b) => boss(b) - boss(a) || b.lp - a.lp), schwach: (h, l) => l.sort((a, b) => a.lp - b.lp),
  flieger: (h, l) => l.filter((g) => g.daten.flug).sort((a, b) => a.rest - b.rest),
  /** Wer gerade in Reichweite der meisten Türme steht. */
  tuerme(h, l) { const s = h.spiel, t = tuerme(h, 99), n = new Map(l.map((g) => [g, t.reduce((q, m) => q + (trifftArt(m.daten, g) && weit(m, g) <= s.reichweite(m)), 0)])); return l.sort((a, b) => n.get(b) - n.get(a) || a.rest - b.rest); },
};
/** Engt die Gegner in Reichweite auf die ein, denen die umgebaute Fähigkeit gilt. Passt niemand, bleibt es bei der alten Wahl. Dieselbe Rechnung nutzen Kampf und Landemarke. */
export function vorauswahl(h, f, nah, n = 1) { if (!f.zielart) return nah; const l = WAHL[f.zielart](h, [...nah]); return l.length ? l.slice(0, Math.max(1, wert(f.ziele, n) ?? f.wuerfe ?? 1)) : nah; }

// ---------- Syra: zwei Formen des Pfeilhagels ----------
/** Wo der Hagel fällt und wen er wie stark trifft. Ohne Umbau alle in Reichweite. null: Niemand passt dazu. */
export function hagelform(h, f, nah) {
  const s = h.spiel; if (f.form === 'schneise') { const flug = nah.filter((g) => g.daten.flug), l = f.reichweite, a = besteBahn(h, flug.length ? flug : nah, l, f.breit, (g) => s.zielbar(g) && (!flug.length || g.daten.flug)), zx = h.x + Math.cos(a) * l, zy = h.y + Math.sin(a) * l; return { form: 'schneise', x: h.x, y: h.y, zx, zy, breit: f.breit, ziele: nah.filter((g) => neben(g, h.x, h.y, zx, zy) <= f.breit), faktor: (g) => (g.daten.flug ? 1 + f.luftmehr : 1 - f.bodenweniger) }; }
  if (f.form === 'fleck') { const boden = nah.filter((g) => !g.daten.flug); if (!boden.length) return null; const p = dichteste(boden, s.gegner.aktiv.filter((g) => !g.daten.flug), f.radius); return { form: 'fleck', x: p.x, y: p.y, r: f.radius, ziele: s.umkreis(p.x, p.y, f.radius).filter((g) => !g.daten.flug && s.zielbar(g)), faktor: () => 1 }; }
  return { form: '', x: h.x, y: h.y, r: f.reichweite, ziele: nah, faktor: () => 1 };
}
/** Beide Flächen für die Vorschau im Fenster: Ohne Gegner zeigen sie auf das nächste Wegstück. */
export function hagelvorschau(h, f, weg) {
  const da = f.reichweite, l = weg.filter((p) => weit(p, h) <= da), p = l.sort((a, b) => l.filter((q) => weit(q, b) <= 1.3).length - l.filter((q) => weit(q, a) <= 1.3).length || weit(a, h) - weit(b, h))[0]; if (!p) return null;
  if (f.form === 'fleck') return { form: 'fleck', x: p.x, y: p.y, r: f.radius }; let beste = 0, hoch = -1; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, zx = h.x + Math.cos(a) * da, zy = h.y + Math.sin(a) * da, n = weg.filter((q) => neben(q, h.x, h.y, zx, zy) <= f.breit).length; if (n > hoch) { hoch = n; beste = a; } }
  return { form: 'schneise', x: h.x, y: h.y, zx: h.x + Math.cos(beste) * da, zy: h.y + Math.sin(beste) * da, breit: f.breit };
}

// ---------- Folgen ----------
/** Zahlen, die der Nachhall mitnimmt. */
const TEIL = ['schaden', 'jeSekunde', 'bruch', 'fehlend', 'felder'];
/** Nach einer eigenen Fähigkeit: Nachhall vormerken, Heimweg merken. `von`: Wo der Held vorher stand. */
export function nachVeteran(h, f, n, getroffen, von) {
  const s = h.spiel; if (f.kehrt && (h.x !== von.x || h.y !== von.y)) h.heim = { um: s.zeit + f.kehrt, x: von.x, y: von.y };
  if (f.nachhall) wiederhole(h, f, n, f.nachhall, getroffen);
}
/** Merkt eine schwächere Wiederholung einer Fähigkeit vor. `getroffen` sagt, wen sie schon hatte. */
export function wiederhole(h, f, n, q, getroffen) {
  const s = h.spiel, z = f.art === 'zone' ? s.zonen.at(-1) : null, neu = { ...f, nachhall: null, zielart: null, kehrt: 0, zweites: null, wuerfe: 1, mana: 0, erbt: f.erbt }; for (const k of TEIL) if (neu[k] !== undefined && !(k === 'bruch' && !neu[k])) neu[k] = Array.isArray(neu[k]) ? neu[k].map((v) => v * q.anteil) : neu[k] * q.anteil;
  (h.nachhall ??= []).push({ um: s.zeit + q.nach, f: neu, n, stumm: !!q.stumm, weiter: q.weiter, schon: new Set(getroffen.map((g) => g.nr)), ort: z ? { x: z.x, y: z.y } : getroffen[0] ? { x: getroffen[0].x, y: getroffen[0].y } : null });
}
/** Läuft in jedem Takt des lebenden Helden. */
export function veteranTakt(h) {
  const s = h.spiel; if (h.heim && h.heim.um <= s.zeit) { const p = h.heim; h.heim = null; s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y }); h.x = p.x; h.y = p.y; h.weg = []; h.ziel = null; h.holtAus = 0; }
  if (!h.nachhall?.length) return; const jetzt = h.nachhall.filter((q) => q.um <= s.zeit); if (!jetzt.length) return; h.nachhall = h.nachhall.filter((q) => q.um > s.zeit);
  for (const q of jetzt) {
    const r = (q.f.reichweite ?? 3) + 1, fern = (g) => !q.ort || !q.f.radius || weit(g, q.ort) > q.f.radius; let l = s.gegner.aktiv.filter((g) => s.zielbar(g) && weit(g, h) <= r); if (q.weiter) l = l.filter((g) => !q.schon.has(g.nr) && fern(g)).sort((a, b) => weit(a, q.ort ?? h) - weit(b, q.ort ?? h)).slice(0, 1); if (!l.length) continue;
    const vor = h.trefferliste, vorher = s.zonen.length; h.trefferliste = null; h.stumm = q.stumm; try { h.entfalte(q.f, q.n, () => {}, l); } finally { h.stumm = false; h.trefferliste = vor; } if (q.stumm) for (const z of s.zonen.slice(vorher)) z.stumm = true;
  }
}
/** Tod oder Ende der Welle: Nichts davon bleibt liegen. */
export function veteranLeer(h) { h.heim = null; h.nachhall = null; }

/** Die zwei Türme, denen Melias Lied gilt: zuerst die festgelegten, sonst die stärksten. */
export function liedtuerme(h, f) { const s = h.spiel, l = tuerme(h, f.turmRadius ?? 99), v = h.veteran, kraft = (t) => s.turmSchaden(t) * t.daten.takt; return l.sort((a, b) => v.singt(b) - v.singt(a) || kraft(b) - kraft(a)).slice(0, 2); }
/** Junos Bild zerspringt am Ende seiner Zeit. */
export function zerspringe(s, q) { const h = q.held, z = q.zerspringt; q.weg = true; s.melde('explosion', { x: q.x, y: q.y, r: z.r }); for (const g of h.kette.umkreis(q.x, q.y, z.r)) if (s.zielbar(g)) h.kette.abgeleitet(g, h.schaden * z.anteil, 'held'); }
