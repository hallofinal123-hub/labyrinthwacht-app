// Eigenheiten: Gorm (Geröll), Falk (Stammkunde), Rurik (Wölfe mit Namen).
import { boden, boss, gross, weit } from '../eigenheit.js';

/** Setzt einen liegenden Brocken in Bewegung. */
function rolleLos(e, d, mehr = 0) {
  const p = e.k.rollkraft, m = e.k.mitgerissen, z = e.k.zerschellt; if (p) e.war('rollkraft'); let n = 0; d.bis = Infinity; d.weg = true;
  e.rolle(d, 4 + (p?.b ?? 0), { tempo: 7, treffe(g) {
    const voll = m ? Math.min(m.m, n++) * m.a : 0; if (voll) e.war('mitgerissen'); e.weh(g, e.w.f * (1 + (p?.a ?? 0) + mehr + voll), 'held');
    if (gross(g)) { if (z && !g.weg) { e.war('zerschellt'); e.brich(g, z.p, z.d); e.knall(g, 0.9, z.a, { stark: 2, bild: { fels: true } }); } e.nimm(d); } }, ende: () => e.nimm(d) });
}
const liegende = (e) => e.dinge.filter((d) => d.art === 'fels' && !d.weg);
function legeFels(e, p) { const w = e.wegbei(p); if (!w || weit(w, p) > 1.2) return; for (const l = liegende(e); l.length >= e.w.n;) e.nimm(l.shift()); e.lege('fels', p, { max: 12, dauer: 30, gross: 1, stoss: 0 }); }
const bergbrecher = {
  stand: (e) => [liegende(e).length, e.w.n],
  zauber(e, i, g) {
    if (i === 0 || i === 1) { const warte = i ? 0.02 : 0.55, ziel = g && { x: g.x, y: g.y }; e.spaeter(warte, () => { const o = e.h.acht?.einschlag ?? ziel; if (!o) return; if (!i) { const d = liegende(e).filter((q) => weit(q, o) <= 2.5).sort((a, b) => weit(a, o) - weit(b, o))[0]; if (d) rolleLos(e, d); } legeFels(e, o); }); }
    if (i === 3) e.spaeter(2, () => { const o = e.h.acht?.einschlag; if (o) legeFels(e, o); });
  },
  takt(e) {
    const l = liegende(e), { stolperstein: s, angestossen: a, lawine: w, letzterfels: f, baustein: b, steinschleuder: q } = e.k;
    if (w && l.length >= w.n && (e.uhren.get('lawine') ?? 0) <= e.zeit) { const m = l.find((d) => l.filter((o) => weit(o, d) <= w.r).length >= w.n); if (m && e.alle.some((g) => boden(g) && weit(g, m) < 5)) { e.pause('lawine', w.p); e.war('lawine'); e.wort(m, 'Lawine!'); l.filter((o) => weit(o, m) <= w.r).forEach((d, i) => e.spaeter(i * 0.15, () => rolleLos(e, d, w.a))); } }
    if (s || a) for (const d of l) for (const g of e.s.umkreis(d.x, d.y, 0.9)) if (boden(g)) { if (s) { e.bremse(g, s.a, 0.4); e.war('stolperstein'); } if (a && !boss(g) && d.stoss < a.n && weit(g, d) < 0.5 && !(d.hat ??= new Set()).has(g.nr)) { d.hat.add(g.nr); d.stoss++; e.halte(g, a.d); e.war('angestossen'); } }
    if (f && e.offen('letzterfels')) { const g = e.vorn(e.alle.filter((q2) => e.vorbei(q2))); if (g) { e.einmal('letzterfels'); e.war('letzterfels'); for (const q2 of e.knall(g, 1.3, f.a, { stark: 3, typ: 'held', bild: { fels: true } })) if (!q2.weg) e.halte(q2, f.d); legeFels(e, g); } }
    if (b && l.length) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((d) => weit(d, t) <= b.r)); if (t.length) { e.boost('baustein', t, 'schaden', b.a, 0.4); e.war('baustein'); } }
    if (q && l.length && (e.uhren.get('steinschleuder') ?? 0) <= e.zeit) { const t = e.tuerme(e.h, 5).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0], z = t && e.stark(99, e.alle.filter((g) => weit(g, t) <= Math.max(3.5, e.s.reichweite(t)))); if (z) { e.pause('steinschleuder', q.p); e.war('steinschleuder'); e.nimm(l[0]); e.s.melde('kunst', { form: 'felsflug', x: t.x, y: t.y, zx: z.x, zy: z.y, dauer: 0.5, farbe: e.farbe }); const nr = z.nr; e.spaeter(0.5, () => { if (!z.weg && z.nr === nr) { e.s.melde('kunst', { form: 'wumms', x: z.x, y: z.y, r: 0.8, stark: 2, farbe: e.farbe, fels: true, flug: !!z.daten.flug }); e.weh(z, q.a, 'held'); } }); } }
  },
  turm(e, t, g) { const q = e.k.querschlaeger; if (!q) return; const d = liegende(e).find((o) => weit(o, g) <= 1.1 && !(o.splittert > e.zeit)); if (!d) return; d.splittert = e.zeit + q.p; e.war('querschlaeger'); e.knall(d, 1.2, q.a, { bild: { fels: true } }); },
  schutz(e) { const w = e.k.steinwall; if (!w) return 0; const n = liegende(e).filter((d) => weit(d, e.h) <= w.r).length; if (n) e.war('steinwall'); return n * w.a; },
};

