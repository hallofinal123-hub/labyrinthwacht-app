// Alle Oberflächen werden beim Start gemalt, es gibt keine Bilddateien.
import { CanvasTexture, SRGBColorSpace, RepeatWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter } from '../../lib/three.min.js';

let saat = 7;
export const zufall = (a = 0, b = 1) => { saat = saat * 16807 % 2147483647; return a + (saat / 2147483647) * (b - a); };
const wahl = (liste) => liste[Math.floor(zufall(0, liste.length))];
const leinwand = (b, h = b, opt) => { const c = document.createElement('canvas'); c.width = b; c.height = h; return [c, c.getContext('2d', opt)]; };
/** Für kleine Bilder, die mitten im Spiel neu gemalt und gleich hochgeladen werden: Sie bleiben im Arbeitsspeicher. Lägen sie auf der Grafikkarte, müsste das Bild beim Hochladen auf sie warten. */
const OFT = { willReadFrequently: true };
const grau = (v, a = 1) => `rgba(${v},${v},${v},${a})`;

export function textur(c, kachelt) {
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
  if (kachelt) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Pinselstriche, die am Rand nahtlos weiterlaufen. */
function striche(g, k, n, farben, laenge, dicke, winkel, alpha = 0.5) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = zufall(0, k), y = zufall(0, k), a = winkel + zufall(-0.5, 0.5), l = laenge * zufall(0.5, 1.4);
    g.strokeStyle = wahl(farben); g.lineWidth = dicke * zufall(0.5, 1.4); g.globalAlpha = alpha * zufall(0.5, 1);
    const cx = Math.cos(a) * l, cy = Math.sin(a) * l;
    for (const ox of [0, x + l > k ? -k : x < l ? k : 0]) for (const oy of [0, y + l > k ? -k : y < l ? k : 0]) {
      g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + cx * 0.5 + l * 0.15, y + oy + cy * 0.5, x + ox + cx, y + oy + cy); g.stroke();
    }
  }
  g.globalAlpha = 1;
}

