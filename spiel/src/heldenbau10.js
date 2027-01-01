// Die zwanzig Heldenbauten der Grenzlande (1.40.0). Gleiche Form wie WIRKT in heldenbau.js. Ohne Grafik.
import { beleuchte, direkt10, geladen, gezeichnet, leuchtet, neuePlatte, pole, schilde, verglast, verwundbarster, zeichne10 } from './kuenste10.js';
import { bahnpunkte } from './kunstziel.js';

const ort = (g) => ({ x: g.x, y: g.y, daten: g.daten }), weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), teil = (g) => g.lp / g.maxLp, frei = (b) => b.pause <= b.spiel.zeit, luft = (g) => !!g.daten.flug;
const nahAusgang = (l) => l.sort((x, y) => x.rest - y.rest);
/** Trifft eine Liste und zeigt es. Liefert false, wenn niemand da ist. */
function alle(b, l, form, extra) { if (!l.length) return false; const p = l.map(ort); for (const g of l) b.triff(g, b.w('schaden')); b.zeige(form, p, extra); return true; }
const einen = (b, g, form = 'strahl', extra = {}) => alle(b, g ? [g] : [], form, extra);
/** Ein Stich, der als direkter Turmtreffer zählt: Er löst Zeichen aus und lädt Hüllen. */
function stich(b, g, form = 'strahl', extra = {}) { if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); if (!g.weg) direkt10(b.spiel, g, null, b.turm); b.zeige(form, [p], extra); return true; }
const guss = (b, q, form) => { if (!q || !schilde(b.spiel, q, b.w('schild'), b.w('haelt'), b.turm.daten.farbe)) return false; b.zeige(form, [q], { schild: true }); return true; };
const nachladen = (art, tu, sek) => ({ faehigkeit(b, { f }) { if (f.art === art && (!sek || frei(b)) && tu(b, 'bund') && sek) b.darf(sek); } });

const wachs = (b, form = 'impuls') => guss(b, verwundbarster(b.spiel, b.turm, b.r), form), fliegen = (b, form = 'wurf', n = b.w('stiche')) => alle(b, nahAusgang(b.ziele()).slice(0, n), form);
const bohre = (b, form = 'impuls') => alle(b, nahAusgang(b.ziele()).slice(0, b.w('ziele')), form, { wucht: true });
const ofen = (b, form = 'flaeche') => { const g = b.dicht(b.w('radius')); if (!g) return false; b.platze(g, 1, form); return true; };
const haspel = (b, form = 'strahl', g = null) => { const l = b.ziele(); return einen(b, g ?? b.vorderster(l.some(luft) ? l.filter(luft) : l), form); }, boe = (b, form = 'impuls') => alle(b, nahAusgang(b.ziele().filter(luft)).slice(0, b.w('ziele')), form);
/** Die Kappe wächst dort, wo die dichteste Gruppe beim Platzen steht. */
const beet = (b, form = 'warnung') => { const g = b.dicht(b.w('radius')); if (!g) return false; const p = bahnpunkte(b.spiel, g, b.w('reift')).at(-1), e = { x: p.x, y: p.y, r: b.w('radius'), um: b.spiel.zeit + b.w('reift') }; b.spaeter.push(e); b.zeige(form, [e], { r: e.r, dauer: b.w('reift'), warnung: true }); return true; };
const mast = (art) => { const lade = (b, form = 'strahl') => { const s = b.spiel, l = b.ziele(), ohne = l.filter((g) => !geladen(s, g)), g = b.vorderster(ohne.length ? ohne : l); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); pole(s, g, art, b.w('haelt')); b.zeige(form, [p], { wucht: true }); return true; }; return { takt: (b) => lade(b), bei: nachladen('kurzschluss', lade) }; };
const pruefe = (b, form = 'strahl') => einen(b, b.ziele().sort((x, y) => teil(y) - teil(x) || x.rest - y.rest)[0], form), zahle = (b, form = 'wurf') => einen(b, b.ziele().sort((x, y) => teil(x) - teil(y) || x.rest - y.rest)[0], form);
const horn = (b, form = 'impuls') => alle(b, nahAusgang(b.ziele().filter((g) => leuchtet(b.spiel, g))).slice(0, b.w('ziele')), form);

