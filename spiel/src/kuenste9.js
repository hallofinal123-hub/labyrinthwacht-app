// Künste der sechs Helden aus 1.37.0: Volka, Aric, Runa, Gorm, Asla und Pira. Ohne Grafik, gleiche Bauweise wie kuenste8.js.
// Alle sechs schlagen selten, aber schwer zu. Jeder schwere Einschlag meldet sich über `wumms`, damit Bild und Ton ihn gleich behandeln.
// Dauernde Fähigkeiten werden über `h.effekte` gefunden, deshalb wirken sie auch, wenn ein anderer Held sie über einen Erinnerungsstein lernt.
import { neben, weit, melde, mehr, allewege, dichteste } from './kunsthilfe.js';
import { besteBahn, freieGruppe, sicherNeben } from './kunstziel.js';
import { lage } from './kuenste8.js';

const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g)), boss = (g) => !!g.daten.leben, boden = (g) => !g.daten.flug && !g.daten.ding;
const staerkster = (l) => l.reduce((a, g) => (!a || g.lp > a.lp ? g : a), null);
const kann = (h, art) => h.effekte.find((e) => e.art === art);
/** Meldet dem Talentbaum und dem Heldenbau, dass eine dauernde Fähigkeit gerade gewirkt hat. */
function gewirkt(h, e, g, l = g && !g.weg ? [g] : []) { h.talent.eigen.auf('kunst', e.art, { g, e, l }); h.talent.ereignis('zauber', g?.weg ? null : g, l, +e.id[1]); if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: e.art }, ziel: g ?? h }); }
/** Ein schwerer Einschlag: Lichtblitz, Staub, tiefer Ton, kurzes Wackeln. `stark` von 1 bis 3. */
export const wumms = (h, p, r, stark, farbe, e = {}) => melde(h, 'wumms', p, { r, stark, farbe, ...e });
/** Führt etwas später aus. Nach der Welle oder dem Tod des Helden verfällt es. */
const danach = (h, sekunden, tu) => (lage(h).plan9 ??= []).push({ um: h.spiel.zeit + sekunden, tu });
/** Stößt zurück. Die Pause wächst mit jedem Stoß, sonst stünde ein gebremster Pulk vor Runa für immer still und die Welle endete nie. */
function stosse(s, g, felder, tempo = 6) { const alt = g.stoss?.nr === g.nr ? g.stoss : { mal: 0, bis: -1 }; if (alt.bis > s.zeit || !s.schiebe(g, felder, tempo)) return false; g.stoss = { nr: g.nr, mal: alt.mal + 1, bis: s.zeit + 1.5 * (alt.mal + 1) }; return true; }
/** Was die Arten der stärksten Fähigkeit an jedem Einschlag ändern können. Die Zahlen stehen als Merkmale an der Fähigkeit. */
function nachwirkung(h, f, w, p, r, l) {
  const s = h.spiel; for (const g of l) { if (g.weg) continue; if (f.haeltan) s.betaeube(g, f.haeltan); if (f.bricht) s.brich(g, f.bricht, 6); if (f.schwaecht) mehr(s, g, f.schwaecht, 5); if (f.bremst && !g.daten.immun) s.bremse(g, 1 - f.bremst, 3); if (f.schiebt) stosse(s, g, f.schiebt, 5); }
  if (f.brennt) s.zonen.push({ x: p.x, y: p.y, r, rest: f.brennt, uhr: 0.3, schaden: w('schaden') * (f.brennteil ?? 0.2), farbe: f.farbe, held: h }); if (f.heiltsich) h.heile(h.maxLp * f.heiltsich);
}
/** Trifft alle im Umkreis einmal. */
function schlagEin(h, f, w, p, r, menge, stark, { typ = 'zauber', haelt = 0, art = {} } = {}) {
  const s = h.spiel, l = h.kette.umkreis(p.x, p.y, r); wumms(h, p, r, stark, f.farbe, art); for (const g of l) { if (haelt) s.betaeube(g, haelt); h.kette.abgeleitet(g, menge, typ); } nachwirkung(h, f, w, p, r, l); return l;
}
/** Der Wegpunkt, der einem Ort am nächsten liegt, samt seiner Bahn. */
function wegstelle(s, p) { let b = null, d = Infinity; for (const bahn of allewege(s)) bahn.forEach((q, i) => { const n = weit(q, p); if (n < d) { d = n; b = { bahn, i }; } }); return b; }
/** Läuft den Weg vom Ort aus entgegen der Laufrichtung ab und trifft jeden Bodengegner einmal. */
function gegenDenWeg(h, p, felder, breit, tempo, treffe) {
  const w = wegstelle(h.spiel, p); if (!w) return []; const orte = w.bahn.slice(Math.max(0, w.i - felder), w.i + 1).reverse(), schon = new Set();
  orte.forEach((o, i) => danach(h, i / tempo, () => { for (const g of zielbare(h.spiel)) if (boden(g) && !schon.has(g.nr) && weit(g, o) <= breit) { schon.add(g.nr); treffe(g, o, i); } })); return orte;
}

