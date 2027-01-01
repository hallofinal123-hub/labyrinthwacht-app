// Alles, was die Schmiede kann. Jede Funktion prüft erst, zahlt dann und liefert { ok, grund }.
import { lies, aendere, schreibe, passt, sockelZahl } from './ausruestung.js';

const nein = (grund) => ({ ok: false, grund });
export class Schmiede {
  constructor(held) { this.h = held; }
  get g() { return this.h.spiel.daten.gegenstaende; }
  get r() { return this.g.schmiede; }
  /** Splitter je Aufwertung. Im Endlosspiel billiger, dort fehlen sonst Dutzende Wellen bis zur vollen Ausrüstung. */
  get stufen() { return this.h.spiel.endlos.an ? this.r.aufwertenSpaet : this.r.aufwerten; }
  rang(d) { return this.g.seltenheit[d.seltenheit].rang; }
  zahle(gold, splitter = 0) { const s = this.h.spiel; if (s.gold < gold) return 'Dafür fehlt noch Gold'; if (this.h.splitter < splitter) return `Es fehlen noch ${splitter - this.h.splitter} Splitter`; s.gold -= gold; this.h.splitter -= splitter; return null; }
  /** Ersetzt ein Teil und zieht die gespeicherte Garnitur mit. Liegt dort nur ein Zwilling, bleibt sie, wie sie ist. */
  tausche(ort, i, neu) {
    const h = this.h, alt = h[ort][i]; h[ort][i] = neu; let da = h.stellen().filter((p) => p.id === alt).length;
    h.garnituren.forEach((p, n) => { if (!p || n === h.garnitur) return; const gemeint = ort === 'tasche' && p[i] === alt && neu, frei = da; let k = gemeint ? i : -1; if (!gemeint && p.filter((c) => c === alt).length > frei) k = p.lastIndexOf(alt); if (k >= 0) p[k] = neu; }); h.rechne();
  }

  /** Splitter beim Zerlegen: nach Seltenheit, dazu die Hälfte der hineingesteckten. */
  splitterVon(code) { const d = this.h.ding(code), q = lies(code); return this.r.splitter[d.seltenheit] * (q.mix ? 2 : 1) + Math.floor(this.stufen.slice(0, q.plus).reduce((a, n) => a + n, 0) / 2); }
  zerlege(ort, i) {
    const c = this.h[ort][i]; if (!c) return nein('Hier liegt nichts'); if (lies(c).schloss) return nein('Das Teil ist geschützt'); if (!this.h.ding(c).platz) return nein('Das lässt sich nicht zerlegen');
    const n = this.splitterVon(c), vorher = this.merke(); this.gibRunen(c); this.tausche(ort, i, null); this.h.splitter += n; this.letztes = { ...vorher, teile: [{ ort, i, code: c }], splitter: n }; return { ok: true, splitter: n };
  }
  merke() { return { garnituren: this.h.garnituren.map((p) => p && [...p]) }; }
  /** Zerlegt mehrere Teile aus dem Lager auf einmal. Geschütztes und Teile einer Garnitur bleiben liegen. */
  zerlegeAlle(stellen) {
    const h = this.h, bleibt = h.fuerGarnitur(), vorher = this.merke(), teile = []; let splitter = 0;
    for (const i of new Set(stellen)) { if (bleibt.has(i) || !this.zerlegbar(h.lager[i])) continue; const c = h.lager[i], r = this.zerlege('lager', i); if (r.ok) { splitter += r.splitter; teile.push({ ort: 'lager', i, code: c }); } }
    if (!teile.length) return nein('Davon lässt sich nichts zerlegen'); this.letztes = { ...vorher, teile, splitter }; return { ok: true, splitter, zahl: teile.length };
  }
  zerlegbar(c) { return !!c && !!this.h.ding(c)?.platz && !lies(c).schloss; }
  /** Welche Lagerstellen bis zu diesem Rang zerlegt werden dürften. */
  /** Lagerstellen, die keinem Helden mehr nützen: schwächer als das Getragene, höchstens selten und für kein Rezept bereit. */
  ueberzaehlig() {
    const h = this.h, l = h.lager, da = new Set([...l, ...h.spiel.helden.flatMap((q) => q.tasche)].filter(Boolean).map((c) => lies(c).basis)), rezept = new Set(h.spiel.daten.gegenstaende.rezepte.filter((r) => r.aus.every((k) => da.has(k))).flatMap((r) => r.aus));
    return this.bisRang(2).filter((i) => !rezept.has(lies(l[i]).basis) && !h.spiel.helden.some((q) => q.verbessert(l[i])));
  }
  /** Was „Aufräumen“ mit einem Tipp zerlegt: überzählig, höchstens ungewöhnlich und keine Zutat eines gemerkten Rezepts. */
  raeumbar() {
    const s = this.h.spiel, l = s.daten.gegenstaende.rezepte, zutat = new Set(), suche = (id) => { for (const z of l.filter((r) => r.wird === id).flatMap((r) => r.aus)) if (!zutat.has(z)) { zutat.add(z); suche(z); } }; for (const id of s.ziele) suche(id);
    return this.ueberzaehlig().filter((i) => this.rang(this.h.ding(this.h.lager[i])) < 2 && !zutat.has(lies(this.h.lager[i]).basis));
  }
  bisRang(rang) { const b = this.h.fuerGarnitur(); return this.h.lager.map((c, i) => (!b.has(i) && this.zerlegbar(c) && this.rang(this.h.ding(c)) <= rang ? i : -1)).filter((i) => i >= 0); }

