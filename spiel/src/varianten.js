// Die Varianten jeder vierten Fähigkeit. Werte und Texte stehen in daten/talente.json (Abschluss), hier steht nur, was anders abläuft. Ohne Grafik.
// Die dritte Art jedes Helden steht in dritteart.js. ERSATZ tauscht den Ablauf aus, START kommt nach dem bisherigen Ablauf dazu. TAKT und SCHLAG laufen, solange die Variante anhält.
// `f.v` sind die Zahlen der Variante. Alles, was hier Schaden macht, ist abgeleitet und löst nichts Weiteres aus.
import { weit, neben, melde, rufe, tuerme, mauern, wegpunkte, allewege } from './kunsthilfe.js';
import { SUD } from './kuenste.js';
import { ERSATZ3, START3, TAKT3, SCHLAG3, ENDE3, NURWERTE3 } from './dritteart.js';
import { spiegle, gutePlaetze, kehren, bilder, fuehre } from './kuenste5.js';

const zielbare = (s) => s.gegner.aktiv.filter((g) => s.zielbar(g)), boss = (g) => !!g.daten.leben, winkel = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const glatt = (n) => Math.max(1, Math.round(n));
/** Merkt etwas für später. Nach der Welle oder dem Tod des Helden verfällt es. */
const nachher = (h, sekunden, tu) => (h.verwandelt ??= { art: 'nachher' }, (h.verwandelt.plan ??= []).push({ um: h.spiel.zeit + sekunden, tu }));
/** Die dichtesten Gruppen, die einander nicht überdecken. */
function gruppen(h, l, r, zahl, abstand = r) { const s = h.spiel, aus = []; for (const { g } of l.map((g) => ({ g, n: s.umkreis(g.x, g.y, r).length })).sort((a, b) => b.n - a.n)) { if (aus.length >= zahl) break; if (aus.every((q) => weit(q, g) > abstand)) aus.push(g); } return aus; }
/** Alle Gegner in einem Streifen vor dem Helden. */
const streifen = (h, a, lang, breit) => zielbare(h.spiel).filter((g) => neben(g, h.x, h.y, h.x + Math.cos(a) * lang, h.y + Math.sin(a) * lang) < breit);
const meteor = (h, f, w, g, um, mehr = {}) => h.spiel.spaeter.push({ um: h.spiel.zeit + um, ziel: g, nr: g.nr, x: g.x, y: g.y, r: f.radius, menge: w('schaden'), held: h, ...mehr });
const beschwoere = (h, f, w, p, mehr = {}) => { h.spiel.melde('ruf', { x: p.x, y: p.y, farbe: f.farbe }); return h.spiel.schatten.hole({ x: p.x, y: p.y, rest: w('dauer') * (1 + h.rudelzeit), held: h, schaden: (w('schaden') + h.schaden * 0.3) * (1 + h.rudel), figur: f.figur, asche: null, folgt: null, flaeche: f.flaeche ?? 0, warte: 0, winkel: 0, ziel: null, ...mehr }); };
const ringsum = (h, q, r = 0.9) => ({ x: h.x + Math.cos(q * 2.4) * r, y: h.y + Math.sin(q * 2.4) * r });
/** Läufer auf einer Bahn: Ruriks Herde und Halvars Reiter. */
const eber = (h, f, w, bahn, q, breit = 0.26) => rufe(h, 'herde', bahn[0].x, bahn[0].y, { figur: 'eber', rest: 14, schaden: (w('schaden') + h.schaden * 0.4) * (1 + h.rudel), bahn, i: 1, wartet: q * 0.22, seit: ((q % 3) - 1) * breit, schon: new Set(), felder: f.felder, betaeubt: f.betaeubt });
const reiter = (h, f, w, bahn, q) => rufe(h, 'geisterreiter', bahn[0].x, bahn[0].y, { figur: 'geisterross', rest: 60, schaden: (w('schaden') + h.schaden * 0.5) * (1 + h.rudel), bahn, i: 1, wartet: q * 0.35, seit: ((q % 3) - 1) * 0.26, schon: new Set(), tempo: 8, farbe: f.farbe });
/** Ein Wegstück, das beim Gegner beginnt und ihm entgegenläuft: `vor` Felder näher am Ausgang, `lang` Felder weit. */
function entgegen(weg, g, vor, lang) { let i = 0, d = Infinity; weg.forEach((p, k) => { const q = weit(p, g); if (q < d - 1e-6) { d = q; i = k; } }); const ab = Math.min(weg.length, i + vor + 1); return weg.slice(Math.max(0, ab - lang), ab).reverse(); }
const wegVon = (s, g) => allewege(s).map((l) => ({ l, d: Math.min(...l.map((p) => weit(p, g))) })).sort((a, b) => a.d - b.d)[0].l;
/** Zwei Rotten: je Zugang eine, bei einem Zugang nacheinander. */
function zweimal(h, zahl, pause, bahnen, schicke) {
  const los = (bahn, n) => { for (let q = 0; q < n; q++) schicke(bahn, q); }, halb = Math.ceil(zahl / 2); if (bahnen.length > 1) { los(bahnen[0], halb); los(bahnen[1], zahl - halb); return; }
  los(bahnen[0], halb); nachher(h, pause, () => los(bahnen[0], zahl - halb));
}
function sude(h, f, w, ziele, folge) { const s = h.spiel; for (let q = 0; q < w('anzahl'); q++) { const g = ziele[q % ziele.length], sud = SUD[folge[q % folge.length]]; s.spaeter.push({ um: s.zeit + 0.4 + q * 0.4, ziel: g, nr: g.nr, x: g.x, y: g.y, r: f.radius, menge: w('schaden'), held: h, bild: 'kunst', form: 'flasche', farbe: sud.farbe, still: true, nach: (z) => sud.tue(s, z, h, w('jeSekunde')) }); } }
const mische = (h, l) => { const m = [...l]; for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(h.spiel.zufall() * (i + 1)) % (i + 1); [m[i], m[j]] = [m[j], m[i]]; } return m; };

