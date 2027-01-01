// Eigenheiten: Silas (Das Zeichen der Welle), Asla (Mehr als voll), Volka (Der steckt), Aric (Trophäen), Pira (Eine lange Kette), Runa (Der Kreis wird weiter).
import { boden, boss, gross, weit } from '../eigenheit.js';
import { haenge, verpuffe, funkend } from '../kuenste9.js';
const gold = (e, p, n) => { e.s.gold += n; e.wort(p, `+${n} Gold`, '#ffd24a'); };
/** Der stärkste Turm in der Nähe, einmal je Welle ausgesucht und sichtbar markiert. */
function ausgewaehlt(e, name, r, bild) {
  const t = e.z[name]; if (t && e.s.tuerme.includes(t)) return t; const n = e.tuerme(e.h, r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0] ?? null; e.z[name] = n; if (n) e.lege(name, n, { max: 1, ring: 0.65, hell: 0.7, ...bild }); return n;
}
const naechster = (e, r = 4) => e.tuerme(e.h, r, 1)[0];

// ---------- Silas ----------
const ZEICHEN = [['viele', 'Ich sehe viele'], ['gross', 'Ich sehe einen Großen'], ['nah', 'Ich sehe sie nah am Ziel']];
const sternleser = {
  stand: (e) => [e.z.erfuellt ? 3 : 1 + (e.z.zeichen ?? 0) % 3, 3, e.z.erfuellt ? '#ffe45a' : '#c09aff', e.z.zeichen === undefined ? 'Das nächste Zeichen kommt mit der Welle' : `Zeichen: ${['viele', 'groß', 'nah am Ziel'][e.z.zeichen]}${e.z.erfuellt ? ', erfüllt' : ''}`],
  deute(e) { e.z.zeichen = e.buch.zeichen = ((e.buch.zeichen ?? -1) + 1) % 3; e.z.seit = e.zeit; e.wort(e.h, ZEICHEN[e.z.zeichen][1], '#c09aff'); },
  welle(e) { this.deute(e); const a = e.k.gelesenesschicksal, alt = e.z.alt?.orte; if (alt) { const b = Object.entries(alt).sort((x, y) => y[1] - x[1])[0]; if (b) e.buch.ort = b[0].split(',').map(Number); } if (a && !e.buch.ort) { const w = e.wegbei(e.h); if (w) e.buch.ort = [w.x, w.y]; } },
  falle(e, p, faktor, r, stark = 1) { const l = e.knall(p, r, faktor * (e.z.erfuellt ? 1 + e.w.a : 1), { stark, farbe: '#c09aff', bild: { ring: true } }); e.s.melde('lichtsaeule', { x: p.x, y: p.y, farbe: '#c09aff' }); return l; },
  kunst(e, art, { p, traf }) {
    if (art !== 'stern' || !traf.length) return; const { doppelstern: a, staubspur: b, insschwarze: c, sternenlicht: d, horoskop: f, guenstigestunde: k } = e.k, w = e.w, ort = { x: p.x, y: p.y };
    if (e.z.erfuellt) for (const g of traf) e.h.kette.abgeleitet(g, p.schaden * w.a); else { const z = ZEICHEN[e.z.zeichen ?? 0][0], lang = Math.max(1, ...e.alle.map((g) => g.rest), e.wegbei(ort)?.bahn.length ?? 1); if (z === 'viele' ? traf.length >= w.n : z === 'gross' ? traf.some(gross) : traf.some((g) => g.rest < lang * 0.4)) { e.z.erfuellt = true; e.wort(e.h, 'Es ist eingetroffen', '#ffe45a'); e.ring(e.h, 2, '#ffe45a'); if (f) { e.war('horoskop'); gold(e, ort, f.n); } if (k) { const t = e.tuerme(e.h, k.r); if (t.length) { e.war('guenstigestunde'); e.boost('stunde', t, 'tempo', k.a, 600); } } } }
    if (c) { const g = e.stark(99, traf.filter((q) => !q.weg)); if (g) { e.war('insschwarze'); e.weh(g, c.a * (gross(g) ? 2 : 1)); } } if (a && traf.length >= a.n) { e.war('doppelstern'); e.spaeter(0.4, () => this.falle(e, ort, a.a, a.r)); } if (b) { e.war('staubspur'); e.lege('staub', ort, { max: 4, dauer: b.d, ring: b.r, r: b.r, hell: 0.6, farbe: '#c09aff' }); } if (d) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('sternenlicht'); e.heile(q, d.a); } }
  },
  zauber(e, i, g) { const a = e.k.angeheftet; if (i !== 1 || !a) return; const z = g && !g.weg ? g : e.stark(4.5); if (!z) return; e.war('angeheftet'); if (boss(z)) e.bremse(z, 0.4, a.d * 2); else e.halte(z, a.d); e.ring(z, 0.7, '#c09aff'); },
  takt(e) {
    if (!e.alle.length) return; const { staubspur: a, gelesenesschicksal: b } = e.k; if (!e.z.erfuellt && e.zeit - (e.z.seit ?? e.zeit) > e.w.p) this.deute(e); if (a) for (const d of e.von('staub')) for (const g of e.nah(d, d.r)) e.mal(g, a.a, 0.5);
    if (e.pause('zaehle', 0.5)) { const o = e.z.orte ??= {}; for (const g of e.alle) { const k = `${Math.round(g.x * 2) / 2},${Math.round(g.y * 2) / 2}`; o[k] = (o[k] ?? 0) + 1; } }
    if (b && e.buch.ort) { const p = { x: e.buch.ort[0], y: e.buch.ort[1] }; if (!e.von('wartestern')[0] && !(e.z.warteAb > e.zeit)) e.lege('wartestern', p, { max: 1, form: 'stern', hoch: 2, ring: b.r, hell: 0.8, farbe: '#ffe45a' }); const d = e.von('wartestern')[0]; if (d) { const l = e.nah(p, b.r); if (l.length >= b.n || l.some(boss)) { e.war('gelesenesschicksal'); e.nimm(d); e.z.warteAb = e.zeit + b.p; this.falle(e, p, b.a, b.r, 3); } } }
  },
  turm(e, t, g, menge) { const { zielkreuz: a, leitstern: b } = e.k; if (a && menge > 0 && e.h.acht?.sterne?.some((p) => weit(g, p) <= p.r)) { e.war('zielkreuz'); e.h.kette.abgeleitet(g, menge * a.a); } if (b && ausgewaehlt(e, 'leitstern', b.r, { farbe: '#c09aff', form: 'stern', hoch: 1.4, gross: 0.7 }) === t && e.jeder('leitstern', b.j)) { e.war('leitstern'); this.falle(e, { x: g.x, y: g.y }, b.a, b.w); } },
  schutz(e) { const a = e.k.guteraussicht; if (!a) return 0; e.war('guteraussicht'); return e.z.erfuellt ? a.a : a.a / 2; },
  schmerz(e) { const a = e.k.wunschstern; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('wunschstern')) return; e.war('wunschstern'); e.wort(e.h, 'Ich wünsche mir …', '#ffe45a'); this.falle(e, e.h, a.a, a.r, 3); e.heile(e.h, a.b); },
};

