// Künste der acht Helden aus 1.24.0: Enna, Ove, Svala, Tamo, Neris, Falk, Yrsa und Silas. Ohne Grafik, gleiche Bauweise wie kuenste5.js.
// Was sich ein Held im Kampf merkt (Marken, Töne, Kohlen, Tropfen, Reserve, Sterne), liegt in `h.acht` und beginnt mit jeder Welle und nach jedem Tod neu.
// Was hier Schaden macht, läuft über `abgeleitet` oder als schlichter Turmschuss und löst nichts Weiteres aus.
import { trifftArt } from './zielkunst.js';
import { bahnpunkte, besteBahn, besterKegel, sicherNeben } from './kunstziel.js';
import { stoere } from './gegnerkoennen.js';
import { weit, neben, stufe, melde, mehr, allewege, dichteste } from './kunsthilfe.js';

const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g)), boss = (g) => !!g.daten.leben;
const boden = (g) => !g.daten.flug && !g.daten.ding, tempo = (g) => g.daten.tempo * g.eile * g.bremse;
const staerkster = (l) => l.reduce((a, g) => (!a || g.lp > a.lp ? g : a), null), vorderster = (l) => l.reduce((a, g) => (!a || g.rest < a.rest ? g : a), null);
/** Alles, was sich der Held gerade merkt. */
export const lage = (h) => (h.acht ??= {});
export const achtLeer = (h) => { h.acht = null; };
/** Eine dauernde Fähigkeit mit diesem Merkmal samt ihren Werten im gelernten Rang, sonst null. */
function kann(h, k) { for (let i = 0; i < 5; i++) { const n = h.gelernt[i], v = n && h.faehigkeit(i).effekt; if (v?.art === k) return { i, ...Object.fromEntries(Object.entries(v).map(([a, b]) => [a, stufe(b, n)])) }; } return null; }
/** Meldet dem Talentbaum und dem Heldenbau, dass eine dauernde Fähigkeit gerade gewirkt hat. */
function gewirkt(h, i, art, g) { h.talent.eigen.auf('kunst', art, { g, i }); h.talent.ereignis('zauber', g?.weg ? null : g, g && !g.weg ? [g] : [], i); if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art }, ziel: g ?? h }); }
const kraft = (h) => 1 + h.zauberkraft;

// ---------- Enna: zwei Zeichen am Weg ----------
const ZEICHENWEITE = 4.6, STRICH = 0.75, KREIDELUFT = 5, LUFTFELDER = 2.2;
/** Flieger laufen über keinen Strich. Sie bekommen die Marke direkt, und Wiedersehen trifft sie, sobald sie ein Stück weitergeflogen sind. */
function kreideInDerLuft(h, f, w) { const s = h.spiel; for (const g of flieger(h, KREIDELUFT).filter((q) => !lage(h).marken?.has(q.nr)).sort((a, b) => a.rest - b.rest).slice(0, w('luft'))) { melde(h, 'visier', h, { zx: g.x, zy: g.y, flug: true, farbe: f.farbe }); zeichne(h, g, w('dauer')); mehr(s, g, w('mehr'), w('dauer')); h.kette.abgeleitet(g, w('schaden')); } }
/** Zwei Kurven desselben Wegs nahe bei ihr, die erste weiter vorn. Neu gesucht wird nur, wenn sich Weg oder Stelle ändern. */
export function zeichen(h) {
  const f = h.spiel.feld, p = h.posten, alt = h.zeichenort; if (alt && alt.zu === f.fluss && alt.px === p.x && alt.py === p.y) return alt;
  let a = null, b = null, bahn = null, hoch = -Infinity;
  for (const w of allewege(h.spiel)) {
    let lang = 0; const fern = w.map(() => 0); for (let i = w.length - 2; i >= 0; i--) fern[i] = lang += weit(w[i], w[i + 1]); // Restweg in Feldern wie bei den Gegnern, Schrägen zählen 1,41
    const nah = w.map((q, i) => ({ ...q, i, rest: fern[i] })).filter((q) => q.i > 0 && q.rest > 0 && weit(q, p) <= ZEICHENWEITE), kurven = nah.filter(({ i, x, y }) => x - w[i - 1].x !== w[i + 1].x - x || y - w[i - 1].y !== w[i + 1].y - y);
    for (const l of [kurven, nah]) { let da = false; for (const q of l) for (const r of l) { const d = r.i - q.i; if (d < 3) continue; da = true; const n = Math.min(d, 7) - Math.max(0, d - 9) * 0.4 - (weit(q, p) + weit(r, p)) * 0.05 + (l === kurven ? 3 : 0); if (n > hoch) { hoch = n; a = q; b = r; bahn = w; } } if (da) break; }
  }
  return h.zeichenort = { zu: f.fluss, px: p.x, py: p.y, a, b, bahn };
}
/** Bodengegner, die das erste Zeichen noch vor sich haben. */
const davor = (h, a) => (a ? zielbare(h.spiel).filter((g) => boden(g) && g.rest > a.rest - 0.4 && weit(g, a) <= 5) : []);
function zeichne(h, g, dauer) { const l = lage(h), m = (l.marken ??= new Map()); m.set(g.nr, { g, nr: g.nr, bis: h.spiel.zeit + dauer, tief: g.rest, lief: 0, zu: h.spiel.feld.fluss }); melde(h, 'schlag', g, { farbe: '#ffe45a' }); }
/** Der Treffer am zweiten Zeichen. Er gilt je Marke einmal und wächst mit der Strecke, die der Gegner wirklich vorwärts lief. */
function wiedersehen(h, m, zuschlag = 0) {
  const w = kann(h, 'zweites'), mass = kann(h, 'mass'), g = m.g; lage(h).marken.delete(m.nr); if (!w) return; const n = Math.min(mass?.felder ?? 0, m.lief);
  melde(h, 'visier', h, { zx: g.x, zy: g.y, farbe: '#ffe45a' }); h.kette.abgeleitet(g, (w.schaden * kraft(h) + h.schaden * w.faktor) * (1 + n * (mass?.je ?? 0)) * (1 + zuschlag), 'held'); gewirkt(h, w.i, 'wiedersehen', g);
}
function ennaTakt(h, l) {
  const s = h.spiel, z = zeichen(h), k = l.korrektur?.bis > s.zeit ? l.korrektur : null, b = k ?? z.b;
  if (l.strich && (l.strich.bis <= s.zeit || !z.a)) l.strich = null;
  if (l.strich) for (const g of s.gegner.aktiv) if (l.strich.n > 0 && !g.weg && boden(g) && !l.strich.schon.has(g.nr) && weit(g, z.a) <= STRICH) { l.strich.n--; l.strich.schon.add(g.nr); zeichne(h, g, l.strich.dauer); mehr(s, g, l.strich.mehr, l.strich.dauer); h.kette.abgeleitet(g, l.strich.schaden); }
  for (const m of [...(l.marken?.values() ?? [])]) {
    const g = m.g; if (g.weg || g.nr !== m.nr || m.bis <= s.zeit) { l.marken.delete(m.nr); continue; }
    // Nach einem Umbau misst sie ab der neuen Stelle weiter. Zurückgezogene Felder zählen beim zweiten Mal nicht noch einmal.
    if (m.zu !== s.feld.fluss) { m.zu = s.feld.fluss; m.tief = g.rest; } else if (g.rest < m.tief) { m.lief += m.tief - g.rest; m.tief = g.rest; }
    if (g.daten.flug ? m.lief >= LUFTFELDER : b && weit(g, b) <= STRICH) wiedersehen(h, m, k?.mehr);
  }
  const p = l.plan; if (p?.bis <= s.zeit) l.plan = null; else if (p) for (const g of s.gegner.aktiv) if (!g.weg && boden(g) && !p.schon.has(g.nr) && p.orte.some((o) => weit(g, o) <= STRICH)) { p.schon.add(g.nr); melde(h, 'schlag', g, { farbe: p.farbe }); if (!g.daten.immun) { if (p.haelt) s.betaeube(g, p.haelt); else s.bremse(g, p.bremse, 2); } if (p.markiert) zeichne(h, g, p.markiert); if (p.wirft) s.schiebe(g, p.wirft, 6); h.kette.abgeleitet(g, p.schaden); }
}

