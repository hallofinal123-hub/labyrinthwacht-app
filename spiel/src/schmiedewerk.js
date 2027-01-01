// Wirkungen der Schmiedestücke aus daten/meister.json. Ohne Grafik.
// Jede Art gilt je Held nur einmal: Trägt er Vorstufe und Endstück zugleich, zählt das stärkere. Schaden läuft über `abgeleitet` und löst nichts Weiteres aus.
import { weit, mehr } from './kunsthilfe.js';

/** Eigener Zustand eines Helden (überlebt das Umziehen) und eines Gegners. */
export const lage = (h) => (h.werklage ??= { uhr: {} });
export const amZiel = (g) => (g.werk ??= {});
/** Läuft die Erholzeit noch? Wenn nicht, beginnt sie neu. */
const bereit = (h, name, sekunden) => { const u = lage(h).uhr, zeit = h.spiel.zeit; if ((u[name] ?? -1) > zeit) return false; u[name] = zeit + sekunden; return true; };
const mitZauber = (h, n) => n * (1 + h.zauberkraft);
/** Schild über so viele Punkte. Ein stärkerer bleibt bestehen. */
export function schild(q, punkte, dauer) { const s = q.spiel, d = q.deckung; if (d && d.bis > s.zeit && (d.punkte ?? 0) >= punkte) { d.bis = Math.max(d.bis, s.zeit + dauer); return false; } q.deckung = { punkte, bis: s.zeit + dauer }; s.melde('zauber', { x: q.x, y: q.y, farbe: '#ffe08a' }); return true; }

/** Brand und Wunden, getrennt vom Gift. Die stärkste Quelle wirkt, `nach` ist ein einmaliger Nachhall. */
export function brenne(h, g, jeSekunde, dauer, nach = 0) {
  const s = h.spiel, w = amZiel(g), b = w.brand, bis = s.zeit + dauer; if (b && b.bis > s.zeit && b.je > jeSekunde) return; if (b) { Object.assign(b, { je: jeSekunde, bis, dauer, nach, held: h }); return; }
  w.brand = { je: jeSekunde, bis, dauer, nach, held: h, uhr: s.zeit + 0.5 }; s.braende.push({ g, nr: g.nr });
}

/** Angriffstürme, denen der Held etwas mitgeben kann, der stärkste zuerst. Strahlen laden sich nicht mit einzelnen Schüssen. */
export const kraftTurm = (t, s) => s.turmSchaden(t) * (t.daten.takt ?? 1) * (t.daten.flaeche ? 1.6 : t.daten.ziele ? 1.5 : 1);
export const naheTuerme = (h, r) => h.spiel.tuerme.filter((t) => t.daten.typ && !t.daten.strahl && !t.daten.wachen && weit(t, h) <= r).sort((a, b) => kraftTurm(b, h.spiel) - kraftTurm(a, h.spiel));
/** Ein Flächenturm trifft mit einem Schuss viele. Ladungen legendärer Kräfte wirken dort nur zu 15 %, sonst wären sie ein Vielfaches wert. */
export const ladeanteil = (t, anteil, teil = 0.15) => (['flaeche', 'umkreis', 'stampft', 'boden', 'ziele'].some((k) => t.daten[k]) ? anteil * teil : anteil);
/** Lädt den nächsten Schuss eines Turms. Es zählt nur die stärkste Ladung. */
export function lade(s, t, anteil, schuesse = 1, art = null) { const l = t.werkladung; if (l && l.n > 0 && l.anteil * l.n >= anteil * schuesse) return false; t.werkladung = { anteil, n: schuesse, art }; s.melde('kunst', { form: 'mladung', x: t.x, y: t.y, farbe: '#ffd06a', gross: !!art }); return true; }

