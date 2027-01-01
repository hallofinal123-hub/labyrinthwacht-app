// Spezialisierungen: Ab Stufe VII wählt jeder Turm eine von zwei Aufgaben, VIII gibt ihr einen Auslöser, IX eine Meisterwirkung.
// Werte und Texte stehen in tuerme.json unter `spezial`, hier steht nur, was passiert. `t.sw` sind die Werte der erreichten Stufe, `t.z` der Zustand im Kampf.
// Ausgelöst wird nur von echten Angriffen des Turms selbst, nie von einem Spiegel und nie von einem Zusatztreffer.
import { nebenziele, trifftArt } from './zielkunst.js';

const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), kopie = (g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug });
const gross = (g) => !!(g.elite || g.daten.leben), stark = (a, b) => b.lp - a.lp;
export const AB = 6; // Stufe VII, gezählt ab null
export const spezliste = (s, art) => s.daten.tuerme.spezial.bauwerke[art]?.wege ?? null;

/** Multipliziert Zahlen, auch in Listen und verschachtelt. */
const mal = (v, f) => (Array.isArray(v) ? v.map((q) => mal(q, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, mal(q, f)])) : typeof v === 'number' ? v * f : v);
/** Werte einer Spezialisierung bis zu dieser Stufe. Spätere Stufen ersetzen einzelne Werte. */
export function spezwerte(daten, art, spez, stufe) {
  const w = daten.tuerme.spezial.bauwerke[art]?.wege[spez]; if (!w || stufe < AB) return null;
  const r = {}; for (const q of w.stufen.slice(0, stufe - AB + 1)) for (const [k, v] of Object.entries(q.werte)) r[k] = k === 'setzt' || k === 'faktor' ? { ...r[k], ...v } : v; return r;
}
/** Ändert die Grundwerte eines Turms nach seiner Spezialisierung. */
export function spezdaten(d, sw) {
  if (!sw?.faktor && !sw?.setzt) return d; const n = { ...d };
  for (const [k, f] of Object.entries(sw.faktor ?? {})) n[k] = k === 'wachen' ? { ...n.wachen, dauer: mal(n.wachen.dauer, f) } : mal(n[k], f);
  for (const [k, v] of Object.entries(sw.setzt ?? {})) if (k === 'wachenzahl') n.wachen = { ...n.wachen, zahl: v }; else n[k] = v;
  return n;
}
/** Mehr Grundschaden durch VII bis IX. Nur Angriffstürme bekommen ihn, Hilfe, Zoll und Kontrolle nicht. */
export function spezschaden(daten, art, stufe) {
  if (stufe < AB) return 1; const p = daten.tuerme.spezial, b = p.bauwerke[art], l = b?.kombi ? p.schadenKombi : b?.faktor ? p.schaden : null; return l ? l.slice(0, stufe - AB + 1).reduce((a, n) => a * n, 1) : 1;
}
/** Ein Schrein oder Bannturm mit großem Gebiet wirkt außen schwächer. */
export const randwert = (s, b, ort) => (b.sw?.rand && weit(b, ort) > s.reichweite(b) * 0.72 ? b.sw.rand : 1);
/** Der beste Schutzgeld-Zuschlag. Mehrere Zollhäuser zählen nicht zusammen. */
export function kampfbonus(s, t) { let n = 0; for (const b of s.tuerme) if (b.sw?.hilft > n && weit(b, t) <= s.reichweite(b)) n = b.sw.hilft; return 1 + n; }

/** Zusatztreffer: Schaden ohne neue Auslöser. */
function hieb(s, t, g, f, typ = t.daten.typ) {
  if (g.weg || g.liegt > 0) return 0; s.urheber = t; const n = s.schade(g, s.turmSchaden(t) * f * (g.daten.flug ? t.daten.flugbonus ?? 1 : 1) * s.bosskraft(g, t), typ, null, false, t.edel); t.summe += n; t.spezSumme = (t.spezSumme ?? 0) + n; return n;
}
const flaeche = (s, t, p, r, f, ohne = null) => { for (const g of s.umkreis(p.x, p.y, r, ohne)) if (trifftArt(t.daten, g)) hieb(s, t, g, f); };
const zeige = (s, t, form, ziele, r, name) => { t.spezZahl = (t.spezZahl ?? 0) + 1; s.melde('kraft', { x: t.x, y: t.y, art: t.art, name, form, ziele, r, spez: true }); };
const klein = (t) => { t.spezZahl = (t.spezZahl ?? 0) + 1; };
const ladung = (s, t, name, alle) => { if ((t.z[name] ?? -Infinity) > s.zeit) return false; t.z[name] = s.zeit + alle; return true; };
const jede = (t, name, n) => (t.z[name] = (t.z[name] ?? 0) + 1) % n === 0;
const fluche = (s, g, wert, dauer) => { if (!(g.fluchBis > s.zeit) || g.fluch <= wert) { g.fluch = wert; g.fluchBis = s.zeit + dauer; } };
const rufe = (s, t, tempo, dauer) => { let n = 0; for (const q of s.tuerme) if (q.daten.typ && !q.daten.held && weit(q, t) <= s.reichweite(t)) { n++; if (!(q.ruf?.bis > s.zeit) || q.ruf.tempo <= tempo) q.ruf = { tempo, bis: s.zeit + dauer }; } if (n) zeige(s, t, 'ring', [], s.reichweite(t)); };
const feld = (s, t, x, y, r, dauer, bremse, mehr = {}) => s.zonen.push({ x, y, r, rest: dauer, uhr: 0, farbe: '#9fe8ff', spez: t, bremse, ...mehr });
const zusatz = (s, t, g, anteil) => { klein(t); s.schuesse.hole({ schlicht: null, turm: t, konto: t, anteil, held: null, tempo: t.daten.tempo, art: t.daten.schein ?? t.art, gegner: g, nr: g.nr, last: 0, x: t.x, y: t.y - 0.3, zx: g.x, zy: g.y, winkel: t.winkel, zusatz: true }); };
const spaeter = (s, t, nach, tue) => (t.z.spaeter ??= []).push({ um: s.zeit + nach, tue });
const boden = (s, t) => s.umkreis(t.x, t.y, s.reichweite(t)).filter((g) => !g.daten.flug && s.zielbar(g));

