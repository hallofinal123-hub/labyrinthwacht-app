// Eigenheiten: Bjarn (Der liegende Hammer), Syra (Drei Pfeile), Orlan (Entladungen), Edda (Heiliger Boden), Vex (Aufbrechen), Liora (Gebete).
import { boden, boss, gross, neben, weit } from '../eigenheit.js';

// ---------- Bjarn ----------
const hammer = (e) => e.von('hammer')[0];
const krieger = {
  stand: (e) => (hammer(e) ? [0, 2] : [Math.min(2, e.z.schwer ?? 0), 2]),
  zauber(e, i, g, l) {
    if (i === 0 && g) { const p = { x: g.x, y: g.y }, nr = g.nr; e.spaeter(0.35, () => this.landet(e, p, g.nr === nr && !g.weg ? g : null)); }
    const a = e.k.hammerruf, d = hammer(e); if (i === 4 && a && d) { e.war('hammerruf'); e.wort(e.h, 'Zurück!'); e.bahn(d, e.h, 0.7, a.a, { nur: boden, typ: 'held' }); this.hebe(e, 2); }
  },
  landet(e, p, g) {
    const { aufdenfuss: a, nachgeschmiedet: b } = e.k; e.lege('hammer', p, { max: 1, dauer: 999, form: 'hammer', gross: 1.2, holt: e.zeit + e.w.d, ab: e.zeit + 0.8 }); if (a && g && gross(g)) { e.war('aufdenfuss'); e.brich(g, a.n, a.d); e.bremse(g, a.b, a.d); }
    if (b) { const k = e.buch.schmiede ??= {}, t = e.tuerme(p, b.r).find((q) => (k[`${q.kx},${q.ky}`] ?? 0) < b.m); if (t) { const o = `${t.kx},${t.ky}`; k[o] = (k[o] ?? 0) + 1; e.war('nachgeschmiedet'); e.wort(t, `${k[o]} von ${b.m}`, '#ffb060'); e.ring(t, 0.6, '#ffb060'); } }
  },
  hebe(e, n = 1) { const d = hammer(e); if (!d) return; e.nimm(d); e.strahl(d, e.h, '#ffd88a', false); e.z.schwer = n; const { griffbereit: a, gleichmit: b } = e.k; if (a) { e.war('griffbereit'); e.heile(e.h, a.a); } if (b) { let m = 0; for (const t of e.schuetzen(e.h, 5)) if (m < b.z && e.schuss(t, b.a)) m++; if (m) e.war('gleichmit'); } },
  takt(e) {
    const d = hammer(e), { funkenschlag: a, amboss: b, nachgeschmiedet: c } = e.k; if (d) { if (a && e.pause('funken', 1)) { const l = e.knall(d, a.r, a.a, { farbe: '#ffd24a', nur: boden }); if (l.length) e.war('funkenschlag'); } if (d.holt <= e.zeit || (d.ab <= e.zeit && weit(d, e.h) <= 1)) this.hebe(e); }
    if (c && e.buch.schmiede) for (const [o, n] of Object.entries(e.buch.schmiede)) { const t = e.s.tuerme.find((q) => `${q.kx},${q.ky}` === o); if (t) e.boost(`schmiede-${o}`, [t], 'schaden', n * c.a, 0.4); } if (b && d) for (const g of e.s.umkreis(d.x, d.y, b.r)) g.amboss = e.zeit + 0.2;
  },
  mehr: (e, g, echt) => (echt && e.z.schwer && !hammer(e) ? e.w.a * e.z.schwer : 0),
  schlag(e, g) {
    const { wuchtschlag: a, standhalten: b, schlachtruf: c } = e.k; if (hammer(e)) return; if (e.z.schwer) { e.z.schwer = 0; e.s.melde('kunst', { form: 'wumms', x: g.x, y: g.y, r: 0.9, stark: 2, farbe: '#ffd88a' }); if (a) { e.war('wuchtschlag'); e.knall(g, a.r, a.a, { stark: 2, typ: 'held' }); } if (c) { e.war('schlachtruf'); for (const q of e.helden(c.r)) e.schirm(q, c.a, c.d, 'ruf'); } }
    if (b && !boss(g) && e.jeder('standhalten', b.j)) { e.war('standhalten'); e.halte(g, b.d); }
  },
  turm(e, t, g, menge) { const a = e.k.amboss; if (a && menge > 0 && g.amboss > e.zeit) { e.war('amboss'); e.h.kette.abgeleitet(g, menge * a.a); } },
  schutz(e) { const a = e.k.freiehand; if (!a || !hammer(e)) return 0; e.war('freiehand'); return a.a; },
  schmerz(e) { const a = e.k.hammerkreis; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('hammerkreis')) return; e.war('hammerkreis'); e.wort(e.h, 'Hammerkreis!'); for (const g of e.knall(e.h, a.r, a.a, { stark: 3, typ: 'held' })) if (!gross(g)) e.schieb(g, 2); e.schirm(e.h, a.b, a.d, 'kreis'); },
};