function flecken(g, k, n, farben, r, alpha) {
  for (let i = 0; i < n; i++) {
    const x = zufall(0, k), y = zufall(0, k), q = r * zufall(0.5, 1.5), f = wahl(farben);
    for (const ox of [-k, 0, k]) for (const oy of [-k, 0, k]) {
      if (x + ox + q < 0 || x + ox - q > k || y + oy + q < 0 || y + oy - q > k) continue;
      const v = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, q); v.addColorStop(0, f); v.addColorStop(1, `${f}00`);
      g.globalAlpha = alpha; g.fillStyle = v; g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
  g.globalAlpha = 1;
}

/** Boden der untersten Kontrast-Ebene: gedämpft und ruhig, damit Türme und Figuren hervortreten. */
export function boden(farben) {
  const k = 512, [gc, g] = leinwand(k), [fc, f] = leinwand(k), [pc, p] = leinwand(k);
  const { gras, fels, pflaster } = farben;
  g.fillStyle = gras[0]; g.fillRect(0, 0, k, k);
  flecken(g, k, 34, gras[1], 90, 0.6); striche(g, k, 620, gras[2], 20, 5, -1.5, 0.34);
  for (let i = 0; i < 60; i++) { const x = zufall(20, k - 20), y = zufall(20, k - 20), r = zufall(2, 5); g.globalAlpha = 0.4; g.fillStyle = '#00000066'; g.beginPath(); g.ellipse(x + 1, y + 2, r * 1.3, r, 0, 0, 7); g.fill(); g.fillStyle = fels[1][1]; g.beginPath(); g.ellipse(x, y, r * 1.2, r * 0.85, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
  p.fillStyle = pflaster[0]; p.fillRect(0, 0, k, k);
  const n = 8, q = k / n;
  for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) {
    const x = i * q + (r % 2) * q / 2, y = r * q, b = q - zufall(5, 9), h = q - zufall(5, 9), t = wahl(pflaster[1]);
    for (const ox of [0, -k]) { p.fillStyle = t; p.beginPath(); p.roundRect(x + ox + 3, y + 3, b, h, 15); p.fill(); p.fillStyle = '#fff6df33'; p.beginPath(); p.roundRect(x + ox + 7, y + 6, b - 12, h * 0.4, 10); p.fill(); }
  }
  striche(p, k, 150, ['#00000055', '#ffffff66'], 12, 2, 0.6, 0.3);
  f.fillStyle = fels[0]; f.fillRect(0, 0, k, k);
  flecken(f, k, 40, fels[1], 90, 0.55); striche(f, k, 170, fels[1], 70, 6, 1.45, 0.3);
  return { gras: textur(gc, true), fels: textur(fc, true), pflaster: textur(pc, true) };
}

/** Karte des Gegnerwegs. Die Mitte ist weiß, zum Rand fällt sie ab, daraus macht der Boden Pflaster und Randsteine. */
export class Wegkarte {
  constructor(breite, hoehe) { this.s = 48; [this.c, this.g] = leinwand(breite * this.s, hoehe * this.s); this.textur = new CanvasTexture(this.c); this.textur.anisotropy = 8; }
  zeichne(linien) {
    const { g, c, s } = this; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i <= 12; i++) { g.strokeStyle = grau(Math.round(i / 12 * 255)); g.lineWidth = s * (1.06 - i * 0.05); g.beginPath(); for (const punkte of linien) punkte.forEach(([x, y], k) => g[k ? 'lineTo' : 'moveTo'](x * s, y * s)); g.stroke(); }
    this.textur.needsUpdate = true;
  }
}

/** Wie nah ein Wegstück am Ziel (Rot) oder an einem der Tore (Grün, Blau) liegt, gemessen entlang des Wegs. Ein Umweg neben dem Feuer bleibt dunkel. */
export class Lichtkarte {
  constructor(breite, hoehe, rand) { this.s = 14; this.rand = rand; [this.c, this.g] = leinwand(breite * this.s, hoehe * this.s, OFT); const { width: w, height: h } = this.c;
    // Als Zahlenfeld statt als Zeichenfläche: Hochgeladen wird die Karte bei jedem Wellenende, das Umwandeln einer Zeichenfläche dauert dabei ein Vielfaches.
    const t = this.textur = new DataTexture(new Uint8Array(w * h * 4), w, h); t.flipY = true; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; }
  gemalt() { const { c, g, textur: t } = this; t.image.data.set(g.getImageData(0, 0, c.width, c.height).data); t.needsUpdate = true; }
  /** rettung: Punkte vom letzten Treffer bis zum Ziel. Nur nötig, wenn sie neben dem Hauptweg liegen. */
  zeichne(weg, neben, rettung = null) {
    const { g, c, s, rand } = this, reichweite = 8, ort = ([x, y]) => [(x + rand + 0.5) * s, (y + rand + 0.5) * s]; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighten'; g.lineCap = g.lineJoin = 'round';
    const lege = (punkte, farbe) => { let weit = 0; for (let i = 0; i + 1 < punkte.length && weit < reichweite; i++) { const [ax, ay] = ort(punkte[i]), [bx, by] = ort(punkte[i + 1]), l = Math.hypot(bx - ax, by - ay) / s, n = Math.max(1, Math.ceil(l * 4)); for (let k = 0; k < n; k++) { const h = 1 - (weit + l * (k + 0.5) / n) / reichweite; if (h <= 0) break; for (let q = 1; q <= 5; q++) { g.strokeStyle = farbe(Math.round(255 * h * q / 5)); g.lineWidth = s * (1.75 - q * 0.2); g.beginPath(); g.moveTo(ax + (bx - ax) * k / n, ay + (by - ay) * k / n); g.lineTo(ax + (bx - ax) * (k + 1) / n, ay + (by - ay) * (k + 1) / n); g.stroke(); } } weit += l; } };
    if (Array.isArray(weg[0]?.[0])) { for (const w of weg) lege(w.slice(-10).reverse(), (h) => `rgb(${h},0,0)`); weg.forEach((w, i) => lege(w.slice(0, 10), i ? (h) => `rgb(0,0,${h})` : (h) => `rgb(0,${h},0)`)); if (rettung) lege([...rettung].reverse(), (h) => `rgb(${h},0,0)`); this.gemalt(); return; } // mehrere Fronten
    lege(rettung ? [...rettung].reverse() : weg.slice(-10).reverse(), (h) => `rgb(${h},0,0)`); lege(weg.slice(0, 10), (h) => `rgb(0,${h},0)`); if (neben) lege(neben.slice(0, 10), (h) => `rgb(0,0,${h})`); this.gemalt();
  }
}

/** Schatten und Glut rund um alles, was fest in der Landschaft steht. Rot = dunkel, Grün = leuchtet. Deckt 40 x 40 Felder ab. */
export class Grundkarte {
  /** `seite`: Kantenlänge des Bodens in Kacheln, den die Karte abdeckt. */
  constructor(seite = 40) { this.seite = seite; [this.c, this.g] = leinwand(768); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, 768, 768); this.g.globalCompositeOperation = 'lighter'; this.textur = new CanvasTexture(this.c); }
  fleck(x, z, r, farbe, kern = 0) { const s = 768 / this.seite, a = (x + this.seite / 2) * s, b = (z + this.seite / 2) * s, v = this.g.createRadialGradient(a, b, r * kern * s, a, b, r * s); v.addColorStop(0, farbe); v.addColorStop(1, '#000'); this.g.fillStyle = v; this.g.beginPath(); this.g.arc(a, b, r * s, 0, 7); this.g.fill(); }
}