// ---------- Falk ----------
const platz = (t) => `${t.kx},${t.ky}`;
const kunde = (e) => { const k = e.buch.kunden; if (!k) return null; let b = null; for (const t of e.s.tuerme) { const n = k[platz(t)]; if (n && (!b || n > b.n)) b = { t, n }; } return b; };
const quartiermeister = {
  stand: (e) => [Math.min(e.w.m, kunde(e)?.n ?? 0), e.w.m],
  /** Jede Lieferung an einen Turm: Nachschub, Kurierlauf, Ersatzsehne, Fliegender Wechsel. */
  geliefert(e, t, g) {
    const k = e.buch.kunden ??= {}; k[platz(t)] = Math.min(999, (k[platz(t)] ?? 0) + 1); e.z.n = (e.z.n ?? 0) + 1; e.buch.ware = Math.min(999, (e.buch.ware ?? 0) + 1); const { eilware: a, sammelbestellung: b, schwereware: c, grosslieferung: d } = e.k;
    if (a && kunde(e)?.t === t) e.spaeter(0.25, () => { if (e.schuss(t, a.a)) e.war('eilware'); });
    if (b && e.jeder('sammel', b.j)) { let n = 0; for (const q of e.schuetzen(t, 4).filter((q) => q !== t)) if (n < b.z && e.schuss(q, b.a)) n++; if (n) e.war('sammelbestellung'); }
    if (c && g && gross(g)) { e.war('schwereware'); e.brich(g, c.b, c.d); e.spaeter(0.15, () => e.schuss(t, c.a, g)); }
    if (d && (e.z.gross = (e.z.gross ?? 0) + 1) >= d.n) { e.z.gross = 0; let n = 0; for (const q of e.schuetzen(e.h, 99)) if (e.schuss(q, d.a)) n++; if (n) { e.war('grosslieferung'); e.wort(e.h, 'Großlieferung!'); e.ring(e.h, 3); } }
  },
  zauber(e, i) { const s = e.k.sperrgut; if (i !== 1 || !s) return; const w = e.wegbei(e.z.stand ?? e.h); if (w) { e.lege('kiste', w, { max: 3, dauer: 20, rest: s.n, hat: new Set() }); e.war('sperrgut'); } },
  takt(e) {
    const k = kunde(e), { sperrgut: s, ausverkauf: a } = e.k; e.z.stand = { x: e.h.x, y: e.h.y }; if (k) { e.boost('stammkunde', [k.t], 'schaden', e.w.a * Math.min(e.w.m, k.n), 0.4); const d = e.von('kunde')[0]; if (!d || d.x !== k.t.x || d.y !== k.t.y) { if (d) e.nimm(d); e.lege('kunde', k.t, { ring: 0.62, hell: 0.5, max: 1 }); } }
    if (s) for (const d of e.von('kiste')) for (const g of e.s.umkreis(d.x, d.y, 0.55)) if (boden(g) && !boss(g) && !d.hat.has(g.nr)) { d.hat.add(g.nr); e.halte(g, s.d); if (--d.rest <= 0) { e.nimm(d); break; } }
    if (a && e.offen('ausverkauf')) { const g = e.vorn(e.alle.filter((q) => e.vorbei(q, a.f))); if (g) { let n = 0; for (const t of e.schuetzen(g, 7)) for (let i = 0; i < a.n; i++) if (e.s.trifftBei(t, g)) { n++; e.spaeter(i * 0.3, () => e.schuss(t, a.a, g)); } if (n) { e.einmal('ausverkauf'); e.war('ausverkauf'); e.wort(g, 'Alles muss raus!'); } } }
  },
  tod(e, g) { const n = e.k.notration; if (n && e.vorbei(g) && e.einmal('notration', n.n)) { e.war('notration'); for (const q of e.helden()) e.heile(q, n.a); } },
  welle(e) {
    const { einweihung: a, trinkgeld: b } = e.k; e.buch.zieht = 0; if (b && e.buch.ware) { const n = Math.min(b.m, Math.floor(e.buch.ware / b.n)); if (n) { e.s.gold += n; e.war('trinkgeld'); e.wort(e.h, `+${n} Gold`, '#ffd24a'); } } e.buch.ware = 0;
    const neu = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && (t.neu || e.buch.stufen && e.buch.stufen[platz(t)] !== t.stufe)); if (a && neu.length) { e.boost('einweihung', neu, 'tempo', a.a, 999); e.war('einweihung'); } e.buch.stufen = Object.fromEntries(e.s.tuerme.map((t) => [platz(t), t.stufe]));
  },
  rabatt: (e, art) => (art === 'turm' && e.k.mengenrabatt ? e.war('mengenrabatt').a : 0),
  /** Voller Preis beim Verkauf, einmal je Pause. */
  vollerpreis: (e) => !!e.k.kulanz && e.buch.zieht !== 1 && !!e.war('kulanz'),
};