// ---------- Volka: Flieger und weite Würfe ----------
/** Ein abgestürzter Flieger kracht auf alles, was unter ihm läuft. */
function absturz(h, e, g) {
  const s = h.spiel, p = { x: g.x, y: g.y }; wumms(h, p, e.radius, boss(g) ? 3 : 2, '#8ad8ff', { sturz: true });
  for (const q of h.kette.umkreis(p.x, p.y, e.radius)) if (boden(q)) { s.betaeube(q, e.haelt); h.kette.abgeleitet(q, e.schaden + h.schaden * e.faktor); } gewirkt(h, e, g);
}

// ---------- Runa: der kreisende Streitkolben ----------
function kreise(h, l) {
  const s = h.spiel, k = l.kreis; if (k.bis <= s.zeit) { l.kreis = null; h.talent.eigen.auf('kunst', 'kreisende', { k }); return; } if (k.naechster > s.zeit) return; k.naechster = s.zeit + k.takt / (1 + h.schwung);
  k.n++; h.talent.eigen.auf('kunst', 'kreis', { k }); melde(h, 'kugelkreis', h, { r: k.r, farbe: k.farbe, gross: k.gross, dauer: k.takt / (1 + h.schwung) }); let traf = 0;
  for (const g of h.kette.umkreis(h.x, h.y, k.r)) { traf++; h.kette.abgeleitet(g, k.schaden + h.schaden * k.faktor, 'held'); if (k.felder && boden(g)) stosse(s, g, k.felder); }
  if (traf && k.gross) { wumms(h, { x: h.x, y: h.y }, k.r, k.n % 3 === 1 ? 2 : 1, k.farbe, { ring: true }); nachwirkung(h, k.f, k.w, h, k.r, h.kette.umkreis(h.x, h.y, k.r)); }
  const c = kann(h, 'schwungkraft'); if (traf && c) h.schwinge('kugel', c.je, c.haelt, c.max);
}
const kreis = (h, f, w, e) => { lage(h).kreis = { bis: h.spiel.zeit + w('dauer') + 0.01, naechster: 0, n: 0, takt: f.takt, r: f.radius, schaden: w('schaden'), faktor: w('faktor'), felder: w('felder'), farbe: f.farbe, f, w, ...e }; };

// ---------- Asla: die Ladung ----------
export const VOLL = 100;
/** So weit geht es mit ihrer Eigenheit über die volle Ladung hinaus. */
const ueber = (h) => h.talent?.eigen?.w?.ueber ?? 0;
const lade = (h, n) => { const l = lage(h); l.ladung = Math.min(VOLL + ueber(h), (l.ladung ?? 0) + n); };
/** Der Sturmmast lädt Asla mit auf. */
export const ladeAuf = (h, n) => { if (h && kann(h, 'aufladen')) lade(h, n); };
/** Rings um sie, auch gegen Flieger. */
function knall(h, f, menge, r, stark) {
  const s = h.spiel; wumms(h, { x: h.x, y: h.y }, r, stark, f.farbe, { blitz: true }); const l = h.kette.umkreis(h.x, h.y, r); for (const g of l) { h.kette.abgeleitet(g, menge); if (!g.weg && !g.daten.immun) s.bremse(g, 0.6, 1.2); } if (f.nachknall) danach(h, 0.6, () => { wumms(h, { x: h.x, y: h.y }, r, 1, f.farbe, { blitz: true }); for (const g of h.kette.umkreis(h.x, h.y, r)) h.kette.abgeleitet(g, menge * f.nachknall); }); return l;
}