// ---------- Ove: hört, wer gleich etwas tut ----------
/** Sekunden bis zur nächsten Aktion eines Gegners. 0 heißt: Er bereitet sie gerade vor. Unendlich: Er kann nichts oder darf nicht. */
export function bevor(s, g) {
  const { kann: k, koennen, schildAlle, schildDauer, heilt, untot } = g.daten, z = g.k; if (g.weg || g.stummBis > s.zeit || g.bannBis >= s.zeit) return Infinity; if (z.hall) return 0;
  if (k?.art === 'trommel' || k?.art === 'locken') return z.holt > 0 ? 0 : z.uhr ?? k.erst;
  if (k?.art === 'schub') return z.holt > 0 ? 0 : z.gleitet > 0 ? Infinity : Math.max(0.1, (k.felder - (z.flog ?? -k.einfuehrung)) / Math.max(0.1, tempo(g)));
  if (k?.art === 'glut') return z.holt > 0 ? 0 : z.holt === undefined ? 1 + 6 * Math.max(0, g.lp / g.maxLp - k.schwelle) : Infinity;
  if (k?.art === 'harz') return (z.lief ?? 0) > k.felder - 0.5 ? 0 : (k.felder - (z.lief ?? 0)) / Math.max(0.1, tempo(g));
  if (koennen) return Math.max(0.1, g.kraftUhr ?? koennen.alle * 0.6); if (schildAlle) { const t = (s.zeit - g.geburt) % schildAlle; return t > schildAlle - schildDauer ? 0 : schildAlle - schildDauer - t; }
  if (heilt) return g.lp < g.maxLp * 0.4 ? 0 : 1 + 5 * g.lp / g.maxLp; if (untot && !g.stand) return g.lp < g.maxLp * 0.3 ? 0 : Infinity; return Infinity;
}
/** Bricht ab, was der Gegner gerade vorbereitet. Bei Bossen zählt Ove nur als ein weiterer Angreifer. Liefert, ob es etwas gab. */
export function unterbrich(h, g) {
  const s = h.spiel, k = g.daten.kann, z = g.k; if (boss(g)) { if (!z.hall || z.hall.wer.has(h)) return false; stoere(s, g, h); return true; } if (bevor(s, g) > 0) return false;
  if (k?.art === 'trommel' || k?.art === 'locken') { z.holt = 0; z.uhr = k.alle; } else if (k?.art === 'schub') { z.holt = 0; z.flog = 0; } else if (k?.art === 'glut') { z.holt = 0; z.aus = true; } else if (k?.art === 'harz') z.lief = 0; else if (g.daten.schildAlle) g.bannBis = s.zeit + g.daten.schildDauer; else g.stummBis = s.zeit + 4;
  s.melde('gegnerkraft', { art: 'gestoert', g, x: g.x, y: g.y }); return true;
}
function gibTon(h) { const l = lage(h), max = kann(h, 'toene')?.max ?? 1; if ((l.toene ?? 0) >= max) return false; l.toene = (l.toene ?? 0) + 1; h.spiel.melde('talent', { form: 'schild', x: h.x, y: h.y, farbe: '#ffd27a' }); return true; }
function oveTakt(h, l) {
  const s = h.spiel, t = kann(h, 'gegenton'); if (!l.gehoert?.length) return;
  l.gehoert = l.gehoert.filter((m) => {
    const g = m.g; if (g.weg || g.nr !== m.nr) return false; if (t && !(l.tonUm > s.zeit) && unterbrich(h, g)) { l.tonUm = s.zeit + t.pause; m.traf = true; melde(h, 'klang', g, { r: 0.9, farbe: '#ffd27a' }); h.kette.abgeleitet(g, t.schaden * kraft(h) + h.schaden * t.faktor, 'held'); gibTon(h); gewirkt(h, t.i, 'gegenton', g); if (kann(h, 'toene')) gewirkt(h, kann(h, 'toene').i, 'nachhall', g); }
    if (m.bis > s.zeit) return true; if (!m.traf) gibTon(h); return false; // Vergeblich gelauscht: Der Ton bleibt ihm für den Feinen Riss.
  });
}

// ---------- Schlichte Zusatzschüsse der Türme (Svala und Falk) ----------
/** Türme, deren Geschoss sich als einfacher Treffer schicken lässt: kein Strahl, kein Boden, keine Wachen, kein Spiegel, kein Heldenbau. */
export const schlichtbar = (t) => { const d = t.daten; return !!d.typ && !!d.tempo && !d.held && !d.boden && !d.stampft && !d.strahl && !d.wachen && !d.spiegelt; };
/** Bodenschützen, die der Wind auf Flieger lenken kann. */
export const windtauglich = (t) => schlichtbar(t) && !t.daten.luft;
/** Ein Geschoss, das nur seinen Grundschaden macht: keine Fläche, kein Zug, kein Gift, keine Steine, kein Gold, kein Bosszuschlag. */
export function schlicht(h, t, g, anteil) { const s = h.spiel; t.rueck = 1; t.winkel = Math.atan2(g.y - t.y, g.x - t.x); s.schuesse.hole({ schlicht: h, turm: t, konto: t, anteil, held: null, tempo: Math.max(10, t.daten.tempo), art: t.daten.schein ?? t.art, gegner: g, nr: g.nr, last: 0, x: t.x, y: t.y - 0.3, zx: g.x, zy: g.y, winkel: t.winkel }); s.melde('schuss', t); }
/** Landet ein schlichtes Geschoss, trifft es genau diesen einen Gegner. */
export function schlichtTrifft(s, e) { const g = e.gegner, t = e.turm; if (!g || g.weg) return; s.urheber = t; s.schuetze = t; const { x, y } = g, n = s.schade(g, s.turmSchaden(t) * e.anteil, t.daten.typ); t.summe += n; const l = e.schlicht.acht; if (l) l.half = (l.half ?? 0) + n; s.melde('turmtreffer', { x, y, art: e.art, winkel: e.winkel, flug: !!g.daten.flug }); }
/** Weht ein Windfenster, nimmt der Turm zuerst den Flieger, der dem Ausgang am nächsten ist. Sein nächster Schuss wartet wie immer. */
export function windschuss(s, t) {
  const w = t.wind; if (!w) return false; if (w.bis <= s.zeit || !w.h.lebt) { t.wind = null; return false; } if (t.warte > 0) return false; const r = s.reichweite(t), g = vorderster(zielbare(s).filter((q) => q.daten.flug && weit(q, t) <= r)); if (!g) return false;
  t.warte = 1 / (t.daten.takt * (1 + s.aura(t, 'tempo'))); t.schussUm = s.zeit; schlicht(w.h, t, g, w.anteil); return true;
}
const stark = (s, t) => s.turmSchaden(t) * t.daten.takt, umTuerme = (h, r, darf) => h.spiel.tuerme.filter((t) => darf(t) && weit(t, h) <= r && !(t.lahmBis > h.spiel.zeit));
/** Svalas Schützen: zuerst, wer jetzt einen Flieger erreicht, dann der stärkste. */
function schuetzen(h, r) { const s = h.spiel, da = zielbare(s).filter((g) => g.daten.flug), trifft = (t) => da.some((g) => weit(g, t) <= s.reichweite(t) + 0.8); return umTuerme(h, r, windtauglich).sort((a, b) => trifft(b) - trifft(a) || stark(s, b) - stark(s, a)); }
const flieger = (h, r) => zielbare(h.spiel).filter((g) => g.daten.flug && weit(g, h) <= r), restflug = (g) => g.rest / Math.max(0.1, tempo(g) * (g.k.gleitet > 0 ? g.sturm : 1));

