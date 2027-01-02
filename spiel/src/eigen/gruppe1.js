// Eigenheiten: Mei (Silben), Pim (Sorten), Doro (Stollennetz), Levin (Gespannte Leinen), Sahir (Schuldbuch), Maris (Wanderlicht).
import { boden, boss, gross, neben, weit } from '../eigenheit.js';
import { gezeichnet, zeichne10, kappen, beleuchte } from '../kuenste10.js';

// ---------- Mei ----------
const schreibe = (e, g, menge) => zeichne10(e.s, g, { h: e.h, menge: e.h.schaden * menge, dauer: 6 });
const tintenmeisterin = {
  ultende(e, z) { const a = e.k.feuerundeis; if (!a || !z) return; e.war('feuerundeis'); const p = { x: z.x, y: z.y }; e.wort(p, 'Feuer und Eis', '#ffffff'); for (const g of e.knall(p, a.r, a.a, { stark: 3, farbe: '#ff8a4a' })) if (!g.weg) e.bremse(g, a.b, a.d); e.ring(p, a.r + 0.2, '#8ae0ff'); },
  stand: (e) => [(e.z.worte ?? 0) % 3 + (e.z.worte && e.z.worte % 3 === 0 ? 3 : 0), 3, e.z.silbe === 'held' ? '#ffd28a' : '#8a9aff'],
  kunst(e, art, { g, p, menge, turm, held }) {
    if (art !== 'zeichen') return; const { nasserrand: a, diktiert: b, abschrift: c, gesamtausgabe: d, letzteswort: l } = e.k, silbe = turm ? 'turm' : 'held';
    if (a) { e.war('nasserrand'); e.zone(p, 0.8, a.d, a.a); } if (b && turm) { e.war('diktiert'); e.boost(`diktiert-${turm.kx},${turm.ky}`, [turm], 'tempo', b.a, b.d); }
    if (d && !g.weg && (e.buch.worte ?? 0) >= d.n) { e.war('gesamtausgabe'); e.h.kette.abgeleitet(g, menge * d.a * Math.min(d.m, Math.floor(e.buch.worte / d.n))); }
    if (c && turm && e.jeder('abschrift', c.j)) { const n = e.nah(p, 2).find((q) => q !== g && !gezeichnet(e.s, q)); if (n) { e.war('abschrift'); e.strahl(p, n, '#8a9aff', false); zeichne10(e.s, n, { h: e.h, menge: menge * 0.8, dauer: 5 }); } }
    if (l && gross(g) && !g.weg) { const z = (e.z.letzte ??= new Map()), n = (z.get(g.nr) ?? 0) + 1; z.set(g.nr, n % l.n); if (n >= l.n) { e.war('letzteswort'); e.wort(g, 'Ende.', '#ffffff'); e.halte(g, l.d); e.knall(g, 0.6, 0, { stark: 3 }); e.weh(g, l.a); } }
    const alt = e.z.silbe; e.z.silbe = silbe; if (!alt || alt === silbe) return; e.z.silbe = null; this.sprich(e, p, g, silbe === 'held');
  },
  sprich(e, p, g, feuer) {
    const { ganzersatz: a, fettgedruckt: b, papierschild: c, trostbrief: d, gestrichen: f } = e.k, n = e.z.worte = (e.z.worte ?? 0) + 1, satz = a && n % a.j === 0, r = satz ? 2.4 : 1.2; e.buch.worte = Math.min(9999, (e.buch.worte ?? 0) + 1); if (satz) e.war('ganzersatz');
    e.wort(p, feuer ? 'Feuer' : 'Eis', feuer ? '#ff9a5a' : '#8ae0ff'); let l; if (feuer) l = e.knall(p, r, e.w.a * (satz ? a.a : 1), { stark: satz ? 3 : 2, farbe: '#ff8a4a' }); else { l = e.nah(p, r); e.ring(p, r, '#8ae0ff'); for (const q of l) e.bremse(q, e.w.b, e.w.d); if (satz) for (const q of l) e.weh(q, e.w.a * 0.6); }
    if (b && gross(g) && !g.weg) { e.war('fettgedruckt'); e.weh(g, b.a); } if (f) { e.war('gestrichen'); for (const q of e.nah(p, Math.max(r, 1.5))) e.brich(q, f.n, f.d); }
    if (c) { e.war('papierschild'); e.schild(e.h, c.a, c.d); } if (d) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('trostbrief'); e.heile(q, d.a); } }
  },
  schmerz(e, von) { const a = e.k.gegenzeichen; if (a && von && e.pause('gegenzeichen', a.p)) { e.war('gegenzeichen'); schreibe(e, von, a.a); } },
  faengt(e, q) { const a = e.k.leereseite; if (!a || q !== e.h || !e.einmal('leereseite')) return false; e.war('leereseite'); q.lp = q.maxLp * a.a; e.wort(q, 'Leere Seite', '#ffffff'); e.ring(q, 2.5, '#ffffff'); for (const g of e.nah(q, 2.5)) schreibe(e, g, 1); return true; },
};

