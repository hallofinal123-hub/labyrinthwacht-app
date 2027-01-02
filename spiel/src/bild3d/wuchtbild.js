// Bilder zu den schweren Einschlägen: ein gemeinsamer Aufbau für alle Helden und die Flugbahnen von Volka, Aric, Runa, Gorm, Asla und Pira.
// Jeder Einschlag hat fünf Teile: Lichtblitz, Druckring, Staub und Brocken, kurzes Wackeln, taumelnde Gegner. Verändert den Spielzustand nie.
const TAU = Math.PI * 2, BUNT = ['#ff5a8a', '#ffd86a', '#8ae8ff', '#b8ff7a', '#d8a0ff'];
/** Wackeln je Stärke. Bei „wenig Bewegung“ zeigt bild3d.js kein Wackeln. */
const RUCK = [0, 0.13, 0.34, 0.62];

/** Legt ein bewegtes Stück an: Form aus den Geschossen, Dauer in Sekunden, `lauf(m, q, x)` stellt es je Bild. */
function fliege(b, art, dauer, lauf, gross = 1) {
  const m = b.freieSchuesse[art]?.pop() ?? b.modelle.geschoss(art); m.art = art; m.scale.setScalar(gross); m.rotation.set(0, 0, 0); m.visible = true; b.szene.add(m); (b.einschlaege ??= []).push({ m, dauer, l: 0, lauf }); lauf(m, 0); return m;
}
/** Dunkler Fleck, Riss oder Kreis am Boden, der verblasst. */
const mal = (b, x, z, r, farbe, dauer, hell = 0.8) => { const l = b.wuchtmale ??= []; if (l.length > 26) l.shift(); l.push({ x, z, r, farbe, dauer, l: dauer, hell, dreh: Math.random() * TAU }); };
/** Gegner ringsum taumeln vom Einschlag weg. */
function taumeln(b, x, z, r, stark) {
  if (b.ruhig) return; for (const [e, g] of b.gegner) { const dx = g.position.x - x, dz = g.position.z - z, w = Math.hypot(dx, dz); if (w > r + 0.3 || !g.innen) continue; const dick = e.daten.leben ? 0.12 : e.elite ? 0.45 : 1; g.taumel = { l: 1, k: stark * dick * (1 - 0.4 * w / (r + 0.3)), dx: w ? dx / w : 1, dz: w ? dz / w : 0 }; (b.taumelnde ??= new Set()).add(g); }
}

