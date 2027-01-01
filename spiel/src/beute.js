// Beute: Würfeln beim Tod, Heranfliegen, Aufheben, Fundkiste. Tabellen stehen in katalog.json unter dropTables.
import { lies, aendere } from './ausruestung.js';
import { steinfund } from './fremde.js';
import { gesucht, plane } from './herstellen.js';
/** So lange bleibt ein Fund sichtbar liegen, bevor er losfliegt, in Sekunden. Bei Bossen länger. */
const ZEIGT = { boss: 1.8, mini_boss: 1.8, elite_creep: 1 }, FLUG = { anfang: 4, mehr: 16 };
const ziehe = (paare, zufall) => { let w = zufall() * paare.reduce((a, [, n]) => a + n, 0); for (const [k, n] of paare) if ((w -= n) < 0) return k; return paare[0][0]; };

/** Wie weit die späte Beute schon wirkt: 0 bis Welle `ab`, danach in `voll` Wellen auf 1. */
export const spaetanteil = (t, welle) => (t.spaet ? Math.min(1, Math.max(0, welle - t.spaet.ab) / t.spaet.voll) : 0);

/** Gewichte der Seltenheiten: Freischaltung nach Welle, dann Pechschutz. Verschiebt nichts in noch gesperrte Stufen. */
export function gewichte(t, quelle, welle, pech = 0) {
  const q = t.sources[quelle], arten = Object.keys(t.waveTierUnlocks).filter((k) => k !== 'ancient'), frei = arten.filter((k) => t.waveTierUnlocks[k] <= welle).length - 1 + q.waveTierBypass;
  const w = Object.fromEntries(arten.slice(0, frei + 1).map((k) => [k, q.rarityWeights[k]])), p = t.pitySystem;
  let rest = p.enabled && 'rare' in w ? Math.max(0, pech - p.rareOrBetterPityKills) * p.bonusWeightShiftPerKillOverPity : 0;
  if (rest) for (const k of ['common', 'uncommon']) { const n = Math.min(w[k], rest); w[k] -= n; w.rare += n; rest -= n; }
  // Spät im Spiel: ab Welle 20 weniger Gewöhnliches, im Endlosspiel immer mehr Episches und Legendäres, dazu Uraltes.
  if (welle > 19 && w.common) { const n = w.common * Math.min(0.85, (welle - 19) * 0.08); w.common -= n; w.uncommon += n * 0.55; w.rare += n * 0.45; }
  if (t.uralt && welle >= t.uralt.ab) { const k = welle - t.uralt.ab + 1, f = Math.min(3, 1 + k * 0.06); w.epic *= f; w.legendary = (w.legendary || 0.3) * f; w.ancient = ((quelle === 'boss' || quelle === 'mini_boss' ? t.uralt.boss : quelle === 'elite_creep' ? t.uralt.elite : t.uralt.normal) * (1 + k * t.uralt.jeWelle / 5)); }
  // Um Welle 100: Gewöhnliches bis Seltenes wird weniger, das Gewicht wandert nach oben.
  const s = t.spaet, v = spaetanteil(t, welle); if (v) { let n = 0; for (const [k, f] of [['common', s.niedrig], ['uncommon', s.niedrig], ['rare', s.selten]]) { n += (w[k] ?? 0) * f * v; w[k] = (w[k] ?? 0) * (1 - f * v); } for (const [k, f] of Object.entries(s.zu)) w[k] = (w[k] ?? 0) + n * f; }
  if (!Object.values(w).some((n) => n > 0)) w[Object.keys(w).at(-1)] = 1;
  return Object.entries(w);
}

/** Zieht ein Teil aus einem Topf. Passendes kommt öfter, was schon da ist seltener. Was für ein gemerktes Rezept fehlt, kommt am häufigsten. `gut` würfelt so lange nach, bis etwas Brauchbares fällt. */
function waehle(daten, topf, zufall, helden, gut, neuerTopf, sucht) {
  if (!helden.length) return ziehe(topf.map((e) => [e.itemId, e.weight]), zufall); const da = new Set(helden.flatMap((h) => h.stellen().map((p) => lies(p.id).basis)));
  const wurf = (l) => ziehe(l.map((e) => { const f = daten.dinge[e.itemId].fuer; return [e.itemId, e.weight * (f && helden.some((h) => f.includes(h.id)) ? 2.2 : 1) * (sucht?.has(e.itemId) ? 5 : da.has(e.itemId) ? 0.25 : 1)]; }), zufall);
  let id = wurf(topf); for (let i = 0; gut && i < 12 && !sucht?.has(id) && !helden.some((h) => h.nuetzt(id)); i++) id = wurf(neuerTopf()); return id;
}

