// Eigenheiten: Melia (Strophen), Kara (Hitze), Quill (Zutaten), Ilka (Sechs Kugeln), Hilda (Gemeißelte Zeichen), Juno (Sie machen alles nach).
import { boden, boss, gross, weit } from '../eigenheit.js';
const wo = (t) => `${t.kx},${t.ky}`, staerkster = (e, p, r) => e.tuerme(p, r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0];
const gold = (e, p, n) => { e.s.gold += n; e.wort(p, `+${n} Gold`, '#ffd24a'); };

// ---------- Melia ----------
const strophen = (e) => (e.z.lieder ?? []).filter((t) => t > e.zeit).length;
const bardin = {
  stand: (e) => [strophen(e), e.w.m, '#f0a8d8'],
  zauber(e, i) {
    if (![0, 3, 4].includes(i)) return; const l = (e.z.lieder ??= []).filter((t) => t > e.zeit), { schieferton: a, einsatz_: b, zwischenatmen: c } = e.k; l.push(e.zeit + e.w.d); while (l.length > e.w.m) l.shift(); e.z.lieder = l; e.z.hoch = Math.max(e.z.hoch ?? 0, l.length); e.wort(e.h, `${l.length}. Strophe`, '#f0a8d8');
    if (a) { const g = e.dicht(a.r); if (g) { e.war('schieferton'); e.knall(g, a.r, a.a, { stark: 2, farbe: '#f0a8d8' }); } } if (b) { let n = 0; for (const t of e.schuetzen(e.h, 5)) if (n < b.z && e.schuss(t, b.a)) n++; if (n) e.war('einsatz_'); } if (c) { e.war('zwischenatmen'); e.h.fuelleMana(c.n); }
  },
  takt(e) {
    const n = strophen(e), { kanonsingen: a, summton: b, weithin: c, mitsaenger: d } = e.k; if (n) { const t = e.tuerme(e.h, e.w.r); e.boost('strophen', t, 'tempo', n * e.w.a, 0.4); if (c && t.length) { e.war('weithin'); e.boost('weithin', t, 'weite', n * c.a, 0.4); } if (b) for (const q of e.helden(b.r)) if (q.lp < q.maxLp) { e.war('summton'); q.lp = Math.min(q.maxLp, q.lp + q.maxLp * b.a * n * 0.1); } }
    if (a && n >= a.n && e.pause('kanon', a.p)) { const l = e.nah(e.h, a.r); if (l.length) { e.war('kanonsingen'); e.ring(e.h, a.r, '#f0a8d8'); for (const g of l) e.weh(g, n * a.a); } }
    if (d) { let m = e.z.saenger; if (m && !e.s.tuerme.includes(m.t)) m = e.z.saenger = null; if (!m && n) { const t = staerkster(e, e.h, d.r); if (t) { m = e.z.saenger = { t, n: 0 }; e.war('mitsaenger'); e.wort(t, 'singt mit', '#f0a8d8'); e.lege('saenger', t, { max: 1, ring: 0.6, hell: 0.6, farbe: '#f0a8d8' }); } } if (m) { if (weit(m.t, e.h) <= d.r) m.n = Math.max(m.n, n); e.boost('mitsaenger', [m.t], 'schaden', m.n * d.a, 0.4); } }
  },
  mehr(e) { const a = e.k.lautstark; return a ? strophen(e) * a.a : 0; },
  schlag(e, g) { if (e.k.lautstark && strophen(e)) e.war('lautstark'); const a = e.k.gehtnichtausdemkopf; if (a && gross(g) && e.jeder(`ohr${g.nr}`, a.n)) { e.war('gehtnichtausdemkopf'); e.mal(g, a.a + strophen(e) * a.b, a.d); } },
  schutz(e) { const a = e.k.zwischenatmen; return a ? strophen(e) * a.a : 0; },
  schmerz(e, von) { const { eingelullt: a, gutenacht: b } = e.k; if (a && von && !boss(von) && e.pause('eingelullt', a.p)) { e.war('eingelullt'); e.wort(von, 'Zzz', '#c8b8f0'); e.halte(von, a.d); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('gutenacht')) { e.war('gutenacht'); e.wort(e.h, 'Gute Nacht', '#c8b8f0'); e.ring(e.h, b.r, '#c8b8f0'); for (const g of e.nah(e.h, b.r)) e.halte(g, boss(g) ? b.d / 4 : b.d); } },
  ende(e) { const a = e.k.hutgeld, n = a ? (e.z.hoch ?? 0) * a.n : 0; if (n) { e.war('hutgeld'); gold(e, e.h, n); } },
};

