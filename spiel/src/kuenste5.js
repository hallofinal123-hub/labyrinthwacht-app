// Künste der fünf jüngsten Helden: Ilka, Hilda, Juno, Halvar und Mirelle. Ohne Grafik, gleiche Bauweise wie kuenste.js.
// Was hier Schaden macht, läuft über `abgeleitet` und löst nichts Weiteres aus.
import { freieGruppe, sicherNeben } from './kunstziel.js';
import { verloren } from './zielkunst.js';
import { vorauswahl, zerspringe } from './veteran.js';
import { weit, neben, stufe, melde, rufe, tuerme, mauern, mehr, allewege, dichteste, kehren } from './kunsthilfe.js';

const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g));
const staerkster = (l) => l.reduce((a, g) => (!a || g.lp > a.lp ? g : a), null);
const boss = (g) => !!g.daten.leben;
export const bilder = (h) => h.spiel.schatten.aktiv.filter((q) => !q.weg && q.eigen === 'abbild' && q.held === h);
const zahl = (s, p, r = 1.6) => zielbare(s).filter((g) => weit(g, p) <= r).length;

// ---------- Hilda: Mauern ----------
/** So viele Mauern schlagen höchstens zugleich auf einen Gegner ein. */
const WAENDE = 4;
/** Gegner neben Mauern in der Nähe, jeweils mit der Zahl der Mauern, die ihn erreichen. Wer die Kunst wirkt, zählt selbst als Mauer. */
const eingemauert = (h, r, ort = h, wer = null) => { const m = wer ?? [...mauern({ spiel: h.spiel, x: ort.x, y: ort.y }, r), h]; return zielbare(h.spiel).map((g) => { const an = m.filter((t) => weit(t, g) <= 1.5); return { g, n: Math.min(WAENDE, an.length), t: an[0] }; }).filter((q) => q.n); };

// ---------- Juno: Spiegelbilder ----------
const bildweite = 2.6;
export function spiegle(h, p, dauer, anteil, f) { h.spiel.melde('ruf', { x: p.x, y: p.y, farbe: f.farbe }); return rufe(h, 'abbild', p.x, p.y, { figur: 'spiegelbild', rest: dauer * (1 + h.rudelzeit), anteil, anker: { x: p.x, y: p.y }, winkel: h.winkel, zerspringt: null }); }
/** Die Wegstelle mit den meisten Gegnern, ein Stück weg von Juno und ihren Bildern. */
export function gutePlaetze(h, n, orte = allewege(h.spiel).flat()) {
  const s = h.spiel, da = [h, ...bilder(h)], l = orte.map((p) => ({ ...p, n: zahl(s, p, 1.8) })).sort((a, b) => b.n - a.n), aus = [];
  for (const p of l) { if (aus.length >= n) break; if ([...da, ...aus].every((q) => weit(q, p) >= 1.9)) aus.push(p); } return aus;
}
/** Das Bild, bei dem mehr Gegner stehen als bei Juno. Ohne Bild zählt die dichteste Gruppe in der Nähe. Steht nirgends mehr, bleibt sie, wo sie ist. */
export function tauschort(h, f) {
  const s = h.spiel, hier = zahl(s, h), b = bilder(h), l = b.length ? b : zielbare(s).filter((g) => weit(g, h) <= f.sprungweite);
  const z = l.map((q) => ({ q, n: zahl(s, q) })).sort((a, c) => c.n - a.n)[0]; return z && z.n > hier ? { ziel: z.q, bild: b.length > 0 } : hier ? { ziel: null, bild: false } : null;
}
/** Alle Knicke des Wegs. */
export { kehren };

