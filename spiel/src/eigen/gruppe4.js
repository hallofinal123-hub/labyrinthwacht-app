// Eigenheiten: Torka (Glut, Wind, Stein), Malvra (Seelen), Fenn (Der Wald wächst), Varg (Die Gefallenen warten), Brok (Schrott), Ishan (Die Form).
import { boden, boss, gross, weit } from '../eigenheit.js';
const schluessel = (t) => `${t.kx},${t.ky}`, staerkster = (e, p, r) => e.tuerme(p, r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0];

// ---------- Torka ----------
const GEIST = [['glut', '#ff8a3a'], ['wind', '#9ae8c0'], ['stein', '#c8b89a']];
const geister = (e) => e.von('geist');
const schamane = {
  stand: (e) => [(e.z.geist ?? 0) % 3, 3, GEIST[(e.z.geist ?? 0) % 3][1]],
  zauber(e, i, g) {
    if (i === 0) { const z = e.s.zonen.find((q) => q.held === e.h && q.figur === 'totem' && !q.eig) ?? (g && { x: g.x, y: g.y }); if (z) { if (z.r) z.eig = true; this.setze(e, { x: z.x + 0.35, y: z.y + 0.35 }); } }
    const a = e.k.gluthauch; if (i === 4 && a) for (const d of geister(e)) { e.war('gluthauch'); e.knall(d, 2, a.a, { stark: 2, farbe: '#ff8a3a' }); }
  },
  setze(e, p) {
    const n = (e.z.geist ?? 0) % 3, [name, farbe] = GEIST[n], { stolpergeist: a, trommelwirbel: b, totempfahl: c } = e.k; e.z.geist = (e.z.geist ?? 0) + 1; const d = e.lege('geist', p, { max: 4, dauer: 999, geht: e.zeit + e.w.d, form: 'totem', farbe, kind: n, ring: 0.8 }); e.wort(d, name[0].toUpperCase() + name.slice(1), farbe);
    if (a) { e.war('stolpergeist'); e.ring(d, a.r, farbe); for (const g of e.nah(d, a.r)) if (boden(g)) e.halte(g, boss(g) ? a.d / 3 : a.d); } if (b) { let m = 0; for (const t of e.schuetzen(d, 5)) if (m < b.z && e.schuss(t, b.a)) m++; if (m) e.war('trommelwirbel'); }
    if (c) { const l = [0, 1, 2].map((k) => geister(e).find((q) => q.kind === k)); if (l.every(Boolean)) { e.war('totempfahl'); for (const q of l) if (q !== d) e.nimm(q); d.pfahl = true; d.gross = 2.1; d.ring = e.w.r * 1.6; d.geht = e.zeit + c.d; e.wort(d, 'Totempfahl!', '#ffd24a'); e.ring(d, 3, '#ffd24a'); } }
  },
  takt(e) {
    const w = e.w, { geisterzorn: a, steinatem: b, aufwind_: c, geistimturm: f, geistermale: m } = e.k, kann = (d, k) => d.pfahl || d.kind === k, weite = (d) => e.w.r * (d.pfahl ? 2 : 1), mal = (d) => (d.pfahl ? 2 : 1);
    for (const d of geister(e)) if (d.geht <= e.zeit) { e.nimm(d); if (f) { const t = e.tuerme(d, 5, 1)[0], k = (e.z.imturm ??= {}); if (t && (k[schluessel(t)] ?? 0) < f.m) { k[schluessel(t)] = (k[schluessel(t)] ?? 0) + 1; e.war('geistimturm'); e.strahl(d, t, d.farbe); } } }
    const l = geister(e), tick = e.pause('glut', 0.5); for (const d of l) {
      if (tick && kann(d, 0)) for (const g of e.nah(d, weite(d))) e.weh(g, w.a * 0.5 * mal(d)); if (kann(d, 1)) { const t = e.tuerme(d, weite(d) + 1); e.boost(`wind-${d.pfahl ? 'pfahl' : 'geist'}`, t, 'tempo', w.b * mal(d), 0.4); if (c && t.length) { e.war('aufwind_'); e.boost('aufwind', t, 'weite', c.a * mal(d), 0.4); } }
      if (kann(d, 2)) { for (const h of e.helden(weite(d), d)) e.schirm(h, w.c * mal(d), 0.4, 'stein'); if (b && e.pause('steinatem', b.p)) for (const h of e.helden(Math.max(b.r, weite(d)), d)) if (h.lp < h.maxLp) { e.war('steinatem'); e.heile(h, b.a * mal(d)); } }
      if (m || a) for (const g of e.nah(d, weite(d))) { if (m) g.geistmal = e.zeit + 0.2; if (a && gross(g)) { e.war('geisterzorn'); e.mal(g, a.a + (l.length - 1) * a.b, 0.4); } }
    }
    if (f && e.z.imturm) for (const [o, n] of Object.entries(e.z.imturm)) { const t = e.s.tuerme.find((q) => schluessel(q) === o); if (t) e.boost(`imturm-${o}`, [t], 'schaden', n * f.a, 0.4); }
  },
  schlag(e, g) { const a = e.k.funkentotem; if (a) for (const d of geister(e)) if (weit(d, g) <= e.w.r + 0.5 && !(d.funkt > e.zeit)) { d.funkt = e.zeit + a.p; e.war('funkentotem'); e.strahl(d, g, d.farbe); e.weh(g, a.a); } },
  turm(e, t, g, menge) { const a = e.k.geistermale; if (a && menge > 0 && g.geistmal > e.zeit) { e.war('geistermale'); e.h.kette.abgeleitet(g, menge * a.a); } },
  schutz(e) { const a = e.k.ahnenkreis_, n = a ? geister(e).filter((d) => weit(d, e.h) <= a.r).length : 0; if (n) e.war('ahnenkreis_'); return n ? n * a.a : 0; },
  faengt(e, q) { const a = e.k.geistopfer; if (!a || q !== e.h) return false; const d = geister(e)[0]; if (!d || !e.einmal('geistopfer')) return false; e.nimm(d); e.war('geistopfer'); q.lp = q.maxLp * a.a; e.strahl(d, q, d.farbe); e.ring(q, 1.5, d.farbe); return true; },
};

