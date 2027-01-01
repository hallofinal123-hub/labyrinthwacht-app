// Forschung: Zweige, Wahlen, Rabatte und die Turmlehren. Ohne Grafik. Alle Zahlen stehen in daten/wellen.json unter `forschung` und `forschungsregeln`.
// Der Stand bleibt die einfache Liste `spiel.forschung` (Kennung und Stufe). Auch eine Wahl ist nur ein Eintrag mit Stufe, `gruppe` sagt, was sich ausschließt.
import { heldenrabatt } from './eigenheit.js';
const NAH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const nein = (grund) => ({ ok: false, grund });
/** Auf volle Gold, ohne dass 41,000001 zu 42 wird. */
const voll = (n) => Math.round(n - 1e-9);

export class Forschung {
  constructor(spiel) { this.spiel = spiel; this.d = spiel.daten.wellen.forschung; this.r = spiel.daten.wellen.forschungsregeln; this.teile = new WeakMap(); this.schuesse = 0; this.amTor = []; this.mauern = null; this.fertigWeg = false; this.umgezogen = false; }
  get stand() { return this.spiel.forschung; }
  n(k) { return this.stand[k] ?? 0; }
  /** Wert einer Forschung auf ihrer Stufe. */
  wert(k) { return this.n(k) * (this.d[k].wert ?? 0); }
  gruppe(g) { return Object.keys(this.d).filter((k) => this.d[k].gruppe === g); }
  gewaehlt(g) { return this.gruppe(g).filter((k) => this.n(k)); }

  // ---------- Erforschen ----------
  hoechstens(k) { const d = this.d[k]; return d.endlos ? Infinity : d.holz.length; }
  /** Preis der nächsten Stufe in Holz, 0 heißt fertig. */
  preis(k) { const d = this.d[k], n = this.n(k); return d.endlos ? d.endlos.holz + Math.floor(n / d.endlos.alle) * d.endlos.mehr : d.holz[n] ?? 0; }
  /** Wie viele aus einer Gruppe zugleich gelten dürfen. Turmlehren werden im Endlosspiel mehr. */
  plaetze(g) { return g !== 'lehre' ? 1 : this.r.lehren.frei + (this.spiel.endlos.an ? this.r.lehren.ab.filter((w) => this.welle >= w).length : 0); }
  /** Die Welle, die läuft oder als Nächstes kommt. */
  get welle() { return this.spiel.welle + (this.spiel.zustand === 'bauen' ? 1 : 0); }
  /** Was außer Holz im Weg steht, sonst null. */
  sperre(k) {
    const d = this.d[k], n = this.n(k), s = this.spiel; if (!d) return 'Das gibt es nicht'; if (!this.preis(k)) return 'Fertig erforscht';
    for (const [b, stufe] of Object.entries(d.braucht ?? {})) { const da = this.d[b] ? this.n(b) : Math.max(0, ...this.gruppe(b).map((q) => this.n(q))); if (da < stufe) return `Erst ${this.d[b]?.name ?? this.r.gruppen[b]}${stufe > 1 ? ` auf Stufe ${stufe}` : ''}`; }
    if ((d.endlos || n >= (d.spaetAb ?? Infinity)) && !s.endlos.an) return 'Ab Welle 31';
    if (d.gruppe && !n && this.gewaehlt(d.gruppe).length >= this.plaetze(d.gruppe)) { const mehr = d.gruppe === 'lehre' && this.r.lehren.ab.find((w) => !s.endlos.an || this.welle < w); return mehr ? `Weitere Lehre ab Welle ${mehr}` : d.gruppe === 'lehre' ? 'Alle Plätze sind belegt' : 'Du hast anders gewählt'; }
    return null;
  }
  erforsche(k) { const preis = this.d[k] && !this.sperre(k) ? this.preis(k) : 0, s = this.spiel; if (!preis || s.holz < preis) return false; s.holz -= preis; this.stand[k] = this.n(k) + 1; s.melde('forschung', { k }); return true; }