  /** Warum sich das letzte Zerlegen nicht zurücknehmen lässt, sonst null. */
  get hindernisZurueck() {
    const h = this.h, l = this.letztes; if (!l) return 'Es gibt nichts zurückzunehmen'; if (h.splitter < l.splitter) return 'Die Splitter sind schon ausgegeben';
    const braucht = {}; for (const t of l.teile) for (const r of lies(t.code).runen) braucht[r] = (braucht[r] ?? 0) + 1; if (Object.entries(braucht).some(([r, n]) => (h.runen[r] ?? 0) < n)) return 'Eine Rune daraus ist schon vergeben';
    return null;
  }
  nimmZurueck() {
    const grund = this.hindernisZurueck; if (grund) return nein(grund); const h = this.h, l = this.letztes; this.letztes = null; h.splitter -= l.splitter;
    for (const t of l.teile) { for (const r of lies(t.code).runen) h.runen[r]--; const frei = h.lager.indexOf(null); if (t.ort !== 'kiste' && !h[t.ort][t.i]) h[t.ort][t.i] = t.code; else if (frei >= 0) h.lager[frei] = t.code; else h.kiste.push(t.code); }
    h.garnituren.forEach((p, n) => p && l.garnituren[n]?.forEach((c, k) => { if (!p[k] && c && l.teile.some((t) => t.code === c)) p[k] = c; })); h.rechne(); return { ok: true, zahl: l.teile.length };
  }
  gibRunen(c) { for (const r of lies(c).runen) this.h.runen[r] = (this.h.runen[r] ?? 0) + 1; }

  aufwertPreis(code) { const n = lies(code).plus; if (n >= this.stufen.length) return null; return { splitter: this.stufen[n], gold: Math.max(5, Math.round(this.h.ding(aendere(code, { plus: 0, runen: [] })).preis * this.r.aufwertGold * (n + 1) / 5) * 5) }; }
  werteAuf(ort, i) {
    const c = this.h[ort][i]; if (!c || !this.h.ding(c).platz) return nein('Das lässt sich nicht aufwerten'); const p = this.aufwertPreis(c); if (!p) return nein('Höher geht es nicht');
    const g = this.zahle(p.gold, p.splitter); if (g) return nein(g); const neu = aendere(c, { plus: lies(c).plus + 1 }); this.tausche(ort, i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu };
  }