// ---------- Pim ----------
const SORTE = { gift: '#9af04a', schlaf: '#b8a0ff', licht: '#ffe88a' };
/** Der nächste Turm bestimmt die Sorte. Ohne Turm in der Nähe bleibt die Kappe, wie sie ist. */
const sorte = (e, k) => { const t = e.tuerme(k, 2.3, 1)[0]; return !t ? null : t.daten.gift ? 'gift' : t.daten.bremse && !t.daten.boden ? 'schlaf' : 'licht'; };
const reif = (e, k) => k.reif <= e.zeit;
const setzeKappe = (e, p, mehr = {}) => { const l = (e.h.gl ??= {}), f = e.h.faehigkeit(0), k = { x: p.x, y: p.y, ab: e.zeit, reif: e.zeit + 1.5, bis: e.zeit + 16, r: f.radius ?? 1.2, schaden: e.h.schaden, farbe: '#b8f05a', ...mehr }; (l.kappen ??= []).push(k); return k; };
const sporengaertnerin = {
  ultende(e) { const a = e.k.volleernte, w = a && e.wegbei(e.h); if (!w) return; e.war('volleernte'); for (let i = 0; i < a.n; i++) { const q = w.bahn[Math.max(0, Math.min(w.bahn.length - 1, w.i + 2 - i * 2))]; setzeKappe(e, q, { reif: e.zeit, bis: e.zeit + 25, schaden: e.h.schaden * a.a }); } },
  stand: (e) => [kappen(e.h).filter((k) => reif(e, k)).length, 3],
  kunst(e, art, { k }) {
    if (art !== 'kappe') return; const { zweiteernte: a, sporenwolke: b, bovist: c, pilzragout: d } = e.k, s = k.sorte ?? sorte(e, k), l = e.s.umkreis(k.x, k.y, k.r).filter((g) => !g.daten.ding), schwach = k.klein || k.ring ? 0.4 : 1;
    if (s === 'gift') for (const g of l) e.gift(g, e.w.g * schwach / 3, 3); if (s === 'schlaf') for (const g of l) gross(g) ? e.bremse(g, 0.25, 2) : e.halte(g, e.w.s * schwach); if (s === 'licht') for (const g of l) e.mal(g, e.w.m, 3);
    if (k.reifte && k.reifte > 0) for (const g of l) e.weh(g, 0); if (c) for (const g of l) if (gross(g)) { e.war('bovist'); e.weh(g, c.a * schwach); }
    if (b && !k.klein && !k.ring) { e.war('sporenwolke'); e.zone(k, k.r, b.d, b.a, { farbe: SORTE[s] ?? '#b8f05a' }); } if (d && !k.ring) { const h = e.helden(d.r, k).filter((q) => q.lp < q.maxLp); if (h.length) e.war('pilzragout'); for (const q of h) e.heile(q, d.a * (k.klein ? 0.5 : 1)); }
    if (a && !k.klein && !k.ring && !k.gejagt) { e.war('zweiteernte'); const p = { x: k.x, y: k.y }; e.spaeter(0.05, () => setzeKappe(e, p, { klein: true, riese: 0.6, schaden: k.schaden * a.a, r: k.r * 0.8 })); }
  },
  takt(e) {
    const l = kappen(e.h), { riesenpilz: a, wurzelnetz: b, pilzfaeden: c } = e.k; e.dinge = e.dinge.filter((d) => d.art !== 'sorte' || !d.k.weg && l.includes(d.k));
    for (const k of l) if (k.sorte === undefined) { k.sorte = sorte(e, k); if (k.sorte) e.lege('sorte', k, { max: 12, k, ring: 0.6, farbe: SORTE[k.sorte], hell: 0.7 }); }
    if (a) for (const k of l) if (!k.riese && e.zeit - k.reif >= a.n) { k.riese = 1.8; k.r *= 1 + a.r; k.schaden *= 1 + a.a; k.bis = Math.max(k.bis, e.zeit + 10); e.war('riesenpilz'); e.ring(k, k.r, '#b8f05a'); }
    if (b && l.length) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((k) => weit(k, t) <= b.r)); if (t.length) { e.war('wurzelnetz'); e.boost('wurzelnetz', t, 'tempo', b.a, 0.4); } }
    if (c) { e.dinge = e.dinge.filter((d) => d.art !== 'faden'); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (weit(l[i], l[j]) <= c.r && e.von('faden').length < 6) { const p = l[i], q = l[j]; e.lege('faden', p, { zx: q.x, zy: q.y, breit: 0.25, hell: 0.8, dauer: 0.4, max: 6 }); for (const g of e.alle) if (boden(g) && neben(g, p.x, p.y, q.x, q.y) <= 0.35 && e.pause(`faden${g.nr}`, 2.5)) { e.war('pilzfaeden'); e.bremse(g, 0.3, 1); e.weh(g, c.a); } } }
  },
  schutz(e) { const a = e.k.moosbett; if (!a || !kappen(e.h).some((k) => weit(k, e.h) <= a.r)) return 0; e.war('moosbett'); return a.a; },
  schmerz(e, von) { const a = e.k.tarnkappe; if (a && von && e.pause('tarnkappe', a.p)) { e.war('tarnkappe'); e.knall(von, 1, a.a, { stark: 2, farbe: '#b8f05a', bild: { spore: true } }); } },
  turm(e, t, g) { const a = e.k.angetippt; if (!a) return; const k = kappen(e.h).find((k) => reif(e, k) && weit(k, g) <= 1.4); if (k && e.jeder('angetippt', a.j)) { e.war('angetippt'); e.knall(k, 1.1, a.a, { farbe: '#b8f05a', bild: { spore: true } }); } },
  tod(e, g) { const a = e.k.reifezeit; if (!a) return; for (const k of kappen(e.h)) if (weit(k, g) <= a.r && (k.humus ?? 0) < a.m) { k.humus = (k.humus ?? 0) + 1; k.reif = Math.min(k.reif, e.zeit); k.schaden *= 1 + a.a; e.war('reifezeit'); } },
  welle(e) { const a = e.k.ueberwintern; if (!a) return; e.war('ueberwintern'); const alt = (e.z.alt?.stehen ?? []).slice(0, 3), w = e.wegbei(e.h); e.spaeter(0.3, () => { for (const k of alt) setzeKappe(e, k, { reif: e.zeit, bis: e.zeit + 40, schaden: k.schaden, r: k.r }); if (w) for (let i = 0; i < a.n; i++) { const p = e.wegab(e.h, -1 - i * 2); if (p) setzeKappe(e, p, { bis: e.zeit + 40 }); } }); },
  ende(e) { e.z.stehen = kappen(e.h).filter((k) => !k.klein).map(({ x, y, schaden, r }) => ({ x, y, schaden, r })); },
};