  /** Einmal je Partie dürfen alle Wahlen zurück, das Holz kommt voll wieder. Was keine Wahl ist, bleibt. */
  get neuwahlHindernis() { return this.stand.neuwahl ? 'Neu wählen geht nur einmal je Partie' : !Object.keys(this.d).some((k) => this.d[k].gruppe && this.n(k)) ? 'Du hast noch nichts gewählt' : this.spiel.zustand !== 'bauen' ? 'Nur zwischen den Wellen' : null; }
  waehleNeu() {
    const grund = this.neuwahlHindernis; if (grund) return nein(grund); let holz = 0;
    for (const k of Object.keys(this.d)) if (this.d[k].gruppe) { for (let i = 0; i < this.n(k); i++) holz += this.d[k].holz[i]; this.stand[k] = 0; }
    this.stand.neuwahl = 1; this.spiel.holz += holz; this.schuesse = 0; this.spiel.melde('forschung', { k: null }); return { ok: true, holz };
  }

  // ---------- Preise ----------
  /** Die einzige Stelle für Rabatte auf Gold. `was`: bauen, ausbau oder staerken. Forschung, Helden und Relikte zählen zusammen, höchstens `rabattMax`. */
  rabatt(was, ohneHelden = false) {
    const s = this.spiel; let n = was === 'bauen' ? this.wert('planung') : this.wert('werkzeug');
    if (!ohneHelden && was !== 'staerken') n += heldenrabatt(s, was === 'bauen' ? 'turm' : 'ausbau');
    if (was === 'ausbau' && !ohneHelden) n += Math.max(0, ...s.helden.map((h) => h.ausbauRabatt)) + s.relikte.wert('rabatt');
    return Math.min(this.r.rabattMax, n);
  }
  /** `ohneHelden` gilt für die Teile im Preis eines Kombi-Turms, sonst wäre er billiger als seine Teile. */
  bauen(gold, art, ohneHelden = false) { return art === 'barrikade' ? gold : voll(gold * (1 - this.rabatt('bauen', ohneHelden))); }

  // ---------- Baukunst ----------
  /** Steht der nächste Turm dieser Art gleich auf Stufe II? */
  fertigbau(art) { const s = this.spiel, d = s.daten.tuerme[art]; return !!this.n('fertigbau') && !this.fertigWeg && !!d && art !== 'barrikade' && !d.kombi; }
  umzugHindernis(t) { const s = this.spiel; return !this.n('umzug') ? 'Dafür brauchst du die Forschung Umzug' : !s.steht(t) || t.daten.held || t.art === 'barrikade' ? 'Das lässt sich nicht umziehen' : s.zustand !== 'bauen' ? 'Umziehen geht nur zwischen den Wellen' : this.umgezogen ? 'In dieser Bauphase ist schon ein Turm umgezogen' : null; }
  /** Darf der Turm dorthin? Steht dort eine Barrikade, tauschen beide den Platz. */
  pruefeUmzug(t, x, y) {
    const s = this.spiel, f = s.feld, grund = this.umzugHindernis(t); if (grund) return nein(grund); const alt = s.turmAuf(x, y); if (alt === t) return nein('Hier steht er schon');
    if (t.daten.boden) return alt || !f.innen(x, y) || f.sperre[f.i(x, y)] || f.zu[f.i(x, y)] ? nein(alt ? 'Hier steht schon etwas' : 'Hier kannst du nicht bauen') : { ok: true, fluss: f.fluss };
    if (alt) return alt.art === 'barrikade' ? { ok: true, fluss: f.fluss, alt } : nein('Hier steht schon ein Turm');
    const fluss = f.fluss; f.setze(t.kx, t.ky, false); const p = f.pruefe(x, y, []); f.setze(t.kx, t.ky, true, fluss); return p;
  }
  zieheUm(t, x, y) {
    const p = this.pruefeUmzug(t, x, y); if (!p.ok) return p; const s = this.spiel, f = s.feld, von = { kx: t.kx, ky: t.ky, x: t.x, y: t.y };
    if (p.alt) Object.assign(p.alt, von); else if (!t.daten.boden) { f.setze(t.kx, t.ky, false); f.setze(x, y, true); }
    Object.assign(t, { kx: x, ky: y, x: x + 0.5, y: y + 0.5, unter: null, fokus: null, rest: null }); for (const q of s.tuerme) if (q.vorbildOrt) delete q.vorbildOrt;
    this.umgezogen = true; this.mauern = null; s.front?.richteWege(); s.melde('umzug', { x: t.x, y: t.y, turm: t, alt: p.alt ?? null, von }); return { ok: true, turm: t };
  }
  /** Nach jeder geschafften Welle. */
  rundeVorbei() { this.fertigWeg = false; this.umgezogen = false; const r = this.r.holzextra, w = this.spiel.welle; if (w >= r.ab && (w - r.ab) % r.alle === 0) this.spiel.holz += r.holz; }