/** Weicher runder Fleck: Kontaktschatten, Lichthof, Frost. */
export function weich() { const [c, g] = leinwand(64), v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, '#fff'); v.addColorStop(0.35, '#ffffffa0'); v.addColorStop(1, '#ffffff00'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); return textur(c); }
export function streifen() { const [c, g] = leinwand(64, 32), v = g.createLinearGradient(0, 0, 64, 0); v.addColorStop(0, '#ffffff00'); v.addColorStop(1, '#fff'); g.fillStyle = v; for (const [y, x] of [[4, 0], [15, 14], [26, 4]]) g.fillRect(x, y, 64 - x, 3); return textur(c); }
export function schraffur() { const [c, g] = leinwand(64); g.fillStyle = '#ff2a1e55'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#ff4a38'; g.lineWidth = 7; for (let i = -64; i < 128; i += 21) { g.beginPath(); g.moveTo(i, 68); g.lineTo(i + 72, -4); g.stroke(); } g.lineWidth = 6; g.strokeRect(2, 2, 60, 60); return textur(c); }
export function schildbild(bruch, [hell, dunkel] = bruch ? ['#c05aff', '#7a26b8'] : ['#dfe8f2', '#8b9cb0']) {
  const [c, g] = leinwand(64), form = () => { g.beginPath(); g.moveTo(32, 5); g.lineTo(56, 13); g.lineTo(54, 35); g.quadraticCurveTo(50, 50, 32, 60); g.quadraticCurveTo(14, 50, 10, 35); g.lineTo(8, 13); g.closePath(); };
  g.lineJoin = 'round'; form(); g.lineWidth = 9; g.strokeStyle = '#14181d'; g.stroke(); g.fillStyle = hell; g.fill(); g.save(); form(); g.clip(); g.fillStyle = dunkel; g.fillRect(32, 0, 32, 64); g.restore();
  if (bruch) { g.strokeStyle = '#14181d'; g.lineWidth = 8; g.beginPath(); g.moveTo(38, 0); g.lineTo(26, 22); g.lineTo(39, 34); g.lineTo(27, 64); g.stroke(); }
  return textur(c);
}

/** Enttarnt: ein Auge mit gebrochenem Schleier. */
export function augenbild() {
  const [c, g] = leinwand(64), auge = () => { g.beginPath(); g.moveTo(5, 34); g.quadraticCurveTo(32, 6, 59, 34); g.quadraticCurveTo(32, 60, 5, 34); g.closePath(); };
  g.lineJoin = 'round'; auge(); g.lineWidth = 8; g.strokeStyle = '#14181d'; g.stroke(); g.fillStyle = '#e8fff4'; g.fill(); g.beginPath(); g.arc(32, 33, 11, 0, 7); g.fillStyle = '#1f9a68'; g.fill(); g.beginPath(); g.arc(32, 33, 5, 0, 7); g.fillStyle = '#14181d'; g.fill();
  for (const [b, f] of [[9, '#14181d'], [4, '#ff5a9a']]) { g.lineWidth = b; g.strokeStyle = f; g.beginPath(); g.moveTo(53, 5); g.lineTo(41, 21); g.lineTo(46, 27); g.moveTo(20, 41); g.lineTo(24, 47); g.lineTo(11, 61); g.stroke(); }
  return textur(c);
}
/** Rang des Anführers: zwei goldene Winkel unter einem Stern. */
export function rangbild() {
  const [c, g] = leinwand(64); g.lineJoin = 'round'; for (const [b, f] of [[14, '#14181d'], [7, '#ffd24a']]) { g.lineWidth = b; g.strokeStyle = f; g.beginPath(); for (const y of [34, 48]) { g.moveTo(12, y); g.lineTo(32, y + 9); g.lineTo(52, y); } g.stroke(); }
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 6 : 14; g.lineTo(32 + Math.cos(a) * r, 17 + Math.sin(a) * r); } g.closePath(); g.lineWidth = 6; g.strokeStyle = '#14181d'; g.stroke(); g.fillStyle = '#ffd24a'; g.fill(); return textur(c);
}
/** Einzelne Rune für den Schild des Runenwächters. */
export function rune() {
  const [c, g] = leinwand(64); g.strokeStyle = '#fff'; g.lineCap = 'round'; for (const [b, a] of [[14, 0.25], [6, 1]]) { g.lineWidth = b; g.globalAlpha = a; g.beginPath(); g.moveTo(24, 10); g.lineTo(24, 54); g.moveTo(24, 16); g.lineTo(44, 28); g.lineTo(24, 38); g.moveTo(32, 36); g.lineTo(44, 52); g.stroke(); } return textur(c);
}

