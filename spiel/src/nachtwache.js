// Die Nachtwache: leitet Licht, Bewegung und Klang der Umgebung aus dem Spielverlauf ab.
// Liest den Spielstand nur und verändert ihn nie. Kennt weder Szene noch Browser, damit es sich prüfen lässt.

/** So viele Wegfelder vor dem Ziel zählen als letzte Kurve. */
export const LETZTE = 4;
const MORGEN = 14, zu = (a, b, dt, traege) => a + (b - a) * (1 - Math.exp(-dt / traege)), klemm = (x) => Math.min(1, Math.max(0, x)), weich = (x) => { const t = klemm(x); return t * t * (3 - 2 * t); };
const zufall = (a, b) => a + Math.random() * (b - a);

/** Was in der Ruhe zu hören ist. ruf: Tier, dem manchmal ein zweites antwortet. beiwerk: [Klang, frühestens, spätestens] in Sekunden. gefahr: [Klang, nach Sekunden] beim Wellenstart. */
export const SZENE = {
  wald: { ruf: 'drossel', bricht: true, beiwerk: [['holzklopfen', 28, 70]] },
  frost: { ruf: 'schneefink', beiwerk: [['flugschnee', 22, 50]], gefahr: ['eisriss', 1.9] },
  duene: { beiwerk: [['rascheln', 16, 44]], gefahr: ['luftzug', 0.5] },
  glut: { beiwerk: [['glutknacken', 12, 38]], gefahr: ['steinknirschen', 0.6] },
  moor: { ruf: 'unke', bricht: true, beiwerk: [['tropfen', 11, 30]] },
  klamm: { ruf: 'drossel', bricht: true, beiwerk: [['tropfen', 9, 26]] },
  herbst: { ruf: 'kraehe', beiwerk: [['dorfglocke', 34, 80]], gefahr: ['gaense', 0.25] },
  sterne: { ruf: 'glasklang', beiwerk: [['glasklang', 14, 40]], gefahr: ['summen', 0.4] },
  kueste: { ruf: 'moewe', bricht: true, beiwerk: [['tau', 13, 41]], gefahr: ['stegholz', 1.6] },
};

/** Böen mit langen ruhigen Abschnitten: drei träge Schwingungen, die nie zusammen von vorn beginnen. */
export const boe = (t) => weich((Math.sin(t * 0.21) + Math.sin(t * 0.137 + 1.3) + Math.sin(t * 0.083 + 4) - 0.35) / 1.5);

/** Steht der Treffer wirklich in der letzten Kurve? Liefert den restlichen Weg vom Treffer zum Ziel und seine Länge, sonst null. */
export function letzteKurve(feld, g) {
  if (!g || !Number.isFinite(g.rest) || g.rest > LETZTE || !(g.etappe < feld.etappen.length)) return null;
  const punkte = [[g.x - 0.5, g.y - 0.5]], am = (k, e) => k === feld.i(...feld.etappen[e]); let k = g.flug ? Math.floor(g.y) * feld.b + Math.floor(g.x) : g.zielKachel, e = g.etappe;
  if (g.flug && (!feld.endet(e) || feld.zu[k] || feld.rest(e, k) > LETZTE)) return null; // Flieger nur, wenn sie über den letzten Pflastersteinen fallen
  for (let n = 0; n <= LETZTE + 2; n++) {
    if (!(k >= 0)) return null; punkte.push([k % feld.b, Math.floor(k / feld.b)]); if (feld.endet(e) && am(k, e)) return { punkte, weit: g.flug ? feld.rest(g.etappe, Math.floor(g.y) * feld.b + Math.floor(g.x)) : g.rest };
    if (am(k, e) && ++e >= feld.etappen.length) return null; k = feld.fluss[e].naechste[k];
  }
  return null;
}

export class Nachtwache {
  /** auf(was, ...) meldet, was Klang und Bild tun sollen: ruf, abbruch, gefahr. */
  constructor(auf = () => {}) { this.auf = auf; this.uhr = 0; this.tore = [0, 0]; this.klang = { wind: 1, grund: 1, feuer: 1, musik: 1, raum: 1 }; this.beginne(null); }

  /** Neue Partie oder geladener Stand: alles steht sofort auf seinem Wert, damit ein Stand vertraut aussieht. */
  beginne(spiel, ort = this.ort) {
    this.spiel = spiel; this.ort = ort; this.szene = SZENE[ort] ?? {}; this.zustand = spiel?.zustand; this.gefahr = spiel?.zustand === 'welle' ? 1 : 0; this.dicht = this.boss = 0; this.schaden = this.gedaempft = false; this.letzter = this.rettung = null;
    this.auftakt = 0; this.ruht = 99; this.plan = { feuer: 0, grund: 0, wind: 0 }; this.tier = zufall(5, 12); this.antwort = 0; this.nachspiel = 0; this.beiwerk = (this.szene.beiwerk ?? []).map(([, a, b]) => zufall(a * 0.5, b)); this.musikuhr = 0; this.tore.fill(0);
    [this.tag, this.morgen] = this.fortschritt(); this.misch(0, true);
  }