// ---------- Syra ----------
const pfeilart = (g) => (g.daten.flug ? 'feder' : g.daten.tempo >= 1.34 ? 'dorn' : 'spitz'), PFEIL = { feder: '#a8e0ff', dorn: '#8ae06a', spitz: '#ffd88a' };
const waldlaeufer = {
  stand: (e) => [e.z.arten?.size ?? 0, 3],
  schlag(e, g) {
    const art = pfeilart(g), { spitzpfeil: a, dornbusch: b, gestutzt: c, vollerkoecher: d, zweitluft: f, koecherbund: k } = e.k, w = e.w, s = (e.z.arten ??= new Set()); e.z.ziel = g.nr; g.pfeil = { nr: g.nr, art };
    if (art === 'feder') { e.weh(g, w.a, 'held'); if (c) { e.war('gestutzt'); e.bremse(g, c.a, c.d); g.stutz = { nr: g.nr, bis: e.zeit + c.d }; } } if (art === 'dorn') { e.bremse(g, w.b, w.d); if (b) { const l = e.nah(g, 1.5).filter((q) => q !== g).slice(0, b.z); if (l.length) e.war('dornbusch'); for (const q of l) { e.strahl(g, q, PFEIL.dorn, false); e.weh(q, b.a); e.bremse(q, w.b, w.d); } } } if (art === 'spitz') { e.brich(g, w.n, w.d); if (a && (gross(g) || g.daten.ruestung === 'schwer')) { e.war('spitzpfeil'); e.weh(g, a.a, 'held'); } }
    if (f && e.jeder('luft', f.j)) { e.war('zweitluft'); e.h.fuelleMana(f.n); e.h.heile(e.h.maxLp * f.a); } if (k && e.jeder('bund', k.j)) { const t = e.schuetzen(e.h, k.r)[0]; if (t && e.schuss(t, k.a, g)) e.war('koecherbund'); }
    if (d && e.z.voll) { e.z.voll = false; const l = Math.hypot(g.x - e.h.x, g.y - e.h.y) || 1, z = { x: e.h.x + (g.x - e.h.x) / l * 6, y: e.h.y + (g.y - e.h.y) / l * 6 }; e.war('vollerkoecher'); e.bahn(e.h, z, 0.45, d.a, { farbe: '#ffe8a0', typ: 'held' }); } s.add(art); e.z.gleich = e.z.letzt === art ? (e.z.gleich ?? 0) + 1 : 1; e.z.letzt = art; if (s.size >= 3 || (d && e.z.gleich >= d.n)) { s.clear(); e.z.gleich = 0; e.z.voll = true; }
  },
  turm(e, t, g, menge) { if (!(menge > 0)) return; const { pfeilzeichen: a, gestutzt: b } = e.k; if (a && g.nr === e.z.ziel) { e.war('pfeilzeichen'); e.h.kette.abgeleitet(g, menge * a.a); } if (b && g.stutz?.nr === g.nr && g.stutz.bis > e.zeit) e.h.kette.abgeleitet(g, menge * b.b); },
  tod(e, g, held) { const a = e.k.jagdbuch; if (!a || held !== e.h || g.daten.ding) return; const l = (e.buch.jagd ??= []); if (l.includes(g.art)) return; l.push(g.art); e.war('jagdbuch'); e.s.gold += a.g; e.wort(g, `Neu im Jagdbuch, +${a.g} Gold`, '#ffd24a'); },
  mehr: (e) => (e.k.jagdbuch ? (e.buch.jagd?.length ?? 0) * e.k.jagdbuch.a : 0),
  takt(e) {
    const a = e.k.falke; if (!a || !e.offen('falke', a.n) || (e.uhren.get('falke') ?? 0) > e.zeit) return; const z = e.dicht(1.5); if (!z || e.nah(z, 1.5).length < 3) return; const g = e.nah(z, 3).filter((q) => boden(q) && !gross(q)).pop(); if (!g) return; e.pause('falke', 5); e.einmal('falke', a.n); e.war('falke'); const p = { x: z.x, y: z.y }, nr = g.nr; e.halte(g, 0.7); e.wort(g, 'Falke!'); e.s.melde('kunst', { form: 'felsflug', x: g.x, y: g.y, zx: p.x, zy: p.y, dauer: 0.6, farbe: '#c8a070' });
    e.spaeter(0.6, () => { e.knall(p, 1.5, a.b, { stark: 2, typ: 'held' }); if (!g.weg && g.nr === nr) e.weh(g, a.a, 'held'); });
  },
  weicht(e) { const a = e.k.unterholz; if (a && e.zeit - (e.z.ruhe ?? 0) >= a.p) { e.z.ruhe = e.zeit; e.war('unterholz'); return true; } if (!(e.z.daneben > 0)) return false; e.z.daneben--; return true; },
  schmerz(e, von) { e.z.ruhe = e.zeit; const { warnpfeil: a, falkenschrei: b } = e.k; if (a && von && e.pause('warnpfeil', a.p)) { e.war('warnpfeil'); e.strahl(e.h, von, PFEIL.dorn); e.bremse(von, e.w.b, e.w.d); if (!boss(von)) e.halte(von, a.d); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('falkenschrei')) { e.war('falkenschrei'); e.wort(e.h, 'Kiii!'); e.ring(e.h, b.r); for (const g of e.nah(e.h, b.r)) e.halte(g, boss(g) ? b.d / 3 : b.d); e.z.daneben = b.n; } },
};

