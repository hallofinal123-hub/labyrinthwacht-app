// Künste der zehn Helden der Grenzlande (1.40.0): Alva, Doro, Mei, Koro, Levin, Pim, Bento, Vela, Sahir und Maris. Ohne Grafik, gleiche Bauweise wie kuenste9.js.
// Alles Vorübergehende eines Helden steht in `h.gl`, alles an einem Gegner in `g.gl`. Das Bild liest beides nur, siehe bild3d/grenzland3d.js.
//
// Direkte Treffer sind einzelne Angriffe von Helden und Türmen (`direkt10`). Was hier Schaden austeilt, läuft über `abgeleitet` und löst nichts Weiteres aus.
import { neben, weit, melde, dichteste } from './kunsthilfe.js';
import { bahnpunkte, besteBahn, besterKegel } from './kunstziel.js';

/** Sagt der Eigenheit des Helden, dass hier etwas geschehen ist, das nur er kann. */
const kunde = (h, art, d = {}) => h.talent.eigen.auf('kunst', art, d);
const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g)), boden = (g) => !g.daten.flug && !g.daten.ding, flug = (g) => !!g.daten.flug;
const vorn = (a, b) => a.rest - b.rest, teil = (g) => g.lp / g.maxLp, ort = (p) => ({ x: p.x, y: p.y });
const kann = (h, art) => h.effekte.find((e) => e.art === art), in10 = (h) => (h.gl ??= {}), an = (g) => (g.gl ??= {});
/** Wer in Reichweite steht, der Nächste am Ausgang zuerst. */
const nahe = (h, r) => zielbare(h.spiel).filter((g) => weit(g, h) <= r).sort(vorn);
/** Meldet dem Talentbaum und dem Heldenbau, dass eine dauernde Fähigkeit gerade gewirkt hat. */
function gewirkt(h, e, g, l = g && !g.weg ? [g] : []) { h.talent.eigen.auf('kunst', e.art, { g, e, l }); h.talent.ereignis('zauber', g?.weg ? null : g, l, +e.id[1]); if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: e.art }, ziel: g ?? h }); }
const wumms = (h, p, r, stark, farbe, e = {}) => melde(h, 'wumms', p, { r, stark, farbe, ...e });
/** Führt etwas später aus. Nach der Welle oder dem Tod des Helden verfällt es. */
const danach = (h, sekunden, tu) => (in10(h).plan ??= []).push({ um: h.spiel.zeit + sekunden, tu });
/** Schild für einen Helden. Ein stärkerer, der noch hält, bleibt. */
export function schilde(s, q, punkte, dauer, farbe = '#ffd27a') { const d = q.deckung; if (d && d.bis > s.zeit && (d.anteil || d.punkte > punkte)) return false; q.deckung = { punkte, bis: s.zeit + dauer }; s.melde('talent', { form: 'schild', x: q.x, y: q.y, farbe }); return true; }
export const verwundbarster = (s, p, r) => s.helden.filter((q) => q.lebt && weit(q, p) <= r).sort((a, b) => a.lp / a.maxLp - b.lp / b.maxLp || weit(a, p) - weit(b, p))[0] ?? null;
/** Begehbare Kacheln im Umkreis, als Punkte. */
function plaetze(h, r, ab = 0) { const f = h.spiel.feld, l = []; for (let y = Math.floor(h.y - r); y <= h.y + r; y++) for (let x = Math.floor(h.x - r); x <= h.x + r; x++) { const p = { x: x + 0.5, y: y + 0.5 }, d = weit(p, h); if (d <= r && d >= ab && f.innen(x, y) && !f.zu[f.i(x, y)]) l.push(p); } return l; }
const zahlUm = (l, p, r) => l.reduce((n, g) => n + (weit(g, p) <= r ? 1 : 0), 0);
const bester = (l, wert) => { let b = null, hoch = -Infinity; for (const p of l) { const n = wert(p); if (n > hoch) { hoch = n; b = p; } } return b; };

// ---------- Alva: Waben ----------
export const WABEN = 6;
/** Füllt Waben. Sind alle voll, macht die Wachsdecke daraus einen Schild. */
export function fuelleWaben(h, n) {
  const l = in10(h), s = h.spiel; l.waben = Math.min(WABEN, (l.waben ?? 0) + n); const e = kann(h, 'wachsdecke'); if (!e || l.waben < WABEN) return; const q = verwundbarster(s, h, e.r); if (!q || !schilde(s, q, e.schild, e.haelt, '#ffc84a')) return;
  l.waben = 0; melde(h, 'wachs', q, { farbe: '#ffc84a' }); gewirkt(h, e, null);
}
const biene = (h, von, g) => melde(h, 'biene', von, { zx: g.x, zy: g.y, flug: flug(g), farbe: '#ffc84a' });

// ---------- Mei: Zeichen ----------
export const gezeichnet = (s, g) => { const z = g.gl?.zeichen; return !!z && z.bis > s.zeit; };
/** Schreibt ein Zeichen. Ein stärkeres bleibt stehen. `bau`: Es kommt vom Tuschefass. */
export function zeichne10(s, g, z) { const alt = g.gl?.zeichen; if (g.weg || (alt && alt.bis > s.zeit && alt.menge > z.menge)) return false; if (alt?.ablauf && alt.bis > s.zeit && alt.bis - s.zeit < 0.2) loeseZeichen(s, g, alt.ablauf); if (g.weg) return false; an(g).zeichen = { ...z, bis: s.zeit + z.dauer }; if (z.h) { (in10(z.h).zeichen ??= new Set()).add(g); kunde(z.h, 'geschrieben', { g }); } return true; }
function loeseZeichen(s, g, anteil = 1, durch = {}) {
  const z = g.gl.zeichen; g.gl.zeichen = null; const h = z.h, p = { x: g.x, y: g.y }; if (z.bau) { s.heldenbau.von(z.bau)?.triff(g, z.menge * anteil); s.melde('kunst', { form: 'tinte', ...p, farbe: '#7a8aff', flug: flug(g) }); return z; }
  if (!h.lebt) return z; melde(h, 'tinte', p, { farbe: '#7a8aff', flug: flug(g) }); h.kette.abgeleitet(g, z.menge * anteil); kunde(h, 'zeichen', { g, p, menge: z.menge, ...durch });
  const e = kann(h, 'randnotiz'), l = in10(h); if (e) { if (!(l.notizAb > s.zeit - e.alle)) { l.notizAb = s.zeit; l.notizen = 0; } if (l.notizen < e.hoechstens) { l.notizen++; h.fuelleMana(e.mana); gewirkt(h, e, g); } } return z;
}