// ---------- Mirelle: Fäden ----------
/** Der Gegner dreht um und schlägt auf seine Nachbarn ein. Bosse lassen sich nicht führen, sie werden langsamer und verwundbar. */
export function fuehre(h, g, f, w) {
  const s = h.spiel, dauer = w('dauer'); melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: f.farbe });
  if (boss(g)) { s.bremse(g, f.bossbremse, dauer); mehr(s, g, f.bossmehr, dauer); h.kette.abgeleitet(g, w('schaden')); return; }
  g.fadenBis = s.zeit + dauer; if (!g.daten.flug) s.schiebe(g, dauer * g.daten.tempo * 0.7, g.daten.tempo * 0.7); (h.faeden ??= []).push({ g, nr: g.nr, x: g.x, y: g.y, bis: g.fadenBis, uhr: 0.3, schaden: w('schaden'), farbe: f.farbe });
}
function ziehFaeden(h, dt) {
  const s = h.spiel;
  // Fällt einer am Faden, geht der Rest der Zeit einmal auf den Nächsten über.
  for (const e of h.faeden) if (!e.erbe && e.bis - s.zeit > 0.6 && (e.g.weg || e.g.nr !== e.nr)) { const n = s.umkreis(e.x, e.y, 2.5).filter((g) => s.zielbar(g) && !boss(g) && !(g.fadenBis > s.zeit)).sort((a, b) => weit(a, e) - weit(b, e))[0]; if (!n) continue; const rest = e.bis - s.zeit; n.fadenBis = e.bis; if (!n.daten.flug) s.schiebe(n, rest * n.daten.tempo * 0.7, n.daten.tempo * 0.7); melde(h, 'faden', h, { zx: n.x, zy: n.y, farbe: e.farbe }); Object.assign(e, { g: n, nr: n.nr, erbe: true }); }
  h.faeden = h.faeden.filter((e) => e.bis > s.zeit && !e.g.weg && e.g.nr === e.nr);
  for (const e of h.faeden) { e.x = e.g.x; e.y = e.g.y; }
  for (const e of h.faeden) if ((e.uhr -= dt) <= 0) { e.uhr = 0.7; const z = s.umkreis(e.g.x, e.g.y, 1.4, e.g).filter((g) => s.zielbar(g) && !(g.fadenBis > s.zeit)).sort((a, b) => weit(a, e.g) - weit(b, e.g)).slice(0, 2); for (const g of z) { melde(h, 'fadenhieb', g, { farbe: e.farbe }); h.kette.abgeleitet(g, e.schaden, 'normal'); } }
}

/** Warum eine Kunst gerade nicht geht, sonst null. */
export const HINDERT5 = {
  spaeherblick: (h) => (h.spiel.gegner.aktiv.length ? null : 'Kein Gegner auf der Karte'),
  steinschlag: (h, f) => (eingemauert(h, f.reichweite).length ? null : 'Kein Gegner neben einer Mauer'),
  tausch: (h, f) => (tauschort(h, f) ? null : 'Kein Gegner bei Juno oder ihren Bildern'),
  banner: (h, f) => (tuerme(h, f.radius).length ? null : 'Kein Turm in der Nähe'),
};

/** Wo der gelenkte Held landet, wenn er jetzt tauscht, stürzt oder springt. Nur solange die Fähigkeit bereit ist. */
export function landemarke(h) {
  const s = h?.spiel; if (!h?.lebt || !s.gegner.aktiv.length) return null; if (h.landung && s.zeit >= h.landung.um && s.zeit < h.landung.um + 0.2) return h.landung.p; let p = null;
  for (let i = 0; i < h.gelernt.length && !p; i++) { if (!h.gelernt[i] || i === 3) continue; const f = h.faehigkeit(i); if (!['tausch', 'sturz', 'sprung'].includes(f.art) || h.hindernis(i)) continue; if (f.art === 'tausch') { const z = tauschort(h, f)?.ziel; if (z) p = { x: z.x, y: z.y, r: f.radius, farbe: f.farbe }; continue; }
    const nah = zielbare(s).filter((g) => weit(g, h) <= f.reichweite); if (!nah.length) continue; const g = f.art === 'sturz' ? dichteste(nah, s.gegner.aktiv, f.radius) : staerkster(vorauswahl(h, f, nah)), da = sicherNeben(h, g, f.art === 'sturz' ? 0.4 : 0.6); p = { ...da, r: f.art === 'sturz' ? f.radius : 0.5, farbe: f.farbe }; }
  h.landung = { um: s.zeit, p }; return p;
}

