// Ränge IV bis IX der Heldenbauten: Wachstum der Werte und die eigene Kraft jedes Baus. Ohne Grafik.
// Jede Kraft besteht aus zwei Wirkungen (`gabe.arten`). Die erste erwacht auf Rang V, die zweite kommt auf VII dazu, auf IX schlägt beides zweimal zu.
import { mehr } from './kunsthilfe.js';

/** Die Ränge I bis III stehen fertig in den Daten. Ab hier wird gerechnet. */
export const VOLL = 2;
const SCHADEN = new Set(['schaden', 'hieb', 'erster', 'gift', 'deckel']), weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ort = (g) => ({ x: g.x, y: g.y, daten: g.daten });

/** Was aus einem Wert von Rang III auf einem höheren Rang wird. Unbekannte Werte bleiben, wie sie sind. */
export function waechst(r, k, n, stufe) { const i = stufe - VOLL - 1, w = r.wuchs; return i < 0 ? n : SCHADEN.has(k) ? Math.round(n * w.schaden[i]) : w.mal[k] ? Math.round(n * w.mal[k][i] * 1e4) / 1e4 : w.plus[k] ? n + w.plus[k][i] : n; }
/** Der Schaden ab Rang IV wächst im Endlosspiel mit wie der eines Helden. */
export const mitwachsend = (k) => SCHADEN.has(k);

/** Verlängert die Listen der Bauten von drei auf neun Ränge, damit Anzeige und Regeln dieselben Zahlen lesen. */
export function baueRaenge({ regeln: r, bauten, ...rest }) {
  const lang = (k, l) => (Array.isArray(l) && l.length === VOLL + 1 ? r.raenge.map((_, i) => (i <= VOLL ? l[i] : waechst(r, k, l[VOLL], i))) : l);
  return { ...rest, regeln: r, bauten: Object.fromEntries(Object.entries(bauten).map(([id, b]) => {
    const n = { ...b, reichweite: lang('reichweite', b.reichweite), werte: Object.fromEntries(Object.entries(b.werte).map(([k, l]) => [k, lang(k, l)])) };
    if (b.raenge.length === VOLL) n.raenge = [...b.raenge, ...r.rangtexte.map((t, i) => t.replace('{name}', b.gabe.name).replace('{erste}', gabentext(r, b, 0, i + VOLL + 1)).replace('{zweite}', gabentext(r, b, 1, i + VOLL + 1)))];
    return [id, n];
  })) };
}

/** 0 auf Rang V und VI, 1 auf VII und VIII, 2 auf IX. */
const schritt = (stufe) => Math.max(0, Math.floor(stufe / 2) - 2), ABGABE = 4, ABZWEI = 6, ABDOPPELT = 8;
const wert = (r, art, k, stufe) => { const v = r.gaben[art].werte[k]; return Array.isArray(v) ? v[schritt(stufe)] : v; };
/** Eine der beiden Wirkungen in Worten, mit den Zahlen dieses Rangs, ohne Forschung und Heldenkraft. */
export function gabentext(r, b, nr, stufe) {
  const art = b.gabe.arten[nr]; return r.gaben[art].text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => { const v = k === 'schaden' ? Math.round(wert(r, art, 'mal', stufe) * r.gabenkraft[stufe]) : wert(r, art, k, stufe); return p ? `${Math.round(v * 100)} %` : `${Math.round(v * 10) / 10}`.replace('.', ','); });
}