// ---------- Koro: Platten ----------
export const PLATTEN = 3;
export const platten = (h) => h.gl?.platten ?? PLATTEN;
function wirfAb(h, n = 1) { const l = in10(h), da = platten(h); l.platten = Math.max(0, da - n); if (Math.min(da, n)) kunde(h, 'zerbricht', { n: Math.min(da, n) }); l.wuchsAb ??= h.spiel.zeit; if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: 'platte' }, ziel: h }); return Math.min(da, n); }
export function neuePlatte(h, n = 1) { const l = in10(h), vor = platten(h); l.platten = Math.min(PLATTEN, vor + n); const plus = l.platten - vor, e = kann(h, 'toepferscheibe'); if (plus && e) { h.heile(e.heilt * plus); gewirkt(h, e, null); } if (plus) kunde(h, 'platte', { n: plus }); if (plus) melde(h, 'platte', h, { farbe: '#ff8a5a' }); if (l.platten >= PLATTEN) l.wuchsAb = null; return plus; }
/** Rüstung, die Koro mit den Platten verliert. */
export const panzer10 = (h) => { const e = h.gl && kann(h, 'hohlbrand'); return e ? -(PLATTEN - platten(h)) * e.ruestung : 0; };

// ---------- Levin: Schnüre ----------
/** Wo sich zwei Strecken kreuzen, sonst null. */
function kreuzung(p, q, a, b) { const rx = q.x - p.x, ry = q.y - p.y, sx = b.x - a.x, sy = b.y - a.y, n = rx * sy - ry * sx; if (Math.abs(n) < 1e-9) return null; const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / n, u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / n; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: p.x + rx * t, y: p.y + ry * t } : null; }
/** Knotenwind: Jede dritte Überquerung weht. */
function gekreuzt(h, p, g) { const e = kann(h, 'knotenwind'), l = in10(h); kunde(h, 'schnur', { p, g }); melde(h, 'schnurschlag', p, { farbe: '#8ad0ff', flug: flug(g) }); if (h === h.spiel.haupt) h.spiel.heldenbau.ereignis('heldwirkung', { e: { art: 'schnur' }, ziel: { x: p.x, y: p.y, gekreuzt: g } }); if (!e || (l.kreuze = (l.kreuze ?? 0) + 1) % e.jeder) return; wumms(h, p, e.radius, 1, '#bfe6ff', { flug: flug(g) }); for (const q of h.kette.umkreis(p.x, p.y, e.radius)) h.kette.abgeleitet(q, e.schaden); gewirkt(h, e, g); }
const drinnen = (z, p) => Math.abs(p.x - z.x) + Math.abs(p.y - z.y) <= z.r;
function schnurtakt(h, l) {
  const s = h.spiel; if (l.schnuere?.length) { l.schnuere = l.schnuere.filter((z) => z.bis > s.zeit); for (const z of l.schnuere) for (const g of [...s.gegner.aktiv]) { if (g.weg || g.liegt > 0) continue; const vor = z.vor.get(g.nr); z.vor.set(g.nr, { x: g.x, y: g.y }); if (!vor || z.schon.has(g.nr) || weit(vor, g) > 0.8) continue; const p = kreuzung(vor, g, z.a, z.b); if (!p) continue; z.schon.add(g.nr); h.kette.abgeleitet(g, z.schaden); if (z.bremst && !g.weg && !g.daten.immun) s.bremse(g, 1 - z.bremst, z.bremsdauer); gekreuzt(h, p, g); } }
  if (l.rauten?.length) { l.rauten = l.rauten.filter((z) => z.bis > s.zeit); for (const z of l.rauten) for (const g of [...s.gegner.aktiv]) {
    if (g.weg || g.liegt > 0) continue; let q = z.wer.get(g.nr); const da = drinnen(z, g); if (!q) { z.wer.set(g.nr, { drin: da, ein: da, aus: false }); continue; } if (q.drin === da) continue; q.drin = da;
    if (da && !q.ein) { q.ein = true; h.kette.abgeleitet(g, z.schaden); if (z.bremst && !g.weg && !g.daten.immun) s.bremse(g, 1 - z.bremst, 3); gekreuzt(h, ort(g), g); } else if (!da && !q.aus) { q.aus = true; h.kette.abgeleitet(g, z.schaden * z.austritt); gekreuzt(h, ort(g), g); } } }
}

// ---------- Pim: Kappen ----------
/** Eine Kappe platzt. Reife Nachbarn werden schneller reif, jede nur einmal. */
function platze(h, k, anteil = 1) {
  const s = h.spiel, l = in10(h); if (k.weg) return; k.weg = true; wumms(h, k, k.r, k.ring ? 2 : 1, k.farbe, { spore: true });
  for (const g of h.kette.umkreis(k.x, k.y, k.r)) { if (k.ring) { if (!k.luft && flug(g)) continue; const n = k.ring.get(g.nr) ?? 0; if (n >= k.hoechstens) continue; k.ring.set(g.nr, n + 1); } h.kette.abgeleitet(g, k.schaden * anteil); }
  kunde(h, 'kappe', { k, anteil });
  const e = !k.ring && kann(h, 'myzel'); if (e) { let n = 0; for (const q of l.kappen) if (!q.weg && !q.ring && !q.schneller && weit(q, k) <= e.r && q.reif > s.zeit) { q.reif -= e.frueher; q.schneller = true; n++; } if (n) gewirkt(h, e, null); } if (h === s.haupt) s.heldenbau.ereignis('heldwirkung', { e: { art: 'kappe' }, ziel: k });
}
export const kappen = (h) => (h.gl?.kappen ?? []).filter((k) => !k.weg && !k.ring);
function kappentakt(h, l) {
  const s = h.spiel, staub = kann(h, 'leuchtstaub'); for (const k of [...l.kappen]) {
    if (k.weg) continue; if (k.bis <= s.zeit) { if (k.ring) platze(h, k); else k.weg = true; continue; } if (k.reif > s.zeit) continue;
    if (s.gegner.aktiv.some((g) => !g.weg && !(g.liegt > 0) && !g.daten.ding && (k.luft || !flug(g)) && weit(g, k) <= 0.55 && !(k.ring && (k.ring.get(g.nr) ?? 0) >= k.hoechstens))) { platze(h, k); continue; }
    if (staub && !k.ring && (k.staub ?? 0) <= s.zeit) { const z = zielbare(s).filter((g) => flug(g) && weit(g, k) <= staub.r).sort(vorn).slice(0, staub.ziele); if (z.length) { k.staub = s.zeit + 1; for (const g of z) { melde(h, 'staub', k, { zx: g.x, zy: g.y, flug: true, farbe: '#d8ff7a' }); h.kette.abgeleitet(g, staub.schaden); } gewirkt(h, staub, z[0]); } }
  }
  l.kappen = l.kappen.filter((k) => !k.weg);
}

// ---------- Bento: Pole ----------
export const geladen = (s, g) => (g.gl?.pol?.bis > s.zeit ? g.gl.pol.art : 0);
export function pole(s, g, art, dauer) { if (g.weg) return; an(g).pol = { art, bis: s.zeit + dauer, seit: s.zeit }; s.melde('kunst', { form: 'pol', x: g.x, y: g.y, farbe: art > 0 ? '#ff5a4a' : '#4a9aff', flug: flug(g) }); }
const bogen = (h, a, b, farbe = '#9ae0ff') => melde(h, 'klatsch', a, { zx: b.x, zy: b.y, farbe });
/** Zwei Gegenpole, die sich nahe kommen, entladen sich. */
function lichtbogen(h, e) {
  const s = h.spiel, plus = [], minus = []; for (const g of s.gegner.aktiv) { const p = !g.weg && geladen(s, g); if (p > 0) plus.push(g); else if (p < 0) minus.push(g); } if (!plus.length || !minus.length) return;
  for (const a of plus) { if (a.weg) continue; const b = minus.filter((g) => !g.weg && geladen(s, g) < 0 && weit(a, g) <= e.r).sort((x, y) => weit(a, x) - weit(a, y))[0]; if (!b) continue; a.gl.pol = b.gl.pol = null; bogen(h, a, b); h.kette.abgeleitet(a, e.schaden); h.kette.abgeleitet(b, e.schaden); gewirkt(h, e, a.weg ? b : a); kunde(h, 'bogen', { a, b }); }
}

