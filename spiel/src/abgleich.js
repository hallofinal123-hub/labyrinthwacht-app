// Spielstände, Rangliste und Bestmarken zwischen den eigenen Geräten abgleichen. Hier steht nur das Zusammenführen, den Weg ins Netz kennt `ablage.js`.
// Jede Partie hat eine Kennung (lauf). Von derselben Partie gilt der spätere Stand, verschiedene Partien bleiben nebeneinander. Verloren geht keine.
import { ANZAHL, schluessel } from './plaetze.js';
import { laufVon, vereine } from './rangliste.js';
const WEG = 'labyrinth-weg', BEST = 'labyrinth-best', RANG = 'labyrinth-rangliste', BASIS = 'labyrinth-abgleich-basis', ALTER = 90 * 864e5;
const json = (t, sonst) => { try { return JSON.parse(t) ?? sonst; } catch { return sonst; } };

/** Merkt sich, dass eine Partie zu Ende oder gelöscht ist, damit sie vom anderen Gerät nicht wiederkommt. */
export function merkeWeg(merke, text, wann = Date.now()) { if (!text) return; const o = json(text, null); if (!o?.tuerme) return; merke(WEG, JSON.stringify({ ...json(merke(WEG), {}), [laufVon(o, text)]: wann })); }

/** Was auf diesem Gerät liegt. Unlesbares bleibt, wo es ist, und wird nicht übertragen. */
export function hier(merke) {
  const partien = {}; for (let i = 0; i < ANZAHL; i++) { const text = merke(schluessel(i)); if (!text) continue; const o = json(text, null); if (Array.isArray(o?.tuerme)) { const lauf = laufVon(o, text), q = { platz: i, wann: o.wann ?? 0, text }; if (!partien[lauf] || q.wann > partien[lauf].wann) partien[lauf] = q; } }
  return { v: 1, partien, weg: json(merke(WEG), {}), rangliste: json(merke(RANG), []), best: json(merke(BEST), {}) };
}
/** Beide Geräte haben dieselbe Partie seit dem letzten Abgleich verschieden weitergespielt: Die ältere Fassung wird eine eigene Partie. */
export function trenne(eigen, fern, basis) {
  const e = { ...eigen, partien: { ...eigen.partien } }, f = { ...fern, partien: { ...(fern.partien ?? {}) } };
  for (const [lauf, a] of Object.entries(e.partien)) { const b = f.partien[lauf]; if (!b || a.text === b.text || a.wann === basis[lauf] || b.wann === basis[lauf]) continue; const [von, q] = a.wann >= b.wann ? [f, b] : [e, a], neu = `${lauf}~${q.wann.toString(36)}`; delete von.partien[lauf]; e.partien[neu] = { ...q, platz: -1, text: JSON.stringify({ ...JSON.parse(q.text), lauf: neu }) }; }
  return [e, f];
}
/** Führt zwei Stände zusammen. Reihenfolge egal, zweimal angewandt ändert sich nichts mehr. */
export function fuehreZusammen(a, b, jetzt = Date.now()) {
  const weg = {}; for (const o of [a.weg ?? {}, b.weg ?? {}]) for (const [k, t] of Object.entries(o)) if (Number.isFinite(t) && jetzt - t < ALTER) weg[k] = Math.max(weg[k] ?? 0, t);
  const partien = {}; for (const o of [a.partien ?? {}, b.partien ?? {}]) for (const [k, q] of Object.entries(o)) if (typeof q?.text === 'string' && !(weg[k] >= q.wann) && (!partien[k] || q.wann > partien[k].wann || (q.wann === partien[k].wann && q.text > partien[k].text))) partien[k] = q;
  for (const k of Object.keys(partien)) delete weg[k]; // nach dem Löschen weitergespielt
  const best = {}; for (const o of [a.best ?? {}, b.best ?? {}]) for (const [k, n] of Object.entries(o)) if (Number.isFinite(n)) best[k] = Math.max(best[k] ?? 0, n);
  return { v: 1, partien, weg, rangliste: vereine(a.rangliste ?? [], b.rangliste ?? []), best };
}
/** Verteilt Partien auf die fünf Plätze. Was hier schon liegt, behält seinen Platz. Passt eine nicht mehr, wartet sie beim Abgleich, bis ein Platz frei ist. */
export function legeAb(merke, stand, { behalte = null } = {}) {
  const da = hier(merke), frei = [], geaendert = []; for (const [lauf, q] of Object.entries(da.partien)) if (!stand.partien[lauf] && lauf !== behalte) { merke(schluessel(q.platz), ''); geaendert.push(lauf); }
  for (let i = 0; i < ANZAHL; i++) if (!merke(schluessel(i))) frei.push(i); let wartet = 0;
  for (const [lauf, q] of Object.entries(stand.partien).sort((x, y) => y[1].wann - x[1].wann)) {
    if (lauf === behalte) continue; const alt = da.partien[lauf]; if (alt?.text === q.text) continue; let p = alt?.platz; if (p === undefined) { const w = frei.indexOf(q.platz); if (w >= 0) p = frei.splice(w, 1)[0]; else p = frei.shift(); } if (p === undefined) { wartet++; continue; } merke(schluessel(p), q.text); geaendert.push(lauf);
  }
  merke(RANG, JSON.stringify(stand.rangliste)); merke(BEST, JSON.stringify(stand.best)); merke(WEG, JSON.stringify(stand.weg)); return { geaendert, wartet };
}