  /** Wie weit der Abend ist: [0 Spätnachmittag bis 1 blaue Stunde, erster heller Streifen im Endlosspiel]. */
  fortschritt() {
    const s = this.spiel; if (!s) return [0, 0]; const n = s.auftrag?.wellen ?? s.daten.wellen.wellen.length, w = s.welle;
    return [klemm(w / n), s.endlos?.an ? klemm((w - n) / MORGEN) : 0];
  }

  melde(art, e) {
    const s = this.spiel; if (!s) return;
    if (art === 'tot') this.letzter = { x: e.x, y: e.y, rest: e.rest, etappe: e.etappe, zielKachel: e.zielKachel, flug: !!e.daten?.flug };
    else if (art === 'leck') { this.schaden = true; this.letzter = null; }
    else if (art === 'eid' || art === 'stadtschild') this.letzter = null; // aufgehalten, aber nicht besiegt
    else if (art === 'welle') this.starte(s);
    else if ((art === 'bonus' && !e.frueh) || (art === 'ende' && s.zustand === 'gewonnen')) this.schliesse(s);
  }

  starte(s) {
    while (this.tore.length < s.feld.starts.length) this.tore.push(0); if (s.front) this.aktiv = this.gefahr > 0.5 && this.aktiv ? this.aktiv : new Set();
    if (!this.offen) { this.schaden = false; this.letzter = null; } this.offen = true; this.gedaempft = false;
    if (this.rettung) this.rettung.weg = true; // die nächste Welle hat Vorrang
    if (this.gefahr < 0.5) { this.auftakt = 1; this.auf('abbruch', this.szene.bricht ? this.szene.ruf : null); if (this.szene.gefahr) this.nachspiel = this.szene.gefahr[1]; this.auf('gefahr'); }
    // Welche Tore gleich öffnen, folgt aus der Reihenfolge, in der das Spiel sie bedient.
    const n = s.feld.starts.length, k = Math.min(n, s.plan.length); this.aktiv = this.gefahr > 0.5 && this.aktiv ? this.aktiv : new Set(); if (s.front) { for (const p of s.plan) this.aktiv.add(s.feld.tore.indexOf(s.feld.routeNr(p.route).tor)); return; } for (let i = 0; i < k; i++) this.aktiv.add((s.nummer + 1 + i) % n);
  }

  schliesse(s) {
    this.offen = false; this.gedaempft = this.schaden; const kurve = !this.schaden && letzteKurve(s.feld, this.letzter); this.letzter = null; this.ruht = 0; this.antwort = 0;
    if (kurve) this.rettung = { ...kurve, uhr: 0, staerke: 0, reicht: 0 };
    const erst = zufall(0.4, 1.2), dann = erst + zufall(0.5, 1.8), wind = dann + zufall(1.4, 3.4), mal = this.schaden ? 2.2 : 1, feuer = !!kurve || Math.random() < 0.6;
    this.plan = { feuer: (feuer ? erst : dann) * mal, grund: (feuer ? dann : erst) * mal, wind: wind * mal };
    this.tier = this.schaden ? zufall(28, 45) : wind + (Math.random() < 0.7 ? zufall(1.5, 6) : zufall(16, 30)); this.beiwerk = (this.szene.beiwerk ?? []).map(([, a, b]) => wind + zufall(a, b)); this.musikuhr = -4;
  }

