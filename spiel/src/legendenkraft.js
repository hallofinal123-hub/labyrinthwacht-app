// Die 24 aktiven Kräfte der legendären Schmiedestücke. Ohne Grafik.
// Kurze Kräfte wirken sofort, länger dauernde stehen in `spiel.legenden` und laufen dort ab. Aller Schaden ist abgeleitet: Er löst keine Treffereffekte, kein Echo und keine weitere Kraft aus.
import { landemarke } from './kuenste5.js';
import { weit, neben, melde, mehr, dichteste, allewege } from './kunsthilfe.js';
import { schild, brenne, naheTuerme, kraftTurm, lade, ladeanteil } from './schmiedewerk.js';

const boss = (g) => !!g.daten.leben, rang = (g) => (boss(g) ? 2 : g.elite ? 1 : 0), tempo = (g) => g.daten.tempo * g.eile;
const ziele = (h, r = Infinity) => h.spiel.gegner.aktiv.filter((g) => h.spiel.zielbar(g) && weit(g, h) <= r);
const boden = (l) => l.filter((g) => !g.daten.flug), macht = (h, f) => (f.schaden ?? 0) * (1 + h.zauberkraft + (f.feuer ? h.feuerkraft : 0));
const staerkster = (l) => l.reduce((a, g) => (!a || rang(g) > rang(a) || (rang(g) === rang(a) && g.lp > a.lp) ? g : a), null);
const triff = (h, g, n) => (g.weg ? 0 : h.kette.abgeleitet(g, n));
const ring = (h, x, y, r, n, farbe, form = 'mring') => { melde(h, form, { x, y }, { r, farbe }); for (const g of h.kette.umkreis(x, y, r)) triff(h, g, n); };
const laufe = (h, art, f, dauer, mehr = {}) => { const e = { art, held: h, f, bis: h.spiel.zeit + dauer, dauer, ...mehr }; h.spiel.legenden.push(e); return e; };
/** Wo ein Läufer in so vielen Feldern sein wird. */
export function voraus(s, g, felder) {
  if (g.daten.flug) return { x: g.x, y: g.y }; const f = s.feld; let k = g.zielKachel, e = g.etappe, n = felder; if (!(k >= 0)) return { x: g.x, y: g.y };
  while (n-- > 0) { if (k === f.i(...f.etappen[e])) { if (f.endet(e)) break; e++; } const m = f.fluss[e].naechste[k]; if (!(m >= 0)) break; k = m; }
  return { x: k % f.b + 0.5, y: Math.floor(k / f.b) + 0.5 };
}
/** Die nächste freie Stelle zu einem Wunschort, höchstens `r` Felder vom Helden. */
export function landeplatz(h, ort, r) {
  const f = h.spiel.feld, d = weit(ort, h), q = d > r ? { x: h.x + (ort.x - h.x) / d * r, y: h.y + (ort.y - h.y) / d * r } : ort; let bester = null, nah = Infinity;
  for (let y = Math.floor(q.y) - 2; y <= q.y + 2; y++) for (let x = Math.floor(q.x) - 2; x <= q.x + 2; x++) { if (!f.innen(x, y)) continue; const i = f.i(x, y); if (f.zu[i] || f.sperre[i]) continue; const p = { x: x + 0.5, y: y + 0.5 }, a = weit(p, q); if (a < nah && weit(p, h) <= r + 0.3) { nah = a; bester = p; } }
  return bester && weit(bester, h) >= 0.8 ? bester : null;
}
function versetze(h, p) { h.x = p.x; h.y = p.y; h.weg = []; h.posten = { x: p.x, y: p.y }; h.befehl.weg = []; h.ziel = null; h.holtAus = 0; }
const richtung = (h, ort, l) => { const a = Math.atan2(ort.y - h.y, ort.x - h.x); return { x: h.x + Math.cos(a) * l, y: h.y + Math.sin(a) * l, a }; };
/** Die Richtung, in der ein Streifen die meisten Ziele trifft. */
const besteBahn = (h, l, lang, breit) => { let b = null, hoch = 0; for (const g of l) { const z = richtung(h, g, lang), n = l.filter((q) => neben(q, h.x, h.y, z.x, z.y) < breit).length; if (n > hoch) { hoch = n; b = g; } } return b; };