// ---------- Kara ----------
const hitze = (e) => e.z.hitze ?? 0;
const drachenblut = {
  stand: (e) => [Math.floor(hitze(e) / 10), e.w.m / 10, hitze(e) >= e.w.v ? '#ff5a2a' : '#ffa04a'], heize(e, n) { e.z.hitze = Math.min(e.w.m, hitze(e) + n); e.z.warm = e.zeit; const a = e.k.ueberhitzt; if (a && hitze(e) >= a.m) { e.war('ueberhitzt'); e.z.hitze = a.n; e.wort(e.h, 'Überhitzt!', '#ff7a2a'); e.knall(e.h, a.r, a.a, { stark: 3, farbe: '#ff7a2a', bild: { ring: true } }); } },
  zauber(e, i, g, l) { const a = e.k.stichflamme; if (i === 0 && a && hitze(e) >= a.n) { e.war('stichflamme'); e.z.hitze -= a.n; const z = l?.length ? l : e.nah(e.h, 2.9); for (const q of z) { e.strahl(e.h, q, '#ff8a2a', false); e.weh(q, a.a); } return; } this.heize(e, i === 3 ? 30 : 15); },
  mehr: (e) => Math.floor(hitze(e) / e.w.n) * e.w.a,
  schlag(e, g) {
    const { spruehfeuer: a, geschmolzen: b, brandmarke: c, drachenhort: d } = e.k, n = hitze(e); if (a && n >= a.n && e.jeder('sprueh', a.j)) { e.war('spruehfeuer'); e.knall(g, a.r, a.a, { stark: 1, farbe: '#ff9a3a' }); } if (b && n >= b.n && gross(g) && !g.weg) { e.war('geschmolzen'); e.brich(g, b.b, b.d); e.weh(g, b.a, 'held'); } if (c && n >= c.n) g.brandm = { nr: g.nr, bis: e.zeit + c.d }; this.heize(e, 4);
  },
  tod(e, g, held) { const a = e.k.drachenhort; if (a && held === e.h && hitze(e) >= a.n && e.jeder('hort', a.j) && e.einmal('drachenhort', a.m)) { e.war('drachenhort'); gold(e, g, 1); } },
  takt(e, dt) {
    const h = e.h, n = hitze(e), { feuerfest: a, schmiedehitze: b } = e.k; if (e.zeit - (e.z.warm ?? 0) > 2.5) e.z.hitze = Math.max(0, n - 8 * dt); if (n >= e.w.v) { if (a) { if (h.lp < h.maxLp) { e.war('feuerfest'); h.lp = Math.min(h.maxLp, h.lp + h.maxLp * a.a * dt); } } else if (h.lp > h.maxLp * 0.15) h.lp -= h.maxLp * e.w.b * dt; }
    if (b) { const t = e.tuerme(h, b.r), m = Math.floor(n / b.n); if (t.length && m) { e.war('schmiedehitze'); e.boost('schmiedehitze', t, 'schaden', m * b.a, 0.4); } }
  },
  turm(e, t, g, menge) { const a = e.k.brandmarke; if (a && menge > 0 && g.brandm?.nr === g.nr && g.brandm.bis > e.zeit) { e.war('brandmarke'); e.h.kette.abgeleitet(g, menge * a.a); } },
  schutz(e) { const a = e.k.gluehendehaut, n = a ? Math.floor(hitze(e) / a.n) : 0; if (n) e.war('gluehendehaut'); return n ? n * a.a : 0; },
  schmerz(e, von) { const a = e.k.funkenblut; if (a && von) { e.war('funkenblut'); e.weh(von, a.a); this.heize(e, a.n); } },
  faengt(e, q) { const a = e.k.ausderasche; if (!a || q !== e.h || hitze(e) < a.n || !e.einmal('ausderasche')) return false; e.war('ausderasche'); q.lp = q.maxLp * a.a; q.schutzBis = e.zeit + 1; e.z.hitze = 0; e.wort(q, 'Aus der Asche', '#ff7a2a'); e.knall(q, a.r, 2, { stark: 3, farbe: '#ff7a2a', bild: { ring: true } }); return true; },
  welle(e) { const a = e.k.drachenei; if (!a) return; const n = e.buch.ei = Math.min(99, (e.buch.ei ?? 0) + 1); if (n <= a.n) { e.lege('ei', { x: e.h.x + 0.6, y: e.h.y + 0.5 }, { max: 1, form: 'ei', gross: 1 + n * 0.12, farbe: '#ff9a4a' }); return; } for (const d of e.von('ei')) e.nimm(d); e.war('drachenei'); if (n === a.n + 1) e.wort(e.h, 'Es schlüpft!', '#ff9a4a'); e.rufe('drache', { x: e.h.x + 0.8, y: e.h.y }, 999, a.a * (1 + Math.min(a.m, n - a.n) * a.b), { gross: 0.45 + Math.min(a.m, n - a.n) * 0.02, flaeche: 0.8, luft: true }); },
};