/** Sprechblase mit Helm: Der Heldenbau wartet auf seinen Helden. */
export function heldzeichen() {
  const [c, g] = leinwand(64); g.beginPath(); g.arc(32, 28, 24, 0, 7); g.moveTo(24, 48); g.lineTo(32, 62); g.lineTo(40, 48); g.closePath(); g.fillStyle = '#14181d'; g.fill(); g.beginPath(); g.arc(32, 28, 20, 0, 7); g.fillStyle = '#f4e6c0'; g.fill();
  g.fillStyle = '#3a4250'; g.beginPath(); g.moveTo(20, 40); g.lineTo(20, 26); g.quadraticCurveTo(20, 13, 32, 13); g.quadraticCurveTo(44, 13, 44, 26); g.lineTo(44, 40); g.lineTo(35, 40); g.lineTo(35, 29); g.lineTo(29, 29); g.lineTo(29, 40); g.closePath(); g.fill(); g.fillStyle = '#c23b22'; g.fillRect(30, 7, 4, 12);
  return textur(c);
}

// ---------- Atlas für alle Modelle: helle Graustufen, die Farbe kommt vom Modell ----------
const Z = 256, malen = {
  ziegel(g) {
    g.fillStyle = grau(95); g.fillRect(0, 0, Z, Z);
    for (let r = 0; r < 6; r++) for (let i = -1; i < 5; i++) {
      const h = Z / 6, b = Z / 4, x = i * b + (r % 2) * b / 2, y = r * h, v = zufall(165, 225);
      g.fillStyle = grau(v); g.beginPath(); g.roundRect(x + 3, y + 3, b - 6, h - 6, 7); g.fill();
      g.fillStyle = grau(255, 0.5); g.fillRect(x + 7, y + 5, b - 16, 5); g.fillStyle = grau(60, 0.35); g.fillRect(x + 7, y + h - 11, b - 14, 6);
    }
    striche(g, Z, 130, [grau(255), grau(90)], 14, 3, 0.4, 0.2);
  },
  holz(g) {
    for (let i = 0; i < 5; i++) { const b = Z / 5; g.fillStyle = grau(zufall(175, 215)); g.fillRect(i * b, 0, b, Z); g.fillStyle = grau(60, 0.8); g.fillRect(i * b, 0, 5, Z); g.fillStyle = grau(255, 0.35); g.fillRect(i * b + 6, 0, 5, Z); }
    striche(g, Z, 150, [grau(110), grau(245), grau(140)], 60, 3, 1.57, 0.4);
    for (const y of [22, 230]) for (let i = 0; i < 5; i++) { g.fillStyle = grau(60); g.beginPath(); g.arc((i + 0.5) * Z / 5, y, 5, 0, 7); g.fill(); }
  },
  schindel(g) {
    g.fillStyle = grau(80); g.fillRect(0, 0, Z, Z);
    for (let r = 6; r >= 0; r--) for (let i = -1; i < 8; i++) {
      const b = Z / 7, h = Z / 6, x = i * b + (r % 2) * b / 2, y = r * h - 10, v = g.createLinearGradient(0, y, 0, y + h + 10), t = zufall(-22, 22);
      v.addColorStop(0, grau(120 + t)); v.addColorStop(1, grau(228 + t)); g.fillStyle = v; g.beginPath(); g.roundRect(x + 1, y, b - 3, h + 8, [0, 0, 14, 14]); g.fill();
    }
  },
  metall(g) {
    const v = g.createLinearGradient(0, 0, Z, Z); [205, 255, 190, 248, 180].forEach((q, i) => v.addColorStop(i / 4, grau(q))); g.fillStyle = v; g.fillRect(0, 0, Z, Z);
    striche(g, Z, 110, [grau(255), grau(100)], 30, 2, 0.7, 0.3);
    g.strokeStyle = grau(90, 0.8); g.lineWidth = 9; g.strokeRect(4, 4, Z - 8, Z - 8);
    for (let i = 0; i < 6; i++) for (const y of [20, Z - 20]) { g.fillStyle = grau(80); g.beginPath(); g.arc(22 + i * 42, y + 2, 8, 0, 7); g.fill(); g.fillStyle = grau(250); g.beginPath(); g.arc(21 + i * 42, y - 1, 6, 0, 7); g.fill(); }
  },
  fell(g) { g.fillStyle = grau(222); g.fillRect(0, 0, Z, Z); striche(g, Z, 700, [grau(150), grau(255), grau(240), grau(185)], 34, 7, 1.4, 0.45); },
  haut(g) { g.fillStyle = grau(228); g.fillRect(0, 0, Z, Z); flecken(g, Z, 26, ['#8a8a8a', '#ffffff'], 46, 0.35); striche(g, Z, 70, [grau(110), grau(255)], 30, 5, 1.2, 0.28); },
  stoff(g) { g.fillStyle = grau(200); g.fillRect(0, 0, Z, Z); for (let i = 0; i < 9; i++) { const v = g.createLinearGradient(i * 29, 0, i * 29 + 29, 0); v.addColorStop(0, grau(120, 0.8)); v.addColorStop(0.5, grau(250, 0.6)); v.addColorStop(1, grau(130, 0.8)); g.fillStyle = v; g.fillRect(i * 29, 0, 29, Z); } g.fillStyle = grau(255, 0.6); g.fillRect(0, Z - 26, Z, 9); },
  kristall(g) { const v = g.createLinearGradient(0, 0, 0, Z); v.addColorStop(0, grau(255)); v.addColorStop(1, grau(150)); g.fillStyle = v; g.fillRect(0, 0, Z, Z); for (let i = 0; i < 16; i++) { g.fillStyle = grau(wahl([255, 255, 120]), 0.3); g.beginPath(); g.moveTo(zufall(0, Z), zufall(0, Z)); g.lineTo(zufall(0, Z), zufall(0, Z)); g.lineTo(zufall(0, Z), zufall(0, Z)); g.fill(); } },
  rinde(g) { g.fillStyle = grau(170); g.fillRect(0, 0, Z, Z); striche(g, Z, 260, [grau(80), grau(230), grau(120)], 70, 7, 1.57, 0.5); },
  laub(g) { g.fillStyle = grau(190); g.fillRect(0, 0, Z, Z); striche(g, Z, 700, [grau(120), grau(255), grau(235), grau(160)], 32, 10, 1.57, 0.6); const v = g.createLinearGradient(0, 0, 0, Z); v.addColorStop(0, grau(30, 0)); v.addColorStop(0.72, grau(255, 0)); v.addColorStop(1, grau(255, 0.8)); g.fillStyle = v; g.fillRect(0, 0, Z, Z); },
  fels(g) { g.fillStyle = grau(180); g.fillRect(0, 0, Z, Z); flecken(g, Z, 24, ['#5a5a5a', '#ffffff'], 60, 0.45); striche(g, Z, 90, [grau(80), grau(250)], 40, 5, 0.9, 0.4); },
  gold(g) { const v = g.createLinearGradient(0, 0, 0, Z); [255, 150, 240, 130, 220].forEach((q, i) => v.addColorStop(i / 4, grau(q))); g.fillStyle = v; g.fillRect(0, 0, Z, Z); striche(g, Z, 50, [grau(255)], 40, 4, 0.2, 0.5); },
  glatt(g) { g.fillStyle = grau(230); g.fillRect(0, 0, Z, Z); },
  platte(g) { const v = g.createLinearGradient(0, 0, Z * 0.4, Z); [[0, 252], [0.3, 214], [0.52, 246], [1, 176]].forEach(([q, t]) => v.addColorStop(q, grau(t))); g.fillStyle = v; g.fillRect(0, 0, Z, Z); flecken(g, Z, 12, ['#ffffff', '#9a9a9a'], 70, 0.22); },
  leder(g) { g.fillStyle = grau(205); g.fillRect(0, 0, Z, Z); flecken(g, Z, 30, ['#7a7a7a', '#ffffff'], 40, 0.4); striche(g, Z, 220, [grau(130), grau(245)], 14, 3, 0.8, 0.22); for (const y of [16, Z - 16]) for (let i = 0; i < 16; i++) { g.fillStyle = grau(90); g.fillRect(i * 16 + 4, y - 2, 8, 4); } },
  feder(g) { g.fillStyle = grau(140); g.fillRect(0, 0, Z, Z); for (let r = 0; r < 8; r++) for (let i = 0; i < 7; i++) { g.fillStyle = grau(zufall(185, 255)); g.beginPath(); g.ellipse(i * 40 + (r % 2) * 20, r * 34, 17, 30, 0, 0, 7); g.fill(); g.strokeStyle = grau(70, 0.7); g.lineWidth = 2; g.stroke(); } },
};
export const FELDER = Object.keys(malen);

