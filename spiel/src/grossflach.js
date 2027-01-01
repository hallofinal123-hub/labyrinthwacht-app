// Großmächte in der flachen Ansicht ohne 3D: dieselbe Vorschau und Wirkung, nur als Linien, Kreise und Zeichen.
import { ortVon, stelleAuf } from './laternenbahn.js';
const strecke = (bahn, punkte, farbe, breit) => { for (let i = 1; i < punkte.length; i++) bahn({ x: punkte[i - 1].x, y: punkte[i - 1].y, zx: punkte[i].x, zy: punkte[i].y, breit, farbe }); };
const guss = (o, w, f) => ({ x: o.x, y: o.y, zx: o.x + Math.cos(w) * f.gussLang, zy: o.y + Math.sin(w) * f.gussLang, breit: f.gussBreit / 2, farbe: f.farbe });
export function grossmarken(g, K, spiel, z, kreis, bahn) {
  if (z?.p) { const farbe = z.ok ? z.farbe : '#ff8a78'; if (z.bahn) strecke(bahn, stelleAuf(z.bahn.punkte, z.lang), farbe, 0.3); else if (z.r) kreis(z.x, z.y, z.r, farbe); if (z.winkel !== undefined) bahn(guss(z.von, z.winkel, z.f)); for (const q of z.ziele) kreis(q.x, q.y, q.daten.leben ? 0.6 : 0.4, '#ffffff'); }
  const a = spiel.gross?.an; if (!a) return; const f = spiel.gross.werte(a.id), marke = (x, y, r, text) => { kreis(x, y, r, f.farbe); g.fillStyle = f.farbe; g.font = '700 20px system-ui'; g.textAlign = 'center'; g.fillText(text, x * K, y * K + 7); };
  if (a.id === 'ritt') for (let i = 0; i < 7; i++) { const s = a.s + (a.kehrt ? i : -i) * 0.45; if (s >= 0 && s <= (a.kehrt ? a.ab : a.lang)) { const o = ortVon(a.bahn, s); kreis(o.x, o.y, 0.26, i ? f.farbe : '#ffca6a'); } }
  else { kreis(a.x, a.y, f.radius, f.farbe); const o = a.sturz ?? a; marke(o.x, o.y, 0.7, f.kurz); }
}