export const KUNST5 = {
  // Ilka
  zielschuss(h, f, w, { nah }) { for (const g of [...nah].sort((a, b) => verloren(h.spiel, a) - verloren(h.spiel, b) || b.lp - a.lp).slice(0, f.ziele ?? 1)) { melde(h, 'visier', h, { zx: g.x, zy: g.y, flug: !!g.daten.flug, farbe: f.farbe }); h.winkel = Math.atan2(g.y - h.y, g.x - h.x); h.kette.abgeleitet(g, (w('schaden') + h.schaden * w('faktor')) * (boss(g) ? 1 + f.boss : 1), 'held'); } },
  fadenkreuz(h, f, w) { h.visier = { rest: w('anzahl'), uhr: 0, schaden: w('schaden'), faktor: w('faktor'), boss: f.boss, farbe: f.farbe, art: f.variante, v: f.v, schon: new Set() }; },
  spaeherblick(h, f, w) { h.blick = { bis: h.spiel.zeit + w('dauer'), mehr: w('mehr'), uhr: 0 }; melde(h, 'blick', h, { farbe: f.farbe }); },
  // Hilda
  steinschlag(h, f, w) { let l = eingemauert(h, f.reichweite); if (f.buendel) l = l.sort((a, b) => a.g.rest - b.g.rest).slice(0, 1); for (const { g, n, t } of l) { melde(h, 'splitter', t, { zx: g.x, zy: g.y, farbe: f.farbe }); if (!g.daten.immun) h.spiel.bremse(g, f.bremse, 1.5); h.kette.abgeleitet(g, w('schaden') * (1 + (n - 1) * f.jeMauer)); } },
  festung(h, f, w) { h.festung = { bis: h.spiel.zeit + w('dauer'), uhr: 0, schaden: w('schaden'), r: f.reichweite, farbe: f.farbe, art: f.variante, v: f.v, ort: f.variante === 'bollwerk' ? letzterAbschnitt(h) : null, kette: [] }; const p = h.festung.ort ?? h; h.spiel.melde('stampf', { x: p.x, y: p.y, r: f.variante === 'bollwerk' ? f.v.r : f.reichweite }); },
  /** Der Block liegt nur kurz auf dem Weg. Er ist ein Bild und eine Wirkung, keine Mauer: Der Weg ändert sich nie. */
  schlussstein(h, f, w, { nah }) {
    const s = h.spiel, z = freieGruppe(h, nah, f.radius), dauer = w('dauer'), { x, y } = z; s.zonen.push({ x, y, r: f.radius, rest: dauer + 2, uhr: 0.6, schaden: 0, bremse: f.bremse, farbe: f.farbe, figur: 'schlussstein', faellt: true, held: h });
    s.spaeter.push({ um: s.zeit + 0.35, x, y, r: f.radius, menge: w('schaden'), held: h, bild: 'kunst', form: 'brocken', farbe: f.farbe, still: true, nach: (g) => s.betaeube(g, dauer) });
  },
  // Juno
  spiegelbild(h, f, w) { const da = bilder(h), n = w('zahl'); for (const p of gutePlaetze(h, n, f.kurve ? kehren(h.spiel) : undefined)) { if (da.length >= f.hoechstens) da.sort((a, b) => a.rest - b.rest).shift().rest = 0; const b = spiegle(h, p, w('dauer'), w('anteil'), f); b.zerspringt = f.zerspringt ?? null; da.push(b); } },
  spiegelsaal(h, f, w) { const l = kehren(h.spiel), n = Math.min(w('anzahl'), l.length); melde(h, 'saal', h, { farbe: f.farbe }); for (let i = 0; i < n; i++) spiegle(h, l[Math.floor((i + 0.5) * l.length / n)], w('dauer'), w('anteil'), f); },
  tausch(h, f, w) {
    const s = h.spiel, { ziel, bild } = tauschort(h, f) ?? {}, [ax, ay] = [h.x, h.y]; if (ziel) { s.melde('sprung', { x: ax, y: ay, zx: ziel.x, zy: ziel.y, farbe: f.farbe }); h.x = ziel.x; h.y = ziel.y; h.weg = []; h.ziel = null; h.holtAus = 0; }
    if (bild) Object.assign(ziel, { x: ax, y: ay, anker: { x: ax, y: ay } }); else if (ziel) spiegle(h, { x: ax, y: ay }, 6, f.anteil, f); h.schutzBis = Math.max(h.schutzBis, s.zeit + 0.7); melde(h, 'scherben', h, { r: f.radius, farbe: f.farbe }); for (const g of h.kette.umkreis(h.x, h.y, f.radius)) { s.betaeube(g, 0.6); h.kette.abgeleitet(g, w('schaden')); }
  },
  // Halvar
  lanzenritt(h, f, w, { nah }) {
    const s = h.spiel, l = f.reichweite + 0.4, z = nah.map((g) => { const a = Math.atan2(g.y - h.y, g.x - h.x); return { g, a, n: zielbare(s).filter((q) => neben(q, h.x, h.y, h.x + Math.cos(a) * l, h.y + Math.sin(a) * l) < 0.75).length }; }).sort((a, b) => b.n - a.n || weit(b.g, h) - weit(a.g, h))[0], [ax, ay] = [h.x, h.y];
    const reihe = zielbare(s).filter((q) => neben(q, ax, ay, ax + Math.cos(z.a) * l, ay + Math.sin(z.a) * l) < 0.75), ende = reihe.reduce((a, g) => (weit(g, { x: ax, y: ay }) > weit(a, { x: ax, y: ay }) ? g : a), z.g); melde(h, 'ritt', h, { zx: ende.x, zy: ende.y, farbe: f.farbe }); h.geritten += weit(ende, h); h.x = ende.x; h.y = ende.y; h.winkel = z.a; h.holtAus = 0;
    for (const g of reihe) { h.kette.abgeleitet(g, w('schaden') + h.schaden * w('faktor'), 'held'); if (!g.weg) s.betaeube(g, 0.4); }
  },
  wildejagd(h, f, w) { const bahnen = allewege(h.spiel).map((l) => l.reverse()); melde(h, 'herde', bahnen[0][0], { farbe: f.farbe }); for (const bahn of bahnen) for (let q = 0; q < w('anzahl') / bahnen.length; q++) rufe(h, 'geisterreiter', bahn[0].x, bahn[0].y, { figur: 'geisterross', rest: 60, schaden: (w('schaden') + h.schaden * 0.5) * (1 + h.rudel), bahn, i: 1, wartet: q * 0.35, seit: ((q % 3) - 1) * 0.26, schon: new Set(), tempo: 8, farbe: f.farbe }); },
  banner(h, f, w) { const s = h.spiel, { x, y } = h; for (const z of s.zonen) if (z.figur === 'banner' && z.held === h) z.rest = 0; s.zonen.push({ x, y, r: f.radius, rest: f.dauer, uhr: 0, schaden: 0, farbe: f.farbe, figur: 'banner', held: h }); h.banner = { x, y, r: f.radius, bis: s.zeit + f.dauer, tempo: w('tempo'), fern: f.fern }; },
  // Mirelle
  faeden(h, f, w, { nah }) { const s = h.spiel, l = nah.filter((g) => !(g.fadenBis > s.zeit)).sort((a, b) => boss(b) - boss(a) || b.lp - a.lp); for (const g of (l.length ? l : nah).slice(0, w('ziele'))) fuehre(h, g, f, w); },
  theater(h, f, w, { nah, dicht }) { const s = h.spiel, { x, y } = dicht(f.radius); melde(h, 'theater', { x, y }, { r: f.radius, farbe: f.farbe }); const l = h.kette.umkreis(x, y, f.radius).sort((a, b) => boss(b) - boss(a) || b.lp - a.lp); const n = w('anzahl'), wer = l.slice(0, Math.min(n, Math.max(1, l.length - 1))); if (wer.length < n) wer.push(...nah.filter((g) => !l.includes(g) && !(g.fadenBis > s.zeit) && s.umkreis(g.x, g.y, 1.4, g).length).sort((a, b) => weit(a, { x, y }) - weit(b, { x, y })).slice(0, n - wer.length)); for (const g of wer) fuehre(h, g, f, w); }, // was die Gruppe nicht braucht, geht an die Nachzügler
  /** Alle werden zum Hintersten der Gruppe gezogen, nie weiter zum Ziel. */
  zusammen(h, f, w, { dicht }) {
    const s = h.spiel, { x, y } = dicht(f.radius), l = h.kette.umkreis(x, y, f.radius), hinten = Math.max(...l.filter((g) => !g.daten.flug).map((g) => g.rest), 0); melde(h, 'zusammen', { x, y }, { r: f.radius, punkte: l.slice(0, 12).map((g) => ({ x: g.x, y: g.y })), farbe: f.farbe });
    for (const g of l) { const d = Math.min(w('felder'), hinten - g.rest); if (d > 0.3) s.schiebe(g, d, 6); if (!g.daten.immun) s.bremse(g, f.bremse, 2.5); h.kette.abgeleitet(g, w('schaden')); }
  },
};

