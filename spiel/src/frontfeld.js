// Spielfeld für „Wechselnde Fronten“: mehrere Tore und Ziele, spielerische Höhen, Rampen, Furten, Felsrücken, Pässe und Ausbauten.
// Jede Route (Tor, Wegpunkte, Ziel) ist ein zusammenhängendes Stück der Liste `etappen`. Ein Gegner trägt wie auf jeder Karte nur seine
// Etappe. Daraus folgen Route, Tor und Ziel, deshalb kann nichts davon unterwegs wechseln.
import { Feld, RICHTUNGEN } from './feld.js';

const HOCH = { '^': 1, v: -1 }, NACHBARN = RICHTUNGEN.length;
/** Felder eines Rechtecks [x, y, breite, hoehe]. */
export const rechteck = ([x, y, b = 1, h = 1]) => Array.from({ length: b * h }, (_, i) => [x + i % b, y + Math.floor(i / b)]);

export class Frontfeld extends Feld {
  /** Ruft Feld auf, sobald Felsen und Maße stehen und ehe Wege gerechnet werden. */
  richte(karte) {
    const n = this.b * this.h, setze = (liste) => { const a = new Uint8Array(n); for (const [x, y] of liste ?? []) a[this.i(x, y)] = 1; return a; };
    this.karte = karte; this.tore = karte.tore; this.ziele = karte.ziele; this.starts = karte.tore.map((t) => t.ort); this.etappen = []; this.routen = karte.routen.map((r, nr) => {
      const von = this.etappen.length; this.etappen.push(...r.punkte, karte.ziele.find((z) => z.id === r.ziel).ort); return { ...r, nr, von, bis: this.etappen.length, tor: karte.tore.find((t) => t.id === r.tor), ziel: karte.ziele.find((z) => z.id === r.ziel) };
    });
    this.routeVon = this.etappen.map((_, e) => this.routen.find((r) => e < r.bis)); this.start = this.routen[0].tor.ort; this.aktiv = this.routen.map((r) => r.nr);
    // Höhe +1, 0 oder −1 je Feld. Reine Zierhügel stehen hier nicht drin.
    this.hoehe = new Int8Array(n); karte.relief?.forEach((zeile, y) => { for (let x = 0; x < this.b; x++) this.hoehe[this.i(x, y)] = HOCH[zeile[x]] ?? 0; });
    this.rampe = setze(karte.rampen); this.furt = setze(karte.furten); this.grat = setze(karte.grate); this.hatGrat = !!karte.grate?.length; this.wasser = setze(karte.wasser);
    for (const [x, y] of [...(karte.grate ?? []), ...(karte.wasser ?? [])]) this.zu[this.i(x, y)] = this.sperre[this.i(x, y)] = 1;
    for (const [x, y] of [...this.starts, ...this.etappen]) this.sperre[this.i(x, y)] = 1;
    for (const [x, y] of karte.sonderfelder ?? []) this.sperre[this.i(x, y)] = 1; // begehbar, aber nie bebaut
    // Pässe: Von jeder Gruppe steht genau einer offen. Ausbauten sind erst nach der Wahl nutzbar.
    this.paesse = karte.paesse ?? []; this.offen = this.paesse[0]?.offen ?? null; this.ausbau = null; for (const p of this.paesse) for (const f of p.felder) this.sperre[this.i(...f)] = 1;
    for (const a of karte.ausbauten ?? []) for (const f of a.felder) this.sperre[this.i(...f)] = 1; this.nurHeld = new Uint8Array(n); this.stellePass(this.offen);
    this.richteKanten();
  }

