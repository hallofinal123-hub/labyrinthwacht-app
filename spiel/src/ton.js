// Mischpult: fünf Regler, Umgebung in Schichten, einzelne Rufe, Musik als Schleifen, Vorrang für wichtige Klänge.
// Der Browser erlaubt Ton erst nach einer Eingabe, darum weckt `wecke` alles beim ersten Tippen.
import { klang, lautstaerke, NAMEN, FASSUNGEN } from './klang/klaenge.js';
import { Klangwerk } from './klang/klangwerk.js';
import { SCHICHTEN, TAKT, SRATE } from './klang/schleifen.js';
import { ruf, ruflaut, RUFFASSUNGEN, RUFRATE } from './klang/rufe.js';
import { RATE } from './klang/werkstatt.js';

export const REGLER = { gesamt: 'Gesamt', musik: 'Musik', umgebung: 'Umgebung', kampf: 'Kampf', bedienung: 'Bauen und Beute' };
const VORGABE = { gesamt: 0.8, musik: 0.5, umgebung: 0.55, kampf: 0.8, bedienung: 0.8 };
const KNOEPFE = new Set(['tipp', 'bau', 'ausbau', 'verkauf', 'kauf', 'geschmiedet', 'forschung', 'buch', 'trank', 'fund', 'beute']);
/** Diese Klänge kommen immer durch und schieben Musik und Umgebung kurz weg. Wert: Dauer in Sekunden. */
const WICHTIG = { leck: 1.1, boss: 2.2, heldtot: 1.3, sieg: 2.4, niederlage: 2.2 };
/** Angesagte Bossklänge: gehen an der Menge vorbei, damit sie auch bei vielen Türmen zu erkennen sind. */
const SIGNAL = new Set(['hammerhoch', 'bronzehall', 'hallbruch', 'glockenriss', 'bluetenimpuls', 'bluetenfall', 'rettung', 'wacht-eid', 'grosshorn', 'gross-ritt', 'gross-korr', 'gross-niva', 'grossfolge-ritt', 'grossfolge-korr', 'grossfolge-niva']);
/** Schwere Schläge zählen nicht zur Bündelung: sie sind selten und geben der Welle Gewicht. */
const SCHWER = /^(kanone|einschlag|stampf|meteor|himmel|explosion|baliste|seuchenmoerser|bronzehall)/, FENSTER = 0.1, HOECHST = { treffer: 2, schar: 4 };
/** Grundlautstärke der Umgebungsschichten. */
const SCHICHT = { wind: 0.8, grund: 0.62, feuer: 1.05, holz: 0.5 };
/** Nur das ist zu hören, während ein anderes Fenster vorn ist. */
const FERN = new Set([...Object.keys(WICHTIG), 'bonus']);
const SPUREN = ['ruhe', 'kampf', 'boss'], LAGE = { aus: [0, 0, 0], ruhe: [1, 0, 0], kampf: [0.6, 1.3, 0], boss: [0.15, 1.1, 1] };
/** Ein Klang, der erst noch gerechnet wird, darf höchstens so viele Sekunden nach seinem Ereignis einsetzen. */
const SPAET = 0.2;
const PLATZ = 18, LUECKE = 0.05;

export class Mischpult {
  constructor(neuerKontext = () => new (window.AudioContext || window.webkitAudioContext)()) {
    this.neuerKontext = neuerKontext; this.werte = { ...VORGABE }; this._stumm = false; this.haelt = false; this.weg = false; this.fern = false; this.landschaft = null; this.stimmung = 'aus'; this.breite = 11;
    this.lager = new Map(); this.zuletzt = {}; this.letzte = {}; this.stimmen = []; this.schleifen = {}; this.spuren = null; this.atem = { wind: 1, grund: 1, feuer: 1, musik: 1, raum: 1 }; this.buendel = { treffer: { ab: -9, n: 0, zuviel: 0 }, schar: { ab: -9, n: 0, zuviel: 0 } };
  }
  get stumm() { return this._stumm; }
  set stumm(v) { this._stumm = v; this.pegel(); if (!v) this.richteEin(); }
  stelle(name, wert) { this.werte[name] = Math.min(1, Math.max(0, wert)); this.pegel(); }

