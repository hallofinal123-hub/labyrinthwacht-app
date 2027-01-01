// Eigenheiten: Mirelle (Drei Rollen), Alva (Volk), Koro (Gebrannt, glasiert, roh), Bento (Türme mit Polen), Vela (Farbiges Glas), Enna (Die Karte).
import { boden, boss, gross, neben, weit } from '../eigenheit.js';
import { geladen, huelle, neuePlatte, platten, pole, verglast } from '../kuenste10.js';
import { zeichen } from '../kuenste8.js';

// ---------- Mirelle ----------
const ROLLE = [['Held', '#ffd24a'], ['Schurke', '#b07aff'], ['Narr', '#ff8ab0']];
const puppen = (e) => e.s.schatten.aktiv.filter((q) => q.held === e.h && !q.weg), fuehrt = (e, g) => (e.h.faeden ?? []).some((f) => f.g === g && f.nr === g.nr);
const marionette = (e, p, d) => e.rufe('marionette', p, d, 0.6);
const puppenspielerin = {
  stand: (e) => [(e.z.rolle ?? 0) % 3, 3, ROLLE[(e.z.rolle ?? 0) % 3][1]],
  zauber(e, i) { if (i !== 0 && i !== 3) return; e.spaeter(0.05, () => { for (const f of e.h.faeden ?? []) if (!f.rolle) this.besetze(e, f); }); },
  besetze(e, f) {
    const n = e.z.rolle = (e.z.rolle ?? 0) + 1, art = (n - 1) % 3, g = f.g, [name, farbe] = ROLLE[art], { slapstick: a, intrige: b, szenenapplaus: c, premiere: d } = e.k; f.rolle = art + 1; e.wort(g, name, farbe); const l = e.nah(g, 2).filter((q) => q !== g);
    if (art === 0) { const z = e.stark(99, l); if (z) { e.strahl(g, z, farbe); e.weh(z, e.w.a); } f.naechst = e.zeit + 1; } if (art === 1) { for (const q of l) e.brich(q, e.w.b, 4); e.ring(g, 2, farbe); if (b) { const z = e.stark(99, e.nah(g, b.r).filter((q) => q !== g)); if (z) { e.war('intrige'); e.mal(z, b.a, b.d); } } }
    if (art === 2) { for (const q of e.nah(g, 1.6)) if (q !== g && !gross(q)) e.halte(q, e.w.s); if (a) { e.war('slapstick'); e.knall(g, a.r, a.a, { stark: 2, farbe }); } } if (c) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('szenenapplaus'); e.heile(q, c.a); } }
    if (d && n % 3 === 0) { e.war('premiere'); e.boost('premiere', e.tuerme(e.h, d.r), 'tempo', d.a, d.d); }
  },
  takt(e) {
    const { hauptrolle: a, bosspuppe: b } = e.k; if (a) for (const f of e.h.faeden ?? []) if (f.rolle === 1 && f.naechst <= e.zeit) { f.naechst = e.zeit + 1; const z = e.stark(99, e.nah(f.g, 2).filter((q) => q !== f.g)); if (z) { e.war('hauptrolle'); e.strahl(f.g, z, '#ffd24a', false); e.weh(z, a.a); } }
    if (b) { const g = e.alle.find(boss); e.z.boss = g ?? null; const d = e.von('puppe')[0]; if (!g && d) e.nimm(d); if (g && !d) e.lege('puppe', { x: e.h.x + 0.8, y: e.h.y }, { max: 1, form: 'puppe', gross: 1.1 }); else if (g && d) { d.x = e.h.x + 0.8; d.y = e.h.y; } }
  },
  schlag(e, g, menge) { const a = e.k.bosspuppe, b = e.z.boss; if (a && b && !b.weg && g !== b && menge > 0) { e.war('bosspuppe'); e.h.kette.abgeleitet(b, menge * a.a); } },
  weicht(e, von) { const a = e.k.stellvertreter; if (!a || !von) return false; const q = puppen(e)[0]; if (!q || !e.pause('stellvertreter', a.p)) return false; e.war('stellvertreter'); e.strahl(e.h, q, '#ff8ab0', false); return true; },
  schmerz(e) { const a = e.k.eisernervorhang; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('eisernervorhang')) return; e.war('eisernervorhang'); e.wort(e.h, 'Vorhang!'); e.ring(e.h, a.r); for (const g of e.nah(e.h, a.r)) e.halte(g, boss(g) ? a.d / 3 : a.d); for (const v of [-0.7, 0.7]) marionette(e, { x: e.h.x + v, y: e.h.y + 0.5 }, 10); },
  turm(e, t, g, menge) { const a = e.k.scheinwerfer; if (a && menge > 0 && (fuehrt(e, g) || g.fadenBis > e.zeit)) { e.war('scheinwerfer'); e.h.kette.abgeleitet(g, menge * a.a); } },
  tod(e, g) { const a = e.k.kostuem; if (a && g.fadenBis > e.zeit && puppen(e).length < 8) { e.war('kostuem'); marionette(e, g, a.d); } },
};