// ---------- Asla ----------
const ladung = (e) => e.h.acht?.ladung ?? 0, zuviel = (e) => Math.max(0, ladung(e) - 100) / 100;
const sturmfaust = {
  stand: (e) => [Math.round(ladung(e) / 20), 10, zuviel(e) ? '#ffe45a' : '#7ac0ff', `Ladung ${Math.round(ladung(e))} von ${100 + e.w.ueber}`],
  takt(e, dt) { const h = e.h, n = zuviel(e), { elektrozaun: a, gummistiefel: b } = e.k; e.z.war = { x: h.x, y: h.y }; if (n && e.alle.length) h.lp = Math.max(h.maxLp * 0.12, h.lp - h.maxLp * e.w.a * n * dt * (b ? 0.5 : 1)); if (a && ladung(e) >= 100) { const g = e.nah(h, 1.6)[0]; if (g && e.pause('zaun', a.p)) { e.war('elektrozaun'); e.strahl(h, g, '#9ad0ff', false); e.weh(g, a.a); if (!g.weg && !boss(g)) e.halte(g, a.d); } } },
  kunst(e, art, { ladung: n, r }) {
    if (art !== 'entladung') return; const h = e.h, zu = Math.max(0, n - 100) / 100, { indengroessten: a, gewitterfront: b, wachgeruettelt: c, angezapft: d, leitfaehig: f, ladungimlauf: k } = e.k; if (zu) { e.wort(h, 'Überladen!', '#ffe45a'); e.knall(h, r + zu * 0.5, zu * e.w.b, { stark: 3, farbe: '#ffe45a', bild: { blitz: true } }); } const l = e.nah(h, r + 0.3);
    if (a) { const g = e.stark(99, l); if (g) { e.war('indengroessten'); e.s.melde('lichtsaeule', { x: g.x, y: g.y, farbe: '#9ad0ff' }); e.weh(g, a.a * (1 + zu)); } } if (b && n >= b.n) { e.war('gewitterfront'); for (let i = 0; i < b.z; i++) e.spaeter(b.d * (i + 1) / b.z, () => { const q = e.nah(h, b.r), g = q[Math.floor(i * 2.7) % (q.length || 1)]; if (g) { e.s.melde('lichtsaeule', { x: g.x, y: g.y, farbe: '#9ad0ff' }); e.weh(g, b.a); } }); } if (c) { const q = e.wund(); for (const x of new Set([h, q])) if (x && x.lp < x.maxLp) { e.war('wachgeruettelt'); e.heile(x, c.a); } }
    if (d) { const t = e.tuerme(h, d.r); if (t.length) { e.war('angezapft'); e.boost('angezapft', t, 'tempo', d.a * n / 100, d.d); } } if (f) for (const g of l) g.leitet = { nr: g.nr, bis: e.zeit + f.d }; if (k) { const t = e.tuerme(h, k.r).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0]; if (t) { e.z.lauf = { t, n: k.n }; e.strahl(h, t, '#9ad0ff'); e.lege('lauf', t, { max: 1, ring: 0.65, hell: 1, farbe: '#9ad0ff' }); } }
  },
  schlag(e, g) { const a = e.k.uebergesprungen; if (a && ladung(e) > 100) { const l = e.nah(g, 2).filter((q) => q !== g).slice(0, a.z); if (l.length) e.war('uebergesprungen'); for (const q of l) { e.strahl(g, q, '#9ad0ff', false); e.weh(q, a.a); } } },
  zauber(e, i) { const a = e.k.brandspur, von = e.z.war; if (i === 4 && a && von && weit(von, e.h) > 0.5) { e.war('brandspur'); e.bahn(von, e.h, 0.7, a.a, { farbe: '#9ad0ff' }); } },
  turm(e, t, g, menge) {
    const { leitfaehig: a, mitgeladen: b, ladungimlauf: c } = e.k; if (a && menge > 0 && g.leitet?.nr === g.nr && g.leitet.bis > e.zeit) { e.war('leitfaehig'); e.h.kette.abgeleitet(g, menge * a.a); } if (b && weit(t, e.h) <= b.r && e.h.acht && e.jeder('mitgeladen', b.j)) { e.war('mitgeladen'); e.h.acht.ladung = Math.min(100 + e.w.ueber, ladung(e) + b.n); }
    const l = e.z.lauf; if (c && l?.t === t && l.n > 0) { l.n--; e.war('ladungimlauf'); for (const q of e.nah(g, 2.2).filter((x) => x !== g).slice(0, c.z)) { e.strahl(g, q, '#9ad0ff', false); e.h.kette.abgeleitet(q, menge * c.a); } if (!l.n) for (const d of e.von('lauf')) e.nimm(d); }
  },
  schutz(e) { const a = e.k.gummistiefel; if (!a || !zuviel(e)) return 0; e.war('gummistiefel'); return a.a; },
  faengt(e, q) { const a = e.k.herzstarter; if (!a || q !== e.h || ladung(e) < a.n || !e.einmal('herzstarter')) return false; e.war('herzstarter'); q.acht.ladung = 0; q.lp = q.maxLp * a.b; q.schutzBis = e.zeit + 1; e.wort(q, 'Noch da!', '#ffe45a'); e.knall(q, a.r, a.a, { stark: 3, farbe: '#9ad0ff', bild: { blitz: true } }); return true; },
};