// ---------- Pira: Funken ----------
const FUNKENTIEFE = 3, FUNKENZAHL = 24;
/** Wer gerade Funken trägt. */
export const funkend = (s, g) => !!g.funken && g.funken.nr === g.nr && g.funken.bis > s.zeit;
export function haenge(h, g, v, tiefe = 0) {
  const s = h.spiel; if (g.weg || !s.zielbar(g)) return false; if (tiefe && funkend(s, g)) return false; g.funken = { h, nr: g.nr, bis: s.zeit + v.dauer, schaden: v.schaden, r: v.r, tiefe, dauer: v.dauer };
  melde(h, 'funke', g, { farbe: '#ff7a3a', flug: !!g.daten.flug }); const p = kann(h, 'trockenespulver'); if (p) mehr(s, g, p.mehr, v.dauer); return true;
}
/** Ein Gegner mit Funken fällt. Die Kette hat eine feste Tiefe und eine Höchstzahl je halbe Sekunde, der Rest verpufft. */
export function verpuffe(h, g, v = g.funken, kraft = 1) {
  const s = h.spiel, l = lage(h), p = { x: g.x, y: g.y }; g.funken = null; if (!(l.knallAb > s.zeit - 0.5)) { l.knallAb = s.zeit; l.knalle = 0; } if (++l.knalle > FUNKENZAHL) return;
  wumms(h, p, v.r, 1, '#ff8a4a', { funkelt: true, flug: !!g.daten.flug }); const um = h.kette.umkreis(p.x, p.y, v.r, g), e = kann(h, 'ueberspringen'); if (e && v.tiefe < FUNKENTIEFE) { let n = 0; for (const q of [...um].sort((a, b) => weit(a, p) - weit(b, p))) if (n < e.ziele && haenge(h, q, v, v.tiefe + 1)) n++; if (n) gewirkt(h, e, um.find((q) => !q.weg) ?? null); }
  for (const q of um) h.kette.abgeleitet(q, v.schaden * kraft); h.talent.eigen.auf('kunst', 'funkenknall', { p, v, um }); if (h === s.haupt) s.heldenbau.ereignis('heldwirkung', { e: { art: 'funkenknall' }, ziel: p });
}
const funkenwerte = (h, f, w) => ({ dauer: w('dauer'), schaden: w('knall') * (1 + h.zauberkraft) + h.schaden * f.faktor, r: f.radius });

