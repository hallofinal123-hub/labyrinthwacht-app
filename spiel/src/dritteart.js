// Die dritte Art jeder vierten Fähigkeit. Zahlen und Texte stehen in daten/spaet.json, hier steht nur, was anders abläuft. Ohne Grafik.
// Gleiche Bauweise wie varianten.js: ERSATZ3 tauscht den Ablauf aus, START3 kommt danach dazu, TAKT3 und SCHLAG3 laufen, solange die Art anhält, ENDE3 einmal am Schluss.
// Alles, was hier Schaden macht, ist abgeleitet und löst nichts Weiteres aus.
import { trifftArt } from './zielkunst.js';
import { weit, neben, melde, mehr, rufe, tuerme, allewege, kehren, dichteste } from './kunsthilfe.js';
import { besteBahn, sicherNeben } from './kunstziel.js';
import { spiegle } from './kuenste5.js';
import { lage, treffpunkt, turmsalve } from './kuenste8.js';

const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g)), boss = (g) => !!g.daten.leben, boden = (g) => !g.daten.flug && !g.daten.ding;
const vorderster = (l) => l.reduce((a, g) => (!a || g.rest < a.rest ? g : a), null), staerkster = (l) => l.reduce((a, g) => (!a || g.lp > a.lp ? g : a), null);
/** Merkt etwas für später. Nach der Welle oder dem Tod des Helden verfällt es. */
const nachher = (h, sekunden, tu) => (h.verwandelt ??= { art: 'nachher' }, (h.verwandelt.plan ??= []).push({ um: h.spiel.zeit + sekunden, tu }));
/** Setzt den Zustand der Art. Mit `dauer` läuft sie ohne Rausch so viele Sekunden. */
const verwandle = (h, f, m = {}, dauer = 0) => { h.verwandelt = { art: f.variante, v: f.v, farbe: f.farbe, uhr: 0, n: 0, plan: h.verwandelt?.plan, ...(dauer ? { lang: true, bis: h.spiel.zeit + dauer } : {}), ...m }; };
const springe = (h, g, farbe, ab = 0.6) => { const p = sicherNeben(h, g, ab); h.spiel.melde('sprung', { x: h.x, y: h.y, zx: p.x, zy: p.y, farbe }); h.x = p.x; h.y = p.y; h.ziel = g; h.holtAus = 0; h.weg = []; };
const mitkaempfer = (h, f, w, p, e = {}) => { h.spiel.melde('ruf', { x: p.x, y: p.y, farbe: f.farbe }); return h.spiel.schatten.hole({ x: p.x, y: p.y, rest: w('dauer') * (1 + h.rudelzeit), held: h, schaden: (w('schaden') + h.schaden * 0.3) * (1 + h.rudel), figur: f.figur, asche: null, folgt: null, flaeche: f.flaeche ?? 0, warte: 0, winkel: 0, ziel: null, ...e }); };
const treibe = (h, l, art, wert, dauer, farbe, id) => { h.talent.tuerme.set(id, { tuerme: new Set(l), art, wert, bis: h.spiel.zeit + dauer }); for (const t of l.slice(0, 5)) h.spiel.melde('talent', { form: 'turm', x: t.x, y: t.y, farbe }); };
const meteor = (h, g, r, menge, um) => h.spiel.spaeter.push({ um: h.spiel.zeit + um, ziel: g, nr: g.nr, x: g.x, y: g.y, r, menge, held: h, sucht: 2.5, dicht: true });