// ---------- Orlan ----------
const traegt = (e, g, art) => g.ladung_?.nr === g.nr && g.ladung_.art === art && g.ladung_.bis > e.zeit, geladen = (e, g) => g.ladung_?.nr === g.nr && g.ladung_.bis > e.zeit;
const magier = {
  stand: (e) => [e.z.zauber?.size ?? 0, 3],
  zauber(e, i, g, l) {
    const s = (e.z.zauber ??= new Set()), a = e.k.sturmauge, mehr = e.k.leiter; if (i !== 2) s.add(i); if (a && s.size >= 3 && !e.von('wolke').length) { s.clear(); e.war('sturmauge'); const z = e.dicht(1.6) ?? e.h; e.lege('wolke', z, { max: 1, dauer: a.d, ring: 1.5, hell: 0.8, farbe: '#a8b8ff', form: 'kristall', gross: 1.4, hoch: 1.9 }); e.wort(z, 'Sturmauge'); } else if (s.size > 3) s.clear();
    if (i !== 0 && i !== 1) return; const art = i ? 'frost' : 'strom', gegen = i ? 'strom' : 'frost', ziele = [...new Set([g, ...(l ?? [])])].filter((q) => q); let n = 0; for (const q of ziele) { if (traegt(e, q, gegen)) { q.ladung_ = null; this.entlade(e, q, art, n++); } else if (!q.weg) { const d = (i ? 6 : 8) + (mehr?.d ?? 0); q.ladung_ = { nr: q.nr, art, bis: e.zeit + d }; if (mehr) { e.war('leiter'); e.bremse(q, mehr.b, d); } } }
  },
  entlade(e, g, art, n) {
    const { dampfwolke: a, aufgeladenerturm: b, gespeist: c, polarlicht: d } = e.k, p = { x: g.x, y: g.y }; if (art === 'strom') { if (n < 4) e.knall(p, 1.1, e.w.a / (1 + n * 0.25), { stark: n ? 1 : 2, farbe: '#d8f0ff', bild: { blitz: true } }); if (a && n < 2) { e.war('dampfwolke'); e.zone(p, 1.2, a.d, a.a, { farbe: '#d8e8f0' }); } } else if (!g.weg) { e.halte(g, e.w.d); e.weh(g, e.w.b); e.ring(p, 0.6, '#9ae0ff'); }
    if (b) { const t = e.tuerme(e.h, b.r, 1)[0]; if (t) { e.war('aufgeladenerturm'); if (!n) e.strahl(p, t, '#a8b8ff', false); e.z.turm = { t, n: Math.min(4, (e.z.turm?.t === t ? e.z.turm.n : 0) + 1) }; } } if (c && e.pause('gespeist', c.p)) { e.war('gespeist'); for (const h of e.helden()) h.fuelleMana(c.n); }
    if (d && (e.z.entladen = (e.z.entladen ?? 0) + 1) === d.n) { e.war('polarlicht'); e.wort(e.h, 'Polarlicht', '#8af0c0'); e.ring(e.h, 4, '#8af0c0'); e.boost('polarlicht', e.tuerme(e.h, 99), 'tempo', d.a, d.d); }
  },
  takt(e, dt) { const a = e.k.sturmauge, d = e.von('wolke')[0], z = e.dicht(1.6); if (e.h.deckung?.eis && e.h.deckung.bis < e.zeit) e.h.deckung = null; if (!a || !d) return; if (z) { const l = weit(z, d) || 1, w = Math.min(l, 2.2 * dt); d.x += (z.x - d.x) / l * w; d.y += (z.y - d.y) / l * w; } if (e.pause('einschlag', 1)) { const g = e.nah(d, 1.5)[0]; if (g) e.knall(g, 1, a.a, { stark: 2, farbe: '#a8b8ff', bild: { blitz: true } }); } },
  turm(e, t, g) { const q = e.z.turm; if (q?.t !== t || !(q.n > 0)) return; const n = q.n; e.z.turm = null; e.strahl(t, g, '#a8b8ff'); e.weh(g, n * (e.k.aufgeladenerturm?.a ?? 0)); },
  schutz(e) { const a = e.k.eiskruste; if (!a) return 0; const n = e.nah(e.h, a.r).filter((g) => geladen(e, g)).length; if (n) e.war('eiskruste'); return Math.min(a.m, n * a.a); },
  schmerz(e) { const a = e.k.eisblock; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('eisblock')) return; e.war('eisblock'); e.wort(e.h, 'Eisblock!', '#9ae0ff'); e.h.schutzBis = Math.max(e.h.schutzBis ?? 0, e.zeit + a.d); e.lege('eisblock', e.h, { max: 1, dauer: a.d, form: 'kristall', gross: 2, farbe: '#9ae0ff', ring: 0.8 }); e.spaeter(a.d, () => e.knall(e.h, 1.8, a.a, { stark: 3, farbe: '#9ae0ff', bild: { glas: true } })); },
};

