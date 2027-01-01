// Neues Spiel in drei Schritten: Held, Karte, Schwierigkeit. Die letzte Wahl ist schon eingestellt.
import { modusVon, wahlkarte } from './grenzland.js';
import { einfach, zeichen } from './zeichen.js';
import { miniatur } from './uebersicht.js';
import { karteFuer, neueSaat } from './wege.js';
import { fuelle } from './talente.js';
import { neueFrontsaat } from './fronten.js';
import { zeigeAuftrag } from './auftrag.js';
import { komma, proz } from './teiltexte.js';
import { GRUPPEN, HAUPT, LEER, finde, gefiltert, kann, steckbrief } from './heldenwahl.js';
const $ = (id) => document.getElementById(id);
const SCHRITTE = [['held', 'Held'], ['karte', 'Karte'], ['grad', 'Schwierigkeit']];
const GRADBILD = { leicht: ['blatt', '#8fdc7a'], normal: ['schild', '#ffd24a'], schwer: ['schaedel', '#ff8a7a'] };
const PFEIL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const SCHALTER = Object.entries(GRUPPEN).flatMap(([g, q]) => Object.entries(q).map(([k, [name]]) => [g, k, name]));
const LUPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>';
const STERN = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 2.8 2.8 6 6.500.800-4.800 4.500 1.300 6.500-5.800-3.200-5.800 3.200 1.300-6.500L2.700 9.600l6.500-.800z"/></svg>';
const BREIT = matchMedia('(min-width:1100px)');
const satz = (f, n = 1) => { const q = { ...f, ...f.effekt, ...f.glut, ...f.begleiter, ...f.werte }, w = (k) => (Array.isArray(q[k]) ? q[k][n - 1] : q[k]); return f.text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => (p ? proz(w(k)) : komma(w(k)))); };

export class Vorbereitung {
  constructor(app, ui) { this.app = app; this.ui = ui; this.schritt = 0; this.filter = { ...LEER }; this.auf = BREIT.matches; this.gegen = null; this.her = null; this.baue(); }
  get offen() { return $('start').classList.contains('an'); }
  schliesse() { $('start').classList.remove('an'); }