export const ERSATZ3 = {
  /** Orlan: Die Meteore bleiben am Himmel stehen und fallen einzeln. */
  wachenderhimmel(h, f, w) { melde(h, 'blick', h, { farbe: f.farbe }); verwandle(h, f, { n: w('anzahl'), voll: w('anzahl'), schaden: w('schaden'), r: f.radius }, f.v.dauer); },
  /** Vex springt wirbelnd von Gruppe zu Gruppe. */
  dachzudach(h, f, w) { verwandle(h, f, { schaden: w('schaden'), r: f.radius, von: { x: h.x, y: h.y }, sprung: 0 }, w('dauer')); },
  /** Malvras Dämon wächst mit jedem Tod in seiner Nähe. */
  seelenernter(h, f, w, { dicht }) { const g = dicht(1.6), s = mitkaempfer(h, f, w, { x: g.x, y: g.y }, { gross: 0.75 }); (h.ernte ??= []).push({ s, n: 0, v: f.v, grund: s.schaden }); h.ernte = h.ernte.filter((e) => !e.s.weg); },
  /** Vargs Armee setzt sich zu einem einzigen Koloss zusammen. */
  knochenkoloss(h, f, w, { nah }) { const v = vorderster(nah.filter(boden)) ?? nah[0], p = weit(v, h) < 2.5 ? { x: h.x, y: h.y } : { x: v.x, y: v.y }; h.spiel.melde('stampf', { x: p.x, y: p.y, r: f.v.flaeche }); mitkaempfer(h, f, w, p, { schaden: (w('schaden') + h.schaden * 0.3) * (1 + h.rudel) * w('anzahl') * f.v.kraft, gross: 1.9, flaeche: f.v.flaeche, anker: p, wacht: f.v.r, bremst: f.v.bremse }); },
  /** Ishan sammelt sich, dann fallen alle Fäuste in einem Schlag nach vorn. */
  einziger(h, f, w) { melde(h, 'ladung', h, { farbe: f.farbe }); verwandle(h, f, { kraft: w('anzahl') * w('faktor') }, f.v.laden + 0.5); },
  /** Rurik: ein einziger, riesiger Eber. */
  alterkeiler(h, f, w, { nah }) {
    const s = h.spiel, v = vorderster(nah.filter(boden)) ?? vorderster(nah), weg = allewege(s).sort((a, b) => Math.min(...a.map((p) => weit(p, v))) - Math.min(...b.map((p) => weit(p, v))))[0]; let i = 0, d = Infinity; weg.forEach((p, k) => { const q = weit(p, v); if (q < d - 1e-6) { d = q; i = k; } });
    const bahn = weg.slice(0, Math.min(weg.length, i + 5)).reverse().slice(0, 26); melde(h, 'herde', bahn[0], { farbe: f.farbe }); rufe(h, 'herde', bahn[0].x, bahn[0].y, { figur: 'eber', gross: 2.1, breit: 1.25, rest: 16, schaden: (w('schaden') + h.schaden * 0.4) * (1 + h.rudel) * w('anzahl') * f.v.kraft, bahn, i: 1, wartet: 0, seit: 0, schon: new Set(), felder: f.v.felder, betaeubt: f.v.haelt });
  },
  /** Quill: Pfützen bleiben liegen. Trifft Feuer auf Säure, knallt es einmal. */
  kesselmischung(h, f, w, { nah, dicht }) {
    const s = h.spiel, n = w('anzahl'), r = f.radius, mitte = dicht(r);
    for (let q = 0; q < n; q++) nachher(h, 0.4 + q * 0.45, () => {
      const l = zielbare(s).filter((g) => weit(g, h) <= f.reichweite + 1), g = q % 2 ? null : l.length ? dichteste(l, s.gegner.aktiv, r) : null, alt = h.kessel?.at(-1), p = g ?? (alt && alt.rest > 0 ? { x: alt.x + 0.5, y: alt.y } : mitte), art = q % 2 ? 'feuer' : 'saeure';
      melde(h, 'flasche', p, { r, farbe: art === 'feuer' ? '#ff8a2e' : '#c8f04a' }); const z = { x: p.x, y: p.y, r, rest: f.v.bleibt, uhr: 0.1, schaden: w('jeSekunde') * (art === 'feuer' ? 1.3 : 0.6), bruch: art === 'saeure' ? f.v.bruch : 0, farbe: art === 'feuer' ? '#ff7a2e' : '#a8e03a', kessel: art, held: h }; s.zonen.push(z);
      h.kessel = (h.kessel ?? []).filter((k) => k.rest > 0); const paar = h.kessel.find((k) => k.kessel !== art && !k.knallte && weit(k, z) < r); h.kessel.push(z); if (paar) { paar.knallte = z.knallte = true; s.melde('explosion', { x: z.x, y: z.y, r: r + 0.3 }); for (const k of h.kette.umkreis(z.x, z.y, r + 0.3)) h.kette.abgeleitet(k, w('schaden') * f.v.knall); }
    });
  },
  /** Juno: Jedes Bild kämpft wie der Turm, der ihm am nächsten steht. */
  geliehenesgesicht(h, f, w) {
    const s = h.spiel, da = zielbare(s), n = Math.max(1, Math.round(w('anzahl'))), l = tuerme(h, 99).filter((t) => t.daten.takt), orte = kehren(s).map((p) => ({ p, n: da.filter((g) => weit(g, p) <= 3).length, t: [...l].sort((a, b) => weit(a, p) - weit(b, p))[0] })).sort((a, b) => b.n - a.n), aus = []; melde(h, 'saal', h, { farbe: f.farbe });
    for (const o of orte) if (aus.length < n && aus.every((q) => weit(q.p, o.p) >= 1.2)) aus.push(o);
    for (const { p, t } of aus) { const b = spiegle(h, p, w('dauer'), w('anteil') * 0.5, f); if (t && weit(t, p) <= f.v.leihweite) Object.assign(b, { eigen: 'turmbild', turm: t, anteil: f.v.anteil }); }
  },
  /** Halvars Reiter bleiben bei ihm und fangen ab, was näher kommt. */
  geleitzug(h, f, w) { h.spiel.melde('ruf', { x: h.x, y: h.y, farbe: f.farbe }); const n = Math.max(2, Math.round(w('anzahl') * f.v.f)); for (let q = 0; q < n; q++) rufe(h, 'geleit', h.x, h.y, { figur: 'geisterross', rest: f.v.dauer * (1 + h.rudelzeit), schaden: (w('schaden') + h.schaden * 0.5) * (1 + h.rudel) * f.v.kraft, platz: q / n, weite: f.v.weite, farbe: f.farbe }); },
  /** Tamos Ofen brennt um ihn herum, solange Kohle da ist. */
  dauerbrand(h, f, w) { const l = lage(h), n = l.kohlen ?? 0; l.kohlen = 0; melde(h, 'ladung', h, { farbe: f.farbe }); verwandle(h, f, { schaden: w('schaden') }, f.v.grund + n * f.v.jeKohle); },
  /** Falks Zusatzschüsse warten auf einen Boss oder auf jemanden kurz vor dem Ausgang. */
  aufabruf(h, f, w) { melde(h, 'blick', h, { farbe: f.farbe }); verwandle(h, f, { n: f.tuerme + f.v.mehr, anteil: w('anteil'), weite: f.weite }, f.v.dauer); },
  /** Yrsa: Was sie verliert, verliert auch der Stärkste. */
  blutschuld(h, f, w) { const l = lage(h), g = staerkster(zielbare(h.spiel).filter((q) => weit(q, h) <= f.reichweite + 2)); if (g) { melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: f.farbe }); h.kette.abgeleitet(g, (w('schaden') + (l.reserve ?? 0) * f.wucht) * f.v.sofort, 'held'); } l.reserve = 0; verwandle(h, f, { lp: h.lp, offen: 0, je: w('schaden') * f.v.puls }, f.v.dauer); },
  /** Silas: Das Dreieck wandert mit der vordersten Gruppe. */
  wanderndes(h, f, w) { verwandle(h, f, { n: f.v.treffer, schaden: w('schaden') * f.v.f, r: f.radius }, f.v.treffer * f.v.alle + 0.2); },
};