/** Eigene Fundart für Schmiedeteile, zusätzlich zur alten Beute: erst die Art, dann das Stück. Gesuchtes kommt zuerst. */
export function schmiedefund(daten, quelle, welle, zufall, helden, sucht) {
  const m = daten.meister, f = m?.fund; if (!f || !helden.length || zufall() >= (f[quelle] ?? f.normal_creep)) return null;
  const topf = welle >= f.seltenAb && ['boss', 'mini_boss', 'elite_creep'].includes(quelle) && zufall() < f.selten ? m.selten : m.grund; return ziehe(topf.map((id) => [id, sucht?.has(id) ? 5 : 1]), zufall);
}
/** Würfelt die Funde eines Gegners. `stand.pech` zählt Siege ohne seltenen Fund. */
export function wuerfleBeute(daten, quelle, welle, zufall, stand = { pech: 0 }, helden = [], sucht = null) {
  const t = daten.funde, q = t.sources[quelle], fund = [], glueck = Math.max(0, ...helden.map((h) => h.finder ?? 0)), boss = ['boss', 'mini_boss'].includes(quelle); stand.pech++;
  let n = q.guaranteedDrops || (zufall() < q.dropChance * (1 + glueck) ? 1 : 0); if (n && zufall() < q.extraDropChance) n++;
  while (n--) { const r = ziehe(gewichte(t, quelle, welle, stand.pech), zufall); if (t.waveTierUnlocks[r] >= t.waveTierUnlocks.rare) stand.pech = 0; fund.push({ id: waehle(daten, t.poolsByRarity[r], zufall, helden, boss && !fund.length, () => t.poolsByRarity[ziehe(gewichte(t, quelle, welle, stand.pech), zufall)], sucht) }); }
  if (zufall() < daten.trankChance[quelle]) fund.push({ id: 'trank' });
  if (zufall() < q.bonusRecipeScrollChance) fund.push({ rolle: true });
  if (zufall() < (daten.runenfund[quelle] ?? 0)) fund.push({ rune: true });
  return fund;
}

export function lasseFallen(spiel, g) {
  const b = spiel.beute.aktiv, d = spiel.daten.gegenstaende; steinfund(spiel, g);
  const sucht = spiel.ziele.length ? gesucht(spiel) : null, funde = wuerfleBeute(d, g.quelle, g.welle, spiel.zufall, spiel, spiel.helden, sucht); let q = 0;
  // Schmiedeteile würfeln für sich, abhängig von Partie, Welle und Gegner. Die alte Beute fällt dadurch genau wie bisher.
  const teil = schmiedefund(d, g.quelle, g.welle, () => spiel.endlos.wurf(g.nr * 4 + g.welle, 70 + q++) % 100003 / 100003, spiel.helden, sucht); if (teil) funde.push({ id: teil });
  funde.forEach((f, i) => {
    if (f.rolle) { spiel.held.rollen++; spiel.melde('rolle', { x: g.x, y: g.y }); return; }
    if (f.rune) { spiel.melde('rune', { x: g.x, y: g.y, rune: spiel.held.werk.fundRune(!spaetanteil(d.funde, g.welle) ? 1 : ['boss', 'mini_boss'].includes(g.quelle) ? d.funde.spaet.runeBoss : d.funde.spaet.rune) }); return; }
    if (b.length >= d.bodenMax) { const alt = b.find((e) => !e.weg); if (alt) hebeAuf(spiel, alt); }
    const a = i * 2.4 + spiel.zufall() * 0.6, r = i ? 0.45 : 0, x = Math.min(spiel.feld.b - 0.3, Math.max(0.3, g.x + Math.cos(a) * r)), y = Math.min(spiel.feld.h - 0.3, Math.max(0.3, g.y + Math.sin(a) * r));
    const plus = f.id && d.dinge[f.id]?.platz ? Math.floor(spaetanteil(d.funde, g.welle) * (d.funde.spaet?.plus + 1) * (spiel.endlos.wurf(g.nr * 4 + g.welle, 90 + i) % 100003 / 100003)) : 0; // Späte Funde sind oft schon aufgewertet. Eigener Wurf, damit frühe Wellen gleich bleiben
    spiel.beute.hole({ plus, id: f.id ?? null, wunsch: !!(f.id && sucht?.has(f.id)), gold: f.gold ?? 0, splitter: 0, x, y, rest: d.liegezeit, warte: ZEIGT[g.quelle] ?? 0.6 }); spiel.melde('beute', { x, y, id: f.id });
  });
}

