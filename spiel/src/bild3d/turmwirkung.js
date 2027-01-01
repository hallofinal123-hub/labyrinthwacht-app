// Angriffsbilder der Türme: jede Familie zeigt am bestätigten Ort ihr eigenes Zeichen.
// Liest nur Ereignisse und Zustände. Kein Bild löst Schaden aus oder verschiebt einen Treffer, und nichts hier verbraucht die Zufallsfolge des Spiels.
import { rohr, teil, verbinde } from './baukasten.js';

const PI = Math.PI;
/** Fester Streuwert aus dem Ort, damit gleiche Treffer gleich aussehen. */
const streu = (x, z, i) => { const s = Math.sin(x * 12.9 + z * 78.2 + i * 37.7) * 4375.5; return s - Math.floor(s); };
/** Kurze gerade Lichtspur zwischen zwei Punkten. */
const strich = (f, a, b, farbe, { n = 6, l = 0.14, r = 0.1 } = {}) => { for (let i = 0; i <= n; i++) { const q = i / n; f.licht.neu(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q, farbe, { l: l * (0.6 + q * 0.4), r }); } };
/** Einzelne fliegende Stücke in fester Anordnung: Späne, Federn, Scherben, Münzen. */
const stuecke = (f, x, y, z, farben, n, { gross = 0.05, schlank = 1, v = 1.4, hoch = 1.6, l = 0.6, winkel = null, faecher = PI * 2 } = {}) => { for (let i = 0, m = Math.max(1, Math.ceil(n * (0.4 + f.zierde * 0.6))); i < m; i++) { const a = winkel === null ? i / m * PI * 2 + streu(x, z, i) : winkel + (streu(x, z, i) - 0.5) * faecher, k = v * (0.6 + streu(x, z, i + 9) * 0.6); f.splitter.wirf(x, y, z, farben[i % farben.length], [Math.cos(a) * k, hoch * (0.6 + streu(x, z, i + 4) * 0.6), Math.sin(a) * k], gross, schlank, l); } };
/** Turm an einem Ort, samt Modell. */
const turmBei = (b, x, y) => { for (const [t, m] of b.tuerme) if (t.x === x && t.y === y) return { t, m }; return null; };

const TREFFER = {
  pfeil(b, e, x, z, y, c, s) { const f = b.effekte; stuecke(f, x, y, z, ['#d8b070', '#f6ead0'], 3, { gross: 0.035, schlank: 1.9, v: 1.3, winkel: e.winkel + PI, faecher: 1.6, l: 0.4 }); strich(f, [x - c * 0.22, y + 0.05, z - s * 0.22], [x, y, z], '#fff2d0', { n: 3, l: 0.09, r: 0.08 }); },
  gift(b, e, x, z, y, c, s) { const f = b.effekte; stuecke(f, x, y, z, ['#9dff3a', '#5fae22'], 5, { gross: 0.05, v: 1.1, hoch: 1.2, l: 0.45 }); if (!e.flug) b.bodenbild.neu('schwaden', x, z, 0.5, '#b4f05a', '#3f7a1c', 0.9, { a: 0.9 }); },
  saeure(b, e, x, z, y) { const f = b.effekte; for (let i = 0; i < 6; i++) { const a = i * PI / 3 + 0.3; f.licht.neu(x + Math.cos(a) * 0.44, y - 0.15, z + Math.sin(a) * 0.44, i % 2 ? '#b85aff' : '#7a2ac8', { v: [-Math.cos(a) * 1.3, 0.25, -Math.sin(a) * 1.3], l: 0.3, r: 0.1 }); } if (!e.flug) b.bodenbild.neu('risse', x, z, 0.5, '#c88aff', '#2a1238', 0.6, { a: 0.8 }); },
  wacht(b, e, x, z, y, c, s) { const f = b.effekte, q = 0.24; for (const v of [-1, 1]) strich(f, [x - s * v * q - c * 0.1, y + 0.2, z + c * v * q - s * 0.1], [x - s * v * q * 0.45 + c * 0.16, y - 0.12, z + c * v * q * 0.45 + s * 0.16], '#8affd0', { n: 4, l: 0.18, r: 0.07 }); f.licht.neu(x, y, z, '#d8ffee', { l: 0.09, r: 0.36 }); },
  adlerhorst(b, e, x, z, y) { const f = b.effekte; stuecke(f, x, y + 0.1, z, ['#e8ae3c', '#fff0cc', '#a8702c'], 3, { gross: 0.075, schlank: 2.6, v: 0.7, hoch: 1.9, l: 0.95 }); f.licht.neu(x, y, z, '#fff2d0', { l: 0.08, r: 0.3 }); },
  baliste(b, e, x, z, y, c, s) { const f = b.effekte; stuecke(f, x, y, z, ['#c08a50', '#e8c890', '#8a5a30'], 6, { gross: 0.055, schlank: 2.2, v: 2, winkel: e.winkel, faecher: 1.8, l: 0.5 }); strich(f, [x - c * 0.5, y + 0.1, z - s * 0.5], [x + c * 0.2, y, z + s * 0.2], '#ffd8a0', { n: 5, l: 0.13, r: 0.12 }); if (!e.flug) b.bodenbild.neu('risse', x, z, 0.55, '#d8c0a0', '#3a2a1c', 0.5, { a: 0.7 }); },
  seelenbrecher(b, e, x, z, y) { const f = b.effekte; for (let i = 0; i < 5; i++) { const a = i * PI * 0.4; for (let k = 0; k < 3; k++) f.licht.neu(x + Math.cos(a + k * 0.25) * (0.2 + k * 0.14), y + k * 0.1, z + Math.sin(a + k * 0.25) * (0.2 + k * 0.14), k ? '#ff7ade' : '#ffe0f6', { v: [-Math.cos(a) * 1.1, 0.5, -Math.sin(a) * 1.1], l: 0.24 + k * 0.05, r: 0.08 }); } if (!e.flug) b.bodenbild.neu('siegel', x, z, 0.55, '#ff9ae8', '#4a1238', 0.5, { a: 0.85 }); },
  polarsturm(b, e, x, z, y) { stuecke(b.effekte, x, y, z, ['#d4f6ff', '#8fdcff'], 4, { gross: 0.06, schlank: 1.6, l: 0.5 }); },
};