/** Wen Ilkas nächster Schuss nimmt. Sonst immer den Stärksten. */
function visierziel(s, v, l) {
  if (!l.length) return {}; if (v.art === 'sperrfeuer') { let frei = l.filter((g) => !v.schon.has(g.nr)); if (!frei.length) { v.schon.clear(); frei = l; } const g = staerkster(frei); v.schon.add(g.nr); return { g }; }
  if (v.art === 'endschuss' && v.rest === 1) { v.geduld ??= v.v.geduld; const g = staerkster(l.filter((q) => !boss(q) && q.lp < q.maxLp * v.v.unter)); if (g) return { g, mehr: 1 + v.v.mehr }; if ((v.geduld -= 0.15) > 0) return { wartet: true }; } const frei = l.filter((g) => !verloren(s, g)); return { g: staerkster(frei.length ? frei : l) };
}
/** Das Wegstück mit Mauern, das dem Ausgang am nächsten liegt. */
function letzterAbschnitt(h) { const w = allewege(h.spiel)[0]; for (let i = w.length - 1; i >= 0; i--) if (h.spiel.tuerme.some((t) => !t.daten.boden && weit(t, w[i]) <= 1.5)) return w[i]; return { x: h.x, y: h.y }; }
/** Der Stoß läuft Mauer für Mauer durch alles, was mit Hildas Mauern verbunden ist. Auf einen Gegner schlagen je Runde höchstens so viele wie sonst. */
function kettenwerk(h, fe, dt) {
  const s = h.spiel; if ((fe.uhr -= dt) > 0) return; fe.uhr += fe.v.takt;
  if (!fe.kette.length) { const alle = s.tuerme.filter((t) => !t.daten.boden), reihe = [h]; for (let i = 0; i < reihe.length && reihe.length < fe.v.zahl; i++) for (const t of alle) if (reihe.length < fe.v.zahl && !reihe.includes(t) && weit(t, reihe[i]) <= (i ? 1.5 : fe.r)) reihe.push(t); fe.kette = reihe; fe.traf = new Map(); }
  const t = fe.kette.shift(); let i = 0; for (const { g } of eingemauert(h, 0, t, [t])) { const n = fe.traf.get(g.nr) ?? 0; if (n >= WAENDE) continue; fe.traf.set(g.nr, n + 1); if (i++ < 3) melde(h, 'mauerhieb', t, { zx: g.x, zy: g.y, farbe: fe.farbe }); h.kette.abgeleitet(g, fe.schaden, 'normal'); }
}