// ---------- Edda ----------
const groesse = (e) => 1.8 + (e.k.brennenderboden?.r ?? 0), drauf = (e, p) => e.von('weihe').some((d) => weit(d, p) <= groesse(e));
const seite = (d, t, r) => weit(d, t) <= r;
const paladin = {
  stand: (e) => [e.von('weihe').length, e.w.n], bleibt: (e) => (e.k.ewigeslicht ? ['weihe'] : []),
  welle(e) { const l = e.von('weihe'); for (const d of l.slice(0, -1)) e.nimm(d); if (l.length && e.k.ewigeslicht) { e.war('ewigeslicht'); e.ring(l.at(-1), groesse(e)); } },
  zauber(e, i) { if (i === 0) e.lege('weihe', e.h, { max: e.w.n, ring: groesse(e), hell: 0.45, form: 'kerze', gross: 0.9, farbe: '#ffe08a' }); },
  takt(e) {
    const l = e.von('weihe'); if (!l.length) return; const r = groesse(e), { lichtsaeule: a, brennenderboden: b, richtstatt: c, dreilichter: d, bannkreis: f, heilquelle: q, doppeltgesegnet: z } = e.k, ja = e.alle.filter((g) => drauf(e, g));
    if (e.pause('boden', 0.5)) for (const g of ja) { if (b) e.war('brennenderboden'); e.weh(g, e.w.a * 0.5 * (1 + (b?.a ?? 0))); } for (const g of ja) { if (f && boden(g)) { e.war('bannkreis'); e.bremse(g, f.a, 0.4); } if (c && gross(g)) { e.war('richtstatt'); e.mal(g, c.a, 0.4); } }
    const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((o) => seite(o, t, e.w.r))); e.boost('gesegnet', t, 'schaden', e.w.b, 0.4); if (z) { const m = t.filter((t) => l.filter((o) => seite(o, t, e.w.r)).length > 1); if (m.length) { e.war('doppeltgesegnet'); e.boost('doppelt-t', m, 'tempo', z.a, 0.4); e.boost('doppelt-w', m, 'weite', z.b, 0.4); } }
    if (a && e.pause('saeule', a.p)) for (const o of l) { const g = e.stark(99, e.nah(o, r)); if (g) { e.war('lichtsaeule'); e.s.melde('kunst', { form: 'wumms', x: g.x, y: g.y, r: 0.6, stark: 2, farbe: '#ffe08a', flug: !!g.daten.flug }); e.weh(g, a.a); } }
    if (d && l.length >= 3 && e.alle.length && e.pause('band', d.p)) { const schon = new Set(); for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { e.strahl(l[x], l[y], '#ffe08a'); for (const g of e.alle) if (!schon.has(g.nr) && neben(g, l[x].x, l[x].y, l[y].x, l[y].y) <= 0.6) { schon.add(g.nr); e.weh(g, d.a); } } if (schon.size) e.war('dreilichter'); }
    for (const h of e.helden()) if (drauf(e, h)) { if (e.k.aufeigenem) { e.war('aufeigenem'); e.schirm(h, e.k.aufeigenem.a, 0.4, 'grund'); } if (q && h.lp < h.maxLp) { e.war('heilquelle'); h.lp = Math.min(h.maxLp, h.lp + h.maxLp * q.a * 0.1); } }
  },
  turm(e, t, g) { const a = e.k.lichtgeschoss; if (a && e.von('weihe').some((o) => seite(o, t, e.w.r)) && e.jeder(`licht${t.kx},${t.ky}`, a.j)) { e.war('lichtgeschoss'); e.knall(g, 1, a.a, { farbe: '#ffe08a' }); } },
  tod(e, g) { const a = e.k.dankopfer; if (!a || !drauf(e, g)) return; const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('dankopfer'); e.heile(q, a.a); } },
  ausgang(e, g) { const a = e.k.letztefuerbitte; if (!a || !boden(g) || !e.offen('letztefuerbitte')) return false; if (!(boss(g) ? e.s.schiebe(g, 1, 6) : e.s.ziehe(g, a.f, e.h))) return false; e.einmal('letztefuerbitte'); e.war('letztefuerbitte'); e.wort(g, 'Nicht heute!', '#ffe08a'); e.ring(g, 1.5, '#ffe08a'); return true; },
};