// ---------- Alva ----------
const volk = (e) => e.buch.volk ?? e.w.n;
const flieg = (e, p, g, n, mehr = 0) => { if (!g || g.weg) return; const faktor = e.w.a * n * (1 + mehr); for (let i = 0; i < Math.min(4, n); i++) e.s.melde('kunst', { form: 'biene', x: p.x + (i - 1.5) * 0.15, y: p.y, zx: g.x, zy: g.y, flug: !!g.daten.flug, farbe: '#ffc84a' }); if (e.k.wegweisertanz) (g.stich ??= {}, g.stich.nr = g.nr, g.stich.bis = e.zeit + e.k.wegweisertanz.d); e.weh(g, faktor); };
const imkerin = {
  ultende(e) { const a = e.k.heimflug; if (!a || !e.alle.length) return; e.war('heimflug'); for (let i = 0; i < a.z; i++) e.spaeter(i * 0.35, () => { const l = e.nah(e.h, 6), r = l.length ? l : e.alle; if (r.length) flieg(e, e.h, r[i % r.length], volk(e)); }); },
  stand: (e) => [volk(e), e.w.m, '#ffc84a'],
  takt(e) {
    const schwarm = e.k.schwarmzeit, l = e.alle; if (schwarm && l.length >= schwarm.n && e.einmal('schwarmzeit')) { e.war('schwarmzeit'); e.z.rausch = e.zeit + schwarm.d; e.wort(e.h, 'Sie schwärmen!', '#ffc84a'); e.ring(e.h, 2.5, '#ffc84a'); }
    const b = e.k.bienenstock; if (b) { const t = e.tuerme(e.h, b.r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0], d = e.von('stock')[0]; if (d && d.t !== t) e.nimm(d); if (t && d?.t !== t) e.lege('stock', t, { max: 1, form: 'korb', hoch: 1.3, gross: 0.8, t, ring: 0.6 }); }
    if (!l.length || !e.pause('flug', e.w.p / (e.z.rausch > e.zeit ? 3 : 1))) return; this.los(e, volk(e));
  },
  los(e, n) {
    const { stachelrausch: a, ausschwaermen: b, hornissen: c, honigverband: d } = e.k, nah = e.nah(e.h, 5), r = nah.length ? nah : e.alle, dick = c && r.find(boss) || c && r.find(gross), z = b ? r.slice(0, Math.min(b.z, n)) : [dick || r[0]]; if (!z[0]) return; if (b) e.war('ausschwaermen'); const m = (e.z.stiche ??= new Map());
    for (const g of z) { const k = m.get(g.nr) ?? 0; m.set(g.nr, k + 1); let mehr = b ? b.a : 0; if (a && k) { e.war('stachelrausch'); mehr += Math.min(a.m, k) * a.a; } if (c && gross(g)) { e.war('hornissen'); mehr += c.a; } flieg(e, e.h, g, n / z.length, mehr); }
    if (d && e.jeder('honigverband', d.j)) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('honigverband'); e.heile(q, d.a); } }
  },
  schmerz(e, von) { const a = e.k.wachbienen; if (a && von && e.pause('wachbienen', a.p)) { e.war('wachbienen'); flieg(e, e.h, von, volk(e) / 2); } },
  faengt(e, q) { if (q !== e.h) return false; const a = e.k.umdiekoenigin; if (a && volk(e) > a.v && e.einmal('umdiekoenigin')) { e.war('umdiekoenigin'); e.buch.volk = volk(e) - a.v; q.lp = q.maxLp * a.a; e.wort(q, `-${a.v} Bienen`, '#ffc84a'); e.ring(q, 2, '#ffc84a'); return true; } e.buch.volk = Math.max(1, volk(e) - e.w.v); return false; },
  tod(e) { const a = e.k.tracht; if (a && (e.z.tote = (e.z.tote ?? 0) + 1) % a.n === 0 && e.offen('tracht', a.m) && volk(e) < e.w.m) { e.einmal('tracht', a.m); e.war('tracht'); e.buch.volk = volk(e) + 1; e.wort(e.h, '+1 Biene', '#ffc84a'); } },
  welle(e) { if (e.z.alt?.lief) e.buch.volk = Math.min(e.w.m, volk(e) + 1); e.z.lief = true; const a = e.k.honigglas, n = a ? Math.floor(volk(e) / a.n) : 0; if (n) { e.war('honigglas'); e.s.gold += n; e.wort(e.h, `+${n} Gold`, '#ffd24a'); } },
  turm(e, t, g, menge) { const { wegweisertanz: a, bienenstock: b } = e.k; if (a && menge > 0 && g.stich?.nr === g.nr && g.stich.bis > e.zeit) { e.war('wegweisertanz'); e.h.kette.abgeleitet(g, menge * a.a); } if (b && e.von('stock')[0]?.t === t && e.jeder('stock', b.j)) { e.war('bienenstock'); flieg(e, t, g, b.z); } },
};