/** Rennt dieser Gegner gerade schneller als sonst? */
const schnell = (s, g) => (g.sturmBis > s.zeit && g.sturm > 1) || (g.marschBis > s.zeit && g.marsch > 0);
/** Nimmt genau den laufenden Schub. Bosse verlieren nur die Hälfte der restlichen Zeit. */
function nimmSchub(s, g) { const rest = g.daten.leben ? 0.5 : 0; for (const k of ['sturmBis', 'marschBis']) if (g[k] > s.zeit) g[k] = s.zeit + (g[k] - s.zeit) * rest; }
/** Ist ein Boss gerade verwundbar: holt er aus, ist er betäubt, hat er gebrochene Rüstung oder eben eine Kraft genutzt? */
const offen = (s, g) => !s.geschuetzt(g) && (g.hieb > 0 || g.betaeubt > 0 || g.bruchzeit > 0 || !!(g.daten.koennen && g.kraftUhr > g.daten.koennen.alle - 2.5));
const zaeh = (s, t, g) => gross(g) || g.lp > s.turmSchaden(t) * 14;
const nachbarn = (s, g, r, n, darf = () => true) => s.umkreis(g.x, g.y, r, g).filter(darf).sort((a, b) => weit(a, g) - weit(b, g)).slice(0, n);

/* Je Spezialisierung, alles freiwillig:
   mal(s,t,g,w,ort): Faktor auf einen echten Treffer.  nach(s,t,g,w): nach dem Treffer.  schuss(s,t,g,w,ziele): nach dem Abfeuern.
   vor(s,t,g,w): Faktor auf den ganzen Angriff.  einschlag(s,t,ort,liste,w).  kette(s,t,liste,w).  stampf(s,t,liste,w).
   takt(s,t,w,dt), beginn(s,t,w), tod(s,t,g,w): im Kampf.  wahl(s,t,g,w): Zuschlag bei der Zielwahl.  darf(s,t,g,w): schießt er jetzt? */
