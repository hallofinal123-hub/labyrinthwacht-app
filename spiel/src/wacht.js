// Befehle der Wacht: Was der Spieler selbst tun kann, unabhängig vom gelenkten Helden. Ohne Grafik.
// Alle Zeiten sind Restzeiten in Spielsekunden und laufen nur im Kampf. Nichts hängt an der Uhr des Geräts oder an Spiel.zeit, die auch in der Bauphase steigt.
import { trifftArt } from './zielkunst.js';
import { bereinige, finde, hindernis as sperrt } from './talente.js';

/** So klein ist nach vielen Schritten der Rest einer abgelaufenen Zeit. */
const NULL = 1e-9;
const sek = (n) => `${Math.ceil(n - NULL)} s`;
const boss = (g) => !!g.daten.leben;

export class Wacht {
  constructor(spiel) {
    this.spiel = spiel; this.d = spiel.daten.wacht; this.energie = this.d.energie.start; this.abgerechnet = 0; // letzte Welle, für die es Energie gab
    this.sperre = 0; this.uhr = {}; this.benutzt = {}; this.grossAb = 0; this.talente = []; this.umgelernt = false; this.laeuft = {}; this.zaehler = { einsaetze: {}, heilung: 0, verschenkt: 0, schuesse: 0, bosszeit: 0, gerettet: 0 };
    this.rechne();
  }

  // ---------- Talente ----------
  /** Punkte gibt es nach festen Wellen, höchstens sieben. */
  punkteBei(welle) { return this.d.punkteNach.filter((w) => w <= welle).length; }
  get punkte() { return this.punkteBei(this.abgerechnet); }
  get frei() { return this.punkte - this.talente.length; }
  /** Nach welcher Welle der nächste Punkt kommt, sonst null. */
  get naechsterPunkt() { return this.d.punkteNach.find((w) => w > this.abgerechnet) ?? null; }
  lage(punkte = this.punkte) { return { punkte, sperre: (k) => (k.tut.macht && this.abgerechnet < this.d.gross.abWelle ? `Erst nach Welle ${this.d.gross.abWelle}` : null) }; }
  talentHindernis(id, auswahl = this.talente) { return sperrt(this.d, auswahl, id, this.lage()) ?? (this.spiel.zustand === 'bauen' ? null : 'Nur zwischen den Wellen'); }
  lerne(id) { const grund = this.talentHindernis(id); if (grund) return { ok: false, grund }; this.talente.push(id); this.rechne(); this.spiel.melde('wachttalent', { id }); return { ok: true }; }
  /** Einmal je Partie darf alles neu verteilt werden. Energie, Abklingzeiten und die Sperre der großen Macht bleiben. */
  umlernHindernis(neu = null) {
    if (this.umgelernt) return 'Umlernen geht nur einmal je Partie'; if (!this.talente.length) return 'Es ist noch nichts verteilt'; if (this.spiel.zustand !== 'bauen') return 'Nur zwischen den Wellen';
    return neu && bereinige(this.d, neu, this.lage()).auswahl.length !== neu.length ? 'Diese Auswahl geht nicht zusammen' : null;
  }
  lerneUm(neu) { const grund = this.umlernHindernis(neu); if (grund) return { ok: false, grund }; this.talente = bereinige(this.d, neu, this.lage()).auswahl; this.umgelernt = true; this.rechne(); this.spiel.melde('wachttalent', { id: null }); return { ok: true }; }
  /** Was eine Auswahl insgesamt bewirkt. */
  wirkung(auswahl = this.talente) {
    const w = { kosten: {} }; for (const id of auswahl) { const { kosten = {}, ...rest } = finde(this.d, id)?.knoten.tut ?? {}; for (const [k, n] of Object.entries(kosten)) w.kosten[k] = (w.kosten[k] ?? 0) + n; Object.assign(w, rest); } return w;
  }
  rechne() { this.w = this.wirkung(); }
  /** Die große Macht, die der Schlussstein freischaltet. */
  get macht() { return this.w.macht ?? null; }