// ---------- Vela: Hüllen ----------
export const verglast = (s, g) => !!g.gl?.huelle;
export function huelle(h, g, q) { if (g.weg || g.gl?.huelle) return false; an(g).huelle = { h, n: 0, bis: h.spiel.zeit + q.dauer, ...q }; (in10(h).huellen ??= new Set()).add(g); melde(h, 'glas', g, { farbe: '#e8a8ff', flug: flug(g) }); return true; }
/** Die Hülle platzt: Grundschaden und ein Teil je Treffer von außen. */
function zerplatze(g) {
  const q = g.gl.huelle, h = q.h, s = h.spiel, p = ort(g); g.gl.huelle = null; in10(h).huellen?.delete(g); if (!h.lebt || !s.helden.includes(h)) return; wumms(h, p, q.r, q.galerie ? 2 : 1, '#e8a8ff', { glas: true, flug: flug(g) }); const menge = q.grund + q.je * Math.min(q.max, q.n);
  for (const z of h.kette.umkreis(p.x, p.y, q.r)) { if (q.galerie) { const n = q.galerie.get(z.nr) ?? 0; if (n >= 2) continue; q.galerie.set(z.nr, n + 1); } h.kette.abgeleitet(z, menge); }
  kunde(h, 'huelle', { p, q, g, menge });
  if (h === s.haupt) s.heldenbau.ereignis('heldwirkung', { e: { art: 'huelle' }, ziel: p }); const e = kann(h, 'luftpolster'), l = in10(h); if (!e || l.polsterAb > s.zeit) return; const held = s.helden.filter((z) => z.lebt && weit(z, p) <= e.r).sort((a, b) => weit(a, p) - weit(b, p))[0]; if (held && schilde(s, held, e.schild, e.haelt, '#e8c0ff')) { l.polsterAb = s.zeit + e.pause; gewirkt(h, e, null); }
}
/** Ein direkter Treffer lädt die Hülle. */
export function ladeHuelle(g, n = 1, turm = null) { const q = g.gl?.huelle; if (!q) return; q.n = Math.min(q.max, q.n + n); kunde(q.h, 'ladung', { g, q, turm }); if (!q.galerie && q.n >= q.max) zerplatze(g); }

// ---------- Sahir: Waage ----------
const waage = (h, a, b, farbe) => melde(h, 'waage', a, { zx: b.x, zy: b.y, farbe });
/** Paare aus dem höchsten und dem niedrigsten Lebensanteil. */
function wiege(l, zahl) { const n = [...l].sort((a, b) => teil(b) - teil(a) || vorn(a, b)), paare = []; while (paare.length < zahl && n.length > 1) paare.push([n.shift(), n.pop()]); return { paare, rest: n }; }

// ---------- Maris: Licht ----------
export const leuchtet = (s, g) => g.gl?.licht > s.zeit;
export const beleuchte = (s, g, dauer) => { if (!g.weg) an(g).licht = Math.max(g.gl?.licht ?? 0, s.zeit + dauer); };
const rund = (a) => ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
function lichttakt(h, l) {
  const s = h.spiel, q = l.schwenk; if (q) { const neu = Math.min(1, (s.zeit - q.ab) / q.dauer), von = q.a - q.halb + q.halb * 2 * q.lief, bis = q.a - q.halb + q.halb * 2 * neu; q.winkel = bis; for (const g of [...s.gegner.aktiv]) if (!g.weg && !q.schon.has(g.nr) && s.zielbar(g) && weit(g, q) <= q.r) { const d = rund(Math.atan2(g.y - q.y, g.x - q.x) - von + 0.06); if (d <= bis - von + 0.12) { q.schon.add(g.nr); beleuchte(s, g, q.leuchtet); h.kette.abgeleitet(g, q.schaden); } } q.lief = neu; if (neu >= 1) l.schwenk = null; }
  if (l.feuer?.length) { for (const z of l.feuer) { const neu = Math.min(z.runden, (s.zeit - z.ab) / z.dauer * z.runden); for (const g of [...s.gegner.aktiv]) if (!g.weg && !g.daten.ding && !(g.liegt > 0) && weit(g, z) <= z.r) { const t = rund(Math.atan2(g.y - z.y, g.x - z.x)) / (Math.PI * 2); let k = Math.floor(z.lief); if (k + t <= z.lief) k++; if (k + t <= neu && z.schon.get(g.nr) !== k) { z.schon.set(g.nr, k); beleuchte(s, g, z.leuchtet); h.kette.abgeleitet(g, z.schaden); } } z.lief = neu; z.winkel = neu * Math.PI * 2; if (neu >= z.runden) { z.aus = true; if (z.heilt) for (const p of s.helden) if (p.lebt && weit(p, z) <= z.r) { p.heile(z.heilt); s.melde('talent', { form: 'heilt', x: p.x, y: p.y, summe: z.heilt, farbe: '#7af0d0' }); } } } l.feuer = l.feuer.filter((z) => !z.aus); }
}