// ---------- Volka ----------
const stecken = (g) => (g?.speere && g.speere.nr === g.nr ? g.speere.n : 0);
const speerwerferin = {
  stand: (e) => [Math.min(10, stecken(e.z.ziel && !e.z.ziel.weg ? e.z.ziel : null)), e.w.m, '#8ad8ff'],
  stecke(e, g, n = 1) { if (!g || g.weg) return; const a = e.k.grosswild, m = e.w.m * (a && gross(g) ? 2 : 1); g.speere = { nr: g.nr, n: Math.min(m, stecken(g) + n) }; if (a && gross(g)) { e.war('grosswild'); e.brich(g, g.speere.n * a.b, 6); } },
  mehr: (e, g) => stecken(g) * e.w.a,
  schlag(e, g) { e.z.ziel = g; this.stecke(e, g); const a = e.k.speerzaun; if (a && e.jeder('zaun', a.j)) { const z = e.wegbei(boden(g) ? { x: g.x + Math.cos(g.winkel), y: g.y + Math.sin(g.winkel) } : e.h); if (z) { e.war('speerzaun'); e.lege('zaun', z, { max: a.m, form: 'speer', gross: 0.9, hell: 0.5, farbe: '#8ad8ff' }); } } },
  zauber(e, i, g, l) { const a = e.k.herausgerissen; if (i === 4) this.stecke(e, g, 2); if (i !== 0) return; for (const q of (l?.length ? l : e.nah(e.h, 5))) { const n = stecken(q); if (a && n && !q.weg && e.h.winkel !== undefined) { const w = Math.atan2(q.y - e.h.y, q.x - e.h.x); if (Math.cos(w - e.h.winkel) < 0.95) continue; e.war('herausgerissen'); q.speere = null; e.ring(q, 0.6, '#8ad8ff'); e.weh(q, n * a.a, 'held'); } } },
  takt(e) {
    const { seilspeer: a, speerzaun: b, treibjagd: c } = e.k, h = e.h; if (a && e.alle.length) { const f = e.nah(h, 6).filter((g) => g.daten.flug && !boss(g)), g = e.vorn(f.length ? f : e.nah(h, 5).filter((q) => !boss(q))); if (g && e.pause('seil', a.p)) { e.war('seilspeer'); e.strahl(h, g, '#e8d8b0'); e.wort(g, 'Am Seil', '#8ad8ff'); e.lege('seil', h, { max: 1, dauer: a.d, zx: g.x, zy: g.y, breit: 0.08, hell: 1, farbe: '#e8d8b0' }); e.halte(g, a.d); e.weh(g, a.a, 'held'); this.stecke(e, g); } }
    if (b) for (const d of e.von('zaun')) { if (e.zeit - d.seit < 0.4) continue; const g = e.nah(d, 0.5).find(boden); if (g) { e.nimm(d); e.weh(g, b.a, 'held'); if (!g.weg) { if (!boss(g)) e.halte(g, b.d); this.stecke(e, g); } } }
    if (c && !(e.uhren.get('treib') > e.zeit)) { let n = 0, z = null; for (const g of e.alle) { const k = stecken(g); n += k; if (k > stecken(z)) z = g; } if (z && n >= c.n && e.pause('treib', c.p)) { let m = 0; for (const t of e.schuetzen(h, 9)) if (m < c.z && e.schuss(t, c.a, z)) { m++; e.strahl(t, z, '#8ad8ff', false); } if (m) { e.war('treibjagd'); e.wort(z, 'Treibjagd!', '#8ad8ff'); } } }
  },
  tod(e, g) {
    const n = stecken(g), { weitergegeben: a, jagdglueck: b, jagdfieber: c } = e.k; if (a && n) { const l = e.nah(g, 2.5).filter((q) => q !== g).slice(0, Math.min(n, a.z)); if (l.length) e.war('weitergegeben'); for (const q of l) { e.strahl(g, q, '#8ad8ff', false); this.stecke(e, q); e.weh(q, a.a, 'held'); } } if (b && n >= b.n) { const q = e.wund(); for (const x of new Set([e.h, q])) if (x && x.lp < x.maxLp) { e.war('jagdglueck'); e.heile(x, b.a); } }
    if (c && (g.daten.flug || gross(g) || e.jeder('fieber', c.j))) { const t = e.tuerme(e.h, c.r); if (t.length) { e.war('jagdfieber'); e.boost('jagdfieber', t, 'tempo', c.a, c.d); } } g.speere = null;
  },
  turm(e, t, g, menge) { const { markiert: a, speerlieferung: b } = e.k, n = stecken(g); if (a && n && menge > 0) { e.war('markiert'); e.h.kette.abgeleitet(g, menge * a.a * n); } if (b && naechster(e) === t && e.jeder('lieferung', b.j)) { e.war('speerlieferung'); this.stecke(e, g); } },
  weicht(e, von) { const a = e.k.speerimarm; if (!a || !stecken(von) || !e.jeder('arm', a.j)) return false; e.war('speerimarm'); return true; },
  schmerz(e) { const a = e.k.allesgeworfen; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('allesgeworfen')) return; e.war('allesgeworfen'); e.ring(e.h, a.r, '#8ad8ff'); for (const g of e.nah(e.h, a.r)) { e.strahl(e.h, g, '#8ad8ff', false); this.stecke(e, g, a.n); e.weh(g, a.a, 'held'); if (!g.weg) e.halte(g, boss(g) ? a.d / 3 : a.d); } },
};