// ---------- Falk: Nachschub ----------
/** Türme mit Ziel, für Falk sortiert: zuerst wer die letzten Felder verteidigt, dann der stärkste. */
function versorgbar(h, r) { const s = h.spiel, letzter = kann(h, 'letzter'); return umTuerme(h, r, schlichtbar).map((t) => ({ t, g: s.waehleZiel(t) })).filter((q) => q.g && !q.g.daten.ding).map((q) => ({ ...q, not: !!letzter && q.g.rest < letzter.felder })).sort((a, b) => b.not - a.not || stark(s, b.t) - stark(s, a.t)); }
function zusatzschuss(h, { t, g, not }, anteil) { const letzter = not ? kann(h, 'letzter') : null; melde(h, 'draht', h, { zx: t.x, zy: t.y, farbe: '#ffb070' }); schlicht(h, t, g, anteil * (1 + (letzter?.schuss ?? 0))); h.talent.eigen.auf('geliefert', t, g); if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: 'zusatzschuss' }, ziel: g }); }
/** Nahe Geschütze schießen einmal zusätzlich. Fehlt dem Turm ein eigenes Ziel, setzt er aus. Mit `ziel` schießen alle, die es erreichen, auf dasselbe. */
export function turmsalve(h, { r = 4, zahl = 1, anteil = 1, ziel = null }) {
  const s = h.spiel, l = umTuerme(h, r, schlichtbar).map((t) => ({ t, g: ziel && !ziel.weg && s.zielbar(ziel) && s.trifftBei(t, ziel) && trifftArt(t.daten, ziel) ? ziel : s.waehleZiel(t) })).filter((q) => q.g && !q.g.daten.ding).sort((a, b) => stark(s, b.t) - stark(s, a.t)).slice(0, zahl);
  for (const q of l) { melde(h, 'draht', h, { zx: q.t.x, zy: q.t.y, farbe: '#ffb070' }); schlicht(h, q.t, q.g, anteil); } return l.length;
}
function falkTakt(h, l, dt) {
  const s = h.spiel, w = kann(h, 'nachschub'); if (l.salve?.length) { const jetzt = l.salve.filter((e) => e.um <= s.zeit); l.salve = l.salve.filter((e) => e.um > s.zeit); for (const e of jetzt) for (const q of versorgbar(h, 99).filter((v) => e.tuerme.includes(v.t))) zusatzschuss(h, q, e.anteil); }
  if (!w || (l.uhr = (l.uhr ?? 0) - dt) > 0) return; l.uhr = 0.25; const lager = (l.lager ??= new Map()), da = umTuerme(h, w.weite, schlichtbar); for (const t of lager.keys()) if (!s.steht(t)) lager.delete(t);
  for (const t of da) { const e = lager.get(t) ?? { leer: 0, bolzen: false, ab: 0 }; lager.set(t, e); const g = s.waehleZiel(t); if (!g || g.daten.ding) { e.leer += 0.25; if (e.leer >= w.leer && e.ab <= s.zeit) e.bolzen = true; continue; } e.leer = 0; if (!e.bolzen) continue; e.bolzen = false; e.ab = s.zeit + w.alle; const letzter = kann(h, 'letzter'); zusatzschuss(h, { t, g, not: !!letzter && g.rest < letzter.felder }, w.anteil); gewirkt(h, w.i, 'nachschub', g); }
}

// ---------- Tamo: Kohlen ----------
export const KOHLEN = 5;
function gibKohle(h, n = 1) { const l = lage(h), vor = l.kohlen ?? 0; l.kohlen = Math.min(KOHLEN, vor + n); l.kaltAb = h.spiel.zeit + haelt(h); if (l.kohlen > vor) melde(h, 'ladung', h, { farbe: '#ff8a3a' }); }
const haelt = (h) => (h.gelernt[0] ? h.faehigkeit(0).haelt : 0) || 20;
/** Ein Turm hat jemanden besiegt. Nur der gebundene Turm bringt Kohle, höchstens eine je Sekunde. Was Tamo selbst besiegt, zählt nie. */
export function turmsieg(s, t) { if (!t) return; for (const h of s.helden) { const l = h.acht; if (h.lebt && l?.turm === t && l.gebunden > s.zeit && !(l.kohleAb > s.zeit)) { l.kohleAb = s.zeit + 1; gibKohle(h); gewirkt(h, 0, 'kohle', null); } } }
function tamoTakt(h, l, dt) {
  const s = h.spiel, r = kann(h, 'restwaerme'), d = kann(h, 'drossel'), g = h.ziel; if (l.turm && (l.gebunden <= s.zeit || !s.steht(l.turm))) l.turm = null; if (l.kohlen > 0 && l.kaltAb <= s.zeit) { l.kohlen--; l.kaltAb = s.zeit + haelt(h); }
  if (r) { if (g && !g.weg && h.inReichweite(g, 0.4)) { if (l.kampf?.nr !== g.nr) l.kampf = { nr: g.nr, seit: 0 }; if ((l.kampf.seit += dt) >= r.nach) { l.kampf.seit = 0; gibKohle(h); gewirkt(h, r.i, 'restwaerme', g); } } else l.kampf = null; }
  if (d && l.turm && l.kohlen >= d.halt) h.talent.tuerme.set('drossel', { tuerme: new Set([l.turm]), art: 'schaden', wert: d.kraft, bis: s.zeit + 0.3 });
  if (l.fronten) { for (const f of l.fronten) { f.weit += f.v * dt; const zx = f.x + Math.cos(f.w) * Math.min(f.weit, f.lang), zy = f.y + Math.sin(f.w) * Math.min(f.weit, f.lang); if (!((f.uhr = (f.uhr ?? 0) - dt) > 0)) { f.uhr = 0.12; melde(h, 'feuerwand', { x: zx, y: zy }, { winkel: f.w, breit: f.breit, farbe: f.farbe }); } for (const g of s.gegner.aktiv) if (!g.weg && !(g.liegt > 0) && !f.schon.has(g.nr) && neben(g, f.x, f.y, zx, zy) <= f.breit) { f.schon.add(g.nr); h.entzuende(g); h.kette.abgeleitet(g, f.schaden); } if (f.weit >= f.lang && f.bett) s.zonen.push({ x: zx, y: zy, r: 1.3, rest: f.bett, uhr: 0.2, schaden: f.schaden * 0.3, farbe: '#ff7a2e', spur: true, feuer: true, held: h }); } l.fronten = l.fronten.filter((f) => f.weit < f.lang); if (!l.fronten.length) l.fronten = null; }
}

