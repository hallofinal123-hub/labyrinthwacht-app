// Meisterkraft: Auf Stufe VI kann jede Turmart etwas Eigenes. Es löst alle paar Sekunden von selbst aus, sobald ein Ziel da ist.
// Werte und Texte stehen in edelsteine.json unter `meisterkraft`, hier steht nur, was passiert. `false` heißt: kein Ziel, weiter bereit bleiben.
import { trifftArt } from './zielkunst.js';
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), kopie = (g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug });
const vorn = (a, b) => a.rest - b.rest, stark = (a, b) => b.lp - a.lp, boss = (a, b) => !!b.daten.leben - !!a.daten.leben || stark(a, b);

const ziele = (s, t, r = s.reichweite(t)) => s.umkreis(t.x, t.y, r).filter((g) => s.zielbar(g) && trifftArt(t.daten, g));
const laeufer = (s, t, r) => s.umkreis(t.x, t.y, r ?? s.reichweite(t)).filter((g) => !g.daten.flug && s.zielbar(g));
const triff = (s, t, g, f) => { s.urheber = t; t.summe += s.schade(g, s.turmSchaden(t) * f * s.bosskraft(g, t), t.daten.typ, null, false, t.edel); s.beigabe(g, t, t); };
/** Verteilt bis zu n Einschläge auf Gegner, die nicht zu eng beieinander stehen. */
const verteilt = (liste, n, abstand) => { const da = []; for (const g of liste) { if (da.length >= n) break; if (da.every((q) => weit(q, g) > abstand)) da.push(g); } for (const g of liste) { if (da.length >= n) break; if (!da.includes(g)) da.push(g); } return da.map(kopie); };