/** Läuft in jedem Takt des Helden für alles, was länger anhält. */
export function takt5(h, dt) {
  const s = h.spiel, zeit = s.zeit, v = h.visier, fe = h.festung, b = h.blick;
  if (v && (v.uhr -= dt) <= 0) { v.uhr = 0.35; const { g, mehr: wucht = 1, wartet } = visierziel(s, v, zielbare(s)); if (wartet) v.uhr = 0.15; else if (g) { melde(h, 'visier', h, { zx: g.x, zy: g.y, flug: !!g.daten.flug, gross: true, farbe: v.farbe }); h.kette.abgeleitet(g, (v.schaden + h.schaden * v.faktor) * (boss(g) ? 1 + v.boss : 1) * wucht, 'held'); if (v.art === 'zielansage') { mehr(s, g, v.v.mehr, v.v.dauer); s.melde('mal', { x: g.x, y: g.y, farbe: v.farbe }); } if (--v.rest <= 0) h.visier = null; } else if (!s.gegner.aktiv.length) h.visier = null; }
  if (b && b.bis <= zeit) h.blick = null; else if (b && (b.uhr -= dt) <= 0) { b.uhr = 0.25; for (const g of s.gegner.aktiv) { g.sichtBis = Math.max(g.sichtBis, Math.min(b.bis, zeit + 0.6)); mehr(s, g, b.mehr, 0.5); } }
  if (fe && fe.bis <= zeit) h.festung = null; else if (fe?.art === 'kettenwerk') kettenwerk(h, fe, dt); else if (fe && (fe.uhr -= dt) <= 0) { const schwer = fe.art === 'schwerestoesse'; fe.uhr = schwer ? fe.v.takt : 0.8; let i = 0; for (const { g, n, t } of fe.ort ? eingemauert(h, fe.v.r, fe.ort) : eingemauert(h, fe.r)) { if (i++ < 9) melde(h, 'mauerhieb', t, { zx: g.x, zy: g.y, farbe: fe.farbe }); h.kette.abgeleitet(g, fe.schaden * n, 'normal'); if (schwer && !g.weg && !(fe.hielt ??= new Map()).get(g.nr)) { fe.hielt.set(g.nr, 1); s.betaeube(g, fe.v.haelt); } else if (schwer) fe.hielt.delete(g.nr); } }
  if (h.faeden?.length) ziehFaeden(h, dt);
  h.gelernt.forEach((n, i) => { const f = n ? h.faehigkeit(i) : null; if (!f?.hufe || (h.hufzeit ?? 0) > zeit || h.geritten === h.hufAb) return; h.hufzeit = zeit + 0.15; h.hufAb = h.geritten;
    for (const g of s.umkreis(h.x, h.y, 1)) if (!g.daten.flug && !((h.unterHuf ??= new Map()).get(g.nr) > zeit)) { h.unterHuf.set(g.nr, zeit + 1.4); if (h.unterHuf.size > 80) h.unterHuf.clear(); melde(h, 'huf', g, { farbe: '#d8b48a' }); if (!g.daten.immun) s.bremse(g, 1 - stufe(f.bremst, n), 1.6); h.kette.abgeleitet(g, stufe(f.schaden, n) + h.schaden * f.anteil, 'normal'); } });
}

