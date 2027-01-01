// Bilder zu den Fähigkeiten der zehn Helden der Grenzlande. Wenige, kurze Teilchen: Dauerhaftes (Zeichen, Hüllen, Schnüre, Kappen, Licht) zeichnet grenzland3d.js.
const hoehe = (e) => (e.flug ? 1.2 : 0.4), TAU = Math.PI * 2;
/** Eine Lichtspur im Bogen von a nach b. */
function spur({ f, x, z, zx, zz, e }, n, bogen, r = 0.14, von = 0.9) { const h = hoehe(e); for (let i = 0; i <= n; i++) { const q = i / n; f.licht.neu(x + (zx - x) * q, von + (h - von) * q + Math.sin(q * Math.PI) * bogen, z + (zz - z) * q, i % 3 ? e.farbe : '#ffffff', { l: 0.12 + q * 0.28, r }); } }
const kranz = ({ f, x, z, e }, n, r, y, v, farbe = e.farbe, l = 0.5, g = 0.15) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; f.licht.neu(x + Math.cos(a) * r, y, z + Math.sin(a) * r, i % 3 ? farbe : '#ffffff', { v: [Math.cos(a) * v, 0.6, Math.sin(a) * v], l, r: g }); } };

export const KUNSTBILD10 = {
  harz(k) { const { f, zx, zz, e } = k; spur(k, 12, 1.1, 0.2); f.ring(zx, zz, e.r, e.farbe, 0.6); for (let i = 0; i < 20; i++) { const a = i * 1.7, r = e.r * Math.sqrt((i + 1) / 21); f.licht.neu(zx + Math.cos(a) * r, 0.08, zz + Math.sin(a) * r, i % 3 ? '#ffb03a' : '#fff0b0', { v: [0, 0.25, 0], l: 1.1, r: 0.24 }); } },
  biene(k) { const { b, f, zx, zz, e } = k; if (!b.darf('kunst-biene', 0.03)) return; spur(k, 9, 0.5, 0.11); f.funken(zx, hoehe(e), zz, '#ffe08a', 5, 1.6, 0.1, 0.2); },
  wachs(k) { const { f, x, z, e } = k; f.ring(x, z, 0.8, e.farbe, 0.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.splitter.zacke(x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45, 0.13, '#ffd27a', 0.7, 0); } kranz(k, 12, 0.35, 0.6, 0.4); },
  tunnelweg(k) { const { b, f, x, z, zx, zz, e } = k; b.wackeln = Math.max(b.wackeln, 0.15); f.staubwolke(x, 0.1, z, '#8a7a68', 12, 0.45, 2); const n = Math.ceil(Math.hypot(zx - x, zz - z) * 3); for (let i = 1; i < n; i++) { const q = i / n; f.staubwolke(x + (zx - x) * q, 0.05, z + (zz - z) * q, '#a09078', 2, 0.25, 0.8); } f.ring(zx, zz, 1.1, e.farbe, 0.5); f.splittere(zx, 0.2, zz, '#5ae8d8', 8, 0.08, 3); },
  pinsel({ f, x, z, zx, zz, e }) { const l = Math.hypot(zx - x, zz - z) || 1, n = Math.ceil(l * 7), qx = -(zz - z) / l, qz = (zx - x) / l; for (let i = 0; i <= n; i++) { const q = i / n, s = Math.sin(q * 7) * 0.12; f.licht.neu(x + (zx - x) * q + qx * s, 0.55, z + (zz - z) * q + qz * s, i % 4 ? '#5a68e8' : '#c8d0ff', { l: 0.25 + q * 0.35, r: 0.26 - q * 0.1 }); } },
  tinte(k) { const { b, f, x, z, e } = k; if (!b.darf('kunst-tinte', 0.03)) return; f.ring(x, z, 0.7, e.farbe, 0.35); f.funken(x, hoehe(e), z, '#4a56c8', 10, 2.6, 0.17, 0.35); f.licht.neu(x, hoehe(e), z, '#c8d0ff', { l: 0.16, r: 0.9 }); },
  platte(k) { const { f, x, z } = k; f.ring(x, z, 0.6, '#ff8a5a', 0.4); kranz(k, 8, 0.4, 0.5, -0.4, '#ffb07a'); },
  schnurwurf(k) { spur(k, 16, 0.35, 0.15); k.f.funken(k.zx, 0.5, k.zz, '#ffffff', 6, 1.4, 0.1); },
  schnurschlag(k) { const { b, f, x, z, e } = k; if (!b.darf('kunst-schnurschlag', 0.03)) return; f.funken(x, hoehe(e), z, '#ffffff', 8, 2.6, 0.13, 0.22); f.licht.neu(x, hoehe(e), z, e.farbe, { l: 0.16, r: 0.8 }); },
  drachensturz(k) { const { f, x, z, zx, zz, e } = k, h = hoehe(e); for (let i = 0; i <= 14; i++) { const q = i / 14; for (const d of [-0.16, 0, 0.16]) f.licht.neu(x + (zx - x) * q + d, 3.4 + (h - 3.4) * q, z + (zz - z) * q - Math.abs(d), i % 3 ? e.farbe : '#ffe0b0', { l: 0.12 + q * 0.3, r: 0.2 }); } },
  saat(k) { spur(k, 9, 0.9, 0.12); k.f.staubwolke(k.zx, 0.05, k.zz, '#8a9a58', 4, 0.25, 0.8); },
  staub(k) { const { b, f, zx, zz, e } = k; if (!b.darf('kunst-staub', 0.04)) return; spur(k, 6, 0.1, 0.12, 0.3); f.funken(zx, hoehe(e), zz, '#e8ff8a', 5, 1.2, 0.12, 0.3); },
  pol(k) { const { b, f, x, z, e } = k; if (!b.darf('kunst-pol', 0.03)) return; f.ring(x, z, 0.55, e.farbe, 0.35); kranz(k, 8, 0.35, hoehe(e), 0.3, e.farbe, 0.35, 0.13); },
  glas(k) { const { f, x, z, e } = k; f.ring(x, z, 0.75, e.farbe, 0.5); kranz(k, 12, 0.45, hoehe(e) + 0.1, -0.5, '#ffd8ff', 0.45, 0.13); },
  waage(k) { const { b, f, x, z, zx, zz, e } = k; b.seil(x, 1.5, z, zx, 1.5, zz, e.farbe); for (const [px, pz] of [[x, z], [zx, zz]]) { b.seil(px, 1.5, pz, px, 0.4, pz, '#ffe8b0'); f.ring(px, pz, 0.6, e.farbe, 0.4); f.funken(px, 0.5, pz, '#ffe08a', 6, 1.8, 0.12, 0.25); } },
  muenzwurf(k) { const { f, zx, zz, e } = k; spur(k, 8, 0.6, 0.15); f.funken(zx, hoehe(e), zz, '#ffd24a', 9, 2.4, 0.14, 0.3); },
  funkel(k) { const { b, f, x, z, e } = k; if (!b.darf('kunst-funkel', 0.03)) return; f.licht.neu(x, hoehe(e) + 0.1, z, e.farbe, { l: 0.2, r: 0.9 }); f.funken(x, hoehe(e), z, '#ffffff', 7, 2, 0.12, 0.25); },
};