// ---------- Malvra ----------
const verflucht = (e, g) => g.erbe?.bis > e.zeit && g.erbe.held === e.h, seelen = (e) => e.buch.seelen ?? 0;
const hexer = {
  stand: (e) => [seelen(e), e.w.m, '#b07aff'],
  zauber(e, i, g, l) {
    if (i !== 4) return; const n = seelen(e), { grosseseele: a, rueckzahlung: b, besessen: c } = e.k; if (!n) return; e.buch.seelen = 0; const ziele = l?.length > 1 ? l : g ? e.nah(g, 1.7) : []; if (g) e.wort(g, `${n} Seelen`, '#b07aff');
    for (const q of ziele) if (!q.weg) { if (a && gross(q)) e.war('grosseseele'); e.weh(q, n * e.w.a * (a && gross(q) ? 2 : 1)); } if (b) { e.war('rueckzahlung'); e.heile(e.h, n * b.a); } if (c && n >= c.n) { const t = staerkster(e, e.h, c.r); if (t) { e.war('besessen'); e.wort(t, 'Besessen!', '#b07aff'); e.ring(t, 1, '#b07aff'); e.boost('besessen', [t], 'tempo', c.a, c.d); } }
  },
  tod(e, g) {
    if (!verflucht(e, g)) return; const { seelensplitter: a, seelengeschoss: b, seelenhandel: c } = e.k, n = seelen(e); if (c && e.jeder('handel', c.n) && e.einmal('seelenhandel', c.m)) { e.war('seelenhandel'); e.s.gold += 1; e.wort(g, '+1 Gold', '#ffd24a'); } if (n < e.w.m) { e.buch.seelen = n + 1; e.strahl(g, e.h, '#b07aff', false); }
    if (a) { const q = e.nah(g, 4).find((z) => z !== g); if (q) { e.war('seelensplitter'); e.strahl(g, q, '#b07aff', false); e.weh(q, a.a); } } if (b) { const t = e.schuetzen(g, 6).find((z) => e.schuss(z, b.a)); if (t) { e.war('seelengeschoss'); e.strahl(g, t, '#b07aff', false); } }
  },
  mehr(e, g) { const a = e.k.wispern; return a && g && verflucht(e, g) ? seelen(e) * a.a : 0; },
  fessele(e, g, menge) { const a = e.k.schicksalsfessel; if (!a || !(menge > 0) || !verflucht(e, g)) return; let n = 0; for (const q of e.alle) if (n < a.z && q !== g && verflucht(e, q)) { n++; e.h.kette.abgeleitet(q, menge * a.a); if (n === 1 && e.pause('fesselbild', 0.4)) e.strahl(g, q, '#8a4ac0', false); } if (n) e.war('schicksalsfessel'); },
  schlag(e, g, menge) { if (e.k.wispern && seelen(e) && verflucht(e, g)) e.war('wispern'); this.fessele(e, g, menge); },
  turm(e, t, g, menge) { const a = e.k.wittern; if (a && menge > 0 && verflucht(e, g)) { e.war('wittern'); e.h.kette.abgeleitet(g, menge * a.a); } this.fessele(e, g, menge); },
  takt(e) { const a = e.k.seelengestalt; if (a && e.z.geist > e.zeit && e.pause('geistheilt', 1)) { const n = Math.min(6, e.alle.filter((g) => verflucht(e, g)).length); if (n) e.heile(e.h, n * a.a / a.d); } },
  schutz(e) { const a = e.k.seelenmantel, n = a ? seelen(e) : 0; if (n) e.war('seelenmantel'); return n ? n * a.a : 0; },
  schmerz(e, von, verlust) { const { geteiltesleid: a, seelengestalt: b } = e.k; if (a && verlust > 0) { const l = e.nah(e.h, 5).filter((g) => verflucht(e, g)).slice(0, a.z); if (l.length) e.war('geteiltesleid'); for (const g of l) { e.strahl(e.h, g, '#8a4ac0', false); e.h.kette.abgeleitet(g, verlust * a.f); } } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('seelengestalt')) { e.war('seelengestalt'); e.z.geist = e.zeit + b.d; e.h.schutzBis = Math.max(e.h.schutzBis ?? 0, e.zeit + b.d); e.wort(e.h, 'Seelengestalt', '#b07aff'); e.lege('seele', e.h, { max: 1, dauer: b.d, form: 'seele', gross: 1.6, ring: 1, farbe: '#b07aff' }); } },
};