// ---------- Haken im Kampf ----------
/** Ein direkter Treffer: ein einzelner Angriff eines Helden (`held`) oder eines Turms (`turm`). Zusatzschüsse und Folgeschäden zählen nicht. */
export function direkt10(s, g, held, turm = null) {
  if (turm) for (const h of s.helden) if (h.lebt && h.talent.eigen.d?.turm) h.talent.eigen.auf('turm', turm, g, s.turmtreffer ?? 0); s.grenzland?.getroffen(g, held, turm, s.turmtreffer); if (g.weg) return; const z = g.gl; if (!z || g.weg) return;
  if (z.zeichen && z.zeichen.bis > s.zeit && (z.zeichen.bau || z.zeichen.h !== held)) loeseZeichen(s, g, 1, { turm, held }); if (g.weg) return;
  if (z.huelle) { const h = z.huelle.h, e = held === h && kann(h, 'schillerhaut'); ladeHuelle(g, e && h.kette.jeder(e) ? 2 : 1, turm); if (g.weg) return; }
  if (turm && z.licht > s.zeit) { const h = s.helden.find((q) => q.lebt && kann(q, 'leuchtspur')); if (h) { const e = kann(h, 'leuchtspur'); z.licht = 0; melde(h, 'funkel', g, { farbe: '#8affe8', flug: flug(g) }); h.kette.abgeleitet(g, e.schaden); gewirkt(h, e, g); } }
}
/** Mehr Schaden von Türmen im Licht der Grubenlampe. Steht Doro daneben, gilt es auch für ihn. */
export function lampe10(s, g, held) { const z = g.gl?.lampe; return z && z.bis > s.zeit && (!held || (z.mit && held.id === 'stollenbohrer')) ? 1 + z.mehr : 1; }
/** Zuschlag auf jeden Treffer des Helden. `echt`: ein eigener Schlag. */
export function kraft10(h, g, echt) { if (!echt || !h.effekte.length) return 0; const e = kann(h, 'hohlbrand'); return e ? (PLATTEN - platten(h)) * e.mehr : 0; }
/** Nach einem echten Grundangriff. */
export function treffer10(h, g) {
  const s = h.spiel; direkt10(s, g, h); for (const e of h.effekte) switch (e.art) {
    case 'sammelflug': if (h.kette.jeder(e)) { const z = nahe(h, e.r).slice(0, e.bienen); for (const q of z) { biene(h, h, q); h.kette.abgeleitet(q, e.schaden); } if (z.length) { gewirkt(h, e, z[0], z.filter((q) => !q.weg)); fuelleWaben(h, z.length); } } break;
    case 'bohrkern': if (h.kette.jeder(e)) { const a = Math.atan2(g.y - h.y, g.x - h.x), zx = g.x + Math.cos(a) * e.lang, zy = g.y + Math.sin(a) * e.lang, l = zielbare(s).filter((q) => q !== g && boden(q) && neben(q, g.x, g.y, zx, zy) <= 0.65).sort((x, y) => weit(x, g) - weit(y, g)).slice(0, e.ziele); melde(h, 'speerbahn', h, { zx, zy, breit: 0.5, farbe: '#5ae8d8' }); for (const q of l) h.kette.abgeleitet(q, h.schaden * e.anteil, 'held'); gewirkt(h, e, g); } break;
    case 'untertage': if (h.kette.jeder(e) && !h.gl?.tunnel) { in10(h).unten = { bis: s.zeit + e.kurz }; gewirkt(h, e, null); } break;
    case 'schwarztinte': if (h.kette.jeder(e) && zeichne10(s, g, { h, menge: e.schaden, dauer: e.haelt })) gewirkt(h, e, g); break;
    case 'auftrieb': if (flug(g)) { h.schwinge('auftrieb', e.je, e.haelt, e.max); gewirkt(h, e, g); } break;
    case 'umpolen': if (h.kette.jeder(e) && !g.weg) { const l = in10(h); l.art = -(l.art ?? -1); pole(s, g, l.art, e.haelt); gewirkt(h, e, g); } break;
    case 'eichmarke': { const l = in10(h); l.eich = Math.min(e.jeder, (l.eich ?? 0) + 1); if (l.eich >= e.jeder && !g.weg && teil(g) > e.ueber) { l.eich = 0; melde(h, 'funkel', g, { farbe: '#ffd27a', flug: flug(g) }); h.kette.abgeleitet(g, h.schaden * e.anteil, 'held'); gewirkt(h, e, g); } break; }
    case 'wachwechsel': if (h.kette.jeder(e)) { const z = nahe(h, h.reichweite + 0.5).find((q) => !leuchtet(s, q)); if (z) { beleuchte(s, z, e.haelt); melde(h, 'funkel', z, { farbe: '#8affe8', flug: flug(z) }); gewirkt(h, e, z); } } break;
    default:
  }
}
/** Wie viel von einem Treffer noch ankommt. */
export function haut10(h, menge) { const e = h.gl?.unten?.bis > h.spiel.zeit && kann(h, 'untertage'); return e ? menge * (1 - e.weg) : menge; }
/** Ein Gegner fällt, gleich durch wen. Seine Hülle platzt noch. */
export function tod10(s, g) { const z = g.gl; if (!z) return; if (z.huelle) zerplatze(g); g.gl = null; }
export const leer10 = (h) => { for (const g of h.gl?.huellen ?? []) if (g.gl?.huelle?.h === h) g.gl.huelle = null; for (const g of h.gl?.zeichen ?? []) if (g.gl?.zeichen?.h === h) g.gl.zeichen = null; h.gl = null; };

// ---------- Doro: Stollen ----------
const gegenseite = (h, t) => (weit(h, t.a) > weit(h, t.b) ? t.a : t.b);
function reise(h, t, p) {
  const s = h.spiel; t.n--; t.naechste = s.zeit + t.pause; melde(h, 'tunnelweg', h, { zx: p.x, zy: p.y, farbe: t.farbe }); h.x = p.x; h.y = p.y; h.weg = []; h.ziel = null; h.holtAus = 0; wumms(h, p, t.r, 2, t.farbe, { fels: true }); for (const g of h.kette.umkreis(p.x, p.y, t.r)) h.kette.abgeleitet(g, t.schaden); if (t.heilt) h.heile(h.maxLp * t.heilt);
  kunde(h, 'reise', { p, t });
  const u = kann(h, 'untertage'); if (u) { in10(h).unten = { bis: s.zeit + u.haelt }; gewirkt(h, u, null); } if (t.n <= 0) in10(h).tunnel = null; if (h === s.haupt) s.heldenbau.ereignis('heldwirkung', { e: { art: 'reise' }, ziel: h });
}
function tunneltakt(h, l) { const s = h.spiel, t = l.tunnel; if (t.bis <= s.zeit) { l.tunnel = null; return; } if (t.naechste > s.zeit || h.weg.length) return; const p = gegenseite(h, t), da = zahlUm(s.gegner.aktiv, p, t.r); if ((da && (t.erste || da >= zahlUm(s.gegner.aktiv, h, t.r))) || (t.heilt && h.lp < h.maxLp * 0.6)) { t.erste = false; reise(h, t, p); } }

