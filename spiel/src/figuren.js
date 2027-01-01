// Zeichnungen aller Türme und Gegner. Einheit: 64 Punkte je Kachel, Mitte bei (0, 0).
import { einfach } from './zeichen.js';
import { TAU, TINTE, eck, kasten, oval } from './formen.js';
import { FIGUR2 } from './figuren2.js';
export { eck, kasten, oval };

const bilder = new Map();
const zeichenbild = (name) => { if (!bilder.has(name)) { const b = new Image(); b.src = `data:image/svg+xml;utf8,${encodeURIComponent(einfach(name, '#10222b').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" '))}`; bilder.set(name, b); } return bilder.get(name); };

/** Jeder Turm steht auf einem Mauerblock, damit das Labyrinth als Mauer lesbar bleibt. */
export function turm(g, art, stufe, winkel, rueck, zeit, marke = null, spez = null) {
  if (stufe > 5) { const f = spez ? '#5ff0ff' : '#ff8a3a'; for (const [x, y] of [[-29, -29], [29, -29], [-29, 24], [29, 24]]) if (spez) oval(g, x, y, 7, 7, f, 2.5); else eck(g, [[x - 6, y], [x, y - 12], [x + 6, y], [x, y + 9]], f, 2.5); }
  if (art === 'falle') { kasten(g, -24, -20, 48, 40, 6, '#5a5048', 3); for (const x of [-13, 0, 13]) for (const y of [-7, 8]) eck(g, [[x - 5, y + 4], [x, y - 9], [x + 5, y + 4]], '#e8e2d4', 1.5); return; }
  kasten(g, -29, -22, 58, 52, 6, '#4c6570', 3);
  kasten(g, -29, -28, 58, 46, 6, '#9fb6bf', 3);
  g.fillStyle = '#eaf7fb'; g.beginPath(); g.roundRect(-26, -26, 52, 9, 4); g.fill();
  if (art === 'barrikade') {
    for (const x of [-16, 0, 16]) eck(g, [[x - 7, 14], [x - 7, -12], [x, -23], [x + 7, -12], [x + 7, 14]], '#b9793f', 2.5);
    kasten(g, -25, -4, 50, 7, 2, '#8a5529', 2.5); return;
  }
  const metall = ['#d6dde0', '#ffd24a', '#ff8d5c', '#c77dff', '#6fd8ff', '#ffffff'][Math.min(stufe, 5)];
  if (art === 'pfeil') {
    kasten(g, -17, -20, 34, 32, 5, '#b9793f', 2.5); kasten(g, -20, -26, 40, 12, 3, '#c8463a', 2.5);
    g.save(); g.translate(0, -20); g.rotate(winkel);
    g.beginPath(); g.arc(0, 0, 17, -1.25, 1.25); g.lineWidth = 7; g.strokeStyle = TINTE; g.stroke(); g.lineWidth = 3.5; g.strokeStyle = metall; g.stroke();
    const s = -8 + rueck * 12; g.beginPath(); g.moveTo(5, -16); g.lineTo(s, 0); g.lineTo(5, 16); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.stroke();
    g.beginPath(); g.moveTo(s, 0); g.lineTo(21, 0); g.lineWidth = 3; g.strokeStyle = TINTE; g.stroke(); g.restore();
  }
  if (art === 'kanone') {
    oval(g, 0, -4, 21, 17, metall, 2.5); g.save(); g.translate(0, -9); g.rotate(winkel);
    kasten(g, -14 - rueck * 7, -11, 38, 22, 8, '#27404b', 2.5); kasten(g, 19 - rueck * 7, -13, 8, 26, 3, '#3d5b68', 2.5); oval(g, -5 - rueck * 7, -4, 7, 3, '#ffffff44'); g.restore();
  }
  if (art === 'frost') {
    kasten(g, -16, -4, 32, 14, 4, metall, 2.5); const h = Math.sin(zeit * 2.4) * 2 - rueck * 4;
    eck(g, [[-9, 0], [-17, -14], [-8, -25], [-2, 0]], '#4fc4ee', 2.5); eck(g, [[9, 0], [17, -12], [9, -23], [2, 0]], '#4fc4ee', 2.5);
    eck(g, [[-9, 0], [-10, -26 + h], [0, -45 + h], [10, -26 + h], [9, 0]], '#c9f3ff', 2.5); eck(g, [[-3, -3], [-4, -25 + h], [0, -39 + h]], '#fff');
  }
  const neu = { gift: '#7be23a', saeure: '#a044f5', wacht: '#25d6a4', blitz: '#6a66ff', donner: '#ee3d50', banner: '#fff0b8' }[art];
  if (neu) { oval(g, 0, -8, 17, 17, metall, 2.5); oval(g, 0, -8, 11, 11, neu, 2.5); }
  // Meisterwege und Heldenbauten tragen ihr eigenes Zeichen, damit man sie auch ohne 3D erkennt.
  if (marke) { oval(g, 0, -10, 19, 19, '#10222b'); oval(g, 0, -10, 16, 16, marke.farbe); const b = zeichenbild(marke.zeichen); if (b.complete && b.naturalWidth) g.drawImage(b, -13, -23, 26, 26); }
  if (stufe > 5) { const f = spez ? '#5ff0ff' : '#ff8a3a', n = stufe - 5; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 18; eck(g, [[x - 9, 22], [x, 12], [x + 9, 22], [x, 32]], f, 2.5); } return; }
  for (let i = 0; i < stufe; i++) { const x = (i - (stufe - 1) / 2) * 11; eck(g, [[x - 6, 22], [x, 16], [x + 6, 22], [x, 28]], '#ffd24a', 2); }
}