// ---------- Fenn ----------
const baeume = (e) => e.von('baum'), platzfuer = (e) => e.w.n + (e.k.setzlinge?.n ?? 0);
const druide = {
  bleibt: ['baum'], stand: (e) => [Math.min(platzfuer(e), e.buch.baeume?.length ?? 0), platzfuer(e), '#7ac04a'],
  geladen(e) { this.pflanze(e); },
  pflanze(e) { for (const d of baeume(e)) e.nimm(d); for (const [x, y] of e.buch.baeume ?? []) e.lege('baum', { x, y }, { max: 14, form: 'baum', ring: 0.55, hell: 0.3, farbe: '#7ac04a' }); },
  welle(e) {
    const l = (e.buch.baeume ??= []), { setzlinge: a, fruechte: b, uralterbaum: c } = e.k; for (let i = 0; i < (a ? 2 : 1); i++) { const w = l.length * 2.4, r = 0.75 + (l.length % 3) * 0.4; if (l.length < platzfuer(e)) { l.push([Math.round((e.h.x + Math.cos(w) * r) * 100) / 100, Math.round((e.h.y + Math.sin(w) * r) * 100) / 100]); if (i) e.war('setzlinge'); } } this.pflanze(e);
    if (b && l.length >= b.n) { const n = Math.floor(l.length / b.n); e.war('fruechte'); e.s.gold += n; e.wort(e.h, `+${n} Gold`, '#ffd24a'); } if (c && l.length >= c.n) { const d = baeume(e).sort((x, y) => weit(x, e.h) - weit(y, e.h))[0]; e.nimm(d); e.war('uralterbaum'); e.wort(d, 'Er erwacht', '#7ac04a'); e.z.alter = e.rufe('treant', d, 999, c.a, { gross: 1.5 }); }
  },
  takt(e) {
    const l = baeume(e), w = e.w, { dornenrinde: a, geflecht: b, harzgeruch: c, waldquell: d, waldrand: f, baumhaus: h } = e.k; if (!l.length) return;
    for (const o of l) { if ((o.haut ?? 0) <= e.zeit) { const z = e.nah(o, w.r).slice(0, a?.z ?? 1); if (z.length) { o.haut = e.zeit + w.p; if (a) e.war('dornenrinde'); for (const g of z) { e.strahl(o, g, '#7ac04a', false); if (c && gross(g)) { e.war('harzgeruch'); e.brich(g, c.n * l.length, c.d); } e.weh(g, w.a * (1 + (a?.a ?? 0)), 'held'); } } } }
    if (b) for (const g of e.alle) if (boden(g)) { const n = l.filter((o) => weit(o, g) <= 1.6).length; if (n) { e.war('geflecht'); e.bremse(g, b.a * Math.min(2, n), 0.4); } } if (d) for (const q of e.helden()) if (q.lp < q.maxLp && l.some((o) => weit(o, q) <= d.r)) { e.war('waldquell'); q.lp = Math.min(q.maxLp, q.lp + q.maxLp * d.a * 0.1); }
    const t = f || h ? e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held).map((t) => [t, l.filter((o) => weit(o, t) <= 1.6).length]).filter(([, n]) => n) : []; if (f && t.length) { e.war('waldrand'); e.boost('waldrand1', t.filter(([, n]) => n === 1).map(([q]) => q), 'schaden', f.a, 0.4); e.boost('waldrand2', t.filter(([, n]) => n > 1).map(([q]) => q), 'schaden', f.a * 1.5, 0.4); }
    if (h && t.length) { const [q, n] = t.reduce((x, y) => (y[1] > x[1] ? y : x)), m = Math.min(h.m, n); e.war('baumhaus'); e.boost('baumhaus-w', [q], 'weite', h.a * m, 0.4); e.boost('baumhaus-t', [q], 'tempo', h.b * m, 0.4); }
  },
  schutz(e) { const a = e.k.laubdach, n = a ? baeume(e).filter((o) => weit(o, e.h) <= a.r).length : 0; if (n) e.war('laubdach'); return n ? Math.min(a.m, n * a.a) : 0; },
  schmerz(e, von) {
    const { umklammert: a, baumgang: b } = e.k, l = baeume(e); if (a && von && !boss(von) && l.some((o) => weit(o, e.h) <= 2) && e.pause('umklammert', a.p)) { e.war('umklammert'); e.halte(von, a.d); e.ring(von, 0.6, '#7ac04a'); }
    if (b && e.h.lp < e.h.maxLp * b.u && l.length && e.einmal('baumgang')) { const d = l.reduce((x, y) => (weit(y, e.h) > weit(x, e.h) ? y : x)), h = e.h; e.war('baumgang'); for (const g of e.nah(h, 2)) if (boden(g)) e.halte(g, boss(g) ? 0.5 : 1.5); e.strahl(h, d, '#7ac04a'); h.x = d.x; h.y = d.y; h.weg = []; h.ziel = null; e.heile(h, b.a); e.wort(h, 'Baumgang', '#7ac04a'); }
  },
};