// ---------- Aric ----------
const TROPHAEE = ['Zahn', 'Fell', 'Horn', 'Herz'], trophaeen = (e) => e.buch.trophaeen ?? 0, davon = (e, i) => Math.floor((trophaeen(e) + 3 - i) / 4);
const riesenfaeller = {
  stand: (e) => [trophaeen(e), e.w.m, '#e8c88a'],
  mehr(e, g) { const { trophaeenjaeger: a, zweikampf: b } = e.k, d = e.z.duell; if (a && g && gross(g)) e.war('trophaeenjaeger'); return davon(e, 0) * e.w.a + (a && g && gross(g) ? a.a + trophaeen(e) * a.b : 0) + (b && g && d?.nr === g.nr && d.bis > e.zeit ? b.a : 0); },
  schutz(e) { const a = e.k.narben, n = a ? Math.min(a.m, e.z.narben ?? 0) : 0; return davon(e, 1) * e.w.b + (n ? n * a.a : 0); },
  takt(e, dt) {
    const h = e.h, { zweikampf: a, wegda: b, wandschmuck: c } = e.k, n = trophaeen(e); if (davon(e, 2)) e.boost('horn', e.tuerme(h, 3), 'schaden', davon(e, 2) * e.w.c, 0.4); if (davon(e, 3) && h.lp < h.maxLp) h.lp = Math.min(h.maxLp, h.lp + h.maxLp * e.w.d * davon(e, 3) * dt); if (c && n) { const t = naechster(e); if (t) { e.war('wandschmuck'); e.boost('wandschmuck', [t], 'schaden', n * c.a, 0.4); } }
    if (!e.alle.length) return; e.z.seit ??= e.zeit; if (a && e.offen('zweikampf')) { const l = e.nah(h, 2.5), g = e.stark(99, l.filter(gross)) ?? (e.zeit - e.z.seit > a.t ? e.stark(99, l) : null); if (g) { e.einmal('zweikampf'); e.war('zweikampf'); e.z.duell = { nr: g.nr, bis: e.zeit + a.d }; h.ziel = g; e.wort(g, 'Zweikampf!', '#ff9a6a'); e.lege('ring', h, { max: 1, dauer: a.d, ring: 1.6, hell: 1, farbe: '#ff9a6a' }); } }
    if (b) { const g = e.nah(h, 1.6).filter((q) => boden(q) && !gross(q)).sort((x, y) => x.maxLp - y.maxLp)[0]; if (g && e.pause('tritt', b.p)) { e.war('wegda'); e.ring(g, 0.5, '#e8c88a'); e.weh(g, b.a, 'held'); if (!g.weg) e.schieb(g, b.f); } }
  },
  schlag(e, g) { const a = e.k.baumfaellen; if (!a) return; const k = e.z.kerbe; if (k?.nr === g.nr) k.n++; else e.z.kerbe = { nr: g.nr, n: 1 }; if (e.z.kerbe.n >= a.n) { e.z.kerbe.n = 0; e.war('baumfaellen'); e.brich(g, a.b, 6); e.s.melde('kunst', { form: 'schlag', x: g.x, y: g.y, farbe: '#e8c88a' }); e.weh(g, a.a, 'held'); } },
  zauber(e, i, g) {
    const { somachtman: a, alleaufden: b } = e.k, h = e.h, z = g && !g.weg ? g : e.stark(4); if (!z) return; const nr = z.nr, da = () => !z.weg && z.nr === nr; if (i === 0 && a) e.spaeter(0.5, () => { const q = da() ? z : e.nah(h, 2)[0]; let m = 0; for (const t of e.schuetzen(h, 6)) if (m < a.z && e.schuss(t, a.a, q)) m++; if (m) e.war('somachtman'); });
    if (i === 4 && b) for (let n = 0; n < b.d; n++) e.spaeter(n + 0.3, () => { if (!da()) return; let m = 0; for (const t of e.schuetzen(z, 7)) if (m < b.z && e.schuss(t, b.a, z)) m++; if (m) e.war('alleaufden'); });
  },
  tod(e, g, held) {
    const { achtungbaum: a, grossesmahl: b, praemie: c } = e.k, w = e.w, h = e.h; if (a && held === h) { const r = weit(g, h) > 0.2 ? Math.atan2(g.y - h.y, g.x - h.x) : g.winkel + Math.PI; e.war('achtungbaum'); e.bahn(g, { x: g.x + Math.cos(r) * a.l, y: g.y + Math.sin(r) * a.l }, 0.7, a.a * (gross(g) ? 2 : 1), { farbe: '#e8c88a', typ: 'held', nur: (q) => q !== g }); } if (b && (gross(g) || e.jeder('mahl', b.n))) { const l = e.helden().filter((q) => q.lp < q.maxLp); if (l.length) e.war('grossesmahl'); for (const q of l) e.heile(q, b.a); } if (c && gross(g)) { e.war('praemie'); gold(e, g, boss(g) ? c.m : c.n); }
    if (gross(g) && trophaeen(e) < w.m) { if (!boss(g)) { e.buch.anfuehrer = (e.buch.anfuehrer ?? 0) + 1; if (e.buch.anfuehrer % w.n) return; } e.wort(h, `Trophäe: ${TROPHAEE[trophaeen(e) % 4]}`, '#e8c88a'); e.buch.trophaeen = trophaeen(e) + 1; e.ring(h, 1.5, '#e8c88a'); }
  },
  weicht(e, von) { const d = e.z.duell; return !!(e.k.zweikampf && d && d.bis > e.zeit && von && von.nr !== d.nr && e.alle.some((g) => g.nr === d.nr)); },
  schmerz(e, von, verlust) { const { narben: a, erinnerung: b } = e.k, h = e.h; if (a && verlust > h.maxLp * a.g && (e.z.narben ?? 0) < a.m) { e.z.narben = (e.z.narben ?? 0) + 1; e.war('narben'); } if (b && h.lp < h.maxLp * b.u && e.einmal('erinnerung')) { e.war('erinnerung'); e.wort(h, 'Ich hab schon Größere gefällt!', '#e8c88a'); e.heile(h, b.a + trophaeen(e) * b.b); e.ring(h, b.r, '#e8c88a'); for (const g of e.nah(h, b.r)) e.halte(g, boss(g) ? b.d / 3 : b.d); } },
};