const FIGUR = {
  ghul(g, w) {
    kasten(g, -8, 4 + w * 2, 6, 11, 3, '#6f8f5a', 2); kasten(g, 3, 4 - w * 2, 6, 11, 3, '#6f8f5a', 2);
    eck(g, [[-12, 8], [-11, -8], [11, -8], [12, 8], [6, 4], [0, 10], [-6, 4]], '#6b3f5c', 2.5);
    g.save(); g.rotate(-0.25 + w * 0.08); kasten(g, 6, -7, 19, 5, 2.5, '#a9c98a', 2); g.restore();
    oval(g, 1, -16, 12, 11, '#a9c98a', 2.5); oval(g, 6, -17, 3.5, 4, '#ffe45c'); oval(g, -3, -17, 3.5, 4, '#ffe45c'); kasten(g, -3, -10, 10, 3, 1, TINTE);
  },
  ratte(g, w) {
    g.beginPath(); g.moveTo(-12, 3); g.quadraticCurveTo(-24, -4 + w * 5, -27, 6); g.lineWidth = 3.5; g.strokeStyle = '#e59a9a'; g.stroke();
    oval(g, -2, 2, 13, 8, '#a57a5e', 2.5); oval(g, 6, -6, 5, 5, '#e59a9a', 2); oval(g, 11, 1, 8, 6.5, '#b98d70', 2.5); oval(g, 19, 2, 2.5, 2.5, '#e59a9a'); oval(g, 13, -1, 1.8, 1.8, TINTE);
  },
  luchs(g, w) {
    for (const [x, q] of [[-12, 1], [-6, -1], [7, -1], [12, 1]]) kasten(g, x - 2.5 + w * q * 4, 3, 5, 12, 2, '#c77a26', 2);
    oval(g, -2, -2, 18, 8.5, '#f0a03c', 2.5); for (const x of [-10, -3, 4]) oval(g, x, -4, 2, 2.6, '#8a4a12');
    oval(g, -20, -5, 4, 4, '#fff3dc', 2); eck(g, [[9, -13], [9, -27], [16, -16]], '#f0a03c', 2.5); eck(g, [[18, -14], [22, -25], [24, -11]], '#f0a03c', 2.5); oval(g, 17, -9, 9.5, 8, '#f7b65e', 2.5); oval(g, 23, -6, 4, 3, '#fff3dc'); oval(g, 18, -11, 1.8, 2.2, TINTE);
  },
  ritter(g, w) {
    kasten(g, -11, 5 + w * 2, 9, 12, 2, '#445a75', 2.5); kasten(g, 3, 5 - w * 2, 9, 12, 2, '#445a75', 2.5);
    kasten(g, -15, -11, 30, 22, 6, '#8ea5c4', 2.5); kasten(g, -10, -30, 21, 21, 6, '#b7c8df', 2.5); kasten(g, -4, -23, 15, 5, 1, TINTE); eck(g, [[-2, -30], [-15, -41 + w], [-4, -36], [4, -30]], '#e0453a', 2);
    eck(g, [[7, -12], [27, -12], [27, 4], [17, 14], [7, 4]], '#3d6fc2', 2.5); eck(g, [[15, -9], [19, -9], [19, 8], [15, 8]], '#ffd24a');
  },
  kraehe(g, w) {
    const f = w * 15;
    eck(g, [[-12, 0], [-29, -5], [-26, 3], [-30, 9], [-12, 5]], '#3a3350', 2.5); eck(g, [[4, -3], [-6, -24 - f], [-21, -24 - f], [-12, -2]], '#57507a', 2.5);
    oval(g, 0, 1, 15, 8.5, '#463f63', 2.5); eck(g, [[2, 2], [-8, 16 + f * 0.6], [-20, 14 + f * 0.6], [-10, 3]], '#57507a', 2.5); oval(g, 14, -5, 8, 7, '#463f63', 2.5); eck(g, [[20, -8], [32, -3], [20, -1]], '#ffb02e', 2); oval(g, 16, -6, 2.4, 2.4, '#ff5d4a');
  },
  riese(g, w) {
    kasten(g, -20, 9 + w * 2, 16, 19, 4, '#4a86a8', 3); kasten(g, 5, 9 - w * 2, 16, 19, 4, '#4a86a8', 3); oval(g, -29, 0 + w * 4, 9, 19, '#6db3d6', 3);
    eck(g, [[-30, -20], [-17, -30], [18, -30], [31, -18], [23, 16], [-22, 16]], '#6db3d6', 3); eck(g, [[-26, -20], [-24, -38], [-12, -28]], '#dff8ff', 2.5); eck(g, [[14, -29], [28, -40], [28, -20]], '#dff8ff', 2.5);
    oval(g, 30, 0 - w * 4, 9, 19, '#6db3d6', 3); oval(g, 4, -34, 15, 14, '#8ccbe8', 3); eck(g, [[-8, -28], [16, -28], [12, -14], [4, -6], [-3, -14]], '#f3fcff', 2.5); oval(g, 0, -37, 2.8, 2.8, '#ffe45c'); oval(g, 10, -37, 2.8, 2.8, '#ffe45c'); eck(g, [[-9, -44], [-6, -56], [0, -47], [5, -59], [10, -47], [17, -54], [17, -43]], '#dff8ff', 2.5);
  },
};