// ---------- Haken im Kampf ----------
/** Zuschlag auf jeden Treffer des Helden. */
export function kraft9(h, g) {
  let n = h.spiel.heldenbau.gibt(h, 'schaden'); if (h.schaerfe?.bis > h.spiel.zeit) n += h.schaerfe.mehr; for (const e of h.effekte) switch (e.art) {
    case 'weiterarm': n += Math.min(e.max, Math.max(0, weit(g, h) - 1)) * e.je; break;
    case 'absturz': if (g.daten.flug) n += e.luftmehr; break;
    case 'letzterhieb': if (boss(g) && g.lp < g.maxLp * e.bossab) n += e.boss; break;
    case 'bergruhe': n += Math.min(e.max, Math.floor(Math.max(0, h.ruhe) / e.alle)) * e.je; break;
    default:
  } return n;
}
/** Nach einem echten Grundangriff. */
export function treffer9(h, g) {
  h.schaerfe = null;   const s = h.spiel; for (const e of h.effekte) switch (e.art) {
    case 'letzterhieb': richte(h, e, g); break;
    case 'schwungkraft': h.schwinge('kugel', e.je, e.haelt, e.max); break;
    case 'rueckstoss': if (h.kette.jeder(e)) { const l = h.kette.umkreis(g.x, g.y, e.radius); wumms(h, { x: g.x, y: g.y }, e.radius, 1, '#d8a0ff'); for (const q of l) { if (!boss(q)) stosse(s, q, e.felder); h.kette.abgeleitet(q, e.schaden + h.schaden * e.faktor, 'held'); } gewirkt(h, e, g); } break;
    case 'dickerbrocken': if (h.kette.jeder(brockentakt(h, e))) { const p = { x: g.x, y: g.y }; merkeOrt(h, p); wumms(h, p, e.radius, 2, '#d8b080', { fels: true, flug: !!g.daten.flug }); for (const q of h.kette.umkreis(p.x, p.y, e.radius)) { s.betaeube(q, e.haelt); h.kette.abgeleitet(q, e.schaden + h.schaden * e.faktor, 'held'); } gewirkt(h, e, g); } break;
    case 'aufladen': lade(h, e.je); h.kette.abgeleitet(g, e.schaden); { const z = h.acht.zorn; if (z?.bis > s.zeit && !(z.naechster > s.zeit)) { z.naechster = s.zeit + z.pause; const l = knall(h, z.f, z.menge(), z.r, 2); nachwirkung(h, z.f, z.w, h, z.r, l); } } break;
    case 'ueberspringen': if (h.kette.jeder(e)) haenge(h, g, { dauer: 6, schaden: e.schaden + h.schaden * 0.5, r: 1.3 }); break;
    default:
  }
}
/** Am Steinlager ist schon jeder dritte Wurf ein Dicker Brocken. */
const brockentakt = (h, e) => { const b = h.spiel.heldenbau; return h === h.spiel.haupt && b.turm?.art === 'steinlager' && b.heldNah ? { ...e, jeder: e.jeder - 1 } : e; };
/** Angeschlagene fallen sofort, Bosse nie. */
function richte(h, e, g) { if (g.weg || boss(g) || g.daten.ding || g.lp >= g.maxLp * e.grenze) return; melde(h, 'richthieb', g, { farbe: '#ff6a5a', flug: !!g.daten.flug }); h.kette.abgeleitet(g, g.lp * 60, 'held'); if (g.weg) gewirkt(h, e, g); }
/** Wie viel von einem Treffer noch ankommt. */
export function haut9(h, menge) {
  let n = 1; for (const e of h.effekte) { if (e.art === 'dickehaut' && menge < h.maxLp * e.unter) n *= 1 - e.weg; if (e.art === 'blitzhaut') n *= 1 - e.voll * (kann(h, 'aufladen') ? Math.min(1, (h.acht?.ladung ?? 0) / VOLL) : 0.5); } return menge * n;
}
/** Nach einem eingesteckten Treffer. */
export function schmerz9(h, von) {
  for (const e of h.effekte) { if (e.art === 'aufladen') lade(h, e.schmerz); if (e.art === 'blitzhaut' && von && !von.weg && !(h.acht?.hautAb > h.spiel.zeit)) { lage(h).hautAb = h.spiel.zeit + 0.8; melde(h, 'klatsch', von, { zx: h.x, zy: h.y, farbe: '#9ad0ff' }); h.kette.abgeleitet(von, e.zurueck + h.schaden * 0.5); gewirkt(h, e, von); } }
}
/** Ein Gegner fällt, gleich durch wen. */
export function tod9(s, g, held) {
  if (g.daten.flug && held?.effekte) { const e = kann(held, 'absturz'); if (e && held.lebt) absturz(held, e, g); }
  if (g.funken) { if (funkend(s, g) && g.funken.h.lebt && s.helden.includes(g.funken.h)) verpuffe(g.funken.h, g); else g.funken = null; }
}
const merkeOrt = (h, p) => { lage(h).einschlag = { x: p.x, y: p.y, bis: h.spiel.zeit + 14 }; };

/** Warum eine Kunst gerade nicht geht, sonst null. */
export const HINDERT9 = {
  grosserknall: (h) => (kann(h, 'aufladen') && !(h.acht?.ladung >= VOLL) ? 'Noch nicht voll geladen' : null),
  feuerwerkgross: (h) => (zielbare(h.spiel).length ? null : 'Kein Gegner da'), speerregen: (h) => (zielbare(h.spiel).length ? null : 'Kein Gegner da'),
};
/** Wann eine Kunst von selbst losgeht. */
export const KLUG9 = {
  grosserknall: (h, f) => h.spiel.umkreis(h.x, h.y, f.radius).length > 0,
  kreisen: (h, f) => h.spiel.umkreis(h.x, h.y, f.radius).length >= 2 || zielbare(h.spiel).some((g) => boss(g) && weit(g, h) <= f.radius),
  grollen: (h, f) => { const o = h.acht?.einschlag; return !!o && o.bis > h.spiel.zeit && h.spiel.umkreis(o.x, o.y, f.radius).length >= 2 || zielbare(h.spiel).some((g) => boss(g) && weit(g, h) <= f.reichweite); },
  knallfunke: (h, f) => zielbare(h.spiel).some((g) => weit(g, h) <= f.reichweite && !funkend(h.spiel, g)),
};

