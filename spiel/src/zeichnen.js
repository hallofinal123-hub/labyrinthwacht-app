// Einfache Draufsicht für Geräte ohne 3D. Verändert den Spielzustand nie.
import { frontbild, frontzeichen } from './uebersicht.js';
import { artmarken } from './dritteart.js';
import { nutzer } from './turmstatus.js';
import { legendenmarken } from './legendenkraft.js';
import { achtmarken } from './kuenste8.js';
import { turm, gegner, oval, eck, kasten } from './figuren.js';
import { ELEMENT } from './farben.js';
import { Pool } from './pool.js';
import { umriss } from './zeichen.js';
import { grossmarken } from './grossflach.js';
import { MASS, stimmung } from './abend.js';
import { LANDSCHAFT } from './bild3d/landschaften.js';
const HELD = { krieger: '#e8b04a', waldlaeufer: '#7fd45a', magier: '#6ab8ff', paladin: '#ffd86a', schurke: '#d05a8a', priester: '#fff2c8', schamane: '#5a9ae0', hexer: '#a050d0', druide: '#c88a3a', todesritter: '#7ae0e8', tueftler: '#ffa040', moench: '#ffb84a', bardin: '#ff8ad0', drachenblut: '#ff6a3a', bestienmeister: '#d8b070', alchemistin: '#a8f05a', scharfschuetzin: '#ffcf6a', steinmetzin: '#f0c070', spiegelfechterin: '#9adfff', sturmreiter: '#ff9a5a', puppenspielerin: '#ff8ab8', wegzeichnerin: '#ffe45a', glockenlauscher: '#e8b060', windlotsin: '#5ae0d8', ofenhueter: '#ff8a3a', gezeitenhueterin: '#6ad8f0', quartiermeister: '#f0a060', schwurwaechterin: '#d8e4f4', sternleser: '#c09aff', bergbrecher: '#d8b080', sturmfaust: '#7ac0ff', speerwerferin: '#ff7a4a', riesenfaeller: '#ff6a4a', funkenmeisterin: '#ff7a3a', kugelschwingerin: '#c890ff', imkerin: '#ffb84a', stollenbohrer: '#2ee0cc', tintenmeisterin: '#5a7aff', tonwaechter: '#e8865a', drachenlenker: '#ff6a5a', sporengaertnerin: '#b8f020', polschmied: '#6ab0ff', glasblaeserin: '#d88aff', waagmeister: '#f0b840', leuchtfeuertraegerin: '#8af4d0' };
/** Sinnbild je Held, damit man sie in der Draufsicht nicht nur an der Farbe erkennt. */
const SINNBILD = { krieger: 'hammer', waldlaeufer: 'bogen', magier: 'stern', paladin: 'schild', schurke: 'dolche', priester: 'sonne', schamane: 'totem', hexer: 'auge', druide: 'blatt', todesritter: 'schaedel', tueftler: 'zahnrad', moench: 'faust', bardin: 'laute', drachenblut: 'drache', bestienmeister: 'wolf', alchemistin: 'flasche', scharfschuetzin: 'fadenkreuz', steinmetzin: 'mauer', spiegelfechterin: 'spiegelbild', sturmreiter: 'huf', puppenspielerin: 'marionette', wegzeichnerin: 'kreidestrich', glockenlauscher: 'stimmgabel', windlotsin: 'windsack', ofenhueter: 'ofenauf', gezeitenhueterin: 'muschelbecken', quartiermeister: 'koecherbank', schwurwaechterin: 'schwurband', sternleser: 'himmelszirkel', bergbrecher: 'fels', sturmfaust: 'blitz', speerwerferin: 'schwererspeer', riesenfaeller: 'faellhieb', funkenmeisterin: 'knallfunke', kugelschwingerin: 'kreisen', imkerin: 'harztropfen', stollenbohrer: 'probebohrung', tintenmeisterin: 'pinselstrich', tonwaechter: 'scherbenfaust', drachenlenker: 'spannschnur', sporengaertnerin: 'sporensaat', polschmied: 'polschlag', glasblaeserin: 'glasperle', waagmeister: 'gegengewicht', leuchtfeuertraegerin: 'suchlicht' };
const formen = new Map();
/** Malt einen einfachen Umriss, mittig um x, y. */
function sinnbild(g, name, x, y, gross, farbe) { let l = formen.get(name); if (!l) formen.set(name, l = umriss(name)); g.save(); g.translate(x - gross / 2, y - gross / 2); g.scale(gross / 24, gross / 24); g.fillStyle = g.strokeStyle = farbe; for (const f of l) { if (f.voll) g.fill(f.p, f.regel); if (f.breite) { g.lineWidth = f.breite; g.stroke(f.p); } } g.restore(); }
/** Held von oben: Schultern, Kopfscheibe und Sinnbild. r ist der halbe Durchmesser. */
function heldmarke(g, id, x, y, r) { eck(g, [[x - r * 1.15, y + r * 0.95], [x - r * 0.85, y + r * 0.2], [x + r * 0.85, y + r * 0.2], [x + r * 1.15, y + r * 0.95]], '#3a4552', r * 0.14); oval(g, x, y, r, r, HELD[id], r * 0.15); oval(g, x, y, r * 0.8, r * 0.8, '#ffffff30'); sinnbild(g, SINNBILD[id], x, y, r * 1.42, '#1a1206'); }
const GRUND = { gift: 'tropfen', saeure: 'dornen', wacht: 'auge', blitz: 'blitz', donner: 'hammer', banner: 'fahne' };
const K = 64, TAU = Math.PI * 2;