// ---------- Doro ----------
const schaechte = (e) => e.von('schacht');
const stollenbohrer = {
  ultende(e) { const a = e.k.allesbricht, l = a ? schaechte(e) : []; if (l.length) e.war('allesbricht'); l.forEach((s, i) => e.spaeter(i * 0.15, () => e.knall(s, a.r, a.a, { stark: 3, nur: boden, bild: { fels: true } }))); },
  bleibt: ['schacht'],
  stand: (e) => [schaechte(e).length, e.w.n],
  zauber(e, i) { if (i !== 0 && i !== 4) return; const alt = e.z.marke; e.spaeter(0.05, () => { this.bebe(e); const o = e.h.gl?.marke ?? alt ?? e.h; if (!i) e.z.marke = { x: o.x, y: o.y }; const m = [0, -2, 2, -4, 4].map((n) => e.wegab(o, n)).find((p) => p && !schaechte(e).some((d) => weit(d, p) < 1.1)); if (!m) return; e.lege('schacht', m, { max: e.w.n, form: 'schacht', tief: 0, gasAb: 0, ring: 0.55, hell: 0.5 }); }); },
  kunst(e, art) { if (art === 'reise') this.bebe(e); },
  bebe(e) {
    const l = schaechte(e), { nachgebohrt: a, querschlag: b, hohlraum: c, brotzeit: d, hauptschacht: f } = e.k; if (!l.length) return;
    for (const s of l) { const mehr = a ? Math.min(a.m, s.tief) * a.a : 0; if (mehr) e.war('nachgebohrt'); s.tief++; for (const g of e.knall(s, 1.1, e.w.a * (1 + mehr), { stark: 1 + Math.min(2, Math.floor(s.tief / 3)), nur: boden, bild: { fels: true } })) if (c && gross(g) && !g.weg) { e.war('hohlraum'); e.brich(g, c.n, c.d); e.weh(g, c.a); } }
    if (b) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (weit(l[i], l[j]) <= b.r) { e.war('querschlag'); e.bahn(l[i], l[j], 0.55, b.a, { nur: boden }); }
    if (d && e.h.lp < e.h.maxLp) { e.war('brotzeit'); e.heile(e.h, d.a * l.length); } if (f && l.length >= f.n) { const schon = new Set(); for (const s of l) { const t = e.schuetzen(s, 2.5).filter((t) => !schon.has(t)).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x))[0]; if (t && e.schuss(t, f.a)) { schon.add(t); e.war('hauptschacht'); } } }
  },
  takt(e) {
    const l = schaechte(e), { einsturz: a, stuetzbalken: b, versorgungsgang: c, erzader: d } = e.k; if (!l.length) return;
    if (a && (e.uhren.get('einsturz') ?? 0) <= e.zeit) for (const s of l) { const n = e.s.umkreis(s.x, s.y, 1.2).filter(boden); if (n.length >= a.n || n.some(boss)) { e.pause('einsturz', a.p); e.war('einsturz'); e.wort(s, 'Einsturz!'); for (const g of e.knall(s, 1.5, a.a, { stark: 3, nur: boden, bild: { fels: true } })) if (!g.weg) e.halte(g, a.d); e.nimm(s); break; } }
    if (b) for (const q of e.helden()) if (l.some((s) => weit(s, q) <= b.r)) { e.war('stuetzbalken'); e.schirm(q, b.a, 0.4, 'balken'); }
    if (c) for (const q of e.helden()) if (q.lp < q.maxLp * c.u && e.einmal(`gang-${q.id}`)) { const s = [...schaechte(e)].sort((x, y) => e.nah(x, 2.5).length - e.nah(y, 2.5).length)[0]; if (!s) break; e.war('versorgungsgang'); e.wort(q, 'Ab nach unten!'); e.strahl(q, s); q.x = s.x; q.y = s.y; q.weg = []; q.ziel = null; e.heile(q, c.a); }
    if (d) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((s) => weit(s, t) <= d.r)); if (t.length) { e.war('erzader'); e.boost('erzader', t, 'schaden', d.a, 0.4); } }
  },
  turm(e, t, g) { const a = e.k.schlagwetter; if (!a || !boden(g)) return; const s = schaechte(e).find((s) => s.gasAb <= e.zeit && weit(s, g) <= 1.1); if (s) { s.gasAb = e.zeit + a.p; e.war('schlagwetter'); e.knall(s, 1.2, a.a, { stark: 2, farbe: '#ff9a4a', nur: boden }); } },
  schmerz(e, von) { const a = e.k.abraumhalde; if (a && von && e.pause('abraumhalde', a.p)) { e.war('abraumhalde'); e.weh(von, a.a, 'held'); e.bremse(von, a.b, a.d); } },
  welle(e) { const a = e.k.foerderkorb, n = schaechte(e).length; for (const s of schaechte(e)) { s.gasAb = 0; s.seit = e.zeit; } if (!a || !n) return; e.war('foerderkorb'); e.s.gold += n * a.n; e.wort(e.h, `+${n * a.n} Gold`, '#ffd24a'); if (e.s.welle % a.j === 0) e.s.holz += 1; },
};