/** Je Kraft: Was beim Auslösen geschieht. Ein Text als Rückgabe heißt: nicht ausgelöst, nichts verbraucht. */
export const LEGENDE = {
  mLavabruch(h, f) { if (!ziele(h, 6).length) return 'Kein Gegner in der Nähe'; laufe(h, 'lava', f, f.dauer, { sammelt: 0 }); melde(h, 'mladung', h, { farbe: '#ff7a3a', gross: true }); },
  mZeit(h, f) {
    const s = h.spiel, l = ziele(h, f.reichweite).filter((g) => !g.daten.immun).sort((a, b) => tempo(b) - tempo(a) || a.rest - b.rest).slice(0, f.zahl); if (!l.length) return 'Kein Gegner in Reichweite';
    for (const g of l) { s.bremse(g, boss(g) ? 0.75 : f.bremse, f.dauer); melde(h, 'mfrost', g, { farbe: '#9ae4ff' }); } laufe(h, 'zeit', f, f.dauer, { liste: l.map((g) => [g, g.nr]) });
  },
  mFalke(h, f, ort) {
    const s = h.spiel, l = ziele(h, 12); if (!l.length) return 'Kein Gegner in Reichweite'; const flug = l.filter((g) => g.daten.flug), ziel = ort ?? staerkster(flug) ?? staerkster(l), z = richtung(h, ziel, f.weite), n = macht(h, f);
    const opfer = flug.filter((g) => neben(g, h.x, h.y, z.x, z.y) < 2.6).sort((a, b) => weit(a, h) - weit(b, h)).slice(0, f.zahl), am = boden(l), ende = am.length ? dichteste(ort ? am.sort((a, b) => neben(a, h.x, h.y, z.x, z.y) - neben(b, h.x, h.y, z.x, z.y)).slice(0, 6) : am, s.gegner.aktiv, f.radius) : null; if (!opfer.length && !ende) return 'Dort fliegt nichts';
    laufe(h, 'falke', f, 0.25 * (opfer.length + 1), { opfer: opfer.map((g) => [g, g.nr]), ende: ende && [ende, ende.nr], n, i: 0, um: s.zeit + 0.2, von: { x: h.x, y: h.y } });
  },
  mMeisterstueck(h, f, ort) {
    const s = h.spiel, l = s.tuerme.filter((t) => t.daten.typ && !t.daten.strahl && !t.daten.wachen); if (!s.gegner.aktiv.length) return 'Gerade ist kein Gegner da';
    const nah = (t) => s.gegner.aktiv.some((g) => weit(g, t) <= s.reichweite(t) + 1.5), t = ort ? l.find((q) => weit(q, ort) < 0.8) : l.filter(nah).sort((a, b) => kraftTurm(b, s) - kraftTurm(a, s))[0]; if (!t) return ort ? 'Wähle einen Angriffsturm, keinen Strahl' : 'Kein Angriffsturm hat ein Ziel';
    if (!lade(s, t, ladeanteil(t, f.anteil), f.schuesse, 'meister')) return 'Der Turm ist schon stärker geladen'; s.melde('blitz', { x: h.x, y: h.y, punkte: [{ x: h.x, y: h.y }, { x: t.x, y: t.y }], farbe: '#ffd078' });
  },
  mHeimat(h, f) { if (!h.spiel.gegner.aktiv.length) return 'Gerade ist kein Gegner da'; laufe(h, 'heimat', f, f.dauer, { x: h.x, y: h.y }); melde(h, 'mring', h, { r: 1.2, farbe: '#ffe0a8' }); },
  mHain(h, f) { const l = boden(ziele(h, f.reichweite)); if (!l.length) return 'Kein Bodengegner in Reichweite'; const g = dichteste(l, h.spiel.gegner.aktiv, f.radius), da = hain(h, f, g.x, g.y); laufe(h, 'hain', f, f.pause, { liste: da.map((q) => [q, q.nr]) }); },
  mGewitter(h, f) { const l = naheTuerme(h, 5).slice(0, f.tuerme); if (!l.length) return 'Kein Angriffsturm in der Nähe'; if (!h.spiel.gegner.aktiv.length) return 'Gerade ist kein Gegner da'; laufe(h, 'gewitter', f, f.dauer, { tuerme: l, n: 0, blitze: 0 }); h.spiel.melde('blitz', { x: h.x, y: h.y, punkte: [h, ...l].map(({ x, y }) => ({ x, y })), farbe: '#8ab8ff' }); },
  mEisspiegel(h, f) {
    const s = h.spiel, l = boden(ziele(h, f.reichweite)); if (!l.length) return 'Kein Bodengegner in Reichweite'; const g = dichteste(l, s.gegner.aktiv, f.radius), a = { x: g.x, y: g.y }; let b = voraus(s, g, 4); if (weit(a, b) < 1) b = voraus(s, g, 2);
    for (const p of [a, b]) melde(h, 'mfrost', p, { r: f.radius, farbe: '#c8f0ff' }); laufe(h, 'eis', f, f.dauer, { flaechen: [a, b], war: [new Set(), new Set()], schon: new Set(), n: macht(h, f), uhr: 0 });
  },
  mWechsel(h, f, ort) {
    const s = h.spiel, l = ziele(h, 9); if (!l.length) return 'Kein Gegner in der Nähe'; const nah = l.filter((g) => weit(g, h) < 2), weg = nah.length ? { x: h.x * 2 - nah[0].x + 0.01, y: h.y * 2 - nah[0].y } : dichteste(l, s.gegner.aktiv, 2), p = landeplatz(h, ort ?? { x: h.x + (weg.x - h.x) * 3, y: h.y + (weg.y - h.y) * 3 }, f.weite); if (!p) return 'Dort ist kein freier Platz';
    const bild = { x: h.x, y: h.y, lebt: true, punkte: h.maxLp * f.punkte, erleide(n) { this.punkte -= n; if (this.punkte <= 0) this.lebt = false; } }; s.schatten.hole({ held: h, eigen: 'trugbild', bild, x: h.x, y: h.y, rest: f.dauer, knall: 0, schaden: 0, figur: `held-${h.id}`, asche: null, folgt: null, flaeche: 0, warte: 0, winkel: h.winkel, ziel: null });
    laufe(h, 'trugbild', f, f.dauer, { bild, n: macht(h, f) }); melde(h, 'mring', h, { r: 0.9, farbe: '#a8a0ff' }); versetze(h, p); melde(h, 'mring', h, { r: 0.9, farbe: '#a8a0ff' });
  },
  mReserve(h, f) { const s = h.spiel; if (!s.gegner.aktiv.length) return 'Gerade ist kein Gegner da'; laufe(h, 'reserve', f, f.dauer, { n: macht(h, f) }); for (const [x, y] of s.feld.zielorte) melde(h, 'mring', { x: x + 0.5, y: y + 0.5 }, { r: 1.5, farbe: '#ffd86a' }); },
  mUrteil(h, f) { const g = staerkster(ziele(h, 9)); if (!g) return 'Kein Gegner in Reichweite'; laufe(h, 'urteil', f, f.dauer, { g, nr: g.nr, wer: new Set(), n: macht(h, f), x: g.x, y: g.y }); h.spiel.melde('mal', { x: g.x, y: g.y, farbe: '#ffe8ff' }); },
  mBluete(h, f) {
    const s = h.spiel, l = ziele(h, f.reichweite), n = macht(h, f); if (!l.length) return 'Kein Gegner in Reichweite'; const gift = l.filter((g) => g.giftzeit > 0).sort((a, b) => b.gift * b.giftzeit - a.gift * a.giftzeit).slice(0, f.zahl);
    // Restgift zählt höchstens so viel wie die Blüte selbst, sonst wüchse sie mit jedem Giftturm ins Unendliche.
    if (gift.length) { for (const g of gift) { const rest = Math.min(n, g.gift * g.giftzeit); g.giftzeit = Math.min(g.giftzeit, 0.01); melde(h, 'mranke', g, { r: f.radius, farbe: '#a8f07a' }); triff(h, g, n + rest); } return; }
    for (const g of l.sort((a, b) => rang(b) - rang(a) || b.lp - a.lp).slice(0, 3)) { melde(h, 'mranke', g, { r: 0.8, farbe: '#a8f07a' }); triff(h, g, n / 2); if (!g.weg) s.vergifte(g, f.jeSekunde * (1 + h.zauberkraft), f.dauer, null, h); }
  },
  mChor(h, f) { const s = h.spiel; if (!s.gegner.aktiv.length && !s.helden.some((q) => q.lebt && q.lp < q.maxLp * 0.95)) return 'Es fehlt kein Leben'; laufe(h, 'chor', f, f.pause * f.zahl, { um: s.zeit, n: 0 }); },
  mFedern(h, f) { if (!ziele(h, f.reichweite).length) return 'Kein Gegner in Reichweite'; laufe(h, 'federn', f, f.dauer + 0.1, { um: h.spiel.zeit, i: 0, schon: new Map(), n: macht(h, f) }); },
  mBresche(h, f) { const s = h.spiel, l = ziele(h, f.reichweite), g = l.sort((a, b) => rang(b) - rang(a) || b.wert - b.bruch - (a.wert - a.bruch) || b.lp - a.lp)[0]; if (!g) return 'Kein Gegner in Reichweite'; s.brich(g, Math.max(f.bruch, g.bruch), f.dauer); laufe(h, 'bresche', f, f.dauer, { g, nr: g.nr, zahl: 0, risse: 0, n: macht(h, f) }); melde(h, 'mladung', g, { farbe: '#ffb868', gross: true }); },
  mLeuchtspur(h, f, ort) {
    const s = h.spiel, da = s.gegner.aktiv.filter((g) => !g.weg && weit(g, h) <= f.lang + 1); if (!da.length) return 'Kein Gegner in Reichweite'; const z = richtung(h, ort ?? besteBahn(h, da, f.lang, f.breit) ?? da[0], f.lang);
    laufe(h, 'spur', f, f.dauer, { x: h.x, y: h.y, zx: z.x, zy: z.y, uhr: 0 }); melde(h, 'mlinie', h, { zx: z.x, zy: z.y, farbe: '#fff0b0', breit: true }); const t = naheTuerme(h, 7)[0]; if (t) lade(s, t, ladeanteil(t, f.schuss));
  },
  mGlutflug(h, f, ort) {
    const s = h.spiel, l = ziele(h, 9); if (!l.length) return 'Kein Gegner in der Nähe'; const g = dichteste(l, s.gegner.aktiv, 1.5), p = landeplatz(h, ort ?? { x: h.x + (g.x - h.x) * 1.6, y: h.y + (g.y - h.y) * 1.6 }, f.weite); if (!p) return 'Dort ist kein freier Platz';
    const d = weit(p, h), n = Math.max(2, Math.ceil(d / 1.1)); for (let i = 0; i <= n; i++) s.zonen.push({ x: h.x + (p.x - h.x) * i / n, y: h.y + (p.y - h.y) * i / n, r: 0.8, rest: f.dauer, uhr: 0, schaden: macht(h, { ...f, feuer: true }), farbe: '#ff7a2e', feuer: true, held: h, glutflug: `${h.id}${s.zeit}`, spur: true });
    s.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y }); versetze(h, p); schild(h, h.maxLp * f.anteil, 6);
  },
  mPartner(h, f) { const s = h.spiel, l = ziele(h, 7); if (!l.length) return 'Kein Gegner in der Nähe'; melde(h, 'mring', h, { r: 1, farbe: '#c0b0ff' }); s.schatten.hole({ held: h, eigen: 'partner', x: h.x + 0.6, y: h.y + 0.4, rest: f.dauer, knall: 0, schaden: h.schaden * f.anteil, takt: Math.max(0.25, h.intervall), figur: `held-${h.id}`, asche: null, folgt: null, flaeche: 0, warte: 0.2, winkel: h.winkel, ziel: null }); laufe(h, 'partner', f, f.dauer); },
  mWetter(h, f) {
    const s = h.spiel, l = ziele(h, f.reichweite); if (!l.length) return 'Kein Gegner in Reichweite'; const g = dichteste(l, s.gegner.aktiv, f.radius), p = { x: g.x, y: g.y }, da = h.kette.umkreis(p.x, p.y, f.radius); melde(h, 'mfrost', p, { r: f.radius, farbe: '#c0e8ff' });
    for (const q of da) if (!q.daten.immun) s.bremse(q, boss(q) ? 0.8 : f.bremse, f.dauer); const mit = da.reduce((a, q) => ({ x: a.x + voraus(s, q, 1).x / da.length, y: a.y + voraus(s, q, 1).y / da.length }), { x: 0, y: 0 }); laufe(h, 'wetter', f, f.pause, { ...mit, war: new Set(da.map((q) => q.nr)), n: macht(h, { ...f, feuer: true }) });
  },
  mLanze(h, f, ort) {
    const s = h.spiel, l = boden(ziele(h, f.lang)); if (!l.length) return 'Kein Bodengegner in Reichweite'; const z = richtung(h, ort ?? besteBahn(h, l, f.lang, f.breit), f.lang), bahn = l.filter((g) => neben(g, h.x, h.y, z.x, z.y) < f.breit + g.daten.gross * 0.3).sort((a, b) => weit(a, h) - weit(b, h)).slice(0, f.zahl); if (!bahn.length) return 'In dieser Richtung steht niemand';
    const n = macht(h, f), kalt = bahn.find((g) => g.bremszeit > 0 || g.bannRest > 0); melde(h, 'mlinie', h, { zx: z.x, zy: z.y, farbe: '#b0e8ff', breit: true });
    for (const g of bahn) { triff(h, g, n); if (!g.weg && !g.daten.immun) s.bremse(g, boss(g) ? 0.85 : f.bremse, f.dauer); }
    if (kalt) { melde(h, 'scherben', kalt, { r: 1.8, farbe: '#d8f6ff' }); for (const g of h.kette.umkreis(kalt.x, kalt.y, 1.8, kalt)) if (!g.daten.flug) triff(h, g, n * f.anteil); }
  },
  mPakt(h, f) { const l = ziele(h, f.reichweite); if (l.length < 2) return 'Dafür braucht es zwei Gegner'; const g = dichteste(l, h.spiel.gegner.aktiv, 2.5), wahl = l.sort((a, b) => rang(b) - rang(a) || weit(a, g) - weit(b, g)).slice(0, f.zahl); laufe(h, 'pakt', f, f.dauer, { liste: wahl.map((q) => [q, q.nr]), rest: f.max * (1 + h.zauberkraft) }); for (const q of wahl.slice(1)) melde(h, 'verstrickt', wahl[0], { zx: q.x, zy: q.y, farbe: '#d0f070' }); },
  mGegenwall(h, f) { const l = ziele(h, 5); if (!l.length) return 'Kein Gegner in der Nähe'; laufe(h, 'gegenwall', f, f.dauer, { sammelt: 0, n: macht(h, f) }); for (const q of h.spiel.helden) if (q.lebt && weit(q, h) <= f.weite) melde(h, 'mring', q, { r: 1.1, farbe: '#e8d8a8' }); },
  mQuell(h, f) { if (!h.spiel.gegner.aktiv.length) return 'Gerade ist kein Gegner da'; laufe(h, 'quell', f, f.dauer, { x: h.x, y: h.y, offen: true }); melde(h, 'mring', h, { r: f.radius, farbe: '#90e0ff' }); },
  mSieben(h, f) { const g = staerkster(ziele(h, f.reichweite)); if (!g) return 'Kein Gegner in Reichweite'; laufe(h, 'sieben', f, f.dauer, { g, nr: g.nr, zahl: 0, zuege: 1, n: macht(h, f), x: g.x, y: g.y }); h.spiel.melde('mal', { x: g.x, y: g.y, farbe: '#f0b0ff' }); },
};
/** Wurzeln an einer Stelle. Liefert, wen sie halten. */
function hain(h, f, x, y) { const s = h.spiel, da = s.umkreis(x, y, f.radius).filter((g) => !g.daten.flug); melde(h, 'mranke', { x, y }, { r: f.radius, farbe: '#a8e070' }); for (const g of da) { s.betaeube(g, f.haelt); triff(h, g, macht(h, f)); } return da.filter((g) => !g.weg); }
const lebt = ([g, nr]) => !g.weg && g.nr === nr;
/** Der Ersatz, wenn ein markiertes Ziel fällt. */
const naechster = (h, e, r) => { const s = h.spiel; return staerkster(s.umkreis(e.x, e.y, r).filter((g) => s.zielbar(g))); };