/** Alle Wirkungen: (Bau, Werte nach Namen, Schaden) => false, wenn gerade niemand da ist. */
export const GABEN = {
  beben(b, w, n) { const z = b.ziele().filter((g) => !g.daten.flug); if (!z.length) return false; const p = z.map(ort); for (const g of z) { b.spiel.betaeube(g, w('haelt')); b.triff(g, n); } b.zeige('impuls', p); },
  salve(b, w, n) { const z = b.ziele().sort((x, y) => y.lp - x.lp).slice(0, w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) b.triff(g, n); b.zeige('wurf', p); },
  regen(b, w, n) { const r = w('radius'); let l = b.ziele(), da = false; for (let i = 0; i < w('ziele') && l.length; i++) { const p = ort(b.dicht(r, l)); da = true; for (const g of b.ziele(p, r)) b.triff(g, n); b.zeige('flaeche', [p], { r, feuer: true }); l = l.filter((g) => !g.weg && weit(g, p) > r); } return da; },
  richt(b, w, n) { const g = b.staerkster(); if (!g) return false; const p = ort(g); b.triff(g, n); b.turm.summe += b.spiel.nimmSeele(g, w('teil') * (g.daten.leben ? 0.5 : 1), b.turm); b.zeige('strahl', [p], { saeule: true }); },
  kette(b, w, n) { const g = b.vorderster(); if (!g) return false; const p = ort(g), punkte = b.spiel.springe(b.turm, g, w('ziele'), 2.2, (q) => b.triff(q, n), (q) => b.gueltig(q)); b.spiel.melde('blitz', { x: p.x, y: p.y, punkte, farbe: b.turm.daten.farbe, weg: null, art: 'blitz' }); },
  frost(b, w, n) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) { b.spiel.bremse(g, 1 - w('bremst'), w('dauer')); b.triff(g, n); } b.zeige('impuls', p); },
  gift(b, w, n) { const z = b.ziele(); if (!z.length) return false; for (const g of z) b.spiel.vergifte(g, n * b.spiel.forschungskraft, w('dauer'), b.turm); b.zeige('wurf', z); },
  glut(b, w, n) { const g = b.dicht(w('radius'), b.ziele().filter((q) => !q.daten.flug)); if (!g) return false; b.spiel.zonen.push({ x: g.x, y: g.y, r: w('radius'), rest: w('dauer'), uhr: 0, schaden: n, bremse: 0.8, farbe: b.turm.daten.farbe, turm: b.turm }); b.zeige('flaeche', [ort(g)], { r: w('radius'), feuer: true }); },
  ruf(b, w) { const s = b.spiel, z = s.tuerme.filter((t) => t.daten.typ && !t.daten.held && b.nah(t)); if (!z.length || !b.ziele().length) return false; for (const t of z) if (!(t.ruf?.bis > s.zeit) || t.ruf.tempo <= w('tempo')) t.ruf = { tempo: w('tempo'), bis: s.zeit + w('dauer') }; b.zeige('impuls', z, { ton: true }); },
  schutz(b, w) { const s = b.spiel, n = Math.round(w('mal') * b.gabenkraft), z = s.helden.filter((h) => h.lebt && b.nah(h, b.r + 1.5)); if (!z.length || !b.ziele().length) return false; for (const h of z) { h.heile(h.maxLp * w('heilt')); if (!(h.deckung?.bis > s.zeit && !(h.deckung.punkte < n))) h.deckung = { punkte: n, bis: s.zeit + w('dauer') }; } b.zeige('impuls', z, { schild: true }); },
  sog(b, w, n) { const z = b.ziele().filter((g) => !g.daten.flug).sort((x, y) => x.rest - y.rest).slice(0, w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) { if (!(g.sogBis > b.spiel.zeit)) { b.spiel.schiebe(g, w('felder'), 5); g.sogBis = b.spiel.zeit + 8; } b.triff(g, n); } b.zeige('wurf', p); },
  bruch(b, w, n) { const z = b.ziele(); if (!z.length) return false; const p = z.map(ort); for (const g of z) { b.spiel.brich(g, w('bricht'), w('dauer')); b.triff(g, n); } b.zeige('impuls', p); },
  mal(b, w, n) { const z = b.ziele().sort((x, y) => y.lp - x.lp).slice(0, w('ziele')); if (!z.length) return false; const p = z.map(ort); for (const g of z) { mehr(b.spiel, g, w('zusatz'), w('dauer')); b.triff(g, n); } b.zeige('strahl', p); },
};

/** Wirkt die Kraft dieses Rangs einmal. Liefert, ob etwas geschah. */
function wirke(b) {
  const r = b.regeln, stufe = b.turm.stufe; let da = false;
  for (const art of b.turm.daten.gabe.arten.slice(0, stufe >= ABZWEI ? 2 : 1)) { const w = (k) => wert(r, art, k, stufe); if (GABEN[art](b, w, (w('mal') ?? 0) * b.gabenkraft) !== false) da = true; }
  return da;
}
/** Läuft in jedem Schritt des Kampfs. Ist niemand da, bleibt die Kraft bereit. */
export function gabenschritt(b, dt) {
  const t = b.turm; if (t.stufe < ABGABE) return; const s = b.spiel;
  if (b.nachhall && b.nachhall <= s.zeit) { b.nachhall = 0; wirke(b); }
  if ((b.gabenuhr -= dt) > 0 || !wirke(b)) return;
  b.gabenuhr = b.regeln.gabentakt[t.stufe]; if (t.stufe >= ABDOPPELT) b.nachhall = s.zeit + 0.8; s.melde('heldengabe', { x: t.x, y: t.y, r: b.r, name: t.daten.gabe.name, farbe: t.daten.farbe, bau: t.art });
}

/** Prüft beim Start, dass jeder Bau eine eigene Kraft hat. */
export function pruefeGaben({ bauten, regeln }) {
  const paare = new Set(), namen = new Set();
  for (const [id, b] of Object.entries(bauten)) {
    const a = b.gabe?.arten ?? []; if (!b.gabe?.name || a.length !== 2 || a[0] === a[1] || a.some((k) => !GABEN[k] || !regeln.gaben[k])) throw new Error(`Heldenbau ${id}: Die eigene Kraft fehlt oder ist unvollständig`);
    if (paare.has(`${a}`) || namen.has(b.gabe.name)) throw new Error(`Heldenbau ${id}: Diese Kraft hat schon ein anderer Bau`); paare.add(`${a}`); namen.add(b.gabe.name);
  }
}
