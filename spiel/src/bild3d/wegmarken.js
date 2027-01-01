// Marken auf einzelnen Wegfeldern: was ein Bau erreicht, was Fels verdeckt und welche Strecke gedeckt ist.
// Jede Art hat eine eigene Form, damit sie auch ohne Farbe zu unterscheiden ist.
import { Flecken } from './effekte.js';
import { textur } from './texturen.js';

function bild(male) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; male(g); return textur(c); }
const rand = (g, farbe, b) => { g.strokeStyle = farbe; g.lineWidth = b; };
const ART = {
  frei: (g) => { g.beginPath(); g.arc(32, 32, 17, 0, 7); g.fillStyle = '#d8ffe0d8'; g.fill(); rand(g, '#0f2a16', 4); g.stroke(); },
  plus: (g) => { g.beginPath(); g.arc(32, 32, 23, 0, 7); g.fillStyle = '#ffe27ae6'; g.fill(); rand(g, '#3a2405', 4); g.stroke(); rand(g, '#3a2405', 6); g.beginPath(); g.moveTo(21, 38); g.lineTo(32, 25); g.lineTo(43, 38); g.stroke(); },
  fels: (g) => { g.fillStyle = '#ff5a4666'; g.fillRect(9, 9, 46, 46); g.save(); g.beginPath(); g.rect(9, 9, 46, 46); g.clip(); rand(g, '#1a0c0c', 9); for (let i = -40; i < 70; i += 18) { g.beginPath(); g.moveTo(i, 60); g.lineTo(i + 56, 4); g.stroke(); } rand(g, '#ff7a62', 5); for (let i = -40; i < 70; i += 18) { g.beginPath(); g.moveTo(i, 60); g.lineTo(i + 56, 4); g.stroke(); } g.restore(); rand(g, '#ff7a62', 4); g.strokeRect(9, 9, 46, 46); },
  hang: (g) => { rand(g, '#1a1c22', 9); g.beginPath(); g.arc(32, 32, 16, 0, 7); g.stroke(); rand(g, '#b8c4d4', 4); g.stroke(); },
  leer: (g) => { for (const [f, b] of [['#1a0c0c', 13], ['#ff7a62', 6]]) { rand(g, f, b); g.beginPath(); g.moveTo(19, 19); g.lineTo(45, 45); g.moveTo(45, 19); g.lineTo(19, 45); g.stroke(); } },
};
/** Abdeckung: ein Turm, zwei, drei und mehr als volle Scheiben mit Punkten. */
const zaehler = (n) => (g) => { g.beginPath(); g.arc(32, 32, 22, 0, 7); g.fillStyle = ['', '#8ac8ffd8', '#8affb0d8', '#ffe27ae6'][n]; g.fill(); rand(g, '#10161e', 4); g.stroke(); g.fillStyle = '#10161e'; for (const [x, y] of [[[32, 32]], [[24, 32], [40, 32]], [[32, 23], [23, 39], [41, 39]]][n - 1]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } };
/** Kleine Höhenzahl auf Anhöhen und in Senken, nur beim Bauen. */
const zahl = (t, f) => (g) => { g.font = '700 34px Barlow, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; rand(g, '#10161ec0', 7); g.strokeText(t, 32, 34); g.fillStyle = f; g.fillText(t, 32, 34); };
Object.assign(ART, { hoch: zahl('+1', '#ffe9a8'), tief: zahl('−1', '#a8d4ff'), n1: zaehler(1), n2: zaehler(2), n3: zaehler(3) });

export class Wegmarken {
  constructor(szene) { this.szene = szene; this.da = {}; }
  /** `punkte`: [{ x, y, art }] in Feldkoordinaten. Neu gefüllt wird nur, wenn sich die Liste ändert. */
  zeige(punkte, b, h) {
    if (punkte === this.alt) return; this.alt = punkte; const s = {}; for (const p of punkte ?? []) (s[p.art] ??= []).push(p);
    for (const k in ART) { const l = s[k]; if (!l && !this.da[k]) continue; const f = this.da[k] ??= this.lege(k); for (const p of l ?? []) { const g = p.gross ?? 0.82; f.setze(p.x - b / 2, p.gross ? 0.07 : 0.075, p.y - h / 2, g, g); } f.m.visible = !!l; f.fertig(); }
  }
  lege(k) { const f = new Flecken(this.szene, bild(ART[k]), { ebene: 3, max: 420 }); f.m.material.toneMapped = false; f.m.material.fog = false; return f; }
}
