// Eigenheiten: Halvar (Gerittene Meilen), Ove (Hell, tief, scharf), Svala (Der Wind steht gut), Tamo (Kohle mit Eigenart), Neris (Ebbe und Flut), Yrsa (Der eine Schwur).
import { boden, boss, gross, neben, weit } from '../eigenheit.js';
const staerkster = (e, p, r) => e.tuerme(p, r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0];
const gold = (e, p, n) => { e.s.gold += n; e.wort(p, `+${n} Gold`, '#ffd24a'); };

// ---------- Halvar ----------
const rang = (e) => Math.min(e.w.m, Math.floor((e.buch.meilen ?? 0) / e.w.n));
const sturmreiter = {
  stand: (e) => [rang(e) >= e.w.m ? 10 : Math.floor((e.buch.meilen ?? 0) % e.w.n / e.w.n * 10), 10, '#ffd27a', `Rang ${rang(e)} von ${e.w.m}, ${Math.floor(e.buch.meilen ?? 0)} Felder geritten`],
  reite(e, n) {
    const vor = rang(e), { ausdersbahn: a, satteltasche: b, botenlohn: c, aufprallwucht: d } = e.k, je = (id, m) => { const q = (e.z[id] ?? 0) + n; e.z[id] = q % m; return Math.floor(q / m); }; e.buch.meilen = Math.min(e.w.n * e.w.m, (e.buch.meilen ?? 0) + n); if (rang(e) > vor) { e.wort(e.h, `${rang(e)}. Rang`, '#ffd27a'); e.ring(e.h, 1.2, '#ffd27a'); } if (d) e.z.anlauf = Math.min(9, (e.z.anlauf ?? 0) + n);
    if (a && je('ausweich', a.n)) e.z.frei = Math.min(a.m, (e.z.frei ?? 0) + 1); if (b && je('tasche', b.n)) { const q = e.wund(); e.war('satteltasche'); for (const h of new Set([e.h, q])) if (h && h.lp < h.maxLp) e.heile(h, b.a); } if (c && je('bote', c.n) && e.einmal('botenlohn', c.m)) { e.war('botenlohn'); gold(e, e.h, 1); }
  },
  takt(e) {
    const h = e.h, v = e.z.vor, { imvorbeireiten: a, freiesross: b, geleitschutz: c, heerstrasse: d } = e.k; if (v) { const n = weit(v, h); if (n > 0.02 && n < 6) { this.reite(e, n); if (a) for (const t of e.tuerme(h, 1.9)) { e.war('imvorbeireiten'); e.boost(`gruss-${t.kx},${t.ky}`, [t], 'tempo', a.a, a.d); } } } e.z.vor = { x: h.x, y: h.y };
    if (b && e.nah(h, 2).length && e.pause('ross', b.p)) { const w = e.wegbei(h); if (w && w.i > 2) { e.war('freiesross'); const bahn = w.bahn.slice(0, w.i + 1).reverse(); e.rufe('geisterross', bahn[0], 60, b.a, { eigen: 'geisterreiter', bahn, i: 1, wartet: 0, seit: 0, schon: new Set(), tempo: 8, farbe: '#ffd27a' }); } }
    if (c && h.banner?.bis > e.zeit && rang(e)) { const t = e.tuerme(h.banner, h.banner.r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x)).slice(0, c.z); if (t.length) { e.war('geleitschutz'); e.boost('geleit', t, 'schaden', rang(e) * c.a, 0.4); } } if (d) for (const s of e.von('strasse')) for (const g of e.alle) if (neben(g, s.x, s.y, s.zx, s.zy) <= 0.8) { g.strasse = e.zeit + 0.2; if (boden(g)) e.bremse(g, d.b, 0.3); }
  },
  zauber(e, i, g) {
    if (i !== 0) return; const h = e.h, von = e.z.vor ?? h, zu = { x: h.x, y: h.y }, { wendetritt: a, tjost: b, heerstrasse: c } = e.k; if (weit(von, zu) < 0.5) return; if (a) e.spaeter(0.7, () => { e.war('wendetritt'); e.s.melde('kunst', { form: 'ritt', x: zu.x, y: zu.y, zx: von.x, zy: von.y, farbe: '#ffd27a' }); e.bahn(zu, von, 0.75, a.a, { farbe: '#ffd27a', typ: 'held' }); });
    if (c) { e.war('heerstrasse'); e.lege('strasse', von, { max: 2, dauer: c.d, zx: zu.x, zy: zu.y, breit: 0.8, hell: 0.5, farbe: '#c8a070' }); } if (b) { const z = e.stark(99, e.alle.filter((q) => gross(q) && neben(q, von.x, von.y, zu.x, zu.y) <= 1)); if (z) { e.war('tjost'); e.wort(z, 'Tjost!', '#ffd27a'); e.brich(z, b.r, b.d); e.weh(z, b.a + rang(e) * b.b, 'held'); } }
  },
  mehr: (e) => rang(e) * e.w.a,
  schlag(e, g) { const a = e.k.aufprallwucht; if (a && (e.z.anlauf ?? 0) >= a.n) { e.z.anlauf = 0; e.war('aufprallwucht'); e.knall(g, a.r, a.a, { stark: 2, farbe: '#ffd27a', typ: 'held' }); } },
  turm(e, t, g, menge) { const a = e.k.heerstrasse; if (a && menge > 0 && g.strasse > e.zeit) e.h.kette.abgeleitet(g, menge * a.a); },
  schutz(e) { const a = e.k.rangabzeichen, n = a ? rang(e) : 0; if (n) e.war('rangabzeichen'); return n ? n * a.a : 0; },
  weicht(e) { if (!(e.z.frei > 0)) return false; e.z.frei--; e.war('ausdersbahn'); return true; },
  schmerz(e) { const a = e.k.durchgegangen, h = e.h; if (!a || h.lp >= h.maxLp * a.u || !e.offen('durchgegangen')) return; const z = e.wegab(h, -a.f); if (!z) return; e.einmal('durchgegangen'); e.war('durchgegangen'); e.s.melde('sprung', { x: h.x, y: h.y, zx: z.x, zy: z.y, farbe: '#ffd27a' }); e.wort(h, 'Brrr!', '#ffd27a'); e.bahn(h, z, 0.9, a.a, { farbe: '#ffd27a', typ: 'held' }); h.x = z.x; h.y = z.y; h.weg = []; h.ziel = null; e.heile(h, a.b); },
};