// ---------- Quill ----------
const ZUTAT = { ohne: 'kraut', leicht: 'wurzel', mittel: 'wurzel', schwer: 'erz', fest: 'erz', held: 'erz' }, FARBE = { kraut: '#ff8a3a', wurzel: '#7af09a', erz: '#c8c0ff' }, TRANK = { kraut: 'Feuertrank', wurzel: 'Heiltrank', erz: 'Krafttrank' };
const brauchtN = (e) => e.w.n - (e.k.destille ? 1 : 0);
const alchemistin = {
  stand: (e) => [Math.min(brauchtN(e), e.z.topf?.length ?? 0), brauchtN(e), FARBE[e.z.topf?.at(-1)] ?? '#9ae05a'],
  tod(e, g) {
    if (g.daten.ding || weit(g, e.h) > e.w.r) return; const { ausdempott: a, klebrigeflasche: b, destille: c, steinderweisen: d } = e.k, art = ZUTAT[g.daten.ruestung] ?? 'wurzel'; let n = c && gross(g) ? 3 : 1; if (a && e.s.zonen.some((z) => z.held === e.h && z.bruch && weit(z, g) <= z.r)) { n++; e.war('ausdempott'); e.knall(g, 1.1, a.a, { farbe: '#9ae05a' }); } if (b && g.klebt === g.nr) n++;
    if (d && e.offen('steinderweisen')) { e.z.tote = (e.z.tote ?? 0) + 1; if (gross(g) || e.z.tote >= d.n) { e.einmal('steinderweisen'); e.war('steinderweisen'); gold(e, g, d.g); e.ring(g, 1, '#ffd24a'); } } for (let i = 0; i < n; i++) this.wirf(e, art);
  },
  wirf(e, art) { const t = (e.z.topf ??= []); t.push(art); if (t.length < brauchtN(e)) return; if (e.k.destille) e.war('destille'); const z = {}; for (const q of t) z[q] = (z[q] ?? 0) + 1; e.z.topf = []; this.braue(e, Object.entries(z).sort((a, b) => b[1] - a[1])[0][0]); },
  braue(e, art) {
    const w = e.w, { hochprozentig: a, aetzendertrank: b, allesineinen: c, probeschluck: d, zielwassertrank: f } = e.k, alles = c && e.jeder('topf', c.j), k = alles ? 1.5 : 1; e.z.getraenke = (e.z.getraenke ?? 0) + 1; e.wort(e.h, alles ? 'Alles in einen Topf!' : TRANK[art], alles ? '#ffd24a' : FARBE[art]); if (alles) e.war('allesineinen');
    if (alles || art === 'kraut') { const g = e.dicht(1.6); if (g) e.knall(g, 1.6, w.a * k, { stark: 2, farbe: FARBE.kraut }); } if (alles || art === 'wurzel') for (const q of e.helden()) e.heile(q, w.b * k); if (alles || art === 'erz') { const t = staerkster(e, e.h, 99); if (t) { e.boost('krafttrank', [t], 'schaden', w.c * k, w.d); e.strahl(e.h, t, FARBE.erz, false); } }
    if (a) { const g = e.nah(e.h, 5)[0]; if (g) { e.war('hochprozentig'); e.strahl(e.h, g, '#ff8a3a', false); e.knall(g, 1.1, a.a, { farbe: '#ff8a3a' }); } } if (b) { const g = e.stark(99, e.alle.filter(gross)); if (g) { e.war('aetzendertrank'); e.strahl(e.h, g, '#9ae05a'); e.brich(g, b.b, b.d); e.weh(g, b.a); } } if (d) { e.war('probeschluck'); e.heile(e.h, d.a); e.schirm(e.h, d.b, d.d, 'schluck'); } if (f) { const t = e.tuerme(e.h, f.r); if (t.length) { e.war('zielwassertrank'); e.boost('zielwasser', t, 'schaden', f.a, f.d); } }
  },
  takt(e) { const a = e.k.vorrat_; if (a && e.alle.length >= a.n && e.einmal('vorrat_')) { e.war('vorrat_'); const l = e.alle.map((g) => ZUTAT[g.daten.ruestung] ?? 'wurzel'); this.braue(e, l.sort((x, y) => l.filter((q) => q === y).length - l.filter((q) => q === x).length)[0]); } },
  schmerz(e, von) { const { klebrigeflasche: a, allesaustrinken: b } = e.k; if (a && von && von.klebt !== von.nr) { von.klebt = von.nr; e.war('klebrigeflasche'); e.strahl(e.h, von, '#9ae05a', false); e.bremse(von, a.a, a.d); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('allesaustrinken')) { const n = e.z.topf?.length ?? 0; e.z.topf = []; e.war('allesaustrinken'); e.wort(e.h, 'Prost!', '#9ae05a'); e.heile(e.h, b.a + n * b.b); e.knall(e.h, 1.8, b.c, { stark: 2, farbe: '#9ae05a', bild: { glas: true } }); } },
  ende(e) { const a = e.k.zutatenhandel, n = a ? (e.z.topf?.length ?? 0) + Math.floor((e.z.getraenke ?? 0) / a.n) : 0; if (n) { e.war('zutatenhandel'); gold(e, e.h, n); } },
};