  // ---------- Kriegskunst ----------
  /** Waffenschule und Ewige Schmiede und der Wehrgang, als Faktor für einen Turm. */
  kraft(t) {
    let f = 1; for (const k of this.gruppe2.schule) if (this.stand[k] && this.d[k].typen.includes(t.daten.typ)) f += this.wert(k);
    if (this.stand.wehrgang) f *= 1 + this.wehrgang(t); return f;
  }
  get gruppe2() { return (this._g ??= { schule: this.gruppe('schule') }); }
  /** Zu welchen Grundtürmen ein Turm zählt. Ein Kombi-Turm zählt zu allen seinen Teilen, auch zu denen der Türme, die in seinen Sternen stecken. */
  ist(t, k) { let l = this.teile.get(t); if (!l) this.teile.set(t, l = new Set([t.art, ...(t.bund ?? [])].flatMap((a) => [a, ...(this.spiel.daten.tuerme[a]?.kombi ?? [])]))); return l.has(k); }
  eines(t, l) { for (const k of l) if (this.ist(t, k)) return true; return false; }

  /** Je Teil derselben zusammenhängenden Mauer, auch über Eck. */
  wehrgang(t) { const w = this.d.wehrgang; return t.daten.boden || t.daten.held ? 0 : Math.min(w.hoechstens, ((this.mauergroesse().get(t) ?? 1) - 1) * w.wert); }
  mauergroesse() {
    const l = this.spiel.tuerme; if (this.mauern && this.mauern.zahl === l.length && this.mauern.letzter === l.at(-1)) return this.mauern.groesse; const auf = new Map(l.filter((t) => !t.daten.boden).map((t) => [`${t.kx},${t.ky}`, t])), groesse = new Map();
    for (const t of auf.values()) { if (groesse.has(t)) continue; const teil = [t], da = new Set(teil); for (const q of teil) for (const [a, b] of NAH) { const n = auf.get(`${q.kx + a},${q.ky + b}`); if (n && !da.has(n)) { da.add(n); teil.push(n); } } for (const q of teil) groesse.set(q, teil.length); }
    this.mauern = { zahl: l.length, letzter: l.at(-1), groesse }; return groesse;
  }