// ---------- Levin ----------
const schnitt = (p, q, a, b) => { const rx = q.x - p.x, ry = q.y - p.y, sx = b.x - a.x, sy = b.y - a.y, n = rx * sy - ry * sx; if (Math.abs(n) < 1e-6) return null; const t = ((a.x - p.x) * sy - (a.y - p.y) * sx) / n, u = ((a.x - p.x) * ry - (a.y - p.y) * rx) / n; return t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98 ? { x: p.x + rx * t, y: p.y + ry * t } : null; };
const leinen = (e) => e.von('leine'), ziel = (d) => ({ x: d.zx, y: d.zy }), an = (d, p) => neben(p, d.x, d.y, d.zx, d.zy);
const drachenlenker = {
  ultende(e) { const a = e.k.leinengekappt, l = a ? leinen(e) : []; if (l.length) e.war('leinengekappt'); for (const d of l) e.bahn(d, ziel(d), 0.6, a.a, { farbe: '#bfe6ff' }); },
  bleibt: (e) => (e.k.grossesnetz ? ['leine', 'knoten'] : []),
  stand: (e) => [leinen(e).length, e.k.grossesnetz?.n ?? e.w.n],
  zauber(e, i) {
    if (i) return; e.spaeter(0.05, () => { const z = e.h.gl?.schnuere?.at(-1); if (!z) return; if (e.k.grossesnetz) e.war('grossesnetz'); e.lege('leine', z.a, { max: e.k.grossesnetz?.n ?? e.w.n, zx: z.b.x, zy: z.b.y, breit: 0.16, hell: 0.75, hoch: 0.4, schon: new Map() });
      for (const k of e.von('knoten')) e.nimm(k); const l = leinen(e); for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const p = schnitt(l[a], ziel(l[a]), l[b], ziel(l[b])); if (p) e.lege('knoten', p, { max: 10, form: 'netz', gross: 0.9, ring: e.k.masche?.r ?? 0.55, hell: 0.5, schon: new Map() }); } });
  },
  takt(e) {
    const l = leinen(e), { sicherungsleine: f, windfahne: w } = e.k; if (!l.length) return; const da = e.alle; for (const d of l) for (const g of da) if (!g.weg && an(d, g) <= 0.32 && !(d.schon.get(g.nr) > e.zeit)) { d.schon.set(g.nr, e.zeit + 5); this.streift(e, g, e.w.a); }
    const m = e.k.masche, r = m?.r ?? 0.55; for (const k of e.von('knoten')) for (const g of da) if (!g.weg && weit(k, g) <= 0.55 && !(k.schon.get(g.nr) > e.zeit)) { const n = m ? e.nah(k, r) : [g]; if (m) { e.war('masche'); e.ring(k, r); } for (const q of n) { k.schon.set(q.nr, e.zeit + 4); this.streift(e, q, e.w.b, true); } }
    if (w) { const t = e.s.tuerme.filter((t) => t.daten.typ && !t.daten.held && l.some((d) => an(d, t) <= w.r)); if (t.length) { e.war('windfahne'); e.boost('windfahne', t, 'weite', w.a, 0.4); } }
  },
  streift(e, g, faktor, knoten = false) {
    const { verheddert: a, hochgespannt: b, drachenschwarm: c, seiltanz: d } = e.k, z = (e.z.wirr ??= new Map()), n = z.get(g.nr) ?? 0; z.set(g.nr, n + 1); let mehr = 0; if (a && n) { e.war('verheddert'); mehr += Math.min(a.m, n) * a.a; } if (b && g.daten.flug) { e.war('hochgespannt'); mehr += b.a; e.bremse(g, b.b, b.d); }
    if (knoten && !gross(g)) e.halte(g, e.w.d); if (knoten && d && e.h.lp < e.h.maxLp) { e.war('seiltanz'); e.heile(e.h, d.a); } e.strahl({ x: g.x - 0.2, y: g.y }, { x: g.x + 0.2, y: g.y }, '#bfe6ff', false); e.weh(g, faktor * (1 + mehr));
    if (c && (e.z.streif = (e.z.streif ?? 0) + 1) % c.n === 0 && e.einmal('drachenschwarm', c.m)) { e.war('drachenschwarm'); e.wort(e.h, 'Drachenschwarm!'); for (let i = 0; i < c.z; i++) e.spaeter(i * 0.35, () => { const q = e.dicht(1.3, 99); if (q) { e.s.melde('kunst', { form: 'drachensturz', x: e.h.x, y: e.h.y, zx: q.x, zy: q.y, farbe: e.farbe, flug: !!q.daten.flug }); const p = { x: q.x, y: q.y }; e.spaeter(0.35, () => e.knall(p, 1.2, c.a, { stark: 2 })); } }); }
  },
  turm(e, t, g, menge) { const a = e.k.seilbahn; if (!a || !(menge > 0)) return; const d = leinen(e).find((d) => an(d, g) <= 0.45); if (!d) return; const n = e.alle.filter((q) => q !== g && an(d, q) <= 0.45).sort((x, y) => weit(x, g) - weit(y, g))[0]; if (n) { e.war('seilbahn'); e.strahl(g, n, '#bfe6ff', false); e.h.kette.abgeleitet(n, menge * a.a); } },
  tod(e, g) { const a = e.k.drachenpost; if (a && leinen(e).some((d) => an(d, g) <= 0.5)) { e.war('drachenpost'); e.eile(0, a.s); } },
  schutz(e) { const a = e.k.sicherungsleine; if (!a || !leinen(e).some((d) => an(d, e.h) <= a.r)) return 0; e.war('sicherungsleine'); return a.a; },
  schmerz(e, von) { const { seitenboe: a, abheben: b } = e.k; if (a && von && boden(von) && weit(von, e.h) < 1.8 && e.pause('seitenboe', a.p)) { if (e.schieb(von, a.n)) e.war('seitenboe'); } if (b && e.h.lp < e.h.maxLp * b.u && e.einmal('abheben')) { e.war('abheben'); e.z.oben = e.zeit + b.d; e.wort(e.h, 'Abheben!'); e.ring(e.h, 1.5); e.lege('oben', e.h, { dauer: b.d, form: 'netz', hoch: 1.9, gross: 1.2 }); } },
  weicht(e, von) { return e.z.oben > e.zeit && !!von && boden(von); },
};