/** Malt alle Felder. `ort` nennt zu jeder Nummer x, y und Kantenlänge. */
export function malFelder(g, ort) { FELDER.forEach((n, i) => { const [x, y, s] = ort(i); g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.translate(x, y); g.scale(s / Z, s / Z); malen[n](g); g.restore(); }); }
export function atlas() { const [c, g] = leinwand(Z * 4); malFelder(g, (i) => [(i % 4) * Z, Math.floor(i / 4) * Z, Z]); return textur(c); }

/** Leuchtende Bodenplatte mit Zahl oder Schriftzug als Textur. */
export function kreisTextur(zahl) {
  const [c, g] = leinwand(256); g.translate(128, 128);
  const ring = (r, w, f) => { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  g.shadowColor = '#ffb52e'; g.shadowBlur = 16; ring(112, 8, '#ffe08a'); ring(82, 4, '#ffd050');
  g.fillStyle = '#ffe9a8'; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.fillRect(-3, -106, 6, 18); g.fillRect(4, -100, 6, 4); g.restore(); }
  g.font = "700 104px Cinzel,'Times New Roman',serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(zahl, 0, 6);
  return textur(c);
}

/** Weißer Runenkreis für Auren und Zauber am Boden, wird beim Zeichnen eingefärbt. */
export function runenkreis() {
  const [c, g] = leinwand(512); g.translate(256, 256); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round'; g.shadowColor = '#fff'; g.shadowBlur = 10;
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }; ring(238, 6); ring(196, 3); ring(120, 2);
  for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * Math.PI / 8); g.translate(0, -217); g.lineWidth = 4; g.beginPath(); const p = [[0, -12], [0, 12], ...[[[-7, -4], [7, 6]], [[8, -10], [-6, 0]], [[-8, 8], [8, 8]], [[7, -2], [0, -12]]][i % 4]]; g.moveTo(...p[0]); g.lineTo(...p[1]); g.moveTo(...p[2]); g.lineTo(...p[3]); g.stroke(); g.restore(); }
  g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = i * Math.PI * 2 / 3 + k * Math.PI; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * 194, -Math.cos(a) * 194); } g.stroke(); }
  return textur(c);
}