// ---------- Rurik ----------
const NAMEN = ['Grauzahn', 'Flocke', 'Knöpfchen', 'Brummbart'];
const tiere = (e) => e.s.schatten.aktiv.filter((s) => !s.weg && s.held === e.h && s.eigen === 'gefaehrte'), stufeVon = (e, w) => Math.min(e.w.m, Math.floor((e.buch.biss?.[w.platz] ?? 0) / Math.max(1, e.w.n - (e.k.gutgefuettert?.n ?? 0)))), gewachsen = (e) => tiere(e).reduce((n, w) => n + stufeVon(e, w), 0);
function zaehle(e, w, n) { const vor = stufeVon(e, w), l = e.buch.biss ??= [0, 0, 0, 0]; l[w.platz] = Math.min(400, (l[w.platz] ?? 0) + n); if (stufeVon(e, w) > vor) { e.wort(w, `${NAMEN[w.platz] ?? 'Wolf'} wächst`); e.ring(w, 0.7); } }
const bestienmeister = {
  stand: (e) => [gewachsen(e), Math.max(1, tiere(e).length) * e.w.m],
  takt(e) {
    const l = tiere(e), { leibwache: a, wachhund: b, welpe: c, umzingelt: d } = e.k; for (const w of l) w.gross = 1 + stufeVon(e, w) * 0.04;
    if (a) { const n = l.filter((w) => weit(w, e.h) <= a.r).length; if (n) { e.war('leibwache'); e.schirm(e.h, n * a.a, 0.4, 'leibwache'); } }
    if (b && l.length) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((w) => weit(w, t) <= b.r)); if (t.length) { e.war('wachhund'); e.boost('wachhund', t, 'tempo', b.a, 0.4); } }
    if (d && l.length > 1) for (const g of e.alle) if (gross(g) && l.filter((w) => w.beisst === g.nr && weit(w, g) < 1).length > 1) { e.war('umzingelt'); e.mal(g, d.a, 0.5); }
    if (c && !e.buch.welpe && gewachsen(e) >= c.n) { e.buch.welpe = 1; e.wort(e.h, 'Ein Welpe!'); } if (c && e.buch.welpe) { let w = l.find((q) => q.platz === 2); if (!w && l.length >= 2) { e.war('welpe'); w = e.rufe('wolf', e.h, 9, 0, { eigen: 'gefaehrte', platz: 2 }); } if (w) { const v = l.find((q) => q.platz === 0); w.rest = 9; if (v) w.schaden = v.schaden * 0.7; w.gross = 0.75 + stufeVon(e, w) * 0.04; } }
  },
  /** Ein Wolf beißt zu. Liefert den Faktor für diesen Biss. */
  biss(e, w, g) {
    let n = 1 + stufeVon(e, w) * e.w.a; const { festbiss: a, faehrte: b, warmeschnauze: c } = e.k; if (a) { w.fest = w.festNr === g.nr ? Math.min(a.m, (w.fest ?? 0) + 1) : 0; w.festNr = g.nr; if (w.fest) { n += w.fest * a.a; e.war('festbiss'); } }
    if (b && e.vorbei(g)) { n += b.a; e.bremse(g, b.b, 1); e.war('faehrte'); } if (e.z.heult > e.zeit) n += e.k.geheul?.a ?? 0; if (c && e.jeder('schnauze', c.j)) { e.war('warmeschnauze'); e.heile(e.h, c.a); } e.z.beisser = { w, nr: g.nr }; return n;
  },
  tod(e, g, held) {
    const q = e.k.gutgefuettert, l = tiere(e); if (e.z.beisser?.nr === g.nr && e.z.beisser.w && held === e.h) {
      const w = e.z.beisser.w, { rudeljagd: a, geheul: b } = e.k; zaehle(e, w, 1);
      if (a) { const z = e.nah(w, 2.6).filter((n) => n !== g && boden(n))[0]; if (z) { e.war('rudeljagd'); e.strahl(w, z, '#ffd8a0', false); w.x = z.x; w.y = z.y + 0.4; e.spaeter(0.08, () => e.weh(z, a.a, 'held')); } }
      if (b && (e.z.fiel = (e.z.fiel ?? 0) + 1) >= b.n) { e.z.fiel = 0; e.z.heult = e.zeit + b.d; e.war('geheul'); e.wort(e.h, 'Auuuh!'); e.ring(e.h, 3); for (const n of e.nah(e.h, 3)) if (!gross(n)) e.schieb(n, 1); }
    } else if (q && !held) { const w = l.find((n) => weit(n, g) <= q.r); if (w) { e.war('gutgefuettert'); zaehle(e, w, 0.5); } }
  },
  zauber(e, i, g, l) {
    const z = e.k.zaehmen; if (i !== 0 || !z || !e.offen('zaehmen')) return; const q = l.filter((n) => !n.weg && boden(n) && !gross(n)).sort((a, b) => b.lp - a.lp)[0]; if (!q) return; e.einmal('zaehmen'); e.war('zaehmen'); const { x, y, art } = q; e.s.schade(q, q.lp * 1e4, 'zauber', e.h); e.wort({ x, y }, 'Gezähmt'); e.rufe(art, { x, y }, z.d, z.a);
  },
};
export default { bergbrecher, quartiermeister, bestienmeister };