export const KRAFT = {
  pfeil(s, t, k) { const g = ziele(s, t).sort(vorn)[0]; if (!g) return false; const p = kopie(g); for (const n of s.umkreis(p.x, p.y, k.radius)) if (s.zielbar(n)) triff(s, t, n, k.schaden); return { form: 'regen', ziele: [p], r: k.radius }; },
  kanone(s, t, k) { const z = verteilt(laeufer(s, t).sort(vorn), k.ziele, k.radius); if (!z.length) return false; for (const p of z) { s.melde('einschlag', { x: p.x, y: p.y, r: k.radius }); for (const g of s.umkreis(p.x, p.y, k.radius)) if (!g.daten.flug) triff(s, t, g, k.schaden); } return { form: 'wurf', ziele: z, r: k.radius }; },
  frost(s, t, k) { const z = ziele(s, t).filter((g) => !g.daten.immun); if (!z.length) return false; for (const g of z) { s.betaeube(g, k.dauer); triff(s, t, g, k.schaden); } return { form: 'ring', ziele: z.map(kopie), r: s.reichweite(t), eis: true }; },
  gift(s, t, k) { const g = laeufer(s, t).sort(vorn)[0]; if (!g) return false; s.zonen.push({ x: g.x, y: g.y, r: k.radius, rest: k.dauer, uhr: 0, schaden: s.turmSchaden(t) * k.schaden, farbe: '#8ae04a', pfuetze: t }); return { form: 'wurf', ziele: [kopie(g)], r: k.radius }; },
  saeure(s, t, k) { const g = ziele(s, t).sort(stark)[0]; if (!g) return false; const z = s.umkreis(g.x, g.y, k.radius); for (const n of z) { n.fluch = k.wund; n.fluchBis = s.zeit + k.dauer; } return { form: 'strahl', ziele: z.map(kopie), r: k.radius }; },
  wacht(s, t, k) { const r = s.reichweite(t) * k.weiter; let neu = 0; for (const g of s.umkreis(t.x, t.y, r)) if (g.daten.unsichtbar) { g.sichtBis = s.zeit + k.dauer; neu++; } const z = ziele(s, t, r).sort((a, b) => !!b.daten.flug - !!a.daten.flug || vorn(a, b)).slice(0, k.ziele); if (!z.length && !neu) return false; const p = z.map(kopie); for (const g of z) triff(s, t, g, k.schaden * (g.daten.flug ? t.daten.flugbonus : 1)); return { form: 'strahl', ziele: p, r }; },
  blitz(s, t, k) { const g = ziele(s, t).filter((n) => !n.daten.immun || t.edel.durch).sort(stark)[0]; if (!g) return false; const p = kopie(g); s.betaeube(g, k.dauer); triff(s, t, g, k.schaden); return { form: 'saeule', ziele: [p], r: 0.9 }; },
  donner(s, t, k) { const z = laeufer(s, t); if (!z.length) return false; s.melde('stampf', { art: t.daten.schein ?? t.art, x: t.x, y: t.y, r: s.reichweite(t) }); for (const g of z) { triff(s, t, g, k.schaden); s.schiebe(g, k.felder, 6); } return { form: 'ring', ziele: [], r: s.reichweite(t) }; },
  banner(s, t, k) { if (!s.gegner.aktiv.length) return false; const z = s.tuerme.filter((q) => q.daten.typ && !q.daten.held && weit(q, t) <= s.reichweite(t)); if (!z.length) return false; for (const q of z) q.ruf = { tempo: k.tempo, bis: s.zeit + k.dauer }; return { form: 'ring', ziele: z.map(({ x, y }) => ({ x, y })), r: s.reichweite(t) }; },
  himmel(s, t, k) { const z = ziele(s, t, s.reichweite(t) * k.weiter); if (!z.length) return false; const p = z.map(kopie); for (const g of z) triff(s, t, g, k.schaden); return { form: 'strahl', ziele: p, r: 0.6 }; },
  harpune(s, t, k) { const z = laeufer(s, t).filter((g) => g.spur.length > 2 && !(g.hakenBis > s.zeit)).sort(vorn).slice(0, k.ziele); if (!z.length) return false; const p = z.map(kopie); for (const g of z) { triff(s, t, g, k.schaden); s.hake(g, k.felder, t); } return { form: 'strahl', ziele: p, r: 0.6 }; },
  falle(s, t, k) { const z = laeufer(s, t, k.radius); if (!z.length) return false; for (const g of z) { s.betaeube(g, k.dauer); triff(s, t, g, k.schaden); } s.melde('stampf', { art: t.daten.schein ?? t.art, x: t.x, y: t.y, r: k.radius }); return { form: 'zacken', ziele: [{ x: t.x, y: t.y }], r: k.radius }; },
  linse(s, t, k) { const z = ziele(s, t).sort(stark).slice(0, k.ziele); if (!z.length) return false; const p = z.map(kopie); for (const g of z) triff(s, t, g, k.schaden); return { form: 'strahl', ziele: p, r: 0.7 }; },
  bann(s, t, k) {
    const z = s.umkreis(t.x, t.y, s.reichweite(t)); if (!z.length) return false; const n = k.grund * s.daten.tuerme.stufen.schaden[t.stufe] * s.forschungskraft * s.verstaerkt(t);
    for (const g of z) { g.bannBis = s.zeit + k.dauer; s.bremse(g, 0.6, k.dauer); s.urheber = t; t.summe += s.schade(g, n, 'zauber'); } return { form: 'ring', ziele: z.map(kopie), r: s.reichweite(t) }; },
  spiegel(s, t, k) { if (!t.vorbild || !ziele(s, t.vorbild).length) return false; t.vollBis = s.zeit + k.dauer; return { form: 'saeule', ziele: [{ x: t.x, y: t.y }], r: 0.8 }; },
  zoll(s, t, k) { if (!s.umkreis(t.x, t.y, s.reichweite(t)).length) return false; const n = Math.round(k.gold + k.jeWelle * s.welle); s.gold += n; t.eingenommen = (t.eingenommen ?? 0) + n; s.melde('zoll', { x: t.x, y: t.y, summe: n }); return { form: 'saeule', ziele: [{ x: t.x, y: t.y }], r: 0.8 }; },
  posten(s, t, k) { const z = laeufer(s, t); if (!z.length) return false; for (const g of z) { g.wachen?.delete(t); triff(s, t, g, k.schaden); } return { form: 'ring', ziele: z.map(kopie), r: s.reichweite(t) }; },
  tor(s, t, k) { const z = laeufer(s, t).filter((g) => s.darfZurueck(g)).sort(vorn).slice(0, k.ziele); if (!z.length) return false; for (const g of z) s.melde('tor', { x: t.x, y: t.y, vx: g.x, vy: g.y, ...s.versetze(g) }); return { form: 'ring', ziele: [], r: s.reichweite(t) }; },
  baliste(s, t, k) { const g = ziele(s, t).sort(boss)[0]; if (!g) return false; const p = kopie(g); triff(s, t, g, k.schaden); return { form: 'saeule', ziele: [p], r: 1 }; },
  seelenbrecher(s, t, k) { const g = ziele(s, t).sort(boss)[0]; if (!g) return false; const p = kopie(g); s.siegle(g, t); t.summe += s.nimmSeele(g, g.daten.leben ? k.boss : k.anteil, t); return { form: 'strahl', ziele: [p], r: 1 }; },
  polarsturm(s, t, k) { const z = ziele(s, t).filter((g) => !g.daten.immun); if (!z.length) return false; for (const g of z) { s.bremse(g, k.bremse, k.dauer); triff(s, t, g, k.schaden); } return { form: 'ring', ziele: z.map(kopie), r: s.reichweite(t), eis: true }; },
  seuchenmoerser(s, t, k) { const z = verteilt(laeufer(s, t).sort(vorn), k.ziele, k.radius); if (!z.length) return false; for (const p of z) s.zonen.push({ x: p.x, y: p.y, r: k.radius, rest: k.dauer, uhr: 0, schaden: s.turmSchaden(t) * k.schaden, farbe: '#a8f04a', pfuetze: t }); return { form: 'wurf', ziele: z, r: k.radius }; },
  grabesglocke(s, t, k) { const z = laeufer(s, t); if (!z.length) return false; s.melde('stampf', { art: t.daten.schein ?? t.art, x: t.x, y: t.y, r: s.reichweite(t) }); const p = z.map(kopie); for (const g of z) { if (!g.daten.leben && g.lp < g.maxLp * k.schwelle && !s.geschuetzt(g)) { t.summe += g.lp; g.lp = 0; s.stirbt(g, null); } else triff(s, t, g, k.schaden); } return { form: 'ring', ziele: p, r: s.reichweite(t) }; },
  adlerhorst(s, t, k) { const g = s.gegner.aktiv.filter((n) => s.zielbar(n)).sort(stark)[0]; if (!g) return false; const p = kopie(g); triff(s, t, g, k.schaden); return { form: 'strahl', ziele: [p], r: 0.9 }; },
};

/** Lässt die Kräfte aller Türme auf Stufe VI laufen. Geladen wird nur im Kampf. */
export function meisterkraefte(s, dt) {
  const alle = s.daten.edelsteine.meisterkraft, hoch = s.daten.tuerme.stufen.vollAb;
  for (const t of s.tuerme) {
    if (t.stufe < hoch || t.daten.held) continue; const k = alle[t.art]; if (!k) continue; t.lade = (t.lade ?? k.alle * 0.5) - dt * (1 + t.edel.tempo); if (t.lade > 0) continue;
    const r = KRAFT[k.kraft ?? t.art](s, t, k); if (!r) { t.lade = 0; continue; } t.lade = k.alle; t.kraefte = (t.kraefte ?? 0) + 1; t.rueck = 1; s.melde('kraft', { x: t.x, y: t.y, art: t.art, name: k.name, ...r });
  }
}
/** Ladung von 0 bis 1 für die Anzeige. */
export const kraftladung = (s, t) => { const k = s.daten.edelsteine.meisterkraft[t.art]; return !k || t.stufe < s.daten.tuerme.stufen.vollAb ? 0 : Math.min(1, Math.max(0, 1 - (t.lade ?? k.alle * 0.5) / k.alle)); };