// ---------- Koro ----------
const ART = [['gebrannt', '#ff8a4a'], ['glasiert', '#7ae0d0'], ['roh', '#c8a078']];
const tonwaechter = {
  ultende(e) { const a = e.k.polterabend; if (!a) return; e.war('polterabend'); for (let i = 0; i < a.z * 3; i++) e.spaeter(i * 0.3, () => this.brich(e, i % 3)); },
  stand: (e) => [(e.z.bruch ?? 0) % 3, 3, ART[(e.z.bruch ?? 0) % 3][1]],
  kunst(e, art, { n }) { if (art === 'zerbricht') for (let i = 0; i < n; i++) { const k = (e.z.bruch ?? 0) % 3; e.z.bruch = (e.z.bruch ?? 0) + 1; e.spaeter(i * 0.25, () => this.brich(e, k)); } },
  brich(e, k) {
    const h = e.h, p = { x: h.x, y: h.y }, farbe = ART[k][1], { gluehendescherben: a, scherbenkranz: b, faustkeil: c, meisterstueck: d, lehmpackung: f, tonkrieger: q, werkstuecke: w, glasurriss: r } = e.k, l = e.nah(p, 1.7).filter(boden);
    if (r) for (const g of l) g.riss = { nr: g.nr, bis: e.zeit + r.d }; if (k === 0) { e.knall(p, 1.7, e.w.a, { stark: 2, farbe, nur: boden, bild: { fels: true } }); if (a) { e.war('gluehendescherben'); e.zone(p, 1.5, a.d, a.a, { farbe }); } }
    if (k === 1) { e.schirm(h, e.w.b, e.w.d, 'glasur'); e.ring(p, 1.2, farbe); } if (k === 2) { for (const g of l) e.bremse(g, e.w.c, e.w.d); e.ring(p, 1.7, farbe); if (f) { const z = e.helden(f.r).filter((z) => z.lp < z.maxLp); if (z.length) e.war('lehmpackung'); for (const o of z) e.heile(o, f.a); } }
    if (b) { const z = e.nah(p, 3).slice(0, b.z); if (z.length) e.war('scherbenkranz'); for (const g of z) { e.strahl(p, g, farbe, false); if (r) g.riss = { nr: g.nr, bis: e.zeit + r.d }; e.weh(g, b.a, 'held'); } } if (c) { const g = e.stark(2.2, e.alle.filter(gross)); if (g) { e.war('faustkeil'); e.brich(g, c.n, 5); e.weh(g, c.a, 'held'); } }
    if (w) { const t = e.tuerme(h, w.r, 1); if (t.length) { e.war('werkstuecke'); e.boost(`werk${k}`, t, ['schaden', 'weite', 'tempo'][k], k === 1 ? w.b : w.a, w.d); } }
    if (q && e.jeder('krieger', q.n)) { e.war('tonkrieger'); e.rufe('golem', { x: h.x + 0.8, y: h.y + 0.4 }, q.d, q.a, { ton: true, gross: 0.8 }); } if (d && k === 2) { e.war('meisterstueck'); e.wort(p, 'Meisterstück!', '#ffd24a'); e.knall(p, d.r, d.a, { stark: 3, farbe: '#ff8a4a', nur: boden, bild: { ring: true } }); e.spaeter(0.1, () => neuePlatte(h)); }
  },
  takt(e) { const a = e.k.lehmgrube; if (!a || platten(e.h) >= 3) return; if (e.z.lehm === undefined) { const n = e.s.tuerme.filter((t) => weit(t, e.h) <= a.r).length; e.z.lehm = e.zeit + Math.max(5, a.p - n * a.s); } if (e.z.lehm <= e.zeit) { e.z.lehm = undefined; e.war('lehmgrube'); neuePlatte(e.h); } },
  zauber(e, i) { const a = e.k.grosserbrand; if (a && i === 3) { const t = e.tuerme(e.h, a.r); if (t.length) { e.war('grosserbrand'); e.boost('grosserbrand', t, 'schaden', a.a * 3, a.d); } } },
  schutz(e) { const a = e.k.plattenpanzer, n = a ? platten(e.h) : 0; if (n) e.war('plattenpanzer'); return n ? n * a.a : 0; },
  schmerz(e, von) { const a = e.k.hohlerklang; if (a && von && platten(e.h) <= 1 && !boss(von) && e.pause(`klang${von.nr}`, a.p)) { e.war('hohlerklang'); e.halte(von, a.d); e.ring(von, 0.7); } },
  weicht(e, von) { const a = e.k.tonkrieger, q = a && von && puppen(e).find((z) => z.ton); if (!q || !e.pause('tonfang', a.p)) return false; e.strahl(e.h, q, '#c8a078', false); return true; },
  turm(e, t, g, menge) { const a = e.k.glasurriss; if (a && menge > 0 && g.riss?.nr === g.nr && g.riss.bis > e.zeit) { e.war('glasurriss'); e.h.kette.abgeleitet(g, menge * a.a); } },
};