/** Warum eine Kunst gerade nicht geht, sonst null. */
const offene = (h, r) => zielbare(h.spiel).filter((g) => gezeichnet(h.spiel, g) && weit(g, h) <= r), polige = (h, r) => zielbare(h.spiel).filter((g) => geladen(h.spiel, g) && weit(g, h) <= r), glaeserne = (h, r) => zielbare(h.spiel).filter((g) => verglast(h.spiel, g) && weit(g, h) <= r);
const marke = (h, r = 99) => { const m = h.gl?.marke; return m && m.bis > h.spiel.zeit && weit(m, h) <= r ? m : null; };
export const HINDERT10 = {
  honigernte: (h, f) => (!(h.gl?.waben > 0) ? 'Alle Waben sind leer' : !h.spiel.helden.some((q) => q.lebt && q.lp < q.maxLp - 1 && weit(q, h) <= f.umkreis) ? 'Niemand ist verletzt' : null),
  kernsprengung: (h, f) => (marke(h, f.umkreis) ? null : 'Keine Bohrmarke in Reichweite'),
  loeschblatt: (h, f) => (offene(h, f.reichweite).length ? null : 'Kein offenes Zeichen in Reichweite'),
  sporensaat: (h) => (kappen(h).length >= 3 ? 'Es stehen schon drei Kappen' : null),
  frueheernte: (h, f) => (kappen(h).some((k) => weit(k, h) <= f.umkreis) ? null : 'Keine Kappe in Reichweite'),
  kurzschluss: (h, f) => (polige(h, f.reichweite).length ? null : 'Kein geladener Gegner in Reichweite'),
  nadelstich: (h, f) => (glaeserne(h, f.reichweite).length ? null : 'Keine Hülle in Reichweite'),
  wechselgeld: (h, f) => (zielbare(h.spiel).some((g) => teil(g) < f.unter && weit(g, h) <= f.reichweite) ? null : 'Kein angeschlagener Gegner in Reichweite'),
};
/** Wann eine Kunst von selbst losgeht. */
export const KLUG10 = {
  honigernte: (h, f) => { const q = verwundbarster(h.spiel, h, f.umkreis), t = q ? q.lp / q.maxLp : 1; return t < 0.4 || (t < 0.7 && h.gl.waben >= 3); },
  probebohrung: (h, f) => zielbare(h.spiel).some((g) => boden(g) && weit(g, h) <= f.reichweite) && !(marke(h) && h.gelernt[4] && h.abkling[4] < 2),
  kernsprengung: (h, f) => { const m = marke(h, f.umkreis), n = h.spiel.umkreis(m.x, m.y, f.radius).filter(boden); return n.length >= 2 || n.some((g) => g.daten.leben || g.elite) || (n.length > 0 && m.bis - h.spiel.zeit < 3); },
  loeschblatt: (h, f) => offene(h, f.reichweite).length >= 3 || offene(h, f.reichweite).some((g) => g.daten.leben || g.gl.zeichen.bis - h.spiel.zeit < 0.6),
  scherbenfaust: (h, f) => platten(h) > 0 && zielbare(h.spiel).some((g) => boden(g) && weit(g, h) <= f.reichweite),
  flickwerk: (h) => h.lp < h.maxLp * 0.85 || platten(h) < 2,
  spannschnur: (h, f) => zielbare(h.spiel).some((g) => weit(g, h) <= f.reichweite),
  frueheernte: (h, f) => { const l = zielbare(h.spiel); return kappen(h).filter((k) => weit(k, h) <= f.umkreis).reduce((n, k) => n + zahlUm(l, k, k.r), 0) >= 3; },
  kurzschluss: (h, f) => { const l = polige(h, f.reichweite); return l.length >= 3 || l.length === 1 || l.some((g) => g.gl.pol.bis - h.spiel.zeit < 1); },
  nadelstich: (h, f) => glaeserne(h, f.reichweite).some((g) => g.gl.huelle.galerie || g.gl.huelle.n >= g.gl.huelle.max - 2 || h.spiel.umkreis(g.x, g.y, 1.3).length >= 3),
  glasperle: (h, f) => zielbare(h.spiel).some((g) => !verglast(h.spiel, g) && weit(g, h) <= f.reichweite),
};
export const klug10 = (h, i) => { const f = h.faehigkeit(i); return KLUG10[f.art]?.(h, f) !== false; };