  // ---------- Befehle ----------
  /** Werte eines Befehls samt Talenten. */
  befehl(id, w = this.w) {
    const f = this.d.befehle[id]; if (!f) { const m = this.d.maechte[id]; return m ? { ...m, id, gross: true, kosten: this.d.gross.kosten } : null; }
    return { ...f, id, kosten: f.kosten + (w.kosten[id] ?? 0), ...(id === 'schnellfeuer' ? w.takt : {}) };
  }
  /** Türme, die Schnellfeuer und Donnerbefehl hören: normale Angriffstürme. Ein Spiegel folgt ohnehin seinem Vorbild. */
  geeignet(t) { const d = t.daten; return !!d.typ && !d.wachen && !d.held && !d.boden; }
  /** Lässt sich der Gegner gerade anhalten, und hielte ihn das länger auf als das, was schon wirkt? */
  haltbar(g, dauer) { const s = this.spiel; return s.zielbar(g) && !g.daten.immun && (boss(g) ? g.schutzBis <= s.zeit && dauer / 2 > g.betaeubt : dauer > g.betaeubt); }

  /** Wen oder was der Befehl jetzt träfe. Ändert nichts. `grund` steht da, wenn es niemanden gibt. */
  vorschau(id) {
    const s = this.spiel, f = this.befehl(id), l = s.gegner.aktiv;
    if (id === 'stillstand') { const ziele = l.filter((g) => this.haltbar(g, f.dauer)); return { ziele, n: ziele.length, grund: 'Gerade ist kein Gegner aufzuhalten.' }; }
    if (id === 'lebenswelle') { const da = s.helden.filter((h) => h.lebt), ziele = da.filter((h) => h.lp < h.maxLp - 0.5); return { ziele, n: ziele.length, grund: da.length ? 'Alle Helden sind gesund.' : 'Kein lebender Held.' }; }
    if (id === 'schnellfeuer') { const ziele = s.tuerme.filter((t) => this.geeignet(t)); return { ziele, n: ziele.length, grund: 'Es steht kein Angriffsturm.' }; }
    if (id === 'sanduhr') { const ziele = l.filter((g) => s.zielbar(g) && !g.daten.immun); return { ziele, n: ziele.length, grund: 'Gerade ist kein Gegner aufzuhalten.' }; }
    if (id === 'donner') { const ziele = this.donnerliste(f); return { ziele, n: ziele.length, grund: 'Kein Turm hat gerade ein Ziel.' }; }
    return { ziele: [], n: 1, grund: '' };
  }

  /** Warum ein Befehl gerade nicht geht: { art, grund }, sonst null. */
  hindernis(id) {
    const s = this.spiel, f = this.befehl(id); if (!f || (f.gross && this.macht !== id)) return { art: 'fehlt', grund: 'Noch nicht freigeschaltet' };
    if (s.zustand !== 'welle') return { art: 'ruhe', grund: 'Erst wenn eine Welle läuft' };
    if (f.gross && s.welle < this.grossAb) return { art: 'benutzt', grund: `Wieder ab Welle ${this.grossAb}` };
    if (this.benutzt[id] === s.welle) return { art: 'benutzt', grund: 'In dieser Welle schon eingesetzt' };
    if (this.uhr[id] > 0) return { art: 'abkling', grund: `Noch ${sek(this.uhr[id])}` };
    if (this.sperre > 0) return { art: 'sperre', grund: `Gleich wieder, noch ${sek(this.sperre)}` };
    if (this.energie < f.kosten) return { art: 'energie', grund: `Noch ${f.kosten - this.energie} Energie · nächste Welle +${this.d.energie.jeWelle}` };
    const v = this.vorschau(id); return v.n ? null : { art: 'ziel', grund: v.grund };
  }