// ---------- Neris: Tropfen ----------
export const TROPFEN = 3;
function gibTropfen(h, n = 1) { const l = lage(h), vor = l.tropfen ?? 0; l.tropfen = Math.min(TROPFEN, vor + n); if (l.tropfen > vor) melde(h, 'ladung', h, { farbe: '#6ad8f0' }); }
/** Ein Gegner will heilen. Liefert, welcher Teil davon ankommt. Alle Heilungen laufen über `Spiel.heile`, deshalb fragt jede genau einmal. Jeder Versuch wird höchstens einmal abgefangen. Wo ein Bannturm die Heilung ganz verhindert, wird hier gar nicht erst gefragt. */
export function heilanteil(s, orte, harz = null) {
  if (harz?.licht && harz.licht.h.lebt) { gibTropfen(harz.licht.h); return 1 - harz.licht.anteil; }
  for (const z of s.zonen) if (z.ebbe?.n > 0 && z.rest > 0 && z.held.lebt && orte.some((p) => weit(p, z) <= z.r)) { z.ebbe.n--; gibTropfen(z.held); melde(z.held, 'faden', z, { zx: z.held.x, zy: z.held.y, farbe: '#8ae8ff' }); gewirkt(z.held, 0, 'ebbe', null); return 1 - z.ebbe.anteil; } return 1;
}
const heiler = (d) => !!d.heilt || d.kann?.art === 'harz' || ['nebel', 'geweihbluete'].includes(d.koennen?.art);
/** Kommt in dieser Welle jemand, der heilt? */
function heilwelle(h, l) { const s = h.spiel; if (l.gefragt !== s.welle) { l.gefragt = s.welle; l.heilt = s.plan.some((p) => heiler(s.daten.gegner[p.art])) || s.gegner.aktiv.some((g) => heiler(g.daten)); } return l.heilt; }
/** Ein Vorrat an Punkten, der Schaden abfängt. Ein größerer bleibt bestehen. */
function schilde(h, q, punkte, dauer) { const s = h.spiel; if (q.deckung?.bis > s.zeit && (q.deckung.anteil || q.deckung.punkte > punkte)) return; q.deckung = { punkte, bis: s.zeit + dauer }; s.melde('talent', { form: 'schild', x: q.x, y: q.y, farbe: '#8ae8ff' }); }
const verletzte = (h, r, ab = 0.92) => h.spiel.helden.filter((q) => q.lebt && q.lp < q.maxLp * ab && weit(q, h) <= r).sort((a, b) => a.lp / a.maxLp - b.lp / b.maxLp);

// ---------- Yrsa: der Schwur ----------
/** Unter diesem Anteil Leben löst sich das Band von selbst. */
export const BANDNOT = 0.35;
const gefaehrte = (h, r) => h.spiel.helden.filter((q) => q !== h && q.lebt && weit(q, h) <= r).sort((a, b) => weit(a, h) - weit(b, h))[0] ?? null;
/** So viel Schaden kann sie als Reserve tragen. */
export const reservegrenze = (h) => { const f = kann(h, 'standfest'); return (f?.grenze ?? 90) + h.stufe * (f?.jeStufe ?? 6); };
function lagere(h, n) { const l = lage(h); l.reserve = Math.min(reservegrenze(h), (l.reserve ?? 0) + n); }
/** Ein Held verliert gleich Leben. Wer ihm den Schwur gab, trägt einen Teil davon. Liefert, was für ihn übrig bleibt. */
export function schwur(q, weg) {
  if (!(weg > 0)) return weg; const s = q.spiel;
  for (const h of s.helden) { const b = h.acht?.band; if (!b || b.bis <= s.zeit || !h.lebt || (b.q ?? h) !== q) continue; if (h.lp < h.maxLp * BANDNOT || weit(h, q) > b.weite) { h.acht.band = null; continue; }
    const n = b.q ? Math.min(weg * b.anteil, h.lp - 1) : weg * b.anteil / 2; weg -= n; if (b.q) { h.lp -= n * 0.8; h.treffer = 0.12; } lagere(h, n); h.verhindert = (h.verhindert ?? 0) + n; } return weg;
}

// ---------- Silas: Sterne ----------
function silasTakt(h, l) {
  const s = h.spiel, k = kann(h, 'kurs'); if (l.dreieck?.um <= s.zeit) { const d = l.dreieck; l.dreieck = null; const drin = zielbare(s).filter((g) => imDreieck(g, d.p)), erster = d.nord ? staerkster(drin) : null; for (const p of d.p) melde(h, 'mstern', p, { n: 6, farbe: d.farbe }); melde(h, 'blick', d.m, { farbe: d.farbe }); for (const g of drin) h.kette.abgeleitet(g, d.schaden * (erster ? (g === erster ? d.nord : d.sonst) : 1)); }
  if (!l.sterne?.length) return;
  for (const p of l.sterne) {
    // Kurz vor dem Einschlag darf er jeden Stern einmal ein Stück nachrücken.
    if (k && !p.gerueckt && p.um - s.zeit <= 0.4) { p.gerueckt = true; const z = dichteste(zielbare(s).filter((g) => weit(g, p) <= p.r + k.felder), s.gegner.aktiv, p.r); if (z && s.umkreis(p.x, p.y, p.r).length < s.umkreis(z.x, z.y, p.r).length) { const v = bahnpunkte(s, z, 0.5).at(-1), d = weit(v, p), n = Math.min(d, k.felder) / (d || 1); p.x += (v.x - p.x) * n; p.y += (v.y - p.y) * n; gewirkt(h, k.i, 'kurskorrektur', z); } }
    if (p.um > s.zeit) continue; p.fertig = true; s.melde('lichtsaeule', { x: p.x, y: p.y, farbe: p.farbe }); melde(h, 'mring', p, { r: p.r, farbe: p.farbe }); const traf = s.umkreis(p.x, p.y, p.r), z = traf[0]; for (const g of traf) h.kette.abgeleitet(g, p.schaden); h.talent.eigen.auf('kunst', 'stern', { p, traf }); if (z) { if (h === s.haupt) s.heldenbau.ereignis('heldwirkung', { e: { art: 'sterntreffer' }, ziel: { x: p.x, y: p.y, daten: z.daten } }); if (l.blick) gewirkt(h, l.blick, 'genauerblick', z); }
  }
  l.sterne = l.sterne.filter((p) => !p.fertig);
}
const seite = (p, a, b) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
export const imDreieck = (p, [a, b, c]) => { const q = [seite(p, a, b), seite(p, b, c), seite(p, c, a)]; return q.every((n) => n >= -1e-9) || q.every((n) => n <= 1e-9); };
/** Wo in `zeit` Sekunden die meisten zugleich stehen. Rechnet mit ihrer Bremsung und ihrem Weg. */
export function treffpunkt(h, nah, r, zeit) { const s = h.spiel, l = zielbare(s).filter((g) => weit(g, h) <= 8).slice(0, 60).map((g) => ({ g, p: bahnpunkte(s, g, zeit).at(-1) })), da = new Set(nah); let b = null, hoch = -1; for (const { g, p } of l) { if (!da.has(g)) continue; const n = l.reduce((m, q) => m + (weit(q.p, p) <= r) * (1 + Math.min(1, q.g.lp / (h.schaden * 20))), 0); if (n > hoch) { hoch = n; b = p; } } return b; }