export const ERSATZ = {
  ...ERSATZ3,
  // Orlan
  sternennetz(h, f, w, { nah }) { const l = gruppen(h, nah, f.radius, w('anzahl'), f.radius * 1.3); for (let q = 0; q < w('anzahl'); q++) meteor(h, f, w, l[q % l.length], 0.5 + q * 0.3); },
  himmelsnagel(h, f, w, { nah }) { const g = nah.reduce((a, b) => (b.lp > a.lp ? b : a)); for (let q = 0; q < w('anzahl'); q++) meteor(h, f, w, g, 0.5 + q * 0.35, { rand: f.v.rand, sucht: 3 }); },
  // Malvra
  zwillingspakt(h, f, w, { nah }) { const l = gruppen(h, nah, 1.6, 2, 1.8); for (let q = 0; q < 2; q++) beschwoere(h, f, w, l[q] ?? ringsum(h, q)); },
  aschenfuerst(h, f, w, { dicht }) { const g = dicht(f.v.flaeche); beschwoere(h, f, w, { x: g.x, y: g.y }, { fest: true, flaeche: f.v.flaeche }); },
  // Varg
  knochenwache(h, f, w, { nah }) { const vorn = [...nah].sort((a, b) => a.rest - b.rest)[0], p = weit(vorn, h) < 2.5 ? { x: h.x, y: h.y } : { x: vorn.x, y: vorn.y }; for (let q = 0; q < glatt(w('anzahl')); q++) beschwoere(h, f, w, { x: p.x + Math.cos(q * 2.4) * 0.9, y: p.y + Math.sin(q * 2.4) * 0.9 }, { anker: p, wacht: f.v.r, bremst: f.v.bremse }); },
  grabeszug(h, f, w) { const n = w('anzahl'), halb = Math.ceil(n / 2), los = (z) => { for (let q = 0; q < z; q++) beschwoere(h, f, w, ringsum(h, q)); }; los(halb); nachher(h, f.v.pause, () => los(n - halb)); },
  // Rurik
  keil(h, f, w, { nah }) { const boden = nah.filter((g) => !g.daten.flug), z = gruppen(h, boden.length ? boden : nah, 1.6, 1)[0], bahn = entgegen(wegVon(h.spiel, z), z, 3, f.v.lang); melde(h, 'herde', bahn[0], { farbe: f.farbe }); for (let q = 0; q < w('anzahl'); q++) eber(h, f, w, bahn, q * 0.6, 0.1); },
  zweirotten(h, f, w, { nah }) { const v = [...nah].sort((a, b) => a.rest - b.rest)[0], bahnen = allewege(h.spiel).map((l) => entgegen(l, l === wegVon(h.spiel, v) ? v : l[Math.floor(l.length / 2)], 5, 30)); melde(h, 'herde', bahnen[0][0], { farbe: f.farbe }); zweimal(h, w('anzahl'), f.v.pause, bahnen, (bahn, q) => eber(h, f, w, bahn, q)); },
  // Quill
  eisrezept(h, f, w, { nah }) { sude(h, f, w, mische(h, nah), [1, 0, 1, 2, 1]); },
  aetzrezept(h, f, w, { nah }) { sude(h, f, w, [...nah].sort((a, b) => b.wert - b.bruch - (a.wert - a.bruch) || b.lp - a.lp).slice(0, 5), [2, 0, 2]); },
  // Juno
  ehrengarde(h, f, w) {
    const s = h.spiel, da = zielbare(s), ende = wegpunkte(s).at(-1), l = kehren(s).map((p) => ({ p, n: da.filter((g) => weit(g, p) <= 2.6).length })).sort((a, b) => b.n - a.n || weit(a.p, ende) - weit(b.p, ende)), p = l[0]?.p ?? h; melde(h, 'saal', h, { farbe: f.farbe });
    for (let q = 0; q < glatt(w('anzahl')); q++) spiegle(h, { x: p.x + Math.cos(q * 2.1) * 0.6, y: p.y + Math.sin(q * 2.1) * 0.6 }, w('dauer'), w('anteil'), f);
  },
  // Halvar
  gegenritt(h, f, w) { const s = h.spiel, v = zielbare(s).sort((a, b) => a.rest - b.rest)[0], bahn = entgegen(wegVon(s, v), v, 4, f.v.lang); melde(h, 'herde', bahn[0], { farbe: f.farbe }); for (let q = 0; q < w('anzahl'); q++) reiter(h, f, w, bahn, q); },
  grenzpatrouille(h, f, w) { const bahnen = allewege(h.spiel).map((l) => l.reverse()); melde(h, 'herde', bahnen[0][0], { farbe: f.farbe }); zweimal(h, w('anzahl'), f.v.pause, bahnen, (bahn, q) => reiter(h, f, w, bahn, q)); },
  // Mirelle
  solostueck(h, f, w, { nah, dicht }) { const { x, y } = dicht(f.radius); melde(h, 'theater', { x, y }, { r: f.radius, farbe: f.farbe }); const l = h.kette.umkreis(x, y, f.radius).filter((g) => !boss(g)).sort((a, b) => b.lp - a.lp); for (const g of (l.length ? l : nah).slice(0, glatt(w('anzahl')))) fuehre(h, g, f, w); },
  ensemble(h, f, w, { nah }) { const zahl = w('anzahl'), l = gruppen(h, nah, f.radius, 2, f.radius), schon = new Set(); l.forEach((p, i) => { melde(h, 'theater', { x: p.x, y: p.y }, { r: f.radius, farbe: f.farbe }); const frei = i + 1 < l.length ? Math.ceil(zahl / 2) : zahl - schon.size; for (const g of h.kette.umkreis(p.x, p.y, f.radius).filter((q) => !schon.has(q.nr)).sort((a, b) => boss(b) - boss(a) || b.lp - a.lp).slice(0, frei)) { schon.add(g.nr); fuehre(h, g, f, w); } }); },
};