/** Zieht einen Mitkämpfer auf seiner Bahn weiter. Liefert false, wenn er am Ende ist. */
function aufBahn(s, dt) {
  const p = s.bahn[s.i]; if (!p) return false; const v = s.bahn[s.i - 1], a = Math.atan2(p.y - v.y, p.x - v.x), qx = p.x - Math.sin(a) * s.seit, qy = p.y + Math.cos(a) * s.seit, l = Math.hypot(qx - s.x, qy - s.y), w = s.tempo * dt; s.winkel = Math.atan2(qy - s.y, qx - s.x);
  if (l <= w + 0.05) { s.x = qx; s.y = qy; s.i++; } else { s.x += Math.cos(s.winkel) * w; s.y += Math.sin(s.winkel) * w; } return true;
}
export const EIGEN5 = {
  abbild(spiel, s, dt) {
    const h = s.held; if (!h.lebt || !spiel.helden.includes(h)) { s.weg = true; return; } if (s.zerspringt && s.rest < 0.12) { zerspringe(spiel, s); return; } let ziel = null, nah = 99; for (const g of spiel.gegner.aktiv) if (spiel.zielbar(g) && (!g.daten.flug || h.luft) && weit(g, s.anker) <= bildweite) { const a = weit(g, s); if (a < nah) { nah = a; ziel = g; } }
    const p = ziel ?? s.anker, l = weit(p, s); if (l > 0.1) s.winkel = Math.atan2(p.y - s.y, p.x - s.x); if (l > (ziel ? 0.9 : 0.1)) { const w = Math.min(l, 3.4 * dt); s.x += Math.cos(s.winkel) * w; s.y += Math.sin(s.winkel) * w; return; }
    if (!ziel || s.warte > 0) return; s.warte = h.intervall / (1 + h.schwung); const { x, y } = ziel, menge = h.hieb * s.anteil, e = h.effekte.find((q) => q.art === 'doppelhieb'); melde(h, 'stich', { x, y }, { farbe: '#bfe8ff' }); h.kette.abgeleitet(ziel, menge, 'held'); if (e && !ziel.weg && spiel.zufall() < e.chance) h.kette.abgeleitet(ziel, menge * e.anteil, 'held');
  },
  geisterreiter(spiel, s, dt) {
    if ((s.wartet -= dt) > 0) return; if (!aufBahn(s, dt)) { s.weg = true; return; }
    for (const g of spiel.gegner.aktiv) if (spiel.zielbar(g) && weit(g, s) < 0.75 && !s.schon.has(g.nr)) { s.schon.add(g.nr); melde(s.held, 'huf', g, { farbe: s.farbe }); if (!g.daten.immun) spiel.bremse(g, 0.7, 1.5); s.held.kette.abgeleitet(g, s.schaden, 'normal'); }
  },
};