/** Zuschlag auf alles, was der Held gegen diesen Gegner macht: Oves Töne und Falks Letzter Posten. */
export function achtkraft(h, g) { if (h.id === 'glockenlauscher') return h.acht?.toene ? h.acht.toene * (kann(h, 'toene')?.je ?? 0) : 0; if (h.id !== 'quartiermeister') return 0; const f = kann(h, 'letzter'); return f && g.rest < f.felder ? f.selbst : 0; }
/** Nach einem echten Grundangriff. */
export function achtTreffer(h, g, echt) {
  if (h.id === 'gezeitenhueterin') { const t = kann(h, 'tau'), l = lage(h); if (t && !heilwelle(h, l) && (l.schlaege = (l.schlaege ?? 0) + 1) >= t.treffer) { l.schlaege = 0; gibTropfen(h); gewirkt(h, t.i, 'tau', g); } }
  if (h.id === 'schwurwaechterin') { const e = kann(h, 'einsam'); if (e && !gefaehrte(h, e.weite)) { lagere(h, echt * e.anteil); } }
}

/** Warum eine Kunst gerade nicht geht, sonst null. */
export const HINDERT8 = {
  kreide: (h) => { const { a } = zeichen(h); return !a ? 'Hier ist zu wenig Weg für zwei Zeichen' : davor(h, a).length || flieger(h, KREIDELUFT).length ? null : 'Kein Gegner vor dem ersten Zeichen'; },
  grosserplan: (h) => (zeichen(h).a ? null : 'Hier ist zu wenig Weg für zwei Zeichen'),
  korrektur: (h) => (h.acht?.marken?.size ? null : 'Niemand trägt eine Kreidemarke'),
  feinerriss: (h) => (h.acht?.toene ? null : 'Noch kein Ton gesammelt'),
  windfenster: (h, f) => (umTuerme(h, f.turmweite, (t) => t.daten.typ && !t.daten.held).length ? null : 'Kein Turm in der Nähe'),
  seitenwind: (h, f) => (flieger(h, f.reichweite).length ? null : 'Kein Flieger in der Nähe'),
  landwind: (h) => (zielbare(h.spiel).some((g) => g.daten.flug) ? 'Erst wenn der Himmel frei ist' : null),
  glutpfanne: (h, f) => (umTuerme(h, f.turmweite, (t) => t.daten.typ && !t.daten.held).length ? null : 'Kein Turm in der Nähe'),
  schuerhaken: (h) => (h.acht?.kohlen > 0 ? null : 'Keine Kohle im Ofen'), ofenauf: (h) => (h.acht?.kohlen > 0 ? null : 'Keine Kohle im Ofen'),
  flut: (h, f) => (!(h.acht?.tropfen > 0) ? 'Kein Tropfen gesammelt' : verletzte(h, f.weite).length ? null : 'Niemand ist verletzt'),
  kurierlauf: (h, f) => (versorgbar(h, f.weite).some((q) => weit(q.t, h) > 1.3) ? null : 'Kein Geschütz mit Ziel in der Nähe'), ersatzsehne: (h, f) => (versorgbar(h, f.weite).length ? null : 'Kein Geschütz mit Ziel in der Nähe'), fliegenderwechsel: (h, f) => (versorgbar(h, f.weite).length ? null : 'Kein Geschütz mit Ziel in der Nähe'),
  schwurband: (h) => (h.lp < h.maxLp * BANDNOT ? 'Zu wenig Leben für den Schwur' : h.acht?.band?.bis > h.spiel.zeit ? 'Das Band hält noch' : null),
  vorzeichen: (h) => ((h.acht?.sterne?.length ?? 0) >= (kann(h, 'blickt')?.sterne ?? 1) ? 'Alle Sterne stehen schon' : null),
};
/** Wann eine Kunst von selbst losgeht. Fehlt ein Eintrag, geht sie, sobald sie geht. */
export const KLUG8 = {
  korrektur(h) { const s = h.spiel, { b } = zeichen(h); return [...(h.acht?.marken?.values() ?? [])].some((m) => m.g.rest < 4 || m.bis - s.zeit < 1.6 || (m.lief >= 3 && (!b || weit(m.g, b) > 2.5))); },
  feinerriss: (h) => h.acht.toene >= 2 || zielbare(h.spiel).some((g) => boss(g) && weit(g, h) <= 4) || !zielbare(h.spiel).some((g) => bevor(h.spiel, g) < 3),
  schuerhaken: (h) => h.acht.kohlen > (kann(h, 'drossel') ? 2 : 0), ofenauf: (h) => h.acht.kohlen >= 3,
  flut: (h, f) => h.acht.tropfen >= TROPFEN || verletzte(h, f.weite, 0.7).length > 0,
  uferlicht: (h, f) => h.spiel.tropfen.length > 0 || zielbare(h.spiel).some((g) => weit(g, h) <= f.reichweite && g.lp < g.maxLp * 0.85 && g.lp > h.schaden * 2),
  kurierlauf: (h) => !h.ziel || h.ziel.weg || !h.inReichweite(h.ziel, 0.3) || h.ruhe > 4,
  schwurband: (h) => h.lp > h.maxLp * 0.55, eisenschritt: (h, f) => { const q = gefaehrte(h, f.weite); return !q || weit(q, h) > 1.4 || h.spiel.umkreis(h.x, h.y, f.radius).length > 0; },
  einloesen: (h) => (h.acht?.reserve ?? 0) >= reservegrenze(h) * 0.5,
};
/** Ist jetzt ein sinnvoller Augenblick, wenn die Kunst von selbst losgeht? */
export const klug8 = (h, i) => { const f = h.faehigkeit(i); return KLUG8[f.art]?.(h, f) ?? true; };