const EREIGNIS = {
  turmtreffer(b, e, x, z) { const w = TREFFER[e.art]; if (!w) return false; if (b.darf(`treffer-${e.art}`, 0.03)) w(b, e, x, z, e.flug ? 1.2 : 0.45, Math.cos(e.winkel ?? 0), Math.sin(e.winkel ?? 0)); return true; },
  bannen(b, e, x, z) { if (b.darf('bannen', 0.08)) b.bodenbild.neu('siegel', x, z, 0.6, '#e0b0ff', '#4a2a78', 0.7); return true; },
  // Beide Enden bekommen eine Spirale und einen kurz einknickenden Rand. Dazwischen fliegt nichts.
  tor(b, e, x, z) { const f = b.effekte; for (const [px, py, k] of [[e.vx, e.vy, 1], [e.zx, e.zy, 0.85]]) { const a = b.wx(px), c = b.wz(py); b.bodenbild.neu('wind', a, c, 0.75 * k, '#a8d4ff', '#1c50c8', 0.6); b.bodenbild.neu('siegel', a, c, 0.62 * k, '#6ab4ff', '#1c3a8a', 0.55, { a: 0.7, y: 0.06 }); for (let i = 0; i < 8; i++) { const w = i * PI / 4; f.licht.neu(a + Math.cos(w) * 0.46, 0.1 + i * 0.03, c + Math.sin(w) * 0.46, i % 2 ? '#6ab4ff' : '#e8f4ff', { v: [-Math.sin(w) * 1.2 - Math.cos(w) * 0.7, 0.7, Math.cos(w) * 1.2 - Math.sin(w) * 0.7], l: 0.45, r: 0.12 }); } } return true; },
  // Eine Münze fällt in die Kasse, der Betrag kommt aus der Buchung.
  zoll(b, e, x, z) { if (b.darf('zoll', 0.25)) { const f = b.effekte; f.zahl(x, 1.5, z, `+${e.summe}`, '#ffd84a', 0.5); f.splitter.wirf(x, 1.35, z + 0.42, '#ffd24a', [0, 1.1, 0.25], 0.085, 0.35, 0.6); f.licht.neu(x, 0.5, z + 0.5, '#ffe8a0', { l: 0.12, r: 0.3 }); } return true; },
  wachhieb(b, e, x, z) { if (b.darf('wachhieb', 0.08)) { const f = b.effekte; strich(f, [x - 0.26, 0.75, z - 0.05], [x + 0.2, 0.3, z + 0.08], '#e8f0ff', { n: 5, l: 0.12, r: 0.09 }); stuecke(f, x, 0.5, z, ['#dce8ff', '#9ab0d0'], 2, { gross: 0.03, l: 0.35 }); } return true; },
  einschlag(b, e, x, z) {
    const f = b.effekte; let art = 'kanone', weg = null; for (const [s] of b.schuesse) if (s.zx === e.x && s.zy === e.y) { art = s.art; weg = (s.konto ?? s.turm)?.weg ?? null; }
    if (art === 'seuchenmoerser') { stuecke(f, x, 0.15, z, ['#d8ffc0', '#e8f8e0', '#8ae03a'], 7, { gross: 0.06, schlank: 1.4, v: 1.7, hoch: 1.8 }); b.bodenbild.neu('schwaden', x, z, e.r, '#b8f05a', '#3a6a1a', 1.1); b.bodenbild.neu('saum', x, z, e.r, '#c8ff7a', '#5a9a2a', 0.45, { a: 0.7, y: 0.06 }); f.licht.neu(x, 0.3, z, '#c8ff6a', { l: 0.16, r: 1 }); return true; }
    const glut = weg === 1; b.bodenbild.neu('risse', x, z, e.r, glut ? '#ffb060' : '#c8b090', '#2c2118', 0.7); stuecke(f, x, 0.1, z, ['#6a5c48', '#8a7658', '#4a3e30'], 6, { gross: 0.065, v: 1.9, hoch: 2.4 }); f.licht.neu(x, 0.3, z, '#ffc46a', { l: 0.13, r: 0.9 }); f.funken(x, 0.15, z, '#ff8a2e', glut ? 9 : 5, 2.4, 0.1, 0.22); f.staubwolke(x, 0.1, z, '#6e604c', 7, 0.32, 1.5); return true;
  },
  wolke(b, e, x, z) {
    if (!['frost', 'gift', 'saeure', 'himmel', 'polarsturm'].includes(e.art)) return false; if (!b.darf('wolke', 0.05)) return true; const f = b.effekte;
    if (e.art === 'himmel') { const h = 1.2; f.licht.neu(x, h, z, '#ffe8b0', { l: 0.14, r: 0.7 }); for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 + streu(x, z, 1), r = Math.min(0.9, e.r); strich(f, [x, h, z], [x + Math.cos(a) * r, h + (i % 2 ? 0.16 : -0.1), z + Math.sin(a) * r], i % 2 ? '#ffb04a' : '#ff7a2e', { n: 4, l: 0.24, r: 0.12 }); } return true; }
    if (e.art === 'frost' || e.art === 'polarsturm') { b.bodenbild.neu('wind', x, z, e.r, '#eafaff', '#6ab8e8', 0.65, { a: 0.9 }); b.bodenbild.neu('reif', x, z, e.r * 0.8, '#e8faff', '#7ac8f0', 0.75, { a: 0.7, y: 0.05 }); if (e.art === 'polarsturm') stuecke(f, x, 0.4, z, ['#d4f6ff', '#8fdcff', '#b8a8ff'], 5, { gross: 0.065, schlank: 1.6, l: 0.55 }); return true; }
    if (e.art === 'gift') { b.bodenbild.neu('schwaden', x, z, e.r, '#b8f05a', '#3f7a1c', 0.8); stuecke(f, x, 0.3, z, ['#9dff3a', '#5fae22'], 4, { gross: 0.05, l: 0.5 }); return true; }
    b.bodenbild.neu('risse', x, z, e.r, '#c88aff', '#2a1238', 0.6, { a: 0.85 }); return true;
  },
  stampf(b, e, x, z) {
    const f = b.effekte; if (e.art === 'grabesglocke') { const d = turmBei(b, e.x, e.y)?.m.modell.schallart; b.bodenbild.neu('schall', x, z, e.r, '#f0d8ff', '#3c1f58', d === 'weit' ? 0.95 : 0.7); if (d === 'gesang') b.bodenbild.neu('schall', x, z, e.r * 0.72, '#ffe2a8', '#5a3a78', 0.8, { a: 0.75, y: 0.06 }); f.licht.neu(x, 0.45, z, '#e8c0ff', { l: 0.12, r: 0.9 }); return true; }
    if (e.art === 'donner') { b.bodenbild.neu('risse', x, z, e.r, '#e0c8a0', '#33261a', 0.7); if (e.weg === 1) b.bodenbild.neu('abdruck', x, z, Math.min(0.95, e.r), '#ffd890', '#2a1e14', 0.6, { y: 0.065 }); for (let i = 0, n = Math.ceil(10 * f.zierde); i < n; i++) { const a = i / n * PI * 2; f.staub.neu(x + Math.cos(a) * 0.5, 0.08, z + Math.sin(a) * 0.5, i % 2 ? '#a89470' : '#c8b490', { v: [Math.cos(a) * 1.9, 0.12, Math.sin(a) * 1.9], l: 0.5, r: 0.22, wachs: 0.35, a: 0.38 }); } return true; }
    return false;
  },
  blitz(b, e) { if (e.art !== 'polarsturm' && e.art !== 'blitz') return false; if (!b.darf('blitz', 0.04)) return true; const p = e.punkte.map((q) => [b.wx(q.x), q.hoch ? 1 : q.flug ? 1.2 : 0.5, b.wz(q.y)]), t = turmBei(b, e.punkte[0].x, e.punkte[0].y), f = b.effekte; if (t) p[0] = b.muendung(t.t); // der Bogen beginnt am Pol, jedes Folgeziel stammt aus dem Ereignis
    f.blitz(p, e.farbe); for (const [i, q] of p.entries()) if (i) f.licht.neu(...q, i === 1 ? '#ffffff' : e.farbe, { l: 0.12, r: i === 1 ? 0.5 : 0.3 }); return true; },
};
/** Zeigt ein Ereignis. Liefert false, wenn die Familie hier kein eigenes Bild hat. */
export const turmwirkung = (b, art, e, x, z) => EREIGNIS[art]?.(b, e, x, z) ?? false;