export class Abgleich {
  /** ablage: { lies() → { stand, marke } | null, schreibe(stand, marke) → { ok } | { besetzt } }. Netzfehler dürfen geworfen werden. */
  constructor(merke, ablage, { beiStand = () => {}, laufend = () => null } = {}) { Object.assign(this, { merke, ablage, beiStand, laufend, laeuft: null, noch: false, wann: +(merke('labyrinth-abgleich-wann') ?? 0) || 0, fehler: null }); }
  /** Einmal holen, zusammenführen, ablegen, hochladen. Läuft schon einer, kommt danach genau noch einer. */
  gleiche() { if (this.laeuft) { this.noch = true; return this.laeuft; } this.laeuft = this.einmal().finally(() => { this.laeuft = null; if (this.noch) { this.noch = false; this.gleiche(); } }); return this.laeuft; }
  async einmal() {
    try {
      for (let versuch = 0; versuch < 4; versuch++) {
        const fern = await this.ablage.lies(), eigen = hier(this.merke), basis = json(this.merke(BASIS), {}), neu = fuehreZusammen(...trenne(eigen, fern?.stand ?? {}, basis)), lauf = this.laufend(), ueberholt = lauf && neu.partien[lauf] && eigen.partien[lauf] && neu.partien[lauf].text !== eigen.partien[lauf].text ? { lauf, ...neu.partien[lauf] } : null;
        // Wird hier gerade gespielt, tauscht niemand den Stand unter den Füßen aus. Das Spiel fragt.
        const { geaendert, wartet } = legeAb(this.merke, neu, { behalte: lauf }); this.merke(BASIS, JSON.stringify(Object.fromEntries(Object.entries(hier(this.merke).partien).map(([k, q]) => [k, q.wann])))); if (!fern || JSON.stringify(neu) !== JSON.stringify(fuehreZusammen(fern.stand, {}))) { const a = await this.ablage.schreibe(neu, fern?.marke ?? null); if (a?.besetzt) continue; }
        this.wann = Date.now(); this.fehler = null; this.merke('labyrinth-abgleich-wann', String(this.wann)); this.beiStand({ geaendert, wartet, ueberholt }); return true;
      }
      throw new Error('Beide Geräte speichern gerade. Gleich noch einmal.');
    } catch (e) { this.fehler = e; this.beiStand({ geaendert: [], wartet: 0, ueberholt: null, fehler: e }); return false; }
  }
}