/** Je Art die Stellen, an denen sie eingreift. */
export const WERK = {
  mFrischglut: { treffer(h, g, e) { const w = amZiel(g); if (w.glut) return; w.glut = true; brenne(h, g, mitZauber(h, e.jeSekunde), e.dauer); } },
  mFolgebremse: { treffer(h, g, e) { if (lage(h).pause >= e.pause && !g.daten.immun) h.spiel.bremse(g, e.bremse, e.dauer); } },
  mLaufwind: { landung(h, e) { if (bereit(h, 'wind', e.abkling)) h.schwinge('werkwind', e.wert, e.dauer); } },
  mDaempfer: { mildern: (h, n, e) => (n >= h.maxLp * e.ab && bereit(h, 'daempfer', e.abkling) ? n * (1 - e.anteil) : n) },
  mManafluss: { zauber(h, e) { lage(h).fluss = { bis: h.spiel.zeit + e.dauer, je: e.wert }; } },
  mDistel: { schmerz(h, von, e) { if (!von) return; const w = amZiel(von); if (w.distel) return; w.distel = true; brenne(h, von, e.jeSekunde, e.dauer); } },
  mHarz: { heilt: (h, n, e) => (h.lp < h.maxLp * e.ab ? n * (1 + e.wert) : n) },
  mAusfall: { landung(h, e) { lage(h).ausfall = h.spiel.zeit + e.dauer; }, mildern(h, n, e) { const l = lage(h); if (!(l.ausfall > h.spiel.zeit)) return n; l.ausfall = 0; h.spiel.melde('abgewehrt', h); return n * (1 - e.anteil); } },
  mErstweite: { weite: (h, e) => (h.spiel.zeit - (lage(h).letzter ?? -9) >= pause(h, e) ? (h.daten.geschoss ? e.weite : e.nah) : 0) },
  mZaubermal: { zauber(h, e, liste, haupt) { const g = haupt ?? liste?.at(-1); if (g && !g.weg) markiere(h, g, e.wert, e.dauer); } },
  mWerkschuss: { schuss(h, t, g, e) { if (h.kette.wuerfle('werkschuss', e.chance)) return 1 + e.anteil; } },
  mNachhall: { treffer(h, g, e, echt, menge) { if (h.kette.wuerfle('werkhall', e.chance)) h.kette.abgeleitet(g, menge * e.anteil, h.daten.typ); } },
  mHitze: {
    schmerz(h, von, e) { const l = lage(h); l.hitze = Math.min(e.max, (l.hitze ?? 0) + 1); },
    treffer(h, g, e) { const l = lage(h), n = l.hitze; if (!n) return; l.hitze = 0; h.spiel.melde('feuer', { x: g.x, y: g.y, r: 1.2 }); for (const q of h.kette.umkreis(g.x, g.y, 1.2)) h.kette.abgeleitet(q, e.schaden * n * (1 + h.feuerkraft)); if (e.schild && n >= e.max && bereit(h, 'hitzeschild', e.abkling)) schild(h, h.maxLp * e.schild, 8); },
  },
  mVorderster: { alle(h, e) { const s = h.spiel, g = nahe(h, e.weite).filter((q) => !q.daten.immun).sort((a, b) => a.rest - b.rest)[0]; if (!g) return false; s.bremse(g, e.bremse, e.dauer); if (e.wert && g.daten.tempo * g.eile >= 1.35) markiere(h, g, e.wert, 3); s.melde('kunst', { form: 'mfrost', x: g.x, y: g.y, farbe: '#a8e4ff' }); } },
  mErstschuss: { mehr: (h, g, e) => (lage(h).pause >= pause(h, e) ? e.anteil : 0) },
  mFolgeschuss: { treffer(h, g, e, echt, menge) { if (!zaehle(h, 'folge', e.jeder)) return; const n = h.kette.umkreis(g.x, g.y, e.weite, g).find((q) => h.erreicht(q)); if (!n) return; h.spiel.melde('abpraller', { x: g.x, y: g.y, zx: n.x, zy: n.y }); h.kette.abgeleitet(n, menge * e.anteil, h.daten.typ); } },
  mTurmpanzer: { schuss(h, t, g, e) { const l = lage(h), zeit = h.spiel.zeit; l.panzer = Math.min(e.max, (l.panzerBis > zeit ? l.panzer : 0) + e.ruestung); l.panzerBis = zeit + e.dauer; } },
  mBlocklader: { schmerz(h, von, e) { const t = naheTuerme(h, e.weite)[0]; if (t && bereit(h, 'block', e.abkling)) lade(h.spiel, t, ladeanteil(t, e.anteil, 0.25)); } },
  mHeilmana: { heilung(h, n, e) { if (n >= h.maxLp * e.ab && bereit(h, 'heilmana', e.abkling)) h.fuelleMana(e.wert); } },
  mUeberheilung: { heilung(h, n, e, zuviel) { if (n >= h.maxLp * e.ab && zuviel > 1) schild(h, Math.min(h.maxLp * e.anteil, zuviel), e.dauer); } },
  mDornheil: { schmerz(h, von, e) { if (von && weit(h, von) < 2 && bereit(h, 'dornheil', e.abkling)) h.heile(h.maxLp * e.wert); } },
  mDornbremse: { schmerz(h, von, e) { if (!von) return; h.spiel.melde('ranke', { x: von.x, y: von.y }); h.kette.abgeleitet(von, e.schaden); if (!von.weg && !von.daten.immun) h.spiel.bremse(von, e.bremse, e.dauer); } },
  mTurmglut: { schuss(h, t, g, e) { if (zaehle(h, 'turmglut', e.jeder)) brenne(h, g, e.jeSekunde, e.dauer); } },
  mZielwechsel: { schuss(h, t, g, e) { if (t.werkziel !== g.nr) { t.werkziel = g.nr; t.warte *= 1 - Math.min(0.6, e.anteil); } } },
  mReifmana: { treffer(h, g, e) { const w = amZiel(g); if (w.reif) return; w.reif = true; if (!g.daten.immun) h.spiel.bremse(g, e.bremse, e.dauer); h.fuelleMana(e.wert); } },
  mKaltzone: { zauber(h, e, liste, haupt) { const g = haupt ?? liste?.at(-1) ?? nahe(h, 4)[0]; if (!g || h.spiel.zonen.filter((z) => z.kaelte === h).length > 2) return; h.spiel.zonen.push({ x: g.x, y: g.y, r: e.radius, rest: e.dauer, uhr: 0, schaden: e.schaden, farbe: '#9ae4ff', bremse: e.bremse, held: h, kaelte: h }); } },
  mNotschild: {
    schmerz(h, von, e) { if (h.lp > h.maxLp / 2 || !bereit(h, 'notschild', e.abkling)) return; schild(h, h.maxLp * e.anteil, e.dauer); lage(h).notschild = e.heilt ? { bis: h.spiel.zeit + e.dauer, heilt: e.heilt } : null; },
    takt(h) { const l = lage(h), n = l.notschild; if (n && (h.spiel.zeit >= n.bis || !h.deckung)) { l.notschild = null; h.heile(h.maxLp * n.heilt); h.spiel.melde('lichtsaeule', { x: h.x, y: h.y, farbe: '#ffe8a0' }); } },
  },
  mMalzeit: { treffer(h, g, e) { const s = h.spiel; if (!(g.malBis > s.zeit)) return; const w = amZiel(g); if (w.malNr !== g.mal || !(w.malEnde > s.zeit)) { w.malNr = g.mal; w.malPlus = 0; } const n = Math.min(e.wert, e.max - w.malPlus); if (n > 0) { w.malPlus += n; g.malBis += n; } w.malEnde = g.malBis; } },
  mLaufgift: { treffer(h, g, e) { const l = lage(h); if (l.gelaufen > h.spiel.zeit - e.nach) h.spiel.vergifte(g, e.jeSekunde, e.dauer, null, h); }, landung(h) { lage(h).gelaufen = h.spiel.zeit; } },
  mGift: { treffer(h, g, e) { h.spiel.vergifte(g, e.jeSekunde, e.mal && g.malBis > h.spiel.zeit ? e.mal : e.dauer, null, h); } },
  mGiftsprung: { tod(h, g, e) { if (!(g.giftzeit > 0) || g.giftHeld !== h || amZiel(g).giftsprung) return; const s = h.spiel, n = s.umkreis(g.x, g.y, e.weite, g).find((q) => s.zielbar(q)); if (!n) return; amZiel(n).giftsprung = true; s.vergifte(n, g.gift, e.dauer, null, h); s.melde('fluchsprung', { x: g.x, y: g.y, zx: n.x, zy: n.y, farbe: '#a8e040' }); } },
  mNachheilung: { heilung(h, n, e) { if (n >= h.maxLp * e.ab && bereit(h, 'nachheil', e.abkling)) lage(h).nach = { um: h.spiel.zeit + e.nach, wert: e.wert }; }, takt(h) { const l = lage(h); if (l.nach && h.spiel.zeit >= l.nach.um) { const n = l.nach; l.nach = null; l.still = true; h.heile(h.maxLp * n.wert); l.still = false; } } },
  mHeillader: { heilung(h, n, e) { if (n < h.maxLp * e.ab) return; const t = naheTuerme(h, e.weite)[0]; if (t && bereit(h, 'heillader', e.abkling)) lade(h.spiel, t, ladeanteil(t, e.anteil, 0.25)); } },
  mLaufwerk: { landung(h, e) { lage(h).laufwerk = { bis: h.spiel.zeit + e.dauer, wert: e.wert, weite: e.weite }; } },
  mTurmfunke: { schuss(h, t, g, e) { if (!zaehle(h, 'turmfunke', e.jeder)) return; h.spiel.melde('kunst', { form: 'schlag', x: g.x, y: g.y, farbe: '#9ad0ff' }); h.kette.abgeleitet(g, e.schaden); } },
  mPanzermal: { treffer(h, g, e) { if (g.wert >= e.ab) markiere(h, g, e.wert, e.dauer); } },
  mRiss: { treffer(h, g, e) { const s = h.spiel, w = amZiel(g); w.riss = w.rissBis > s.zeit ? Math.min(e.max, w.riss + e.bruch) : e.bruch; w.rissBis = s.zeit + e.dauer; s.brich(g, w.riss, e.dauer); } },
  mEnttarnt: { mehr: (h, g, e) => (h.spiel.verhuellt(g) ? e.anteil : 0) },
  mBrand: { treffer(h, g, e) { brenne(h, g, e.jeSekunde * (1 + h.feuerkraft), e.dauer, e.nach); } },
  mMalbrand: { treffer(h, g, e) { if (!(g.malBis > h.spiel.zeit) || !bereit(h, 'malbrand', e.abkling)) return; h.spiel.melde('feuer', { x: g.x, y: g.y, r: e.radius }); for (const q of h.kette.umkreis(g.x, g.y, e.radius)) h.kette.abgeleitet(q, e.schaden * (1 + h.feuerkraft)); } },
  mSchattenhieb: { treffer(h, g, e, echt, menge) { if (!h.kette.wuerfle('schattenhieb', e.chance)) return; h.spiel.melde('kunst', { form: 'stich', x: g.x, y: g.y, farbe: '#b8a0ff' }); h.kette.abgeleitet(g, menge * e.anteil, h.daten.typ); } },
  mSpeicher: { treffer(h, g, e, echt, menge) { const l = lage(h); l.speicher = (l.speicher ?? 0) + menge * e.anteil; if (!zaehle(h, 'speicher', e.jeder)) return; const n = l.speicher; l.speicher = 0; h.spiel.melde('kunst', { form: 'stich', x: g.x, y: g.y, farbe: '#d8c8ff' }); h.kette.abgeleitet(g, n, h.daten.typ); } },
  mDampf: { treffer(h, g, e) { if (!zaehle(h, 'dampf', e.jeder)) return; const s = h.spiel; s.melde('feuer', { x: g.x, y: g.y, r: e.radius, dampf: true }); for (const q of h.kette.umkreis(g.x, g.y, e.radius)) { if (e.bremse && !q.daten.immun) s.bremse(q, e.bremse, e.dauer); h.kette.abgeleitet(q, e.schaden); } } },
  mTurmfrost: { schuss(h, t, g, e) { if (g.daten.immun) return; const s = h.spiel, w = amZiel(g); w.kuehl = w.kuehlBis > s.zeit ? w.kuehl + 1 : 1; w.kuehlBis = s.zeit + 3; if (e.treffer && w.kuehl >= e.treffer) s.bremse(g, e.stark, e.dauer); else if (g.daten.tempo * g.eile >= e.ab) s.bremse(g, e.bremse, e.dauer); } },
  mWundmal: { treffer(h, g, e) { if (g.lp < g.maxLp * e.ab) markiere(h, g, e.wert, e.dauer); } },
  mKlang: {
    schmerz(h, von, e, n) { const l = lage(h), voll = h.maxLp * e.max; l.klang = Math.min(voll, (l.klang ?? 0) + n * e.anteil); if (!e.radius || l.klang < voll) return; const m = l.klang; l.klang = 0; h.spiel.melde('stampf', { x: h.x, y: h.y, r: e.radius }); for (const g of h.kette.umkreis(h.x, h.y, e.radius)) h.kette.abgeleitet(g, m); },
    treffer(h, g, e) { const l = lage(h); if (e.radius || !(l.klang > 5)) return; const n = l.klang; l.klang = 0; h.kette.abgeleitet(g, n); },
  },
  mTurmmana: { schuss(h, t, g, e) { const l = lage(h), zeit = h.spiel.zeit; if (!(l.manaBis > zeit)) { l.manaBis = zeit + 1; l.manaSumme = 0; } const n = Math.min(e.wert, e.max - l.manaSumme); if (n > 0) { l.manaSumme += n; h.fuelleMana(n); } } },
  mZauberlader: { zauber(h, e) { const t = naheTuerme(h, e.weite)[0]; if (t) lade(h.spiel, t, ladeanteil(t, e.anteil, 0.25)); } },
  mTreffermal: { treffer(h, g, e) { markiere(h, g, e.wert, e.dauer); } },
  mMalsprung: { tod(h, g, e) { const s = h.spiel; if (!(g.malBis > s.zeit) || amZiel(g).malsprung) return; const n = s.umkreis(g.x, g.y, e.weite, g).find((q) => s.zielbar(q)); if (!n) return; amZiel(n).malsprung = true; markiere(h, n, g.mal, 3); s.melde('fluchsprung', { x: g.x, y: g.y, zx: n.x, zy: n.y, farbe: '#d0a8ff' }); } },
  mMalende: { takt(h, e) { const s = h.spiel, m = lage(h).male; if (!m) return; for (const [g, nr] of m) { if (g.weg || g.nr !== nr) { m.delete(g); continue; } if (g.malBis > s.zeit) continue; m.delete(g); if (!bereit(h, 'malende', e.abkling)) continue; s.melde('kunst', { form: 'schlag', x: g.x, y: g.y, farbe: '#e0a0ff' }); h.kette.abgeleitet(g, e.schaden); } } },
};
/** Langsame Kämpfer sollen den Bonus nach einer Pause nicht bei jedem Schlag bekommen. */
const pause = (h, e) => Math.max(e.pause, h.intervall * 1.3);
const nahe = (h, r) => h.spiel.gegner.aktiv.filter((g) => h.spiel.zielbar(g) && weit(g, h) <= r);
const zaehle = (h, name, jeder) => { const l = lage(h), n = (l[name] ?? 0) + 1; l[name] = n % jeder; return n >= jeder; };
function markiere(h, g, wert, dauer) { mehr(h.spiel, g, wert, dauer); if (h.werk2?.takt) (lage(h).male ??= new Map()).set(g, g.nr); }