  /** Faktor für einen direkten Turmtreffer. Verbraucht dabei, was nur einmal wirkt. `konto` ist der Turm, von dem der Schuss kommt, auch ein Spiegel. */
  treffer(t, g, konto) {
    const a = this.stand, s = this.spiel; let f = 1; if (!(a.erstschlag || a.gnadenstoss || a.kaeltebruch || a.amboss)) return f; const boss = g.daten.leben ? 0.5 : 1;
    if (a.erstschlag) { const m = g.erste ??= new Map(), um = m.get(konto); if (um === undefined) m.set(konto, s.zeit); if (um === undefined || (t.daten.strahl && s.zeit - um < this.d.erstschlag.strahl)) f *= 1 + this.d.erstschlag.wert * boss; }
    if (a.gnadenstoss && g.lp < g.maxLp * this.d.gnadenstoss.unter) f *= 1 + this.d.gnadenstoss.wert * boss;
    if (a.kaeltebruch && g.bremszeit > 0 && !(g.bruchAb > s.zeit) && this.ist(t, 'kanone')) { const d = this.d.kaeltebruch; f *= 1 + d.wert; g.bruchAb = s.zeit + d.pause; g.nach.bremse = null; s.klingeAb(g, 'bremse'); g.traege = 0; s.melde('lehre', { k: 'kaeltebruch', x: g.x, y: g.y, r: 0.7 }); }
    if (a.amboss && (g.betaeubt > 0 || g.haltBis > s.zeit || g.gezogenBis > s.zeit) && this.eines(t, this.d.amboss.tuerme)) { f *= 1 + this.d.amboss.wert; s.melde('lehre', { k: 'amboss', x: g.x, y: g.y, r: 0.5 }); }
    return f;
  }
  /** Nach einem direkten Treffer: Zündfunke. Der Schaden gehört dem, der vergiftet hat. */
  nachTreffer(t, g) {
    if (!this.stand.zuendfunke || g.weg || !(g.giftzeit > 0.3) || g.funkeAb > this.spiel.zeit || !this.eines(t, this.d.zuendfunke.tuerme)) return;
    const s = this.spiel, d = this.d.zuendfunke, n = g.gift * g.giftzeit * d.wert, turm = g.giftTurm, held = turm ? null : g.giftHeld ?? s.haupt, vor = s.urheber, p = { x: g.x, y: g.y };
    g.funkeAb = s.zeit + d.pause; g.nach.gift = null; s.klingeAb(g, 'gift'); s.urheber = turm; const e = s.schade(g, n, 'zauber', held, true); s.urheber = vor; if (turm) turm.summe += e; s.melde('lehre', { k: 'zuendfunke', ...p, r: 0.8, flug: !!g.daten.flug });
  }
  /** Zählt die Schüsse der Schützen. Beim vollen Köcher regnet es auf die dichteste Gruppe. */
  schuss(t) {
    if (!this.stand.pfeilregen || !this.eines(t, this.d.pfeilregen.tuerme)) return; const d = this.d.pfeilregen, s = this.spiel; if (++this.schuesse < d.jeder) return;
    const l = s.gegner.aktiv.filter((g) => s.zielbar(g) && !g.daten.ding); let ort = null, da = 0; for (const g of l) { let n = 0; for (const q of l) if (Math.hypot(q.x - g.x, q.y - g.y) <= d.radius) n++; if (n > da) { da = n; ort = { x: g.x, y: g.y }; } } if (!ort) return;
    this.schuesse = 0; const m = s.turmSchaden(t) * d.wert, vor = s.urheber; s.urheber = t; for (const g of l) if (!g.weg && Math.hypot(g.x - ort.x, g.y - ort.y) <= d.radius) t.summe += s.schade(g, m, 'stich', null, false, t.edel); s.urheber = vor; s.melde('lehre', { k: 'pfeilregen', ...ort, r: d.radius });
  }
  /** Einmal je Takt: Wer steht kurz vor dem Ausgang? */
  takt() { const s = this.spiel; if (!this.stand.letztewache) { if (this.amTor.length) this.amTor = []; return; } const vor = this.amTor.length; this.amTor = s.gegner.aktiv.filter((g) => g.rest <= this.d.letztewache.felder && s.zielbar(g) && !g.daten.ding); if (!vor && this.amTor.length && !(this.rufAb > s.zeit)) { const g = this.amTor[0]; this.rufAb = s.zeit + 6; s.melde('lehre', { k: 'letztewache', x: g.x, y: g.y, r: 1.4 }); } }
  tempo(t) { const s = this.spiel; if (!this.amTor.length) return 0; const r = s.reichweite(t); return this.amTor.some((g) => !g.weg && (!g.daten.flug || t.daten.luft) && Math.hypot(g.x - t.x, g.y - t.y) <= r) ? this.d.letztewache.wert : 0; }

  // ---------- Speichern ----------
  sichere() { const o = { ...(this.fertigWeg ? { fertig: 1 } : {}), ...(this.umgezogen ? { umzug: 1 } : {}), ...(this.schuesse ? { schuesse: this.schuesse } : {}) }; return Object.keys(o).length ? { forschungslauf: o } : {}; }
  lade(d) { this.fertigWeg = !!d?.fertig; this.umgezogen = !!d?.umzug; this.schuesse = Math.max(0, Math.floor(d?.schuesse ?? 0)) || 0; this.mauern = null; }
}