  /** Alle Stellen mit demselben Grundteil, die einfachsten zuerst. Geschütztes bleibt außen vor. */
  gleiche(code) { const b = lies(code).basis; return this.h.stellen().filter((p) => lies(p.id).basis === b && !lies(p.id).schloss).sort((a, c) => a.id.length - c.id.length || (a.ort === 'lager' ? -1 : 1)); }
  /** Was beim Verschmelzen herauskommen kann. Es bleibt derselbe Platz, die nächste Seltenheit, die es dort gibt. */
  ausbeute(code) {
    const d = this.h.ding(code); if (!d?.platz || lies(code).mix) return []; const r = this.rang(d), dort = Object.entries(this.h.dinge).filter(([, x]) => x.platz === d.platz && !x.meister && this.rang(x) > r), hoch = Math.min(...dort.map(([, x]) => this.rang(x)));
    return dort.filter(([, x]) => this.rang(x) === hoch).map(([k]) => k);
  }
  verschmelze(code) {
    const da = this.gleiche(code), aus = this.ausbeute(code); if (!aus.length) return nein('Auf diesem Platz gibt es nichts Höheres'); if (da.length < 3) return nein('Dafür brauchst du drei gleiche');
    const g = this.zahle(this.r.verschmelzGold); if (g) return nein(g); const drei = da.slice(0, 3); for (const p of drei) { this.gibRunen(p.id); this.h.splitter += Math.floor(this.stufen.slice(0, lies(p.id).plus).reduce((a, n) => a + n, 0) / 2); this.tausche(p.ort, p.i, null); }
    const neu = aus[Math.floor(this.h.spiel.zufall() * aus.length)], ziel = drei.find((p) => p.ort === 'tasche') ?? drei[0]; this.tausche(ziel.ort, ziel.i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu };
  }

  mischbar() { return this.h.stellen().filter((p) => { const q = lies(p.id); return this.h.ding(p.id).platz === 'kugel' && !q.mix && !q.schloss; }); }
  mische(a, b) {
    const x = this.h[a.ort][a.i], y = this.h[b.ort][b.i]; if (!x || !y || (a.ort === b.ort && a.i === b.i)) return nein('Wähle zwei Kugeln'); const p = lies(x), q = lies(y); if (p.mix || q.mix || this.h.ding(x).platz !== 'kugel' || this.h.ding(y).platz !== 'kugel') return nein('Nur ungemischte Kugeln lassen sich mischen'); if (p.basis === q.basis) return nein('Nimm zwei verschiedene Kugeln');
    if (p.schloss || q.schloss) return nein('Eine der Kugeln ist geschützt'); const g = this.zahle(this.r.mischGold, this.r.mischSplitter); if (g) return nein(g); this.gibRunen(x); this.gibRunen(y); const neu = schreibe({ basis: `${p.basis}&${q.basis}`, plus: Math.min(p.plus, q.plus) }), ziel = a.ort === 'tasche' ? a : b.ort === 'tasche' ? b : a, weg = ziel === a ? b : a;
    this.tausche(weg.ort, weg.i, null); this.tausche(ziel.ort, ziel.i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu };
  }

