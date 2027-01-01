// Die Wechselstube zum Antippen: geben, erhalten, Menge, Konto danach. Gerechnet und gebucht wird in wechselstube.js.
import { ROHNAME, ROHSTOFFE } from './wechselstube.js';
import { fehltText } from './ausbau.js';
import { zeichen } from './zeichen.js';
const $ = (id) => document.getElementById(id), BILD = { gold: ['muenze', '#f0c04a'], holz: ['holz', '#d99a55'], splitter: ['splitter', '#9ad8ff'] };
const zahl = (n) => n.toLocaleString('de-DE'), bild = (r) => zeichen(...BILD[r]), menge = (r, n) => `${zahl(n)} ${ROHNAME[r]}`;

export class Stubenfenster {
  constructor(app, ui) { this.app = app; this.ui = ui; this.von = 'gold'; this.nach = 'splitter'; this.pakete = 1; this.ziel = null; this.reihe = ['gold', 'splitter', 'holz']; }
  get stube() { return this.app.spiel.stube; }

  /** @param ziel { name, kosten }: Wofür gerade etwas fehlt. Dann steht der passende Tausch schon da. `her` führt danach zurück. */
  zeige(ziel = null, her = null) { if (!this.app.spiel.endlos.an) { this.ui.sage(this.stube.hindernis); return; } this.ziel = ziel; this.pakete = 1; this.male(); if (her) this.ui.auswahl.her = her; }

  /** Die Schritte, die der grüne Knopf bucht. */
  get schritte() { return [{ von: this.von, nach: this.nach, pakete: this.pakete }]; }

  male() {
    const s = this.stube, w = this.ui.auswahl, her = w.offen ? w.her : null, k = s.konto, kv = s.kurs('gold', 'holz'), rv = s.kurs('holz', 'gold'), hs = s.kurs('holz', 'splitter');
    if (!s.gibtEs(this.von, this.nach)) { this.von = 'gold'; this.nach = 'holz'; }
    const kurs = s.kurs(this.von, this.nach), max = s.hoechstens(this.von, this.nach); this.pakete = Math.max(1, Math.min(this.pakete, Math.max(1, max))); const t = s.rechne(this.von, this.nach, this.pakete), danach = s.danach(this.schritte), zu = s.hindernis;
    w.oeffne('Wechselstube', `${hs.gibt} Holz entspricht ${hs.erhaelt} Splittern. Kaufen für ${kv.gibt} Gold, verkaufen für ${rv.erhaelt} Gold.`, 'stube'); w.her = her;
    const sorten = (seite, an) => ROHSTOFFE.map((r) => `<button data-${seite}="${r}" class="${r === an ? 'an' : ''}" aria-pressed="${r === an}">${bild(r)}${ROHNAME[r]}</button>`).join('');
    const konto = (nach) => `<div class="konto">${ROHSTOFFE.map((r) => `<div>${bild(r)}${ROHNAME[r]}<b>${nach && nach[r] !== k[r] ? `<s>${zahl(k[r])}</s> ${zahl(nach[r])}` : zahl(k[r])}</b></div>`).join('')}</div>`;
    $('wkarten').innerHTML = `${this.fehlfeld()}<div class="handel"><div><h2>Ich gebe</h2><div class="sorte">${sorten('von', this.von)}</div></div><button data-tu="dreh" aria-label="Richtung tauschen">⇄</button><div><h2>Ich erhalte</h2><div class="sorte">${sorten('nach', this.nach)}</div></div></div>
      <p class="kurs">${menge(this.von, kurs.gibt)} für ${menge(this.nach, kurs.erhaelt)}. Getauscht werden nur ganze Pakete.</p>
      <div class="menge"><button data-dazu="-1" aria-label="Ein Paket weniger">−</button><output aria-live="polite">${zahl(t.erhaelt)}<small>${ROHNAME[this.nach]}</small></output><button data-dazu="1" aria-label="Ein Paket mehr">+</button></div>
      <div class="menge">${[1, 5, 10].map((n) => `<button data-menge="${n}" class="${this.pakete === n ? 'an' : ''}">${n}</button>`).join('')}<button data-menge="max" class="${max && this.pakete === max ? 'an' : ''}">Maximal</button></div>${konto(danach)}
      <button class="gruen" data-tu="tausche" ${zu || !danach ? 'disabled' : ''}>${zu ?? (danach ? `${menge(this.von, t.gibt)} gegen ${menge(this.nach, t.erhaelt)} tauschen` : `Es fehlen ${menge(this.von, t.gibt - k[this.von])}`)}</button>
      <button data-tu="zurueck" ${s.umkehrbar ? '' : 'disabled'}>Letzten Tausch zurücknehmen</button>`;
    const nr = s.nr; for (const b of $('wkarten').querySelectorAll('button')) b.onclick = () => this.tue(b.dataset, nr, max);
  }