// ---------- Bento ----------
const turmpol = (t) => ((t.kx + t.ky) % 2 ? -1 : 1), PLUS = '#ff6a5a', MINUS = '#5aa8ff';
const polschmied = {
  ultende(e) { const a = e.k.umspannwerk; if (!a) return; let m = 0; for (const t of e.tuerme(e.h, e.w.r)) if (m < a.z && e.schuss(t, a.a)) { m++; e.strahl(e.h, t, turmpol(t) > 0 ? PLUS : MINUS); } if (m) e.war('umspannwerk'); },
  stand: (e) => [Math.min(8, e.alle.filter((g) => geladen(e.s, g)).length), 8],
  turm(e, t, g, menge) {
    if (!(menge > 0) || weit(t, e.h) > e.w.r) return; const p = geladen(e.s, g), { ueberschlagend: a, ueberspannung: b, antrieb: c, nachgeladen: d } = e.k; if (!p) return; if (p === turmpol(t)) { if (d) { const q = g.voll?.nr === g.nr ? g.voll : g.voll = { nr: g.nr, n: 0 }; q.n = Math.min(d.m, q.n + 1); } return; }
    e.h.kette.abgeleitet(g, menge * e.w.a); if (e.pause(`funke${g.nr}`, 0.3)) e.strahl(t, g, '#c8f0ff', false); if (c) { e.war('antrieb'); e.boost(`antrieb-${t.kx},${t.ky}`, [t], 'tempo', c.a, c.d); }
    if (a && e.pause('sprung', 0.3)) { const n = e.nah(g, 3).find((q) => q !== g && geladen(e.s, q)); if (n) { e.war('ueberschlagend'); e.strahl(g, n, '#9ae0ff', false); e.weh(n, a.a); } } if (b && gross(g) && !g.weg) { const m = (e.z.spannung ??= new Map()), n = (m.get(g.nr) ?? 0) + 1; m.set(g.nr, n % b.n); if (n >= b.n) { e.war('ueberspannung'); e.knall(g, 0.8, 0, { stark: 3, bild: { blitz: true } }); e.weh(g, b.a); } }
  },
  kunst(e, art, { a, b }) { if (art !== 'bogen') return; const { aufgeladen: q, wiederbelebung: w, nachgeladen: v } = e.k; if (v) for (const g of [a, b]) if (g.voll?.nr === g.nr && g.voll.n) { const n = g.voll.n; g.voll = null; if (!g.weg) { e.war('nachgeladen'); e.weh(g, n * v.a); } } if (q && e.pause('aufgeladen', q.p)) { let n = 0; for (const g of e.nah(a, 2.5)) if (n < q.z && g !== a && g !== b && !geladen(e.s, g)) { pole(e.s, g, n % 2 ? -1 : 1, 5); n++; } if (n) e.war('aufgeladen'); } if (w && e.h.lp < e.h.maxLp) { e.war('wiederbelebung'); e.heile(e.h, w.a); } },
  takt(e) {
    const { magnetfalle: a, gleichstrom: b } = e.k, feld = e.z.feld > e.zeit && e.k.schutzfeld; e.dinge = e.dinge.filter((d) => d.art !== 'pol'); for (const t of e.tuerme(e.h, e.w.r, 10)) e.lege('pol', t, { max: 10, ring: 0.5, hell: 0.35, farbe: turmpol(t) > 0 ? PLUS : MINUS });
    if (e.k.schrottmagnet) for (const g of e.alle) if (geladen(e.s, g)) (g.strom ??= {}, g.strom.nr = g.nr, g.strom.bis = e.zeit + 1.5);
    if (a) { const l = e.alle.filter((g) => boden(g) && !boss(g) && geladen(e.s, g)).sort((x, y) => x.rest - y.rest); for (const v of l) { if ((e.uhren.get(`mag${v.nr}`) ?? 0) > e.zeit) continue; const h = l.find((q) => q.rest > v.rest + 1.2 && geladen(e.s, q) !== geladen(e.s, v) && weit(q, v) <= a.r); if (h && e.s.schiebe(v, Math.min(3, h.rest - v.rest), 9)) { e.pause(`mag${v.nr}`, a.p); e.war('magnetfalle'); e.strahl(v, h, '#c8f0ff'); break; } } }
    if (b) { const l = e.tuerme(e.h, e.w.r), t = l.filter((x) => l.some((y) => y !== x && turmpol(x) !== turmpol(y) && Math.abs(x.kx - y.kx) + Math.abs(x.ky - y.ky) === 1)); if (t.length) { e.war('gleichstrom'); e.boost('gleichstrom', t, 'schaden', b.a, 0.4); } }
    if (feld) { for (const q of e.helden(2.5)) e.schirm(q, feld.a, 0.4, 'feld'); for (const g of e.nah(e.h, 1.7)) if (boden(g) && !gross(g)) e.schieb(g, 1); }
  },
  schutz(e) { const a = e.k.wirbelstrom; if (!a) return 0; const n = e.nah(e.h, a.r).filter((g) => geladen(e.s, g)).length; if (n) e.war('wirbelstrom'); return Math.min(a.m, n * a.a); },
  schmerz(e, von) { const { abstossung: a, schutzfeld: b } = e.k; if (a && von && boden(von) && e.pause('abstossung', a.p)) { e.war('abstossung'); pole(e.s, von, e.jeder('pol', 2) ? 1 : -1, 5); e.schieb(von, 1); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('schutzfeld')) { e.war('schutzfeld'); e.z.feld = e.zeit + b.d; e.wort(e.h, 'Schutzfeld!'); e.lege('feld', e.h, { dauer: b.d, ring: 2.5, hell: 0.6 }); } },
  tod(e, g) { const a = e.k.schrottmagnet; if (!a || g.strom?.nr !== g.nr || g.strom.bis < e.zeit) return; if (e.jeder('schrott', a.n) && e.einmal('schrottmagnet', a.m)) { e.war('schrottmagnet'); e.s.gold += 1; e.wort(g, '+1 Gold', '#ffd24a'); } },
};