// ---------- Sahir ----------
const grenze = (e) => e.h.schaden * e.w.m * (e.k.beglichen ? 2 : 1), voll = (e) => Math.min(1, (e.z.konto ?? 0) / Math.max(1, grenze(e))), zahlein = (e, n) => { e.z.konto = Math.min(grenze(e), (e.z.konto ?? 0) + n); };
const waagmeister = {
  ultende(e) { const a = e.k.kassensturz; if (!a) return; const l = [...e.alle].sort((x, y) => y.lp - x.lp).slice(0, a.z); if (l.length) e.war('kassensturz'); for (const g of l) { e.s.melde('kunst', { form: 'muenzwurf', x: e.h.x, y: e.h.y, zx: g.x, zy: g.y, farbe: '#ffd27a', flug: !!g.daten.flug }); e.weh(g, a.a); } },
  stand: (e) => [Math.round(voll(e) * 8), 8, undefined, `Konto zu ${Math.round(voll(e) * 100)} % gefüllt`],
  tod(e, g, held, rest) { if (!(rest > 0)) return; if (held) zahlein(e, rest); else if (e.k.beglichen) zahlein(e, Math.min(rest, e.h.schaden)); },
  takt(e, dt) {
    const { zinsen: a, umverteilung: b, ausgewogen: c, beglichen: d } = e.k; if (a) { e.war('zinsen'); zahlein(e, e.h.schaden * a.a * dt); }
    if (b && e.pause('umverteilung', b.p)) { const l = e.helden(), arm = e.wund(), reich = l.reduce((x, y) => (y.lp / y.maxLp > x.lp / x.maxLp ? y : x), l[0]); if (arm && reich !== arm && arm.lp < arm.maxLp * 0.9 && reich.lp > reich.maxLp * 0.5) { const n = reich.maxLp * b.a; reich.lp -= n; e.war('umverteilung'); e.strahl(reich, arm, '#ffd27a', false); e.heile(arm, n * 2 / arm.maxLp); } }
    if (c) { const t = e.tuerme(e.h, c.r).sort((x, y) => e.s.turmSchaden(x) * (x.daten.takt ?? 1) - e.s.turmSchaden(y) * (y.daten.takt ?? 1)).slice(0, c.z); if (t.length) { e.war('ausgewogen'); e.boost('ausgewogen', t, 'schaden', c.a, 0.4); } }
    if (d && voll(e) > 0.15 && (e.uhren.get('beglichen') ?? 0) <= e.zeit) { const g = e.alle.find((q) => boss(q) && weit(q, e.h) <= e.h.reichweite + 1); if (g) { e.pause('beglichen', d.p); e.war('beglichen'); e.wort(g, 'Die Rechnung, bitte!'); this.zahle(e, g); } }
  },
  kunst(e, art, { a, b }) { if (art !== 'waage') return; const q = e.k.zuleicht; if (q) for (const g of [a, b]) if (!g.weg) { e.war('zuleicht'); e.brich(g, q.n, q.d); } },
  zauber(e, i) { if (i === 0) this.zahle(e, e.stark(e.h.reichweite + 0.6)); },
  zahle(e, g) {
    const menge = e.z.konto ?? 0, anteil = voll(e); if (!g || menge < e.h.schaden * 0.2) return; e.z.konto = 0; const { ratenzahlung: a, grossschuldner: b, provision: c, trinkgeldkasse: d } = e.k, l = a ? [g, ...e.nah(g, 2.5).filter((q) => q !== g)].slice(0, a.z) : [g]; if (a) e.war('ratenzahlung');
    for (const q of l) { let m = a ? a.a : 1; if (b && gross(q)) { e.war('grossschuldner'); m += b.a; } e.s.melde('kunst', { form: 'muenzwurf', x: e.h.x, y: e.h.y, zx: q.x, zy: q.y, farbe: '#ffd27a', flug: !!q.daten.flug }); e.h.kette.abgeleitet(q, menge * m); } e.wort(g, `${Math.round(menge)}`, '#ffd27a');
    if (c) for (const t of e.schuetzen(e.h, 4).slice(0, c.z)) if (e.schuss(t, c.a, g)) e.war('provision'); if (d && anteil >= 0.5 && e.einmal('kasse', d.m)) { e.war('trinkgeldkasse'); e.s.gold += d.g; e.wort(e.h, `+${d.g} Gold`, '#ffd24a'); }
  },
  schmerz(e, von, verlust) { const a = e.k.schmerzensgeld; if (a && verlust > 0) { e.war('schmerzensgeld'); zahlein(e, Math.min(e.h.schaden, verlust / e.h.maxLp * e.h.schaden * 6 * a.a)); } },
  schutz(e) { const a = e.k.ruecklage, n = a ? voll(e) * a.a : 0; if (n > 0) e.war('ruecklage'); return n; },
  faengt(e, q) { const a = e.k.neuntesleben; if (!a || q !== e.h || (e.z.konto ?? 0) < e.h.schaden * a.k || !e.einmal('neuntesleben')) return false; e.war('neuntesleben'); e.z.konto = 0; q.lp = q.maxLp * a.a; e.wort(q, 'Noch ein Leben'); e.ring(q, 2); return true; },
};