export const WUCHTKUNST = {
  /** Der schwere Einschlag. stark 1 bis 3, dazu Merkmale für die Art: fels, blitz, funkelt, rakete, speer, klinge, sturz, ring. */
  wumms({ b, f, x, z, e }) {
    const n = Math.min(3, Math.max(1, Math.round(e.stark ?? 2) || 2)), r = e.r ?? 1.4; if (n < 2 && !b.darf('wumms1', 0.05)) return; b.wackeln = Math.max(b.wackeln, RUCK[n]); taumeln(b, x, z, r, 0.35 + n * 0.25);
    const y = e.flug ? 1.15 : 0.35, viel = n / 2; const grell = b.darf('grell', 0.22) ? 1 : 0.4; f.licht.neu(x, y, z, '#ffffff', { l: 0.07 + n * 0.02, r: Math.min(1.7, r * (0.55 + n * 0.12)), a: 0.85 * grell }); f.licht.neu(x, y, z, e.farbe, { l: 0.2 + n * 0.07, r: Math.min(2.6, r * (0.95 + n * 0.2)), a: 0.55 * grell });
    f.ring(x, z, r * 1.08, '#ffffff', 0.22 + n * 0.05); f.ring(x, z, r * 1.25, e.farbe, 0.4 + n * 0.1); if (n > 1) f.ring(x, z, r * 0.6, e.farbe, 0.35); if (n > 2) f.ring(x, z, r * 1.9, e.farbe, 0.8);
    if (!e.flug) { f.staubwolke(x, 0.1, z, e.fels ? '#c0a888' : '#b8a68c', Math.round(7 * n), 0.35 + n * 0.1, 1.4 + n * 0.7); mal(b, x, z, r * 0.9, e.fels ? '#5a4632' : '#3a3036', 1.2 + n * 0.9, 0.55); }
    if (e.fels || e.speer || e.sturz || e.klinge || n > 2) f.splittere(x, 0.2, z, e.fels ? '#c8a880' : '#a89880', Math.round(6 * n), 0.06 + n * 0.022, 2.4 + n * 0.9);
    if (e.fels && !e.flug) for (let i = 0; i < 5 + n * 2; i++) { const a = i / (5 + n * 2) * TAU + 0.3; f.splitter.zacke(x + Math.cos(a) * r * 0.62, z + Math.sin(a) * r * 0.62, 0.12 + n * 0.07 + (i % 3) * 0.05, i % 2 ? '#b89870' : '#8a7a68', 0.5 + n * 0.12, (i % 3 - 1) * 0.35); }
    if (e.blitz) for (let i = 0; i < 2 + n; i++) { const a = Math.random() * TAU; f.blitz([[x, 1.1, z], [x + Math.cos(a) * r * 0.6, 0.7, z + Math.sin(a) * r * 0.6], [x + Math.cos(a + 0.4) * r * 1.1, 0.1, z + Math.sin(a + 0.4) * r * 1.1]], e.farbe); } if (e.blitz && n > 1) f.blitz([[x, 4.6, z], [x + 0.25, 2.6, z], [x, 0.3, z]], '#e8f6ff');
    if (e.funkelt || e.rakete) for (let i = 0; i < 16 + n * 12; i++) { const a = i * 2.4, v = (1.4 + (i % 5) * 0.55) * r; f.licht.neu(x, y + 0.2, z, e.rakete ? BUNT[(i + (x * 7 | 0) + 70) % 5] : i % 3 ? '#ffb04a' : '#fff4c0', { v: [Math.cos(a) * v, 1.2 + (i % 4) * 0.7, Math.sin(a) * v], g: 3.4, l: 0.45 + (i % 3) * 0.14, r: 0.17 }); }
    else f.funken(x, y, z, e.farbe, Math.round(10 * viel), 2.6 + n * 0.7, 0.15 + n * 0.02, 0.35);
    if (e.klinge) for (let i = 0; i <= 12; i++) { const a = i / 12 * 2.6 - 1.3; f.licht.neu(x + Math.sin(a) * r * 0.7, 1.7 - i * 0.12, z + Math.cos(a) * 0.2, i % 3 ? e.farbe : '#ffffff', { l: 0.12 + i * 0.012, r: 0.34 }); }
    if (e.ring) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; f.licht.neu(x + Math.cos(a) * r, 0.4, z + Math.sin(a) * r, e.farbe, { v: [Math.cos(a) * 2, 0.6, Math.sin(a) * 2], l: 0.35, r: 0.22 }); }
  },
  /** Volkas Speer bricht durch die Reihe. */
  speerbahn({ b, f, x, z, e, zx, zz }) { const l = Math.hypot(zx - x, zz - z) || 1; fliege(b, 'held-speerwerferin', 0.26, (m, q) => { m.position.set(x + (zx - x) * q, 0.62, z + (zz - z) * q); m.rotation.y = Math.atan2(zx - x, zz - z); }, 1.7); for (let i = 0, n = Math.ceil(l * 6); i <= n; i++) { const q = i / n, w = (i % 2 - 0.5) * e.breit * 0.9; f.licht.neu(x + (zx - x) * q - (zz - z) / l * w, 0.6, z + (zz - z) * q + (zx - x) / l * w, i % 3 ? e.farbe : '#ffffff', { l: 0.14 + q * 0.26, r: 0.22 }); if (i % 5 === 0) f.staubwolke(x + (zx - x) * q, 0.08, z + (zz - z) * q, '#c8b08a', 2, 0.3, 1); } },
  /** Holt aus: Licht sammelt sich am Helden. */
  ausholer({ f, x, z, e }) { f.ring(x, z, 1.2, e.farbe, 0.4); for (let i = 0; i < 22; i++) { const a = i * 0.57, r = 1.3; f.licht.neu(x + Math.cos(a) * r, 0.4 + (i % 5) * 0.22, z + Math.sin(a) * r, i % 3 ? e.farbe : '#ffffff', { v: [-Math.cos(a) * 3, 0.6, -Math.sin(a) * 3], l: 0.36, r: 0.18 }); } },
  /** Ein Speer steckt im Boden und hält fest. */
  nagel({ b, f, x, z, e }) { const oben = e.flug ? 0.9 : 0.25; fliege(b, 'held-speerwerferin', e.dauer ?? 1.5, (m, q) => { m.position.set(x, oben + 0.35, z); m.rotation.set(Math.PI / 2 - 0.12, 0, 0); m.visible = q < 0.92; }, 1.35); f.ring(x, z, 0.7, e.farbe, 0.5); f.splittere(x, 0.1, z, '#a89070', 6, 0.06, 2); },
  richthieb({ b, f, x, z, e }) { if (!b.darf('kunst-richthieb', 0.07)) return; const y = e.flug ? 1.2 : 0.6; for (let i = -5; i <= 5; i++) f.licht.neu(x + i * 0.09, y + i * 0.09, z + i * 0.03, i % 2 ? e.farbe : '#ffffff', { l: 0.2, r: 0.3 - Math.abs(i) * 0.03 }); f.ring(x, z, 0.7, e.farbe, 0.3); f.funken(x, y, z, '#ffd0b0', 9, 3.2, 0.16, 0.3); },
  /** Schlag zurück aus der Blitzhaut. */
  klatsch({ b, f, x, z, e, zx, zz }) { if (!b.darf('kunst-klatsch', 0.08)) return; f.blitz([[zx, 0.8, zz], [x, 0.5, z]], e.farbe); f.funken(x, 0.5, z, '#ffffff', 6, 2.4, 0.13, 0.2); },
  /** Der Boden reißt auf, Glut leuchtet aus dem Spalt. */
  spalt({ b, f, x, z, e, zx, zz }) { b.wackeln = Math.max(b.wackeln, 0.2); mal(b, x, z, 0.62, '#ff6a2a', 3.6, 1.1); mal(b, x, z, 0.95, '#2a1a14', 4, 0.6); f.staubwolke(x, 0.1, z, '#8a7460', 5, 0.35, 2); f.splittere(x, 0.15, z, '#7a6450', 5, 0.1, 3); for (const v of [-0.42, 0.42]) { const l = Math.hypot(zx - x, zz - z) || 1; f.splitter.zacke(x - (zz - z) / l * v, z + (zx - x) / l * v, 0.34 + Math.random() * 0.2, v > 0 ? '#8a7460' : '#6a5444', 2.2, v); } for (let i = 0; i < 9; i++) f.licht.neu(x + (Math.random() - 0.5) * 0.6, 0.1, z + (Math.random() - 0.5) * 0.6, i % 3 ? '#ff7a2a' : '#ffe0a0', { v: [0, 2 + Math.random() * 1.6, 0], l: 0.5, r: 0.2 }); },
  /** Runas Streitkolben dreht, der Stiel zeigt zur Mitte: eine Runde. */
  kugelkreis({ b, f, x, z, e }) { const d = Math.max(0.2, e.dauer ?? 0.7), r = e.r * 0.82, farbe = e.farbe, ab = Math.random() * TAU, held = b.spiel?.helden.find((h) => h.buffs?.kugel || h.acht?.kreis); f.ring(x, z, e.r, farbe, 0.3);
    fliege(b, 'kolben-runa', d, (m, q) => { const mx = held ? b.wx(held.x) : x, mz = held ? b.wz(held.y) : z, a = ab + q * TAU, px = mx + Math.cos(a) * r, pz = mz + Math.sin(a) * r; m.position.set(px, 0.55, pz); m.rotation.set(0, -a, 0); for (let i = 1; i < 7; i++) { const t = i / 7; f.licht.neu(mx + Math.cos(a) * r * t, 0.65 - t * 0.1, mz + Math.sin(a) * r * t, '#d8dcec', { l: 0.05, r: 0.09 }); } f.licht.neu(px, 0.55, pz, farbe, { l: 0.24, r: e.gross ? 0.6 : 0.34 }); }, e.gross ? 2.3 : 1.25); },
  kugelwurf({ b, f, x, z, e, zx, zz }) { fliege(b, 'kolben-runa', 0.34, (m, q) => { const px = x + (zx - x) * q, pz = z + (zz - z) * q; m.position.set(px, 0.7 + Math.sin(q * Math.PI) * 0.7, pz); m.rotation.set(q * 12, 0, q * 5); f.licht.neu(px, m.position.y, pz, e.farbe, { l: 0.25, r: 0.36 }); }, 1.6); },
  felsflug({ b, f, x, z, e, zx, zz }) { fliege(b, 'held-bergbrecher', e.dauer ?? 0.5, (m, q) => { const px = x + (zx - x) * q, pz = z + (zz - z) * q; m.position.set(px, 0.9 + Math.sin(q * Math.PI) * 1.7 - q * 0.6, pz); m.rotation.set(q * 7, 0, q * 4); f.staub.neu(px, m.position.y, pz, '#c0a888', { v: [0, 0.2, 0], l: 0.5, r: 0.22, wachs: 0.3, a: 0.4 }); }, 2.5); },
  /** Der Brocken rollt den Weg zurück. */
  felsrolle({ b, f, e }) { const o = e.orte, n = o.length - 1, tempo = e.tempo ?? 7; fliege(b, 'held-bergbrecher', n / tempo, (m, q) => { const i = Math.min(n - 1, Math.floor(q * n)), t = q * n - i, p = o[Math.max(0, i)], k = o[Math.min(n, i + 1)], px = b.wx(p.x + (k.x - p.x) * t), pz = b.wz(p.y + (k.y - p.y) * t); m.position.set(px, 0.34 + Math.abs(Math.sin(q * n * 3)) * 0.07, pz); m.rotation.set(0, Math.atan2(k.x - p.x, k.y - p.y), 0); m.rotateX(q * n * 2.6); if (Math.random() < 0.6) f.staubwolke(px, 0.08, pz, '#b8a080', 1, 0.3, 0.9); b.wackeln = Math.max(b.wackeln, 0.06); }, 2.4); },
  /** Schatten am Boden, dann fallen drei Brocken aus der Höhe. */
  schatten({ b, x, z, e }) { mal(b, x, z, e.r * 1.1, '#1a1410', (e.dauer ?? 1.9) + 0.3, 0.9); for (const [ab, dx, dz, g] of [[0.35, -0.3, 0.1, 3], [0.9, 0.35, -0.2, 3.4], [1.5, 0, 0, 5.2]]) fliege(b, 'held-bergbrecher', ab + 0.05, (m, q) => { const t = q * (ab + 0.05), fall = Math.max(0, 1 - (ab - t) / 0.34); m.visible = fall > 0; m.position.set(x + dx, 5.4 - fall * fall * 5, z + dz); m.rotation.set(t * 6, t * 3, 0); }, g); },
  blitzweg({ b, f, x, z, e, zx, zz }) { b.wackeln = Math.max(b.wackeln, 0.15); for (let i = 0; i < 3; i++) f.blitz([[x, 0.7, z], [(x + zx) / 2 + (i - 1) * 0.35, 1.3, (z + zz) / 2 + (i - 1) * 0.35], [zx, 0.5, zz]], i ? e.farbe : '#ffffff'); f.ring(x, z, 0.8, e.farbe, 0.35); },
  /** Ein Funke hängt sich an einen Gegner. */
  funke({ b, f, x, z, e }) { if (!b.darf('kunst-funke', 0.03)) return; const h = e.flug ? 1.25 : 0.7; f.licht.neu(x, h, z, '#fff0b0', { l: 0.2, r: 0.5 }); f.funken(x, h, z, e.farbe, 6, 1.8, 0.13, 0.35); },
  funkenwurf({ b, f, x, z, e, zx, zz }) { for (const v of [-1, 0, 1]) fliege(b, 'held-funkenmeisterin', 0.28 + v * 0.03, (m, q) => { const s = Math.sin(q * Math.PI) * v * 0.6; m.position.set(x + (zx - x) * q + s, 0.9 + Math.sin(q * Math.PI) * 0.8 - q * 0.4, z + (zz - z) * q + s * 0.6); m.rotation.y = Math.atan2(zx - x, zz - z); f.licht.neu(m.position.x, m.position.y, m.position.z, q > 0.6 ? '#fff0b0' : e.farbe, { l: 0.22, r: 0.2 }); }, 1.2); },
  /** Rakete von oben, kurz vor dem Einschlag. */
  /** Ein schwerer Speer fällt schräg vom Himmel, bleibt kurz stecken und zieht eine helle Spur. */
  speerfall({ b, f, x, z, e }) { const boden = e.flug ? 0.9 : 0.5, dx = 1.6; fliege(b, 'held-speerwerferin', 0.75, (m, q) => { const t = Math.min(1, q * 0.75 / 0.18), h = 1 - t; m.position.set(x - dx * h, boden + 5.2 * h, z - 0.9 * h); m.rotation.set(Math.PI / 2 - 0.2, 0, 0); m.rotation.z = -0.28; m.visible = q < 0.93; if (t < 1) for (let i = 0; i < 4; i++) f.licht.neu(m.position.x - i * 0.14, m.position.y + i * 0.42, m.position.z - i * 0.07, i % 2 ? e.farbe : '#ffffff', { l: 0.24, r: 0.24 }); }, 2.1); },
  raketenfall({ b, f, x, z, e }) { const farbe = BUNT[Math.floor(Math.random() * 5)], sx = (Math.random() - 0.5) * 1.6; fliege(b, 'rakete-pira', e.dauer ?? 0.3, (m, q) => { const y = 5 - q * 4.7; m.position.set(x + sx * (1 - q), y, z - (1 - q)); m.rotation.set(Math.PI - 0.2, 0, sx * 0.2); f.licht.neu(m.position.x, y + 0.2, m.position.z, farbe, { l: 0.36, r: 0.26 }); }, 1.4); },
};