// ---------- Varg ----------
const tote = (e) => e.von('toter');
const todesritter = {
  stand: (e) => [tote(e).length, e.w.m, '#8ad0e0'], bleibt: [],
  tod(e, g) {
    const { hauptmann: a } = e.k; if (g.daten.ding || weit(g, e.h) > e.w.r) return; if (a && (gross(g) || e.jeder('hauptmann', a.n)) && !e.s.schatten.aktiv.some((q) => q.held === e.h && q.haupt && !q.weg)) { e.war('hauptmann'); e.wort(g, 'Dient mir', '#8ad0e0'); e.rufe('ritter', g, 999, a.a, { haupt: true, gross: 1.35 }); return; }
    if (e.k.massengrab && e.jeder('chor', e.k.massengrab.n)) e.z.chor = true; e.lege('toter', g, { max: e.w.m, dauer: 999, form: 'knochen', hand: e.k.fuenffinger?.n ?? 1, hat: new Set(), ab: e.zeit + 0.4, ring: 0.4, hell: 0.3, farbe: '#8ad0e0' });
  },
  takt(e) {
    const w = e.w, { zerbersten: a, umklammerung: b, festmahl: c, fuenffinger: f, grabstein: m } = e.k; for (const q of e.s.schatten.aktiv) if (q.held === e.h && !q.erweckt_) { q.erweckt_ = true; q.schaden *= 1 + tote(e).length * w.b; } for (const d of tote(e)) if (d.ab <= e.zeit) { const g = e.s.umkreis(d.x, d.y, 0.55).find((q) => !q.daten.ding && !q.weg && !d.hat.has(q.nr)); if (!g) continue; d.hat.add(g.nr); if (f) e.war('fuenffinger'); e.ring(d, 0.5, '#8ad0e0'); if (m) g.grab = { nr: g.nr, bis: e.zeit + m.d }; if (b && !boss(g)) { e.war('umklammerung'); e.halte(g, b.d); } else e.bremse(g, 0.5, w.d); e.weh(g, w.a); if (--d.hand <= 0) { e.nimm(d); if (a) { e.war('zerbersten'); e.knall(d, a.r, a.a, { farbe: '#8ad0e0' }); } } }
    if (c && e.h.lp < e.h.maxLp * c.u && tote(e).length && e.pause('festmahl', c.p)) { const d = tote(e).sort((x, y) => weit(x, e.h) - weit(y, e.h))[0]; e.nimm(d); e.war('festmahl'); e.strahl(d, e.h, '#8ad0e0', false); e.heile(e.h, c.a); }
  },
  zauber(e, i, g) { const a = e.k.knochensplitter; if (i !== 0 || !a || !g || g.weg) return; const l = tote(e); if (l.length) e.war('knochensplitter'); for (const d of l) { e.strahl(d, g, '#e8e0cc', false); e.weh(g, a.a * (gross(g) ? 1.5 : 1)); } },
  schlag(e, g) { const a = e.k.massengrab, l = a ? tote(e) : []; if (!a || !e.z.chor) return; e.z.chor = false; for (const d of l) e.strahl(d, e.h, '#8ad0e0', false); e.war('massengrab'); e.wort(e.h, 'Kommt zu mir', '#8ad0e0'); e.knall(g, a.r, a.a, { stark: 3, farbe: '#8ad0e0', typ: 'held' }); },
  turm(e, t, g, menge) { const a = e.k.grabstein; if (a && menge > 0 && g.grab?.nr === g.nr && g.grab.bis > e.zeit) { e.war('grabstein'); e.h.kette.abgeleitet(g, menge * a.a); } },
  schutz(e) { const a = e.k.knochenhuelle, n = a ? tote(e).filter((d) => weit(d, e.h) <= a.r).length : 0; if (n) e.war('knochenhuelle'); return n ? n * a.a : 0; },
  faengt(e, q) { const a = e.k.nichtganztot; if (!a || q !== e.h) return false; const d = tote(e).sort((x, y) => weit(y, q) - weit(x, q))[0]; if (!d || !e.einmal('nichtganztot')) return false; e.nimm(d); e.war('nichtganztot'); q.lp = q.maxLp * a.a; q.x = d.x; q.y = d.y; q.weg = []; q.ziel = null; q.schutzBis = e.zeit + 1; e.wort(q, 'Noch nicht', '#8ad0e0'); e.ring(q, 1.5, '#8ad0e0'); return true; },
  ende(e) { const a = e.k.grabbeigaben, n = tote(e).length; e.buch.nacht = Math.min(e.w.m, n); const m = a ? Math.floor(n / a.n) : 0; if (m) { e.war('grabbeigaben'); e.s.gold += m; e.wort(e.h, `+${m} Gold`, '#ffd24a'); } },
  welle(e) { const a = e.k.nachtwache_, n = a ? Math.min(a.z, e.buch.nacht ?? 0) : 0; if (n) e.war('nachtwache_'); for (let i = 0; i < n; i++) e.rufe('ghul', { x: e.h.x + Math.cos(i * 2.1) * 0.9, y: e.h.y + Math.sin(i * 2.1) * 0.9 }, a.d, 0.5); e.buch.nacht = 0; },
};