  freieSockel(code) { return sockelZahl(this.h.ding(code), this.g) - lies(code).runen.length; }
  /** Setzt eine Rune ein. Ist der genannte Sockel belegt, kommt die alte Rune zurück. Ohne Angabe nimmt sie den nächsten freien. */
  setzeRune(ort, i, rune, sockel = null) {
    const c = this.h[ort][i]; if (!c || !this.h.runen[rune]) return nein('Die Rune fehlt'); const runen = [...lies(c).runen], platz = sockel !== null && sockel < runen.length ? sockel : runen.length; if (platz === runen.length && this.freieSockel(c) < 1) return nein('Kein freier Sockel');
    if (runen[platz]) this.h.runen[runen[platz]] = (this.h.runen[runen[platz]] ?? 0) + 1; this.h.runen[rune]--; runen[platz] = rune; const neu = aendere(c, { runen }); this.tausche(ort, i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu };
  }
  loeseRune(ort, i, sockel) { const c = this.h[ort][i], runen = c ? [...lies(c).runen] : []; if (!runen[sockel]) return nein('Hier steckt keine Rune'); const [r] = runen.splice(sockel, 1); this.h.runen[r] = (this.h.runen[r] ?? 0) + 1; this.tausche(ort, i, aendere(c, { runen })); return { ok: true, rune: r }; }
  /** Runen kommen unbeschadet wieder heraus. */
  loeseRunen(ort, i) { const c = this.h[ort][i]; if (!c || !lies(c).runen.length) return nein('Hier steckt keine Rune'); this.gibRunen(c); this.tausche(ort, i, aendere(c, { runen: [] })); return { ok: true }; }
  praegeRune() { const g = this.zahle(0, this.r.runeSplitter); if (g) return nein(g); return { ok: true, rune: this.fundRune() }; }
  /** Eine selbst gewählte Rune der ersten Stufe. */
  waehleRune(rune) { if (this.g.runen[rune]?.stufe !== 1) return nein('Diese Rune lässt sich nicht prägen'); const g = this.zahle(0, this.r.runeWahl); if (g) return nein(g); this.h.runen[rune] = (this.h.runen[rune] ?? 0) + 1; return { ok: true, rune }; }
  /** Drei gleiche Runen werden eine der nächsten Stufe. */
  verstaerkeRune(rune) { const m = this.g.runen[rune]?.mehr; if (!m) return nein('Stärker geht es nicht'); if ((this.h.runen[rune] ?? 0) < 3) return nein('Dafür brauchst du drei gleiche'); this.h.runen[rune] -= 3; this.h.runen[m] = (this.h.runen[m] ?? 0) + 1; return { ok: true, rune: m }; }
  /** Was es kostet, eine einzelne Rune ohne Zwillinge eine Stufe höher zu bringen. null, wenn es das für diese Stufe nicht gibt. */
  veredelPreis(rune) { const r = this.g.runen[rune]; return r?.mehr ? this.r.runeVeredeln[r.stufe - 1] || null : null; }
  /** Veredelt eine Rune mit Splittern. Mit Ort und Sockel die eingesetzte, sonst eine aus dem Vorrat. */
  veredleRune(rune, ort = null, i = 0, sockel = 0) {
    const c = ort && this.h[ort][i], drin = c ? lies(c).runen : null; if (drin) rune = drin[sockel]; const n = this.veredelPreis(rune), m = this.g.runen[rune]?.mehr; if (!n) return nein(m ? 'Dafür brauchst du drei gleiche' : 'Stärker geht es nicht'); if (!drin && !this.h.runen[rune]) return nein('Die Rune fehlt');
    const g = this.zahle(0, n); if (g) return nein(g); if (!drin) { this.h.runen[rune]--; this.h.runen[m] = (this.h.runen[m] ?? 0) + 1; return { ok: true, rune: m }; }
    const neu = aendere(c, { runen: drin.map((r, k) => (k === sockel ? m : r)) }); this.tausche(ort, i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, rune: m };
  }
  /** Eine zufällige Rune. Geprägt immer Stufe I, als Fund später auch höher. */
  fundRune(stufe = 1) { const k = Object.keys(this.g.runen).filter((r) => this.g.runen[r].stufe === stufe && !this.g.runen[r].alt), r = k[Math.floor(this.h.spiel.zufall() * k.length)]; this.h.runen[r] = (this.h.runen[r] ?? 0) + 1; return r; }

  schmiedeUm(ort, i) {
    const c = this.h[ort][i]; if (!c || !this.h.ding(c).platz) return nein('Das lässt sich nicht umschmieden'); const g = this.zahle(this.r.umGold, this.r.umSplitter); if (g) return nein(g);
    const k = Object.keys(this.g.zusaetze).filter((z) => z !== lies(c).zusatz && !this.g.zusaetze[z].alt), neu = aendere(c, { zusatz: k[Math.floor(this.h.spiel.zufall() * k.length)] }); this.tausche(ort, i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu };
  }
  /** Ein Fluch verdoppelt die Werte und kostet Leben, solange das Teil angelegt ist. Er lässt sich nicht lösen. */
  verfluche(ort, i) { const c = this.h[ort][i]; if (!c || !this.h.ding(c).platz) return nein('Das lässt sich nicht verfluchen'); if (lies(c).fluch) return nein('Das Teil ist schon verflucht'); const g = this.zahle(this.r.fluch.gold, this.r.fluch.splitter); if (g) return nein(g); const neu = aendere(c, { fluch: true }); this.tausche(ort, i, neu); this.h.spiel.melde('geschmiedet', { id: neu }); return { ok: true, id: neu }; }
  schuetze(ort, i) { const c = this.h[ort][i]; if (!c) return; this.tausche(ort, i, aendere(c, { schloss: !lies(c).schloss })); }
  passt(code, platz) { return passt(this.h.ding(code), platz); }
}