  /** Für ein Ziel fehlt etwas: die Fehlmenge, bezahlt in der gewählten Reihenfolge, mit dem Stand danach. */
  fehlfeld() {
    if (!this.ziel) return ''; const s = this.stube, f = s.fehlt(this.ziel.kosten); if (!Object.keys(f).length) return `<div class="kurs ziel"><b>${this.ziel.name}</b><br>Jetzt reicht alles. Zurück geht es unten.</div>`;
    const e = this.plan = s.ergaenze(this.ziel.kosten, this.reihe), nach = Object.keys(f), quellen = ROHSTOFFE.filter((r) => !(nach.length === 1 && nach[0] === r) && (r !== 'splitter' || this.app.spiel.haupt));
    const was = e.schritte.map((q) => { const t = s.rechne(q.von, q.nach, q.pakete); return `${menge(q.von, t.gibt)} für ${menge(q.nach, t.erhaelt)}`; }).join(', ');
    return `<div class="kurs ziel"><b>Für „${this.ziel.name}“ fehlt: ${fehltText(f).slice(5)}</b><p class="menge"><span>Zuerst nehmen</span>${quellen.map((r) => `<button data-zuerst="${r}" class="${this.reihe.find((q) => quellen.includes(q)) === r ? 'an' : ''}">${ROHNAME[r]}</button>`).join('')}</p>
      ${e.reicht ? `${was}. Danach hast du ${ROHSTOFFE.map((r) => menge(r, e.danach[r])).join(', ')}, und der Kauf geht.<button class="gruen" data-tu="ergaenze" ${s.hindernis ? 'disabled' : ''}>${s.hindernis ?? 'Genau das Fehlende tauschen'}</button>` : 'Dein Vorrat reicht dafür auch mit Tauschen noch nicht.'}</div>`;
  }

  tue(d, nr, max) {
    const s = this.stube, w = this.ui.auswahl; let r = null;
    if (d.von) { if (d.von === this.nach) this.nach = this.von; this.von = d.von; } if (d.nach) { if (d.nach === this.von) this.von = this.nach; this.nach = d.nach; } if (d.tu === 'dreh') [this.von, this.nach] = [this.nach, this.von];
    if (d.dazu) this.pakete = Math.max(1, Math.min(Math.max(1, max), this.pakete + +d.dazu)); if (d.menge) this.pakete = d.menge === 'max' ? Math.max(1, max) : +d.menge;
    if (d.zuerst) this.reihe = [d.zuerst, ...this.reihe.filter((q) => q !== d.zuerst)];
    if (d.tu === 'tausche') r = s.tausche(this.schritte, nr); if (d.tu === 'ergaenze') r = s.tausche(this.plan.schritte, nr); if (d.tu === 'zurueck') r = s.nimmZurueck();
    if (r) this.ui.sage(r.ok ? (d.tu === 'zurueck' ? 'Tausch zurückgenommen' : 'Getauscht') : r.grund); if (r?.ok && d.tu === 'ergaenze' && w.her) { w.zurueck(); return; } this.male();
  }
}