// ---------- Ove ----------
const TON = [['hell', '#fff0a0'], ['tief', '#8a9af0'], ['scharf', '#ff9a7a']];
const glockenlauscher = {
  stand: (e) => [(e.z.ton ?? 0) % 3, 3, TON[(e.z.ton ?? 0) % 3][1]],
  zauber(e, i, g) { if (i === 0 || i === 4) this.schlage(e, g && !g.weg ? g : e.nah(e.h, 4)[0]); },
  kunst(e, art, { g }) { if (art !== 'gegenton' || !g) return; this.schlage(e, g); if (e.k.gestohlenerton) { const d = g.daten; this.stiehl(e, d.heilt || d.kann?.art === 'harz' ? 0 : d.schildAlle ? 2 : 1, g); } },
  stiehl(e, art, p) { e.war('gestohlenerton'); e.wort(e.h, ['Geheilt wird hier', 'Zu mir!', 'Mein Schild'][art], '#ffd27a'); if (art === 0) for (const q of e.helden()) e.heile(q, 0.08); if (art === 1) for (const v of [-0.6, 0.6]) e.rufe('skelett', { x: e.h.x + v, y: e.h.y + 0.6 }, 10, 0.4); if (art === 2) for (const q of e.helden()) e.schild(q, 0.1, 6); },
  schlage(e, g, n = null) {
    if (!g) return; const k = n ?? (e.z.ton ?? 0) % 3, [, farbe] = TON[k], w = e.w, { dreiklang: a, schneidend: b, brummschaedel: c, gestohlenerton: d, hoertsiekommen: f, grundton: q, heilsamerklang: h, mitgelaeutet: m, imohr: o, klingelbeutel: u } = e.k, p = { x: g.x, y: g.y }, l = e.nah(p, 1.5); e.z.letzter = k; e.ring(p, 1.5, farbe);
    if (k === 0) { const z = h ? e.helden() : [e.wund()].filter(Boolean); if (h) e.war('heilsamerklang'); for (const x of z) { if (x.lp < x.maxLp) e.heile(x, w.a); if (h) x.fuelleMana(h.n); } } if (k === 1) { const z = q ? new Set([...l, ...e.nah(e.h, 1.5)]) : l; if (q) { e.war('grundton'); e.ring(e.h, 1.5, farbe); } for (const x of z) e.halte(x, w.d * (q ? 2 : 1) * (boss(x) ? 0.5 : 1)); }
    if (k === 2) { for (const x of l) e.weh(x, w.b * (1 + (b?.a ?? 0))); if (b) { e.war('schneidend'); for (const x of e.nah(p, 4).filter((x) => !l.includes(x)).slice(0, b.z)) { e.strahl(p, x, farbe, false); e.weh(x, w.b * (1 + b.a)); } } } if (c && gross(g) && !g.weg) { e.war('brummschaedel'); e.brich(g, c.b, c.d); e.weh(g, c.a); } if (o) for (const x of l) x.imohr = { nr: x.nr, bis: e.zeit + o.d };
    if (m) { const t = e.schuetzen(e.h, 6).find((t) => e.schuss(t, m.a, g)); if (t) e.war('mitgelaeutet'); } if (f) { e.war('hoertsiekommen'); e.z.hoert = 1; } if (u && e.jeder('beutel', u.n) && e.einmal('klingelbeutel', u.m)) { e.war('klingelbeutel'); gold(e, e.h, 1); } if (n !== null) return; e.z.ton = (e.z.ton ?? 0) + 1;
    if (a && e.z.ton % 3 === 0) { e.war('dreiklang'); e.wort(p, 'Dreiklang', '#ffd27a'); e.knall(p, a.r, a.a, { stark: 3, farbe: '#ffd27a', bild: { ring: true } }); } if (d && e.jeder('erinnert', d.n)) this.stiehl(e, Math.floor(e.z.ton / d.n) % 3, g);
  },
  turm(e, t, g, menge) { const { imohr: a, glockenturm_: b } = e.k; if (a && menge > 0 && g.imohr?.nr === g.nr && g.imohr.bis > e.zeit) { e.war('imohr'); e.h.kette.abgeleitet(g, menge * a.a); } if (!b) return; if (!e.z.turm || !e.s.tuerme.includes(e.z.turm)) { e.z.turm = staerkster(e, e.h, b.r); if (e.z.turm) e.lege('glocke', e.z.turm, { max: 1, form: 'glocke', hoch: 1.3, ring: 0.6, gross: 0.8 }); } if (e.z.turm === t && e.z.letzter !== undefined && e.jeder('glocke', b.j)) { e.war('glockenturm_'); this.schlage(e, g, e.z.letzter); } },
  weicht(e) { if (!e.z.hoert) return false; e.z.hoert = 0; return true; },
  schmerz(e) { const a = e.k.totenstille; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('totenstille')) return; e.war('totenstille'); e.wort(e.h, '…', '#8a9af0'); e.ring(e.h, a.r, '#8a9af0'); for (const g of e.nah(e.h, a.r)) e.halte(g, boss(g) ? a.d / 3 : a.d); e.spaeter(a.d, () => { const g = e.nah(e.h, 4)[0]; for (let i = 0; i < 3; i++) this.schlage(e, g, i); }); },
};

