// Was ein Held von selbst tut: verfolgen, halten oder zwischen zwei Punkten laufen. Ohne Grafik.
export const BEFEHLE = {
  jagen: { name: 'Verfolgen', zeichen: 'stiefel', farbe: '#7ae08a', text: 'Bleibt am Feind, bis er fällt, und nimmt dann den nächsten.' },
  halten: { name: 'Halten', zeichen: 'schild', farbe: '#7ab8ff', text: 'Bewacht seine Stelle und entfernt sich kaum.' },
  streife: { name: 'Patrouille', zeichen: 'fahne', farbe: '#ffd24a', text: 'Läuft zwischen zwei Punkten hin und her und kämpft unterwegs.' },
  anfuehrer: { name: 'Anführer', zeichen: 'krone', farbe: '#ff9a6a', text: 'Greift Anführer und Bosse zuerst an. Ist keiner da, verfolgt er wie sonst.' },
  abfangen: { name: 'Abfangen', zeichen: 'fadenkreuz', farbe: '#c8a8ff', text: 'Läuft zu dem Gegner, der dem Ausgang am nächsten ist. Sonst bewacht er seine Stelle.' },
};
/** So weit sieht ein Held, der Anführer sucht oder Durchbrecher abfängt. */
const BLICK = 12;
/** So nah am Ausgang, in Feldern Restweg, gilt ein Gegner als Durchbrecher. */
const DURCH = 12;
const istChef = (g) => !!(g.elite || g.daten.leben);
/** So weit sieht ein Held beim Verfolgen, in Feldern Laufweg. */
const JAGD = 7;
/** So weit weicht er beim Halten und auf Patrouille von seiner Stelle oder Strecke ab. */
const WACHE = 3.3;
/** Alle so viele Sekunden sucht er beim Verfolgen einen neuen Weg. */
const NEU = 0.4;
const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class Befehl {
  constructor(held) { this.held = held; this.art = 'jagen'; this.punkte = null; this.nach = 0; this.weg = []; this.uhr = 0; this.leer = 0; this.wieder = 0; this.schau = 0; this.fokus = null; }
  get feld() { return this.held.spiel.feld; }

  /** @param punkte Zwei Kacheln für die Patrouille */
  gib(art, punkte = null) {
    if (!BEFEHLE[art]) return false; const h = this.held;
    if (art === 'streife') { const f = this.feld; if (punkte?.length !== 2 || punkte.some((p) => !f.innen(p.x, p.y)) || (punkte[0].x === punkte[1].x && punkte[0].y === punkte[1].y)) return false; this.punkte = punkte.map((p) => ({ x: p.x, y: p.y })); this.nach = 0; h.weg = []; h.posten = this.mitte(0); }
    else { this.punkte = null; if (h.lebt && !h.weg.length) h.posten = { x: Math.floor(h.x) + 0.5, y: Math.floor(h.y) + 0.5 }; }
    this.art = art; this.weg = []; this.fokus = null; h.ziel = null; h.holtAus = 0; return true;
  }
  mitte(n) { const p = this.punkte[n]; return { x: p.x + 0.5, y: p.y + 0.5 }; }

  /** Genau diesen Gegner angreifen, egal wie weit weg. */
  greifAn(g) { const h = this.held; if (!h.lebt || !h.erreicht(g)) return false; this.fokus = { g, nr: g.nr }; h.weg = []; h.ziel = g; h.holtAus = 0; this.weg = []; this.uhr = 0; return true; }
  get gemeint() { const f = this.fokus; if (f && (f.g.nr !== f.nr || f.g.weg || !this.held.spiel.gegner.aktiv.includes(f.g) || !this.held.erreicht(f.g))) this.fokus = null; return this.fokus?.g ?? null; }
  /** Ein Laufbefehl geht vor. Auf Patrouille endet sie damit, der Held bewacht dann die neue Stelle. */
  gelaufen() { this.fokus = null; this.weg = []; if (this.art === 'streife') { this.art = 'halten'; this.punkte = null; } }

  /** Abstand zur eigenen Stelle oder zur Strecke der Patrouille. */
  abstand(g) {
    if (this.art !== 'streife') return weit(g, this.held.posten);
    return weit(g, this.held);
  }
  /** Das Ziel, für das dieser Befehl alles andere liegen lässt. */
  vorzug() {
    const h = this.held, chef = this.art === 'anfuehrer'; if (!chef && this.art !== 'abfangen') return null; let b = null, w = Infinity;
    for (const g of h.spiel.gegner.aktiv) if (h.erreicht(g) && weit(g, h) <= BLICK && (chef ? istChef(g) : g.rest <= DURCH)) { const n = chef ? weit(g, h) : g.rest; if (n < w) { w = n; b = g; } } return b;
  }
  /** Bleibt der Held an diesem Ziel? */
  bleibt(g) {
    const h = this.held; if (this.gemeint === g || this.art === 'jagen') return true;
    if (this.art === 'anfuehrer' || this.art === 'abfangen') { if (h.spiel.zeit < this.schau) return true; this.schau = h.spiel.zeit + 0.5; const v = this.vorzug(); return !v || v === g || (this.art === 'anfuehrer' ? istChef(g) : g.rest < v.rest + 2); }
    return h.daten.geschoss ? h.inReichweite(g, 0.2) : this.abstand(g) < WACHE + 0.3;
  }

  suche() {
    const h = this.held, s = h.spiel, fern = !!h.daten.geschoss; if (this.gemeint) return this.gemeint; const vorn = this.vorzug(); if (vorn) return vorn; const jagt = this.art === 'jagen' || this.art === 'anfuehrer';
    let bester = null, hoch = Infinity; const pruefe = (g, w) => { if (w < hoch) { hoch = w; bester = g; } };
    for (const g of s.gegner.aktiv) if (h.erreicht(g) && (fern || jagt ? h.inReichweite(g) : this.abstand(g) <= WACHE)) pruefe(g, (fern ? g.rest : weit(g, h)) - (g.daten.flug && h.verwandelt?.flieger ? 999 : 0));
    if (bester || !jagt) return bester;
    // Niemand in Reichweite: der Nächste auf dem Laufweg, nicht hinter der Mauer.
    const nah = s.gegner.aktiv.filter((g) => h.erreicht(g) && weit(g, h) <= JAGD); if (!nah.length) return null;
    if (s.zeit < this.wieder) return null; this.wieder = s.zeit + 0.25;
    const f = this.feld, fluss = f.flussfeld(f.heldenzu?.() ?? f.zu, f.i(Math.floor(h.x), Math.floor(h.y)));
    for (const g of nah) { const k = f.innen(Math.floor(g.x), Math.floor(g.y)) ? fluss.weite[f.i(Math.floor(g.x), Math.floor(g.y))] : Infinity; pruefe(g, isFinite(k) && !g.daten.flug ? k : weit(g, h) * 1.5); if (hoch > JAGD * 1.6) bester = null; }
    return bester;
  }

  /** Läuft um Mauern herum auf einen Punkt zu. true: angekommen. */
  folge(p, dt) {
    const h = this.held, f = this.feld, x = Math.floor(p.x), y = Math.floor(p.y); h.eilt = this.art !== 'halten';
    if (weit(p, h) < 0.75 || this.frei(p)) { this.weg = []; return h.laufe(p, dt); }
    if ((this.uhr -= dt) <= 0 || !this.weg.length) { this.uhr = NEU; this.weg = f.innen(x, y) ? h.pfad(x, y) : [{ ...p }]; // Nicht erst zur Mitte der eigenen Kachel zurück.
      if (this.weg.length > 1 && this.frei(this.weg[1])) this.weg.shift(); }
    if (h.laufe(this.weg[0], dt)) this.weg.shift(); return false;
  }
  /** Liegt zwischen Held und Punkt keine Mauer? */
  frei(p) {
    const h = this.held, f = this.feld, l = weit(p, h), n = Math.ceil(l * 4); if (l > 5) return false;
    for (let i = 1; i <= n; i++) { const x = Math.floor(h.x + (p.x - h.x) * i / n), y = Math.floor(h.y + (p.y - h.y) * i / n); if (!f.innen(x, y) || f.zu[f.i(x, y)] || (f.hoehe && f.hoehe[f.i(x, y)] !== f.hoeheBei(h.x, h.y))) return false; } return true;
  }

  /** Kein Ziel da: weiter auf Patrouille, sonst nach kurzem Warten zurück zur Stelle. */
  ohneZiel(dt) {
    const h = this.held;
    if (this.art === 'streife') { if (this.folge(this.mitte(this.nach), dt)) { this.nach = 1 - this.nach; this.weg = []; } return; }
    if (weit(h, h.posten) <= 0.05) { this.leer = 0; return; }
    if (this.art !== 'halten' && (this.leer += dt) < 1.5) return; this.folge(h.posten, dt);
  }

  sichere() { return this.art === 'jagen' ? {} : { auftrag: this.art, ...(this.punkte ? { streife: this.punkte } : {}) }; }
  lade(d) { if (['halten', 'anfuehrer', 'abfangen'].includes(d.auftrag)) this.art = d.auftrag; else if (d.auftrag === 'streife' && Array.isArray(d.streife)) this.gib('streife', d.streife); }
}