// ---------- Ilka ----------
const sechste = (e) => (e.z.lauter > 0 ? true : (e.z.kugel ?? 0) >= e.w.n - 1);
const scharfschuetzin = {
  stand: (e) => [e.w.n - Math.min(e.w.n, e.z.kugel ?? 0), e.w.n, sechste(e) ? '#ffd24a' : '#c8d0d8'],
  mehr(e, g, echt) { if (!echt) return 0; if (sechste(e)) return e.w.a; const a = e.k.vorletzte; return a && e.z.kugel === e.w.n - 2 ? a.a : 0; },
  schlag(e, g) { const war = sechste(e), n = e.z.kugel ?? 0; if (!war) { if (e.k.vorletzte && n === e.w.n - 2) e.war('vorletzte'); e.z.kugel = n + 1; return; } if (e.z.lauter > 0) e.z.lauter--; else e.z.kugel = 0; this.beste(e, g); },
  beste(e, g) {
    const h = e.h, { schrotkugel: a, silberkugel: b, kartenschuss: c, nachladedeckung: d, durchatmen: f, zielangesagt: z, kopfgeld: k, allemann: m } = e.k, p = { x: g.x, y: g.y }; e.s.melde('kunst', { form: 'wumms', x: p.x, y: p.y, r: 0.7, stark: 2, farbe: '#ffe0a0', flug: !!g.daten.flug }); if (k) { e.z.kopf = { nr: g.nr, bis: e.zeit + 0.6 }; if (g.weg) this.kopfgeld(e, g); }
    if (a) { e.war('schrotkugel'); e.knall(p, a.r, a.a, { stark: 2, farbe: '#ffe0a0', typ: 'held' }); } if (c) { const l = Math.hypot(p.x - h.x, p.y - h.y) || 1; e.war('kartenschuss'); e.bahn(h, { x: h.x + (p.x - h.x) / l * 30, y: h.y + (p.y - h.y) / l * 30 }, 0.5, c.a, { farbe: '#ffe0a0', typ: 'held' }); } if (b && gross(g) && !g.weg) { e.war('silberkugel'); e.brich(g, b.b, b.d); e.weh(g, b.a, 'held'); }
    if (d) { e.war('nachladedeckung'); e.z.deckung = 1; } if (f) { e.war('durchatmen'); if (h.lp < h.maxLp) e.heile(h, f.a); h.fuelleMana(f.n); } if (z) g.angesagt = { nr: g.nr, bis: e.zeit + z.d }; if (m) { let n = 0; for (const t of e.schuetzen(g, 8).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))) if (n < m.z && !g.weg && e.s.trifftBei(t, g) && e.schuss(t, m.a, g)) n++; if (n) e.war('allemann'); }
  },
  kopfgeld(e, g) { e.z.kopf = null; if (e.einmal('kopfgeld', e.k.kopfgeld.m)) { e.war('kopfgeld'); gold(e, g, 1); } },
  tod(e, g) { if (e.k.kopfgeld && e.z.kopf?.nr === g.nr && e.z.kopf.bis > e.zeit) this.kopfgeld(e, g); },
  turm(e, t, g, menge) { if (!(menge > 0)) return; const { zielangesagt: a, geteiltemunition: b } = e.k; if (a && g.angesagt?.nr === g.nr && g.angesagt.bis > e.zeit) { e.war('zielangesagt'); e.h.kette.abgeleitet(g, menge * a.a); } if (b && staerkster(e, e.h, b.r) === t && e.jeder('mit', e.w.n)) { e.war('geteiltemunition'); e.strahl(t, g, '#ffe0a0', false); e.h.kette.abgeleitet(g, menge * b.a); } },
  weicht(e) { if (!e.z.deckung) return false; e.z.deckung = 0; return true; },
  schmerz(e, von) { const { ausderhuefte: a, totgestellt: b } = e.k; if (a && von && e.pause('huefte', a.p)) { e.war('ausderhuefte'); e.strahl(e.h, von, '#ffe0a0'); e.weh(von, 1 + e.w.a, 'held'); if (!von.weg) { if (!boss(von)) e.schieb(von, 1); this.beste(e, von); } } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('totgestellt')) { e.war('totgestellt'); e.h.schutzBis = Math.max(e.h.schutzBis ?? 0, e.zeit + b.d); e.z.lauter = b.n; e.wort(e.h, 'Totgestellt', '#c8d0d8'); } },
};

