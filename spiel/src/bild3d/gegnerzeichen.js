// Was an den fein gebauten Gegnern zusätzlich zu sehen ist: Funken, Fäden, Splitter. Reagiert nur auf den Spielzustand, ändert ihn nie.
import * as T from '../../lib/three.min.js';

const PI2 = Math.PI * 2, sin = Math.sin, cos = Math.cos, p = new T.Vector3();
/** Punkt an einem Glied im Raum der Szene. Bleibt auch richtig, wenn sich die Figur in diesem Bild schon bewegt hat. */
function ort(g, glied, x, y, z) { let m = g.gelenk[glied]; p.set(x, y, z); while (m && m !== g.parent) { p.applyMatrix4(m.matrixAutoUpdate ? (m.updateMatrix(), m.matrix) : m.matrix); m = m.parent; } return p; }
/** Dünner Faden aus Lichtpunkten zwischen zwei Stellen. `lauf` verschiebt die hellen Stellen. */
export function faden(b, x, y, z, x2, y2, z2, farbe, { lauf = 0, hell = 0.7, dick = 0.1, hoch = 0.25 } = {}) {
  const n = Math.min(22, Math.max(5, Math.round(Math.hypot(x2 - x, z2 - z) * 6))), k = { kamera: b.kamera };
  for (let i = 0; i <= n; i++) { const q = i / n, s = dick * (0.75 + 0.5 * sin(q * 9 - lauf * 6)); b.hof.setze(x + (x2 - x) * q, y + (y2 - y) * q + sin(q * Math.PI) * hoch, z + (z2 - z) * q, s, s, farbe, { ...k, hell: hell * (0.7 + 0.3 * sin(q * 9 - lauf * 6)) }); }
}