export const KUNST9 = {
  // Volka
  schwererspeer(h, f, w, { nah }) {
    const s = h.spiel, lang = f.reichweite + 0.8, a = besteBahn(h, nah, lang, f.breit, (g) => s.zielbar(g)), zx = h.x + Math.cos(a) * lang, zy = h.y + Math.sin(a) * lang; h.winkel = a; melde(h, 'speerbahn', h, { zx, zy, breit: f.breit, farbe: f.farbe }); let letzt = null;
    for (const g of zielbare(s)) if (neben(g, h.x, h.y, zx, zy) <= f.breit) { if (f.bruch) s.brich(g, w('bruch'), 6); h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor'), 'held'); if (!letzt || weit(g, h) > weit(letzt, h)) letzt = g; } if (letzt) wumms(h, { x: letzt.x, y: letzt.y }, 0.9, 1, f.farbe, { flug: !!letzt.daten.flug });
  },
  /** Flieger zuerst, danach die Stärksten. Jeder Speer sucht sich beim Einschlag das nächste Ziel, wenn seins schon gefallen ist. */
  speerregen(h, f, w) {
    const s = h.spiel, n = w('anzahl'), l = zielbare(s).filter((g) => !f.nurluft || g.daten.flug).sort((a, b) => !!b.daten.flug - !!a.daten.flug || b.lp - a.lp), ziele = l.length ? l : zielbare(s); melde(h, 'ausholer', h, { farbe: f.farbe });
    for (let i = 0; i < n; i++) { const g = ziele[i % ziele.length]; danach(h, 0.4 + i * f.takt, () => { const q = !g.weg && s.zielbar(g) ? g : staerkster(zielbare(s).filter((z) => z.daten.flug)) ?? staerkster(zielbare(s)); if (!q) return; const nr = q.nr, luft = !!q.daten.flug, ort = { x: q.x, y: q.y }; melde(h, 'speerfall', ort, { farbe: f.farbe, flug: luft }); danach(h, 0.18, () => { const p = !q.weg && q.nr === nr ? { x: q.x, y: q.y } : ort; schlagEin(h, f, w, p, f.radius, w('schaden') * (luft ? 1 + f.luftmehr : 1), i === n - 1 ? 3 : 2, { art: { speer: true, flug: luft } }); }); }); }
  },
  nagel(h, f, w, { nah }) { const s = h.spiel, g = staerkster(nah), p = { x: g.x, y: g.y }; if (boss(g)) s.bremse(g, f.bremse, w('dauer')); else s.betaeube(g, w('dauer')); wumms(h, p, 0.9, 2, f.farbe, { speer: true, flug: !!g.daten.flug }); melde(h, 'nagel', p, { dauer: w('dauer'), farbe: f.farbe, flug: !!g.daten.flug }); h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor'), 'held'); },
  // Aric
  faellhieb(h, f, w, { nah }) {
    const g = staerkster(nah), nr = g.nr; h.winkel = Math.atan2(g.y - h.y, g.x - h.x); h.warte = Math.max(h.warte, f.ausholen + 0.2); melde(h, 'ausholer', h, { farbe: f.farbe }); h.spiel.melde('ausholen', h);
    danach(h, f.ausholen, () => { const l = zielbare(h.spiel).filter((q) => weit(q, h) <= f.reichweite + 0.7), z = !g.weg && g.nr === nr && l.includes(g) ? g : staerkster(l); if (!z) return; const p = { x: z.x, y: z.y }, menge = w('schaden') + h.schaden * w('faktor') + Math.min(z.lp * w('anteil') * (boss(z) ? 0.25 : 1) / h.spiel.endlos.heldenkraft, h.schaden * 6); wumms(h, p, f.radius ?? 1, 2, f.farbe, { klinge: true }); h.kette.abgeleitet(z, menge, 'held'); if (f.radius) for (const q of h.kette.umkreis(p.x, p.y, f.radius, z)) h.kette.abgeleitet(q, menge * f.rand, 'held'); const e = kann(h, 'letzterhieb'); if (e) richte(h, e, z); });
  },
  grosserspalt(h, f, w, { nah }) {
    const s = h.spiel, z = dichteste(nah.filter(boden).length ? nah.filter(boden) : nah, s.gegner.aktiv, 1.6); melde(h, 'ausholer', h, { farbe: f.farbe }); h.winkel = Math.atan2(z.y - h.y, z.x - h.x);
    danach(h, 0.5, () => { const p = z.weg ? h : { x: z.x, y: z.y }, r = f.breit; wumms(h, p, r + 0.5, 3, f.farbe, { fels: true }); const vor = wegstelle(s, p), start = vor ? vor.bahn[Math.min(vor.bahn.length - 1, vor.i + 2)] : p; for (const g of h.kette.umkreis(p.x, p.y, r)) if (g.daten.flug) h.kette.abgeleitet(g, w('schaden') * 0.6, 'held');
      const orte = gegenDenWeg(h, start, w('felder') + 2, r, 11, (g, o) => { s.betaeube(g, f.betaeubt); h.kette.abgeleitet(g, w('schaden'), 'held'); nachwirkung(h, f, w, o, 0.9, [g]); }); orte.forEach((o, i) => danach(h, i / 11, () => { melde(h, 'spalt', o, { zx: orte[i + 1]?.x ?? o.x, zy: orte[i + 1]?.y ?? o.y, farbe: f.farbe }); if (i % 2 === 0) s.zonen.push({ x: o.x, y: o.y, r: 0.9, rest: 4, uhr: 0.2, schaden: 0, bremse: f.bremse, farbe: f.farbe, held: h }); })); });
  },
  kampfansage(h, f, w, { nah }) {
    const s = h.spiel, g = staerkster(nah), wh = wegstelle(s, h), wg = wegstelle(s, g), vorbei = wh && wg && wh.bahn === wg.bahn ? wg.i - wh.i : 0; mehr(s, g, w('mehr'), f.dauer); s.melde('mal', { x: g.x, y: g.y, farbe: f.farbe }); melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: f.farbe });
    if (vorbei > 0 && boden(g)) s.schiebe(g, Math.min(vorbei, f.zieht), 7); else if (boden(g) && weit(g, h) > 1.2 && h.auto !== false && weit(g, h.posten) <= 3) { const p = sicherNeben(h, g, 0.8); s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y, farbe: f.farbe }); h.x = p.x; h.y = p.y; h.weg = []; h.holtAus = 0; } h.ziel = g; h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor'), 'held'); if (f.schirm) h.deckung = { punkte: h.maxLp * f.schirm, bis: s.zeit + 6 };
  },
  // Runa
  kreisen(h, f, w) { kreis(h, f, w, {}); },
  abrissbirne(h, f, w) { melde(h, 'ausholer', h, { farbe: f.farbe }); kreis(h, f, w, { gross: true, naechster: h.spiel.zeit + 0.4 }); },
  loslassen(h, f, w, { nah }) {
    const s = h.spiel, z = freieGruppe(h, nah, f.radius), p = { x: z.x, y: z.y }, menge = () => w('schaden') + h.schaden * w('faktor'); h.winkel = Math.atan2(p.y - h.y, p.x - h.x); melde(h, 'kugelwurf', h, { zx: p.x, zy: p.y, farbe: f.farbe });
    danach(h, 0.35, () => { const l = h.kette.umkreis(p.x, p.y, f.radius); wumms(h, p, f.radius, 2, f.farbe); for (const g of l) { s.betaeube(g, f.betaeubt); h.kette.abgeleitet(g, menge(), 'held'); } }); danach(h, 0.95, () => { melde(h, 'kugelwurf', p, { zx: h.x, zy: h.y, farbe: f.farbe }); for (const g of zielbare(s)) if (neben(g, h.x, h.y, p.x, p.y) <= 0.7) h.kette.abgeleitet(g, menge() * f.rueckweg, 'held'); });
  },
  // Gorm
  felswurf(h, f, w, { nah }) {
    const s = h.spiel, l0 = nah.filter(boden), z = dichteste(l0.length ? l0 : nah, s.gegner.aktiv, f.radius), nr = z.nr; h.winkel = Math.atan2(z.y - h.y, z.x - h.x); melde(h, 'felsflug', h, { zx: z.x, zy: z.y, dauer: 0.5, farbe: f.farbe });
    danach(h, 0.5, () => { const p = { x: z.nr === nr ? z.x : h.x, y: z.nr === nr ? z.y : h.y }, menge = w('schaden') + h.schaden * w('faktor'); merkeOrt(h, p); for (const g of schlagEin(h, { farbe: f.farbe }, w, p, f.radius, menge, 2, { typ: 'held', art: { fels: true, flug: !!z.daten.flug && !z.weg } })) if (!g.weg && !boss(g)) s.betaeube(g, 0.3);
      const orte = gegenDenWeg(h, p, w('felder'), 0.7, 7, (g) => { if (weit(g, p) > f.radius) { if (!boss(g)) stosse(s, g, 0.6); h.kette.abgeleitet(g, menge * f.rollt, 'held'); melde(h, 'schlag', g, { farbe: f.farbe }); } }); if (orte.length > 1) melde(h, 'felsrolle', p, { orte: orte.map(({ x, y }) => ({ x, y })), tempo: 7, farbe: f.farbe }); });
  },
  bergsturz(h, f, w, { dicht }) {
    const z = dicht(f.radius), nr = z.nr, ort = { x: z.x, y: z.y }, s = h.spiel; melde(h, 'ausholer', h, { farbe: f.farbe }); melde(h, 'schatten', ort, { r: f.radius, dauer: 1.9, farbe: f.farbe });
    f.stufen.forEach((k, i) => danach(h, 0.6 + i * 0.65, () => { const wo = !z.weg && z.nr === nr ? z : dichteste(zielbare(s).filter((g) => weit(g, ort) <= 3), s.gegner.aktiv, f.radius) ?? ort, r = f.radius * (0.7 + 0.3 * i), p = { x: wo.x, y: wo.y }; ort.x = p.x; ort.y = p.y; merkeOrt(h, p); schlagEin(h, f, w, p, r, w('schaden') * k, i + 1, { typ: 'held', haelt: f.betaeubt * (i + 1) / 3, art: { fels: true } }); if (i === f.stufen.length - 1) s.zonen.push({ x: p.x, y: p.y, r, rest: 5, uhr: 0.2, schaden: 0, bremse: f.bremse, farbe: f.farbe, held: h }); }));
  },
  grollen(h, f, w, { nah }) {
    const o = h.acht?.einschlag, s = h.spiel, frisch = o && o.bis > s.zeit && weit(o, h) <= f.reichweite + 1.5 && s.umkreis(o.x, o.y, f.radius).length ? o : dichteste(nah, s.gegner.aktiv, f.radius), p = { x: frisch.x, y: frisch.y };
    for (let i = 0; i < 2; i++) danach(h, i * 0.7, () => { wumms(h, p, f.radius, 2 - i, f.farbe, { fels: true }); for (const g of h.kette.umkreis(p.x, p.y, f.radius)) { if (!g.daten.immun) s.bremse(g, f.bremse, w('dauer')); h.kette.abgeleitet(g, w('schaden') * (i ? 0.6 : 1), 'held'); } });
  },
  // Asla
  grosserknall(h, f, w) { const ladung = lage(h).ladung ?? 0; lage(h).ladung = 0; knall(h, f, w('schaden') + h.schaden * w('faktor'), f.radius, 2); h.talent.eigen.auf('kunst', 'entladung', { ladung, r: f.radius }); },
  himmelszorn(h, f, w) { const l = lage(h), menge = () => w('schaden') + h.schaden * w('faktor'); melde(h, 'ausholer', h, { farbe: f.farbe }); l.zorn = { bis: h.spiel.zeit + w('dauer'), naechster: 0, pause: f.pause, r: f.radius, menge, f, w }; lade(h, VOLL); danach(h, 0.35, () => { nachwirkung(h, f, w, h, f.radius, knall(h, f, menge() * f.erster, f.radius + 0.4, 3)); }); },
  blitzsprung(h, f, w, { nah }) {
    const s = h.spiel, z = freieGruppe(h, nah, f.radius), p = sicherNeben(h, z, 0.5); melde(h, 'blitzweg', h, { zx: p.x, zy: p.y, farbe: f.farbe }); s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y, farbe: f.farbe }); h.x = p.x; h.y = p.y; h.weg = []; h.ziel = null; h.holtAus = 0; lade(h, w('ladung')); wumms(h, p, f.radius, 2, f.farbe, { blitz: true }); for (const g of h.kette.umkreis(p.x, p.y, f.radius)) { s.betaeube(g, f.betaeubt); h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor')); }
  },
  // Pira
  knallfunke(h, f, w, { nah }) { const s = h.spiel, v = funkenwerte(h, f, w), z = dichteste(nah, s.gegner.aktiv, 1.6), l = nah.filter((g) => !funkend(s, g)).sort((a, b) => weit(a, z) - weit(b, z)).slice(0, w('ziele')); melde(h, 'funkenwurf', h, { zx: z.x, zy: z.y, farbe: f.farbe }); for (const g of l) { haenge(h, g, v); h.kette.abgeleitet(g, w('schaden')); } },
  /** Erst gehen alle Funken hoch, dann fallen Raketen, Flieger zuerst. */
  feuerwerkgross(h, f, w) {
    const s = h.spiel, n = w('anzahl'); melde(h, 'ausholer', h, { farbe: f.farbe }); danach(h, 0.4, () => { for (const g of zielbare(s).filter((q) => funkend(s, q))) { h.kette.abgeleitet(g, w('schaden') * f.zuend); if (g.funken) verpuffe(h, g, g.funken, f.zuend); } });
    for (let i = 0; i < n; i++) danach(h, 0.6 + i * f.takt, () => { const l = zielbare(s), luft = i % 2 === 0 ? l.filter((g) => g.daten.flug) : [], g = luft.length ? staerkster(luft) : dichteste(l, s.gegner.aktiv, f.radius); if (!g) return; const nr = g.nr, ort = { x: g.x, y: g.y }; melde(h, 'raketenfall', ort, { dauer: 0.25, farbe: f.farbe }); danach(h, 0.25, () => { const p = g.nr === nr && !g.weg ? { x: g.x, y: g.y } : ort, da = schlagEin(h, f, w, p, f.radius, w('schaden'), i === n - 1 ? 3 : 2, { art: { funkelt: true, rakete: true, flug: !!g.daten.flug } }); if (f.streut) for (const q of da.slice(0, 2)) haenge(h, q, { dauer: 6, schaden: w('schaden') * 0.5, r: 1.3 }, 1); }); });
  },
};