/** Was länger dauert. `takt` läuft jeden Schritt, `ende` einmal, `direkt` bei jedem echten Treffer eines Helden oder Turms. */
const LAUF = {
  lava: { ende(s, e) { const { held: h, f } = e, n = macht(h, { ...f, feuer: true }); ring(h, h.x, h.y, f.radius, n + Math.min(n, e.sammelt * f.anteil), '#ff6a2a', 'mlava'); }, stirbt: true },
  zeit: { ende(s, e) { const g = e.liste.filter(lebt).map(([q]) => q).sort((a, b) => a.rest - b.rest)[0]; if (!g) return; mehr(s, g, e.f.wert, e.f.nachher); s.melde('mal', { x: g.x, y: g.y, farbe: '#9ae4ff' }); } },
  falke: { takt(s, e) { if (s.zeit < e.um) return; e.um += 0.25; const h = e.held, z = e.opfer[e.i++], fliegt = (g) => { melde(h, 'visier', e.von, { zx: g.x, zy: g.y, flug: g.daten.flug, farbe: '#ffe8a0' }); e.von = { x: g.x, y: g.y }; }; if (z) { if (lebt(z)) { fliegt(z[0]); triff(h, z[0], e.n); } return; } e.bis = 0; if (e.ende && !e.ende[0].weg) { fliegt(e.ende[0]); ring(h, e.ende[0].x, e.ende[0].y, e.f.radius, e.n * 1.2, '#ffe8a0'); } } },
  hain: { ende(s, e) { const l = e.liste.filter(lebt).map(([g]) => g), h = e.held; if (!l.length) return; const orte = l.map((g) => voraus(s, g, 1)), p = orte.reduce((a, q) => { const n = orte.filter((o) => weit(o, q) <= e.f.radius).length; return n > a.n ? { ...q, n } : a; }, { n: 0 }); hain(h, e.f, p.x, p.y); } },
  gewitter: { direkt(s, e, g, wer) { if (!e.tuerme.includes(wer) || e.blitze >= e.f.max || ++e.n < e.f.treffer) return; e.n = 0; e.blitze++; const z = staerkster(s.gegner.aktiv.filter((q) => s.zielbar(q) && e.tuerme.some((t) => weit(t, q) <= s.reichweite(t) + 0.5))) ?? (g.weg ? null : g); if (!z) return; s.melde('blitz', { x: z.x, y: z.y, punkte: [wer, z].map((p) => ({ x: p.x, y: p.y, flug: p.daten?.flug })), farbe: '#a8c8ff' }); triff(e.held, z, macht(e.held, e.f)); }, text: (e) => `${e.blitze}/${e.f.max}` },
  eis: { takt(s, e) { if (s.zeit < e.uhr) return; e.uhr = s.zeit + 0.25; const f = e.f; e.flaechen.forEach((p, i) => { for (const g of s.umkreis(p.x, p.y, f.radius)) { if (g.daten.flug) continue; if (!g.daten.immun) s.bremse(g, boss(g) ? f.bossbremse : f.bremse, 0.6); e.war[i].add(g.nr); if (!e.war[1 - i].has(g.nr) || e.schon.has(g.nr)) continue; e.schon.add(g.nr); melde(e.held, 'scherben', g, { r: 0.9, farbe: '#d8f6ff' }); triff(e.held, g, e.n); } }); } },
  trugbild: { takt(s, e) { if (!e.bild.lebt) e.bis = 0; }, ende(s, e) { const { f, bild: b, held: h } = e; b.lebt = false; for (const g of s.umkreis(b.x, b.y, f.radius)) if (!g.daten.immun) s.bremse(g, boss(g) ? 0.8 : f.bremse, f.bremsdauer); ring(h, b.x, b.y, f.radius, e.n, '#a8a0ff'); } },
  urteil: { takt(s, e) { if (!e.g.weg) { e.x = e.g.x; e.y = e.g.y; } }, direkt(s, e, g, wer) { if (g === e.g && g.nr === e.nr && e.wer.size < e.f.sterne) { const n = e.wer.size; e.wer.add(wer); if (e.wer.size > n) melde(e.held, 'mstern', g, { n: e.wer.size, farbe: '#ffe8ff' }); } }, ende(s, e) { const h = e.held, g = lebt([e.g, e.nr]) ? e.g : naechster(h, e, 3); if (!g) return; s.melde('lichtsaeule', { x: g.x, y: g.y, farbe: '#ffe8ff' }); triff(h, g, e.n * (0.25 + 0.75 * e.wer.size / e.f.sterne)); }, text: (e) => `${e.wer.size}/${e.f.sterne}` },
  chor: { takt(s, e) { if (e.n >= e.f.zahl || s.zeit < e.um) return; e.um += e.f.pause; e.n++; const q = s.helden.filter((h) => h.lebt).sort((a, b) => a.lp / a.maxLp - b.lp / b.maxLp)[0]; if (!q) return; if (q.lp < q.maxLp * 0.97) q.heile(q.maxLp * e.f.anteil); else schild(q, Math.max(q.deckung?.bis > s.zeit ? q.deckung.punkte ?? 0 : 0, q.maxLp * e.f.schild), 8); s.melde('lichtsaeule', { x: q.x, y: q.y, farbe: '#fff0b8' }); } },
  federn: { takt(s, e) { const f = e.f, h = e.held; while (e.i < f.zahl && s.zeit >= e.um) { e.um += f.dauer / f.zahl; e.i++; const g = ziele(h, f.reichweite + 1).filter((q) => (e.schon.get(q.nr) ?? 0) < f.jeZiel).sort((a, b) => tempo(b) - tempo(a) || a.rest - b.rest)[0]; if (!g) continue; e.schon.set(g.nr, (e.schon.get(g.nr) ?? 0) + 1); melde(h, 'mfeder', h, { zx: g.x, zy: g.y, flug: g.daten.flug, farbe: '#d8f8f0' }); triff(h, g, e.n); } }, stirbt: true },
  bresche: { direkt(s, e, g) { if (g !== e.g || g.nr !== e.nr || g.weg || e.risse >= e.f.max || ++e.zahl % e.f.jeder) return; e.risse++; melde(e.held, 'wucht', g, { farbe: '#ffb868' }); triff(e.held, g, e.n * (1 + Math.min(1, Math.max(0, g.wert) * 0.05))); }, text: (e) => `${e.risse}/${e.f.max}` },
  spur: { takt(s, e) { if (s.zeit < e.uhr) return; e.uhr = s.zeit + 0.2; for (const g of s.gegner.aktiv) if (!g.weg && neben(g, e.x, e.y, e.zx, e.zy) <= e.f.breit) { g.sichtBis = Math.max(g.sichtBis, s.zeit + e.f.nach); mehr(s, g, e.f.wert, 0.5); } } },
  wetter: { ende(s, e) { const h = e.held, { x, y } = e; melde(h, 'mlava', { x, y }, { r: e.f.radius, farbe: '#ff8a4a' }); const da = h.kette.umkreis(x, y, e.f.radius); for (const g of da) triff(h, g, e.n); for (const g of da.filter((q) => e.war.has(q.nr)).slice(0, 6)) { s.melde('feuer', { x: g.x, y: g.y, r: 1, dampf: true }); for (const q of h.kette.umkreis(g.x, g.y, 1)) triff(h, q, e.n * 0.12); } } },
  pakt: { direkt(s, e, g, wer, n) { if (e.rest <= 0 || !e.liste.some(([q, nr]) => q === g && nr === g.nr)) return; for (const z of e.liste) if (z[0] !== g && lebt(z) && e.rest > 0) { const m = Math.min(e.rest, n * e.f.anteil); e.rest -= m; triff(e.held, z[0], m); } } },
  gegenwall: { ende(s, e) { const h = e.held; ring(h, h.x, h.y, e.f.radius, e.n + Math.min(e.n, e.sammelt * 1.5), '#e8d8a8'); }, stirbt: true },
  quell: { takt(s, e, dt) { for (const q of s.helden) if (q.lebt && weit(q, e) <= e.f.radius) q.fuelleMana(q.maxMana * e.f.mana * dt); } },
  sieben: {
    takt(s, e) { if (lebt([e.g, e.nr])) { e.x = e.g.x; e.y = e.g.y; return; } const g = e.zuege ? naechster(e.held, e, 4) : null; if (!g) { e.bis = 0; e.aus = true; return; } e.zuege--; melde(e.held, 'verstrickt', e, { zx: g.x, zy: g.y, farbe: '#f0b0ff' }); e.g = g; e.nr = g.nr; e.x = g.x; e.y = g.y; },
    direkt(s, e, g) { if (g !== e.g || g.nr !== e.nr || g.weg) return; e.zahl++; melde(e.held, 'mstern', g, { n: Math.min(7, e.zahl), farbe: '#f0b0ff' }); if (e.zahl >= e.f.treffer) e.bis = 0; },
    ende(s, e) { if (e.aus) return; const voll = e.zahl >= e.f.treffer; melde(e.held, 'mring', e, { r: e.f.radius, farbe: '#f0b0ff' }); triff(e.held, e.g, e.n * (voll ? 1 : 0.7 * e.zahl / e.f.treffer)); }, text: (e) => `${e.zahl}/${e.f.treffer}`,
  },
  heimat: {}, reserve: {}, partner: { stirbt: true },
};