export const KUNST10 = {
  // Alva
  harztropfen(h, f, w, { dicht }) { const s = h.spiel, z = dicht(f.radius), p = ort(z); melde(h, 'harz', h, { zx: p.x, zy: p.y, r: f.radius, farbe: f.farbe }); wumms(h, p, f.radius, 1, f.farbe, { flug: flug(z) }); for (const g of h.kette.umkreis(p.x, p.y, f.radius)) { if (boden(g) && !g.daten.immun) s.bremse(g, 1 - f.bremst, f.haelt); h.kette.abgeleitet(g, w('schaden')); } },
  koeniginnenschwarm(h, f, w, { dicht }) {
    const s = h.spiel, z = dicht(f.radius), l = in10(h), schwarm = l.schwarm = { x: z.x, y: z.y, r: f.radius, folgt: !!f.folgt, bis: s.zeit + w('dauer'), farbe: f.farbe }; melde(h, 'ausholer', h, { farbe: f.farbe });
    for (let i = 0; i < w('dauer'); i++) danach(h, i + 0.3, () => { if (schwarm.folgt) Object.assign(schwarm, ort(h)); const da = h.kette.umkreis(schwarm.x, schwarm.y, schwarm.r), ziele = f.ziele === 1 ? da.sort((a, b) => b.lp - a.lp).slice(0, 1) : da.sort(vorn).slice(0, f.ziele); for (const g of ziele) { biene(h, schwarm, g); h.kette.abgeleitet(g, w('schaden')); } if (f.brut) fuelleWaben(h, f.brut); });
  },
  honigernte(h, f, w) { const l = in10(h), q = verwundbarster(h.spiel, h, f.umkreis); if (!q) return; const vor = q.lp; q.heile(w('heilt') * l.waben); l.waben = 0; melde(h, 'wachs', q, { farbe: f.farbe }); h.spiel.melde('talent', { form: 'heilt', x: q.x, y: q.y, summe: q.lp - vor, farbe: '#7af09a' }); },
  // Doro
  probebohrung(h, f, w, { nah }) { const s = h.spiel, l = zielbare(s).filter(boden), p = bester(plaetze(h, f.reichweite), (q) => zahlUm(l, q, f.radius) * 10 + weit(q, h) * 0.2 - Math.min(...nah.map((g) => weit(g, q)))) ?? ort(h); in10(h).marke = { ...p, bis: s.zeit + f.haelt, dauer: f.haelt }; wumms(h, p, f.radius, 1, f.farbe, { fels: true }); for (const g of h.kette.umkreis(p.x, p.y, f.radius)) if (boden(g)) h.kette.abgeleitet(g, w('schaden')); },
  doppelstollen(h, f, w) { const s = h.spiel, m = marke(h, f.reichweite + 1), l = zielbare(s), p = m && weit(m, h) >= 1.2 ? ort(m) : bester(plaetze(h, f.reichweite, 1.5), (q) => zahlUm(l, q, f.radius) * 10 - weit(q, h) * 0.1) ?? ort(h); in10(h).tunnel = { a: ort(h), b: p, bis: s.zeit + w('dauer'), n: f.reisen, naechste: s.zeit + 0.35, pause: f.pause, erste: true, r: f.radius, schaden: w('schaden'), heilt: f.heilt ?? 0, farbe: f.farbe }; melde(h, 'ausholer', h, { farbe: f.farbe }); },
  kernsprengung(h, f, w) { const m = marke(h); if (!m) return; in10(h).marke = null; wumms(h, m, f.radius, 2, f.farbe, { fels: true }); for (const g of h.kette.umkreis(m.x, m.y, f.radius)) if (boden(g)) h.kette.abgeleitet(g, w('schaden')); },
  // Mei
  pinselstrich(h, f, w, { nah }) { const s = h.spiel, lang = f.reichweite + 0.3, a = besteBahn(h, nah, lang, f.breit, (g) => s.zielbar(g)), zx = h.x + Math.cos(a) * lang, zy = h.y + Math.sin(a) * lang; h.winkel = a; melde(h, 'pinsel', h, { zx, zy, farbe: f.farbe }); for (const g of zielbare(s).filter((q) => neben(q, h.x, h.y, zx, zy) <= f.breit).sort(vorn).slice(0, f.ziele)) { zeichne10(s, g, { h, menge: w('schaden'), dauer: f.haelt }); h.trefferliste?.push(g); } },
  lebendeschrift(h, f, w, { dicht }) {
    const s = h.spiel, z = dicht(f.radius), p = in10(h).kreis = { x: z.x, y: z.y, r: f.radius, bis: s.zeit + 4.6, farbe: f.farbe }; melde(h, 'ausholer', h, { farbe: f.farbe });
    for (const nach of [0.05, 2, 4]) danach(h, nach, () => { const l = zielbare(s); if (f.folgt) { const v = l.filter((g) => weit(g, h) <= f.reichweite + 2).sort(vorn)[0]; if (v) Object.assign(p, ort(v)); } melde(h, 'mring', p, { r: f.radius, farbe: f.farbe }); for (const g of l.filter((q) => weit(q, p) <= f.radius).sort(vorn).slice(0, f.ziele)) zeichne10(s, g, { h, menge: w('schaden'), dauer: f.haelt, ablauf: f.ablauf ?? 0 }); });
  },
  loeschblatt(h, f, w) { const s = h.spiel; for (const g of offene(h, f.reichweite).sort((a, b) => b.gl.zeichen.menge - a.gl.zeichen.menge).slice(0, f.ziele)) { if (g.weg || !gezeichnet(s, g)) continue; const p = ort(g), n = s.umkreis(p.x, p.y, f.radius, g).filter((q) => s.zielbar(q)).sort((a, b) => weit(a, p) - weit(b, p))[0], z = loeseZeichen(s, g, 1, { held: h }); if (n) { melde(h, 'faden', p, { zx: n.x, zy: n.y, farbe: f.farbe }); h.kette.abgeleitet(n, z.menge * w('anteil')); } } },
  // Koro
  scherbenfaust(h, f, w, { nah }) {
    const s = h.spiel, l = in10(h), da = nah.filter(boden), a = besterKegel(h, da.length ? da : nah, f.winkel / 2), leer = platten(h) < 1, spart = f.spart && (l.faust = (l.faust ?? 0) + 1) % f.spart === 0; h.winkel = a; if (!leer && !spart) wirfAb(h); melde(h, 'kegel', h, { winkel: a, breit: f.winkel / 2, r: f.reichweite, farbe: f.farbe }); wumms(h, { x: h.x + Math.cos(a) * 1.1, y: h.y + Math.sin(a) * 1.1 }, 1.1, leer ? 1 : 2, f.farbe, { fels: true });
    for (const g of zielbare(s)) if (boden(g) && weit(g, h) <= f.reichweite && (weit(g, h) < 0.5 || Math.abs(rund(Math.atan2(g.y - h.y, g.x - h.x) - a + Math.PI) - Math.PI) <= f.winkel / 2)) h.kette.abgeleitet(g, w('schaden') * (leer ? 0.5 : 1));
  },
  brennkammer(h, f, w) {
    const da = platten(h), n = f.hohl ? PLATTEN - da : da, menge = w('schaden') + w('jeplatte') * (1 + h.zauberkraft) * n, feuer = (k, stark) => { wumms(h, ort(h), f.radius, stark, f.farbe, { ring: true }); for (const g of h.kette.umkreis(h.x, h.y, f.radius)) if (boden(g)) h.kette.abgeleitet(g, menge * k); }; wirfAb(h, PLATTEN); feuer(f.gesamt ?? 1, 3);
    if (f.nachbrand) danach(h, 3, () => feuer(f.nachbrand, 2)); if (f.rueck) { in10(h).brennt = h.spiel.zeit + f.rueck; danach(h, f.rueck, () => { in10(h).brennt = 0; neuePlatte(h, PLATTEN); }); } else neuePlatte(h, PLATTEN);
  },
  flickwerk(h, f, w) { const voll = platten(h) >= PLATTEN; if (!voll) neuePlatte(h); schilde(h.spiel, h, w('schild'), f.haelt * (voll ? 2 : 1), f.farbe); },
  // Levin
  /** Die Schnur geht dorthin, wo in den nächsten Sekunden die meisten hinüberlaufen. */
  spannschnur(h, f, w, { nah }) {
    const s = h.spiel, lang = f.reichweite, a = ort(h), spuren = nah.slice(0, 24).map((g) => [ort(g), ...bahnpunkte(s, g, 5)]); let best = 0, hoch = -1; for (let i = 0; i < 32; i++) { const v = i * Math.PI / 16, b = { x: a.x + Math.cos(v) * lang, y: a.y + Math.sin(v) * lang }; let n = 0; for (const p of spuren) for (let k = 1; k < p.length; k++) if (kreuzung(p[k - 1], p[k], a, b)) { n += 1 - k * 0.03; break; } if (n > hoch) { hoch = n; best = v; } } if (hoch <= 0) best = Math.atan2(nah[0].y - h.y, nah[0].x - h.x);
    const b = { x: a.x + Math.cos(best) * lang, y: a.y + Math.sin(best) * lang }; h.winkel = best; (in10(h).schnuere ??= []).push({ a, b, bis: s.zeit + f.haelt, schaden: w('schaden'), bremst: f.bremst ?? 0, bremsdauer: 2, vor: new Map(), schon: new Set(), farbe: f.farbe }); melde(h, 'schnurwurf', h, { zx: b.x, zy: b.y, farbe: f.farbe });
  },
  himmelsraute(h, f, w, { dicht }) { const s = h.spiel, z = dicht(f.radius), l = (in10(h).rauten ??= []), a = z.winkel ?? 0; melde(h, 'ausholer', h, { farbe: f.farbe }); for (let i = 0; i < (f.rauten ?? 1); i++) { const v = (f.rauten ?? 1) > 1 ? (i ? 1 : -1) * f.radius : 0, p = { x: z.x + Math.cos(a) * v, y: z.y + Math.sin(a) * v }, q = { ...p, r: f.radius, bis: s.zeit + w('dauer'), schaden: w('schaden'), austritt: f.austritt ?? 1, bremst: f.bremst ?? 0, wer: new Map(), farbe: f.farbe }; for (const g of s.gegner.aktiv) if (!g.weg) { const da = drinnen(q, g); q.wer.set(g.nr, { drin: da, ein: da, aus: false }); } l.push(q); melde(h, 'mring', p, { r: f.radius, farbe: f.farbe }); } },
  sturzdrache(h, f, w, { nah, dicht }) { const z = dicht(f.radius), nr = z.nr, p = ort(z); melde(h, 'drachensturz', h, { zx: p.x, zy: p.y, farbe: f.farbe, flug: flug(z) }); danach(h, 0.35, () => { if (!z.weg && z.nr === nr) Object.assign(p, ort(z)); wumms(h, p, f.radius, 2, f.farbe, { flug: flug(z) }); for (const g of h.kette.umkreis(p.x, p.y, f.radius)) h.kette.abgeleitet(g, w('schaden') * (flug(g) ? f.luft : 1)); }); },
  // Pim
  /** Die Kappe kommt dorthin, wo der Vorderste ist, wenn sie reif wird. */
  sporensaat(h, f, w, { nah }) {
    const s = h.spiel, l = in10(h), da = (l.kappen ??= []), frei = (p) => da.every((k) => weit(k, p) >= 0.9), lauf = nah.filter(boden).sort(vorn), wege = s.feld.wegfelder().map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })).filter((p) => weit(p, h) <= f.reichweite); let p = null;
    for (const g of lauf.slice(0, 5)) { const bahn = bahnpunkte(s, g, f.reift + 4).slice(Math.ceil(f.reift / 0.5)); p = bahn.find((q) => weit(q, h) <= f.reichweite && frei(q)); if (p) break; } const z = lauf[0] ?? nah[0]; p ??= wege.filter(frei).sort((a, b) => weit(a, z) - weit(b, z))[0] ?? ort(z);
    da.push({ ...ort(p), ab: s.zeit, reif: s.zeit + f.reift, bis: s.zeit + f.haelt, r: f.radius, schaden: w('schaden'), farbe: f.farbe }); melde(h, 'saat', h, { zx: p.x, zy: p.y, farbe: f.farbe });
  },
  hexenring(h, f, w, { dicht }) { const s = h.spiel, z = dicht(f.radius), ring = new Map(), l = (in10(h).kappen ??= []); melde(h, 'ausholer', h, { farbe: f.farbe }); melde(h, 'mring', z, { r: f.weit, farbe: f.farbe }); for (let i = 0; i < f.kappen; i++) { const a = i * Math.PI * 2 / f.kappen; l.push({ x: z.x + Math.cos(a) * f.weit, y: z.y + Math.sin(a) * f.weit, ab: s.zeit, reif: s.zeit, bis: s.zeit + w('dauer'), r: f.radius, schaden: w('schaden'), farbe: f.farbe, ring, hoechstens: f.hoechstens, luft: !!f.luft }); } },
  frueheernte(h, f, w) { const s = h.spiel; for (const k of kappen(h)) if (weit(k, h) <= f.umkreis) platze(h, k, k.reif <= s.zeit ? f.reifmal : w('unreif')); },
  // Bento
  polschlag(h, f, w, { nah }) {
    const s = h.spiel, l = [...nah].sort((a, b) => weit(a, h) - weit(b, h)), allein = l.length === 1; for (let i = 0; i < Math.min(l.length, (f.paare ?? 1) * 2); i++) { const g = l[i]; melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: i % 2 ? '#4a9aff' : '#ff5a4a' }); pole(s, g, i % 2 ? -1 : 1, f.haelt); h.kette.abgeleitet(g, w('schaden') * (i > 1 ? f.zweites : 1) * (allein ? f.einzeln ?? 1 : 1)); }
  },
  induktionsfeld(h, f, w, { dicht }) {
    const s = h.spiel, z = dicht(f.radius), p = in10(h).kreis = { x: z.x, y: z.y, r: f.radius, bis: s.zeit + 4.4, farbe: f.farbe }; melde(h, 'ausholer', h, { farbe: f.farbe }); if (f.pulse > 3) p.bis += 2; for (let i = 0; i < f.pulse; i++) danach(h, 0.05 + i * 2, () => {
      melde(h, 'mring', p, { r: f.radius, farbe: f.farbe }); const l = h.kette.umkreis(p.x, p.y, f.radius).filter((g) => s.zielbar(g)), frei = [...l].sort(vorn), schon = new Set(), treffe = (g) => { if (!schon.has(g.nr)) { schon.add(g.nr); h.kette.abgeleitet(g, w('schaden')); } };
      for (let k = 0; k < f.paare && frei.length > 1; k++) { const a = frei.shift(), b = frei.reduce((x, g) => (weit(g, a) > weit(x, a) ? g : x)); frei.splice(frei.indexOf(b), 1); bogen(h, a, b); const q = { a: ort(a), b: ort(b) }; treffe(a); treffe(b); for (const g of l) if (!g.weg && neben(g, q.a.x, q.a.y, q.b.x, q.b.y) <= 0.45) treffe(g); } });
  },
  kurzschluss(h, f, w) { const l = polige(h, f.reichweite), z = l.sort(vorn).slice(0, f.ziele); for (const g of z) { g.gl.pol = null; bogen(h, h, g); wumms(h, ort(g), 0.7, 1, f.farbe, { blitz: true, flug: flug(g) }); h.kette.abgeleitet(g, w('schaden') * (l.length === 1 ? f.einzeln : 1)); } },
  // Vela
  glasperle(h, f, w, { nah }) { const s = h.spiel, frei = nah.filter((g) => !verglast(s, g)), z = dichteste(frei.length ? frei : nah, s.gegner.aktiv, f.radius); melde(h, 'faden', h, { zx: z.x, zy: z.y, farbe: f.farbe }); huelle(h, z, { dauer: f.haelt, max: f.treffer, grund: w('schaden'), je: w('je') * (1 + h.zauberkraft), r: f.radius }); h.trefferliste?.push(z); },
  glasgalerie(h, f, w, { nah }) { const s = h.spiel, galerie = new Map(), z = dichteste(nah, s.gegner.aktiv, 2); melde(h, 'ausholer', h, { farbe: f.farbe }); for (const g of nah.filter((q) => !verglast(s, q)).sort((a, b) => weit(a, z) - weit(b, z)).slice(0, f.ziele)) { huelle(h, g, { dauer: f.haelt, max: 5, grund: w('schaden'), je: w('je') * (1 + h.zauberkraft), r: f.radius, galerie, n: f.start ?? 0 }); h.trefferliste?.push(g); } },
  nadelstich(h, f, w) { const g = glaeserne(h, f.reichweite).sort((a, b) => weit(a, h) - weit(b, h))[0]; if (!g) return; melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: f.farbe }); g.gl.huelle.n = Math.min(5, g.gl.huelle.n + w('ladung')); g.gl.huelle.max = Math.max(g.gl.huelle.max, g.gl.huelle.n); zerplatze(g); },
  // Sahir
  gegengewicht(h, f, w, { nah }) {
    const { paare, rest } = wiege(nah, f.paare ?? 1); if (!paare.length) { const g = rest[0]; waage(h, h, g, f.farbe); h.kette.abgeleitet(g, w('schaden')); return; } let gab = false;
    paare.forEach(([a, b], i) => { const d = Math.max(0, teil(a) - teil(b)), k = i ? f.zweites : 1, mehr = Math.floor(d * 100 / f.schritt + 1e-9) * f.jeschritt; waage(h, a, b, f.farbe); h.kette.abgeleitet(a, w('schaden') * k * (1 + mehr)); h.kette.abgeleitet(b, w('schaden') * k); kunde(h, 'waage', { a, b, d }); const e = kann(h, 'feingefuehl'); if (e && !gab && d >= e.abstand - 1e-9) { gab = true; h.fuelleMana(e.mana); gewirkt(h, e, a.weg ? null : a); } });
  },
  grosserausgleich(h, f, w) {
    const messe = () => { const { paare, rest } = wiege(nahe(h, f.reichweite + 0.5).slice(0, f.ziele), f.paare); melde(h, 'mring', h, { r: 2, farbe: f.farbe }); for (const [a, b] of paare) { const d = f.gleich ? 0 : Math.max(0, teil(a) - teil(b)); waage(h, a, b, f.farbe); wumms(h, ort(a), 0.8, 2, f.farbe, { flug: flug(a) }); h.kette.abgeleitet(a, w('schaden') * (1 + d)); h.kette.abgeleitet(b, w('schaden')); } if (f.paare * 2 >= f.ziele) for (const g of rest) { wumms(h, ort(g), 0.8, 2, f.farbe, { flug: flug(g) }); h.kette.abgeleitet(g, w('schaden')); } }; melde(h, 'ausholer', h, { farbe: f.farbe }); messe(); if (f.nochmal) danach(h, f.nochmal, messe);
  },
  wechselgeld(h, f, w, { nah }) { const l = nah.filter((g) => teil(g) < f.unter).sort((a, b) => teil(a) - teil(b) || vorn(a, b)); for (const g of l.slice(0, f.ziele)) { melde(h, 'muenzwurf', h, { zx: g.x, zy: g.y, farbe: f.farbe, flug: flug(g) }); h.kette.abgeleitet(g, w('schaden') * (l.length === 1 ? f.einzeln : 1)); } },
  // Maris
  suchlicht(h, f, w, { nah }) { const s = h.spiel, halb = f.winkel / 2, a = besterKegel(h, nah, halb); h.winkel = a; in10(h).schwenk = { x: h.x, y: h.y, a, halb, r: f.reichweite + 0.2, ab: s.zeit, dauer: f.schwenkt, lief: 0, winkel: a - halb, schaden: w('schaden'), leuchtet: f.leuchtet, schon: new Set(), farbe: f.farbe }; melde(h, 'blick', h, { farbe: f.farbe }); },
  kapderhoffnung(h, f, w, { dicht }) { const z = dicht(f.radius); (in10(h).feuer ??= []).push({ x: z.x, y: z.y, r: f.radius, ab: h.spiel.zeit, dauer: w('dauer'), runden: f.runden, lief: 0, winkel: 0, schaden: w('schaden'), leuchtet: f.leuchtet, heilt: f.heilt ?? 0, schon: new Map(), farbe: f.farbe }); melde(h, 'ausholer', h, { farbe: f.farbe }); wumms(h, ort(z), 1, 2, f.farbe); },
  seenotzeichen(h, f, w, { nah }) { const s = h.spiel, v = [...nah].sort(vorn)[0], p = ort(v); wumms(h, p, f.radius, 2, f.farbe, { flug: flug(v) }); for (const g of h.kette.umkreis(p.x, p.y, f.radius).filter((q) => s.zielbar(q)).sort((a, b) => weit(a, p) - weit(b, p)).slice(0, f.ziele)) { const hell = leuchtet(s, g); h.kette.abgeleitet(g, w('schaden') * (hell ? f.hell : 1)); beleuchte(s, g, f.leuchtet); } },
};
/** Für den Spielstil: Flächen, einzelne Ziele und Künste, bei denen allein die eigene Regel entscheidet. */
export const FLAECHE10 = ['harztropfen', 'probebohrung', 'pinselstrich', 'scherbenfaust', 'sturzdrache', 'suchlicht', 'seenotzeichen', 'glasperle'], EINZELN10 = [], OHNEZIEL10 = ['honigernte', 'kernsprengung', 'loeschblatt', 'flickwerk', 'spannschnur', 'sporensaat', 'frueheernte', 'kurzschluss', 'nadelstich', 'polschlag', 'gegengewicht', 'wechselgeld'];