  /** Einmal je Bild. dt ist echte Zeit, damit Wind und Tiere auch bei hohem Spieltempo natürlich bleiben. In der Pause steht alles. */
  schritt(spiel, ort, dt, { steht = false, ruhig = false } = {}) {
    if (spiel !== this.spiel || ort !== this.ort) this.beginne(spiel, ort); if (steht) return; const s = spiel, welle = s.zustand === 'welle'; this.uhr += dt; this.ruhig = ruhig;
    this.gefahr = zu(this.gefahr, welle ? 1 : 0, dt, welle ? 0.8 : 2.6); if (!welle && this.gefahr < 0.01) this.gefahr = 0; if (welle && this.gefahr > 0.99) this.gefahr = 1;
    this.dicht = zu(this.dicht, klemm((s.gegner.aktiv.length + s.schuesse.aktiv.length * 0.5) / 34), dt, 1.4);
    let holt = false; for (const g of s.gegner.aktiv) if (g.k?.hall && !g.weg) { holt = true; break; } this.boss = zu(this.boss, holt ? 1 : 0, dt, holt ? 0.22 : 0.7);
    const [tag, morgen] = this.fortschritt(); this.tag = zu(this.tag, tag, dt, 7); this.morgen = zu(this.morgen, morgen, dt, 7);
    for (let i = 0; i < this.tore.length; i++) this.tore[i] = zu(this.tore[i], welle && this.aktiv?.has(i) ? 1 : 0, dt, welle ? 0.5 : 2);
    this.auftakt = Math.max(0, this.auftakt - dt / 2.4); this.ruht += dt; this.leuchte(dt); if (this.nachspiel > 0 && (this.nachspiel -= dt) <= 0) this.auf('ruf', this.szene.gefahr[0], 0.75);
    if (!welle && !s.vorbei) this.horche(dt); this.misch(dt);
  }

  /** Rettungsmoment: der Schein reicht einmal bis zum letzten Treffer und kehrt zurück. */
  leuchte(dt) {
    const r = this.rettung; if (!r) return; r.uhr += dt; if (r.weg) { r.staerke -= dt * 3; if (r.staerke <= 0) this.rettung = null; return; }
    const hin = weich(r.uhr / 1.3), zurueck = weich((r.uhr - 2.1) / 1.9); r.reicht = this.ruhig ? r.weit : r.weit * hin * (1 - zurueck); r.staerke = weich(r.uhr / 0.7) * (1 - weich((r.uhr - (this.ruhig ? 2.1 : 3)) / 1.1)); if (r.uhr > 4.2) this.rettung = null;
  }

  /** Einzelne Rufe und Geräusche in der Ruhe, mit unregelmäßigen Pausen und manchmal gar nicht. */
  horche(dt) {
    const l = this.szene, seite = this.seite ?? 0.6; if (this.antwort > 0 && (this.antwort -= dt) <= 0) this.auf('ruf', l.ruf, 0.6, -seite);
    if ((this.tier -= dt) <= 0) { if (l.ruf) { this.seite = Math.random() < 0.5 ? -0.6 : 0.6; this.auf('ruf', l.ruf, 1, this.seite); if (this.ruht < 25 || Math.random() < 0.35) this.antwort = zufall(1.6, 3); } this.tier = zufall(14, 48); }
    (l.beiwerk ?? []).forEach(([was, a, b], i) => { if ((this.beiwerk[i] -= dt) > 0) return; this.beiwerk[i] = zufall(a, b); if (!this.gedaempft && Math.random() < 0.85) this.auf('ruf', was, 0.8, zufall(-0.6, 0.6)); });
  }

  /** Lautstärken der Umgebungsschichten. Nach der Welle kommen sie nacheinander zurück. */
  misch(dt, sofort = false) {
    const k = this.klang, da = (n) => weich((this.ruht - this.plan[n]) / 2.2), leise = this.gedaempft ? 0.55 : 1, still = 1 - 0.85 * this.boss, eng = 1 - 0.6 * this.dicht, welle = this.spiel?.zustand === 'welle';
    const ziel = welle ? { wind: 0.4 * eng + 0.75 * weich(this.auftakt * 1.6), grund: 0.5 * eng, feuer: 0.22 * eng, musik: 1 } : { wind: da('wind') * leise * (0.42 + 0.58 * boe(this.uhr)), grund: da('grund') * leise, feuer: da('feuer') * (this.rettung ? 1.3 : leise), musik: 1 };
    // Musik in der Baupause: ein Durchgang, dann lange nur die Umgebung.
    this.musikuhr = welle ? 0 : this.musikuhr + dt; if (!welle) { const q = this.musikuhr % 130; ziel.musik = (this.musikuhr < 0 ? 0 : weich(q / 6) * (1 - weich((q - 48) / 10)) + (sofort && this.musikuhr === 0 ? 1 : 0)) * (this.gedaempft ? 0.5 : 1); }
    for (const n of ['wind', 'grund', 'feuer']) { ziel[n] *= still; k[n] = sofort ? ziel[n] : zu(k[n], ziel[n], dt, welle ? 0.35 : 0.8); } k.musik = sofort ? ziel.musik : zu(k.musik, ziel.musik, dt, welle ? 0.2 : 1.2); k.raum = 1 - 0.55 * this.boss;
  }

  /** Wie stark sich der Rand bewegt: in der Ruhe Böen, im dichten Kampf fast nichts. */
  get rand() { return (1 - 0.7 * this.dicht) * (1 - 0.5 * this.boss); }
}