  /** Nach einer Eingabe aufrufen. Darf beliebig oft kommen. */
  wecke() {
    try {
      if (!this.ac) {
        const a = this.ac = this.neuerKontext(), g = (nach) => { const n = a.createGain(); n.gain.value = 0; n.connect(nach); return n; }, grenze = a.createDynamicsCompressor();
        grenze.threshold.value = -9; grenze.knee.value = 6; grenze.ratio.value = 14; grenze.attack.value = 0.002; grenze.release.value = 0.16; grenze.connect(a.destination);
        const gesamt = g(grenze), raum = g(gesamt), leiser = g(raum); raum.gain.value = leiser.gain.value = 1; this.raum = raum; this.leiser = leiser; this.bus = { gesamt, musik: g(leiser), umgebung: g(leiser), kampf: g(gesamt), bedienung: g(gesamt) };
        this.menge = g(this.bus.kampf); this.menge.gain.value = 1; this.pegel(); this.waerme();
      }
      if (this.ac.state !== 'running' && !this.weg) this.ac.resume?.()?.catch?.(() => {});
      this.richteEin();
    } catch { this.ac = null; /* ohne Ton weiterspielen */ }
  }
  /** Alle Klänge vorab rechnen, erst von jedem eine Fassung, dann die übrigen. */
  waerme() { for (let i = 0; i < FASSUNGEN; i++) for (const n of NAMEN) this.hole(n, i).catch(() => {}); }
  get werk() { return (this._werk ??= new Klangwerk()); }
  /** Musik und Kulisse dauern je bis zu Sekunden. Sie haben einen eigenen Arbeiter, sonst warteten die ersten Schüsse darauf. */
  get langwerk() { return (this._langwerk ??= new Klangwerk()); }
  /** Legt einen Klang ins Lager, gerechnet wird neben dem Bild. */
  hole(name, i, eilig = false) {
    const k = `${name}-${i}`, da = this.lager.get(k); if (da) return Promise.resolve(da); const unterwegs = (this.unterwegs ??= new Map()); if (unterwegs.has(k) && !eilig) return unterwegs.get(k);
    const p = this.werk.rechne('klang', [name, i], eilig).then((x) => { if (!this.lager.has(k)) this.lager.set(k, this.alsPuffer(x, RATE)); return this.lager.get(k); }).finally(() => unterwegs.delete(k)); unterwegs.set(k, p); return p;
  }
  puffer(name, i) { const k = `${name}-${i}`; if (!this.lager.has(k)) this.lager.set(k, this.alsPuffer(klang(name, i), RATE)); return this.lager.get(k); }
  alsPuffer(x, rate) { const p = this.ac.createBuffer(1, x.length, rate); p.copyToChannel(x, 0); return p; }

  /** Alle Regler weich auf ihren Wert fahren. Pause nimmt Musik und Umgebung heraus. */
  pegel() {
    if (!this.bus) return; const n = this.ac.currentTime, ruhe = this.haelt || this.fern ? 0 : 1;
    for (const [k, b] of Object.entries(this.bus)) { const v = this.werte[k] ** 1.6 * (k === 'gesamt' ? (this._stumm ? 0 : 1) : k === 'musik' ? 0.55 * ruhe : k === 'umgebung' ? 0.5 * ruhe : 1); b.gain.cancelScheduledValues(n); b.gain.setTargetAtTime(v, n, 0.06); }
  }
  halte(an) { if (this.haelt !== an) { this.haelt = an; this.pegel(); } }
  /** Ein anderes Fenster ist vorn: nur noch Warnungen. */
  stelleFern(an) { if (this.fern !== an) { this.fern = an; this.pegel(); } }
  /** Tab im Hintergrund: alles anhalten. */
  verberge(weg) { this.weg = weg; if (!this.ac) return; (weg ? this.ac.suspend?.() : this.ac.resume?.())?.catch?.(() => {}); }

  /** Welche Landschaft klingt, und wie breit das Feld für die Richtung ist. */
  ort(landschaft, breite) { this.breite = breite; if (this.landschaft !== landschaft) { this.landschaft = landschaft; this.richteEin(); } }
  /** aus, ruhe, kampf oder boss. Gewechselt wird erst am nächsten Taktanfang. */
  lage(s) { if (this.stimmung !== s) { this.stimmung = s; this.mischeMusik(); } }