// ---------- Brok ----------
const stufe = (e) => Math.min(e.w.m, Math.floor((e.buch.schrott ?? 0) / e.w.n));
const tueftler = {
  stand: (e) => [stufe(e) >= e.w.m ? 10 : Math.floor((e.buch.schrott ?? 0) % e.w.n / e.w.n * 10), 10, '#c08a4a'],
  sammle(e, n = 1) {
    const vor = stufe(e), { schrottkanone: a, geflickt: b } = e.k; e.buch.schrott = Math.min(e.w.n * e.w.m, (e.buch.schrott ?? 0) + n); e.z.schrott = (e.z.schrott ?? 0) + n; if (stufe(e) > vor) { e.wort(e.h, `Geschütze Stufe ${stufe(e)}`, '#e0a050'); e.ring(e.h, 1, '#e0a050'); }
    for (let i = 0; i < n; i++) { if (a && e.jeder('kanone', a.n)) { const g = e.stark(); if (g) { e.war('schrottkanone'); e.s.melde('kunst', { form: 'felsflug', x: e.h.x, y: e.h.y, zx: g.x, zy: g.y, dauer: 0.35, farbe: '#c08a4a' }); const nr = g.nr; e.spaeter(0.35, () => { if (!g.weg && g.nr === nr) { e.s.melde('kunst', { form: 'wumms', x: g.x, y: g.y, r: 0.8, stark: 3, farbe: '#ffb060', flug: !!g.daten.flug }); e.weh(g, a.a, 'held'); } }); } } if (b && e.jeder('flick', b.n)) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('geflickt'); e.heile(q, b.a); } } }
  },
  tod(e, g) { if (!g.daten.ding && weit(g, e.h) <= e.w.r) this.sammle(e, gross(g) ? 3 : 1); },
  kunst(e, art, { g, z }) {
    const plus = stufe(e) * e.w.a, { panzerbrecher_: a, schrapnell: b, nachlegen: c } = e.k; if (art === 'geschuetz') { if (g.weg) return; if (plus) e.h.kette.abgeleitet(g, (arguments[2].q?.schaden ?? 0) * plus, 'normal'); if (a && !g.weg) { e.war('panzerbrecher_'); e.brich(g, a.n, a.d); if (gross(g)) e.h.kette.abgeleitet(g, (arguments[2].q?.schaden ?? 0) * a.a, 'normal'); } return; }
    if (art !== 'mine') return; if (plus) for (const q of e.s.umkreis(z.x, z.y, z.radius)) e.h.kette.abgeleitet(q, z.schaden * plus); this.sammle(e, 1); if (b) { const l = e.nah(z, 3.2).filter((q) => weit(q, z) > z.radius).slice(0, b.z); if (l.length) e.war('schrapnell'); for (const q of l) { e.strahl(z, q, '#c0b0a0', false); e.weh(q, b.a); } }
    if (c && !z.neu && e.jeder('nachlegen', c.j)) { e.war('nachlegen'); const { x, y, r, radius, schaden, betaeubt, farbe } = z; e.spaeter(0.8, () => e.s.zonen.push({ x, y, r, mine: true, radius, rest: 18, uhr: 0, schaden, betaeubt, farbe, figur: 'mine', held: e.h, neu: true })); }
  },
  takt(e) {
    const { ersatzteile: a, zweitesrohr: b } = e.k, n = stufe(e); if (a && n) { const t = e.tuerme(e.h, a.r); if (t.length) { e.war('ersatzteile'); e.boost('ersatzteile', t, 'schaden', n * a.a, 0.4); } }
    if (b) { if (!e.z.rohr || !e.s.tuerme.includes(e.z.rohr)) { e.z.rohr = staerkster(e, e.h, b.r); if (e.z.rohr) { e.wort(e.z.rohr, 'Zweites Rohr', '#e0a050'); e.lege('rohr', e.z.rohr, { max: 1, ring: 0.6, hell: 0.6, farbe: '#e0a050' }); } } }
  },
  turm(e, t, g, menge) { const a = e.k.zweitesrohr; if (a && e.z.rohr === t && menge > 0) { e.war('zweitesrohr'); if (e.pause('rohrbild', 0.25)) e.s.melde('kunst', { form: 'schuss', x: t.x + 0.15, y: t.y, zx: g.x, zy: g.y, flug: !!g.daten.flug, farbe: '#e0a050' }); e.h.kette.abgeleitet(g, menge * a.a); } },
  rabatt: (e, art) => (art === 'ausbau' && e.k.guteteile ? e.war('guteteile').a : 0),
  schutz(e) { const a = e.k.schrottpanzer, n = a ? stufe(e) : 0; if (n) e.war('schrottpanzer'); return n ? n * a.a : 0; },
  schmerz(e, von) { const { deckungsfeuer: a, notgeschuetz: b } = e.k; if (a && von && e.pause('deckungsfeuer', a.p)) { e.war('deckungsfeuer'); e.strahl(e.h, von, '#ffb060'); e.weh(von, a.a, 'held'); if (!von.weg && !boss(von)) e.schieb(von, 1); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('notgeschuetz')) { e.war('notgeschuetz'); e.wort(e.h, 'Notfallkiste!'); e.schirm(e.h, b.a, b.d, 'kiste'); for (const v of [-0.8, 0.8]) e.rufe('geschuetz', { x: e.h.x + v, y: e.h.y }, b.d, 0.22, { eigen: 'geschuetz', weite: 2.5, takt: 0.7, farbe: '#e0a050' }); } },
  ende(e) { const a = e.k.schrotthaendler, n = a ? Math.min(a.m, Math.floor((e.z.schrott ?? 0) / a.n)) : 0; if (n) { e.war('schrotthaendler'); e.s.gold += n; e.wort(e.h, `+${n} Gold`, '#ffd24a'); } },
};