const SONDER = { himmel: 'meteor', harpune: 'kralle', falle: 'dornen', linse: 'auge', bann: 'totem', spiegel: 'kristall', zoll: 'muenze', posten: 'schild', tor: 'aura', baliste: 'krone', seelenbrecher: 'schaedel', polarsturm: 'flocke', seuchenmoerser: 'schaedel', grabesglocke: 'ankh', adlerhorst: 'faecher' };
/** Zeichen und Farbe für Meisterweg oder Heldenbau, sonst null. */
const marke = (d, art, weg) => { const b = d?.heldenbauten?.bauten[art]; return b ? { zeichen: b.zeichen, farbe: b.farbe } : SONDER[art] ? { zeichen: SONDER[art], farbe: ELEMENT[art] } : d?.tuerme?.[art]?.zeichen ? { zeichen: d.tuerme[art].zeichen, farbe: ELEMENT[art] } : d && weg !== null && weg !== undefined ? { zeichen: d.tuerme.wege[art][weg].zeichen, farbe: ELEMENT[art] } : GRUND[art] ? { zeichen: GRUND[art], farbe: ELEMENT[art] } : null; };

export class Bild {
  constructor(canvas, feld) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.b = feld.b * K; this.h = feld.h * K; this.funken = new Pool(() => ({})); this.wackeln = 0;
  }

  passeAn(breite, hoehe, feld) {
    this.b = feld.b * K; this.h = feld.h * K;
    const s = Math.min(breite / this.b, hoehe / this.h), d = Math.min(devicePixelRatio || 1, 2.5);
    this.c.style.width = `${this.b * s}px`; this.c.style.height = `${this.h * s}px`;
    this.s = s * d; this.c.width = Math.round(this.b * this.s); this.c.height = Math.round(this.h * this.s);
    this.masse = [breite, hoehe]; this.grund = this.maleGrund(feld);
  }
  setzeKarte(feld, art) { this.b = feld.b * K; this.h = feld.h * K; this.funken = new Pool(() => ({})); this.art = art; this.farben = LANDSCHAFT[art]; if (this.masse) this.passeAn(...this.masse, feld); }

  feldpunkt(e, spiel) { const r = this.c.getBoundingClientRect(), f = spiel.feld; return { x: (e.clientX - r.left) / r.width * f.b, y: (e.clientY - r.top) / r.height * f.h }; }
  kachel(e, spiel) { const r = this.c.getBoundingClientRect(), f = spiel.feld; return { x: Math.floor((e.clientX - r.left) / r.width * f.b), y: Math.floor((e.clientY - r.top) / r.height * f.h) }; }
  kopf(t) { const [x, y] = this.punkt(t.x - 0.5, t.y - 0.5); return [x, y - (this.punkt(0, 1)[1] - this.punkt(0, 0)[1]) * 0.3]; }
  punkt(x, y) { const r = this.c.getBoundingClientRect(); return [r.left + (x + 0.5) * K * r.width / this.b, r.top + (y + 0.5) * K * r.height / this.h]; }
  symbol(ziel, art, stufe = 0, weg = null, spez = null) { const g = ziel.getContext('2d'); if (art.startsWith('held-')) { heldmarke(g, art.slice(5), 64, 60, 46); return; } const q = ziel.width / 128; g.setTransform(1.6 * q, 0, 0, 1.6 * q, 64 * q, 78 * q); g.clearRect(-60, -60, 120, 120); const m = marke(this.daten, art, weg); turm(g, art, stufe, -0.6, 0, 0, m, spez); if (m) setTimeout(() => turm(g, art, stufe, -0.6, 0, 0, m, spez), 80); }

  /** Unveränderlicher Untergrund, einmal je Größe gemalt. */
  maleGrund(feld) {
    const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height;
    const g = c.getContext('2d'); g.scale(this.s, this.s);
    let z = 11; const zu = () => (z = z * 16807 % 2147483647) / 2147483647;
    const l = this.farben ?? LANDSCHAFT.wald; g.fillStyle = l.gras[1][0]; g.fillRect(0, 0, this.b, this.h);
    for (let y = 0; y < feld.h; y++) for (let x = 0; x < feld.b; x++) {
      g.fillStyle = l.gras[1][Math.floor(zu() * 3)]; g.beginPath(); g.roundRect(x * K + 2, y * K + 2, K - 4, K - 4, 6); g.fill();
      if (zu() < 0.22) { g.beginPath(); const a = x * K + 12 + zu() * 30, b = y * K + 10 + zu() * 30; g.moveTo(a, b); g.lineTo(a + 9, b + 7); g.lineTo(a + 7, b + 16); g.lineWidth = 2; g.strokeStyle = l.gras[0]; g.stroke(); }
      if (zu() < 0.3) oval(g, x * K + 10 + zu() * 44, y * K + 10 + zu() * 44, 8 + zu() * 14, 5 + zu() * 7, `${l.gras[2][1]}66`);
    }
    for (let i = 0; i < feld.zu.length; i++) if (feld.zu[i] && feld.sperre[i]) {
      const x = (i % feld.b + 0.5) * K, y = (Math.floor(i / feld.b) + 0.5) * K;
      oval(g, x + 3, y + 22, 27, 8, '#07202855');
      eck(g, [[x - 26, y + 22], [x - 20, y - 8], [x - 2, y - 24], [x + 18, y - 12], [x + 27, y + 22]], l.fels[0], 3); eck(g, [[x - 14, y - 4], [x - 2, y - 24], [x + 6, y - 6], [x - 4, y + 6]], l.fels[1][1]);
    }
    const tor = ([x, y], farbe) => { g.save(); g.translate((x + 0.5) * K, (y + 0.5) * K); kasten(g, -30, -30, 60, 60, 8, '#10222b'); oval(g, 0, 0, 24, 24, farbe, 3); oval(g, 0, 0, 14, 14, '#ffffff55'); g.restore(); };
    if (feld.routen) { frontbild(g, feld, l, K); frontzeichen(g, feld, K); return c; }
    for (const p of feld.starts) tor(p, '#8a4fd0'); tor(feld.etappen.at(-1), '#ff7f42');
    feld.etappen.slice(0, -1).forEach(([x, y], i) => { g.save(); g.translate((x + 0.5) * K, (y + 0.5) * K); oval(g, 0, 0, 27, 27, '#10222b'); oval(g, 0, 0, 23, 23, '#ffd24a'); g.fillStyle = '#2a1d00'; g.font = "34px 'Germania One',serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, 0, 2); g.restore(); });
    return c;
  }

  /** Reagiert auf Meldungen der Spiellogik mit Effekten. */
  effekt(art, e) {
    const x = e.x * K, y = e.y * K;
    if (art === 'bau') this.staub(x, y + 16, '#eaf7fb', 8);
    if (art === 'ausbau') this.staub(x, y, '#ffd24a', 12);
    if (art === 'verkauf') this.staub(x, y, '#9fb6bf', 10);
    if (art === 'tot') { this.staub(x, y, '#f1fbff', 8); this.funken.hole({ text: `+${e.daten.gold}`, ring: 0, x, y, l: 0.8, m: 0.8 }); }
    if (art === 'einschlag') { this.funken.hole({ ring: e.r * K, text: null, farbe: '#ffb45c', x, y, l: 0.3, m: 0.3 }); this.staub(x, y, '#5b4636', 6); }
    if (art === 'ziel') this.funken.hole({ ring: 0.5 * K, text: null, farbe: '#5aff6a', x, y, l: 0.45, m: 0.45 });
    if (art === 'leck') this.wackeln = 0.5;
    if (art === 'ausholen') this.warnungen = [...(this.warnungen ?? []).filter((w) => !e.g || w.g !== e.g), { x: e.x, y: e.y, r: e.r, l: e.dauer, m: e.dauer, g: e.g }];
    const ring = (a, b, r, f, l = 0.45) => this.funken.hole({ ring: r * K, text: null, farbe: f, x: a * K, y: b * K, l, m: l });
    if (art === 'lehre' && this.funken.aktiv.length < 160) ring(e.x, e.y, e.r, { kaeltebruch: '#9be8ff', zuendfunke: '#c8ff5a', amboss: '#ffd27a', pfeilregen: '#b8f07a', letztewache: '#ffb07a' }[e.k]); if (art === 'umzug') { this.staub(e.von.x * K, e.von.y * K, '#eaf7fb', 8); this.staub(x, y + 16, '#eaf7fb', 8); }
    if (art === 'wacht') { if (e.id === 'lebenswelle') for (const o of e.orte) { ring(o.x, o.y, 0.9, '#7af09a'); this.funken.hole({ text: `+${Math.round(o.summe)}`, ring: 0, x: o.x * K, y: o.y * K, l: 1.2, m: 1.2 }); } else if (e.orte.length) { const n = e.orte.length; ring(e.orte.reduce((a, o) => a + o.x, 0) / n, e.orte.reduce((a, o) => a + o.y, 0) / n, e.id === 'eid' ? 1.4 : 4, e.f.farbe, 0.6); } }
    if (art === 'gegnerkraft') { const f = { trommel: '#ffcf7a', schub: '#c8f0ff', harzheilung: '#ffb03a', glut: '#ff7a2a', geloescht: '#9be8ff', locken: '#ffe08a', platte: '#d8833a', hall: '#ffb04a', hallbruch: '#9affc8', huelleweg: '#ffd08a', bluetenheilung: '#ffd24a', bluetefaellt: '#9affc8' }[e.art], text = e.art === 'riss' && e.noch > 0 ? `Noch ${e.noch}` : { hallbruch: 'Hall gebrochen', geloescht: 'Gelöscht', gestoert: 'Gestört' }[e.art]; if (f && this.funken.aktiv.length < 160) ring(e.x, e.y, e.r ?? 0.6, f); if (text) this.funken.hole({ text, ring: 0, x, y: y - 20, l: 1.1, m: 1.1 }); }
    if (art === 'bosskraft') { ring(e.x, e.y, e.r, e.farbe, 0.6); this.funken.hole({ text: e.name, ring: 0, x, y: y - 30, l: 1.3, m: 1.3 }); }
    if (art === 'eid') { ring(e.x, e.y, 1.3, '#ffe08a', 0.7); this.funken.hole({ text: 'Abgewehrt', ring: 0, x, y, l: 1.1, m: 1.1 }); } if (art === 'donnerschuss') ring(e.x, e.y, 0.6, '#ffd24a', 0.3); if (art === 'talent' && this.funken.aktiv.length < 160) ring(e.x, e.y, e.form === 'ring' ? e.r : 0.6, e.farbe, 0.35);
  }

  staub(x, y, farbe, n) {
    for (let i = 0; i < n && this.funken.aktiv.length < 240; i++) { const a = Math.random() * TAU, v = 30 + Math.random() * 90, l = 0.3 + Math.random() * 0.35; this.funken.hole({ text: null, ring: 0, farbe, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, l, m: l, r: 2 + Math.random() * 4 }); }
  }

  /** Boden im Licht des Abends. Neu getönt wird nur, wenn sich die Stunde sichtbar bewegt hat, Türme und Gegner bleiben ungefärbt. */
  abendgrund() {
    const w = this.wacht2d(); if (!w) return this.grund; const stand = `${Math.round(w.tag * 60)}/${Math.round(w.morgen * 60)}`; if (this.getoent?.von === this.grund && this.getoent.stand === stand) return this.getoent.c;
    const c = this.getoent?.c ?? document.createElement('canvas'), q = c.getContext('2d'), z = stimmung(w.tag, w.morgen, (MASS[this.art] ?? 0.8) * 0.7); c.width = this.grund.width; c.height = this.grund.height; q.drawImage(this.grund, 0, 0);
    const f = z.sonne.map((v, i) => v * 0.6 + z.himmel[i] * 0.4), hoch = Math.max(...f, 1); q.globalCompositeOperation = 'multiply'; q.fillStyle = `rgb(${f.map((v) => Math.round(v / hoch * 255)).join(',')})`; q.fillRect(0, 0, c.width, c.height); this.getoent = { von: this.grund, stand, c }; return c;
  }
  wacht2d() { return this.nachtwache?.spiel ? this.nachtwache : null; }
  /** Warmer Lichtfleck am Wachtfeuer, kühler an den Toren und nach einer Rettung der Schein bis zum letzten Treffer. */
  nachtschein(g, spiel) {
    const w = this.wacht2d(); if (!w) return; const f = spiel.feld, fleck = ([x, y], r, farbe, a) => { const mx = (x + 0.5) * K, my = (y + 0.5) * K, v = g.createRadialGradient(mx, my, 0, mx, my, r * K); v.addColorStop(0, `rgba(${farbe},${a})`); v.addColorStop(1, `rgba(${farbe},0)`); g.fillStyle = v; g.fillRect(mx - r * K, my - r * K, 2 * r * K, 2 * r * K); };
    f.starts.forEach((o, i) => fleck(o, 1.9, '150,110,255', 0.14 + 0.3 * (w.tore[f.routen ? i : Math.min(i, 1)] ?? 0))); for (const z of f.zielorte) fleck(z, 2.3, '255,176,84', 0.3 + 0.2 * w.tag);
    const r = w.rettung; if (!r || r.staerke < 0.02) return; let rest = r.reicht; const p = [...r.punkte].reverse(); g.save(); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#ffbe62'; g.beginPath(); g.moveTo((p[0][0] + 0.5) * K, (p[0][1] + 0.5) * K);
    for (let i = 1; i < p.length && rest > 0; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], l = Math.hypot(bx - ax, by - ay) || 1, t = Math.min(1, rest / l); g.lineTo((ax + (bx - ax) * t + 0.5) * K, (ay + (by - ay) * t + 0.5) * K); rest -= l; }
    for (const [breit, a] of [[0.95, 0.16], [0.62, 0.2], [0.34, 0.24]]) { g.globalAlpha = a * r.staerke; g.lineWidth = breit * K; g.stroke(); } g.restore();
  }

  male(spiel, ui, zeit, dt) {
    const g = this.g, ruck = this.wackeln * 8; this.wackeln = Math.max(0, this.wackeln - dt * 2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.abendgrund(), 0, 0);
    g.setTransform(this.s, 0, 0, this.s, (Math.random() - 0.5) * ruck * this.s, (Math.random() - 0.5) * ruck * this.s);
    const kreis = (x, y, r, f) => { oval(g, x * K, y * K, r * K, r * K, `${f}22`); g.lineWidth = 2.5; g.strokeStyle = f; g.stroke(); };
    const { geist, probe, wahl, art } = ui;
    const F = spiel.feld, fluss = probe?.ok ? probe.fluss : ui.passprobe?.fluss; for (const w of F.routen ? (F.routen[ui.route] ? [F.routenweg(F.routen[ui.route], fluss)] : F.wege(fluss)) : [F.weg(fluss)]) this.maleWeg(w, zeit, probe?.ok ? '#ffd24a' : '#f1fbff');
    for (const p of F.routen ? ui.marken ?? [] : []) if (p.gross) { g.fillStyle = '#ffe9a8'; g.font = '600 20px system-ui'; g.textAlign = 'center'; g.fillText(p.art === 'hoch' ? '+1' : '−1', p.x * K, p.y * K + 7); } else { const [f, z] = { frei: ['#d8ffe0', '•'], plus: ['#ffe27a', '▲'], fels: ['#ff7a62', '▨'], hang: ['#b8c4d4', '○'], leer: ['#ff7a62', '✕'], n1: ['#8ac8ff', '1'], n2: ['#8affb0', '2'], n3: ['#ffe27a', '3'] }[p.art]; oval(g, p.x * K, p.y * K, 17, 17, '#10161ecc'); g.fillStyle = f; g.font = '700 26px system-ui'; g.textAlign = 'center'; g.fillText(z, p.x * K, p.y * K + 9); }
    this.nachtschein(g, spiel); this.gegnerzeichen(g, spiel);
    const liste = spiel.tuerme.map((t) => ({ t, y: t.y })).concat(spiel.gegner.aktiv.map((e) => ({ e, y: e.y + (e.daten.flug ? 99 : 0) }))).sort((a, b) => a.y - b.y);
    for (const { t, e } of liste) { g.save(); g.translate((t ?? e).x * K, (t ?? e).y * K); if (t) turm(g, t.art, t.stufe, t.winkel, t.rueck, zeit, marke(spiel.daten, t.art, t.weg), t.spez); else gegner(g, e, zeit); g.restore(); }
    for (const e of spiel.beute.aktiv) { oval(g, e.x * K, e.y * K, 8, 8, e.gold ? '#ffd24a' : '#c77dff', 2); if (e.wunsch) oval(g, e.x * K, e.y * K, 14, 14, '#ffe27a', 2.5); }
    for (const e of spiel.zonen) kreis(e.x, e.y, e.r, e.farbe);
    const bahn = (e) => { g.strokeStyle = `${e.farbe}66`; g.lineWidth = Math.max(3, e.breit * 2 * K); g.lineCap = 'round'; g.beginPath(); g.moveTo(e.x * K, e.y * K); g.lineTo(e.zx * K, e.zy * K); g.stroke(); g.lineCap = 'butt'; };
    for (const e of [...legendenmarken(spiel), ...achtmarken(spiel), ...artmarken(spiel)]) if (e.zx === undefined) kreis(e.x, e.y, e.r, e.farbe); else bahn(e);
    const z = ui.kraftziel?.bild(); if (z) { if (z.weite) kreis(z.von.x, z.von.y, z.weite, z.farbe); if (z.bahn) bahn({ ...z.von, x: z.von.x, y: z.von.y, ...z.bahn, farbe: z.farbe }); if (z.platz) kreis(z.platz.x, z.platz.y, 0.45, z.ok ? '#9dffb0' : '#ff6b57'); for (const t of z.tuerme ?? []) kreis(t.x, t.y, z.turm === t ? 0.8 : 0.55, z.turm === t ? '#ffffff' : z.farbe); for (const q of z.trifft) kreis(q.x, q.y, 0.4, '#ffffff'); }
    for (const h of spiel.helden) { const s = h.talent.eigen; for (const d of s.dinge) if (d.zx === undefined) { if (d.ring) kreis(d.x, d.y, d.ring, d.farbe); oval(g, d.x * K, d.y * K, 9, 9, d.farbe, 2); } else bahn({ breit: 0.08, ...d }); const p = h.lebt && s.stand; if (p) for (let i = 0, n = Math.min(12, p[1]); i < n; i++) { const w = Math.PI / 2 + (i - (n - 1) / 2) * 0.34; oval(g, (h.x + Math.cos(w) * 0.7) * K, (h.y + Math.sin(w) * 0.7) * K, i < p[0] / p[1] * n ? 5 : 2.5, i < p[0] / p[1] * n ? 5 : 2.5, p[2] ?? h.talent.farbe); } }
    grossmarken(g, K, spiel, ui.horn?.bild, kreis, bahn);
    for (const e of spiel.schatten.aktiv) oval(g, e.x * K, e.y * K, 13, 13, '#7a6ae0aa', 2);
    for (const h of spiel.helden) if (h.lebt) { this.heldring(g, h, spiel.held === h); heldmarke(g, h.id, h.x * K, h.y * K, 21); g.fillStyle = '#7ee06a'; g.fillRect(h.x * K - 20, h.y * K - 32, 40 * h.lp / h.maxLp, 5); }
    this.wacht(g, spiel, ui, zeit, dt);
    if (wahl) { if (wahl.daten.reichweite) kreis(wahl.x, wahl.y, spiel.reichweite(wahl), '#f1fbff'); for (const t of nutzer(spiel, wahl)) kreis(t.x, t.y, 0.6, '#ffe08a'); g.lineWidth = 4; g.strokeStyle = '#ffd24a'; g.beginPath(); g.roundRect(wahl.kx * K + 1, wahl.ky * K + 1, K - 2, K - 2, 8); g.stroke(); }
    if (geist && art) {
      const d = { ...spiel.bauDaten(art) }, f = probe?.ok ? '#f1fbff' : '#ff6b57';
      if (Array.isArray(d.reichweite)) d.reichweite = d.reichweite[0]; if (d.reichweite) kreis(geist.x + 0.5, geist.y + 0.5, d.reichweite, f);
      g.save(); g.globalAlpha = 0.75; g.translate((geist.x + 0.5) * K, (geist.y + 0.5) * K); turm(g, art, 0, -Math.PI / 2, 0, zeit, marke(spiel.daten, art, null)); g.restore();
      if (!probe?.ok) { g.fillStyle = '#ff6b5788'; g.fillRect(geist.x * K, geist.y * K, K, K); }
    }
    for (const s of spiel.schuesse.aktiv) this.schuss(g, s);
    for (const p of this.funken.aktiv) this.funke(g, p, dt);
    this.funken.raeumeAuf(); g.globalAlpha = 1;
  }

  /** Harz am Boden, Lichtfäden der Motten, Morgrans Hülle und die Wurzel zu Skaras Blüte. */
  gegnerzeichen(g, spiel) {
    const linie = (a, b, f, l) => { g.lineWidth = l; g.lineCap = 'round'; g.strokeStyle = f; g.beginPath(); g.moveTo(a.x * K, a.y * K); g.lineTo(b.x * K, b.y * K); g.stroke(); };
    for (const t of spiel.tropfen) { oval(g, t.x * K, t.y * K, 12, 8, '#e08a24', 2); oval(g, t.x * K - 3, t.y * K - 2, 4, 3, '#ffe0a0'); }
    for (const t of spiel.tuerme) if (t.lockung?.g && t.lockung.bis > spiel.zeit) linie(t, t.lockung.g, '#ffe08acc', 3);
    for (const e of spiel.gegner.aktiv) { if (e.von && !e.von.weg) linie(e, e.von, '#8ac05acc', 4); if (e.huelle > 0 && e.huelleBis > spiel.zeit) { g.globalAlpha = 0.3 + 0.7 * (e.huelleBis - spiel.zeit) / e.huelleDauer; g.lineWidth = 6; g.strokeStyle = '#ffb45a'; g.beginPath(); g.arc(e.x * K, e.y * K - 8, 50, 0, TAU); g.stroke(); g.globalAlpha = 1; } if (e.marschBis > spiel.zeit) { g.lineWidth = 3; g.strokeStyle = '#ffcf7a'; g.beginPath(); g.ellipse(e.x * K, e.y * K + 12, 22, 10, 0, 0, TAU); g.stroke(); } }
  }

  /** Gelenkter Held: voller Ring mit Kerbchen in Blickrichtung. Der andere: unterbrochener Ring. */
  heldring(g, h, gelenkt) {
    const x = h.x * K, y = h.y * K + 4, r = 29; g.save(); g.lineWidth = gelenkt ? 5 : 4; g.strokeStyle = gelenkt ? '#ffe08a' : '#dfe8f0c0'; if (!gelenkt) g.setLineDash([13, 11]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.restore();
    if (gelenkt) { const c = Math.cos(h.winkel), s = Math.sin(h.winkel); eck(g, [[x + c * (r + 13), y + s * (r + 13)], [x + c * r - s * 8, y + s * r + c * 8], [x + c * r + s * 8, y + s * r - c * 8]], '#ffe08a', 2); }
  }
  /** Zustände von Wacht und Talenten: dieselben Zeichen wie im 3D-Bild. */
  wacht(g, spiel, ui, zeit, dt) {
    const l = spiel.wacht.laeuft, halt = (e, f) => { const x = e.x * K, y = e.y * K - 34; eck(g, [[x, y - 13], [x + 13, y], [x, y + 13], [x - 13, y]], '#0c1a2c', 2); g.fillStyle = f; g.fillRect(x - 6, y - 6, 4, 12); g.fillRect(x + 2, y - 6, 4, 12); }, pfeile = (t, f, q = 1) => { g.lineCap = 'round'; for (const [c, b] of [['#1c0f05', 7], [f, 4]]) { g.strokeStyle = c; g.lineWidth = b * q; for (const o of [0, 8 * q]) { g.beginPath(); g.moveTo(t.x * K - 29, t.y * K + 22 + o); g.lineTo(t.x * K - 21, t.y * K + 22 - 7 * q + o); g.lineTo(t.x * K - 13, t.y * K + 22 + o); g.stroke(); } } };
    this.nachhall = l.stillstand ? 1.2 : (this.nachhall ?? 0) - dt; if (this.nachhall > 0) for (const e of spiel.gegner.aktiv) if (e.betaeubt > 0) halt(e, '#7ac8ff'); if (l.sanduhr) for (const e of spiel.gegner.aktiv) if (e.bremszeit > 0) halt(e, '#b0a0ff'); for (const e of ui.wacht?.ziele ?? []) halt(e, '#cfe8ff');
    if (l.schnellfeuer) for (const t of spiel.tuerme) if (spiel.wacht.geeignet(t)) pfeile(t, '#ff9a4a'); if (l.eid) for (const [x, y] of spiel.feld.zielorte) { g.lineWidth = 6; g.strokeStyle = '#ffe08a'; g.beginPath(); g.arc((x + 0.5) * K, (y + 0.5) * K, 44, 0, TAU); g.stroke(); }
    for (const h of spiel.helden) { if (!l.schnellfeuer) for (const q of h.talent.tuerme.values()) if (q.bis > spiel.zeit) for (const t of q.tuerme) pfeile(t, h.talent.farbe, 0.7); g.lineWidth = 4; g.strokeStyle = h.talent.farbe; for (const m of h.talent.markierte()) { const x = m.g.x * K, y = m.g.y * K; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(x + a * 25, y + b * 12); g.lineTo(x + a * 25, y + b * 25); g.lineTo(x + a * 12, y + b * 25); g.stroke(); } } }
    for (const w of this.warnungen ?? []) { w.l -= dt; if (w.l <= 0 || w.g?.weg) { w.l = 0; continue; } const x = (w.g?.x ?? w.x) * K, y = (w.g?.y ?? w.y) * K, r = w.r * K * (0.35 + 0.65 * w.l / w.m); g.lineWidth = 4; g.strokeStyle = '#ff5a3a'; g.setLineDash([12, 9]); g.beginPath(); g.arc(x, y, w.r * K, 0, TAU); g.stroke(); g.setLineDash([]); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, c = Math.cos(a), s = Math.sin(a); eck(g, [[x + c * (r - 14), y + s * (r - 14)], [x + c * r - s * 8, y + s * r + c * 8], [x + c * r + s * 8, y + s * r - c * 8]], '#ff5a3a', 1.5); } } if (this.warnungen?.length) this.warnungen = this.warnungen.filter((w) => w.l > 0);
  }

  maleWeg(weg, zeit, farbe) {
    const g = this.g; g.beginPath(); weg.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((x + 0.5) * K, (y + 0.5) * K));
    g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.setLineDash([2, 20]); g.lineDashOffset = -zeit * 26; g.strokeStyle = farbe; g.globalAlpha = 0.75; g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
  }

  schuss(g, s) {
    g.save(); g.translate(s.x * K, s.y * K); g.rotate(s.winkel);
    if (s.art === 'pfeil' || s.held) { g.beginPath(); g.moveTo(-11, 0); g.lineTo(8, 0); g.lineWidth = 3; g.strokeStyle = '#10222b'; g.stroke(); eck(g, [[6, -4], [14, 0], [6, 4]], '#fff', 1); }
    if (s.art === 'kanone') oval(g, 0, 0, 8, 8, '#27404b', 2);
    if (s.art === 'frost') eck(g, [[-10, 0], [0, -6], [11, 0], [0, 6]], '#c9f3ff', 2);
    g.restore();
  }

  funke(g, p, dt) {
    p.l -= dt; if (p.l <= 0) { p.weg = true; return; }
    const v = p.l / p.m; g.globalAlpha = Math.min(1, v * 1.4);
    if (p.ring) { g.beginPath(); g.arc(p.x, p.y, p.ring * (1 - v * 0.6), 0, TAU); g.lineWidth = 6 * v; g.strokeStyle = p.farbe; g.stroke(); }
    else if (p.text) { g.font = '700 21px Barlow,sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#10222b'; const y = p.y - 20 - (1 - v) * 26; g.strokeText(p.text, p.x, y); g.fillStyle = '#ffd24a'; g.fillText(p.text, p.x, y); }
    else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 160 * dt; oval(g, p.x, p.y, p.r, p.r, p.farbe); }
  }
}
