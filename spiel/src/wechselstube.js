// Die Wechselstube: Gold, Holz und Splitter tauschen, ab dem Endlosspiel in jeder Bauphase. Ohne Grafik.
// Alle Kurse kommen aus `kurs`. Vorschau, Buchung, Hilfetext und Prüfung rechnen damit, eine zweite Stelle gibt es nicht.
export const ROHSTOFFE = ['gold', 'holz', 'splitter'];
export const ROHNAME = { gold: 'Gold', holz: 'Holz', splitter: 'Splitter' };
const nein = (grund) => ({ ok: false, grund });

export class Wechselstube {
  constructor(spiel) { this.spiel = spiel; this.nr = 0; this.letzter = null; }
  get tafel() { return this.spiel.daten.endlos.wechselstube; }

  /** Ein Paket: so viel gibst du, so viel bekommst du. null, wenn es den Tausch nicht gibt. */
  kurs(von, nach) { const k = this.tafel[von]?.[nach]; return k ? { gibt: k[0], erhaelt: k[1] } : null; }
  /** Was alles zusammen in Gold wert ist, zum Verkaufskurs. Ein Tausch darf diesen Wert nie erhöhen. */
  wert(k = this.konto) { return k.gold + this.kurs('splitter', 'gold').erhaelt * k.splitter + this.kurs('holz', 'gold').erhaelt * k.holz; }
  /** Das gemeinsame Konto der Partie. Splitter gehören allen Helden zusammen. */
  get konto() { const s = this.spiel; return { gold: s.gold, holz: s.holz, splitter: s.haupt?.splitter ?? 0 }; }
  bucheEin(k) { const s = this.spiel; s.gold = k.gold; s.holz = k.holz; if (s.haupt) s.haupt.splitter = k.splitter; }

  /** Warum gerade nicht getauscht werden kann, sonst null. */
  get hindernis() {
    const s = this.spiel; if (!s.endlos.an) return `Die Wechselstube öffnet nach Welle ${s.endlos.fest.length}, im Endlosspiel`;
    return s.vorbei || s.zustand !== 'bauen' ? 'Tauschen geht nur in der Bauphase' : null;
  }
  get offen() { return !this.hindernis; }
  gibtEs(von, nach) { return !!this.kurs(von, nach) && (!!this.spiel.haupt || (von !== 'splitter' && nach !== 'splitter')); }

  rechne(von, nach, pakete) { const k = this.kurs(von, nach); return { von, nach, pakete, gibt: k.gibt * pakete, erhaelt: k.erhaelt * pakete }; }
  hoechstens(von, nach, konto = this.konto) { const k = this.kurs(von, nach); return k ? Math.max(0, Math.floor(konto[von] / k.gibt)) : 0; }
  /** Das Konto nach diesen Schritten, null, wenn unterwegs etwas nicht reicht oder keine ganzen Pakete dastehen. */
  danach(schritte, konto = this.konto) {
    const k = { ...konto }; for (const { von, nach, pakete } of schritte) { if (!this.gibtEs(von, nach) || !Number.isSafeInteger(pakete) || pakete < 1) return null; const t = this.rechne(von, nach, pakete); if (k[von] < t.gibt || !Number.isSafeInteger(t.gibt) || !Number.isSafeInteger(k[nach] + t.erhaelt)) return null; k[von] -= t.gibt; k[nach] += t.erhaelt; }
    return k;
  }

  /** Bucht alle Schritte oder keinen. `nr` ist die Nummer der Buchung, für die der Knopf gezeichnet wurde: Ein zweiter Tipp darauf tut nichts. */
  tausche(schritte, nr = this.nr) {
    if (this.hindernis) return nein(this.hindernis); if (nr !== this.nr) return nein('Dieser Tausch ist schon erledigt'); if (!schritte.length) return nein('Wähle erst eine Menge');
    const vorher = this.konto, k = this.danach(schritte, vorher); if (!k) return nein('Dafür reicht dein Vorrat nicht');
    this.bucheEin(k); this.nr++; this.letzter = { vorher, danach: k, schritte: schritte.map((q) => ({ ...q })), abdruck: this.abdruck() }; this.spiel.melde('tausch', {}); return { ok: true, konto: k };
  }

  /** Alles, was sich mit Gold, Holz oder Splittern verändern lässt. Stimmt der Abdruck nicht mehr, hängt schon etwas am Tausch. */
  abdruck() {
    const s = this.spiel, h = s.haupt; return JSON.stringify([this.konto, s.welle, s.zustand, s.forschung, s.endlos.segen, s.steine.sichere(), s.relikte.sichere(), s.wacht.sichere(), s.tuerme.map((t) => [t.art, t.kx, t.ky, t.stufe, t.plus, t.weg, t.bezahlt, t.steine]),
      s.helden.map((q) => [q.id, q.tasche, q.garnituren, q.fremd]), h ? [h.lager, h.kiste, h.runen, h.traenke, h.rollen, h.gekauft, h.gedenk] : 0]);
  }
  get umkehrbar() { return !!this.letzter && this.offen && this.letzter.abdruck === this.abdruck(); }
  nimmZurueck() { if (!this.umkehrbar) return nein('Das geht nicht mehr, seitdem hat sich etwas geändert'); const l = this.letzter; this.letzter = null; this.nr++; this.bucheEin(l.vorher); return { ok: true, konto: this.konto }; }

  /** Was zu diesen Kosten fehlt. */
  fehlt(kosten, konto = this.konto) { return Object.fromEntries(ROHSTOFFE.map((r) => [r, Math.max(0, (kosten[r] ?? 0) - konto[r])]).filter(([, n]) => n)); }
  /** Die kleinsten Tauschschritte, die das Fehlende ergänzen. `reihe`: welche Quellen zuerst. Was das Ziel selbst kostet, bleibt liegen. */
  ergaenze(kosten, reihe = ['gold', 'splitter', 'holz']) {
    const konto = this.konto, schritte = [], frei = (r) => Math.max(0, konto[r] - (kosten[r] ?? 0));
    for (const nach of ['holz', 'splitter', 'gold']) {
      let rest = Math.max(0, (kosten[nach] ?? 0) - konto[nach]); const quellen = reihe.filter((von) => von !== nach && this.gibtEs(von, nach));
      const nimm = (von, n) => { if (n < 1) return; const t = this.rechne(von, nach, n), da = schritte.find((q) => q.von === von && q.nach === nach); konto[von] -= t.gibt; konto[nach] += t.erhaelt; rest -= t.erhaelt; if (da) da.pakete += n; else schritte.push({ von, nach, pakete: n }); };
      // Erst nur volle Pakete, damit nichts zu viel getauscht wird, dann von der ersten Quelle, bei der noch eins geht.
      for (const von of quellen) if (rest > 0) nimm(von, Math.min(Math.floor(rest / this.kurs(von, nach).erhaelt), Math.floor(frei(von) / this.kurs(von, nach).gibt)));
      for (const von of quellen) if (rest > 0) nimm(von, Math.min(Math.ceil(rest / this.kurs(von, nach).erhaelt), Math.floor(frei(von) / this.kurs(von, nach).gibt)));
      if (rest > 0) return { reicht: false, schritte: [], fehlt: { [nach]: rest } };
    }
    return { reicht: true, schritte, danach: konto };
  }
}