/** Der schwere Schlag zur stärksten Fähigkeit der älteren Helden, nur Bild und Ton. `wumms`: [Sekunden danach, Stärke, Umkreis, Merkmal, am Helden]. */
export function ultwucht(h, f) {
  for (const [nach, stark, r, art, selbst] of f.wumms ?? []) danach(h, nach, () => { const s = h.spiel, l = zielbare(s).filter((g) => weit(g, h) <= Math.max(4, f.reichweite ?? 0) + 1), p = selbst || !l.length ? h : dichteste(l, s.gegner.aktiv, r); wumms(h, { x: p.x, y: p.y }, r, stark, f.farbe, art ? { [art]: true } : {}); });
}
/** Läuft in jedem Takt des Helden. */
export function takt9(h) {
  const l = h.acht; if (!l || h.spiel.zustand !== 'welle') return; if (l.plan9?.length) { const jetzt = l.plan9.filter((e) => e.um <= h.spiel.zeit); if (jetzt.length) { l.plan9 = l.plan9.filter((e) => e.um > h.spiel.zeit); for (const e of jetzt) if (h.acht) e.tu(); } } if (h.acht?.kreis) kreise(h, h.acht);
}
/** Der sichtbare Vorrat für die Leiste, gleiche Form wie `vorrat8`. */
export function vorrat9(h) {
  const l = h?.acht ?? {}; switch (h?.id) {
    case 'sturmfaust': return { name: 'Ladung', n: Math.round(l.ladung ?? 0), max: VOLL + ueber(h), farbe: '#7ac0ff', zahl: true };
    case 'kugelschwingerin': { const c = kann(h, 'schwungkraft'), b = h.buffs?.kugel; return c ? { name: 'Schwung', n: b && b.bis > h.spiel.zeit ? b.n : 0, max: c.max, farbe: '#c890ff' } : null; }
    case 'bergbrecher': { const c = kann(h, 'bergruhe'); return c ? { name: 'Bergruhe', n: Math.min(c.max, Math.floor(Math.max(0, h.ruhe) / c.alle)), max: c.max, farbe: '#d8b080' } : null; }
    case 'funkenmeisterin': return { name: 'Funken', n: Math.min(9, h.spiel.gegner.aktiv.reduce((n, g) => n + (!g.weg && funkend(h.spiel, g) ? 1 : 0), 0)), max: 9, farbe: '#ff7a3a' };
    default: return null;
  }
}