/** Setzt den Zustand der Variante. Pläne von einem Echo bleiben erhalten. */
const verwandle = (h, f, mehr = {}) => { h.verwandelt = { art: f.variante, v: f.v, farbe: f.farbe, uhr: 0, n: 0, plan: h.verwandelt?.plan, ...mehr }; };
const START = {
  ...START3,
  // Bjarn
  torhueter(h, f) { const s = h.spiel; s.melde('stampf', { x: h.x, y: h.y, r: f.v.r }); for (const g of s.umkreis(h.x, h.y, f.v.r)) if (!g.daten.flug && !g.daten.immun) s.betaeube(g, f.v.dauer); },
  brecher: (h, f) => verwandle(h, f),
  falkenjagd: (h, f) => { verwandle(h, f, { flieger: true }); h.ziel = null; }, ruhigehand: (h, f) => verwandle(h, f, { nr: null }),
  // Edda gibt die Hälfte ihrer Unverwundbarkeit ab. Allein bekommt sie sie später zurück.
  schutzeid(h, f, w) { const s = h.spiel, d = w('schutz'), q = s.helden.find((p) => p !== h && p.lebt); if (q) { q.schutzBis = Math.max(q.schutzBis, s.zeit + d); s.melde('talent', { form: 'schild', x: q.x, y: q.y, farbe: f.farbe }); } else nachher(h, f.v.pause, () => { h.schutzBis = Math.max(h.schutzBis, s.zeit + d); s.melde('talent', { form: 'schild', x: h.x, y: h.y, farbe: f.farbe }); }); },
  sonnenlanze: (h, f) => verwandle(h, f),
  // Vex
  gassenbrand: (h, f, w) => verwandle(h, f, { bis: h.spiel.zeit + w('dauer'), schaden: w('schaden') * f.v.spur }),
  duellkreis(h, f) { const z = h.spiel.zonen.at(-1), { zahl, mehr, rest } = f.v; z.jeZiel = (g, alle) => { if (alle._um !== h.spiel.zeit) { alle._um = h.spiel.zeit; alle._vorn = new Set([...alle].sort((a, b) => boss(b) - boss(a) || !!b.elite - !!a.elite || b.lp - a.lp).slice(0, zahl)); } return alle._vorn.has(g) ? 1 + mehr : rest; }; },
  // Liora
  morgenlicht(h, f) { for (const q of h.spiel.helden) if (q.lebt) { q.talent.schirme(f.v.schutz, f.v.dauer, 'morgenlicht'); h.spiel.melde('talent', { form: 'schild', x: q.x, y: q.y, farbe: f.farbe }); } },
  lichtgericht(h, f, w) { nachher(h, f.v.pause, () => { h.spiel.melde('wunder', { x: h.x, y: h.y, r: f.reichweite, leben: 0 }); for (const g of zielbare(h.spiel).filter((q) => weit(q, h) <= f.reichweite)) h.kette.abgeleitet(g, w('schaden') * f.v.anteil); }); },
  wechselruf(h, f) { const r = h.rausch; r.rest /= 2; verwandle(h, f, { zweite: { ...r }, wartet: f.v.pause }); },
  // Fenn
  wurzelbaer: (h, f) => verwandle(h, f),
  sturmbaer(h, f, w, { nah, dicht }) {
    const s = h.spiel, l = zielbare(s).filter((g) => !g.daten.flug && weit(g, h) <= f.v.weit); if (!l.length) return; const z = gruppen(h, l, 1.4, 1)[0], a = winkel(h, z), lang = weit(h, z) + 0.3, reihe = streifen(h, a, lang, 0.9).filter((g) => !g.daten.flug);
    s.melde('sprung', { x: h.x, y: h.y, zx: z.x, zy: z.y, farbe: f.farbe }); h.x = z.x - Math.cos(a) * 0.5; h.y = z.y - Math.sin(a) * 0.5; h.ziel = z; h.holtAus = 0; for (const g of reihe) { h.kette.abgeleitet(g, h.schaden * f.v.wucht, 'held'); if (!g.weg) s.betaeube(g, 0.5); }
  },
  // Brok lässt ein schweres Geschütz stehen
  belagerung(h, f, w) { h.spiel.melde('ruf', { x: h.x, y: h.y, farbe: f.farbe }); const p = ringsum(h, 1); rufe(h, 'geschuetz', p.x, p.y, { figur: 'geschuetz', rest: w('dauer') * (1 + h.rudelzeit), schaden: h.schaden * f.v.anteil * (1 + h.rudel), weite: f.v.weite, takt: f.v.takt, farbe: f.farbe, schwer: true }); },
  werkstatt: (h, f) => verwandle(h, f),
  // Melia
  zugabe(h, f, w) { const s = h.spiel, d = w('dauer'); nachher(h, d + f.v.pause, () => { melde(h, 'tanz', h, { r: f.reichweite, farbe: f.farbe }); for (const g of zielbare(s).filter((q) => weit(q, h) <= f.reichweite)) { s.betaeube(g, d); g.tanzBis = s.zeit + d * (boss(g) ? 0.5 : 1); } }); },
  marschlied(h, f) { const l = tuerme(h, 99).sort((a, b) => weit(a, h) - weit(b, h)).slice(0, f.v.zahl); h.talent.tuerme.set('marschlied', { tuerme: new Set(l), art: 'tempo', wert: f.v.tempo, bis: h.spiel.zeit + f.nachklang }); for (const t of l) h.spiel.melde('talent', { form: 'turm', x: t.x, y: t.y, farbe: f.farbe }); },
  // Kara
  flammenflug: (h, f) => verwandle(h, f), himmelswache: (h, f) => { verwandle(h, f, { flieger: true }); h.ziel = null; },
  // Juno
  wanderbilder(h, f, w) { nachher(h, w('dauer') / 2, () => { const l = bilder(h), orte = gutePlaetze(h, l.length); l.forEach((b, i) => { const p = orte[i]; if (!p) return; h.spiel.melde('ruf', { x: p.x, y: p.y, farbe: f.farbe }); Object.assign(b, { x: p.x, y: p.y, anker: { x: p.x, y: p.y } }); }); }); },
};
export const starte = (h, f, w, mehr) => START[f.variante]?.(h, f, w, mehr);
/** Alle Kennungen, für die Prüfung der Daten. Der Rest steht als Wert in den Künsten selbst (Ishan, Ilka, Hilda) oder nur in den Daten (Torka und die acht Helden aus 1.24.0). */
export const VARIANTEN = new Set([...Object.keys(ERSATZ), ...Object.keys(START), ...NURWERTE3, 'trommelkreis', 'punktstoss', 'windrad', 'endschuss', 'sperrfeuer', 'bollwerk', 'kettenwerk', 'sperrlinien', 'frischemarken', 'kanon', 'weitestille', 'jagdwind', 'breitebruecke', 'zweitueren', 'glutbett', 'springflut', 'stilleswasser', 'zweitesalve', 'alleanswerk', 'rundbruch', 'geteiltelast', 'polarstern', 'weiterhimmel',
  // Volka, Aric, Runa, Gorm, Asla und Pira: Hier ändern nur die Werte der Fähigkeit etwas, siehe nachwirkung() in kuenste9.js.
  'leererhimmel', 'stahlgewitter', 'grenzpfaehle', 'schlucht', 'steilhang', 'gluehenderspalt', 'weitekreise', 'volleslast', 'dauerlauf', 'breiterhang', 'gipfelsturz', 'geroellfeld', 'langerzorn', 'einewucht', 'imsturm', 'trommelfeuer', 'dickerboeller', 'funkenregen']);