const MASSE = new Map(); let messblatt = null;
/** Zahlen stehen in der klaren Schrift der Anzeigen, Wörter in der Zierschrift. */
const feldschrift = (text) => (/^[+−-]?[\d.,]+!?$/.test(text) ? "Barlow,'Segoe UI',sans-serif" : "Cinzel,'Times New Roman',serif");
/** Wie breit ein Text im Bild von `schrift` steht: Anteil am Bild und Verkleinerung langer Wörter. Gemessen wird auf einem Blatt, das nie zu sehen ist. */
export function schriftmass(text) {
  let m = MASSE.get(text); if (m) return m; const g = messblatt ??= leinwand(8)[1]; g.font = `700 72px ${feldschrift(text)}`; const b = g.measureText(text).width, passt = Math.min(1, 236 / b);
  if (MASSE.size > 400) MASSE.clear(); MASSE.set(text, m = { anteil: Math.min(1, (b * passt + 8) / 256), passt }); return m;
}
export function schrift(text, farbe) {
  const [c, g] = leinwand(256, 128, OFT); const { passt } = schriftmass(text), art = feldschrift(text); g.font = `700 ${Math.floor(72 * passt)}px ${art}`; g.textAlign = 'center'; g.textBaseline = 'middle';
  // lange Namen kleiner statt abgeschnitten
  g.lineWidth = 6 + 8 * passt; g.lineJoin = 'round'; g.strokeStyle = '#1c1206'; g.strokeText(text, 128, 66); g.fillStyle = farbe; g.fillText(text, 128, 66);
  return textur(c);
}