const ZEICHEN = {
  /** Zwischen den Kronenspitzen springen Bögen, während sich die Sturmfessel auflädt. Zu den Türmen geht erst der echte Schlag. */
  sturmherr(b, e, g, { dt }) { if (Math.random() > dt * (0.8 + (g.vorwarnung ?? 0) * 16)) return; const v = Math.random() < 0.5 ? 1 : -1, a = ort(g, 'kopf', v * 0.2, 0.6, 0).toArray(), c = ort(g, 'kopf', 0, 0.44 + Math.random() * 0.1, 0.1).toArray(), d = ort(g, 'kopf', -v * 0.2, 0.6, 0).toArray(); for (let i = 0; i <= 8; i++) { const q = i / 4, [m, n] = q < 1 ? [a, c] : [c, d], r = q % 1 || (i === 8 ? 1 : 0), w = () => (Math.random() - 0.5) * 0.06; b.effekte.licht.neu(m[0] + (n[0] - m[0]) * r + w(), m[1] + (n[1] - m[1]) * r + w(), m[2] + (n[2] - m[2]) * r + w(), i % 2 ? '#ffffff' : '#8adcff', { l: 0.12, r: 0.09 }); } },
  /** Aus den Schloten kommt Rauch, bei Raserei dazu Glut. Sie klingt danach langsam ab. */
  eisenkoloss(b, e, g, { dt }) { const w = g.glut ?? 0; if (Math.random() > dt * (3 + w * 24)) return; const q = ort(g, 'brust', Math.random() < 0.5 ? 0.2 : -0.2, 0.86, -0.2); if (Math.random() < w * 0.7) b.effekte.licht.neu(q.x, q.y, q.z, '#ff9a3a', { v: [(Math.random() - 0.5) * 0.5, 1.6, (Math.random() - 0.5) * 0.5], l: 0.55, r: 0.16 }); else b.effekte.staub.neu(q.x, q.y, q.z, '#5a5660', { v: [0.1, 0.8, 0], l: 0.9, r: 0.13, wachs: 0.25, a: 0.4 }); },
  /** Bei jedem Tritt springen ein paar Eissplitter vom Boden. */
  riese(b, e, g, { x, z }) { const t = Math.floor((g.lauf ?? 0) * 2); if (g.tritt === t || !(g.eile > 0.5)) { g.tritt = t; return; } g.tritt = t; if (b.ruhig) return; const v = (t % 2 ? -1 : 1) * 0.22, r = g.rotation.y; b.effekte.splittere(x + cos(r) * v, 0.06, z - sin(r) * v, '#bfe8ff', 4, 0.04, 1.1, 1.2); },
  /** Magie gleitet ab: Der Block mit dem Treffer dreht sich kurz weg, siehe `prall` in gegnergang.js. */
  nebelkoenigin(b, e, g, { spiel, x, z, zeit }) { if (!g.faeden?.length) return; g.faeden = g.faeden.filter((q) => !q.weg && q.nebelBis > spiel.zeit); for (const q of g.faeden.slice(0, 6)) faden(b, x, 1, z, b.wx(q.x), 0.5, b.wz(q.y), '#b8a0ff', { lauf: zeit, hell: 0.35, dick: 0.13 }); },
  /** Vor dem Schlag zieht sich ein Ring um ihn zusammen: So weit reicht der Trommelschlag. */
  knochentrommler(b, e, g, { x, z, zeit }) { const w = g.vorwarnung ?? 0; if (w < 0.05) return; const r = e.daten.kann.radius, k = 1.25 - 0.25 * w; for (let i = 0; i < 16; i++) { const a = i * PI2 / 16 + zeit * 0.6; b.hof.setze(x + cos(a) * r * k, 0.07, z + sin(a) * r * k, 0.24, 0.24, '#ffcf7a', { hell: 0.7 * w }); } },
  /** An den Flossenspitzen sammelt sich Luft, im Schub zieht sie als Streifen nach. */
  windrochen(b, e, g, { dt }) { const w = Math.max(g.zieht ?? 0, (g.gleitet ?? 0) * 1.6); if (w < 0.05 || Math.random() > dt * 26 * w * b.effekte.zierde) return; const v = Math.random() < 0.5 ? 1 : -1, q = ort(g, v > 0 ? 'handA' : 'handB', v * 0.2, 0, -0.05); b.effekte.licht.neu(q.x, q.y, q.z, '#c8f0ff', { l: 0.45, r: 0.12, a: 0.8 }); },
  /** Schmale Harzspur hinter der Sohle. */
  harzschnecke(b, e, g, { x, z, dt }) { if (!(g.eile > 0.2) || Math.random() > dt * 5 * b.effekte.zierde) return; const r = g.rotation.y; b.effekte.staub.neu(x - sin(r) * 0.36, 0.04, z - cos(r) * 0.36, '#d8902a', { l: 1.6, r: 0.09, a: 0.5 }); },
  /** Beim Aufladen zerbröselt Asche und Funken steigen, im Spurt zieht er Glut nach. */
  aschenlaeufer(b, e, g, { dt }) { const lad = g.lad ?? 0, r = g.rennt ?? 0; if (Math.random() > dt * (lad * 34 + r * 26) * b.effekte.zierde) return; const q = ort(g, 'glutband', (Math.random() - 0.5) * 0.2, 0, -0.06); if (Math.random() < 0.45 && lad > r) b.effekte.staub.neu(q.x, q.y - 0.1, q.z, '#57504e', { v: [(Math.random() - 0.5) * 0.5, -0.5, (Math.random() - 0.5) * 0.5], l: 0.7, r: 0.07, a: 0.8 }); else b.effekte.licht.neu(q.x, q.y, q.z, r > lad ? '#ff8a3a' : '#ffb04a', { v: [(Math.random() - 0.5) * 0.4, 0.9, (Math.random() - 0.5) * 0.4], l: 0.5, r: 0.1 }); },
  /** Lichtfäden zu den abgelenkten Türmen, solange sie auf die Motte zielen. */
  laternenmotte(b, e, g, { spiel, zeit }) {
    const q = ort(g, 'schwanz', 0, -0.05, -0.12), [x, y, z] = [q.x, q.y, q.z]; if ((g.ruft ?? 0) > 0.05) b.hof.setze(x, y, z, 0.6 + g.ruft * 0.7, 0.6 + g.ruft * 0.7, '#ffe08a', { kamera: b.kamera, hell: g.ruft * 0.8 });
    for (const t of spiel.tuerme) if (t.lockung?.g === e && t.lockung.nr === e.nr && t.lockung.bis > spiel.zeit) { const h = b.tuerme.get(t)?.modell.hoehe ?? 1; faden(b, x, y, z, b.wx(t.x), h, b.wz(t.y), '#ffe08a', { lauf: zeit, hell: 0.6, dick: 0.1 }); b.hof.setze(b.wx(t.x), h, b.wz(t.y), 0.5, 0.5, '#ffe08a', { kamera: b.kamera, hell: 0.7 }); }
  },
  /** Bronzehall: Über der Glocke steht je noch nötigem Angreifer ein Licht. Danach umgibt ihn die Hülle und klingt ab. */
  glockengiesser(b, e, g, { spiel, x, z, zeit }) {
    const h = e.k.hall; if (h) for (let i = 0; i < h.braucht; i++) { const an = i < h.braucht - h.wer.size, lx = x + (i - (h.braucht - 1) / 2) * 0.46, ly = 2.5 + (an ? 0.03 * sin(zeit * 9 + i) : 0), k = { kamera: b.kamera, hell: 1 }; b.hof.setze(lx, ly, z, an ? 0.62 : 0.24, an ? 0.62 : 0.24, an ? '#ff9a2a' : '#6a7484', k); if (an) b.hof.setze(lx, ly, z, 0.3, 0.3, '#fff0c0', k); }
    const da = e.huelle > 0 && e.huelleBis > spiel.zeit; if (!da && !g.klang) return; if (!g.klang) { g.klang = new T.Mesh(b.klangform ??= new T.SphereGeometry(0.95, 24, 16), new T.MeshBasicMaterial({ color: '#ffb45a', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); g.klang.position.y = 0.72; g.add(g.klang); }
    g.klang.visible = da; if (!da) return; const q = (e.huelleBis - spiel.zeit) / e.huelleDauer; g.klang.material.opacity = 0.05 + 0.3 * q * (0.4 + 0.6 * e.huelle / e.huelleVoll); g.klang.scale.setScalar(1 + (b.ruhig ? 0 : 0.03 * sin(zeit * 16) * q));
  },
  /** Eine schmale Wurzel hält sie mit dem Hirsch verbunden. Kurz vor dem Rückimpuls läuft Gold hindurch. */
  bluete(b, e, g, { spiel, x, z, zeit }) {
    const h = e.von; if (!h || h.weg || h.nr !== e.vonNr) return; const bald = Math.max(0, 1 - (e.bis - spiel.zeit) / 1.5), q = g.auf ?? 1; faden(b, x, 0.22, z, x + (b.wx(h.x) - x) * q, 0.3, z + (b.wz(h.y) - z) * q, bald ? '#ffd86a' : '#c8f07a', { lauf: -zeit * (1 + bald * 1.5), hell: 0.85 + bald * 0.15, dick: 0.2 + bald * 0.06, hoch: 0 });
    b.hof.setze(x, 0.3, z, 0.9 + bald * 0.4, 0.9 + bald * 0.4, '#ffd24a', { kamera: b.kamera, hell: 0.16 + bald * 0.4 * (0.6 + 0.4 * sin(zeit * 14)) });
  },
};
/** Harztropfen am Boden und Lichter um angetriebene Gegner. Einmal je Bild. */
export function bodenzeichen(b, spiel, zeit) {
  for (const t of spiel.tropfen) { const q = Math.min(1, (t.bis - spiel.zeit) / 0.8), x = b.wx(t.x), z = b.wz(t.y), s = 0.36 * (0.5 + 0.5 * q); b.kontakt.setze(x, 0.03, z, s * 1.5, s * 1.5); b.hof.setze(x, 0.05, z, s * 1.7, s * 1.7, '#ff9a1e', { hell: 0.9 * q }); b.hof.setze(x, 0.09, z, s * 0.6, s * 0.6, '#ffe8a0', { kamera: b.kamera, hell: (0.75 + 0.25 * sin(zeit * 4 + t.x)) * q }); }
  for (const e of spiel.gegner.aktiv) if (e.marschBis > spiel.zeit) { const x = b.wx(e.x), z = b.wz(e.y); b.hof.setze(x, 0.05, z, 0.85, 0.85, '#ffc46a', { hell: 0.6 * Math.min(1, (e.marschBis - spiel.zeit) * 2) }); }
}
/** Drei Lichter wandern von einer Stelle zur anderen: sichtbarer Impuls ohne eigenes Geschoss. */
function impuls(b, von, nach, farbe) { for (let i = 0; i < 14; i++) { const q = i / 13; b.effekte.licht.neu(von[0] + (nach[0] - von[0]) * q, von[1] + (nach[1] - von[1]) * q + sin(q * Math.PI) * 0.45, von[2] + (nach[2] - von[2]) * q, i % 3 ? farbe : '#fff6d0', { l: 0.12 + q * 0.5, r: 0.13 + q * 0.09 }); } }
const KRAFT = {
  trommel(b, e, f, x, z) { f.ring(x, z, e.r, '#ffcf7a', 0.5); for (const q of e.ziele) { f.ring(b.wx(q.x), b.wz(q.y), 0.45, '#ffcf7a', 0.4); f.staubwolke(b.wx(q.x), 0.08, b.wz(q.y), '#c8a878', 2, 0.18); } },
  gestoert(b, e, f, x, z) { f.zahl(x, 1.35, z, 'Trommel gestört', '#9affc8', 0.9); },
  schub(b, e, f, x, z) { const r = Math.PI / 2 - e.g.winkel; for (let i = 0; i < 8; i++) f.licht.neu(x - sin(r) * i * 0.09 + (i % 2 - 0.5) * 0.5, 1.2, z - cos(r) * i * 0.09, '#d8f6ff', { v: [-sin(r) * 1.4, 0, -cos(r) * 1.4], l: 0.4, r: 0.14 }); },
  harz(b, e, f, x, z) { f.funken(x, 0.15, z, '#ffb03a', 4, 0.8, 0.08); },
  harzheilung(b, e, f, x, z) { for (let i = 0; i < 6; i++) f.licht.neu(x + cos(i) * 0.2, 0.15, z + sin(i) * 0.2, '#ffc04a', { v: [0, 1, 0], l: 0.6, r: 0.11 }); if (b.darf('harzheilung', 0.25)) f.zahl(x, 1.1, z, `+${Math.max(1, Math.round(e.summe))}`, '#ffc85a', 0.6); },
  zuendet(b, e, f, x, z) { f.ring(x, z, 0.5, '#ff9a3a', 0.4); },
  glut(b, e, f, x, z) { f.ring(x, z, 0.8, '#ff7a2a', 0.35); f.funken(x, 0.6, z, '#ff9a3a', 9, 2, 0.12); },
  geloescht(b, e, f, x, z) { f.staubwolke(x, 0.6, z, '#8a8890', 7, 0.24, 0.8); f.zahl(x, 1.3, z, 'Gelöscht', '#9be8ff', 0.9); },
  locken(b, e, f, x, z) { f.licht.neu(x, 1.1, z, '#fff0b0', { l: 0.35, r: 1.2 }); f.ring(x, z, 0.8, '#ffe08a', 0.45); },
  platte(b, e, f, x, z) { f.splittere(x, 0.38, z, '#d8833a', 5, 0.075, 1.9, 0.5); if (!e.noch) f.splittere(x, 0.3, z, '#ffd08a', 4, 0.05, 2.2); },
  huelleweg(b, e, f, x, z) { f.ring(x, z, 1.2, '#ffd08a', 0.45); f.splittere(x, 0.9, z, '#ffc46a', 9, 0.07, 2.2); },
  riss(b, e, f, x, z) { f.funken(x, 1.3, z, '#ffd08a', 6, 1.8, 0.1); if (e.noch > 0) f.zahl(x, 2.2, z, e.noch > 1 ? `Noch ${e.noch} andere Angreifer` : 'Noch 1 anderer Angreifer', '#ffe0a0', 0.95); },
  hallbruch(b, e, f, x, z) { f.zahl(x, 2.3, z, 'Hall gebrochen', '#9affc8', 1.3); f.ring(x, z, 1.3, '#9affc8', 0.5); f.splittere(x, 1.1, z, '#c88a3a', 10, 0.08, 2.2); },
  glockebricht(b, e, f, x, z) { if (!b.ruhig) b.wackeln = Math.max(b.wackeln, 0.18); f.splittere(x, 0.9, z, '#b8763a', 14, 0.12, 2); f.staubwolke(x, 0.1, z, '#8a7a68', 8); },
  hall(b, e, f, x, z) { for (const [r, l] of [[0.9, 0.35], [1.4, 0.5], [e.r, 0.7]]) f.ring(x, z, r, '#ffb04a', l); },
  bluetenheilung(b, e, f, x, z) { const c = [b.wx(e.g.x), 1.2, b.wz(e.g.y)]; impuls(b, [x, 0.3, z], c, '#ffd24a'); f.zahl(c[0], 2.2, c[2], `+${Math.round(e.summe)}`, '#ffd24a', 1.1); f.ring(c[0], c[2], 0.9, '#ffd24a', 0.5); },
  bluetewelkt(b, e, f, x, z) { f.staubwolke(x, 0.2, z, '#8a7a50', 6, 0.2, 0.7); },
  bluetefaellt(b, e, f, x, z) { f.splittere(x, 0.25, z, '#ffd86a', 10, 0.07, 1.9, 0.6); f.ring(x, z, 0.7, '#9affc8', 0.4); if (e.g && !e.g.weg) f.zahl(b.wx(e.g.x), 2.2, b.wz(e.g.y), 'Gebremst', '#9affc8', 1); },
};
/** Einmal je Bild und Gegner, nachdem er bewegt wurde. */
export function zeichen(b, e, g, o) { ZEICHEN[e.art]?.(b, e, g, o); }

/** Ereignisse aus dem Spiel, die eine Figur beantwortet. */
export function antwort(b, art, e) {
  if (art === 'abprall') { let nah = 0.6, w = null; for (const [q, g] of b.gegner) if (g.fein && q.daten.immun) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < nah) { nah = d; w = g; } } if (w) { w.prall = 1; w.prallseite = Math.random() < 0.5 ? 1 : -1; } }
  if (art === 'gegnerkraft') KRAFT[e.art]?.(b, e, b.effekte, b.wx(e.x), b.wz(e.y));
  if (art === 'bosskraft' && e.form === 'geweihbluete') { const g = b.gegner.get(e.g), n = e.ziele[0], q = g?.fein ? ort(g, 'geweih', 0, 0.3, 0).toArray() : [b.wx(e.g.x), 1.6, b.wz(e.g.y)]; impuls(b, q, [b.wx(n.x), 0.2, b.wz(n.y)], '#ffd24a'); }
  if (art === 'bosskraft' && e.form === 'nebel') { const g = b.gegner.get(e.g); if (g) g.faeden = b.spiel.gegner.aktiv.filter((q) => q !== e.g && !q.weg && q.nebelBis > b.spiel.zeit); }
}