// ---------- Einstiege ----------
export function legendentakt(s, dt) {
  if (!s.legenden.length) return; const fertig = []; if (s.zustand !== 'welle') { for (const e of s.legenden) if (e.bild) e.bild.lebt = false; s.legenden = []; return; }
  for (const e of [...s.legenden]) { const l = LAUF[e.art]; if (l.stirbt && !e.held.lebt) { fertig.push(e); continue; } if (e.bis > s.zeit) l.takt?.(s, e, dt); if (e.bis <= s.zeit) { fertig.push(e); l.ende?.(s, e, dt); } }
  if (fertig.length) s.legenden = s.legenden.filter((e) => !fertig.includes(e));
}
/** Ein echter Treffer. Was daraus folgt, ist abgeleitet und kommt hier nicht wieder an. */
export function direkterTreffer(s, g, wer, n) { for (const e of [...s.legenden]) if (e.bis > s.zeit) LAUF[e.art].direkt?.(s, e, g, wer, n); }
/** Bevor ein Held Leben verliert: Gegenwall, Speicher und Rettungspunkt. */
export function vorVerlust(s, h, n) {
  for (const e of s.legenden) { if (e.bis <= s.zeit) continue; if (e.art === 'gegenwall' && e.held.lebt && weit(h, e.held) <= e.f.weite) { const weg = n * e.f.anteil; e.sammelt += weg; n -= weg; } if (e.art === 'lava' && e.held === h) e.sammelt += n; }
  const e = s.legenden.find((q) => q.art === 'heimat' && q.bis > s.zeit); if (!e || h.lp - n >= h.maxLp * e.f.ab) return n;
  e.bis = 0; s.legenden = s.legenden.filter((q) => q !== e); melde(h, 'mring', h, { r: 0.9, farbe: '#ffe0a8' }); versetze(h, e); melde(h, 'mring', h, { r: 1.2, farbe: '#ffe0a8' }); schild(h, h.maxLp * e.f.anteil, 6); return Math.min(n, Math.max(0, h.lp - 1));
}
/** Hält einen Gegner am Ausgang auf. true: Er läuft weiter. */
export function haeltAuf(s, g) {
  if (g.daten.flug || g.daten.leben) return false; const e = s.legenden.find((q) => q.art === 'reserve' && q.bis > s.zeit); if (!e || !s.ziehe(g, e.f.felder, e.held)) return false; e.bis = 0; s.legenden = s.legenden.filter((q) => q !== e);
  if (!g.daten.immun) s.bremse(g, e.f.bremse, e.f.bremsdauer); melde(e.held, 'mring', g, { r: 1, farbe: '#ffd86a' }); triff(e.held, g, e.n); return true;
}
/** Die erste Fähigkeit in der Quelle lädt einen Turm. */
export function quellzauber(s, h) { const e = s.legenden.find((q) => q.art === 'quell' && q.offen && q.bis > s.zeit && weit(q, h) <= q.f.radius); if (!e) return; const t = naheTuerme(h, 7)[0]; if (t && lade(s, t, ladeanteil(t, e.f.schuss))) e.offen = false; }
export const trugbilder = (s) => s.legenden.filter((e) => e.bild?.lebt).map((e) => e.bild);
/** Läuft diese Kraft gerade? Für die Anzeige am Knopf. */
export function laufend(h, f) { const e = h.spiel.legenden.find((q) => q.held === h && q.f.art === f.art && q.bis > h.spiel.zeit); return e ? { rest: e.bis - h.spiel.zeit, text: LAUF[e.art].text?.(e) ?? '' } : null; }