const TAKT = {
  ...TAKT3,
  sonnenlanze(h, q) { const l = zielbare(h.spiel).filter((g) => weit(g, h) <= q.v.lang); if (!l.length) return 0.3; const a = l.map((g) => winkel(h, g)).map((a) => ({ a, n: streifen(h, a, q.v.lang, 0.7).length })).sort((x, y) => y.n - x.n)[0].a; melde(h, 'chi', h, { zx: h.x + Math.cos(a) * q.v.lang, zy: h.y + Math.sin(a) * q.v.lang, farbe: q.farbe }); for (const g of streifen(h, a, q.v.lang, 0.7)) h.kette.abgeleitet(g, h.schaden * q.v.anteil); return q.v.alle; },
  gassenbrand(h, q) { const s = h.spiel; if (q.bis <= s.zeit) { q.aus = true; return 1; } const p = q.ort; if (p && weit(p, h) < 0.5) return 0.15; q.ort = { x: h.x, y: h.y }; s.zonen.push({ x: h.x, y: h.y, r: 0.8, rest: q.v.brennt, uhr: 0.25, schaden: q.schaden, farbe: '#ff7a2e', spur: true, feuer: true, held: h }); return 0.15; },
  wurzelbaer(h, q) { const s = h.spiel, l = s.umkreis(h.x, h.y, q.v.r).filter((g) => !g.daten.flug && s.zielbar(g)); if (!l.length) return 0.3; s.melde('wurzeln', { x: h.x, y: h.y, r: q.v.r }); for (const g of l) if (!g.daten.immun) s.betaeube(g, q.v.dauer); return q.v.alle; },
  werkstatt(h, q) { const l = tuerme(h, q.v.r).sort((a, b) => weit(a, h) - weit(b, h)).slice(0, q.v.zahl); if (!l.length) return 0.5; h.talent.tuerme.set('werkstatt', { tuerme: new Set(l), art: 'tempo', wert: q.v.tempo, bis: h.spiel.zeit + q.v.dauer }); for (const t of l) h.spiel.melde('talent', { form: 'turm', x: t.x, y: t.y, farbe: q.farbe }); return q.v.alle; },
};
/** Läuft in jedem Takt des Helden, solange eine Variante anhält oder etwas aussteht. */
export function variantTakt(h, dt) {
  const q = h.verwandelt, s = h.spiel; if (s.zustand !== 'welle') { h.verwandelt = null; return; } if (q.plan?.length) { const jetzt = q.plan.filter((p) => p.um <= s.zeit); q.plan = q.plan.filter((p) => p.um > s.zeit); for (const p of jetzt) p.tu(); }
  if (q.art === 'wechselruf') { if (q.zweite && !h.rausch && (q.wartet -= dt) <= 0) { h.rausch = q.zweite; q.zweite = null; h.rechne(); s.melde('rausch', { x: h.x, y: h.y, farbe: q.farbe }); } } else if (TAKT[q.art] && (q.uhr -= dt) <= 0) q.uhr = TAKT[q.art](h, q);
  const lebt = q.art === 'nachher' ? false : q.lang ? !q.aus && q.bis > s.zeit : q.art === 'gassenbrand' ? !q.aus : q.art === 'wechselruf' ? !!(q.zweite || h.rausch) : !!h.rausch; if (!lebt && h.verwandelt === q) { ENDE3[q.art]?.(h, q); if (q.plan?.length) h.verwandelt = { art: 'nachher', plan: q.plan }; else h.verwandelt = null; }
}
/** Vor jedem echten Grundangriff. */
export function schlagVariante(h, g) {
  const q = h.verwandelt, s = h.spiel; if (!h.rausch) return; SCHLAG3[q.art]?.(h, g, q);
  if (q.art === 'brecher' && ++q.n % q.v.jeder === 0) { const a = winkel(h, g), l = streifen(h, a, q.v.lang, 0.75).filter((z) => z !== g && !z.daten.flug).sort((x, y) => weit(x, h) - weit(y, h)).slice(0, q.v.zahl); melde(h, 'chi', h, { zx: h.x + Math.cos(a) * q.v.lang, zy: h.y + Math.sin(a) * q.v.lang, farbe: '#ffb86a' }); for (const z of l) h.kette.abgeleitet(z, h.hieb * q.v.anteil, 'held'); }
  if (q.art === 'ruhigehand') { if (q.nr === g.nr) q.n = Math.min(q.v.max, q.n + 1); else { q.nr = g.nr; q.n = 0; } }
  if (q.art === 'flammenflug' && !(q.wieder > s.zeit)) { q.wieder = s.zeit + q.v.pause; const a = winkel(h, g), zx = h.x + Math.cos(a) * q.v.lang, zy = h.y + Math.sin(a) * q.v.lang; melde(h, 'kegel', h, { winkel: a, breit: 0.16, r: q.v.lang, farbe: q.farbe }); for (let i = 1; i <= 3; i++) s.zonen.push({ x: h.x + (zx - h.x) * i / 3, y: h.y + (zy - h.y) * i / 3, r: 0.55, rest: q.v.brennt, uhr: 0.1, schaden: h.schaden * q.v.anteil, farbe: '#ff7a2e', spur: true, feuer: true, held: h }); }
}
/** Syras zweiter Pfeil sucht ein zweites Luftziel. */
export function wurfVariante(h, g, wirf) { const q = h.verwandelt; if (q.art !== 'falkenjagd' || !h.rausch || !g.daten.flug) return; const z = h.spiel.gegner.aktiv.find((n) => n !== g && n.daten.flug && h.spiel.zielbar(n) && h.inReichweite(n, 0.6)); if (z) wirf(z, q.v.anteil, false); }
/** Zuschlag der Variante auf einen Treffer. */
export function hebeHervor(h, g, echt) { const q = h.verwandelt; if (!q || !h.rausch) return 0; if (q.art === 'ruhigehand') return echt && q.nr === g.nr ? q.n * q.v.je : 0; if (q.art === 'himmelswache') return g.daten.flug ? q.v.luft : -q.v.boden; return 0; }