// ---------- Vela ----------
const farbeVon = (t) => (t.daten.bremse && !t.daten.boden ? 'blau' : t.daten.gift ? 'gruen' : 'rot'), FARBE = { blau: '#7ad0ff', gruen: '#8af05a', rot: '#ff9a5a' };
const glasblaeserin = {
  ultende(e) { const a = e.k.alleszerspringt; if (!a) return; const l = e.nah(e.h, a.r); if (!l.length) return; e.war('alleszerspringt'); e.ring(e.h, a.r, '#e8a8ff'); for (const g of l) { e.s.melde('kunst', { form: 'wumms', x: g.x, y: g.y, r: 0.7, stark: 2, farbe: '#e8a8ff', glas: true }); e.weh(g, a.a); if (!g.weg) { e.bremse(g, e.w.b, a.d); e.gift(g, e.w.g / 4, 4); } } },
  stand: (e) => [e.z.fenster?.size ?? 0, e.k.buntglasfenster?.n ?? 3],
  kunst(e, art, { p, q, g, turm, menge }) {
    if (art === 'ladung') { if (turm) { q.farbe = farbeVon(turm); q.zuletzt = turm; (q.farben ??= new Set()).add(q.farbe); } return; } if (art !== 'huelle') return;
    const { schichtglas: a, splitterregen: b, bleikristall: c, glasfigur: d, abgekuehlt: f, scherbenkleid: k, ofenglut: o, glasmurmel: m, buntglasfenster: z } = e.k, l = e.nah(p, q.r), farbe = FARBE[q.farbe];
    if (farbe) { e.ring(p, q.r, farbe); if (q.farbe === 'blau') for (const x of l) e.bremse(x, e.w.b, e.w.d); if (q.farbe === 'gruen') for (const x of l) e.gift(x, e.w.g / 3, 3); if (q.farbe === 'rot') for (const x of l) e.weh(x, e.w.a); } if (a && q.farben?.size > 1) { e.war('schichtglas'); for (const x of l) e.h.kette.abgeleitet(x, menge * a.a * (q.farben.size - 1)); }
    if (b) { const n = e.nah(p, q.r + 2.5).filter((x) => !l.includes(x)).slice(0, b.z); if (n.length) e.war('splitterregen'); for (const x of n) { e.strahl(p, x, farbe ?? '#e8a8ff', false); e.weh(x, b.a); } } if (c && gross(g) && !g.weg) { e.war('bleikristall'); e.weh(g, c.a + c.b * q.n); }
    if (d && q.n >= q.max && !g.weg && !boss(g)) { e.war('glasfigur'); e.halte(g, d.d); g.figur = { nr: g.nr, bis: e.zeit + d.d }; } if (f) for (const x of e.helden(f.r, p)) if (x.lp < x.maxLp) { e.war('abgekuehlt'); e.heile(x, f.a); } if (k) e.z.kleid = Math.min(k.m, (e.z.kleid ?? 0) + 1); if (o && q.zuletzt) { e.war('ofenglut'); e.boost(`glut-${q.zuletzt.kx},${q.zuletzt.ky}`, [q.zuletzt], 'schaden', o.a, o.d); }
    if (m && g.weg && (q.murmel ?? 0) < m.n) { const n = e.nah(p, 2.5).find((x) => x !== g && !verglast(e.s, x)); if (n) { e.war('glasmurmel'); e.spaeter(0.05, () => huelle(e.h, n, { dauer: 4, max: q.max, grund: q.grund, je: q.je, r: q.r, murmel: (q.murmel ?? 0) + 1 })); } }
    if (q.farbe) { const s = (e.z.fenster ??= new Set()); for (const x of q.farben) s.add(x); if (z && s.size >= z.n) { s.clear(); { e.war('buntglasfenster'); e.wort(e.h, 'Buntes Licht!'); e.boost('fenster', e.tuerme(e.h, 99), 'schaden', z.a, z.d); } } }
  },
  turm(e, t, g, menge) { const { glasfigur: a, brennpunkt: b } = e.k; if (a && g.figur?.nr === g.nr && g.figur.bis > e.zeit) { g.figur = null; e.wort(g, 'Klirr!', '#e8a8ff'); e.knall(g, a.r, a.a, { stark: 3, farbe: '#e8a8ff', bild: { glas: true } }); } if (b && menge > 0 && verglast(e.s, g)) { e.war('brennpunkt'); e.h.kette.abgeleitet(g, menge * b.a); } },
  weicht(e, von) { const a = e.k.scherbenkleid; if (!a || !von || !(e.z.kleid > 0)) return false; e.z.kleid--; e.war('scherbenkleid'); return true; },
  schmerz(e, von) { const { spiegelmaske: a, glaskaefig: b } = e.k; if (a && von && e.jeder('maske', a.j)) { e.war('spiegelmaske'); e.strahl(e.h, von, '#e8a8ff'); e.weh(von, a.a); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('glaskaefig')) { e.war('glaskaefig'); e.ring(e.h, b.r, '#e8a8ff'); for (const g of e.nah(e.h, b.r)) { huelle(e.h, g, { dauer: 3, max: 5, grund: e.h.schaden * 0.8, je: e.h.schaden * 0.15, r: 1.3 }); if (!gross(g)) e.halte(g, b.d); } } },
};