// ---------- Maris ----------
const lichter = (e) => e.von('licht').filter((d) => d.t && e.s.tuerme.includes(d.t));
const leuchtfeuertraegerin = {
  ultende(e) { const a = e.k.leuchtspur_maris; if (!a) return; const l = e.tuerme(e.h, 99).sort((x, y) => e.s.turmSchaden(y) - e.s.turmSchaden(x)).slice(0, a.z); if (!l.length) return; e.war('leuchtspur_maris'); e.boost('leuchtspur', l, 'schaden', a.a, a.d); for (const t of l) { e.strahl(e.h, t, '#ffe88a'); e.ring(t, 1, '#ffe88a'); } },
  stand: (e) => { const l = lichter(e)[0]; return [l ? l.n : 0, e.w.n + (e.k.lampenoel?.n ?? 0)]; },
  zauber(e, i) { if (i) return; const soll = e.k.zweiteslicht ? e.k.zweiteslicht.z ?? 2 : 1, l = lichter(e); if (l.length >= soll) return; for (const t of e.tuerme(e.h, 5)) if (!l.some((d) => d.t === t) && lichter(e).length < soll) { if (lichter(e).length) e.war('zweiteslicht'); this.setze(e, t, null); } },
  setze(e, t, alt) { const d = e.lege('licht', t, { max: 3, form: 'licht', hoch: 1.5, gross: 0.9, ring: 0.7, hell: 0.9, t, n: 0, alt }); e.ring(t, 1); return d; },
  turm(e, t, g) {
    const d = lichter(e).find((q) => q.t === t); if (!d) return; const { brennglas: a, riffwarnung: b, lampenoel: c } = e.k; d.n++; beleuchte(e.s, g, 3); if (c) e.war('lampenoel'); if (a && !g.weg) { e.war('brennglas'); e.weh(g, a.a); } if (b && gross(g) && !g.weg) { e.war('riffwarnung'); e.mal(g, b.a, b.d); }
    if (d.n >= e.w.n + (c?.n ?? 0)) this.wandere(e, d);
  },
  wandere(e, d) {
    const { lichtbruecke: a, heisserpunsch: b, schichtwechsel: c, festbeleuchtung: f } = e.k, t = d.t, l = lichter(e), z = e.tuerme(t, 6).filter((q) => q !== t && !l.some((o) => o.t === q)), n = z.find((q) => q !== d.alt && e.alle.some((g) => weit(g, q) <= e.s.reichweite(q) + 1)) ?? z.find((q) => q !== d.alt) ?? z[0]; if (!n) { d.n = 0; return; }
    e.nimm(d); this.setze(e, n, t); e.strahl(t, n, '#8affe8'); if (a) { e.war('lichtbruecke'); for (const g of e.bahn(t, n, 0.6, a.a, { farbe: '#8affe8' })) beleuchte(e.s, g, 3); } if (b) { const q = e.wund(); if (q && q.lp < q.maxLp) { e.war('heisserpunsch'); e.heile(q, b.a); } } if (c) { e.war('schichtwechsel'); e.boost(`schicht-${t.kx},${t.ky}`, [t], 'tempo', c.a, c.d); }
    e.z.wege = (e.z.wege ?? 0) + 1; if (f && e.z.wege % f.n === 0) { e.war('festbeleuchtung'); e.wort(e.h, 'Alle Lichter an!'); e.boost('fest', e.tuerme(e.h, 99), 'tempo', f.a, f.d); }
  },
  takt(e) {
    for (const d of e.von('licht')) if (!e.s.tuerme.includes(d.t)) e.nimm(d); const l = lichter(e), { imschein: a, lotsenruf: b, lampenoel: c, nebelhorn: f } = e.k; for (const [i, d] of l.entries()) e.boost(`licht${i}`, [d.t], 'schaden', e.w.a + (c ? d.n * c.a : 0), 0.4);
    if (b && l.length) { e.war('lotsenruf'); e.boost('lotsenruf', l.map((d) => d.t), 'weite', b.a, 0.4); } if (a) for (const q of e.helden()) if (l.some((d) => weit(d, q) <= a.r)) { e.war('imschein'); e.schirm(q, a.a, 0.4, 'schein'); }
    if (f && e.offen('nebelhorn')) { const g = e.vorn(e.alle.filter((q) => boden(q) && q.rest <= f.f)); if (g) { e.einmal('nebelhorn'); e.war('nebelhorn'); e.wort(g, 'Tuuut!', '#bfe6e0'); e.ring(g, 2.5, '#bfe6e0'); for (const q of e.nah(g, 2.5)) if (boden(q)) boss(q) ? e.halte(q, 1) : e.s.schiebe(q, f.n, 8); } }
  },
  schmerz(e, von) { const a = e.k.geblendet; if (a && von && e.pause(`blend${von.nr}`, 1)) { e.war('geblendet'); e.bremse(von, a.b, a.d); beleuchte(e.s, von, a.d); } },
};
export default { tintenmeisterin, sporengaertnerin, stollenbohrer, drachenlenker, waagmeister, leuchtfeuertraegerin };