// ---------- Svala ----------
const staerke = (e) => (e.z.wind?.bis > e.zeit ? e.z.wind.n : 0), mitwind = (e, a, b) => staerke(e) > 0 && Math.cos(Math.atan2(b.y - a.y, b.x - a.x) - e.z.wind.w) > 0.5;
const windlotsin = {
  stand: (e) => [staerke(e), e.w.m, '#a8e0ff'],
  zauber(e, i, g) {
    const z = g ?? e.nah(e.h, 5)[0]; if (!z) return; const w = Math.atan2(z.y - e.h.y, z.x - e.h.x), alt = staerke(e) ? e.z.wind : null, n = Math.min(e.w.m, (alt?.n ?? 0) + 1), { gedreht: a, inswanken: b, durchzug: c, aufdenwind: d } = e.k, weg = alt && Math.cos(w - alt.w) < 0.35; e.z.wind = { w, n, bis: e.zeit + e.w.d }; const h = e.h; e.strahl(h, { x: h.x + Math.cos(w) * 3, y: h.y + Math.sin(w) * 3 }, '#a8e0ff'); e.wort(h, `Wind ${n}`, '#a8e0ff');
    if (a && (weg || !alt)) { e.war('gedreht'); for (const q of e.knall(z, a.r, a.a, { stark: 2, farbe: '#a8e0ff', bild: { ring: true } })) if (!gross(q)) e.halte(q, 0.5); } if (b && gross(z) && !z.weg) { e.war('inswanken'); e.mal(z, n * b.a, b.d); } if (c) { e.war('durchzug'); for (const q of e.helden()) { if (q.lp < q.maxLp) e.heile(q, c.a); q.fuelleMana(c.n); } } if (d) { let m = 0; for (const t of e.schuetzen(h, 6)) if (m < d.z && e.schuss(t, d.a)) m++; if (m) e.war('aufdenwind'); }
  },
  schlag(e, g, menge) { if (!(menge > 0) || !mitwind(e, e.h, g)) return; const a = e.k.vollersegel; if (a) e.war('vollersegel'); e.h.kette.abgeleitet(g, menge * (staerke(e) * e.w.a + (a?.a ?? 0)), 'held'); },
  turm(e, t, g, menge) { if (!(menge > 0)) return; if (mitwind(e, t, g)) e.h.kette.abgeleitet(g, menge * staerke(e) * e.w.a); const a = e.k.windmuehle; if (a && e.z.muehle === t && e.jeder('muehle', a.j) && !g.weg && boden(g) && !gross(g)) { e.schieb(g, 0.6); } },
  takt(e, dt) {
    const n = staerke(e), { weittragend: a, windmuehle: b, sturmwand: c } = e.k; if (a && n) { const t = e.tuerme(e.h, a.r); if (t.length) { e.war('weittragend'); e.boost('weittragend', t, 'weite', n * a.a, 0.4); } } if (b) { if (!e.z.muehle || !e.s.tuerme.includes(e.z.muehle)) { e.z.muehle = staerkster(e, e.h, b.r); if (e.z.muehle) e.lege('muehle', e.z.muehle, { max: 1, ring: 0.65, hell: 0.6, farbe: '#a8e0ff' }); } if (e.z.muehle && n) { e.war('windmuehle'); e.boost('windmuehle', [e.z.muehle], 'tempo', n * b.a, 0.4); } }
    if (c) { const d = e.von('wand')[0]; if (!d && e.offen('sturmwand')) { const l = e.nah(e.h, 5), f = l.filter((g) => g.daten.flug), z = (f.length ? f : l)[0]; if (l.length >= c.n && z) { e.einmal('sturmwand'); e.war('sturmwand'); const w = z.winkel + Math.PI / 2, v = { x: z.x + Math.cos(z.winkel) * 0.6, y: z.y + Math.sin(z.winkel) * 0.6 }; e.wort(v, 'Sturmwand', '#a8e0ff'); e.lege('wand', { x: v.x - Math.cos(w) * 2, y: v.y - Math.sin(w) * 2 }, { max: 1, dauer: c.d, zx: v.x + Math.cos(w) * 2, zy: v.y + Math.sin(w) * 2, breit: 1.2, hell: 1, farbe: '#a8e0ff' }); } } if (d) for (const g of e.alle) if (neben(g, d.x, d.y, d.zx, d.zy) <= 1.2) { e.bremse(g, g.daten.flug && !boss(g) ? 0.85 : 0.35, 0.3); e.weh(g, c.a * dt); } }
  },
  tod(e, g) { const a = e.k.angeweht; if (a && staerke(e) >= e.w.m && e.jeder('geweht', a.j) && e.einmal('angeweht', a.m)) { e.war('angeweht'); gold(e, g, 1); } },
  schutz(e) { const a = e.k.rueckenstaerke, n = a ? staerke(e) : 0; if (n) e.war('rueckenstaerke'); return n ? n * a.a : 0; },
  weicht(e) { const a = e.k.abgetrieben; if (!a || staerke(e) < a.n || !e.jeder('abgetrieben', a.j)) return false; e.war('abgetrieben'); return true; },
  schmerz(e) { const a = e.k.fortgetragen; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('fortgetragen')) return; e.war('fortgetragen'); e.h.schutzBis = Math.max(e.h.schutzBis ?? 0, e.zeit + a.d); e.wort(e.h, 'Huiii', '#a8e0ff'); e.lege('luft', e.h, { max: 1, dauer: a.d, ring: 1, hell: 0.9, farbe: '#a8e0ff' }); for (const g of e.nah(e.h, 2.2)) if (boden(g)) e.schieb(g, boss(g) ? 1 : 2); },
};