export const SPEZ = {
  // ---------- Pfeil ----------
  jagd: {
    wahl: (s, t, g) => (gross(g) ? 5e4 : 0),
    mal(s, t, g, w) { if (!gross(g)) return 1; const z = t.z; if (z.nr !== g.nr) { z.n = w.merkt ? Math.floor((z.n ?? 0) * w.merkt) : 0; z.nr = g.nr; z.blatt = 0; } const f = 1 + w.je * z.n; z.voll = z.n >= w.max; if (z.voll) klein(t); z.n = Math.min(w.max, z.n + 1); return f; },
    nach(s, t, g, w) { if (w.blatt && gross(g) && t.z.voll && !g.weg && jede(t, 'blatt', w.blatt)) { const p = kopie(g); hieb(s, t, g, w.blattkraft); zeige(s, t, 'strahl', [p], 0.6, 'Blattschuss'); } },
  },
  gabel: {
    schuss(s, t, g, w, ziele) {
      const z = t.z, voll = jede(t, 'n', w.jeder); if (!voll && !z.frei) return; z.frei = false; const breit = w.faecher && jede(t, 'gabeln', w.faecher), n = breit ? w.faecherzahl : w.zahl;
      const l = nebenziele(s, t, g, n + ziele.length).filter((q) => !ziele.includes(q)).slice(0, n); for (const q of l) zusatz(s, t, q, w.kraft); if (breit && l.length) zeige(s, t, 'strahl', l.map(kopie), 0.5, 'Fächerschuss');
    },
    nach(s, t, g, w) { if (w.sofort && g.weg && ladung(s, t, 'sperre', w.sofort)) t.z.frei = true; },
  },
  // ---------- Kanone ----------
  hohl: {
    mal: (s, t, g, w, ort) => (!ort || weit(ort, g) > w.kern ? w.rand : ['schwer', 'fest'].includes(g.daten.ruestung) ? w.mehr : 1),
    einschlag(s, t, ort, liste, w) {
      const l = liste.filter((g) => !g.weg && weit(ort, g) <= w.kern && ['schwer', 'fest'].includes(g.daten.ruestung)); if (l.length) klein(t); if (w.bruch) for (const g of l) s.brich(g, w.bruch, w.dauer);
      if (w.jeder && l.length && jede(t, 'n', w.jeder)) { const g = l.sort(stark)[0], p = kopie(g); hieb(s, t, g, w.kraft); zeige(s, t, 'saeule', [p], 0.8, 'Kernsprengung'); }
    },
  },
  streu: {
    mal: (s, t, g, w, ort) => (ort && weit(ort, g) <= w.kern ? w.mitte : 1),
    einschlag(s, t, ort, liste, w) {
      if (!w.jeder) { klein(t); return; } const n = (t.z.n = (t.z.n ?? 0) + 1), viele = w.gross && n % w.gross === 0; if (!viele && n % w.jeder) return;
      const l = s.umkreis(ort.x, ort.y, 3.2).filter((g) => !g.daten.flug && weit(g, ort) > 0.7).sort((a, b) => weit(a, ort) - weit(b, ort)), da = []; for (const g of l) if (da.length < (viele ? w.grosszahl : w.zahl) && da.every((p) => weit(p, g) > 0.6)) da.push(kopie(g));
      for (const p of da) { flaeche(s, t, p, w.radius, w.kraft); s.melde('einschlag', { x: p.x, y: p.y, r: w.radius }); } if (da.length) viele ? zeige(s, t, 'wurf', da, w.radius, 'Bombenteppich') : klein(t);
    },
  },
  // ---------- Frost ----------
  reserve: {
    takt(s, t, w, dt) { if (!t.z.bereit && (t.z.uhr = (t.z.uhr ?? 0) + dt) >= w.alle) t.z.bereit = true; },
    wahl: (s, t, g) => (t.z.bereit && !g.daten.immun && schnell(s, g) ? 5e4 : 0),
    nach(s, t, g, w) {
      if (!t.z.bereit || g.daten.immun || !schnell(s, g)) return; t.z.bereit = false; t.z.uhr = 0; const l = [g, ...(w.nachbarn ? nachbarn(s, g, w.radius, w.nachbarn, (q) => !q.daten.immun && schnell(s, q)) : [])];
      for (const q of l) nimmSchub(s, q); if (w.feld) feld(s, t, g.x, g.y, w.feldradius, w.feld, t.daten.bremse); zeige(s, t, 'ring', l.map(kopie), w.radius ?? 0.8, 'Kältereserve');
    },
  },
  saum: {
    nach(s, t, g, w) {
      if (g.daten.flug || g.daten.immun || !ladung(s, t, 'sperre', w.alle)) return; const da = { n: new Set(), aus: false }, hinten = g.spur.at(-2)?.[0], b = s.feld.b, orte = [[g.x, g.y]]; if (w.laenge > 1) orte.push(hinten === undefined ? [g.x, g.y] : [hinten % b + 0.5, Math.floor(hinten / b) + 0.5]);
      const trifft = (l) => { for (const q of l) da.n.add(q.nr); if (w.dritter && !da.aus && da.n.size >= w.dritter) { da.aus = true; const p = kopie(l.at(-1)); flaeche(s, t, p, w.radius, w.kraft); zeige(s, t, 'ring', [p], w.radius, 'Frosttreffer'); } };
      for (const [x, y] of orte) feld(s, t, x, y, 0.55, w.dauer, t.daten.bremse, { trifft }); klein(t);
    },
  },
  // ---------- Gift und Fluchdorn ----------
  zehr: {
    wahl: (s, t, g) => (gross(g) && g.giftzeit < 1.5 ? 1500 : 0),
    mal(s, t, g, w) { if (!zaeh(s, t, g)) return 1; klein(t); return w.mehr; },
    nach(s, t, g, w) { if (!w.nach || g.weg || !zaeh(s, t, g)) return; if (!(g.giftSeit > s.zeit - 60) || g.giftLetzt < s.zeit - 1) g.giftSeit = s.zeit; if (s.zeit - g.giftSeit >= w.nach && !(g.stichBis > s.zeit)) { g.stichBis = s.zeit + w.alle; hieb(s, t, g, w.kraft); klein(t); } },
    takt(s, t, w) {
      const r = s.reichweite(t); if (w.nach) for (const g of s.gegner.aktiv) if (g.giftzeit > 0 && weit(g, t) <= r) { if (!(g.giftLetzt >= s.zeit - 0.5)) g.giftSeit = s.zeit; g.giftLetzt = s.zeit; }
      if (!w.ausbruch || (t.z.naechster ??= s.zeit + w.ausbruch * 0.5) > s.zeit) return; const g = s.umkreis(t.x, t.y, r).filter((q) => q.giftzeit > 0 && q.giftTurm && zaeh(s, t, q)).sort(stark)[0]; if (!g) return;
      t.z.naechster = s.zeit + w.ausbruch; const p = kopie(g); s.urheber = t; const n = s.schade(g, g.gift * w.sekunden, 'zauber'); t.summe += n; t.spezSumme = (t.spezSumme ?? 0) + n; zeige(s, t, 'saeule', [p], 0.8, 'Giftausbruch');
    },
  },
  erbgift: {
    tod(s, t, g, w) {
      if (g.giftTurm !== t || !(g.giftzeit > 0) || g.giftGeerbt) return; const l = nachbarn(s, g, w.radius, w.zahl, (q) => !(q.giftzeit > 0 && q.gift >= g.gift)); for (const q of l) { q.giftGeerbt = true; s.vergifte(q, g.gift, Math.min(w.dauer, Math.max(1, g.giftzeit)), t); } if (l.length) { klein(t); s.melde('wolke', { x: g.x, y: g.y, r: 0.8, art: 'gift' }); }
      if (w.wolke && ladung(s, t, 'wolke', w.wolke)) { s.zonen.push({ x: g.x, y: g.y, r: 1.2, rest: w.wolkendauer, uhr: 0, schaden: s.turmSchaden(t) * w.wolkenkraft, farbe: '#8ae04a', pfuetze: t }); zeige(s, t, 'wurf', [kopie(g)], 1.2, 'Giftgrab'); }
    },
    nach(s, t, g) { g.giftGeerbt = false; },
  },
  rost: {
    wahl: (s, t, g) => (gross(g) ? 2500 : 0),
    nach(s, t, g, w) {
      if (g.weg || !zaeh(s, t, g)) return; const z = t.z; if (z.nr !== g.nr) { z.nr = g.nr; z.n = 0; } z.n = Math.min(w.max, z.n + w.je); s.brich(g, t.daten.bruch[t.stufe] + z.n, t.daten.bruchdauer); klein(t);
      if (w.fluch && z.n >= w.max) { if (!(g.fluchBis > s.zeit)) zeige(s, t, 'saeule', [kopie(g)], 0.7, 'Durchgerostet'); fluche(s, g, w.fluch, w.dauer); }
    },
  },
  rostflug: {
    nach(s, t, g) { g.rostVon = t; g.rostGeerbt = false; },
    tod(s, t, g, w) {
      if (g.rostVon !== t || g.rostGeerbt || !(g.bruchzeit > 0)) return; const l = nachbarn(s, g, w.radius, w.zahl); if (!l.length) return; for (const q of l) { q.rostGeerbt = true; s.brich(q, g.bruch * w.anteil, w.dauer); } klein(t); s.melde('wolke', { x: g.x, y: g.y, r: 0.8, art: 'saeure' });
      if (w.ring && ladung(s, t, 'ring', w.pause)) { flaeche(s, t, g, w.ring, w.kraft, g); zeige(s, t, 'ring', [kopie(g)], w.ring, 'Rostwolke'); }
    },
  },
  // ---------- Wachturm ----------
  leuchten: {
    takt(s, t, w) {
      for (const g of s.gegner.aktiv) if (s.verhuellt(g) && !g.weg && weit(g, t) <= s.reichweite(t)) { if (!(g.leuchtBis > s.zeit)) { klein(t); if (w.kraft && !(g.leuchtSchon === t)) { g.leuchtSchon = t; g.sichtBis = Math.max(g.sichtBis, s.zeit + 0.6); hieb(s, t, g, w.kraft); s.melde('turmtreffer', { x: g.x, y: g.y, art: t.daten.schein ?? t.art, winkel: t.winkel, flug: !!g.daten.flug }); } } g.leuchtBis = s.zeit + w.haelt; g.sichtBis = Math.max(g.sichtBis, s.zeit + w.haelt); }
      if (!w.ring) return; const l = s.umkreis(t.x, t.y, s.reichweite(t) * w.weiter).filter((g) => s.verhuellt(g)); if (!l.length || !ladung(s, t, 'ring', w.ring)) return; for (const g of l) { g.sichtBis = Math.max(g.sichtBis, s.zeit + w.dauer); fluche(s, g, w.fluch, w.dauer); } zeige(s, t, 'ring', l.map(kopie), s.reichweite(t) * w.weiter, 'Lichtring');
    },
  },
  abfang: {
    wahl: (s, t, g, w) => (g.daten.flug && g.rest < w.nah ? 5e4 - g.rest * 100 : 0),
    mal: (s, t, g, w) => (g.daten.flug && g.rest < w.nah ? w.mehr : 1),
    schuss(s, t, g, w) { if (w.jeder && g.daten.flug && g.rest < w.nah && jede(t, 'n', w.jeder)) zusatz(s, t, g, w.kraft); else if (g.daten.flug && g.rest < w.nah) klein(t); },
    takt(s, t, w) { if (w.letzte) for (const g of s.gegner.aktiv) if (g.daten.flug && !g.weg && !g.gebremstVon && !g.daten.immun && g.rest < w.letzte && s.zielbar(g) && weit(g, t) <= s.reichweite(t)) { g.gebremstVon = true; s.bremse(g, g.daten.leben ? 1 - (1 - w.bremse) / 2 : w.bremse, w.dauer); zeige(s, t, 'strahl', [kopie(g)], 0.7, 'Fangleine'); } },
  },
  // ---------- Blitz und Donner ----------
  ueberschlag: {
    kette(s, t, liste, w) {
      if (!liste.length || !jede(t, 'n', w.jeder)) return; const g = liste.at(-1), p = kopie(g), orte = [p]; hieb(s, t, g, w.kraft);
      if (w.weiter) { const q = s.umkreis(p.x, p.y, w.weiter).filter((n) => !liste.includes(n) && s.zielbar(n) && !n.daten.immun).sort((a, b) => weit(a, p) - weit(b, p))[0]; if (q) { orte.push(kopie(q)); hieb(s, t, q, w.weiterkraft); } }
      if (w.ganz && jede(t, 'm', w.ganz)) { const l = liste.filter((q) => !q.weg); zeige(s, t, 'strahl', l.map(kopie), 0.6, 'Kettenschlag'); for (const q of l) hieb(s, t, q, w.ganzkraft); } else { klein(t); s.melde('blitz', { x: t.x, y: t.y, punkte: [{ x: p.x, y: p.y, hoch: 1 }, ...orte], farbe: '#d8d4ff', weg: t.weg, art: t.daten.schein ?? t.art }); }
    },
  },
  leit: {
    mal: (s, t, g, w) => (g.bremszeit > 0 ? w.mehr : 1),
    kette(s, t, liste, w) {
      const l = liste.filter((g) => g.bremszeit > 0); if (!l.length) return; klein(t); if (w.starr) for (const g of l) if (!g.weg && !g.daten.immun && !g.daten.leben && !(g.leitBis > s.zeit)) { g.leitBis = s.zeit + w.sperre; s.betaeube(g, w.starr); }
      if (w.ab && l.length >= w.ab && ladung(s, t, 'entlade', w.alle)) { const p = kopie(l[0]); flaeche(s, t, p, w.radius, w.kraft); zeige(s, t, 'ring', [p], w.radius, 'Entladung'); }
    },
  },
  nachbeben: {
    stampf(s, t, liste, w) { if (jede(t, 'n', w.jeder)) spaeter(s, t, 0.5, () => { const r = s.reichweite(t) * w.weiter; for (const g of s.umkreis(t.x, t.y, r)) if (!g.daten.flug) { hieb(s, t, g, w.kraft); if (w.bremse && !g.daten.immun) s.bremse(g, w.bremse, w.dauer); } s.melde('stampf', { art: t.daten.schein ?? t.art, weg: t.weg, x: t.x, y: t.y, r }); w.bremse ? zeige(s, t, 'ring', [], r, 'Großes Nachbeben') : klein(t); }); },
  },
  zermalmen: {
    mal: (s, t, g, w) => (g.betaeubt > 0 || g.haltBis > s.zeit ? w.mehr : 1),
    stampf(s, t, liste, w) {
      const l = liste.filter((g) => !g.weg), fest = l.filter((g) => g.betaeubt > 0); if (fest.length) klein(t); if (w.ab && fest.length >= w.ab) for (const g of l) s.brich(g, w.bruch, w.dauer);
      if (w.jeder && l.length && jede(t, 'n', w.jeder)) { zeige(s, t, 'ring', l.map(kopie), s.reichweite(t), 'Zermalmer'); for (const g of l) { hieb(s, t, g, w.kraft); if (!g.weg && !g.daten.leben) s.schiebe(g, w.felder, 6); } }
    },
  },
  // ---------- Schrein und Bann ----------
  schreinkern: { beginn(s, t, w) { if (w.start) rufe(s, t, w.start, w.startdauer); }, tod(s, t, g, w) { if (w.sieg && gross(g) && weit(g, t) <= s.reichweite(t) + 2.5) rufe(s, t, w.sieg, w.siegdauer); } },
  schreinweit: { beginn(s, t, w) { if (w.start) rufe(s, t, w.start, w.startdauer); }, takt(s, t, w) { if (w.ruf && s.gegner.aktiv.length && ladung(s, t, 'ruf', w.ruf)) rufe(s, t, w.rufkraft, w.rufdauer); } },
  bannkern: {
    takt(s, t, w) {
      const l = s.umkreis(t.x, t.y, s.reichweite(t)); if (w.bremse) for (const g of l) if (!g.daten.immun && !(g.bannSchon ??= new Set()).has(t)) { g.bannSchon.add(t); s.bremse(g, w.bremse, w.dauer); klein(t); }
      if (w.mal && l.length && ladung(s, t, 'mal', w.mal)) { const g = l.sort((a, b) => gross(b) - gross(a) || stark(a, b))[0]; fluche(s, g, w.fluch, w.maldauer); zeige(s, t, 'saeule', [kopie(g)], 0.7, 'Bannmal'); }
    },
  },
  bannweit: {
    takt(s, t, w) {
      const r = s.reichweite(t), l = s.umkreis(t.x, t.y, r); if (w.bremse) for (const g of l) if (!g.daten.immun && weit(g, t) > r * 0.72 && !(g.bannSchon ??= new Set()).has(t)) { g.bannSchon.add(t); s.bremse(g, w.bremse, w.dauer); klein(t); }
      if (w.welle && l.length && ladung(s, t, 'welle', w.welle)) { for (const g of l) if (!g.daten.immun) s.bremse(g, w.wellenbremse, w.wellendauer); zeige(s, t, 'ring', l.map(kopie), r, 'Bannwelle'); }
    },
  },
  // ---------- Harpune und Torstein ----------
  halt: {
    wahl: (s, t, g, w) => (g.rest <= s.feld.laengeVon(g) * w.ab && !(g.hakenBis > s.zeit) ? 5e4 : 0),
    zug: (s, t, g, w) => (g.rest <= s.feld.laengeVon(g) * w.ab ? w.mehr : -99),
    gezogen(s, t, g, w) { klein(t); if (w.starr) spaeter(s, t, 0.55, () => { if (g.weg) return; s.betaeube(g, w.starr); if (w.radius) { const l = s.umkreis(g.x, g.y, w.radius, g).filter((q) => !q.daten.immun); for (const q of l) s.bremse(q, w.bremse, w.dauer); zeige(s, t, 'ring', [kopie(g)], w.radius, 'Festgezurrt'); } }); },
  },
  haken: { gezogen(s, t, g, w) { g.nachzug = { t, w, um: s.zeit, bis: s.zeit + 6 }; } },
  riegel: { takt(s, t, w, dt) { if (!w.vorrat) return; const z = t.z; if (t.warte <= 0 && (z.mehr ?? 0) < w.vorrat - 1) { z.uhr = (z.uhr ?? 0) + dt; if (z.uhr >= t.daten.tor[t.stufe] * w.lade) { z.uhr = 0; z.mehr = (z.mehr ?? 0) + 1; } } } },
  torwunde: {},
  // ---------- Fallenplatte ----------
  feder: {
    vor(s, t, g, w) { const ruhe = s.zeit - (t.z.letzte ?? -99); t.z.letzte = s.zeit; t.z.voll = ruhe >= w.ruhe; return t.z.voll ? w.mehr : 1; },
    nach(s, t, g, w) { if (!t.z.voll) return; if (w.starr && !g.weg) s.betaeube(g, w.starr); if (t.z.zuletzt === s.zeit) return; t.z.zuletzt = s.zeit; if (w.radius) { flaeche(s, t, t, w.radius, w.kraft); zeige(s, t, 'zacken', [{ x: t.x, y: t.y }], w.radius, 'Dornenstoß'); } else klein(t); },
  },
  kleb: {
    vor(s, t, g, w) { klein(t); if (w.jeder && jede(t, 'n', w.jeder)) { feld(s, t, t.x, t.y, w.feldradius, w.feld, t.daten.bremse, { farbe: '#d8c060' }); zeige(s, t, 'ring', [], w.feldradius, 'Klebefläche'); } return 1; },
    nach(s, t, g, w) { if (w.bruch) s.brich(g, w.bruch, w.dauer); },
  },
  // ---------- Linse ----------
  rest: {
    nach(s, t, g, w) { if (!w.ab || !g.weg || t.glut < w.ab) return; const q = s.waehleZiel(t); if (!q) return; const p = kopie(q); hieb(s, t, q, w.kraft); zeige(s, t, 'strahl', [p], 0.6, 'Strahlblitz'); },
  },
  fokus: {
    nach(s, t, g, w) { if (t.glut < (w.ab ?? 4)) { t.z.n = 0; return; } if (!w.stich) { klein(t); return; } if (!jede(t, 'n', w.stich)) return; const p = kopie(g); w.radius ? flaeche(s, t, p, w.radius, w.kraft) : hieb(s, t, g, w.kraft); zeige(s, t, 'saeule', [p], w.radius ?? 0.6, 'Sonnenstich'); },
  },
  // ---------- Spiegel und Zollhaus ----------
  treu: { bild: (s, t, w) => { klein(t); return w.jeder && jede(t, 'n', w.jeder) ? w.mehr : 1; } },
  umschau: { bild: (s, t, w) => { if (!t.z.neu) return 1; t.z.neu = false; klein(t); return w.mehr ?? 1; } },
  kopfgeld: {
    tod(s, t, g, w) {
      if (!gross(g) || weit(g, t) > s.reichweite(t) || g.kopfgeld) return; g.kopfgeld = true; const erster = w.erster && !g.daten.leben && !s.kopfErster; if (erster) s.kopfErster = true; const frei = Math.max(0, w.grenze - (s.kopfsumme ?? 0)), n = Math.min(frei, (g.daten.leben ? w.boss : w.anfuehrer) * (erster ? w.erster : 1)); if (w.holz && g.daten.leben && !s.kopfholz) { s.kopfholz = true; s.holz += w.holz; }
      if (!n) return; s.kopfsumme = (s.kopfsumme ?? 0) + n; s.gold += n; t.eingenommen = (t.eingenommen ?? 0) + n; zeige(s, t, 'saeule', [{ x: t.x, y: t.y }], 0.7); s.melde('zoll', { x: t.x, y: t.y, summe: n });
    },
  },
  schutzgeld: { tod(s, t, g, w) { if (w.jeder && weit(g, t) <= s.reichweite(t) && jede(t, 'n', w.jeder)) rufe(s, t, w.tempo, w.dauer); } },
  // ---------- Wachposten ----------
  wall: {
    nach(s, t, g, w) { if (w.fluch && g.haltBis > s.zeit) { fluche(s, g, w.fluch, 1.2); klein(t); } },
    takt(s, t, w) { if (!w.alle) return; const l = boden(s, t).filter((g) => !g.daten.leben && !(g.wallBis > s.zeit)); if (l.length > 1 && ladung(s, t, 'wall', w.alle)) { for (const g of l) { g.wallBis = s.zeit + 20; g.haltBis = Math.max(g.haltBis, s.zeit + w.halt); } zeige(s, t, 'ring', l.map(kopie), s.reichweite(t), 'Schildwall'); } },
  },
  ausfall: {
    mal(s, t, g, w) { if (!(g.haltBis > s.zeit)) return 1; klein(t); return w.mehr; },
    nach(s, t, g, w) {
      if (w.kraft && g.weg) { const q = boden(s, t).sort((a, b) => weit(a, g) - weit(b, g))[0]; if (q) { hieb(s, t, q, w.kraft); s.melde('wachhieb', { x: q.x, y: q.y }); klein(t); } }
      if (w.jeder && jede(t, 'n', w.jeder)) { flaeche(s, t, g, w.radius, w.rundkraft); zeige(s, t, 'ring', [kopie(g)], w.radius, 'Rundschlag'); }
    },
  },
  // ---------- Himmelsfeuer ----------
  kettenbrand: {
    nach(s, t, g, w) { if (!g.weg) return; flaeche(s, t, g, w.radius, w.kraft, g); klein(t); s.melde('wolke', { x: g.x, y: g.y, r: w.radius * 0.7, art: 'himmel' }); },
    takt(s, t, w) { if (!w.feuerwand) return; const l = s.umkreis(t.x, t.y, s.reichweite(t)).filter((g) => g.daten.flug && s.zielbar(g)); if (!l.length || !ladung(s, t, 'wand', w.feuerwand)) return; for (const g of l) zusatz(s, t, g, w.wandkraft); zeige(s, t, 'strahl', l.map(kopie), 0.5, 'Feuerwand'); },
  },
  sperrfeuer: {
    nach(s, t, g, w) { if (g.weg) return; klein(t); s.bremse(g, g.daten.leben ? 1 - (1 - w.bremse) / 2 : w.bremse, w.dauer); if (w.fluch) fluche(s, g, w.fluch, w.fluchdauer); },
    takt(s, t, w) { if (!w.wand) return; const l = s.umkreis(t.x, t.y, s.reichweite(t)).filter((g) => g.daten.flug && s.zielbar(g)); if (!l.length || !ladung(s, t, 'wand', w.wand)) return; for (const g of l) s.betaeube(g, w.starr); zeige(s, t, 'ring', l.map(kopie), s.reichweite(t), 'Luftsperre'); },
  },
  // ---------- Drachenbaliste und Seelenbrecher ----------
  lauer: {
    darf(s, t, g, w) { if (!g.daten.leben || offen(s, g)) { t.z.seit = null; return true; } t.z.seit ??= s.zeit; if (s.zeit - t.z.seit < w.warte) return false; t.z.seit = null; return true; },
    vor: (s, t, g) => { t.z.offen = g.daten.leben && offen(s, g) ? g.nr : 0; return 1; },
    mal: (s, t, g, w) => (t.z.offen === g.nr ? w.mehr : 1),
    nach(s, t, g, w) { if (t.z.offen !== g.nr || g.weg) return; klein(t); if (w.fluch) fluche(s, g, w.fluch, w.dauer); if (w.jeder && jede(t, 'n', w.jeder)) { const p = kopie(g); hieb(s, t, g, w.kraft); zeige(s, t, 'saeule', [p], 0.9, 'Schwachstelle'); } },
  },
  treib: {
    mal: (s, t, g, w) => (gross(g) ? 1 : w.begleiter),
    nach(s, t, g, w) { if (gross(g)) klein(t); if (w.sofort && g.weg && g.elite) t.warte = 0; if (w.durch) { const l = nachbarn(s, g, w.radius, w.durch); for (const q of l) hieb(s, t, q, w.kraft * (gross(q) ? 1 : w.begleiter)); if (l.length && jede(t, 'durch', 3)) zeige(s, t, 'strahl', l.map(kopie), 0.6, 'Durchschlag'); } },
  },
  atem: {
    seele: (s, t, g, w) => { const q = g.lp / g.maxLp; if (q >= w.unter) return 1; klein(t); if (w.tief && q < w.tief) { if (ladung(s, t, 'bild', 6)) zeige(s, t, 'strahl', [kopie(g)], 1, 'Letzter Atem'); return w.tiefseele; } return w.seele; },
    nach(s, t, g, w) { if (w.schneller && g.daten.leben && g.lp / g.maxLp < w.unter) t.warte /= w.schneller; },
  },
  anker: {
    wahl: (s, t, g) => (gross(g) && !(g.siegelBis > s.zeit + 2) ? 1000 : 0), nach(s, t, g) { if (gross(g)) { g.siegelVon = t; klein(t); } },
    tod(s, t, g, w) { if (!w.sprung || g.siegelVon !== t || !(g.siegelBis > s.zeit)) return; const q = s.umkreis(g.x, g.y, w.sprung, g).sort(stark)[0]; if (q && !(q.siegelBis > s.zeit && q.siegel >= g.siegel)) { q.siegel = g.siegel; q.siegelBis = s.zeit + 4; zeige(s, t, 'strahl', [kopie(g), kopie(q)], 0.8, 'Siegelsprung'); } },
    takt(s, t, w) { if (!w.alle) return; const g = s.gegner.aktiv.filter((q) => !q.weg && q.siegelVon === t && q.siegelBis > s.zeit).sort((a, b) => b.siegel - a.siegel)[0]; if (!g) return; const l = s.umkreis(g.x, g.y, w.radius, g); if (!l.length || !ladung(s, t, 'welle', w.alle)) return; for (const q of l) if (!(q.siegelBis > s.zeit && q.siegel >= g.siegel * w.anteil)) { q.siegel = g.siegel * w.anteil; q.siegelBis = s.zeit + 4; } zeige(s, t, 'ring', l.map(kopie), w.radius, 'Siegelkreis'); },
  },
  // ---------- Kombi-Türme ----------
  splitter: {
    nach(s, t, g) { g.polarVon = t; }, tod(s, t, g, w) { if (g.polarVon !== t || !(g.bremszeit > 0) || !ladung(s, t, 'sperre', 0.5)) return; const breit = w.jeder && jede(t, 'n', w.jeder), r = w.radius * (breit ? w.weit : 1); for (const q of s.umkreis(g.x, g.y, r, g)) { hieb(s, t, q, w.kraft); if (w.bremse && !q.daten.immun) s.bremse(q, w.bremse, w.dauer); } if (breit) zeige(s, t, 'ring', [kopie(g)], r, 'Eisbruch'); else { klein(t); s.melde('wolke', { x: g.x, y: g.y, r, art: 'frost' }); } },
  },
  wind: { kette(s, t, liste, w) { klein(t); if (w.jeder && liste[0] && jede(t, 'n', w.jeder)) { feld(s, t, liste[0].x, liste[0].y, w.feldradius, w.feld, t.daten.bremse); klein(t); } if (w.zweit && jede(t, 'm', w.zweit)) { const l = liste.filter((g) => !g.weg); if (l.length) zeige(s, t, 'strahl', l.map(kopie), 0.6, 'Zweiter Blitz'); for (const g of l) hieb(s, t, g, w.zweitkraft); } } },
  gaerung: {
    einschlag(s, t, ort, liste, w) { klein(t); if (w.jeder && jede(t, 'n', w.jeder)) { const z = s.zonen.at(-1); if (z?.pfuetze === t) { z.r *= w.gross; z.rest = w.grossdauer; } zeige(s, t, 'wurf', [{ x: ort.x, y: ort.y }], t.daten.flaeche * w.gross, 'Übergärung'); } },
    tod(s, t, g, w) { if (!w.platzt || g.daten.flug || !s.zonen.some((z) => z.pfuetze === t && z.rest > 0 && weit(z, g) <= z.r) || !ladung(s, t, 'platz', 0.25)) return; flaeche(s, t, g, w.radius, w.platzt, g); s.melde('wolke', { x: g.x, y: g.y, r: w.radius, art: 'gift' }); klein(t); },
  },
  schwaden: {
    einschlag(s, t, ort, liste, w) {
      klein(t); const d = t.daten; if (!w.zweite || !jede(t, 'n', w.zweite)) return; const g = boden(s, t).filter((q) => weit(q, ort) > d.flaeche).sort((a, b) => a.rest - b.rest)[0]; if (!g) return;
      s.zonen.push({ x: g.x, y: g.y, r: d.flaeche * 0.9, rest: d.wolke.dauer, uhr: 0, schaden: s.turmSchaden(t) * d.wolke.anteil, farbe: '#8ae04a', pfuetze: t }); zeige(s, t, 'wurf', [kopie(g)], d.flaeche, 'Zweite Wolke');
    },
  },
  gesang: {
    mal: (s, t, g, w) => (g.lp < g.maxLp * w.unter ? w.mehr : 1),
    stampf(s, t, liste, w) { if (liste.some((g) => g.lp < g.maxLp * w.unter)) klein(t); if (w.frueher && liste.some((g) => g.weg)) t.warte -= w.frueher; if (w.jeder && liste.length && jede(t, 'n', w.jeder)) spaeter(s, t, 0.5, () => { for (const g of s.umkreis(t.x, t.y, s.reichweite(t))) if (!g.daten.flug) hieb(s, t, g, w.kraft); s.melde('stampf', { art: t.daten.schein ?? t.art, weg: t.weg, x: t.x, y: t.y, r: s.reichweite(t) }); zeige(s, t, 'ring', [], s.reichweite(t), 'Nachhall'); }); },
  },
  weithall: { stampf(s, t, liste, w) { if (liste.length) klein(t); if (!w.jeder || !liste.length || !jede(t, 'n', w.jeder)) return; for (const g of liste) if (!g.weg) { if (!g.daten.immun) s.bremse(g, w.bremse, w.dauer); if (w.fluch) fluche(s, g, w.fluch, w.dauer); } if (w.fluch) zeige(s, t, 'ring', liste.map(kopie), s.reichweite(t), 'Weiter Klang'); } },
  greif: {
    wahl: (s, t, g) => (gross(g) ? 5e4 : 0), mal: (s, t, g, w) => (gross(g) ? w.mehr : 1),
    schuss(s, t, g, w) { if (!gross(g)) return; klein(t); if (w.jeder && jede(t, 'n', w.jeder)) { for (let i = 0; i < w.zahl; i++) zusatz(s, t, g, w.kraft); if (w.zahl > 2) zeige(s, t, 'strahl', [kopie(g)], 0.7, 'Königsgriff'); } },
  },
  schwarm: { schuss(s, t, g, w, ziele) { klein(t); if (!w.jeder || !jede(t, 'n', w.jeder)) return; const l = nebenziele(s, t, g, w.zahl + ziele.length).filter((q) => !ziele.includes(q)).slice(0, w.zahl); for (const q of l) zusatz(s, t, q, w.kraft); if (l.length) zeige(s, t, 'strahl', l.map(kopie), 0.5, 'Schwarm'); } },
};