/** Stellt je Bild alles, was gerade fliegt, rollt, verblasst oder taumelt. */
export function bewegeWucht(b, spiel, dt, zeit) {
  if (b.einschlaege?.length) b.einschlaege = b.einschlaege.filter((w) => { w.l += dt; if (w.l < w.dauer) { w.lauf(w.m, w.l / w.dauer); return true; } b.szene.remove(w.m); w.m.scale.setScalar(1); w.m.visible = true; w.m.rotation.set(0, 0, 0); (b.freieSchuesse[w.m.art] ??= []).push(w.m); return false; });
  if (b.wuchtmale?.length) b.wuchtmale = b.wuchtmale.filter((m) => { m.l -= dt; if (m.l <= 0) return false; b.runen.setze(m.x, 0.04, m.z, m.r * 2, m.r * 2, m.farbe, { hell: m.hell * Math.min(1, m.l / m.dauer * 1.6), dreh: m.dreh }); return true; });
  for (const g of b.taumelnde ?? []) { const t = g.taumel; if (!t || (t.l -= dt * 2.6) <= 0) { g.rotation.x = g.rotation.z = 0; g.taumel = null; b.taumelnde.delete(g); continue; } const s = Math.sin((1 - t.l) * Math.PI) * t.k; g.position.y = s * 0.32; const c = Math.cos(g.rotation.y), n = Math.sin(g.rotation.y); g.rotation.x = s * 0.6 * (t.dz * c + t.dx * n); g.rotation.z = -s * 0.6 * (t.dx * c - t.dz * n); }
  // Funken an Gegnern glimmen, geladene Fäuste knistern
  for (const g of spiel.gegner.aktiv) if (g.funken && g.funken.bis > spiel.zeit && Math.random() < dt * 14) b.effekte.licht.neu(b.wx(g.x) + (Math.random() - 0.5) * 0.3, (g.daten.flug ? 1.3 : 0.75) + Math.random() * 0.2, b.wz(g.y), Math.random() < 0.3 ? '#fff4c0' : '#ff9a3a', { v: [0, 0.9, 0], l: 0.35, r: 0.17 });
  for (const h of spiel.helden) {
    const l = h.acht?.ladung; if (!h.lebt || !(l > 20) || Math.random() > dt * l * 0.3) continue;
    let a = Math.random() * TAU, y = 0.3 + Math.random() * 0.7; const x = b.wx(h.x), z = b.wz(h.y);
    for (let i = 0; i < 7; i++) { b.effekte.licht.neu(x + Math.cos(a) * 0.42, y, z + Math.sin(a) * 0.42, i % 3 ? '#7ac0ff' : '#e8f6ff', { l: 0.16, r: 0.085 }); a += 0.16; y += (Math.random() - 0.45) * 0.16; }
  }
}