// ---------- Tamo ----------
const kohlen = (e) => e.h.acht?.kohlen ?? 0, turmart = (t) => (t.daten.bremse && !t.daten.boden ? 'frost' : t.daten.gift ? 'gift' : /blitz|donner|polar|element/.test(`${t.art}${t.daten.kombi ?? ''}`) ? 'blitz' : 'glut'), KOHLE = { frost: '#7ad0ff', gift: '#8af05a', blitz: '#b0a0ff', glut: '#ff8a3a' };
const gebunden = (e) => (e.h.acht?.gebunden > e.zeit ? e.h.acht.turm : null);
const ofenhueter = {
  stand: (e) => [kohlen(e), 5, KOHLE[e.z.art ?? 'glut']],
  zweite(e) { const a = e.k.mischfeuer; return a ? e.tuerme(e.h, a.r).map(turmart).filter((q) => q !== (e.z.art ?? 'glut')).sort((x, y) => (x === 'glut') - (y === 'glut')).slice(0, 1) : []; },
  wirke(e, g, faktor = 1, art = null) {
    const arten = art ? [art] : [...new Set([e.z.art ?? 'glut', ...this.zweite(e)])], w = e.w; if (!art && arten.length > 1) { e.war('mischfeuer'); faktor *= 1 + (e.k.mischfeuer.x ?? 0); } for (const a of arten) { if (a === 'frost') e.bremse(g, w.a, w.d); if (a === 'gift') e.gift(g, w.g * faktor / 4, 4); if (a === 'blitz') for (const q of e.nah(g, 2).filter((x) => x !== g).slice(0, 2)) { e.strahl(g, q, KOHLE.blitz, false); e.weh(q, w.b * faktor); } if (a === 'glut') e.weh(g, w.b * faktor); }
  },
  zauber(e, i, g, l) {
    if (i === 0) { const a = e.k.gluehendehuelle, t = gebunden(e); if (t) { const n = turmart(t); e.z.art = n; if (a) { e.war('gluehendehuelle'); e.z.huelle = { t, bis: e.zeit + a.d }; e.lege('huelle', t, { max: 1, dauer: a.d, ring: 0.7, hell: 1, farbe: KOHLE[n] }); } } return; } if (i !== 1 && i !== 3) return;
    const { gluehtnach: a, funkenwurf: b, durchgeglueht: c } = e.k, ziele = l?.length ? l : g ? [g] : e.nah(e.h, 2.5), p = ziele[0] && { x: ziele[0].x, y: ziele[0].y }; if (!p) return; for (const q of ziele) if (!q.weg) { this.wirke(e, q); if (c && gross(q) && !q.weg) { e.war('durchgeglueht'); e.brich(q, c.b, c.d); e.weh(q, c.a); } }
    if (a) { e.war('gluehtnach'); e.zone(p, 1.3, a.d, a.a, { farbe: KOHLE[e.z.art ?? 'glut'] }); } if (b) { const z = e.nah(p, 4).filter((q) => !ziele.includes(q)).slice(0, b.z); if (z.length) e.war('funkenwurf'); for (const q of z) { e.strahl(p, q, KOHLE[e.z.art ?? 'glut'], false); e.weh(q, b.a); if (!q.weg) this.wirke(e, q, 0.4); } }
  },
  takt(e) {
    const n = kohlen(e), vor = e.z.kohlen ?? n, { bratapfel: a, kohlenhandel: b, zugluft: c, warmreichen: d } = e.k, t = gebunden(e); e.z.kohlen = n; for (let i = vor; i < n; i++) { if (a) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('bratapfel'); e.heile(q, a.a); } } if (b && e.jeder('kohle', b.n) && e.einmal('kohlenhandel', b.m)) { e.war('kohlenhandel'); gold(e, e.h, 1); } }
    if (t && c) { e.war('zugluft'); e.boost('zugluft', [t], 'weite', c.a, 0.4); } if (t && d) { const q = e.tuerme(t, 2, 2).find((x) => x !== t); if (q) { e.war('warmreichen'); e.boost('warmreichen', [q], 'schaden', d.a, 0.4); } }
  },
  turm(e, t, g, menge) { const a = e.k.gluehendehuelle, h = e.z.huelle; if (!a || h?.t !== t || h.bis < e.zeit || !(menge > 0)) return; e.h.kette.abgeleitet(g, menge * a.a); if (!g.weg && e.pause(`huelle${g.nr}`, 0.8)) this.wirke(e, g, 0.25); },
  schutz(e) { const a = e.k.warmerbauch, n = a ? kohlen(e) : 0; if (n) e.war('warmerbauch'); return n ? n * a.a : 0; },
  schmerz(e, von) { const a = e.k.ascheindieaugen; if (a && von && e.pause('asche', a.p)) { e.war('ascheindieaugen'); if (!boss(von)) e.halte(von, a.d); e.bremse(von, 0.3, a.d + 2); e.ring(von, 0.6, '#a8a098'); } },
  faengt(e, q) { const a = e.k.ofenplatzt, n = kohlen(e); if (!a || q !== e.h || n < a.n || !e.einmal('ofenplatzt')) return false; e.war('ofenplatzt'); q.acht.kohlen = 0; q.lp = q.maxLp * a.b; q.schutzBis = e.zeit + 1; e.wort(q, 'Bumm!', '#ff8a3a'); e.knall(q, 2, a.a * n, { stark: 3, farbe: '#ff8a3a', bild: { fels: true } }); return true; },
};