/** Lohnt sich die Kraft, wenn der Held selbst entscheidet? */
export function lohntLegende(h, f) {
  const s = h.spiel, l = ziele(h, f.reichweite ?? 6), n = l.length, dick = l.some((g) => rang(g)), eng = l.some((g) => g.rest < 4), wund = s.helden.some((q) => q.lebt && q.lp < q.maxLp * 0.5), nah = l.filter((g) => weit(g, h) < 2.2).length;
  switch (f.art) {
    case 'mLavabruch': return nah >= 3 || (nah > 0 && dick); case 'mGegenwall': return nah >= 3 || (nah > 0 && dick) || (nah > 0 && wund); case 'mHeimat': return nah > 0 && s.helden.some((q) => q.lebt && q.lp < q.maxLp * 0.6);
    case 'mChor': return wund; case 'mReserve': return s.gegner.aktiv.some((g) => g.rest < 3 && !g.daten.flug && !boss(g)); case 'mWechsel': return nah > 0 && (h.lp < h.maxLp * 0.55 || nah >= 4); case 'mGlutflug': return n >= 5 || (n > 0 && h.lp < h.maxLp * 0.5);
    case 'mFalke': return s.gegner.aktiv.filter((g) => g.daten.flug && s.zielbar(g)).length >= 3 || dick; case 'mMeisterstueck': case 'mGewitter': return s.gegner.aktiv.length >= 5 || dick; case 'mUrteil': case 'mSieben': case 'mBresche': case 'mPartner': return dick || eng || n >= 5;
    case 'mPakt': return n >= 4; case 'mLeuchtspur': return n >= 5 || dick || s.gegner.aktiv.some((g) => s.verhuellt(g)); case 'mQuell': return h.mana < h.maxMana * 0.45 && n > 0; case 'mBluete': return l.filter((g) => g.giftzeit > 0).length >= 3 || n >= 5 || dick; default: return n >= 4 || dick || eng;
  }
}