const HAKEN = ['treffer', 'mehr', 'schmerz', 'mildern', 'landung', 'zauber', 'heilt', 'heilung', 'schuss', 'tod', 'takt', 'weite', 'alle'];
const staerke = (e) => (e.jeSekunde ?? e.schaden ?? e.anteil ?? e.wert ?? e.weite ?? 0) + (e.schild || e.radius || e.heilt || e.stark ? 1e-3 : 0);
/** Ordnet die Wirkungen des Helden nach ihren Eingriffen. Liefert null, wenn er kein Schmiedestück trägt. */
export function sammleWerk(effekte) {
  const beste = {}; for (const e of effekte) if (WERK[e.art] && (!beste[e.art] || staerke(e) > staerke(beste[e.art]))) beste[e.art] = e; const l = Object.values(beste); if (!l.length) return null;
  const aus = {}; for (const e of l) for (const k of HAKEN) if (WERK[e.art][k]) (aus[k] ??= []).push([WERK[e.art][k], e]); return aus;
}

// ---------- Einstiege für Held und Spiel ----------
/** Vor dem Schlag: Wie lange war Pause? */
export function vorSchlag(h) { const l = lage(h); l.pause = h.spiel.zeit - (l.letzter ?? -9); l.letzter = h.spiel.zeit; }
export function schlagMehr(h, g) { let n = 0; for (const [f, e] of h.werk2?.mehr ?? []) n += f(h, g, e); return n; }
export function nachTreffer(h, g, echt, menge) { for (const [f, e] of h.werk2?.treffer ?? []) f(h, g, e, echt, menge); }
export function mildere(h, n) { for (const [f, e] of h.werk2?.mildern ?? []) n = f(h, n, e); return n; }
export function nachSchmerz(h, von, n) { for (const [f, e] of h.werk2?.schmerz ?? []) f(h, von, e, n); }
export function nachLauf(h) { for (const [f, e] of h.werk2?.landung ?? []) f(h, e); }
export function nachZauber(h, liste, haupt) { for (const [f, e] of h.werk2?.zauber ?? []) f(h, e, liste, haupt); }
/** Heilung mit Zuschlag. Meldet, was zu viel war. */
export function heileMit(h, n) { const w = h.werk2; for (const [f, e] of w.heilt ?? []) n = f(h, n, e); const passt = Math.max(0, h.maxLp - h.lp), l = lage(h); h.lp = Math.min(h.maxLp, h.lp + n); if (l.still) return; for (const [f, e] of w.heilung ?? []) f(h, n, e, n - passt); }
export function erstweite(h) { let n = 0; for (const [f, e] of h.werk2?.weite ?? []) n = Math.max(n, f(h, e)); return n; }
export const werkpanzer = (h) => { const l = h.werklage; return l?.panzerBis > h.spiel.zeit && h.werk2?.schuss ? l.panzer : 0; };
export const laufwerk = (h, a) => { const l = h.werklage?.laufwerk; return l && l.bis > h.spiel.zeit && a <= l.weite ? l.wert : 0; };
export function werktakt(h, dt) {
  const l = h.werklage, s = h.spiel; if (l?.fluss && l.fluss.bis > s.zeit) h.fuelleMana(l.fluss.je * dt); const w = h.werk2; if (!w) return; for (const [f, e] of w.takt ?? []) f(h, e);
  if (s.gegner.aktiv.length) for (const [f, e] of w.alle ?? []) if ((lage(h).uhr[e.art] ?? 0) <= s.zeit && f(h, e) !== false) lage(h).uhr[e.art] = s.zeit + e.alle;
}
export function gegnerTod(s, g) { for (const h of s.helden) if (h.lebt) for (const [f, e] of h.werk2?.tod ?? []) f(h, g, e); }
/** Ein echter Schuss eines Turms. Liefert den Faktor aus einer Ladung und lässt die nahen Helden mitwirken. */
export function turmschuss(s, t, g) {
  if (t.daten.strahl && (t.werkzahl = ((t.werkzahl ?? 0) + 1) % 4)) return 1; let faktor = 1;
  for (const h of s.helden) if (h.lebt && h.werk2?.schuss) { const a = weit(t, h); for (const [f, e] of h.werk2.schuss) if (a <= e.weite) faktor *= f(h, t, g, e) ?? 1; }
  const l = t.werkladung; if (l?.n > 0 && !t.daten.strahl) { l.n--; faktor *= 1 + l.anteil; if (l.art) nachbeben(s, t, g, l.anteil); if (!l.n) t.werkladung = null; } return faktor;
}
/** Meisterstück: je nach Turm ein Durchschlag, ein Nachbeben oder ein weiterer Sprung. Löst selbst nichts aus. */
function nachbeben(s, t, g, anteil) {
  const d = t.daten, menge = s.turmSchaden(t) * (d.flaeche || d.boden || d.stampft || d.umkreis || d.ziele ? 0.2 : (1 + anteil) * 0.5), hau = (q) => { t.summe += s.schade(q, menge, d.typ, null, true); };
  if (d.flaeche || d.boden || d.stampft || d.umkreis) { const r = (d.flaeche ?? d.umkreis ?? 1) + 0.6; s.melde('kunst', { form: 'mring', x: g.x, y: g.y, r, farbe: '#ffb060' }); for (const q of s.umkreis(g.x, g.y, r)) if (!q.daten.flug) hau(q); return; }
  if (d.ziele) { const p = s.springe(g, g, 4, 2.4, (q, k) => { if (k) hau(q); }); s.melde('blitz', { x: g.x, y: g.y, punkte: p, farbe: '#ffe08a' }); return; }
  const a = Math.atan2(g.y - t.y, g.x - t.x), zx = g.x + Math.cos(a) * 2.5, zy = g.y + Math.sin(a) * 2.5; s.melde('kunst', { form: 'mlinie', x: g.x, y: g.y, zx, zy, farbe: '#ffe08a' });
  for (const q of s.umkreis(g.x, g.y, 2.6, g)) { const dx = q.x - g.x, dy = q.y - g.y, l = dx * Math.cos(a) + dy * Math.sin(a); if (l > 0 && Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) < 0.7 && s.zielbar(q) && (!q.daten.flug || d.luft)) hau(q); }
}
/** Brand läuft zweimal je Sekunde. */
export function brandtakt(s) {
  if (!s.braende.length) return; s.braende = s.braende.filter(({ g, nr }) => {
    const b = !g.weg && g.nr === nr && g.werk?.brand; if (!b) return false; if (s.zeit < b.uhr) return true; b.uhr += 0.5; b.held.kette.abgeleitet(g, b.je * 0.5); if (g.weg) return false; if (s.zeit < b.bis - 1e-6) return true;
    g.werk.brand = null; if (b.nach) { b.held.kette.abgeleitet(g, b.je * b.dauer * b.nach); s.melde('kunst', { form: 'schlag', x: g.x, y: g.y, farbe: '#ff9a5a' }); } return false;
  });
}
