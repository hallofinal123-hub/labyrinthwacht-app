// Object Pool: Einträge werden wiederverwendet statt ständig neu angelegt.
export class Pool {
  constructor(neu) { this.neu = neu; this.aktiv = []; this.frei = []; }

  hole(werte) {
    const e = Object.assign(this.frei.pop() ?? this.neu(), werte);
    e.weg = false;
    this.aktiv.push(e);
    return e;
  }

  /** Gibt alle mit `weg` markierten Einträge zurück. Einmal pro Schritt aufrufen. */
  raeumeAuf() {
    let n = 0;
    for (const e of this.aktiv) if (e.weg) this.frei.push(e); else this.aktiv[n++] = e;
    this.aktiv.length = n;
  }

  leere() { for (const e of this.aktiv) e.weg = true; this.raeumeAuf(); }
}