/** Ein legendäres oder uraltes Teil, schon aufgewertet und passend zu einem der Helden. Es fällt beim Helden zu Boden wie jeder Fund. */
export function spitzenteil(spiel, plus) {
  const d = spiel.daten.gegenstaende, t = d.funde.poolsByRarity, topf = [...t.legendary, ...(t.ancient ?? [])].filter((e) => d.dinge[e.itemId].platz), h = spiel.held, x = h.x, y = h.y, id = waehle(d, topf, spiel.zufall, spiel.helden, true, () => topf, spiel.ziele.length ? gesucht(spiel) : null);
  spiel.beute.hole({ id, plus, gold: 0, x, y, rest: d.liegezeit, warte: ZEIGT.boss }); spiel.melde('beute', { x, y, id }); return id;
}

/** Gemerkte Rezepte, denen noch etwas fehlt. */
const fehlend = (s) => (s.ziele.length ? s.daten.gegenstaende.rezepte.filter((r) => s.ziele.includes(r.wird) && !plane(s, r).bereit) : []);
/** Hebt ein Stück auf. Ist das Lager voll, wartet es in der Fundkiste, verloren geht nichts. */
export function hebeAuf(spiel, e, held = spiel.held) {
  const d = spiel.daten.gegenstaende, ding = e.id && d.dinge[e.id], wunsch = !!(e.id && spiel.ziele.length && gesucht(spiel).has(e.id)); let kiste = false;
  const code = e.plus && ding?.platz ? aendere(e.id, { plus: e.plus }) : e.id;
  if (e.gold) spiel.gold += e.gold;
  else if (ding.sofort === 'trank' && spiel.held.traenke >= d.trankMax) { e.gold = spiel.held.wertVon(e.id); spiel.gold += e.gold; } // mehr Tränke passen nicht an den Gürtel, also Gold dafür
  else if (!wunsch && !ding.sofort && d.seltenheit[ding.seltenheit].rang < spiel.filter) { if (spiel.zerlegtFund && ding.platz) { e.splitter = spiel.held.werk.splitterVon(code); spiel.held.splitter += e.splitter; } else { e.gold = spiel.held.wertVon(code); spiel.gold += e.gold; } }
  else { const offen = fehlend(spiel), an = held.freierPlatz(code) >= 0; if (!held.nimm(code)) { held.kiste.push(code); kiste = true; } if (ding.platz && !an) held.neu.add(code); for (const r of offen) if (plane(spiel, r).bereit) spiel.melde('zielbereit', { id: r.wird }); }
  e.weg = true; spiel.melde('fund', { x: e.x, y: e.y, id: e.gold || e.splitter ? null : code, gold: e.gold, splitter: e.splitter, kiste, wunsch }); return true;
}

/** Aus der Fundkiste rückt nach, was im Lager Platz hat, das Älteste zuerst. */
export function rueckeNach(spiel) {
  const h = spiel.held; if (!h?.kiste.length) return 0; let n = 0, j; const offen = fehlend(spiel); h.kiste = h.kiste.filter(Boolean);
  while (h.kiste.length && (j = h.lager.indexOf(null)) >= 0) { h.lager[j] = h.kiste.shift(); n++; }
  if (n) for (const r of offen) if (plane(spiel, r).bereit) spiel.melde('zielbereit', { id: r.wird }); return n;
}

/** Jeder Fund liegt kurz da und fliegt dann zum nächsten Helden. Ohne `selbstsammeln` wartet er, bis ein Held vorbeikommt oder der Spieler ihn holt. */
export function beuteSchritt(spiel, dt) {
  for (const e of spiel.beute.aktiv) {
    if (e.weg) continue; const da = spiel.helden.filter((q) => q.lebt), l = da.length ? da : spiel.held ? [spiel.held] : []; let h = null, nah = Infinity; for (const q of l) { const a = Math.hypot(e.x - q.x, e.y - q.y); if (a < nah) { nah = a; h = q; } } if (!h) continue;
    if (spiel.selbstsammeln && (e.alter += dt) > e.warte) {
      const weit = (FLUG.anfang + (e.alter - e.warte) * FLUG.mehr) * dt; if (nah <= Math.max(0.35, weit)) { hebeAuf(spiel, e, h); continue; }
      e.x += (h.x - e.x) / nah * weit; e.y += (h.y - e.y) / nah * weit; e.flug = Math.min(1, (e.alter - e.warte) * 4, nah); continue;
    }
    const sofort = e.gold || spiel.daten.gegenstaende.dinge[e.id].sofort; if (h.lebt && nah < (sofort ? 2 : 0.8)) hebeAuf(spiel, e, h);
  }
  spiel.beute.raeumeAuf(); rueckeNach(spiel);
}