  schleife(puffer, ziel, ab) { const a = this.ac, q = a.createBufferSource(), g = a.createGain(); q.buffer = puffer; q.loop = true; g.gain.value = 0; q.connect(g).connect(ziel); q.start(ab); return { q, g }; }
  async richteEin() {
    if (!this.ac || this._stumm) return; const a = this.ac, l = this.landschaft;
    if (l && this.kulisseFuer !== l) {
      const lauf = this.kulisseLauf = (this.kulisseLauf ?? 0) + 1; this.kulisseFuer = l; for (const [k, s] of Object.entries(this.schleifen)) { s.g.gain.cancelScheduledValues(a.currentTime); s.g.gain.setTargetAtTime(0, a.currentTime, 0.35); s.q.stop(a.currentTime + 2); delete this.schleifen[k]; } this.brichRuf();
      for (const n of SCHICHTEN(l)) { const z = await this.langwerk.rechne('kulisse', [l, n], true); if (this.kulisseLauf !== lauf || !this.ac) return; const x = this.alsPuffer(z, SRATE); this.schleifen[n] = this.schleife(x, this.bus.umgebung, a.currentTime); this.schleifen[n].g.gain.setTargetAtTime(this.schichtpegel(n), a.currentTime, 0.8); }
    }
    if (!this.spuren) { this.spuren = []; const p = []; for (const n of SPUREN) p.push(this.alsPuffer(await this.langwerk.rechne('musik', [n], true), SRATE)); this.beginn = a.currentTime + 0.1; this.spuren = p.map((x) => this.schleife(x, this.bus.musik, this.beginn)); this.mischeMusik(); }
  }
  /** Vom Mühlrad bleibt im Kampf nur der dumpfe Holzschlag, in der Ruhe deckt ihn das Wasser zu. */
  schichtpegel(n) { return SCHICHT[n] * (n === 'holz' ? 0.35 + 0.65 * (1 - Math.min(1, this.atem.grund)) : this.atem[n]); }
  /** Übernimmt die Lautstärken der Nachtwache. Kleine Änderungen lohnen keinen Eingriff. */
  atme(neu) {
    const a = this.atem, alt = this.atemAlt ??= {}; Object.assign(a, neu); if (!this.bus) return; const n = this.ac.currentTime, setze = (k, wert, p, t) => { if (p && Math.abs((alt[k] ?? -1) - wert) > 0.015) { alt[k] = wert; p.cancelScheduledValues(n); p.setTargetAtTime(wert, n, t); } };
    if (alt.fuer !== this.schleifen.feuer) { alt.fuer = this.schleifen.feuer; for (const k of Object.keys(SCHICHT)) delete alt[k]; }
    for (const [k, s] of Object.entries(this.schleifen)) setze(k, this.schichtpegel(k), s.g.gain, 0.25); setze('raum', a.raum, this.raum.gain, 0.12); setze('menge', 0.65 + 0.35 * a.raum, this.menge.gain, 0.12); if (this.stimmung === 'ruhe' && this.zuletztLage === 'ruhe' && n > (this.wechselUm ?? 0) && Math.abs((alt.musik ?? 1) - a.musik) > 0.03) { // nie vor dem Taktwechsel
      alt.musik = a.musik; this.mischeMusik(); }
  }
  /** Ein einzelner Laut der Umgebung. seite von -1 links bis 1 rechts. */
  rufe(name, laut = 1, seite = 0) {
    if (!ruflaut(name) || this._stumm || !this.ac || this.ac.state === 'suspended' || this.haelt || this.fern) return false;
    try {
      const a = this.ac, i = Math.floor(Math.random() * RUFFASSUNGEN), k = `ruf-${name}-${i}`; if (!this.lager.has(k)) { if (this.werk.nebenher) { this.werk.rechne('ruf', [name, i]).then((x) => this.lager.set(k, this.alsPuffer(x, RUFRATE))).catch(() => {}); return false; } this.lager.set(k, this.alsPuffer(ruf(name, i), RUFRATE)); } const q = a.createBufferSource(), g = a.createGain(), p = a.createStereoPanner?.(); q.buffer = this.lager.get(k); q.playbackRate.value = 0.96 + Math.random() * 0.08; g.gain.value = ruflaut(name) * laut * 1.7; q.connect(g); let ende = g; if (p) { p.pan.value = seite; g.connect(p); ende = p; }
      ende.connect(this.bus.umgebung); q.start(a.currentTime); this.ruft = { g, q, bis: a.currentTime + q.buffer.duration }; return true;
    } catch { return false; }
  }
  /** Der laufende Ruf bricht ab. Läuft keiner, setzt `name` gerade noch an. */
  brichRuf(name = null) {
    if (!this.ac) return; const n = this.ac.currentTime; let r = this.ruft, nach = 0; if (!(r?.bis > n + 0.1) && name && this.rufe(name, 0.8, 0.4)) { r = this.ruft; nach = 0.26; } this.ruft = null;
    if (r?.bis > n) { r.g.gain.setTargetAtTime(0, n + nach, 0.025); try { r.q.stop(n + nach + 0.25); } catch { /* schon zu Ende */ } }
  }
  /** Morgrans Ausholen endet vorzeitig: der metallische Nachhall endet mit. */
  brichHammer() { const h = this.hammer; this.hammer = null; if (h && this.ac) h.gain.setTargetAtTime(0, this.ac.currentTime, 0.03); }
  mischeMusik() {
    if (!this.spuren?.length) return; const n = this.ac.currentTime, takt = Math.max(n, this.beginn + Math.ceil((n - this.beginn) / TAKT) * TAKT), gleich = this.stimmung === this.zuletztLage;
    this.spuren.forEach(({ g }, i) => { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(LAGE[this.stimmung][i] * (this.stimmung === 'ruhe' ? this.atem.musik : 1), this.stimmung === 'aus' || gleich ? n : takt, gleich ? 0.6 : 0.25); }); if (!gleich) this.wechselUm = takt; this.zuletztLage = this.stimmung;
  }