/** Läuft in jedem Takt des Helden. */
export function takt10(h) {
  const s = h.spiel; if (s.zustand !== 'welle') { if (h.gl) leer10(h); return; } const e = kann(h, 'lichtbogen'); if (e) lichtbogen(h, e); const l = h.gl; if (!l) return;
  if (l.plan?.length) { const jetzt = l.plan.filter((p) => p.um <= s.zeit); if (jetzt.length) { l.plan = l.plan.filter((p) => p.um > s.zeit); for (const p of jetzt) if (h.gl) p.tu(); } }
  if (l.schwarm) { if (l.schwarm.bis <= s.zeit) l.schwarm = null; else if (l.schwarm.folgt) { l.schwarm.x = h.x; l.schwarm.y = h.y; } } if (l.kreis?.bis <= s.zeit) l.kreis = null; if (l.marke?.bis <= s.zeit) l.marke = null; if (l.tunnel) tunneltakt(h, l);
  if (l.wuchsAb != null && platten(h) < PLATTEN && !(l.brennt > s.zeit)) { const t = kann(h, 'toepferscheibe'); if (t && s.zeit - l.wuchsAb >= t.alle) { l.wuchsAb = s.zeit; neuePlatte(h); } }
  if (l.schnuere?.length || l.rauten?.length) schnurtakt(h, l); if (l.kappen?.length) kappentakt(h, l); if (l.schwenk || l.feuer?.length) lichttakt(h, l);
  if (l.zeichen?.size) for (const g of [...l.zeichen]) { const z = g.gl?.zeichen; if (g.weg || z?.h !== h) l.zeichen.delete(g); else if (z.bis <= s.zeit) { l.zeichen.delete(g); if (z.ablauf) loeseZeichen(s, g, z.ablauf); else g.gl.zeichen = null; } }
  if (l.huellen?.size) for (const g of [...l.huellen]) { const q = g.gl?.huelle; if (g.weg || q?.h !== h) l.huellen.delete(g); else if (q.bis <= s.zeit) zerplatze(g); }
}
/** Der sichtbare Vorrat für die Leiste, gleiche Form wie `vorrat9`. */
export function vorrat10(h) {
  const l = h?.gl ?? {}, s = h?.spiel; switch (h?.id) {
    case 'imkerin': return { name: 'Waben', n: l.waben ?? 0, max: WABEN, farbe: '#ffc84a' };
    case 'stollenbohrer': return { name: 'Reisen', n: l.tunnel?.n ?? 0, max: Math.max(3, l.tunnel?.n ?? 0), farbe: '#5ae8d8' };
    case 'tintenmeisterin': return { name: 'Zeichen', n: Math.min(6, s.gegner.aktiv.reduce((n, g) => n + (!g.weg && gezeichnet(s, g) ? 1 : 0), 0)), max: 6, farbe: '#8a9aff' };
    case 'tonwaechter': return { name: 'Platten', n: platten(h), max: PLATTEN, farbe: '#ff8a5a' };
    case 'drachenlenker': { const e = kann(h, 'auftrieb'), b = h.buffs?.auftrieb; return e ? { name: 'Auftrieb', n: b && b.bis > s.zeit ? b.n : 0, max: e.max, farbe: '#8ad0ff' } : null; }
    case 'sporengaertnerin': return { name: 'Kappen', n: kappen(h).length, max: 3, farbe: '#b8f05a' };
    case 'polschmied': return { name: 'Pole', n: Math.min(6, s.gegner.aktiv.reduce((n, g) => n + (!g.weg && geladen(s, g) ? 1 : 0), 0)), max: 6, farbe: '#7ac8ff' };
    case 'glasblaeserin': return { name: 'Ladung', n: Math.max(0, ...[...l.huellen ?? []].map((g) => g.gl?.huelle?.n ?? 0)), max: 5, farbe: '#e8a8ff' };
    case 'waagmeister': { const e = kann(h, 'eichmarke'); return e ? { name: 'Eichmarke', n: l.eich ?? 0, max: e.jeder, farbe: '#ffd27a' } : null; }
    case 'leuchtfeuertraegerin': return { name: 'Lichter', n: Math.min(6, s.gegner.aktiv.reduce((n, g) => n + (!g.weg && leuchtet(s, g) ? 1 : 0), 0)), max: 6, farbe: '#8affe8' };
    default: return null;
  }
}