// ---------- Vex ----------
const stapel = (e, g) => (g.stapelBis > e.zeit ? g.giftStapel : 0);
const gibGift = (e, g, n) => { const q = e.h.effekte.find((x) => x.art === 'gift'), d = q?.dauer ?? 4; g.giftStapel = Math.min(q?.max ?? 5, stapel(e, g) + n); g.stapelBis = e.zeit + d; e.s.vergifte(g, (q?.jeSekunde ?? e.h.schaden * 0.06) * g.giftStapel, d, null, e.h); };
const schurke = {
  stand: (e) => { const g = e.h.ziel; return [g && !g.weg ? stapel(e, g) : 0, 5, '#8ae05a']; },
  zauber(e, i, g, l) {
    const { schonweg: a, unsichtbar: b } = e.k; if (i === 0 && a) e.z.weg = 1; if (i === 4 && b) this.verschwinde(e); if (i !== 0) return; const z = [g, ...e.nah(e.h, 1.8)].filter((q) => q && !q.weg).sort((x, y) => stapel(e, y) - stapel(e, x))[0]; if (z && stapel(e, z) >= e.w.n) this.brich(e, z);
  },
  brich(e, g) {
    const n = stapel(e, g), p = { x: g.x, y: g.y }, { aufgeschlitzt: a, giftspritzer: b, offenewunde: c, weitertanz: d, aderlass: f, giftlache: k, getraenkt: t } = e.k; if (c && gross(g)) { e.war('offenewunde'); e.brich(g, c.b, c.d); } else { g.giftStapel = 0; g.giftzeit = 0; } e.s.melde('kunst', { form: 'wumms', x: p.x, y: p.y, r: 0.8, stark: 2, farbe: '#8ae05a', flug: !!g.daten.flug }); e.wort(g, 'Aufgebrochen', '#8ae05a');
    if (a) e.z.schlitz = { nr: g.nr, bis: e.zeit + a.d }; e.weh(g, n * e.w.a); if (d && !g.weg && !gross(g) && g.lp < g.maxLp * d.u) e.h.kette.abgeleitet(g, g.lp * 30, 'zauber'); if (b) { e.war('giftspritzer'); for (const q of e.nah(p, b.r)) if (q !== g) { e.weh(q, b.a); if (!q.weg) gibGift(e, q, b.n); } } if (f) { e.war('aderlass'); e.heile(e.h, f.a); } if (k) { e.war('giftlache'); e.zone(p, 1.3, k.d, k.a, { farbe: '#8ae05a' }); }
    if (t) { const o = e.tuerme(e.h, t.r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0]; if (o) { e.z.trank = { t: o, n: t.z }; e.strahl(e.h, o, '#8ae05a', false); } } if (d) { if (g.weg) this.tanze(e, p); else e.z.tanz = { nr: g.nr, bis: e.zeit + d.d }; }
  },
  tanze(e, v) { const d = e.k.weitertanz; e.z.tanz = null; for (let i = 0; i < d.m; i++) { const q = e.nah(v, 3)[0]; if (!q) break; e.war('weitertanz'); e.strahl(v, q, '#b08aff'); v = { x: q.x, y: q.y }; e.weh(q, d.a, 'held'); if (!q.weg) break; } },
  verschwinde(e) { const b = e.k.unsichtbar; if (e.z.unsicht > e.zeit) return; e.z.unsicht = e.zeit + b.d; e.s.melde('talent', { form: 'ring', x: e.h.x, y: e.h.y, r: 0.9, farbe: '#8a7ab0' }); },
  takt(e) { const b = e.k.unsichtbar; if (!b) return; if (e.nah(e.h, 2.2).length) { e.z.ruhig = e.zeit; } else if (e.zeit - (e.z.ruhig ?? e.zeit - 9) >= b.p) e.z.unsicht = e.zeit + 0.4; if (e.z.unsicht > e.zeit && e.z.ruhig === e.zeit) e.z.unsicht = Math.max(e.z.unsicht, e.zeit + 1); },
  schlag(e, g) { const { aufgeschlitzt: a, unsichtbar: b } = e.k; if (a && e.z.schlitz?.nr === g.nr && e.z.schlitz.bis > e.zeit) { e.war('aufgeschlitzt'); e.weh(g, a.a, 'held'); } if (b && e.z.unsicht > e.zeit) { e.z.unsicht = 0; e.z.ruhig = e.zeit; e.war('unsichtbar'); e.ring(g, b.r, '#8ae05a'); for (const q of e.nah(g, b.r)) gibGift(e, q, b.n); } },
  weicht(e) { if (e.z.unsicht > e.zeit) return true; if (e.z.weg) { e.z.weg = 0; e.war('schonweg'); return true; } return false; },
  schmerz(e, von) { const a = e.k.giftblut; if (a && von) { e.war('giftblut'); gibGift(e, von, a.n); } },
  turm(e, t, g, menge) { const { giftzeichen: a, getraenkt: b } = e.k, n = stapel(e, g); if (a && n && menge > 0) { e.war('giftzeichen'); e.h.kette.abgeleitet(g, menge * a.a * n); } const q = e.z.trank; if (b && q?.t === t && q.n > 0 && !g.weg) { q.n--; e.war('getraenkt'); gibGift(e, g, 1); } },
  tod(e, g) { if (e.z.tanz?.nr === g.nr && e.z.tanz.bis > e.zeit) this.tanze(e, { x: g.x, y: g.y }); const a = e.k.ansteckung, n = stapel(e, g); if (!a || !n) return; const q = e.nah(g, a.r).filter((z) => z !== g)[0]; if (q) { e.war('ansteckung'); e.strahl(g, q, '#8ae05a', false); gibGift(e, q, n); } },
};