  /** Bündelt, was im selben Augenblick trifft: wenige Klänge, dafür der nächste etwas voller. Liefert die Lautstärke oder 0. */
  buendele(art, n) { const b = this.buendel[art]; if (n - b.ab > FENSTER) { b.ab = n; b.voll = Math.min(1.35, 1 + b.zuviel * 0.05); b.n = b.zuviel = 0; } if (b.n >= HOECHST[art]) { b.zuviel++; return 0; } b.n++; return b.voll; }

  /** Spielt einen Klang. e.x bestimmt die Richtung. Liefert, ob er wirklich zu hören ist. */
  spiele(name, e) {
    const laut = lautstaerke(name); if (!laut || this._stumm || !this.ac || this.ac.state === 'suspended' || (this.fern && !FERN.has(name))) return false;
    try {
      const a = this.ac, n = a.currentTime, wichtig = WICHTIG[name], signal = SIGNAL.has(name); this.stimmen = this.stimmen.filter((t) => t > n);
      const seit = n - (this.zuletzt[name] ?? -9); if (seit < (wichtig ? 0.4 : /^(hb|bund)-/.test(name) ? 0.35 : LUECKE)) return false;
      if (!wichtig && this.stimmen.length >= PLATZ + (signal ? 4 : 0)) return false; // Rest bleibt für Bosssignale, Durchbruch und Held
      const mal = wichtig || signal || KNOEPFE.has(name) || SCHWER.test(name) ? 1 : this.buendele(name.startsWith('treffer') || name === 'tot' ? 'treffer' : 'schar', n); if (!mal) return false;
      this.zuletzt[name] = n; let i = Math.floor(Math.random() * (FASSUNGEN - 1)); if (i >= (this.letzte[name] ?? 9)) i++; this.letzte[name] = i; // nie zweimal dieselbe Fassung
      const q = a.createBufferSource(), g = a.createGain(), seite = a.createStereoPanner?.(); const k = `${name}-${i}`, da = this.lager.get(k) ?? (this.werk.nebenher ? [0, 1, 2, 3].map((j) => this.lager.get(`${name}-${j}`)).find(Boolean) : this.puffer(name, i));
      if (da) q.buffer = da; q.playbackRate.value = wichtig ? 1 : 0.97 + Math.random() * 0.06;
      g.gain.value = laut * mal * (wichtig ? 1 : seit < 0.2 ? 0.6 : 1) * (1 - this.stimmen.length / PLATZ * 0.35); q.connect(g); let ende = g; if (seite && e?.x !== undefined) { seite.pan.value = Math.max(-0.7, Math.min(0.7, (e.x / this.breite - 0.5) * 1.3)); g.connect(seite); ende = seite; }
      ende.connect(KNOEPFE.has(name) ? this.bus.bedienung : wichtig || signal ? this.bus.kampf : this.menge); if (name === 'hammerhoch') this.hammer = g; // Noch keine Fassung fertig: Sie kommt nach, solange das noch zum Bild passt.
      if (da) q.start(n); else this.hole(name, i, true).then((p) => { if (a.currentTime - n < SPAET) { q.buffer = p; q.start(); } }).catch(() => {}); this.stimmen.push(n + (da?.duration ?? 0.5));
      if (wichtig) { const l = this.leiser.gain; l.cancelScheduledValues(n); l.setTargetAtTime(0.3, n, 0.05); l.setTargetAtTime(1, n + wichtig, 0.4); const m = this.menge.gain; m.cancelScheduledValues(n); m.setTargetAtTime(0.5, n, 0.04); m.setTargetAtTime(1, n + Math.min(1.2, wichtig), 0.3); }
      return true;
    } catch { return false; }
  }
}
export const ton = new Mischpult();
/** Klänge der neueren Gegner. Was hier fehlt, bleibt still. */
const KRAFT = { trommel: 'trommel', gestoert: 'abgewehrt', schub: 'schub', harzheilung: 'heilung', glut: 'zuendet', geloescht: 'geloescht', locken: 'lockruf', platte: 'platte', riss: 'glockenriss', hallbruch: 'hallbruch', hall: 'bronzehall', huelleweg: 'hallbruch', glockebricht: 'hallbruch', bluetenheilung: 'bluetenimpuls', bluetefaellt: 'bluetenfall' };
/** Ordnet jedem Spielereignis genau einen Klang zu: Schuss, Treffer und besiegter Gegner sind verschiedene Dinge. */
/** Klänge der Sonderfelder in den Grenzlanden. */
const GRENZKLANG = { wahl: 'kunst-waage', lore: 'kunst-ritt', lorenhalt: 'kunst-pol', rolle: 'kunst-pinsel', versiegelt: 'kunst-tinte', siegel: 'kunst-splitter', funke: 'kunst-funke', sporen: 'kunst-staub', kran: 'kunst-draht', abgesetzt: 'kunst-platte', glasstrahl: 'kunst-glas', waage: 'kunst-waage', licht: 'kunst-funkel' };
export function klangFuer(art, e) {
  if (art === 'grenz') return GRENZKLANG[e.was]; if (art === 'lehre') return `lehre-${e.k}`; if (art === 'umzug') return 'bau';
  if (art === 'ruhmvoll') return 'grosshorn'; if (art === 'grossruf') return `gross-${e.id}`; if (art === 'grossfolge') return `grossfolge-${e.id}`; if (art === 'grossende') return 'grossende'; if (art === 'grossschlag') return e.sturz ? 'grosstreffer-sturz' : e.id === 'ritt' ? 'treffer-magie' : `grosstreffer-${e.id}`;
  if (art === 'wacht') return `wacht-${e.id}`; if (['wachttalent', 'heldtalent'].includes(art)) return 'talentklang'; if (art === 'eid') return 'wacht-eid';
  if (art === 'heldenbau' || art === 'heldengabe') return `hb-${e.bau}`; if (art === 'kunst') return e.form === 'wumms' ? `wumms-${e.blitz ? 'blitz-' : e.funkelt ? 'funkelt-' : ''}${e.stark ?? 2}` : `kunst-${e.form}`; if (art === 'heldenbund') return `bund-${e.klang}`;
  if (e?.weg === 0 || e?.weg === 1) { if (art === 'schuss') return `${e.art}-${e.weg}`; if (['stampf', 'blitz'].includes(art)) return `${art}-${e.weg}`; } // jeder Meisterweg klingt anders
  if (art === 'kraft') return { regen: 'hb-falkenhorst', ring: 'hb-schildwall', strahl: 'hb-prismenturm', saeule: 'hb-gewittertrommel', wurf: 'hb-alchemistenpult', zacken: 'hb-dornenspalier' }[e.form]; if (art === 'bosskraft') return { brut: 'hb-dornenspalier', laehmung: 'hb-gewittertrommel', raserei: 'boss', nebel: 'hb-schildwall', bronzehall: 'hammerhoch', geweihbluete: 'bluetenimpuls' }[e.form]; if (art === 'gegnerkraft') return KRAFT[e.art]; if (art === 'zweiter') return 'heldda'; if (art === 'stein' || art === 'steinfund') return 'bund-kristall'; if (art === 'schuss') return e.daten?.schein ?? e.art; if (art === 'turmtreffer') return ['pfeil', 'frost'].includes(e.art) ? `treffer-${e.art}` : 'treffer-magie'; return art; }