// ---------- Aufrufe aus der Spiellogik ----------
const art = (t) => SPEZ[t.sw?.art];
/** Faktor auf einen echten Treffer. Löst auch die Wunde eines Gezogenen aus, egal welcher Turm trifft. */
export function trefferfaktor(s, t, g, konto, ort) {
  let f = konto === t ? art(t)?.mal?.(s, t, g, t.sw, ort) ?? 1 : 1; f *= s.lehre.treffer(t, g, konto); const n = g.nachzug; if (!n) return f; if (n.bis < s.zeit) { g.nachzug = null; return f; } if (n.um >= s.zeit) return f;
  g.nachzug = null; f *= n.w.nachzug; klein(n.t); if (n.w.bruch) s.brich(g, n.w.bruch, n.w.dauer);
  if (n.w.ring) { const p = kopie(g); if (n.t.daten.typ) flaeche(s, n.t, p, n.w.ring, n.w.kraft, g); else { const m = n.w.grund * s.daten.tuerme.stufen.schaden[n.t.stufe] * s.forschungskraft * s.verstaerkt(n.t); for (const q of s.umkreis(p.x, p.y, n.w.ring, g)) if (!q.daten.flug) { s.urheber = n.t; const e = s.schade(q, m, 'zauber'); n.t.summe += e; n.t.spezSumme = (n.t.spezSumme ?? 0) + e; } } zeige(s, n.t, 'ring', [p], n.w.ring, 'Aufgerissen'); s.urheber = t; }
  return f;
}
export const nachTreffer = (s, t, g, konto) => { s.lehre.nachTreffer(t, g); if (konto === t) art(t)?.nach?.(s, t, g, t.sw); };
export const angriffsfaktor = (s, t, g) => art(t)?.vor?.(s, t, g, t.sw) ?? 1;
export const nachSchuss = (s, t, g, ziele) => art(t)?.schuss?.(s, t, g, t.sw, ziele);
export const nachEinschlag = (s, t, ort, liste) => art(t)?.einschlag?.(s, t, ort, liste, t.sw);
export const nachKette = (s, t, liste) => art(t)?.kette?.(s, t, liste, t.sw);
export const nachStampf = (s, t, liste) => art(t)?.stampf?.(s, t, liste, t.sw);
export const zielzuschlag = (s, t, g) => art(t)?.wahl?.(s, t, g, t.sw) ?? 0;
export const darfSchiessen = (s, t, g) => art(t)?.darf?.(s, t, g, t.sw) ?? true;
export const zugmehr = (s, t, g) => art(t)?.zug?.(s, t, g, t.sw) ?? 0;
export const nachZug = (s, t, g) => art(t)?.gezogen?.(s, t, g, t.sw);
export const seelenfaktor = (s, t, g) => art(t)?.seele?.(s, t, g, t.sw) ?? 1;
export const bildfaktor = (s, t) => art(t)?.bild?.(s, t, t.sw) ?? 1;
export function spezbeginn(s) { s.kopfsumme = 0; s.kopfErster = s.kopfholz = false; for (const t of s.tuerme) if (t.sw) { t.z = {}; art(t)?.beginn?.(s, t, t.sw); } }
export function speztakt(s, dt) { for (const t of s.tuerme) if (t.sw && !(t.lahmBis > s.zeit)) { const l = t.z.spaeter; if (l?.length) { const da = l.filter((q) => q.um <= s.zeit); if (da.length) { t.z.spaeter = l.filter((q) => q.um > s.zeit); for (const q of da) q.tue(); } } art(t)?.takt?.(s, t, t.sw, dt); } }
export function speztod(s, g) { for (const t of s.tuerme) if (t.sw) art(t)?.tod?.(s, t, g, t.sw); }