export const KUNST8 = {
  // Enna
  kreide(h, f, w) { lage(h).strich = { bis: h.spiel.zeit + f.offen, n: w('zahl'), dauer: w('dauer'), mehr: w('mehr'), schaden: w('schaden'), schon: new Set() }; kreideInDerLuft(h, f, w); const { a, b } = zeichen(h); melde(h, 'mlinie', a, { zx: b.x, zy: b.y, farbe: f.farbe, breit: true }); },
  grosserplan(h, f, w) {
    const { a, b, bahn } = zeichen(h), d = b.i - a.i, i = d >= 5 ? [a.i + Math.round(d / 3), a.i + Math.round(d * 2 / 3)] : [b.i + 2, b.i + 4], orte = (f.eine ? [i[0]] : i).map((n) => bahn[Math.min(bahn.length - 2, n)]);
    lage(h).plan = { bis: h.spiel.zeit + w('dauer'), orte, schon: new Set(), schaden: w('schaden'), bremse: f.bremse, haelt: f.haeltan, markiert: f.markiert, wirft: f.wirft, farbe: f.farbe }; for (const p of orte) melde(h, 'mring', p, { r: 0.9, farbe: f.farbe });
  },
  korrektur(h, f, w) { const s = h.spiel, l = [...lage(h).marken.values()].map((m) => m.g), g = vorderster(l), n = dichteste(l.filter((q) => q.rest < g.rest + 3), l, 1.5), z = l.filter((q) => weit(q, n) <= 1.5).reduce((a, q) => (q.rest < a.rest ? q : a), n), p = bahnpunkte(s, z, 1).at(-1); lage(h).korrektur = { ...p, bis: s.zeit + f.dauer, mehr: w('mehr') }; melde(h, 'mlinie', h, { zx: p.x, zy: p.y, farbe: f.farbe, breit: true }); },
  // Ove
  lauschen(h, f, w, { nah }) { const s = h.spiel, l = lage(h), schon = new Set((l.gehoert ?? []).map((m) => m.nr)), z = nah.filter((g) => !schon.has(g.nr)).map((g) => ({ g, t: bevor(s, g) })).sort((a, b) => (a.t === b.t ? b.g.lp - a.g.lp : a.t - b.t)).slice(0, f.ziele ?? 1); for (const { g } of z) { (l.gehoert ??= []).push({ g, nr: g.nr, bis: s.zeit + w('dauer') }); mehr(s, g, w('mehr'), w('dauer')); melde(h, 'klang', g, { r: 0.7, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden')); } },
  schweigeminute(h, f, w, { nah }) {
    const s = h.spiel, l = lage(h), n = w('anzahl') + (l.toene ?? 0), dauer = Math.min(3, w('dauer')), rufende = f.glockenruf && l.toene ? umTuerme(h, f.glockenruf.r, (t) => t.daten.typ && !t.daten.held) : []; if (rufende.length) { h.talent.tuerme.set('glockenruf', { tuerme: new Set(rufende), art: 'tempo', wert: f.glockenruf.je * l.toene, bis: s.zeit + f.glockenruf.dauer }); for (const t of rufende.slice(0, 6)) s.melde('talent', { form: 'turm', x: t.x, y: t.y, farbe: f.farbe }); } l.toene = 0; const z = nah.map((g) => ({ g, t: bevor(s, g) })).sort((a, b) => (a.t === b.t ? b.g.lp - a.g.lp : a.t - b.t)).slice(0, n); melde(h, 'schlaf', h, { r: 2, farbe: f.farbe });
    const triff = (g, anteil) => { melde(h, 'klang', g, { r: 1, farbe: f.farbe }); if (boss(g)) unterbrich(h, g); else for (const q of f.weiter ? s.umkreis(g.x, g.y, f.weiter) : [g]) if (!boss(q)) q.stummBis = Math.max(q.stummBis, s.zeit + dauer); s.betaeube(g, dauer); h.kette.abgeleitet(g, w('schaden') * anteil); }; for (const { g } of z) triff(g, 1);
    if (f.kanon) (l.kanon ??= []).push({ um: s.zeit + 1.5, tu: () => { for (const { g } of z) if (!g.weg) { melde(h, 'klang', g, { r: 1, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden') * f.kanon); } } });
  },
  feinerriss(h, f, w, { nah }) { const s = h.spiel, ohne = nah.filter((g) => !g.daten.kann && !g.daten.koennen && !g.daten.schildAlle && !g.daten.heilt), g = staerkster(ohne.length ? ohne : nah); lage(h).toene--; melde(h, 'visier', h, { zx: g.x, zy: g.y, flug: !!g.daten.flug, farbe: f.farbe }); s.brich(g, w('bruch'), f.dauer); h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor'), 'held'); },
  // Svala
  windfenster(h, f, w) {
    const s = h.spiel, l = schuetzen(h, f.turmweite).slice(0, f.zahl), schnell = (l.length ? l : umTuerme(h, f.turmweite, (t) => t.daten.typ && !t.daten.held).sort((a, b) => stark(s, b) - stark(s, a))).slice(0, f.zahl); l.forEach((t, i) => { t.wind = { h, bis: s.zeit + w('dauer'), anteil: w('anteil') * (i ? f.zweiter : 1) }; });
    h.talent.tuerme.set('windfenster', { tuerme: new Set(schnell), art: 'tempo', wert: w('tempo'), bis: s.zeit + w('dauer') }); for (const t of schnell) { melde(h, 'draht', h, { zx: t.x, zy: t.y, farbe: f.farbe }); }
  },
  seitenwind(h, f, w) { const s = h.spiel; for (const g of flieger(h, f.reichweite).sort((a, b) => restflug(a) - restflug(b)).slice(0, f.ziele)) { if (g.k.gleitet > 0 || g.k.holt > 0) { g.k.gleitet = 0; g.k.holt = 0; g.k.flog = 0; } if (!boss(g)) g.sturmBis = Math.min(g.sturmBis, s.zeit); if (!g.daten.immun) s.bremse(g, f.bremse, w('dauer')); melde(h, 'mfeder', h, { zx: g.x, zy: g.y, flug: true, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden')); } },
  landwind(h, f, w, { nah }) { const s = h.spiel, l = nah.filter(boden).sort((a, b) => a.rest - b.rest).slice(0, w('ziele')); melde(h, 'kegel', h, { winkel: l[0] ? Math.atan2(l[0].y - h.y, l[0].x - h.x) : 0, breit: 0.5, r: f.reichweite, farbe: f.farbe, wind: true }); for (const g of l) { s.schiebe(g, w('felder'), 5); if (!g.daten.immun) s.bremse(g, f.bremse, 2); h.kette.abgeleitet(g, w('schaden')); } },
  himmelsbruecke(h, f, w, { nah }) { const s = h.spiel, l = schuetzen(h, f.turmweite).slice(0, f.tuerme); for (const t of l) { t.wind = { h, bis: s.zeit + w('dauer'), anteil: f.anteil }; melde(h, 'draht', h, { zx: t.x, zy: t.y, farbe: f.farbe }); } melde(h, 'blick', h, { farbe: f.farbe }); for (const g of nah) { if (g.daten.flug && !g.daten.immun) s.bremse(g, f.bremse, 3); h.kette.abgeleitet(g, w('schaden') * (g.daten.flug ? 1 + (f.luftmehr ?? 0) : f.boden)); } },
  lotsenlicht(h, f, w, { nah }) { const s = h.spiel, l = nah.filter((g) => g.daten.flug).sort((a, b) => restflug(a) - restflug(b)), g = l[0] ?? vorderster(nah), voll = !!l.length; g.sichtBis = Math.max(g.sichtBis, s.zeit + f.dauer); mehr(s, g, w('mehr') * (voll ? 1 : 0.5), f.dauer); s.melde('mal', { x: g.x, y: g.y, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden')); },
  // Tamo
  glutpfanne(h, f, w) { const s = h.spiel, l = lage(h), t = umTuerme(h, f.turmweite, (q) => q.daten.typ && !q.daten.held).map((q) => ({ q, n: stark(s, q) * (0.2 + Math.min(6, zielbare(s).filter((g) => weit(g, q) <= s.reichweite(q)).length)) })).sort((a, b) => b.n - a.n)[0].q; l.turm = t; l.gebunden = s.zeit + f.dauer; h.talent.tuerme.set('glutpfanne', { tuerme: new Set([t]), art: 'tempo', wert: w('tempo'), bis: s.zeit + f.dauer }); melde(h, 'draht', h, { zx: t.x, zy: t.y, farbe: f.farbe }); gibKohle(h); if (f.sofort) { s.melde('feuer', { x: t.x, y: t.y, r: f.radius }); for (const g of s.umkreis(t.x, t.y, f.radius)) h.kette.abgeleitet(g, w('sofort')); } },
  schuerhaken(h, f, w, { nah }) { const a = besterKegel(h, nah, f.winkel); lage(h).kohlen--; h.winkel = a; melde(h, 'kegel', h, { winkel: a, breit: f.winkel, r: f.reichweite, farbe: f.farbe }); for (const g of nah) { const d = Math.abs(((Math.atan2(g.y - h.y, g.x - h.x) - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (d > f.winkel && weit(g, h) > 0.6) continue; h.entzuende(g); h.kette.abgeleitet(g, w('schaden') + h.schaden * f.faktor * kraft(h)); } if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: 'kohle' }, ziel: h }); },
  ofenauf(h, f, w, { nah }) { const l = lage(h), n = l.kohlen, lang = f.lang + f.jeKohle * n, breit = f.breit, a = besteBahn(h, nah, lang, breit), front = (win, teil) => ({ x: h.x, y: h.y, w: win, weit: 0, lang, breit, v: 6, schaden: w('schaden') * (1 + f.mehrje * n) * teil, schon: new Set(), farbe: f.farbe, bett: f.bett }); l.kohlen = 0; h.winkel = a; l.fronten = f.zwei ? [front(a, f.zwei), front(a + Math.PI, f.zwei)] : [front(a, 1)]; },
  // Neris
  ebbe(h, f, w, { nah }) { const s = h.spiel, heilt = nah.filter((g) => heiler(g.daten)), z = dichteste(heilt.length ? heilt : nah, s.gegner.aktiv, f.radius); s.zonen.push({ x: z.x, y: z.y, r: f.radius, rest: w('dauer'), uhr: 0, schaden: w('schaden'), bremse: f.bremse, farbe: f.farbe, held: h, ebbe: { n: w('faengt'), anteil: w('anteil') } }); melde(h, 'mring', z, { r: f.radius, farbe: f.farbe }); },
  flut(h, f, w) { const l = verletzte(h, f.weite); lage(h).tropfen--; for (const q of f.alle ? h.spiel.helden.filter((p) => p.lebt && weit(p, h) <= f.weite) : l.slice(0, 1)) schilde(h, q, w('schild') + h.attr.int * f.jeInt, f.dauer); melde(h, 'mring', l[0] ?? h, { r: 1, farbe: f.farbe }); },
  umkehr(h, f, w, { nah }) {
    const s = h.spiel, l = lage(h), n = l.tropfen ?? 0; l.tropfen = 0; melde(h, 'mring', h, { r: f.reichweite, farbe: f.farbe }); melde(h, 'blick', h, { farbe: f.farbe });
    for (const g of nah) { if (g.huelle > 0) { g.huelle = 0; s.melde('gegnerkraft', { art: 'huelleweg', g, x: g.x, y: g.y }); } if (g.daten.schildAlle) g.bannBis = s.zeit + 4; g.platten = 0; if (f.schiebt) s.schiebe(g, f.schiebt, 5); h.kette.abgeleitet(g, w('schaden') * (1 + n * f.jeTropfen)); }
    if (f.schild) for (const q of s.helden) if (q.lebt && weit(q, h) <= 6) schilde(h, q, w('schild') * (1 + n * 0.35), f.schildzeit);
  },
  uferlicht(h, f, w, { nah }) { const s = h.spiel, t = [...s.tropfen].filter((q) => !q.licht && weit(q, h) <= f.reichweite).slice(0, w('ziele')); for (const q of t) { q.licht = { h, anteil: f.anteil }; melde(h, 'mring', q, { r: 0.6, farbe: f.farbe }); } const l = nah.filter((g) => !g.daten.ding && g.lp < g.maxLp).sort((a, b) => (t.length ? Math.min(...t.map((q) => weit(q, a))) - Math.min(...t.map((q) => weit(q, b))) : (b.maxLp - b.lp) - (a.maxLp - a.lp))), z = (l.length ? l : nah).slice(0, w('ziele')); for (const g of z) { mehr(s, g, w('mehr'), f.dauer); s.melde('mal', { x: g.x, y: g.y, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden')); } },
  // Falk
  kurierlauf(h, f, w) { const s = h.spiel, q = versorgbar(h, f.weite).filter((v) => weit(v.t, h) > 1.3)[0], p = s.freiNeben(q.t); s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y, farbe: f.farbe }); h.x = p.x; h.y = p.y; h.ziel = null; h.holtAus = 0; h.ruhe = 0; h.talent.tuerme.set('kurierlauf', { tuerme: new Set([q.t]), art: 'tempo', wert: w('tempo'), bis: s.zeit + f.dauer }); zusatzschuss(h, q, w('anteil')); },
  ersatzsehne(h, f, w) { zusatzschuss(h, versorgbar(h, f.weite)[0], w('anteil')); },
  fliegenderwechsel(h, f, w) { const l = versorgbar(h, f.weite).slice(0, f.tuerme); for (const q of l) zusatzschuss(h, q, w('anteil')); if (f.zweite) (lage(h).salve ??= []).push({ um: h.spiel.zeit + 1.2, tuerme: l.map((q) => q.t), anteil: w('anteil') * f.zweite }); },
  // Yrsa
  schwurband(h, f, w) { const q = gefaehrte(h, f.weite); lage(h).band = { q, bis: h.spiel.zeit + w('dauer'), anteil: w('anteil'), weite: f.weite + 1 }; if (q) melde(h, 'faden', h, { zx: q.x, zy: q.y, farbe: f.farbe }); h.spiel.melde('talent', { form: 'schild', x: (q ?? h).x, y: (q ?? h).y, farbe: f.farbe }); },
  eisenschritt(h, f, w, { nah }) { const s = h.spiel, q = gefaehrte(h, f.weite), z = q ? { x: q.x, y: q.y, winkel: q.winkel } : dichteste(nah, s.gegner.aktiv, f.radius), p = sicherNeben(h, z, 0.75); s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y, farbe: f.farbe }); h.x = p.x; h.y = p.y; h.ziel = null; h.holtAus = 0; s.melde('stampf', { x: h.x, y: h.y, r: f.radius }); for (const g of s.umkreis(h.x, h.y, f.radius)) { s.betaeube(g, f.betaeubt); h.kette.abgeleitet(g, w('schaden') + h.schaden * f.faktor, 'held'); } },
  einloesen(h, f, w, { nah }) {
    const s = h.spiel, l = lage(h), menge = w('schaden') + (l.reserve ?? 0) * f.wucht, lang = f.reichweite + 0.4; if (f.heilt) h.heile(h.maxLp * f.heilt); if (f.teilt) for (const q of s.helden) if (q.lebt) schilde(h, q, (l.reserve ?? 0) * f.teilt, 6); l.reserve = 0;
    if (f.ring) { s.melde('stampf', { x: h.x, y: h.y, r: f.ring }); for (const g of s.umkreis(h.x, h.y, f.ring)) h.kette.abgeleitet(g, menge, 'held'); return; }
    const a = besteBahn(h, nah, lang, f.breit), zx = h.x + Math.cos(a) * lang, zy = h.y + Math.sin(a) * lang; h.winkel = a; s.melde('riss', { x: h.x, y: h.y, zx, zy, farbe: f.farbe }); for (const g of zielbare(s)) if (neben(g, h.x, h.y, zx, zy) <= f.breit) { h.kette.abgeleitet(g, menge, 'held'); if (!g.weg) s.betaeube(g, 0.6); }
  },
  // Silas
  vorzeichen(h, f, w, { nah }) { const s = h.spiel, l = lage(h), b = kann(h, 'blickt'), p = treffpunkt(h, nah, f.radius, f.vorlauf) ?? nah[0]; l.blick = b?.i; (l.sterne ??= []).push({ x: p.x, y: p.y, um: s.zeit + f.vorlauf, ab: s.zeit, r: f.radius, schaden: (w('schaden') + h.schaden * w('faktor')) * (1 + (b?.mehr ?? 0)), farbe: f.farbe }); },
  sternnadel(h, f, w, { nah }) { const s = h.spiel, st = lage(h).sterne ?? [], im = (g) => st.some((p) => weit(g, p) <= p.r), l = nah.filter(im), g = staerkster(l.length ? l : nah); s.melde('lichtsaeule', { x: g.x, y: g.y, farbe: f.farbe }); h.kette.abgeleitet(g, w('schaden') * (l.length ? 1 + f.immehr : 1)); },
  sternbild(h, f, w, { dicht }) { const s = h.spiel, m = dicht(f.radius), da = zielbare(s), ecken = (a) => [0, 1, 2].map((i) => ({ x: m.x + Math.cos(a + i * Math.PI * 2 / 3) * f.radius, y: m.y + Math.sin(a + i * Math.PI * 2 / 3) * f.radius })); let p = null, hoch = -1; for (let i = 0; i < 8; i++) { const q = ecken(i * Math.PI / 12), n = da.filter((g) => imDreieck(bahnpunkte(s, g, f.vorlauf).at(-1), q)).length; if (n > hoch) { hoch = n; p = q; } } lage(h).dreieck = { p, m: { x: m.x, y: m.y }, um: s.zeit + f.vorlauf, schaden: w('schaden'), farbe: f.farbe, nord: f.nord, sonst: f.sonst }; for (let i = 0; i < 3; i++) melde(h, 'mlinie', p[i], { zx: p[(i + 1) % 3].x, zy: p[(i + 1) % 3].y, breit: true, farbe: f.farbe }); },
};

const TAKT = { wegzeichnerin: ennaTakt, glockenlauscher: oveTakt, ofenhueter: tamoTakt, quartiermeister: falkTakt, sternleser: silasTakt };
/** Läuft in jedem Takt des Helden. Außerhalb der Welle ist alles vergessen. */
export function takt8(h, dt) {
  const l = h.acht, s = h.spiel; if (s.zustand !== 'welle') { if (l) h.acht = null; return; } if (!l && h.id !== 'quartiermeister' && h.id !== 'ofenhueter') return; const m = l ?? lage(h);
  if (m.kanon?.length) { const jetzt = m.kanon.filter((e) => e.um <= s.zeit); m.kanon = m.kanon.filter((e) => e.um > s.zeit); for (const e of jetzt) e.tu(); }
  if (m.band && (m.band.bis <= s.zeit || (m.band.q && (!m.band.q.lebt || !s.helden.includes(m.band.q))) || h.lp < h.maxLp * BANDNOT)) m.band = null; TAKT[h.id]?.(h, m, dt);
}

/** Der sichtbare Vorrat eines Helden für die Leiste: Name, Stand und Höchststand. Null, wenn er keinen hat. */
export function vorrat8(h) {
  const l = h?.acht ?? {}; switch (h?.id) {
    case 'wegzeichnerin': return { name: 'Marken', n: l.marken?.size ?? 0, max: 9, farbe: '#ffe45a' }; case 'glockenlauscher': return { name: 'Töne', n: l.toene ?? 0, max: 3, farbe: '#ffd27a' }; case 'ofenhueter': return { name: 'Kohlen', n: l.kohlen ?? 0, max: KOHLEN, farbe: '#ff8a3a' };
    case 'gezeitenhueterin': return { name: 'Tropfen', n: l.tropfen ?? 0, max: TROPFEN, farbe: '#6ad8f0' }; case 'schwurwaechterin': return { name: 'Reserve', n: Math.round(l.reserve ?? 0), max: Math.round(reservegrenze(h)), farbe: '#d8e4f4', zahl: true }; case 'sternleser': return { name: 'Sterne', n: l.sterne?.length ?? 0, max: 3, farbe: '#c09aff' };
    case 'quartiermeister': return { name: 'Bolzen', n: [...(l.lager?.values() ?? [])].filter((e) => e.bolzen).length, max: 6, farbe: '#ffb070' }; default: return null;
  }
}
/** Was am Boden zu sehen sein muss, damit man die Helden versteht. Gleiche Form wie `legendenmarken`: Kreis (x, y, r) oder Linie (dazu zx, zy, breit). */
export function achtmarken(s) {
  const aus = [], z = s.zeit; for (const h of s.helden) {
    if (h.id === 'wegzeichnerin' && h.lebt) { const { a, b } = zeichen(h), l = h.acht; if (a) { aus.push({ x: a.x, y: a.y, r: 0.5, rest: l?.strich ? 1 : 0.15, farbe: '#ffe45a' }); const k = l?.korrektur?.bis > z ? l.korrektur : b; aus.push({ x: k.x, y: k.y, r: 0.5, rest: l?.marken?.size ? 1 : 0.15, farbe: '#ffb84a' }); } }
    const l = h.acht; if (!l || !h.lebt) continue;
    for (const m of l.marken?.values() ?? []) if (!m.g.weg) aus.push({ x: m.g.x, y: m.g.y, r: 0.3, rest: Math.min(1, (m.bis - z) / 4), farbe: '#ffe45a' }); for (const p of l.plan?.bis > z ? l.plan.orte : []) aus.push({ x: p.x, y: p.y, r: 0.6, rest: 0.8, farbe: '#fff08a' });
    for (const m of l.gehoert ?? []) if (!m.g.weg) aus.push({ x: m.g.x, y: m.g.y, r: 0.42, rest: 0.9, farbe: '#ffd27a' }); if (l.turm) aus.push({ x: l.turm.x, y: l.turm.y, r: 0.62, rest: 0.7, farbe: '#ff8a3a' });
    if (l.band?.q) aus.push({ x: h.x, y: h.y, zx: l.band.q.x, zy: l.band.q.y, breit: 0.12, rest: 1, farbe: '#d8e4f4' }); else if (l.band) aus.push({ x: h.x, y: h.y, r: 0.6, rest: 0.8, farbe: '#d8e4f4' });
    for (const p of l.sterne ?? []) aus.push({ x: p.x, y: p.y, r: p.r * (0.35 + 0.65 * Math.min(1, (z - p.ab) / Math.max(0.1, p.um - p.ab))), rest: 1, farbe: p.farbe }); if (l.dreieck) for (let i = 0; i < 3; i++) { const p = l.dreieck.p[i], q = l.dreieck.p[(i + 1) % 3]; aus.push({ x: p.x, y: p.y, zx: q.x, zy: q.y, breit: 0.14, rest: 1, farbe: '#c09aff' }); }
  }
  for (const t of s.tuerme) if (t.wind?.bis > z) aus.push({ x: t.x, y: t.y, r: 0.66, rest: 0.8, farbe: '#5ae0d8' }); for (const t of s.tropfen) if (t.licht) aus.push({ x: t.x, y: t.y, r: 0.45, rest: 1, farbe: '#8ae8ff' }); return aus;
}