// ---------- Neris ----------
const flut = (e) => Math.floor((e.z.uhr ?? 0) / e.w.p) % 2 === 1, doppelt = (e) => (e.z.spring ? 2 : 1);
const gezeitenhueterin = {
  stand: (e) => { const n = Math.floor(((e.z.uhr ?? 0) % e.w.p) / e.w.p * 5) + 1; return [flut(e) ? n : 6 - n, 5, flut(e) ? '#4aa8ff' : '#c8d8b0']; },
  wechsel(e) {
    const h = e.h, f = flut(e), { hereinbrechend: a, soglaeufer: b, sturmflut: c, muschelschale: d, vollmond: k, angeschwemmt: m } = e.k; e.wort(h, f ? 'Flut' : 'Ebbe', f ? '#4aa8ff' : '#c8d8b0'); e.ring(h, e.w.r, f ? '#4aa8ff' : '#c8d8b0'); if (!f) { e.z.spring = false; if (b) { const l = e.nah(h, e.w.r).filter((g) => boden(g) && !gross(g)); if (l.length) e.war('soglaeufer'); for (const g of l) { e.schieb(g, 1); e.weh(g, b.a); } } if (m) { const n = Math.floor((e.z.tote ?? 0) / m.n); e.z.tote = 0; let z = 0; while (z < n && e.einmal('angeschwemmt', m.m)) z++; if (z) { e.war('angeschwemmt'); gold(e, h, z); } } return; }
    if (k && e.jeder('flut', k.j)) { e.z.spring = true; e.war('vollmond'); e.wort(h, 'Springflut!', '#4aa8ff'); e.boost('vollmond', e.tuerme(h, 99), 'tempo', k.a, e.w.p); } const n = doppelt(e); if (a) { e.war('hereinbrechend'); e.knall(h, a.r, a.a * n, { stark: 2, farbe: '#4aa8ff', bild: { ring: true } }); } if (d) { e.war('muschelschale'); for (const q of e.helden()) e.schild(q, d.a * n, d.d); }
    const t = h.acht?.tropfen ?? 0; if (c && t >= c.n) { const w = e.wegbei(h); if (w) { e.war('sturmflut'); const o = e.lege('wand', w, { max: 1, dauer: 20, ring: 0.8, hell: 1, farbe: '#4aa8ff' }); e.rolle(o, 10, { tempo: 7, breit: 1, treffe: (g) => { e.weh(g, c.a * t * n); if (!g.weg) e.bremse(g, 0.3, 1.5); }, ende: () => e.nimm(o) }); } }
  },
  takt(e, dt) {
    if (!e.alle.length) return; const vor = flut(e), erste = e.z.uhr === undefined, h = e.h, w = e.w; e.z.uhr = (e.z.uhr ?? 0) + dt; const f = flut(e), n = doppelt(e), { unterspuelt: a, salzluft: b, flutlicht_: c, ebbelicht: d, gestohleneheilung: k } = e.k; if (erste || vor !== f) this.wechsel(e);
    if (f) { for (const q of e.helden()) e.schirm(q, w.c * n, 0.4, 'flut'); if (a) for (const g of e.nah(h, w.r + 1)) if (gross(g)) { e.war('unterspuelt'); e.mal(g, a.a * n, 0.4); } if (c) { const t = e.tuerme(h, c.r); if (t.length) { e.war('flutlicht_'); e.boost('flutlicht', t, 'schaden', c.a * n, 0.4); } } }
    else { for (const g of e.nah(h, w.r)) { if (boden(g)) e.bremse(g, w.a, 0.4); if (a && gross(g)) { e.war('unterspuelt'); e.brich(g, a.b, 0.6); } } if (b) for (const q of e.helden()) { q.fuelleMana(b.n * dt); if (q.lp < q.maxLp) { e.war('salzluft'); q.lp = Math.min(q.maxLp, q.lp + q.maxLp * b.a * dt); } } if (d) { const t = e.tuerme(h, d.r); if (t.length) { e.war('ebbelicht'); e.boost('ebbelicht', t, 'weite', d.a, 0.4); e.boost('ebbetempo', t, 'tempo', d.b, 0.4); } } }
    if (k && e.offen('gestohleneheilung')) { const q = e.wund(); if (q && q.lp < q.maxLp * k.u) { e.einmal('gestohleneheilung'); e.war('gestohleneheilung'); e.z.stiehlt = e.zeit + k.d; e.wort(h, 'Das gehört jetzt uns', '#4aa8ff'); } }
  },
  mehr: (e) => (flut(e) ? e.w.b * doppelt(e) : 0),
  tod(e) { e.z.tote = (e.z.tote ?? 0) + 1; const a = e.k.gestohleneheilung; if (a && e.z.stiehlt > e.zeit) for (const q of e.helden()) if (q.lp < q.maxLp) e.heile(q, a.a); },
  kunst(e, art) { const a = e.k.gestohleneheilung; if (art === 'ebbe' && a && e.z.stiehlt > e.zeit) for (const q of e.helden()) e.heile(q, a.b); },
  schmerz(e, von) { const a = e.k.ablandig; if (!a || !von || !boden(von) || boss(von) || !e.pause('ablandig', a.p)) return; e.war('ablandig'); if (flut(e)) e.schieb(von, 2); else e.halte(von, a.d); e.ring(von, 0.6, '#4aa8ff'); },
};