/** Welchen Nachbarn wiederholt ein Spiegel? Ohne Spezialisierung immer den stärksten. */
export function spiegelwahl(s, t, liste) {
  const w = t.sw, bester = liste[0]?.n ?? null; if (w?.art === 'treu') { const n = t.vorbildOrt && liste.find((q) => q.n.kx === t.vorbildOrt[0] && q.n.ky === t.vorbildOrt[1])?.n; if (n) return n; if (bester) t.vorbildOrt = [bester.kx, bester.ky]; return bester; }
  if (w?.art !== 'umschau' || liste.length < 2 || s.zustand !== 'welle') return bester; const z = t.z, jetzt = liste.some((q) => q.n === z.wahl) ? z.wahl : bester, tut = (n) => s.zeit - (n.schussUm ?? -99) <= w.leer; if (tut(jetzt)) return jetzt;
  const n = liste.find((q) => q.n !== jetzt && tut(q.n))?.n; if (!n) return jetzt; z.vorher = jetzt; z.wahl = n; z.neu = true; z.beideBis = s.zeit + (w.beide ?? 0); if (w.beide) zeige(s, t, 'saeule', [{ x: t.x, y: t.y }], 0.7, 'Doppelblick'); return n;
}
/** Der nächste Nachbar in der Reihe für „Fester Blick“. */
export function naechstesVorbild(s, t) { const l = s.spiegelbar(t).map((q) => q.n); if (l.length < 2) return t.vorbild; const n = l[(l.indexOf(t.vorbild) + 1) % l.length]; t.vorbildOrt = [n.kx, n.ky]; t.vorbild = n; return n; }
/** Kurzer Stand für die Turmanzeige. */
export function spezstand(s, t) {
  const w = t.sw; if (!w) return ''; if (w.art === 'reserve') return t.z.bereit ? 'Kältereserve bereit' : s.zustand === 'welle' ? `Kältereserve in ${Math.max(1, Math.ceil(w.alle - (t.z.uhr ?? 0)))} s` : '';
  if (w.art === 'jagd' && t.z.n) return `Jagd: +${Math.round(t.z.n * w.je * 100)} %`; if (w.art === 'rost' && t.z.n) return `Rostfraß: −${t.z.n} mehr`; return '';
}