// ---------- Hilda ----------
const zeichenplatz = (e) => e.w.n + (e.k.zweitermeissel?.n ?? 0), steine = (e) => e.von('zeichen');
const steinmetzin = {
  bleibt: ['zeichen'], stand: (e) => [Math.min(zeichenplatz(e), e.buch.zeichen?.length ?? 0), zeichenplatz(e), '#e0c89a'], geladen(e) { this.zeige(e); },
  zeige(e) { for (const d of steine(e)) e.nimm(d); const l = e.buch.zeichen = (e.buch.zeichen ?? []).filter((o) => e.s.tuerme.some((t) => wo(t) === o)); for (const o of l) { const t = e.s.tuerme.find((q) => wo(q) === o); e.lege('zeichen', t, { max: 14, t, ring: 0.5, hell: 0.5, farbe: '#e0c89a' }); } },
  welle(e) {
    this.zeige(e); const l = e.buch.zeichen, { zweitermeissel: a, billigemauern: b, steinwaechter: c } = e.k; for (let i = 0; i < (a ? 2 : 1) && l.length < zeichenplatz(e); i++) { const t = e.s.tuerme.filter((q) => !q.daten.boden && !q.daten.held && !l.includes(wo(q)) && weit(q, e.h) <= 5).sort((x, y) => weit(x, e.h) - weit(y, e.h))[0]; if (!t) break; l.push(wo(t)); e.wort(t, 'Zeichen', '#e0c89a'); if (i) e.war('zweitermeissel'); } this.zeige(e);
    if (b) { const n = Math.min(b.m, Math.floor(e.s.tuerme.filter((t) => t.art === 'barrikade').length / b.n)); if (n) { e.war('billigemauern'); gold(e, e.h, n); } } if (c && l.length >= c.n) { const d = steine(e).sort((x, y) => weit(x, e.h) - weit(y, e.h))[0]; e.war('steinwaechter'); e.wort(d, 'Steinwächter', '#e0c89a'); e.rufe('golem', e.wegbei(d) ?? d, 999, c.a, { gross: 1.1, stein: true }); }
  },
  wirf(e, d, faktor = 1) {
    const { tiefgemeisselt: a, ecksteine: b, staubfrei: c } = e.k, l = e.nah(d, 1.6).slice(0, a?.z ?? 1); if (!l.length) return false; if (a) e.war('tiefgemeisselt'); if (c && weit(d, e.h) <= c.r && e.h.lp < e.h.maxLp) { e.war('staubfrei'); e.h.heile(e.h.maxLp * c.a); }
    for (const g of l) { e.s.melde('kunst', { form: 'splitter', x: d.x, y: d.y, zx: g.x, zy: g.y, farbe: '#e0c89a' }); let n = e.w.a * faktor * (1 + (a?.a ?? 0)); if (b && gross(g)) { e.war('ecksteine'); e.brich(g, b.b, b.d); n *= 1 + b.a; } e.weh(g, n, 'held'); } return true;
  },
  takt(e) {
    const schnell = e.z.mauer > e.zeit, a = e.k.guterstein; for (const d of steine(e)) if ((d.wirft ?? 0) <= e.zeit && this.wirf(e, d)) d.wirft = e.zeit + (schnell ? 0.4 : e.w.p);
    if (a) { const l = steine(e), t = e.s.tuerme.filter((q) => q.daten.typ && !q.daten.held && l.some((d) => Math.abs(d.t.kx - q.kx) + Math.abs(d.t.ky - q.ky) <= 1)); if (t.length) { e.war('guterstein'); e.boost('guterstein', t, 'schaden', a.a, 0.4); } }
  },
  zauber(e, i) { const a = e.k.alleaufeinmal; if (i === 0 && a) for (const d of steine(e)) if (e.nah(d, a.r).length) { e.war('alleaufeinmal'); e.knall(d, a.r, a.a, { farbe: '#e0c89a', typ: 'held', bild: { fels: true } }); } },
  turm(e, t, g, menge) { const a = e.k.wappen; if (!a || !(menge > 0) || !steine(e).some((d) => d.t === t) || !e.jeder(`wappen${wo(t)}`, a.j)) return; e.war('wappen'); e.ring(g, 0.5, '#e0c89a'); if (!boss(g)) e.halte(g, a.d); e.h.kette.abgeleitet(g, menge * a.a); },
  schutz(e) { const a = e.k.ruecken, n = a ? steine(e).filter((d) => weit(d, e.h) <= a.r).length : 0; if (n) e.war('ruecken'); return n ? Math.min(a.m, n * a.a) : 0; },
  schmerz(e, von) { const { zurueckgeprallt: a, eingemauert: b } = e.k; if (a && von && !boss(von) && steine(e).some((d) => weit(d, e.h) <= 2) && e.pause('geprallt', a.p)) { e.war('zurueckgeprallt'); e.halte(von, a.d); e.ring(von, 0.5, '#e0c89a'); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('eingemauert')) { e.war('eingemauert'); e.h.schutzBis = Math.max(e.h.schutzBis ?? 0, e.zeit + b.d); e.z.mauer = e.zeit + b.d; e.wort(e.h, 'Eingemauert', '#e0c89a'); e.lege('mauer', e.h, { max: 1, dauer: b.d, form: 'fels', gross: 2, ring: 0.9 }); } },
};