export function gegner(g, e, zeit) {
  const r = e.daten.gross * 64, seite = Math.cos(e.winkel) < -0.3 ? -1 : 1, hoch = e.daten.flug ? -20 : 0;
  oval(g, 0, r * 0.7, r * 0.9, r * 0.35, '#07202855');
  if (e.liegt > 0) g.globalAlpha = 0.35; if (e.daten.unsichtbar) g.globalAlpha = 0.4;
  g.translate(0, hoch); g.save(); g.scale(seite, 1);
  (FIGUR[e.art] ?? FIGUR2[e.art])(g, Math.sin(zeit * (3 + e.daten.tempo * 5 * e.bremse) + e.phase), e); g.restore();
  if (e.bremszeit > 0) for (let i = 0; i < 3; i++) { const a = zeit * 2 + i * 2.1, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.6; eck(g, [[x, y - 5], [x + 3, y], [x, y + 5], [x - 3, y]], '#e2faff', 1.2); }
  if (e.treffer > 0) oval(g, 0, -5, r * 0.8, r * 0.8, '#ffffff77');
  if (e.lp < e.maxLp) { const b = Math.max(26, r * 2), y = -r - (e.daten.leben ? (e.art === 'lindwurm' ? 26 : 38) : 22), v = Math.max(0, e.lp / e.maxLp); kasten(g, -b / 2 - 1.5, y - 1.5, b + 3, 8, 2, TINTE); kasten(g, -b / 2, y, Math.max(1, b * v), 5, 1, v > 0.4 ? '#7ee06a' : '#ff6b57'); }
}