/** Zusatzeffekte je Treffer. `false` heißt: diesmal ist nichts passiert. */
export const TREFFER5 = {
  panzerbruch(k, ziel, e) { k.spiel.brich(ziel, e.bruch, e.dauer); },
  doppelhieb(k, ziel, e, echt, menge) { if (ziel.weg) return false; melde(k.held, 'stich', ziel, { farbe: '#ffffff' }); k.abgeleitet(ziel, menge * e.anteil, 'held'); },
  /** Der Schwung ist mit dem Treffer verbraucht. Den Zuschlag selbst rechnet MEHR in beigaben.js. */
  anlauf(k, ziel, e) { const h = k.held, voll = h.geritten >= e.felder * 0.6; h.geritten = 0; if (!voll) return false; melde(h, 'wucht', ziel, { farbe: '#ffd27a' }); },
  verstrickt(k, ziel, e, echt, menge) { const { x, y } = ziel, l = k.umkreis(x, y, e.weite, ziel).filter((g) => k.spiel.zielbar(g)).sort((a, b) => weit(a, ziel) - weit(b, ziel)).slice(0, e.ziele); if (!l.length) return false; for (const g of l) { melde(k.held, 'verstrickt', { x, y }, { zx: g.x, zy: g.y, farbe: '#ff8ab0' }); k.abgeleitet(g, menge * e.anteil, 'held'); } },
};

// ---------- Halvars Ritt ----------
/** So weit um seine Stelle reitet er den Weg entlang, in Feldern. */
const RITT = 3.6;
/** Das Wegstück um seine Stelle. Neu gerechnet wird nur, wenn sich Weg oder Stelle ändern. */
function strecke(h) {
  const f = h.spiel.feld, r = h.ritt, { x, y } = h.posten; if (r && r.zu === f.fluss && r.x === x && r.y === y) return r; let i = -1, d = RITT, l = []; for (const m of allewege(h.spiel)) m.forEach((p, k) => { const w = weit(p, h.posten); if (w < d - 1e-6) { d = w; i = k; l = m; } });
  let a = i, b = i; if (i >= 0) { while (a > 0 && i - a < 9 && weit(l[a - 1], h.posten) <= RITT) a--; while (b < l.length - 1 && b - i < 9 && weit(l[b + 1], h.posten) <= RITT) b++; }
  return h.ritt = { zu: f.fluss, x, y, l: i < 0 ? [] : l.slice(a, b + 1), i: Math.max(0, i - a), nach: 1 };
}
/** Reitet von selbst hin und her und schlägt im Vorbeireiten zu. Liefert false, wenn gerade nichts zu reiten ist. */
export function reite(h, dt) {
  const s = h.spiel, b = h.befehl, streife = b.art === 'streife', um = streife ? h : h.posten; if (!s.gegner.aktiv.some((g) => h.erreicht(g) && weit(g, um) <= RITT + 2)) return false;
  if (streife) b.ohneZiel(dt); else { const r = strecke(h), n = r.l.length; if (n < 3) return false; if (b.folge(r.l[r.i], dt)) { if (r.i + r.nach < 0 || r.i + r.nach >= n) r.nach = -r.nach; r.i += r.nach; } } h.eilt = true; h.holtAus = 0;
  for (let n = 0; h.warte <= 0 && n < 4; n++) { const g = s.gegner.aktiv.filter((q) => h.erreicht(q) && h.inReichweite(q, 0.15)).sort((x, y) => x.rest - y.rest)[0]; if (!g) break; h.ziel = g; h.warte += h.intervall / (1 + h.schwung); s.melde('ausholen', h); h.schlage(g); } return true;
}