// ---------- Pira ----------
const glieder = (e) => (e.z.kette?.bis > e.zeit ? Math.min(e.w.m, e.z.kette.n) : 0);
const funkenmeisterin = {
  stand: (e) => [glieder(e), e.w.m, '#ff7a3a'],
  kunst(e, art, { p, um }) {
    if (art !== 'funkenknall') return; const n = glieder(e), w = e.w, k = e.z.kette = { n: (e.z.kette?.bis > e.zeit ? e.z.kette.n : 0) + 1, bis: e.zeit + w.d }, h = e.h, { feuertopf: a, dickerbrummer: b, wunderkerze: c, blendwerk: d, applaus: f, imrohr: q, publikum: u } = e.k, je = (x) => k.n % x.n === 0; if (n) for (const g of um) if (!g.weg) e.weh(g, n * w.a); if (k.n % 5 === 0) e.wort(p, `${k.n} in der Kette`, '#ff9a4a');
    if (a && k.n >= a.n && e.pause('topf', 0.5)) { e.war('feuertopf'); e.zone(p, 1.1, a.d, a.a, { farbe: '#ff7a3a' }); } if (b) for (const g of um) if (gross(g) && !g.weg) { e.war('dickerbrummer'); e.weh(g, b.a); } if (d) for (const g of um) g.geblendet = { nr: g.nr, bis: e.zeit + d.d }; if (f && je(f)) { const l = e.helden().filter((x) => x.lp < x.maxLp); if (l.length) e.war('applaus'); for (const x of l) e.heile(x, f.a); }
    if (c && je(c)) { e.war('wunderkerze'); e.spaeter(0.3, () => { const g = e.stark(99); if (!g) return; e.s.melde('kunst', { form: 'raketenfall', x: g.x, y: g.y, dauer: 0.25, farbe: '#ffd24a' }); const o = { x: g.x, y: g.y }; e.spaeter(0.25, () => e.knall(o, c.r, c.a, { stark: 3, farbe: '#ffd24a', bild: { funkelt: true, rakete: true } })); }); } if (q && je(q)) for (const t of e.schuetzen(h, 5)) if (e.schuss(t, q.a)) { e.war('imrohr'); break; } if (u && k.n >= u.n) { const t = e.tuerme(h, u.r); if (t.length) { e.war('publikum'); e.boost('publikum', t, 'tempo', u.a, u.d); } }
  },
  schlag(e, g) { const a = e.k.knistert; if (a && funkend(e.s, g)) { e.war('knistert'); e.knall(g, a.r, a.a, { farbe: '#ff9a4a', bild: { funkelt: true } }); } },
  turm(e, t, g) { const { funkenmunition: a } = e.k; if (a && !g.weg && naechster(e) === t && e.jeder('munition', a.j) && haenge(e.h, g, { dauer: 6, schaden: e.h.schaden * 0.8, r: 1.3 })) e.war('funkenmunition'); },
  zuende(e, g, b) { e.war('feuerwerksbatterie'); const p = { x: g.x, y: g.y }, um = e.nah(p, b.w).filter((q) => q !== g); verpuffe(e.h, g, { dauer: 4, schaden: e.h.schaden * b.a, r: b.w, tiefe: 2 }); this.kunst(e, 'funkenknall', { p, um }); },
  tod(e, g, held) { const b = e.k.feuerwerksbatterie; if (b && !held && !e.s.dauernd) { const t = ausgewaehlt(e, 'batterie', b.r, { farbe: '#ff7a3a' }); if (t && e.s.urheber === t) this.zuende(e, g, b); } },
  schutz(e) { const a = e.k.pulverdampf, n = a ? glieder(e) : 0; if (n) e.war('pulverdampf'); return n ? Math.min(a.m, n * a.a) : 0; },
  weicht(e, von) { const a = e.k.blendwerk; if (!a || von?.geblendet?.nr !== von?.nr || !(von?.geblendet?.bis > e.zeit) || !e.jeder('blind', 2)) return false; e.war('blendwerk'); return true; },
  schmerz(e) { const a = e.k.abganginrauch, h = e.h; if (!a || h.lp >= h.maxLp * a.u || !e.einmal('abganginrauch')) return; e.war('abganginrauch'); h.schutzBis = Math.max(h.schutzBis ?? 0, e.zeit + a.d); const p = { x: h.x, y: h.y }; e.wort(h, 'Und weg!', '#ff9a4a'); e.lege('rauch', p, { max: 1, dauer: a.d, ring: a.r, hell: 0.9, farbe: '#a8a098' }); e.spaeter(a.d, () => e.knall(p, a.r, a.a, { stark: 3, farbe: '#ff7a3a', bild: { funkelt: true } })); },
};