  /** Welche Schritte das Gelände erlaubt. Stufen gehen nur über Rampen und nur gerade, schräg müssen alle vier Felder gleich hoch liegen. */
  richteKanten() {
    this.kanten = new Uint8Array(this.b * this.h); const { hoehe: H, rampe: R } = this;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.b; x++) { const a = this.i(x, y); RICHTUNGEN.forEach(([dx, dy], r) => {
      if (!this.innen(x + dx, y + dy)) return; const n = this.i(x + dx, y + dy), d = Math.abs(H[a] - H[n]);
      if (dx && dy ? d || H[this.i(x + dx, y)] !== H[a] || H[this.i(x, y + dy)] !== H[a] : d > 1 || (d === 1 && !R[a] && !R[n])) return; this.kanten[a] |= 1 << r;
    }); }
  }

  berechne(zu) { const da = new Map(); return this.etappen.map(([x, y]) => { const z = this.i(x, y); if (!da.has(z)) da.set(z, this.flussfeld(zu, z)); return da.get(z); }); } // Routen mit gleichem Wegpunkt teilen sich die Rechnung

  flussfeld(zu, ziel) {
    const { b, kanten } = this, weite = new Float32Array(zu.length).fill(Infinity), naechste = new Int16Array(zu.length).fill(-1), reihe = [ziel]; weite[ziel] = 0;
    for (let k = 0; k < reihe.length; k++) {
      const a = reihe[k], wege = kanten[a]; for (let r = 0; r < NACHBARN; r++) {
        if (!(wege & (1 << r))) continue; const [dx, dy] = RICHTUNGEN[r], n = a + dx + dy * b; if (zu[n] || (dx && dy && (zu[a + dx] || zu[a + dy * b]))) continue;
        const w = weite[a] + (dx && dy ? Math.SQRT2 : 1); if (w < weite[n] - 1e-4) { weite[n] = w; naechste[n] = a; reihe.push(n); }
      }
    }
    return { weite, naechste };
  }

  // ---------- Routen ----------
  endet(e) { return e + 1 >= this.routeVon[e].bis; }
  anfang(e) { const r = this.routeVon[e]; return e === r.von ? r.tor.ort : this.etappen[e - 1]; }
  get zielorte() { return this.ziele.map((z) => z.ort); }
  routeNr(id) { return this.routen.find((r) => r.id === id) ?? null; }
  rest(etappe, kachel) { let summe = this.fluss[etappe].weite[kachel]; for (let e = etappe + 1; e < this.routeVon[etappe].bis; e++) summe += this.fluss[e].weite[this.i(...this.etappen[e - 1])]; return summe; }
  /** Länge einer Route, unendlich, wenn sie versperrt ist. */
  routenlaenge(r, fluss = this.fluss) { let von = r.tor.ort, summe = 0; for (let e = r.von; e < r.bis; e++) { summe += fluss[e].weite[this.i(...von)]; von = this.etappen[e]; } return summe; }
  /** Die längste Route. Unendlich, sobald irgendeine erlaubte Route versperrt ist, auch die eines Tors, das erst später aufgeht. */
  laenge(fluss = this.fluss) { return Math.max(...this.routen.map((r) => this.routenlaenge(r, fluss))); }
  routenweg(r, fluss = this.fluss) {
    const da = (fluss.routen ??= []); if (da[r.nr]) return da[r.nr]; const liste = [r.tor.ort]; let k = this.i(...r.tor.ort);
    for (let e = r.von; e < r.bis; e++) { const ende = this.i(...this.etappen[e]); while (k !== ende && k >= 0) { k = fluss[e].naechste[k]; if (k >= 0) liste.push([k % this.b, Math.floor(k / this.b)]); } } return da[r.nr] = liste;
  }
  weg(fluss = this.fluss) { return this.routenweg(this.routen[this.aktiv[0] ?? 0], fluss); }
  nebenweg() { return null; }
  wegfelder(fluss = this.fluss) { return fluss.felder ??= [...new Map(this.strassen(fluss).flat().map((p) => [String(p), p])).values()]; }
  bahnVon(g) { return this.routeVon[Math.min(g.etappe, this.etappen.length - 1)]; }
  wegVon(g) { return this.routenweg(this.bahnVon(g)); }
  laengeVon(g) { return this.routenlaenge(this.bahnVon(g)); }
  wege(fluss = this.fluss) { return this.aktiv.map((nr) => this.routenweg(this.routen[nr], fluss)); }
  /** Alle Straßen fürs Bild, jede Strecke nur einmal: Mündet eine Route in eine andere, endet ihr Stück dort. */
  strassen(fluss = this.fluss) {
    if (fluss.strassen) return fluss.strassen; const da = new Set(), l = []; for (const r of this.routen) { let teil = []; const w = this.routenweg(r, fluss); w.forEach((p, i) => { const s = i ? [String(w[i - 1]), String(p)].sort().join('|') : ''; if (i && !da.has(s)) { if (!teil.length) teil.push(w[i - 1]); teil.push(p); da.add(s); } else if (teil.length) { l.push(teil); teil = []; } }); if (teil.length) l.push(teil); } return fluss.strassen = l;
  }
  /** Diese Routen kommen als Nächstes. Vorschau, Hinweise und Helden richten sich danach. */
  stelleAktiv(nummern) { const l = [...new Set(nummern)]; if (l.length) this.aktiv = l; }

  // ---------- Bauen ----------
  /** Welche Route eine Änderung versperrt, sonst null. */
  versperrt(fluss) { return this.routen.find((r) => !isFinite(this.routenlaenge(r, fluss))) ?? null; }
  grundVersperrt(r) { return `Der Bau versperrt Tor ${r.tor.id} den Weg ${r.ziel.zum}`; }
  pruefe(x, y, gegner) {
    if (!this.innen(x, y) || this.sperre[this.i(x, y)] || this.zu[this.i(x, y)]) return { ok: false, grund: this.warumNicht(x, y) };
    const k = this.i(x, y), laeufer = gegner.filter((g) => !g.daten.flug); if (laeufer.some((g) => g.kachel === k || g.zielKachel === k)) return { ok: false, grund: 'Hier läuft gerade ein Gegner' };
    const zu = this.zu.slice(); zu[k] = 1; const p = this.pruefeZustand(zu, laeufer); return p.ok ? p : { ...p, grund: p.route ? this.grundVersperrt(p.route) : p.grund };
  }
  /** Rechnet einen vorläufigen Zustand durch: alle erlaubten Routen und alle, die schon unterwegs sind. */
  pruefeZustand(zu, laeufer = []) {
    const fluss = this.berechne(zu), route = this.versperrt(fluss); if (route) return { ok: false, route, grund: `Tor ${route.tor.id} kommt so nicht ${route.ziel.zum}` };
    if (laeufer.some((g) => !g.daten.flug && !isFinite(fluss[g.etappe].weite[g.zielKachel]))) return { ok: false, grund: 'Das würde einen Gegner einsperren' }; return { ok: true, fluss, zu };
  }
  warumNicht(x, y) { if (!this.innen(x, y)) return 'Hier kannst du nicht bauen'; const k = this.i(x, y), ist = ([a, b]) => a === x && b === y; return this.grat[k] ? 'Auf dem Felsrücken kannst du nicht bauen' : this.karte.sonderfelder?.some(ist) || (this.karte.sonder && !this.karte.sonder.felder && (ist(this.karte.sonder.A) || ist(this.karte.sonder.B))) ? 'Das Sonderfeld bleibt frei' : this.wasser[k] ? 'Im Wasser kannst du nicht bauen' : this.paesse.some((p) => p.felder.some(ist)) ? 'Der Durchlass bleibt frei' : this.karte.ausbauten?.some((a) => a.art === 'platz' && a.id !== this.ausbau && a.felder.some(ist)) ? 'Diesen Platz gibt es erst mit dem Ausbau' : 'Hier kannst du nicht bauen'; }

  // ---------- Pässe und Ausbauten ----------
  stellePass(id, zu = this.zu) { for (const p of this.paesse) for (const f of p.felder) zu[this.i(...f)] = p.id === id ? 0 : 1; if (zu === this.zu) this.offen = id; return zu; }
  /** Vorschau eines Passwechsels auf einer Kopie. Am Feld ändert sich nichts. */
  pruefePass(id, laeufer = []) { const p = this.paesse.find((q) => q.id === id); if (!p) return { ok: false, grund: 'Diesen Durchlass gibt es nicht' }; const zu = this.stellePass(id, this.zu.slice()), q = this.pruefeZustand(zu, laeufer); return q.ok ? q : { ...q, grund: q.route ? `Deine Bauten versperren Tor ${q.route.tor.id} dann den Weg ${q.route.ziel.zum}` : q.grund }; }
  wechslePass(id, fluss) { this.stellePass(id); this.fluss = fluss ?? this.berechne(this.zu); }
  /** Schaltet einen Ausbau frei: Bauplatz oder ein Übergang, den nur eigene Helden nutzen. */
  nimmAusbau(id) { const a = this.karte.ausbauten?.find((q) => q.id === id); if (!a) return false; this.ausbau = id; for (const f of a.felder) { const k = this.i(...f); if (a.art === 'platz') this.sperre[k] = 0; else this.nurHeld[k] = 1; } return true; }
  /** Was Helden den Weg versperrt. Über den Steg kommen nur sie. */
  heldenzu(steg = this.ausbau) { const a = this.karte.ausbauten?.find((q) => q.id === steg && q.art === 'steg'); if (!a) return this.zu; const zu = this.zu.slice(); for (const f of a.felder) zu[this.i(...f)] = 0; return zu; }

  // ---------- Gelände ----------
  hoeheBei(x, y) { const a = Math.floor(x), b = Math.floor(y); return this.innen(a, b) ? this.hoehe[this.i(a, b)] : 0; }
  furtBei(x, y) { const a = Math.floor(x), b = Math.floor(y); return this.innen(a, b) && !!this.furt[this.i(a, b)]; }
  /** Freie Sicht über Felsrücken hinweg. Eine Rasterregel für Zielwahl, Vorschau und Prüfung: Gesperrt ist, wessen Linie durch das Innere eines Rückenfelds läuft.
   *  Geht sie genau durch eine Ecke, sperren erst zwei Rückenfelder, die sich dort berühren. Das eigene Feld und das Zielfeld zählen nicht. */
  sicht(x0, y0, x1, y1) {
    if (!this.hatGrat) return true; const E = 1e-9; let x = Math.floor(x0), y = Math.floor(y0); const zx = Math.floor(x1), zy = Math.floor(y1), dx = x1 - x0, dy = y1 - y0, sx = Math.sign(dx), sy = Math.sign(dy);
    const wx = sx ? Math.abs(1 / dx) : Infinity, wy = sy ? Math.abs(1 / dy) : Infinity; let tx = sx ? (sx > 0 ? x + 1 - x0 : x0 - x) * wx : Infinity, ty = sy ? (sy > 0 ? y + 1 - y0 : y0 - y) * wy : Infinity; const g = (a, b) => this.innen(a, b) && this.grat[this.i(a, b)];
    for (let n = this.b + this.h; n > 0 && !(x === zx && y === zy); n--) {
      if (Math.min(tx, ty) > 1 + E) break; if (Math.abs(tx - ty) < E) { if (g(x + sx, y) && g(x, y + sy)) return false; x += sx; y += sy; tx += wx; ty += wy; } else if (tx < ty) { x += sx; tx += wx; } else { y += sy; ty += wy; }
      if (!(x === zx && y === zy) && g(x, y)) return false;
    }
    return true;
  }
}

/** Das passende Feld zu einer Karte. */
export const feldFuer = (karte) => (karte.tore ? new Frontfeld(karte) : new Feld(karte));