// ---------- Ishan ----------
const FORM = ['Tritt', 'Schlag', 'Welle'];
const moench = {
  stand: (e) => [e.z.form ?? 0, 3],
  schritt(e, art) {
    if ((e.z.form ?? 0) % 3 !== art) return; const n = art + 1, { ausatmen: a, imtakt: b, mitatmen: c, vollendeteform: d } = e.k; e.z.form = n; e.wort(e.h, FORM[art], '#ffe08a'); if (a) { e.war('ausatmen'); e.heile(e.h, a.a); } if (b) { const t = e.schuetzen(e.h, b.r).find((q) => e.schuss(q, b.a)); if (t) e.war('imtakt'); } if (n < 3) return;
    e.z.fertig = true; e.z.formen = (e.z.formen ?? 0) + 1; e.buch.formen = Math.min(99, (e.buch.formen ?? 0) + 1); e.ring(e.h, e.w.r, '#ffe08a'); e.boost('form', e.tuerme(e.h, e.w.r), 'tempo', e.w.b, e.w.d); if (c) { e.war('mitatmen'); for (const h of e.helden()) { h.fuelleMana(c.n); if (h.lp < h.maxLp) e.heile(h, c.a); } } if (d) e.z.voll = true; e.spaeter(2, () => { if (e.z.form === 3) e.z.form = 0; });
  },
  zauber(e, i) { if (i === 0) { this.schritt(e, 0); const a = e.k.leichterfuss; if (a) e.z.leicht = a.n; } if (i === 4) this.schritt(e, 2); },
  mehr(e, g, echt) { const a = e.k.druckpunkte, p = e.z.punkt; return (e.z.form ?? 0) * e.w.a + (a && echt && g && p?.nr === g.nr ? Math.min(a.m, p.n) * a.a : 0); },
  schlag(e, g) {
    const { druckpunkte: a, stillstand: b, vollendeteform: c, fliegenderwechsel: d } = e.k, p = e.z.punkt?.nr === g.nr ? e.z.punkt : (e.z.punkt = { nr: g.nr, n: 0, s: 0 }); p.n++; if (d) e.z.mein = { nr: g.nr, bis: e.zeit + 1.5 }; if (a && p.n > 1) e.war('druckpunkte');
    if (b && gross(g) && ++p.s >= b.n) { p.s = 0; e.war('stillstand'); e.halte(g, 0.6); e.brich(g, b.b, b.d); e.wort(g, 'Gelähmt', '#ffe08a'); } if (c && e.z.voll) { e.z.voll = false; e.war('vollendeteform'); e.wort(g, 'Vollendet!', '#ffe08a'); e.knall(g, c.r, c.a, { stark: 3, farbe: '#ffe08a', typ: 'held' }); } if (e.jeder('dreischlag', 3)) this.schritt(e, 1);
  },
  tod(e, g) { const a = e.k.fliegenderwechsel; if (!a || e.z.mein?.nr !== g.nr || e.z.mein.bis < e.zeit || !e.pause('wechsel', 0.3)) return; const q = e.nah(g, a.r).find((z) => z !== g && boden(z)); if (!q) return; e.war('fliegenderwechsel'); e.s.melde('sprung', { x: e.h.x, y: e.h.y, zx: q.x, zy: q.y, farbe: '#ffe08a' }); e.strahl(g, q, '#ffe08a'); e.weh(q, a.a, 'held'); },
  takt(e) { const a = e.k.gelehrigerturm; if (!a) return; const t = e.tuerme(e.h, a.r, 1)[0], d = e.von('schueler')[0]; if (d && d.t !== t) e.nimm(d); if (t && d?.t !== t) e.lege('schueler', t, { max: 1, t, ring: 0.6, hell: 0.6, farbe: '#ffe08a' }); },
  turm(e, t, g, menge) { const { vormachen: a, gelehrigerturm: b } = e.k; if (!(menge > 0)) return; if (a && e.z.form && e.z.punkt?.nr === g.nr) { e.war('vormachen'); e.h.kette.abgeleitet(g, menge * a.a * e.z.form); } if (b && e.von('schueler')[0]?.t === t && e.jeder('lehrling', 3)) { e.war('gelehrigerturm'); e.s.melde('kunst', { form: 'schlag', x: g.x, y: g.y, farbe: '#ffd86a' }); e.h.kette.abgeleitet(g, menge * Math.min(b.m, b.a + (e.buch.formen ?? 0) * b.b)); } },
  weicht(e, von) { const { leichterfuss: a, leerehand: b, umlenken: c } = e.k; if (b && e.z.leer > e.zeit) { if (von) { e.strahl(e.h, von, '#ffe08a', false); e.weh(von, b.a, 'held'); } return true; } if (a && e.z.leicht > 0) { e.z.leicht--; e.war('leichterfuss'); return true; } if (c && von && e.jeder('umlenken', c.j)) { const q = e.nah(e.h, 2.5).find((z) => z !== von) ?? von; e.war('umlenken'); e.strahl(von, q, '#ffe08a', false); e.weh(q, c.a, 'held'); return true; } return false; },
  schmerz(e) { const b = e.k.leerehand; if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('leerehand')) { e.war('leerehand'); e.z.leer = e.zeit + b.d; e.wort(e.h, 'Leere Hand', '#ffe08a'); e.ring(e.h, 1.2, '#ffe08a'); } },
};
export default { schamane, hexer, druide, todesritter, tueftler, moench };