  /** Gibt einen Befehl. Bezahlt wird erst, wenn alles geprüft ist, und dann alles auf einmal. */
  wirke(id) {
    const h = this.hindernis(id); if (h) return { ok: false, ...h };
    const s = this.spiel, f = this.befehl(id), e = this[`tu_${id}`](f, this.vorschau(id));
    this.energie -= f.kosten; this.benutzt[id] = s.welle; this.sperre = this.d.sperre; if (f.gross) this.grossAb = s.welle + this.d.gross.pause; else this.uhr[id] = f.abkling;
    this.zaehler.einsaetze[id] = (this.zaehler.einsaetze[id] ?? 0) + 1; s.melde('wacht', { id, f, ...e }); return { ok: true, ...e };
  }

  tu_stillstand(f, { ziele }) {
    const s = this.spiel, w = this.w, vorn = [...ziele].filter((g) => !boss(g)).sort((a, b) => a.rest - b.rest), lang = new Set(vorn.slice(0, w.vorhut?.ziele ?? 0));
    for (const g of ziele) { const dauer = f.dauer + (lang.has(g) ? w.vorhut.mehr : 0), vor = g.betaeubt; s.betaeube(g, dauer); if (boss(g)) this.zaehler.bosszeit += g.betaeubt - vor; else if (w.eisrand) s.bremse(g, 1 - w.eisrand.bremse, g.betaeubt + w.eisrand.dauer); }
    if (w.nachsicht) this.marken = { nr: new Set([...ziele].sort((a, b) => a.rest - b.rest).slice(0, w.nachsicht.ziele).map((g) => g.nr)), rest: w.nachsicht.dauer };
    this.laeuft.stillstand = { rest: f.dauer, n: ziele.length }; return { n: ziele.length, bosse: ziele.filter(boss).length, orte: ziele.map((g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug, dauer: g.betaeubt })), text: `${ziele.length} Gegner angehalten` };
  }

  tu_lebenswelle(f) {
    const w = this.w, orte = []; let summe = 0;
    for (const h of this.spiel.helden) if (h.lebt) {
      const soll = h.maxLp * (f.anteil + (w.notverband && h.lp < h.maxLp * w.notverband.unter ? w.notverband.mehr : 0)), vor = h.lp; h.heile(soll); const n = h.lp - vor; summe += n; this.zaehler.heilung += n; this.zaehler.verschenkt += soll - n;
      if (n > 0.5) { orte.push({ x: h.x, y: h.y, summe: n }); if (w.sammeln) h.fuelleMana(h.maxMana * w.sammeln.mana); if (h.lp > h.maxLp * h.regeln.notAb) h.not = false; }
      if (w.nachsorge) (this.laeuft.nachsorge ??= []).push({ h, rest: w.nachsorge.dauer, je: h.maxLp * w.nachsorge.anteil / w.nachsorge.dauer });
    }
    return { n: orte.length, summe, orte, text: `+${Math.round(summe)} Leben` };
  }

  tu_schnellfeuer(f, { ziele }) { this.laeuft.schnellfeuer = { rest: f.dauer, dauer: f.dauer, tempo: f.tempo, weite: this.w.weite ?? 0, n: ziele.length }; return { n: ziele.length, dauer: f.dauer, orte: ziele.map((t) => ({ x: t.x, y: t.y })), text: `${ziele.length} ${ziele.length > 1 ? 'Türme schießen' : 'Turm schießt'} schneller` }; }

  tu_sanduhr(f, { ziele }) { for (const g of ziele) this.spiel.bremse(g, 1 - (boss(g) ? f.boss : f.bremse), f.dauer); this.laeuft.sanduhr = { rest: f.dauer, dauer: f.dauer, n: ziele.length }; return { n: ziele.length, dauer: f.dauer, orte: ziele.map((g) => ({ x: g.x, y: g.y, flug: !!g.daten.flug })), text: `${ziele.length} Gegner gebremst` }; }
  tu_eid(f) { this.laeuft.eid = { rest: f.dauer, dauer: f.dauer }; const l = this.spiel.feld.zielorte; return { n: 1, dauer: f.dauer, orte: l.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5 })), text: `${l.length > 1 ? 'Beide Ziele' : 'Ausgang'} ${f.dauer} s geschützt` }; }
  /** Fängt den ersten normalen Durchbruch ab. Wird gefragt, bevor ein Leben verloren geht. */
  faengt(g) { const e = this.laeuft.eid; if (!e || boss(g)) return false; delete this.laeuft.eid; this.zaehler.gerettet++; this.spiel.melde('eid', { x: g.x, y: g.y }); return true; }

  /** Der vorderste Gegner, den dieser Turm treffen darf. */
  vorderster(t, voll = () => false) { const s = this.spiel, r = s.reichweite(t); let z = null; for (const g of s.gegner.aktiv) if (s.zielbar(g) && !voll(g) && trifftArt(t.daten, g) && !(g.daten.immun && t.daten.typ === 'magie' && !t.edel.durch) && s.trifftBei(t, g, r) && (!z || g.rest < z.rest)) z = g; return z; }
  donnerliste(f) {
    const s = this.spiel, je = new Map(), voll = (g) => (je.get(g.nr) ?? 0) >= f.jeZiel, l = [];
    for (const t of s.tuerme.filter((q) => this.geeignet(q) && !(q.lahmBis > s.zeit)).map((q) => [q, s.turmSchaden(q)]).sort((a, b) => b[1] - a[1]).map(([q]) => q)) { if (l.length >= f.tuerme) break; const g = this.vorderster(t, voll); if (!g) continue; je.set(g.nr, (je.get(g.nr) ?? 0) + 1); l.push({ t, g, nr: g.nr }); } return l;
  }
  tu_donner(f, { ziele }) { this.laeuft.donner = { liste: ziele, uhr: 0, f, je: new Map(), rest: ziele.length * f.takt }; return { n: ziele.length, orte: ziele.map(({ t }) => ({ x: t.x, y: t.y })), text: `${ziele.length} ${ziele.length > 1 ? 'Türme feuern' : 'Turm feuert'}` }; }
  donnere(dt) {
    const s = this.spiel, d = this.laeuft.donner; d.uhr -= dt;
    while (d.uhr <= NULL && d.liste.length) {
      d.uhr += d.f.takt; const { t, g, nr } = d.liste.shift(); if (!s.steht(t)) continue; const voll = (q) => (d.je.get(q.nr) ?? 0) >= d.f.jeZiel, z = g.nr === nr && s.zielbar(g) && !voll(g) ? g : this.vorderster(t, voll); if (!z) continue;
      // Nur Schaden: keine Beigaben, keine Meisterkraft, kein Spiegel und kein Ereignis, das etwas Weiteres auslöst.
      d.je.set(z.nr, (d.je.get(z.nr) ?? 0) + 1); t.rueck = 1; t.winkel = Math.atan2(z.y - t.y, z.x - t.x); s.melde('donnerschuss', { von: t, x: z.x, y: z.y, flug: !!z.daten.flug }); s.urheber = t; t.summe += s.schade(z, s.turmSchaden(t) * d.f.anteil, t.daten.typ, null, false, t.edel);
    } if (!d.liste.length) delete this.laeuft.donner;
  }

  // ---------- Was Türme fragen ----------
  /** Zuschlag auf den Grundtakt. Kommt zu allen anderen Boni dazu, statt sie zu vervielfachen. */
  tempo(t) { const f = this.laeuft.schnellfeuer; return f && this.geeignet(t) ? f.tempo : 0; }
  /** Weitsicht: nur für Türme, die über Entfernung schießen. */
  weite(t) { const f = this.laeuft.schnellfeuer; return f?.weite && this.geeignet(t) && !t.daten.stampft ? f.weite : 0; }
  /** Nachsicht: Türme mit der üblichen Zielwahl nehmen empfohlene Ziele zuerst. */
  vorrang(t, g) { return this.marken && t.ziel === 'erster' && this.marken.nr.has(g.nr) ? 500 : 0; }

  // ---------- Zeit ----------
  /** Läuft einmal je Simulationsschritt im Kampf, nachdem die Türme geschossen haben. */
  schritt(dt) {
    const l = this.laeuft; if (this.sperre > 0 && (this.sperre -= dt) <= NULL) this.sperre = 0; for (const k in this.uhr) if (this.uhr[k] > 0 && (this.uhr[k] -= dt) <= NULL) this.uhr[k] = 0;
    if (this.marken && (this.marken.rest -= dt) <= NULL) this.marken = null;
    if (l.nachsorge) { for (const n of l.nachsorge) { const vor = n.h.lp; n.h.heile(n.je * Math.min(dt, n.rest)); this.zaehler.heilung += n.h.lp - vor; n.rest -= dt; } l.nachsorge = l.nachsorge.filter((n) => n.rest > NULL && n.h.lebt); if (!l.nachsorge.length) delete l.nachsorge; }
    if (l.donner) this.donnere(dt); for (const k of ['stillstand', 'schnellfeuer', 'sanduhr', 'eid']) if (l[k] && (l[k].rest -= dt) <= NULL) { delete l[k]; this.spiel.melde('wachtende', { id: k }); }
    this.rechneAb();
  }
  /** Ruhe auf dem Feld: Was nur eine Zeit lang wirkt, endet. Abklingzeiten und die gemeinsame Sperre nehmen ihren Rest mit. */
  beende() { this.laeuft = {}; this.marken = null; this.rechneAb(); }
  /** Je vollständig geschaffter Welle genau einmal Energie. Früh gerufene Wellen zählen erst, wenn von ihnen niemand mehr da ist. */
  rechneAb() { const s = this.spiel; if (s.leben <= 0 || this.abgerechnet >= s.welle) return; for (const bis = s.abgeschlossen; this.abgerechnet < bis;) { this.abgerechnet++; this.energie = Math.min(this.d.energie.max, this.energie + this.d.energie.jeWelle); if (this.d.punkteNach.includes(this.abgerechnet)) this.spiel.melde('wachtpunkt', {}); if (s.daten.spaet?.regeln.wellen.includes(this.abgerechnet + 1) && s.helden.some((h) => h.talent.wellen_.length)) this.spiel.melde('spaetpunkt', { nr: s.daten.spaet.regeln.wellen.indexOf(this.abgerechnet + 1) + 1 }); } }

  // ---------- Speichern, nur zwischen den Wellen ----------
  sichere() { const { energie, abgerechnet, sperre, uhr, benutzt, grossAb, talente, umgelernt } = this, rund = (n) => Math.round(n * 1000) / 1000; return { wacht: { energie, abgerechnet, sperre: rund(sperre), uhr: Object.fromEntries(Object.entries(uhr).filter(([, n]) => n > 0).map(([k, n]) => [k, rund(n)])), benutzt: { ...benutzt }, grossAb, talente: [...talente], umgelernt } }; }
  /** Stände von früher kennen keine Wacht: Sie beginnen mit der Startenergie, alles Geschaffte gilt als abgerechnet, die Punkte warten auf den Spieler. */
  lade(d, welle) {
    const zahl = (n, von, bis, sonst) => (Number.isFinite(n) ? Math.min(bis, Math.max(von, n)) : sonst); this.laeuft = {}; this.marken = null; this.raus = [];
    if (!d || typeof d !== 'object') { this.abgerechnet = welle; return; }
    this.energie = zahl(d.energie, 0, this.d.energie.max, this.d.energie.start); this.abgerechnet = Math.floor(zahl(d.abgerechnet, 0, welle, welle)); this.sperre = zahl(d.sperre, 0, this.d.sperre, 0);
    this.uhr = {}; this.benutzt = {}; for (const [k, f] of Object.entries(this.d.befehle)) { const u = zahl(d.uhr?.[k], 0, f.abkling, 0); if (u) this.uhr[k] = u; } for (const k of [...Object.keys(this.d.befehle), ...Object.keys(this.d.maechte)]) if (Number.isInteger(d.benutzt?.[k])) this.benutzt[k] = Math.min(welle, d.benutzt[k]);
    this.grossAb = Math.floor(zahl(d.grossAb, 0, welle + this.d.gross.pause, 0)); this.umgelernt = d.umgelernt === true; const { auswahl, raus } = bereinige(this.d, d.talente, this.lage()); this.talente = auswahl; this.raus = raus; this.rechne();
  }
}