// ---------- Runa ----------
const schwung = (e) => { const b = e.h.buffs?.kugel; return b && b.bis > e.zeit ? b.n : 0; };
const kugelschwingerin = {
  stand: (e) => [schwung(e), 6, '#c890ff'],
  kunst(e, art, { k }) {
    const n = schwung(e), h = e.h, { aussenbahn: a, ausschwung: b, abgeklopft: c, drehwurm: d, turmanstoss: f } = e.k; if (art === 'kreisende') { if (b) { e.war('ausschwung'); e.knall(h, k.r + 0.2, b.a + n * b.b, { stark: 3, farbe: '#c890ff', typ: 'held', bild: { ring: true } }); } return; } if (art !== 'kreis') return;
    k.r0 ??= k.r; k.r = k.r0 * (1 + n * e.w.a); const l = e.nah(h, k.r); for (const g of l) { if (n) e.weh(g, n * e.w.b, 'held'); if (g.weg) continue; if (a && weit(g, h) >= k.r * a.g) { e.war('aussenbahn'); e.weh(g, a.a, 'held'); } if (c && gross(g) && !g.weg) { e.war('abgeklopft'); e.brich(g, c.b * Math.min(5, k.n), 4); e.weh(g, c.a, 'held'); } } if (d && e.jeder('wurm', d.j)) for (const g of l) if (!gross(g)) { e.war('drehwurm'); e.halte(g, d.d); } if (f && e.jeder('stoss', f.j)) for (const t of e.schuetzen(h, 5)) if (e.schuss(t, f.a)) { e.war('turmanstoss'); e.strahl(h, t, '#c890ff', false); break; }
  },
  takt(e) {
    const h = e.h, n = schwung(e), { gegenkugel: a, fahrtwind: b, nichtmehrzuhalten: c } = e.k; if (b && n) { const t = e.tuerme(h, b.r); if (t.length) { e.war('fahrtwind'); e.boost('fahrtwind', t, 'tempo', n * b.a, 0.4); } } if (a && n >= a.n) { const l = e.nah(h, a.r); if (l.length && e.pause('gegen', a.p)) { e.war('gegenkugel'); e.s.melde('kunst', { form: 'kugelkreis', x: h.x, y: h.y, r: a.r, farbe: '#ffc8ff', dauer: -a.p }); for (const g of l) e.weh(g, a.a, 'held'); } }
    if (c && e.z.haltlos > e.zeit && e.pause('haltlos', c.p)) { h.schwinge('kugel', h.buffs?.kugel?.wert ?? 0.05, 3.5, 6); e.s.melde('kunst', { form: 'kugelkreis', x: h.x, y: h.y, r: c.r, farbe: '#c890ff', gross: true, dauer: c.p }); const l = e.nah(h, c.r); for (const g of l) e.weh(g, c.a, 'held'); if (l.length) e.heile(h, c.b); }
  },
  zauber(e, i, g) { const a = e.k.umgekegelt; if (i !== 4 || !a) return; const p = g ? { x: g.x, y: g.y } : e.h; e.spaeter(0.4, () => { const l = e.nah(p, 1.6); if (!l.length) return; e.war('umgekegelt'); for (const q of l) q.kegel = { nr: q.nr, bis: e.zeit + a.d }; if (l.length >= a.n) gold(e, p, a.m); }); },
  turm(e, t, g, menge) { const { umgekegelt: a, abrissarbeiten: b } = e.k; if (a && menge > 0 && g.kegel?.nr === g.nr && g.kegel.bis > e.zeit) e.h.kette.abgeleitet(g, menge * a.a); if (b && ausgewaehlt(e, 'abriss', b.r, { farbe: '#c890ff' }) === t && e.jeder('abriss', b.j)) { e.war('abrissarbeiten'); for (const q of e.knall(g, b.w, b.a, { stark: 2, farbe: '#c890ff', typ: 'held', bild: { ring: true } })) if (!q.weg && boden(q) && !gross(q)) e.schieb(q, 0.4); } },
  schutz(e) { const a = e.k.ausbalanciert, n = a ? schwung(e) : 0; if (n) e.war('ausbalanciert'); return n ? n * a.a : 0; },
  weicht(e) { const a = e.k.abgewehrt; if (!a || !e.h.acht?.kreis || !e.pause('abgewehrt', a.p)) return false; e.war('abgewehrt'); return true; },
  schmerz(e) { const a = e.k.nichtmehrzuhalten; if (!a || e.h.lp >= e.h.maxLp * a.u || !e.einmal('nichtmehrzuhalten')) return; e.war('nichtmehrzuhalten'); e.wort(e.h, 'Weg da!', '#c890ff'); e.z.haltlos = e.zeit + a.d; },
};
export default { sternleser, sturmfaust, speerwerferin, riesenfaeller, funkenmeisterin, kugelschwingerin };