// ---------- Enna ----------
const karte = (e) => Math.min(e.w.m, e.buch.karte ?? 0);
const wegzeichnerin = {
  stand: (e) => [Math.floor(karte(e) / e.w.m * 10), 10, undefined, `${karte(e)} von ${e.w.m} Einträgen`],
  kunst(e, art, { g }) {
    if (art !== 'wiedersehen' || !g) return; const { kreidestaub: a, treffpunkt: b, kreidetuer: c } = e.k, n = karte(e); e.buch.karte = Math.min(e.w.m, n + 1); if (n && !g.weg) e.weh(g, n * e.w.a * 2.2, 'held');
    if (a && e.jeder('dick', a.j)) { const w = e.wegbei(g), q = w && (w.bahn[w.i + 1] ?? w.bahn[w.i - 1]); if (q) { const l = Math.hypot(q.x - w.x, q.y - w.y) || 1, dx = -(q.y - w.y) / l * 0.6, dy = (q.x - w.x) / l * 0.6; e.war('kreidestaub'); e.lege('strich', { x: w.x - dx, y: w.y - dy }, { max: 3, dauer: a.d, zx: w.x + dx, zy: w.y + dy, breit: 0.35, hell: 1.1, farbe: '#ffe45a', schon: new Set([g.nr]) }); } }
    if (b) { const t = e.schuetzen(g, 4)[0]; if (t && e.schuss(t, b.a, g)) e.war('treffpunkt'); } if (c && e.offen('kreidetuer')) { const p = zeichen(e.h).b ?? g, l = e.nah(p, 1.8).filter((q) => boden(q) && !boss(q)); if (l.length >= c.n) { e.einmal('kreidetuer'); e.war('kreidetuer'); e.wort(p, 'Zurück an den Anfang', '#ffe45a'); e.ring(p, 1.8, '#ffe45a'); for (const q of l) e.s.schiebe(q, c.f, 10); } }
  },
  takt(e, dt) {
    const { umkreist: a, heimvorteil: b, rastplatz: c, aussichtspunkt: d, genauekarte: f } = e.k; for (const s of e.von('strich')) for (const g of e.alle) if (boden(g) && !s.schon.has(g.nr) && neben(g, s.x, s.y, s.zx, s.zy) <= 0.35) { s.schon.add(g.nr); e.weh(g, e.k.kreidestaub?.a ?? 0.5, 'held'); }
    if (a && e.pause('umkreist', 1)) for (const m of e.h.acht?.marken?.values() ?? []) if (!m.g.weg && gross(m.g)) { e.war('umkreist'); e.ring(m.g, 0.7, '#ffe45a'); e.weh(m.g, a.a, 'held'); }
    const { a: p, b: q } = zeichen(e.h); if (!p || !q) return; if (b) for (const h of e.helden()) if (weit(h, p) <= b.r || weit(h, q) <= b.r) { e.war('heimvorteil'); e.schirm(h, b.a, 0.4, 'heim'); } if (c) for (const h of e.helden()) if (h.lp < h.maxLp && neben(h, p.x, p.y, q.x, q.y) <= 1.6) { e.war('rastplatz'); h.lp = Math.min(h.maxLp, h.lp + h.maxLp * c.a * dt); }
    if (d) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && (weit(t, p) <= d.r || weit(t, q) <= d.r)); if (t.length) { e.war('aussichtspunkt'); e.boost('aussicht', t, 'weite', d.a, 0.4); } } if (f) { const n = Math.floor(karte(e) / f.n), t = n ? e.tuerme(e.h, f.r) : []; if (t.length) { e.war('genauekarte'); e.boost('genauekarte', t, 'schaden', n * f.a, 0.4); } }
  },
  schmerz(e) { const a = e.k.falscherweg, h = e.h; if (!a || h.lp >= h.maxLp * a.u) return; const p = zeichen(h).a; if (!p || !e.einmal('falscherweg')) return; e.war('falscherweg'); for (const g of e.nah(h, 2)) e.halte(g, boss(g) ? a.d / 3 : a.d); e.wort(h, 'Falsche Fährte!'); e.strahl(h, p); h.x = p.x; h.y = p.y; h.weg = []; h.ziel = null; },
};
export default { puppenspielerin, imkerin, tonwaechter, polschmied, glasblaeserin, wegzeichnerin };