/** Dauerzeichen: nur solange der Zustand im Spiel besteht. */
/** Streift ein Gegner eine Barrikade, knarrt ihr Querbalken und ein kurzer Span springt ab. Reines Bild: Die Barrikade schießt nicht und hält niemanden auf. */
function barrikaden(b, spiel, zeit) {
  const k = b.knarrt ??= { nr: 0, ruhe: new WeakMap(), bald: 0, balken: Array.from({ length: 3 }, () => { const m = b.modelle.netz(b.modelle.hole('knarrbalken', () => verbinde([teil(rohr(0.063, 0.073, 1.02, 8), 'rinde', '#9a6a40', [0, 0, 0], { r: [0, 0, PI / 2] }), ...[-0.5, 0.5].map((x) => teil(rohr(0.06, 0.06, 0.02, 8), 'glatt', '#dcb27c', [x * 1.03, 0, 0], { r: [0, 0, PI / 2] }))], 0.9))); m.visible = false; b.szene.add(m); return { m, bis: 0 }; }) };
  for (const q of k.balken) { const l = q.bis - zeit; q.m.visible = l > 0 && l < 1; if (q.m.visible && !b.ruhig) { q.m.position.y = 0.455 + Math.sin(zeit * 46) * 0.012 * l * 3; q.m.rotation.x = Math.sin(zeit * 38) * 0.12 * l * 3; } }
  if (Math.abs(zeit - k.bald) < 0.3 || !spiel.gegner.aktiv.length) return; // höchstens gut drei Mal je Sekunde, damit Gedränge und Zeitraffer nichts anhäufen
  const T = spiel.tuerme; for (let i = 0; i < Math.min(12, T.length); i++) {
    const t = T[k.nr = (k.nr + 1) % T.length]; if (t.art !== 'barrikade' || Math.abs(zeit - (k.ruhe.get(t) ?? -9)) < 2.5) continue;
    for (const g of spiel.gegner.aktiv) { if (g.weg || g.daten.flug) continue; const dx = g.x - t.x, dy = g.y - t.y, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.min(ax, ay) > 0.55 || Math.max(ax, ay) > 0.72 + g.daten.gross) continue;
      const x = b.wx(t.x), z = b.wz(t.y), q = k.balken.reduce((a, c) => (c.bis < a.bis ? c : a)), sx = ax > ay ? Math.sign(dx) : 0, sz = sx ? 0 : Math.sign(dy); k.ruhe.set(t, zeit); k.bald = zeit; q.bis = zeit + 0.32; q.m.position.set(x, 0.455, z); q.m.rotation.set(0, 0, 0);
      stuecke(b.effekte, x + sx * 0.46, 0.46, z + sz * 0.3, ['#ecd0a0', '#a8743e'], 2, { gross: 0.045, schlank: 3, v: 0.7, hoch: 1.1, l: 0.45, winkel: Math.atan2(sz, sx), faecher: 1.2 }); return; }
  }
}

export function turmzustaende(b, spiel, zeit) { barrikaden(b, spiel, zeit);
  const m = b.stumme ??= new WeakMap(); let n = 0;
  for (const g of spiel.gegner.aktiv) { if (g.weg) continue; const an = g.stummBis > spiel.zeit; if (an && m.get(g) !== g.nr && n < 3) { n++; m.set(g, g.nr); b.bodenbild.neu('siegel', b.wx(g.x), b.wz(g.y), 0.55, '#d8a0ff', '#3a2260', 0.75, { a: 0.8 }); } else if (!an && m.get(g) === g.nr) m.delete(g); }
  for (const z of spiel.zonen) if (z.pfuetze) { const x = b.wx(z.x), y = b.wz(z.y), k = Math.min(1, z.rest * 2); b.bodenbild.setze('schwaden', x, y, z.r, '#a8e84a', '#33601a', 0.24 + Math.sin(zeit * 0.9 + z.x) * 0.1, k * 0.75); b.bodenbild.setze('saum', x, y, z.r, '#8ae04a', '#3a6a1a', 0.3, k * 0.5, 0.058, zeit * 0.12); }
}