export const START3 = {
  streupfeile: (h, f) => verwandle(h, f),
  /** Liora streut Lichtflecken aus: einen bei jedem Helden, den Rest bei den dichtesten Gruppen. */
  lichtsaat(h, f, w, { nah }) { const s = h.spiel, orte = [...s.helden.filter((q) => q.lebt && weit(q, h) <= 8)], l = [...nah]; while (orte.length < f.v.zahl && l.length) { const g = dichteste(l, s.gegner.aktiv, f.v.r); if (orte.every((o) => weit(o, g) > f.v.r)) orte.push(g); l.splice(l.indexOf(g), 1); } for (const o of orte.slice(0, f.v.zahl)) s.zonen.push({ x: o.x, y: o.y, r: f.v.r, rest: f.v.dauer, uhr: 0.2, schaden: w('schaden') * f.v.je / f.faktorSaat, heilt: f.v.heilt, farbe: f.farbe, held: h }); },
  droehnende: (h, f) => verwandle(h, f),
  /** Fenn ruft zwei Jungbären. */
  baerenmutter(h, f, w) { for (let q = 0; q < f.v.zahl; q++) mitkaempfer(h, { ...f, figur: 'baer' }, w, { x: h.x + Math.cos(h.winkel + 1.6 + q * 3.1) * 0.9, y: h.y + Math.sin(h.winkel + 1.6 + q * 3.1) * 0.9 }, { schaden: h.schaden * f.v.anteil * (1 + h.rudel), gross: 0.62, flaeche: 0.9 }); },
  dampfkessel: (h, f) => verwandle(h, f, { grund: h.rausch.daten }),
  /** Wer ausgetanzt hat, steckt Nachbarn einmal an. */
  ansteckend(h, f, w, { nah }) { const s = h.spiel, d = w('dauer'), schon = new Set(nah.map((g) => g.nr)); nachher(h, d, () => { for (const g of nah) if (!g.weg) { let n = 0; for (const q of s.umkreis(g.x, g.y, f.v.r)) if (n < f.v.zahl && !schon.has(q.nr) && s.zielbar(q)) { n++; schon.add(q.nr); melde(h, 'klang', q, { r: 0.8, farbe: f.farbe }); s.betaeube(q, d * f.v.rest); q.tanzBis = s.zeit + d * f.v.rest * (boss(q) ? 0.5 : 1); h.kette.abgeleitet(q, w('schaden') * f.v.anteil); } } }); },
  drachenhunger: (h, f) => verwandle(h, f, { plus: 0 }),
  /** Die Geführten brechen am Ende zusammen und treffen ihre Nachbarn. Bosse nicht. */
  letztervorhang(h, f, w) { const l = (h.faeden ?? []).map((e) => ({ g: e.g, nr: e.nr })); nachher(h, w('dauer') + 0.05, () => { for (const { g, nr } of l) if (!g.weg && g.nr === nr && !boss(g)) { const { x, y } = g; melde(h, 'theater', { x, y }, { r: f.v.r, farbe: f.farbe }); for (const q of h.spiel.umkreis(x, y, f.v.r)) h.kette.abgeleitet(q, w('schaden') * f.v.wucht); } }); },
  landeanflug(h, f, w, { nah }) { const s = h.spiel; for (const g of nah.filter((q) => q.daten.flug && !q.daten.immun).sort((a, b) => a.rest - b.rest).slice(0, f.v.zahl)) { g.landetBis = s.zeit + f.v.dauer * (boss(g) ? 0.5 : 1); s.bremse(g, 1 - f.v.bremst, f.v.dauer * (boss(g) ? 0.5 : 1)); melde(h, 'mfeder', h, { zx: g.x, zy: g.y, flug: true, farbe: f.farbe }); } },
  rueckfluss(h, f, w) { const s = h.spiel; f.v.wellen.forEach((n, i) => nachher(h, f.v.pause * (i + 1), () => { melde(h, 'mring', h, { r: f.reichweite, farbe: f.farbe }); melde(h, 'blick', h, { farbe: f.farbe }); for (const g of zielbare(s).filter((q) => weit(q, h) <= f.reichweite)) { h.kette.abgeleitet(g, w('schaden') / f.v.f * n); if (!g.daten.immun) s.bremse(g, 0.7, 1.5); } })); },
};

