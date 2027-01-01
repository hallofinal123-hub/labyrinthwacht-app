// Grundformen der einfachen Ansicht: Ellipse, Vieleck, runder Kasten, auf Wunsch mit dunklem Rand.
export const TAU = Math.PI * 2, TINTE = '#10222b';
const strich = (g, o) => { if (o) { g.lineWidth = o; g.lineJoin = 'round'; g.strokeStyle = TINTE; g.stroke(); } };
export const oval = (g, x, y, rx, ry, f, o) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = f; g.fill(); strich(g, o); };
export const eck = (g, p, f, o) => { g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.closePath(); g.fillStyle = f; g.fill(); strich(g, o); };
export const kasten = (g, x, y, b, h, r, f, o) => { g.beginPath(); g.roundRect(x, y, b, h, r); g.fillStyle = f; g.fill(); strich(g, o); };