export const BAU10 = {
  wachshaus: { takt: (b) => wachs(b), bei: { heldwirkung(b, { e }) { if (e.art === 'wachsdecke') wachs(b, 'bund'); }, faehigkeit(b, { f }) { if (f.art === 'honigernte') wachs(b, 'bund'); } } },
  flugloch: { takt: (b) => fliegen(b), bei: { heldwirkung(b, { e }) { if (e.art === 'sammelflug') fliegen(b, 'bund', 1); } } },
  bohrturm: { takt: (b) => bohre(b), bei: { heldwirkung(b, { e }) { if (e.art === 'reise') bohre(b, 'bund'); } } },
  grubenlampe: { takt(b) { const g = b.staerkster(); if (!g) return false; (g.gl ??= {}).lampe = { bis: b.spiel.zeit + b.w('haelt'), mehr: b.w('mehr'), mit: b.heldNah }; b.zeige(b.heldNah ? 'bund' : 'strahl', [ort(g)], { licht: true }); } },
  tuschefass: { takt(b) { const s = b.spiel, l = b.ziele(), g = b.vorderster(l.filter((q) => !gezeichnet(s, q))) ?? b.vorderster(l); if (!g) return false; zeichne10(s, g, { h: null, bau: b.turm, menge: b.w('schaden'), dauer: b.w('haelt') }); b.zeige('wurf', [ort(g)]); } },
  papierkranich: { takt(b) { const l = b.ziele(), z = l.filter((g) => gezeichnet(b.spiel, g)), g = b.vorderster(z.length ? z : l); if (!g) return false; stich(b, g, z.length ? 'bund' : 'wurf'); } },
  tonofen: { takt: (b) => ofen(b), bei: { heldwirkung(b, { e }) { if (e.art === 'platte' && frei(b) && ofen(b, 'bund')) b.darf(3); } } },
  ziegelpresse: { takt(b) { const s = b.spiel, q = s.helden.filter((h) => h.lebt && b.nah(h)).sort((x, y) => weit(x, b.turm) - weit(y, b.turm))[0]; if (!guss(b, q, 'impuls')) return false; if (b.heldNah && neuePlatte(s.haupt)) b.zeige('bund', [s.haupt], { schild: true }); } },
  haspel: { takt: (b) => haspel(b), bei: { heldwirkung(b, { ziel }) { if (ziel?.gekreuzt && b.gueltig(ziel.gekreuzt) && b.nah(ziel.gekreuzt, b.r + 1) && b.darf(1)) haspel(b, 'bund', ziel.gekreuzt); } } },
  windspule: { takt: (b) => boe(b), bei: nachladen('sturzdrache', boe) },
  sporenbeet: { immer(b) { if (!b.spaeter.length) return; const l = b.spaeter; b.spaeter = l.filter((e) => e.um > b.spiel.zeit); for (const e of l) if (e.um <= b.spiel.zeit) b.platze(e, 1, 'flaeche', e.r); }, takt: (b) => beet(b), bei: { heldwirkung(b, { e }) { if (e.art === 'kappe' && frei(b) && beet(b, 'bund')) b.darf(4); } } },
  gluehwurmglas: { takt(b) { const l = b.ziele(), f = nahAusgang(l.filter(luft)), z = b.heldNah ? [...f, ...nahAusgang(l.filter((g) => !luft(g)))] : f; return alle(b, z.slice(0, b.w('ziele')), b.heldNah && !f.length ? 'bund' : 'strahl', { licht: true }); } },
  plusmast: mast(1), minusmast: mast(-1),
  glasnadel: { takt(b) { const l = b.ziele(), z = l.filter((g) => verglast(b.spiel, g)), g = b.vorderster(z.length ? z : l); if (!g) return false; stich(b, g, z.length ? 'bund' : 'strahl'); } },
  perlenofen: { takt: (b) => ofen(b), bei: { heldwirkung(b, { e, ziel }) { if (e.art === 'huelle' && b.nah(ziel, b.r + 1) && frei(b) && ofen(b, 'bund')) b.darf(4); } } },
  pruefstein: { takt: (b) => pruefe(b), bei: nachladen('gegengewicht', pruefe) },
  waagstube: { takt: (b) => zahle(b), bei: nachladen('wechselgeld', zahle) },
  linsenhaus: { takt(b) { const s = b.spiel, l = b.ziele(), g = b.vorderster(l.filter((q) => !leuchtet(s, q))) ?? b.vorderster(l); if (!g) return false; const p = ort(g); b.triff(g, b.w('schaden')); beleuchte(s, g, b.w('leuchtet')); b.zeige(b.heldNah ? 'bund' : 'strahl', [p], { licht: true }); } },
  signalhorn: { takt: (b) => horn(b), bei: nachladen('seenotzeichen', horn) },
};