// ---------- Yrsa ----------
const eid = (e) => Math.min(e.w.m, e.buch.schwur ?? 0), schuetzling = (e) => e.z.schuetzling ?? e.h;
const schwurwaechterin = {
  stand: (e) => [eid(e), e.w.m, '#d8e4f4'],
  welle(e) { const a = e.z.alt; if (a?.lief && !a.fiel) e.buch.schwur = Math.min(e.w.m, eid(e) + 1); e.z.lief = true; e.z.schuetzling = e.freunde().sort((x, y) => weit(x, e.h) - weit(y, e.h))[0] ?? e.h; if (e.z.schuetzling !== e.h) e.strahl(e.h, e.z.schuetzling, '#d8e4f4'); },
  takt(e) {
    const q = schuetzling(e), n = eid(e), { schulteranschulter: a, turmeid: b, niemandkommtdurch: c } = e.k; e.schirm(q, n * e.w.b, 0.4, 'schwur'); if (!q.lebt && !e.z.fiel) { e.z.fiel = true; e.buch.schwur = Math.floor(n / 2); e.wort(e.h, 'Der Schwur bricht', '#d8e4f4'); } if (a && (q === e.h ? !e.freunde(a.r).length : weit(q, e.h) <= a.r)) { e.war('schulteranschulter'); e.schirm(e.h, a.a, 0.4, 'schulter'); }
    if (b && n) { const t = e.tuerme(e.h, b.r, 1); if (t.length) { e.war('turmeid'); e.boost('turmeid', t, 'schaden', n * b.a, 0.4); } } if (c && e.offen('niemandkommtdurch')) { const g = e.vorn(e.alle.filter((x) => e.vorbei(x))); if (g) { e.einmal('niemandkommtdurch'); e.war('niemandkommtdurch'); e.wort(g, 'Hier nicht!', '#d8e4f4'); e.strahl(e.h, g, '#d8e4f4'); for (const x of e.knall(g, c.r, c.a, { stark: 3, farbe: '#d8e4f4', typ: 'held' })) if (!x.weg) e.halte(x, boss(x) ? c.d / 3 : c.d); let m = 0; for (const t of e.schuetzen(g, 6)) if (m < c.z && e.schuss(t, 0.8, g)) m++; } }
    if (e.k.fuerdich && q !== e.h) { if (q.lp < (e.z.lp ?? q.lp) - 1) e.z.fuerdich = true; e.z.lp = q.lp; } if (e.k.erzfeind) e.z.feind = e.stark(99, e.alle.filter(gross))?.nr ?? 0;
  },
  mehr(e, g, echt) { const { fuerdich: a, erzfeind: b } = e.k; return eid(e) * e.w.a + (a && echt && e.z.fuerdich ? a.a : 0) + (b && g && e.z.feind === g.nr ? b.a + eid(e) * b.b : 0); },
  schlag(e, g, menge) {
    const { fuerdich: a, ausgeholt: b, erzfeind: c, heimgezahlt: d, gegenseitig: f } = e.k; e.z.ziel = g.nr; if (c && e.z.feind === g.nr) e.war('erzfeind'); if (a && e.z.fuerdich) { e.z.fuerdich = false; e.war('fuerdich'); for (const q of e.nah(g, 1.3)) if (q !== g) e.h.kette.abgeleitet(q, menge * 0.2, 'held'); } if (b && e.jeder('ausgeholt', b.j)) { e.war('ausgeholt'); e.knall(g, b.r, b.a, { stark: 2, farbe: '#d8e4f4', typ: 'held' }); }
    if (d && (e.z.steckt ?? 0) >= e.h.maxLp * d.n) { e.z.steckt = 0; e.war('heimgezahlt'); e.wort(g, 'Heimgezahlt', '#d8e4f4'); e.knall(g, d.r, d.a, { stark: 3, farbe: '#d8e4f4', typ: 'held' }); } if (f && e.jeder('gegenseitig', f.j)) { e.war('gegenseitig'); for (const q of new Set([e.h, schuetzling(e)])) if (q.lebt && q.lp < q.maxLp) e.heile(q, f.a); }
  },
  schmerz(e, von, verlust) { if (e.k.fuerdich) e.z.fuerdich = true; if (e.k.heimgezahlt) e.z.steckt = (e.z.steckt ?? 0) + verlust; },
  weicht(e, von) { const a = e.k.dazwischen; if (!a || !von || !e.pause('dazwischen', a.p)) return false; e.war('dazwischen'); if (!boss(von)) e.halte(von, a.d); return true; },
  turm(e, t, g, menge) { const a = e.k.gelobt; if (a && menge > 0 && g.nr === e.z.ziel) { e.war('gelobt'); e.h.kette.abgeleitet(g, menge * a.a); } },
  faengt(e, q) { const a = e.k.anseinerstelle; if (!a || q !== schuetzling(e) || !e.einmal('anseinerstelle')) return false; e.war('anseinerstelle'); q.lp = q.maxLp * a.a; q.schutzBis = e.zeit + 1; if (q !== e.h) { e.h.lp = Math.max(1, e.h.lp - e.h.maxLp * a.b); e.strahl(e.h, q, '#d8e4f4'); } e.wort(q, 'An deiner Stelle', '#d8e4f4'); e.ring(q, 1.5, '#d8e4f4'); return true; },
  ende(e) { const a = e.k.treuegeld, n = a && !e.z.fiel ? Math.floor(eid(e) / a.n) : 0; if (n) { e.war('treuegeld'); gold(e, e.h, n); } },
};
export default { sturmreiter, glockenlauscher, windlotsin, ofenhueter, gezeitenhueterin, schwurwaechterin };