// ---------- Liora ----------
const gebete = (e) => e.buch.gebete ?? 0;
const priester = {
  stand: (e) => [gebete(e), e.w.m, '#ffe8a0'],
  gib(e, n = 1) {
    const { lichtfinger: a, antwortgesang: b, juengstergericht: c } = e.k; e.buch.gebete = Math.min(e.w.m, gebete(e) + n); if (e.s.zustand !== 'welle') return; if (a) { const g = e.vorn(); if (g) { e.war('lichtfinger'); e.strahl({ x: g.x, y: g.y - 2 }, g, '#ffe8a0'); e.weh(g, a.a); } } if (b) { const t = e.schuetzen(e.h, 6).find((q) => e.schuss(q, b.a)); if (t) e.war('antwortgesang'); }
    if (c && gebete(e) >= e.w.m && e.alle.length >= 3) { e.buch.gebete = gebete(e) - c.n; e.war('juengstergericht'); e.wort(e.h, 'Höret!', '#ffe8a0'); e.ring(e.h, 4, '#ffe8a0'); for (const g of e.alle) { e.s.melde('talent', { form: 'ring', x: g.x, y: g.y, r: 0.5, farbe: '#ffe8a0' }); e.weh(g, c.a); } }
  },
  zauber(e, i, g) {
    const { erhoert: a, bussgebet: b } = e.k; if (i === 0 && g) { if (b && gross(g) && !g.weg) { e.war('bussgebet'); e.mal(g, b.a + gebete(e) * b.b, b.d); } if (a && gebete(e) >= a.n) { e.buch.gebete = gebete(e) - a.n; e.war('erhoert'); e.knall(g, a.r, a.a, { stark: 2, farbe: '#ffe8a0' }); } } this.gib(e);
  },
  ueberheilt(e, q, n) { const a = e.k.ueberfluss; e.z.fass = (e.z.fass ?? 0) + n / q.maxLp; if (a && n > q.maxLp * 0.01 && !(q.deckung?.bis > e.zeit)) { e.war('ueberfluss'); e.schild(q, a.a, a.d); } if (e.z.fass >= e.w.a && e.pause('fass', e.w.p)) { e.z.fass = 0; this.gib(e); } },
  mehr: (e) => gebete(e) * e.w.b,
  takt(e) {
    const { beistand: a, auferstehung: b, andacht: c } = e.k; if (a && gebete(e) >= a.n) { const q = e.wund(); if (q && q.lp < q.maxLp * a.u && e.pause('beistand', a.p)) { e.buch.gebete = gebete(e) - a.n; e.war('beistand'); e.heile(q, a.a); e.ring(q, 0.8, '#ffe8a0'); } }
    if (b && e.h.lebt && gebete(e) >= b.n) { const q = e.s.helden.find((z) => !z.lebt); if (q) { e.buch.gebete = gebete(e) - b.n; e.war('auferstehung'); q.erweckt = { lp: b.a, mana: 0.5, schutz: 2 }; q.kehreZurueck(); e.wort(q, 'Steh auf!', '#ffe8a0'); e.ring(q, 2, '#ffe8a0'); } } if (c) { const n = Math.floor(gebete(e) / c.n), t = n ? e.tuerme(e.h, c.r) : []; if (t.length) { e.war('andacht'); e.boost('andacht', t, 'tempo', n * c.a, 0.4); } }
  },
  faengt(e, q) { const b = e.k.auferstehung; if (!b || q !== e.h || gebete(e) < b.n) return false; e.buch.gebete = gebete(e) - b.n; e.war('auferstehung'); q.lp = q.maxLp * b.a; q.schutzBis = e.zeit + 2; e.wort(q, 'Noch nicht!', '#ffe8a0'); e.ring(q, 2, '#ffe8a0'); return true; },
  schutz(e) { const a = e.k.schutzgebet, n = a ? gebete(e) : 0; if (n) e.war('schutzgebet'); return n ? n * a.a : 0; },
  welle(e) { const a = e.k.morgenandacht; e.buch.leck = e.s.leben; if (!a) return; e.war('morgenandacht'); for (let i = 0; i < a.n; i++) this.gib(e); for (const h of e.helden()) h.fuelleMana(a.m); },
  ende(e) { const a = e.k.kollekte, n = a ? Math.floor(gebete(e) / a.n) * (e.s.leben >= (e.buch.leck ?? 0) ? 2 : 1) : 0; if (n) { e.war('kollekte'); e.s.gold += n; e.wort(e.h, `+${n} Gold`, '#ffd24a'); } },
};
export default { krieger, waldlaeufer, magier, paladin, schurke, priester };