export const TAKT3 = {
  wachenderhimmel(h, q) {
    const s = h.spiel, l = zielbare(s); if (!q.n) { q.aus = true; return 1; } const eilig = q.bis - s.zeit < q.n * 0.4 + 0.3, g = vorderster(l.filter((z) => eilig || z.rest < q.v.nah)) ?? staerkster(l.filter(boss)); if (!g) return 0.2;
    q.n--; meteor(h, g, q.r, q.schaden * q.v.wucht, 0.45); return 0.4;
  },
  dachzudach(h, q) {
    const s = h.spiel, l = zielbare(s).filter((g) => weit(g, h) <= q.v.weit); if (q.bis - s.zeit < 0.3) { if (q.von) { s.melde('sprung', { x: h.x, y: h.y, zx: q.von.x, zy: q.von.y, farbe: q.farbe }); h.x = q.von.x; h.y = q.von.y; h.ziel = null; h.weg = []; } q.aus = true; return 1; }
    if ((q.sprung -= 0.25) <= 0 && l.length) { const fern = l.filter((g) => weit(g, h) > 1.2), g = dichteste(fern.length ? fern : l, s.gegner.aktiv, q.r); springe(h, g, q.farbe, 0.4); q.sprung = q.v.alle; }
    melde(h, 'schlag', h, { farbe: q.farbe }); for (const g of s.umkreis(h.x, h.y, q.r)) h.kette.abgeleitet(g, q.schaden * q.v.f * 0.25); return 0.25;
  },
  dampfkessel(h, q) { const b = h.rausch; if (!b) return 1; q.n = Math.min(q.v.max, q.n + 1); b.daten = { ...q.grund, mehrTempo: q.v.anfang + q.n * q.v.je }; h.rechne(); if (q.n % 3 === 0) melde(h, 'ladung', h, { farbe: q.farbe }); return 1; },
  einziger(h, q) {
    const s = h.spiel; if (q.bis - s.zeit > 0.5) { h.holtAus = 0; h.warte = Math.max(h.warte, 0.15); return 0.1; } q.aus = true; const l = q.v.lang, a = besteBahn(h, zielbare(s).filter((g) => weit(g, h) <= l + 1), l, q.v.breit, (g) => s.zielbar(g)), zx = h.x + Math.cos(a) * l, zy = h.y + Math.sin(a) * l; h.winkel = a; melde(h, 'chi', h, { zx, zy, farbe: q.farbe }); s.melde('stampf', { x: h.x + Math.cos(a), y: h.y + Math.sin(a), r: 1.4 });
    zielbare(s).filter((g) => neben(g, h.x, h.y, zx, zy) <= q.v.breit).sort((x, y) => y.lp - x.lp).forEach((g, i) => { h.kette.abgeleitet(g, h.schaden * q.kraft * (i ? q.v.rest : q.v.erster), 'held'); if (!g.weg) s.betaeube(g, q.v.haelt); }); return 1;
  },
  dauerbrand(h, q) { const s = h.spiel; s.melde('feuer', { x: h.x, y: h.y, r: q.v.r }); for (const g of s.umkreis(h.x, h.y, q.v.r)) { h.entzuende(g); h.kette.abgeleitet(g, q.schaden * q.v.je * 0.5); } return 0.5; },
  aufabruf(h, q) {
    const s = h.spiel, l = zielbare(s); if (q.n <= 0) { q.aus = true; return 1; } const eilig = q.bis - s.zeit < q.n * 0.25 + 0.4, g = staerkster(l.filter(boss)) ?? vorderster(l.filter((z) => z.rest < q.v.nah)); if (!g && !eilig) return 0.2;
    const n = turmsalve(h, { r: q.weite, zahl: 1, anteil: q.anteil * (g ? q.v.wucht : q.v.rest), ziel: g }); if (n) q.n--; return n ? 0.25 : 0.3;
  },
  blutschuld(h, q) {
    const s = h.spiel; if (h.lp < q.lp) q.offen += q.lp - h.lp; q.lp = h.lp; if ((q.n = (q.n + 1) % 5) !== 0) return 0.1; const g = staerkster(zielbare(s).filter((z) => weit(z, h) <= q.v.weit)); if (!g) return 0.1; const menge = q.offen * q.v.faktor + q.je; q.offen = 0;
    melde(h, 'faden', h, { zx: g.x, zy: g.y, farbe: q.farbe }); h.kette.abgeleitet(g, menge, 'held'); return 0.1;
  },
  wanderndes(h, q) {
    const s = h.spiel, l = zielbare(s); if (!q.n) { q.aus = true; return 1; } const v = vorderster(l); if (!v) return 0.3; q.n--; const g = dichteste(l.filter((z) => z.rest < v.rest + 5), s.gegner.aktiv, q.r * 0.7), m = treffpunkt(h, [g], q.r * 0.7, 0.8) ?? g, a = q.n * 0.7;
    const p = [0, 1, 2].map((i) => ({ x: m.x + Math.cos(a + i * Math.PI * 2 / 3) * q.r, y: m.y + Math.sin(a + i * Math.PI * 2 / 3) * q.r })); lage(h).dreieck = { p, m: { x: m.x, y: m.y }, um: s.zeit + 0.8, schaden: q.schaden, farbe: q.farbe }; for (let i = 0; i < 3; i++) melde(h, 'mlinie', p[i], { zx: p[(i + 1) % 3].x, zy: p[(i + 1) % 3].y, breit: true, farbe: q.farbe }); return q.v.alle;
  },
};
/** Vor jedem echten Grundangriff. */
export const SCHLAG3 = {
  streupfeile(h, g, q) { if (++q.n % q.v.jeder) return; const s = h.spiel, { x, y } = g, l = s.umkreis(x, y, q.v.r).filter((z) => s.zielbar(z)); s.melde('hagel', { x, y, r: q.v.r, form: 'fleck', ziele: l.map((z) => ({ x: z.x, y: z.y })) }); for (const z of l) h.kette.abgeleitet(z, h.hieb * q.v.anteil, 'held'); },
};
/** Wenn der Rausch der Art endet, solange der Held noch steht. */
export const ENDE3 = {
  dampfkessel(h, q) { h.spiel.melde('explosion', { x: h.x, y: h.y, r: q.v.r }); for (const g of h.kette.umkreis(h.x, h.y, q.v.r)) h.kette.abgeleitet(g, h.schaden * q.v.knall * q.n / q.v.max); },
};
/** Torka: Solange der Rausch läuft, bremst jeder Turmtreffer. */
export const turmtreffer3 = (h, g) => { const q = h.verwandelt; if (q?.art === 'droehnende' && h.rausch && !g.daten.immun) h.spiel.bremse(g, 1 - q.v.bremst * (boss(g) ? 0.5 : 1), q.v.dauer); };
/** Ein Gegner ist gefallen: Malvras Dämon wächst, Karas Drachengestalt hält länger. */
export function tod3(s, g, von) {
  for (const h of s.helden) {
    if (h.ernte?.length) for (const e of h.ernte) if (!e.s.weg && e.n < e.v.max && weit(e.s, g) <= e.v.r) { e.n++; e.s.schaden = e.grund * (1 + e.n * e.v.je); e.s.gross = 0.75 + 0.75 * e.n / e.v.max; if (e.n % 4 === 0) s.melde('ruf', { x: e.s.x, y: e.s.y, farbe: '#6aff3a' }); }
    const q = h.verwandelt; if (q?.art === 'drachenhunger' && h.rausch && von === h && q.plus < q.v.grenze) { const n = Math.min(q.v.je * (boss(g) ? 4 : 1), q.v.grenze - q.plus); q.plus += n; h.rausch.rest += n; melde(h, 'ladung', h, { farbe: q.farbe }); }
  }
}
export const EIGEN3 = {
  /** Junos Bild schießt wie sein Turm. */
  turmbild(spiel, s) {
    const h = s.held, t = s.turm; if (!h.lebt || !spiel.steht(t)) { s.weg = true; return; } if (s.warte > 0) return; const r = Math.max(2, spiel.reichweite(t)), l = zielbare(spiel).filter((g) => weit(g, s) <= r && trifftArt(t.daten, g) && !(g.daten.immun && t.daten.typ === 'magie')), g = vorderster(l); if (!g) return;
    s.warte = 1 / Math.max(0.2, t.daten.takt); s.winkel = Math.atan2(g.y - s.y, g.x - s.x); melde(h, 'schuss', s, { zx: g.x, zy: g.y, flug: g.daten.flug, farbe: '#bfe8ff' }); h.kette.abgeleitet(g, spiel.turmSchaden(t) * s.anteil, t.daten.typ);
  },
  geleit(spiel, s, dt) {
    const h = s.held; if (!h.lebt) { s.weg = true; return; } let z = null, nah = Infinity; if (s.warte <= 0) for (const g of zielbare(spiel)) { const a = weit(g, h); if (a <= s.weite && a < nah) { nah = a; z = g; } }
    const a = spiel.zeit * 1.6 + s.platz * Math.PI * 2, p = z ?? { x: h.x + Math.cos(a) * 1.3, y: h.y + Math.sin(a) * 1.3 }, l = weit(p, s), v = Math.min(l, 6.5 * dt); if (l > 0.02) { s.winkel = Math.atan2(p.y - s.y, p.x - s.x); s.x += Math.cos(s.winkel) * v; s.y += Math.sin(s.winkel) * v; }
    if (z && weit(z, s) < 0.6) { s.warte = 1; melde(h, 'huf', z, { farbe: s.farbe }); if (!z.daten.immun) spiel.bremse(z, 0.65, 1.5); h.kette.abgeleitet(z, s.schaden, 'normal'); }
  },
};
/** Was am Himmel oder um den Helden wartet, für die Bodenmarken der Grafik. */
export function artmarken(s) {
  const aus = []; for (const h of s.helden) { const q = h.verwandelt; if (!q || !h.lebt) continue; if (['wachenderhimmel', 'aufabruf'].includes(q.art)) for (let i = 0; i < q.n; i++) { const a = s.zeit * 0.8 + i * Math.PI * 2 / Math.max(1, q.n); aus.push({ x: h.x + Math.cos(a) * 1.1, y: h.y + Math.sin(a) * 1.1, r: 0.18, rest: 1, farbe: q.farbe }); } if (q.art === 'dauerbrand') aus.push({ x: h.x, y: h.y, r: q.v.r, rest: 1, farbe: q.farbe }); if (q.art === 'einziger') aus.push({ x: h.x, y: h.y, r: 0.5 + Math.max(0, q.bis - s.zeit - 0.5), rest: 1, farbe: q.farbe }); if (q.art === 'droehnende') aus.push({ x: h.x, y: h.y, r: 0.6 + (s.zeit * 1.5) % 1, rest: 0.6, farbe: q.farbe }); }
  for (const g of s.gegner.aktiv) if (g.landetBis > s.zeit) aus.push({ x: g.x, y: g.y, r: 0.45, rest: 1, farbe: '#4ac8ff' }); return aus;
}
/** Arten, die ganz aus Werten bestehen oder in den Künsten selbst stehen. */
export const NURWERTE3 = ['turmvater', 'langermorgen', 'zielansage', 'schwerestoesse', 'umleitung', 'glockenruf', 'koenigin', 'wanderstock', 'express', 'rettung', 'siegel', 'fliesstext', 'glasur', 'nachbrand', 'engerflug', 'doppeltuch', 'feenring', 'dichterkreis', 'kupferspule', 'fernfeld', 'kristallglas', 'schaumglas', 'schwergewicht', 'gleichstand', 'fernfeuer', 'doppellinse', 'brutpflege', 'vortrieb', 'nachschrift', 'hohlkern', 'windfang', 'dauerkultur', 'dynamo', 'hohlglas', 'nachwiegen', 'hafenlicht'];