/** Was laufende Kräfte auf dem Feld zeigen: Kreise und Bahnen. Beide Darstellungen zeichnen dieselbe Liste. */
export function legendenmarken(s) {
  const l = [], m = landemarke(s.held); if (m) l.push({ x: m.x, y: m.y, r: m.r, farbe: m.farbe, rest: 0.5 });
  for (const e of s.legenden) {
    const h = e.held, rest = Math.max(0, Math.min(1, (e.bis - s.zeit) / e.dauer)), kreis = (p, r, farbe) => l.push({ x: p.x, y: p.y, r, farbe, rest }), da = (q) => q && !q[0].weg && q[0].nr === q[1];
    if (e.art === 'lava') kreis(h, e.f.radius, '#ff7a3a'); else if (e.art === 'gegenwall') kreis(h, e.f.radius, '#e8d8a8'); else if (e.art === 'heimat') kreis(e, 0.8, '#ffe0a8'); else if (e.art === 'quell') kreis(e, e.f.radius, '#90e0ff');
    else if (e.art === 'eis') for (const p of e.flaechen) kreis(p, e.f.radius, '#c8f0ff'); else if (e.art === 'reserve') for (const [x, y] of s.feld.zielorte) kreis({ x: x + 0.5, y: y + 0.5 }, 1.1, '#ffd86a');
    else if (e.art === 'wetter') kreis(e, e.f.radius, rest > 0.5 ? '#9ae4ff' : '#ff8a4a'); else if (e.art === 'urteil' || e.art === 'sieben' || e.art === 'bresche') { const p = e.x !== undefined ? e : e.g; if (e.art !== 'bresche' || !e.g.weg) kreis(p, 0.75, e.art === 'urteil' ? '#ffe8ff' : e.art === 'sieben' ? '#f0b0ff' : '#ffb868'); }
    else if (e.art === 'gewitter') for (const t of e.tuerme) kreis(t, 0.75, '#8ab8ff'); else if (e.art === 'spur') l.push({ x: e.x, y: e.y, zx: e.zx, zy: e.zy, breit: e.f.breit, farbe: '#fff0b0', rest });
    else if (e.art === 'pakt') { const q = e.liste.filter(da).map(([g]) => g); q.forEach((g, i) => { kreis(g, 0.45, '#d0f070'); if (i) l.push({ x: q[i - 1].x, y: q[i - 1].y, zx: g.x, zy: g.y, breit: 0.06, farbe: '#d0f070', rest }); }); }
  } return l;
}
