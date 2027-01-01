// Das Große Horn: Ruhmwert und Füllring bei den Befehlen der Wacht, die drei Karten, das Zielen mit Vorschau und der Folgeknopf während der Wirkung.
// Hier wird nur gewählt und gezeigt. Ob etwas gilt, was es trifft und was es kostet, entscheidet allein grossmacht.js.
import { zeichen } from './zeichen.js';
import { fuelle } from './talente.js';
const $ = (id) => document.getElementById(id);
const MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;
/** So weit (Bildpunkte) steht das Ziel beim Schieben über dem Finger, damit er es nicht verdeckt. */
const HUB = 62;
/** Diese Tasten haben im Kampf schon eine Aufgabe. */
const BELEGT = new Set([...'1234567890qwerdjkfgibouxsztnpvhmycl ']);
const zahl = (v, n = 1) => `${Math.round(v * 10 ** n) / 10 ** n}`.replace('.', ',');
const gegner = (n) => `${n} Gegner`;

export class Ruhmhorn {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.an = null; this.offen = false; this.bild = null;
    const k = this.knopf = document.createElement('button'); k.id = 'horn'; k.innerHTML = `<i></i><span>${zeichen('grosshorn', '#ffd98a')}</span><b></b>`; k.onclick = (e) => { e.stopPropagation(); this.druecke(); }; ui.wacht.ort.append(k);
    const feld = (id, rolle) => { const e = document.createElement('div'); e.id = id; e.hidden = true; e.setAttribute('role', rolle); $('buehne').append(e); return e; };
    this.wahl = feld('machtwahl', 'group'); this.wahl.ariaLabel = 'Großmacht wählen'; this.ziel = feld('machtziel', 'group'); this.ziel.ariaLabel = 'Ziel der Großmacht';
    this.ziel.innerHTML = '<p role="status"></p><button class="mab">Abbrechen</button><button class="mja"></button>'; this.ziel.children[1].onclick = () => this.brichAb(); this.ziel.children[2].onclick = () => this.bestaetige();
    this.folge = document.createElement('button'); this.folge.id = 'machtfolge'; this.folge.hidden = true; this.folge.innerHTML = '<span></span><div><b></b><small></small></div>'; this.folge.onclick = () => this.gibFolge(); $('buehne').append(this.folge);
    this.wahl.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.zu) this.schliesse(); else if (b.dataset.langsam) { app.schalteZeitlupe(); this.fuellWahl(true); } else this.waehle(b.dataset.id); };
  }
  /** Am PC oben auf dem Feld, auf dem Handy über der Bauleiste: Dort verdeckt die Zielleiste keinen Weg, und der Daumen erreicht sie. */
  stelle() { const ort = this.ui.wacht.breit ? $('buehne') : $('leiste'); if (this.ziel.parentElement !== ort) ort.append(this.ziel); }
  get macht() { return this.app.spiel.gross; }
  /** Wie schnell die Spielzeit läuft. Das eingestellte Tempo bleibt dabei unberührt, also gibt es auch nichts zurückzustellen. */
  get takt() { return this.an && this.app.zeitlupe ? this.macht.d.langsam : 1; }

  // ---------- Öffnen und Wählen ----------
  /** Der Knopf: während der Wirkung der zweite Befehl, sonst die drei Karten. */
  druecke() { if (this.an) this.brichAb(); else if (this.macht.an) this.gibFolge(); else if (this.offen) this.schliesse(); else this.oeffne(); this.app.wecke?.(); }
  oeffne() { if (!this.app.laeuft) return; this.ui.abwahl(); this.offen = true; this.fuellWahl(true); this.wahl.hidden = false; }
  schliesse() { const war = this.offen; this.offen = false; this.wahl.hidden = true; return war; }

  /** Woher der Ruhm dieser Welle kam. */
  herkunft() {
    const { zeit, sieg, boss, ueber } = this.macht.ruhm.konto, l = [[zeit, 'Kampfzeit'], [sieg, 'Siege'], [boss, 'Bossfortschritt']].filter(([v]) => v > 0.04).map(([v, t]) => `+${zahl(v)} ${t}`);
    return `${l.length ? l.join(' · ') : 'In dieser Welle noch nichts'}${ueber > 0.04 ? ` · ${zahl(ueber)} über dem Limit` : ''}`;
  }
  karte(id, i) {
    const m = this.macht, f = m.jetzt(id), h = m.hindernis(id);
    return `<button data-id="${id}" class="mkarte ${h ? 'zu' : ''}" style="--s:${f.farbe}"><span>${zeichen(f.zeichen, f.farbe)}</span><b>${MAUS ? `<kbd>${i + 1}</kbd> ` : ''}${f.kurz}</b><small>${f.gegen === 'alle' ? 'Boden und Luft' : 'Nur Boden'} · ${f.dauer} s</small><p>${fuelle(f.text, f)}</p><p class="mdann"><b>Danach: ${f.folge}</b> <i>${fuelle(f.folgetext, f)}</i></p><em>${h ? h.grund : f.ruf}</em></button>`;
  }
  fuellWahl(neu = false) {
    const m = this.macht, r = m.ruhm, w = this.app.spiel.wacht, hoch = Math.floor(r.wert + 1e-6), vier = w.macht && w.befehl(w.macht), stand = `${hoch}|${r.voll}|${this.herkunft()}|${m.auswahl.map((id) => m.hindernis(id)?.grund ?? '').join()}|${this.app.spiel.welle}|${this.app.zeitlupe}`; if (!neu && stand === this.stand) return; this.stand = stand;
    this.wahl.innerHTML = `<header><b>Ruhm ${hoch} von ${r.d.max}</b><span>${r.voll ? 'Bereit' : `Es fehlen ${Math.ceil(r.fehlt)}`}</span><button data-zu="1" aria-label="Schließen">✕</button></header><p class="mher">${this.herkunft()}</p><div>${m.auswahl.map((id, i) => this.karte(id, i)).join('')}</div>
      <footer><span>Jede dieser drei kostet ${r.d.kosten} Ruhm${vier ? `. ${vier.name} auf dem vierten Platz kostet ${vier.kosten} Energie` : ''}.</span><button data-langsam="1" role="switch" aria-checked="${!!this.app.zeitlupe}">Langsam zielen: ${this.app.zeitlupe ? 'an' : 'aus'}</button></footer>`;
  }
  waehle(id) {
    const h = this.macht.hindernis(id), f = this.macht.werte(id); if (h) { this.ui.sage(`${f.kurz}: ${h.grund}`); return; }
    this.ziele('ruf', id, f);
  }
  ziele(art, id, f) { this.ui.abwahl(); this.an = { art, id, f, spiel: this.app.spiel, p: null, fest: false, nr: null }; this.bild = null; this.stelle(); this.ziel.hidden = false; this.ziel.style.setProperty('--s', f.farbe); this.ziel.children[2].textContent = art === 'ruf' ? f.ruf : f.folge; this.zeigeZiel(); this.app.wecke?.(); }

  // ---------- Zielen ----------
  /** Ein Zug legt die Richtung fest. Sonst schiebt er das Bild, solange es vergrößert ist. */
  zieht() { return !!this.an && (this.gerichtet || !this.app.bild.vergroessert); }
  get gerichtet() { return this.an?.art === 'folge' && this.an.f.folgeziel === 'richtung'; }
  /** Wohin Finger oder Maus zeigen. Beim Schieben mit dem Finger liegt das Ziel darüber, ein Pfeil darf ihm folgen. */
  ort(e, f) { const hoch = e.pointerType !== 'mouse' && f?.weit && !this.gerichtet ? HUB : 0; return this.app.bild.feldpunkt({ clientX: e.clientX, clientY: e.clientY - hoch }, this.app.spiel); }
  /** Bewegung auf dem Feld. Ein Finger ändert das Ziel erst, wenn er schiebt, und nie beim Verschieben des Bildes. */
  bewege(e, f) { if (e.pointerType !== 'mouse' && !(f?.weit && this.zieht())) return; const p = this.ort(e, f); if (p) this.setze(p, false); }
  /** Losgelassen: Die Maus löst aus, der Finger legt nur das Ziel fest. */
  tippe(e, f) { if (f?.weit && !this.zieht()) return; const p = this.ort(e, f); if (!p) return; this.setze(p, true); if (e.pointerType === 'mouse') this.bestaetige(); else if (this.an) this.zeigeZiel(); }
  setze(p, fest) { const a = this.an; if (!a) return; a.p = p; a.fest = fest; a.nr = null; this.rechne(); if (fest && a.art === 'folge' && a.f.folgeziel === 'gegner') a.nr = this.bild.haupt?.nr ?? null; }
  /** Die Vorschau, wie sie jetzt gilt. Ein gewählter Gegner läuft weiter, das Ziel läuft mit. */
  rechne() {
    const a = this.an, m = this.macht; if (!a) { this.bild = null; return null; } if (a.nr !== null) { const g = this.app.spiel.gegner.aktiv.find((q) => q.nr === a.nr && !q.weg); if (g) a.p = { x: g.x, y: g.y }; else a.nr = null; }
    const v = a.art === 'ruf' ? m.vorschau(a.id, a.p) : m.folgeschau(a.p); this.bild = { ...v, art: a.art, id: a.id, farbe: a.f.farbe, p: a.p, von: a.art === 'folge' ? m.an : null, f: a.f }; return this.bild;
  }
  /** Gilt das Zielen noch? Ist die Welle vorbei oder der Ruhm fort, endet es von selbst. */
  pruefe() {
    const a = this.an; if (!a) return; const h = a.spiel !== this.app.spiel ? { grund: '' } : a.art === 'ruf' ? this.macht.hindernis(a.id) : this.macht.folgeHindernis(); if (!h || h.art === 'sperre') return;
    this.lass(); if (h.grund) this.ui.sage(h.grund);
  }
  /** Worte zur Vorschau: wer getroffen wird, mit Zeichen und Zahl, oder warum es nicht geht. */
  satz() {
    const b = this.bild, a = this.an; if (!b.ok) return `<span class="mnein">${zeichen('schaedel', '#ffb09a')}${b.grund}</span>`; const luft = b.ziele.filter((g) => g.daten.flug).length, boss = b.ziele.filter((g) => g.daten.leben).length, boden = b.ziele.length - luft, teil = (n, z, farbe, t) => (n ? `<span>${zeichen(z, farbe)}${n} ${t}</span>` : ''), s = this.app.spiel;
    const wohin = b.bahn && s.feld.zielorte?.length > 1 ? `<span>von ${s.daten.karte.ziele?.[b.bahn.ziel]?.name ?? 'dem Ziel'}</span>` : ''; return `<b>${a.art === 'ruf' ? a.f.kurz : `${a.f.folge} · noch ${zahl(this.macht.rest)} s`}</b>${teil(boden, 'stiefel', '#ffd9a0', 'am Boden')}${teil(luft, 'pfeile', '#9ad8ff', luft > 1 ? 'Flieger' : 'Flieger')}${teil(boss, 'krone', '#ff9a7a', boss > 1 ? 'Bosse' : 'Boss')}${wohin}`;
  }
  zeigeZiel() {
    if (!this.an) return; const b = this.rechne(), finger = !MAUS, text = b.p ? this.satz() : `<b>${this.an.art === 'ruf' ? this.an.f.kurz : this.an.f.folge}</b><span>${b.grund}</span>`; if (this._ztext !== text) { this._ztext = text; this.ziel.children[0].innerHTML = text; }
    const ja = this.ziel.children[2], geht = !!b.p && b.ok && !this.app.pause; if (ja.disabled === geht) ja.disabled = !geht; ja.hidden = !finger && !this.an.fest && !b.p;
  }
  bestaetige() {
    const a = this.an; if (!a) return; if (this.app.pause) { this.ui.sage('Das Spiel ist angehalten. Erst weiter, dann rufen.'); return; } this.rechne(); const r = a.art === 'ruf' ? this.macht.rufe(a.id, a.p) : this.macht.folge(a.p);
    if (!r.ok) { this.ui.sage(`${a.f.kurz}: ${r.grund}`); if (r.art !== 'ziel' && r.art !== 'sperre') this.lass(); else this.zeigeZiel(); return; } this.lass(); this.aktualisiere();
  }
  lass() { const war = !!this.an; this.an = this.bild = null; this._ztext = null; if (this.ziel) this.ziel.hidden = true; return this.schliesse() || war; }
  brichAb() { const a = this.an; if (!this.lass()) return false; if (a) this.ui.sage(a.art === 'ruf' ? 'Abgebrochen, der Ruhm bleibt' : `Abgebrochen, ${a.f.kurz} macht weiter`); return true; }

  // ---------- Zweiter Befehl ----------
  gibFolge() {
    const m = this.macht, a = m.an; if (!a || this.an) return; const h = m.folgeHindernis(), f = m.werte(a.id); if (h) { this.ui.sage(`${f.folge}: ${h.grund}`); return; }
    if (f.folgeziel) { this.ziele('folge', a.id, f); return; } if (this.app.pause) { this.ui.sage('Das Spiel ist angehalten. Erst weiter, dann befehlen.'); return; } m.folge(); this.aktualisiere();
  }
  /** Was der Befehl gerade wert ist, in einem Satz. */
  folgesatz() {
    const m = this.macht, a = m.an, f = m.werte(a.id), h = m.folgeHindernis(), rest = `noch ${zahl(m.rest)} s`; if (a.kehrt) return ['Die Reiter kehren heim', rest]; if (a.sturz) return ['Niva stürzt', '']; if (h?.art === 'ruhe') return [f.kurz, `Geht in der nächsten Welle weiter · ${rest}`];
    if (a.id === 'ritt') return [`${f.folge} · ${rest}`, h ? h.grund : `holt jetzt ${gegner(m.folgeschau().ziele.length)} ein`]; const n = m.offen, w = a.id === 'korr' ? ['Schlag entfällt', 'Schläge entfallen'] : ['Salve entfällt', 'Salven entfallen'];
    return [`${f.folge} · ${rest}`, h ? h.grund : `${n ? `${n} ${w[+(n > 1)]}` : 'nichts entfällt mehr'} · ${m.folgeschau().schaden} Schaden`];
  }

  // ---------- Tasten ----------
  /** Eine Taste öffnet, 1 bis 3 wählen nur in den geöffneten Karten, Eingabe bestätigt, Esc bricht ab. Dauerndes Drücken löst nur einmal aus. */
  taste(e) {
    const k = e.key.toLowerCase(), halt = () => { e.preventDefault(); return true; }; if (k === 'escape') return (this.an || this.offen) ? (this.brichAb(), halt()) : false;
    if (this.an && k === 'enter') { if (!e.repeat) this.bestaetige(); return halt(); } if (this.offen && !e.shiftKey && /^[1-3]$/.test(k)) { if (!e.repeat) this.waehle(this.macht.auswahl[+k - 1]); return halt(); }
    if (!e.shiftKey && k === this.app.horntaste) { if (!e.repeat) this.druecke(); return halt(); } return false;
  }
  /** Warum eine Taste nicht frei ist, sonst null. */
  static sperre(k) { return k.length !== 1 ? 'Nimm einen Buchstaben oder ein Zeichen' : BELEGT.has(k) ? `${k.toUpperCase()} ist schon belegt` : null; }

  // ---------- Anzeige ----------
  melde(art, e) {
    if (art === 'ruhmvoll') { this.ui.sage(`Das Große Horn ist bereit${MAUS ? ` (${this.app.horntaste.toUpperCase()})` : ''}`); this.knopf.classList.remove('frisch'); if (!this.app.ruhig) { void this.knopf.offsetWidth; this.knopf.classList.add('frisch'); } }
    if (art === 'grossende') this.ui.sage(`${this.macht.werte(e.id).kurz}: ${e.satz}`, 4200);
  }
  /** Erklärung beim langen Drücken. */
  erklaere() { const r = this.macht.ruhm; return `<b>Das Große Horn</b>Bei ${r.d.max} Ruhm rufst du eine von drei Großmächten. Ruhm kommt aus Kampfzeit, besiegten Gegnern und Bossen.<small>${[`Ruhm ${Math.floor(r.wert + 1e-6)}`, this.herkunft(), ...(MAUS ? [`Taste ${this.app.horntaste.toUpperCase()}`] : [])].join(' · ')}</small>`; }
  /** Schreibt nur, was sich geändert hat. */
  aktualisiere() {
    const m = this.macht, r = m.ruhm, k = this.knopf, a = m.an, an = this.app.laeuft; this.pruefe(); const wert = Math.floor(r.wert + 1e-6), voll = r.voll && !a; k.hidden = !an; if (!an) { this.lass(); this.folge.hidden = true; return; }
    const text = a ? `${Math.ceil(m.rest)}` : `${wert}`, grad = `${Math.round((a ? Math.min(1, m.rest / (m.werte(a.id).dauer)) : wert / r.d.max) * 360)}deg`, klasse = `${voll ? 'voll' : ''}${a ? ' wirkt' : ''}${this.offen || this.an ? ' an' : ''}${k.classList.contains('frisch') && voll ? ' frisch' : ''}`.trim();
    if (k._t !== text) { k._t = text; k.children[2].textContent = text; } if (k._g !== grad) { k._g = grad; k.style.setProperty('--v', grad); } if (k.className !== klasse) k.className = klasse; const farbe = a ? m.werte(a.id).farbe : '#ffd24a'; if (k._f !== farbe) { k._f = farbe; k.style.setProperty('--s', farbe); }
    const name = a ? `${m.werte(a.id).folge}, ${m.werte(a.id).kurz} wirkt noch ${text} Sekunden` : `Großes Horn, ${wert} von ${r.d.max} Ruhm${voll ? ', bereit' : ''}`; if (k.ariaLabel !== name) k.ariaLabel = name;
    if (this.offen) this.fuellWahl(); if (this.an) this.zeigeZiel();
    const f = this.folge, zeig = !!a && !this.an; if (f.hidden === zeig) f.hidden = !zeig; if (!zeig) return; if (f._id !== a.id) { f._id = a.id; f.style.setProperty('--s', farbe); f.firstChild.innerHTML = zeichen(m.werte(a.id).zeichen, farbe); }
    const [oben, unten] = this.folgesatz(), zu = !!m.folgeHindernis(); if (f._o !== oben) { f._o = oben; f.children[1].children[0].textContent = oben; } if (f._u !== unten) { f._u = unten; f.children[1].children[1].textContent = unten; } f.classList.toggle('zu', zu); f.ariaDisabled = String(zu);
  }
}