// ---------- Juno ----------
const bilder = (e) => e.s.schatten.aktiv.filter((q) => q.held === e.h && !q.weg && q.figur === 'spiegelbild');
const spiegelfechterin = {
  stand: (e) => [Math.min(6, bilder(e).length), 6, '#c8e0ff'],
  zauber(e, i) { if (i === 1 || i === 2) return; e.spaeter(0.15, () => { for (const b of bilder(e).slice(0, 6)) if (e.nah(b, e.w.r).length) e.knall(b, e.w.r, e.w.a, { stark: 1, farbe: '#c8e0ff', typ: 'held', bild: { glas: true } }); }); },
  takt(e) {
    const { zerbrochen: a, vonzweiseiten: b, zurueckzuihr: c, glanzlicht: d, zugeblinzelt: f, fremdesbild: k } = e.k, l = bilder(e), vor = e.z.bilder ?? new Map(), jetzt = new Map(); for (const q of l) { q.eigenNr ??= (e.z.nr = (e.z.nr ?? 0) + 1); jetzt.set(q.eigenNr, { x: q.x, y: q.y }); if (f && !vor.has(q.eigenNr)) { let n = 0; for (const t of e.schuetzen(q, 4)) if (n < f.z && e.schuss(t, f.a)) n++; if (n) { e.war('zugeblinzelt'); e.ring(q, 0.6, '#c8e0ff'); } } }
    for (const [nr, p] of vor) if (!jetzt.has(nr)) { if (a) { e.war('zerbrochen'); e.knall(p, a.r, a.a, { stark: 2, farbe: '#c8e0ff', typ: 'held', bild: { glas: true } }); } if (c) { e.war('zurueckzuihr'); e.heile(e.h, c.a); e.h.fuelleMana(c.n); } } e.z.bilder = jetzt;
    if (b) for (const g of e.alle) if (gross(g) && [e.h, ...l].filter((q) => weit(q, g) <= 1.7).length > 1) { e.war('vonzweiseiten'); e.mal(g, b.a, 0.4); } if (d && l.length) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((q) => weit(q, t) <= d.r)); if (t.length) { e.war('glanzlicht'); e.boost('glanzlicht', t, 'schaden', d.a, 0.4); } }
    if (k && e.offen('fremdesbild')) { const z = e.nah(e.h, 4), g = z.length >= 3 || z.some(gross) ? e.stark(99, z.filter(boden)) : null; if (g) { e.einmal('fremdesbild'); e.war('fremdesbild'); e.wort(g, 'Fremdes Spiegelbild', '#c8e0ff'); e.rufe(g.art, { x: e.h.x + 0.7, y: e.h.y }, k.d, k.a, { gross: boss(g) ? 0.7 : 1 }); } }
    const m = e.k.gespiegelterturm; if (m && (!e.z.turm || !e.s.tuerme.includes(e.z.turm))) { e.z.turm = staerkster(e, e.h, m.r); if (e.z.turm) e.lege('turmbild', e.z.turm, { max: 1, ring: 0.65, hell: 0.7, farbe: '#c8e0ff' }); }
  },
  schlag(e) { const a = e.k.gleichtakt_; if (!a || !e.jeder('gleich', a.j)) return; for (const b of bilder(e)) { const g = e.stark(99, e.nah(b, 1.8)); if (g) { e.war('gleichtakt_'); e.strahl(b, g, '#c8e0ff', false); e.weh(g, a.a, 'held'); } } },
  turm(e, t, g, menge) { const a = e.k.gespiegelterturm; if (a && e.z.turm === t && menge > 0 && e.jeder('spiegelschuss', a.j)) { e.war('gespiegelterturm'); e.s.melde('kunst', { form: 'schuss', x: t.x + 0.3, y: t.y + 0.2, zx: g.x, zy: g.y, flug: !!g.daten.flug, farbe: '#c8e0ff' }); e.h.kette.abgeleitet(g, menge); } },
  tod(e, g) { const a = e.k.eintrittsgeld; if (a && bilder(e).some((q) => weit(q, g) <= 2) && e.jeder('eintritt', a.j) && e.einmal('eintrittsgeld', a.m)) { e.war('eintrittsgeld'); gold(e, g, 1); } },
  schutz(e) { const a = e.k.welcheistes, n = a ? Math.min(5, bilder(e).length) : 0; if (n) e.war('welcheistes'); return n ? n * a.a : 0; },
  weicht(e) { const a = e.k.eingesprungen; if (!a) return false; const b = bilder(e)[0]; if (!b || !e.pause('eingesprungen', a.p)) return false; e.war('eingesprungen'); e.strahl(e.h, b, '#c8e0ff', false); return true; },
  faengt(e, q) { const a = e.k.nureinbild; if (!a || q !== e.h) return false; const b = bilder(e)[0]; if (!b || !e.einmal('nureinbild')) return false; e.war('nureinbild'); q.lp = q.maxLp * a.a; q.x = b.x; q.y = b.y; q.weg = []; q.ziel = null; q.schutzBis = e.zeit + 0.8; b.rest = 0; e.wort(q, 'Nur ein Bild', '#c8e0ff'); e.ring(q, 1.3, '#c8e0ff'); return true; },
};
export default { bardin, drachenblut, alchemistin, scharfschuetzin, steinmetzin, spiegelfechterin };