  baue() {
    const { app } = this, d = app.daten, { helden: h } = d.helden, { karten } = d, { grade } = d.wellen, w = app.auswahl;
    $('start').innerHTML = `<nav class="mschritte" aria-label="Schritte">${SCHRITTE.map(([k, t], i) => `<button data-i="${i}"><b>${t}</b><small></small></button>`).join('')}</nav>
      <section class="mseite" data-s="held"><div class="mfenster" id="mnfenster" tabindex="0" aria-label="Held drehen: ziehen oder Pfeiltasten"><button id="mnvor" class="mpfeil" aria-label="Voriger Held">${PFEIL}</button><button id="mnnach" class="mpfeil" aria-label="Nächster Held">${PFEIL}</button><p class="mhilfe">Ziehen dreht, Wischen wechselt</p></div>
        <div class="mtafel"><div class="mname"><h2></h2><p></p><button id="mnstern">${STERN}</button></div>
        <div class="msuche"><label>${LUPE}<input id="mnsuche" type="search" placeholder="Suchen" aria-label="Held suchen, nach Name oder Klasse" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label><button id="mnfilter" aria-controls="mnschalter"></button><button id="mngegen">Vergleichen</button></div>
        <div class="mfilter" id="mnschalter" role="group" aria-label="Helden filtern">${SCHALTER.map(([g, k, t]) => `<button data-g="${g}" data-k="${k}">${t}</button>`).join('')}</div><p class="mtreffer" role="status" hidden><span></span><button id="mnalle">Alle zeigen</button></p>
        <div class="mhelden">${Object.keys(h).map((k) => `<button data-k="${k}" aria-label="${h[k].name}, ${h[k].klasse}"><canvas width="128" height="128"></canvas><b>${h[k].name}</b></button>`).join('')}</div>
        <div class="mvergleich" hidden></div><div class="mtext"><p class="mrolle"></p><ul class="mkann"></ul><div class="mkoennen"></div><p class="merklaert" role="status"></p><p class="mtipp"></p><p class="mbuecher"><button id="mngegner">Gegnerbuch</button><button id="mnturm">Turmbuch</button></p></div></div></section>
      <section class="mseite" data-s="karte" hidden><div class="mkarten"><div class="mmodus" role="group" aria-label="Kartenmodus"><button data-m="klassisch">Klassisch</button><button data-m="fronten">Wechselnde Fronten</button><button data-m="grenzlande">Grenzlande</button></div>${[...Object.keys(karten), ...Object.keys(d.fronten), ...Object.keys(d.grenzland)].map((k) => `<button data-k="${k}" data-m="${modusVon(karten[k])}" class="${karten[k].tore ? 'mfront' : ''}"><canvas width="${karten[k].tore ? 264 : 176}" height="${karten[k].tore ? 300 : 224}"></canvas><span><b>${karten[k].tore ? karten[k].kurz : karten[k].name}</b><small></small></span></button>`).join('')}</div>
        <div class="mtafel"><p class="mktext"></p><div class="mplan" role="group" aria-label="Angriffsplan" hidden><label>Plan<input id="mnplan" type="number" inputmode="numeric" min="1" max="999999" step="1"></label><button id="mnplanneu">Neuer Plan</button><button id="mnplanrat">Vorschlag</button><button id="mnuebung">Üben mit MUEHLE-01</button></div><div class="mwege" role="group" aria-label="Weg und Eingang"><button data-k="wechselnd">Wechselnder Weg</button><button data-k="fest">Fester Weg</button><button class="mwurf">Neu würfeln</button></div><p class="mwtext"></p></div></section>
      <section class="mseite" data-s="grad" hidden><div class="mfenster" id="mgfenster"></div><div class="mgrade">${Object.keys(grade).map((k) => `<button data-k="${k}">${zeichen(...(GRADBILD[k] ?? ['schild', '#ffd24a']))}<span><b>${grade[k].name}</b><small></small></span></button>`).join('')}</div><div class="mgross"><h3>Deine Großmächte</h3><p>Alle drei sind dabei. Ab 100 Ruhm rufst du im Kampf eine davon.</p><div>${d.grossmaechte.auswahl.map((k) => { const f = d.grossmaechte.maechte[k]; return `<button data-k="${k}" style="--s:${f.farbe}">${zeichen(f.zeichen, f.farbe)}<b>${f.kurz}</b><small>${f.gegen === 'alle' ? 'Boden und Luft' : 'Nur Boden'}</small></button>`; }).join('')}</div><p class="mgtext" role="status"></p></div></section>
      <footer class="mfuss"><button id="mnzu" class="mneben">${PFEIL}Zurück</button><button id="mnlos" class="mhaupt"><span><b></b><small></small></span></button></footer>`;
    const m = $('start'), alle = (q) => [...m.querySelectorAll(q)]; for (const b of alle('.mhelden button')) app.bild.symbol?.(b.firstChild, `held-${b.dataset.k}`);
    for (const b of alle('.mschritte button')) b.onclick = () => this.gehe(+b.dataset.i); for (const b of alle('.mhelden button')) b.onclick = () => (this.gegen ? this.stelleGegen(b.dataset.k) : this.waehleHeld(b.dataset.k));
    for (const b of alle('.mfilter button')) b.onclick = () => { const { g, k } = b.dataset; this.filter[g] = this.filter[g] === k ? null : k; this.zeigeFilter(); };
    const suche = $('mnsuche'); suche.oninput = () => { this.filter.text = suche.value; this.zeigeFilter(); }; $('mnalle').onclick = () => this.leereFilter(); $('mnfilter').onclick = () => { this.auf = !this.auf; this.zeigeFilter(); };
    // Die Eingabetaste führt nur zum ersten Treffer hin, gewählt wird er erst mit dem nächsten Druck. Escape leert zuerst die Suche.
    suche.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); suche.blur(); m.querySelector('.mhelden button:not([hidden])')?.focus(); } else if (e.key === 'Escape' && suche.value) { e.preventDefault(); e.stopPropagation(); this.filter.text = suche.value = ''; this.zeigeFilter(); } };
    $('mnstern').onclick = () => { app.merkliste.wechsle(w.held); this.zeigeSterne(); if (this.filter.merk) this.zeigeFilter(); }; $('mngegen').onclick = () => { if (this.gegen) this.endeVergleich(); else { this.auf = false; this.zeigeFilter(); this.stelleGegen(this.vorschlag()); } };
    const zurueck = () => this.zeige(true, this.her); $('mngegner').onclick = () => { this.schliesse(); this.ui.gegnerbuch.zeige('ghul', zurueck); }; $('mnturm').onclick = () => { this.schliesse(); this.ui.auswahl.buch(); this.ui.auswahl.her = zurueck; };
    for (const b of alle('.mkarten [data-k]')) b.onclick = () => { w[{ fronten: 'front', grenzlande: 'grenz' }[b.dataset.m] ?? 'karte'] = b.dataset.k; this.zeigeWahl(); }; for (const b of alle('.mmodus button')) b.onclick = () => { w.modus = b.dataset.m; this.zeigeWahl(); m.querySelector('.mkarten').scrollTop = 0; };
    const plan = $('mnplan'); plan.onchange = () => { w.frontsaat = Math.min(999999, Math.max(1, Math.floor(+plan.value) || 1)); this.zeigeWahl(); }; $('mnplanneu').onclick = () => { w.frontsaat = neueFrontsaat(); this.zeigeWahl(); }; $('mnplanrat').onclick = () => { w.frontsaat = d.karten[w.front].front.vorschlag; this.zeigeWahl(); }; $('mnuebung').onclick = () => { this.schliesse(); zeigeAuftrag(app, this.ui, 'muehle01', () => { this.zeige(true, this.her); this.gehe(1); }); }; for (const b of alle('.mgrade button')) b.onclick = () => { w.grad = b.dataset.k; this.zeigeWahl(); };
    for (const b of alle('.mgross button')) b.onclick = () => { const f = d.grossmaechte.maechte[b.dataset.k]; for (const q of alle('.mgross button')) q.setAttribute('aria-pressed', String(q === b)); m.querySelector('.mgtext').innerHTML = `<b>${f.name}</b> ${fuelle(f.text, f)} <b>${f.folge}</b> ${fuelle(f.folgetext, f)} ${f.tipp}`; }; alle('.mgross button')[0].click();
    for (const b of alle('.mwege [data-k]')) b.onclick = () => { w.wechselnd = b.dataset.k === 'wechselnd'; this.maleKarten(); }; m.querySelector('.mwurf').onclick = () => { w.saat = neueSaat(); this.maleKarten(); };
    $('mnzu').onclick = () => this.zurueck(); $('mnlos').onclick = () => { if (this.schritt < 2) { this.gehe(this.schritt + 1); return; } this.schliesse(); app.neu(); };
    for (const [id, n] of [['mnvor', -1], ['mnnach', 1]]) $(id).onclick = (e) => { if (!e.detail) this.blaettere(n); }; /* Tipps zählt greife, das hier ist für Tastatur und Vorleser */ this.greife($('mnfenster'));
  }
  /** Langsam ziehen dreht den Helden, ein schneller Wisch wechselt ihn. Ein Tipp auf einen Pfeil oder an den linken und rechten Rand blättert, auch wenn der Finger dabei etwas rutscht. */
  greife(f) {
    let ab = null; f.onpointerdown = (e) => { if (e.button > 0 || !e.isPrimary) return; const r = f.getBoundingClientRect(), x = e.clientX - r.left, seite = Math.max(64, r.width * 0.2), pfeil = e.target.closest('.mpfeil'); ab = { x: e.clientX, y: e.clientY, t: e.timeStamp, dreh: this.ui.szene.dreh, pfeil, n: pfeil ? (pfeil.id === 'mnvor' ? -1 : 1) : x < seite ? -1 : x > r.width - seite ? 1 : 0 }; pfeil?.classList.add('gedrueckt'); try { f.setPointerCapture(e.pointerId); } catch { /* geht auch ohne */ } };
    f.onpointermove = (e) => { if (ab && !ab.pfeil) this.ui.szene.dreh = ab.dreh + (e.clientX - ab.x) * 0.012; }; f.onpointercancel = () => { ab?.pfeil?.classList.remove('gedrueckt'); ab = null; };
    f.onpointerup = (e) => { if (!ab) return; const dx = e.clientX - ab.x, schnell = e.timeStamp - ab.t < 350; const a = ab, dy = Math.abs(e.clientY - a.y); ab = null; a.pfeil?.classList.remove('gedrueckt'); if (a.n && (a.pfeil ? Math.abs(dx) < 45 && dy < 60 : schnell && Math.abs(dx) < 12 && dy < 12)) { this.ui.szene.dreh = a.dreh; this.blaettere(a.n); } else if (schnell && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - a.y) * 1.5) { this.ui.szene.dreh = a.dreh; this.blaettere(dx < 0 ? 1 : -1); } };
    f.onkeydown = (e) => { const r = { ArrowLeft: -0.3, ArrowRight: 0.3 }[e.key]; if (r && e.target === f) { e.preventDefault(); e.stopPropagation(); this.ui.szene.dreh += r; } };
  }
  liste() { return finde(this.app.daten.helden.helden, this.filter, this.app.merkliste); }
  /** Blättert durch die Treffer. Steht der gewählte Held nicht darunter, beginnt es am Rand. */
  blaettere(n) { const l = this.liste(); if (!l.length) return; const i = l.indexOf(this.app.auswahl.held); if (this.gegen) this.endeVergleich(); this.waehleHeld(i < 0 ? l.at(n > 0 ? 0 : -1) : l[(i + n + l.length) % l.length]); }
  leereFilter() { this.filter = { ...LEER }; $('mnsuche').value = ''; this.zeigeFilter(); }
  /** Zeigt nur, was passt. Den gewählten Helden tauscht das nie aus. */
  zeigeFilter() {
    const m = $('start'), l = this.liste(), an = gefiltert(this.filter), zahl = SCHALTER.filter(([g, k]) => this.filter[g] === k).length, held = this.app.auswahl.held, alle = Object.keys(this.app.daten.helden.helden).length; const reihe = m.querySelector('.mhelden');
    for (const b of m.querySelectorAll('.mfilter button')) b.setAttribute('aria-pressed', String(this.filter[b.dataset.g] === b.dataset.k)); m.querySelector('.mfilter').hidden = !this.auf; const f = $('mnfilter'); f.textContent = zahl ? `Filter · ${zahl}` : 'Filter'; f.setAttribute('aria-expanded', String(this.auf)); f.classList.toggle('an', zahl > 0);
    for (const b of reihe.children) { const i = l.indexOf(b.dataset.k); b.hidden = i < 0; b.style.order = this.filter.merk === 'zuletzt' ? i : ''; } reihe.hidden = !l.length;
    const p = m.querySelector('.mtreffer'); p.hidden = !an; if (an) p.firstChild.textContent = !l.length ? (this.filter.merk === 'fav' && !this.app.merkliste.fav.length ? 'Noch keine Favoriten. Der Stern neben dem Namen merkt einen Helden.' : this.filter.merk === 'zuletzt' && !this.app.merkliste.zuletzt.length ? 'Du hast hier noch kein Spiel begonnen.' : 'Kein Held passt dazu.') : `${l.length} von ${alle} Helden${l.includes(held) ? '' : `. ${this.app.daten.helden.helden[held].name} bleibt gewählt`}`;
    if (l.includes(held)) this.rolleHeld(); else reihe.scrollLeft = 0;
  }
  zeigeSterne() { const m = $('start'), { fav } = this.app.merkliste, an = fav.includes(this.app.auswahl.held), b = $('mnstern'); b.setAttribute('aria-pressed', String(an)); b.ariaLabel = an ? 'Aus den Favoriten nehmen' : 'Zu den Favoriten'; for (const k of m.querySelectorAll('.mhelden button')) k.classList.toggle('fav', fav.includes(k.dataset.k)); }

  // ---------- Vergleich ----------
  /** Neben wen der gewählte Held zuerst gestellt wird: ein Favorit, ein zuletzt gespielter, sonst der nächste. */
  vorschlag() { const { held } = this.app.auswahl, { fav, zuletzt } = this.app.merkliste, l = Object.keys(this.app.daten.helden.helden); return [...fav, ...zuletzt, l[(l.indexOf(held) + 1) % l.length]].find((k) => k !== held); }
  /** Stellt einen zweiten Helden daneben. Gewählt bleibt der erste, bis man auf „nehmen“ drückt. */
  stelleGegen(k) {
    const { app } = this, m = $('start'), { held } = app.auswahl; if (k === held) return; this.gegen = k; const [a, b] = [held, k].map((id) => (this.briefe ??= new Map()).get(id) ?? this.briefe.set(id, steckbrief(app.daten, id)).get(id)), H = app.daten.helden.helden, paar = [a, b];
    const spalten = (f) => `<div class="paar">${paar.map((q, i) => `<div>${f(q, i)}</div>`).join('')}</div>`, stark = app.daten.helden.regeln.ultimativAb, v = m.querySelector('.mvergleich');
    v.innerHTML = `<div class="paar mkopf">${paar.map((q, i) => `<button data-nimm="${i}" class="${i ? '' : 'jetzt'}"><b>${H[q.id].name}</b><small>${H[q.id].klasse}</small><em>${i ? 'Diesen nehmen' : 'Gewählt'}</em></button>`).join('')}</div><p class="mhinweis">Tippe oben einen anderen Helden an, um ihn daneben zu stellen.</p>
      ${spalten((q) => `<p>${H[q.id].text}</p>`)}<h3>Stufe 1, ohne Ausrüstung</h3><ul class="gegenueber">${a.werte.map((w, i) => { const z = b.werte[i]; return `<li><b class="${w.n > z.n ? 'vorn' : ''}">${w.text}</b><span>${w.name}</span><b class="${z.n > w.n ? 'vorn' : ''}">${z.text}</b></li>`; }).join('')}<li><b>${HAUPT[H[a.id].haupt][0]}</b><span>Hauptwert</span><b>${HAUPT[H[b.id].haupt][0]}</b></li></ul>
      <h3>Das können sie</h3>${spalten((q) => `<ul class="mliste">${q.kann.map((e) => `<li><b>${e.text}</b>${e.durch.length ? `<small>${e.durch.join(', ')}</small>` : ''}</li>`).join('')}</ul>`)}
      <h3>Fähigkeiten</h3>${spalten((q) => `<ul class="mliste mitbild">${q.faehigkeiten.map((f, i) => `<li>${zeichen(f.zeichen, f.farbe)}<span><b>${f.name}</b><small>${[f.mana ? `${f.mana} Mana, alle ${f.abkling} s` : 'Wirkt von allein', i === 3 && `ab Stufe ${stark}`, i === 4 && `ab Stufe ${app.daten.helden.regeln.fuenfteAb}`].filter(Boolean).join(', ')}</small></span></li>`).join('')}</ul>`)}
      <h3>Später zur Wahl</h3>${spalten((q) => `<ul class="mliste">${q.arten.length ? `<li><b>Arten von ${q.faehigkeiten[3].name}</b><small>${q.arten.join(', ')}</small></li>` : ''}<li><b>Heldenbauten</b><small>${q.bauten.join(', ')}</small></li></ul>`)}`;
    for (const e of v.querySelectorAll('[data-nimm]')) e.onclick = () => { this.endeVergleich(); if (e.dataset.nimm === '1') this.waehleHeld(k); }; if (!m.classList.contains('vergleicht')) v.scrollTop = 0; this.zeigeVergleich();
  }
  endeVergleich() { this.gegen = null; this.zeigeVergleich(); }
  zeigeVergleich() { const m = $('start'), an = !!this.gegen; m.classList.toggle('vergleicht', an); m.querySelector('.mvergleich').hidden = !an; m.querySelector('.mtext').hidden = m.querySelector('.mname').hidden = an; const b = $('mngegen'); b.textContent = an ? 'Vergleich zu' : 'Vergleichen'; b.setAttribute('aria-pressed', String(an)); for (const k of m.querySelectorAll('.mhelden button')) k.classList.toggle('gegen', k.dataset.k === this.gegen); }
  rolleHeld() { const b = $('start').querySelector(`.mhelden [data-k="${this.app.auswahl.held}"]`), r = b.parentElement; r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: this.app.ruhig ? 'auto' : 'smooth' }); }

  /** `her` führt zurück, woher man kam, sonst geht es ins Startmenü. */
  zeige(_ = true, her = this.her) {
    this.her = her; const w = this.app.auswahl, d = this.app.daten; if (!d.helden.helden[w.held]) w.held = 'krieger'; if (!d.karten[w.karte]) w.karte = 'wald'; if (!d.karten[w.front]?.tore) w.front = 'front-muehle'; if (!d.karten[w.grenz]?.sonder) w.grenz = 'grenz-honig'; if (!d.wellen.grade[w.grad]) w.grad = 'normal';
    this.app.laeuft = false; $('start').classList.add('an'); this.gegen = null; this.zeigeVergleich(); if (!this.liste().includes(w.held)) this.leereFilter(); this.ui.szene.zeige(w.held, $('mnfenster'), 1); this.waehleHeld(w.held); this.zeigeFilter(); this.frisch = false; this.gehe(0); this.app.passe?.();
  }
  zurueck() { if (this.schritt) { this.gehe(this.schritt - 1); return; } this.schliesse(); if (this.her) this.her(); else this.ui.haupt.zeige(); }
  gehe(i) {
    this.schritt = i; const m = $('start'); m.dataset.schritt = SCHRITTE[i][0]; for (const s of m.querySelectorAll('.mseite')) s.hidden = s.dataset.s !== SCHRITTE[i][0];
    for (const b of m.querySelectorAll('.mschritte button')) { if (+b.dataset.i === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); } this.zeigeWahl(); this.ui.szene.zeige(this.app.auswahl.held, $(i === 2 ? 'mgfenster' : 'mnfenster'), i === 2 ? 0 : 1); if (i === 0) this.rolleHeld(); else m.querySelector('[data-s="karte"] .mkarten').scrollTop = 0; if (i === 1 && !this.frisch) this.maleKarten(); this.app.wecke?.();
  }
  /** Steht die Wahl auf „Wechselnde Fronten“? Klassische Wahl und Frontwahl bleiben getrennt gemerkt. */
  get modus() { return ['fronten', 'grenzlande'].includes(this.app.auswahl.modus) ? this.app.auswahl.modus : 'klassisch'; }
  get fronten() { return this.app.auswahl.modus === 'fronten'; }
  /** Eigene Wahl oben in den Schritten und unten am Knopf. */
  zeigeWahl() {
    const { app } = this, w = app.auswahl, d = app.daten, m = $('start'), fr = this.fronten, mo = this.modus, kid = wahlkarte(w), K = d.karten[kid], namen = [d.helden.helden[w.held].name, K.name, d.wellen.grade[w.grad].name], medaillen = d.endlos.medaillen, best = (k, g) => { const n = app.best(k, g), x = medaillen.filter(([ab]) => n >= ab).at(-1); return [n, x?.[1]]; };
    m.querySelectorAll('.mschritte small').forEach((s, i) => { s.textContent = namen[i]; }); $('mnlos').querySelector('b').textContent = this.schritt < 2 ? 'Weiter' : 'Spielen'; $('mnlos').querySelector('small').textContent = namen.join(', '); $('mnlos').classList.toggle('mstart', this.schritt === 2);
    for (const [q, k] of [['.mhelden', w.held], ['.mkarten', kid], ['.mgrade', w.grad]]) for (const b of m.querySelectorAll(`${q} button[data-k]`)) b.setAttribute('aria-pressed', String(b.dataset.k === k));
    for (const b of m.querySelectorAll('.mmodus button')) b.setAttribute('aria-pressed', String(b.dataset.m === mo)); m.querySelector('.mplan').hidden = !fr; m.querySelector('.mwege').hidden = m.querySelector('.mwtext').hidden = mo !== 'klassisch'; $('mnuebung').hidden = kid !== 'front-muehle'; if (fr && +$('mnplan').value !== w.frontsaat) $('mnplan').value = w.frontsaat;
    if (this.schritt === 1) for (const b of m.querySelectorAll('.mkarten [data-k]')) { b.hidden = b.dataset.m !== mo; const [n, x] = best(b.dataset.k, w.grad), f = d.karten[b.dataset.k]; b.querySelector('small').innerHTML = `${f.tore ? `Größe ${f.groesse}, ` : ''}${f.breite} × ${f.hoehe}${f.tore ? `<br>${f.tore.length} ${f.tore.length > 1 ? 'Tore' : 'Tor'}, ${f.ziele.length} ${f.ziele.length > 1 ? 'Ziele' : 'Ziel'}` : ' Felder'}${n ? `<br>${x ? einfach('krone', '#ffd24a') : ''}${x ?? `Beste: Welle ${n}`}` : ''}`; }
    const [n, x] = best(kid, w.grad), rest = medaillen.find(([ab]) => n < ab); m.querySelector('.mktext').innerHTML = `<b>${namen[1]}</b>${K.text} ${fr ? `<br>${K.variante}: höchstens ${K.front.dreiAb ? 'drei' : 'zwei'} Tore zugleich. Bedroht: ${K.ziele.map((z) => z.name).join(' und ')}. Besonders: ${K.besonders}. ` : K.sonder ? `<br>Tore: ${K.tore.map((t, i) => `${t.name} ab Welle ${K.front.tore[i][0]}`).join(', ')}. Bedroht: ${K.ziele.map((z) => z.name).join(' und ')}. Besonders: ${K.besonders}. ` : ''}${n ? `Bestmarke ${n} Wellen${x ? `, ${x}` : ''}. ` : ''}${rest ? `${rest[1]} ab ${rest[0]} Wellen.` : ''}`;
    for (const b of m.querySelectorAll('.mgrade button')) { const [g, y] = best(kid, b.dataset.k); b.querySelector('small').textContent = `${d.wellen.grade[b.dataset.k].text}${g ? ` Deine Bestmarke auf ${namen[1]}: ${g} Wellen${y ? `, ${y}` : ''}.` : ''}`; }
  }
  waehleHeld(k) {
    if (this.gegen) this.endeVergleich(); const { app } = this, d = app.daten, h = d.helden.helden[k], m = $('start'), [haupt, bild, farbe] = HAUPT[h.haupt]; app.auswahl.held = k; this.ui.szene.zeige(k, $('mnfenster'), 1);
    m.querySelector('.mname h2').textContent = h.name; m.querySelector('.mname p').innerHTML = `<span>${h.klasse}</span><span>${einfach(bild, farbe)}${haupt}</span><span>${einfach(h.geschoss ? 'bogen' : 'axt', '#ffd9a0')}${h.geschoss ? 'Fernkampf' : 'Nahkampf'}</span>`;
    m.querySelector('.mtext').scrollTop = 0; m.querySelector('.mrolle').textContent = h.text; m.querySelector('.mkann').innerHTML = kann(d, k).map((q) => `<li>${q.text}</li>`).join(''); this.zeigeSterne(); m.querySelector('.mtipp').innerHTML = `<b>Tipp:</b> ${h.einstieg}`;
    const stark = d.helden.regeln.ultimativAb, teile = [...h.faehigkeiten.map((q, i) => { const f = d.helden.faehigkeiten[q]; return { z: f.zeichen, c: f.farbe, name: f.name, art: i === 3 ? `Stärkste Fähigkeit, ab Stufe ${stark}` : 'Fähigkeit', text: satz(f), gold: i === 3 }; }), ...Object.values(d.heldenbauten.bauten).filter((b) => b.held === k).map((b) => ({ z: b.zeichen, c: b.farbe, name: b.name, art: `Heldenbau, ${b.rolle}`, text: satz({ ...b, ...b.werte }), bau: true }))];
    const reihe = m.querySelector('.mkoennen'); reihe.innerHTML = teile.map((t, i) => `<button data-i="${i}" class="${t.gold ? 'gold' : t.bau ? 'bau' : ''}" aria-label="${t.name}">${zeichen(t.z, t.c)}</button>`).join('');
    const erklaere = (i) => { const t = teile[i]; for (const b of reihe.children) b.setAttribute('aria-pressed', String(+b.dataset.i === i)); m.querySelector('.merklaert').innerHTML = `<b>${t.name}</b><small>${t.art}</small><br>${t.text}`; }; for (const b of reihe.children) b.onclick = () => { erklaere(+b.dataset.i); m.querySelector('.merklaert').scrollIntoView({ block: 'nearest', behavior: app.ruhig ? 'auto' : 'smooth' }); }; erklaere(0);
    this.zeigeWahl(); if (this.offen) this.rolleHeld(); app.wecke?.(); clearTimeout(this.vorlauf); this.vorlauf = setTimeout(() => { const l = this.liste(), i = l.indexOf(k); if (this.offen && i >= 0) this.ui.szene.ahne([1, -1].map((n) => l[(i + n + l.length) % l.length])); }, 250);
  }
  maleKarten() {
    const { app } = this, w = app.auswahl, m = $('start'), weg = w.wechselnd ? w.saat : 0, male = []; this.frisch = true; this.halt?.();
    for (const b of [...m.querySelectorAll('.mkarten [data-k]')].sort((x, y) => x.hidden - y.hidden)) { const k = app.daten.karten[b.dataset.k], soll = k.tore ? 'fest' : `w${weg}`; if (b._bild !== soll) male.push(() => { b._bild = soll; miniatur(b.firstChild, k.tore ? k : karteFuer(app.daten.karten, b.dataset.k, weg)); }); }
    if (app.maleNach) this.halt = app.maleNach(male); else for (const f of male) f(); // je Bild ein paar, zuerst was man sieht
    for (const b of m.querySelectorAll('.mwege [data-k]')) b.setAttribute('aria-pressed', String((b.dataset.k === 'wechselnd') === !!w.wechselnd)); m.querySelector('.mwurf').hidden = !w.wechselnd; m.querySelector('.mwtext').textContent = w.wechselnd ? 'Jede Partie hat andere Eingänge und Wege. Die Bilder zeigen schon die nächste.' : 'Jede Karte behält ihren Weg.';
  }
}
