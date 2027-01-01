// Heldenleiste unten und das Fenster mit Werten, Tasche, Schmiede und Laden.
import { RANG } from './heldenbau.js';
import { vorrat8 } from './kuenste8.js';
import { vorrat9 } from './kuenste9.js';
import { vorrat10 } from './kuenste10.js';
import { vorschau } from './gegnerbuch.js';
import { Rezeptbuch } from './rezeptbuch.js';
import { laufend } from './legendenkraft.js';
import { stilwahl, vergleich } from './heldenvergleich.js';
import { erledige } from './vorschlaege.js';
import { Stuecke } from './stuecke.js';
import { zeichen } from './zeichen.js';
import { lies } from './ausruestung.js';
import { EIGENE_ZAHL, FREMD_MAX, REGEL, imLaden, kaufeStein, steinpreis } from './fremde.js';
import { bild, nameVon, werteText, satzText, komma, proz } from './teiltexte.js';
import { kaufeFuer } from './herstellen.js';
import { besterWechsel } from './bewertung.js';
import { rueckeNach } from './beute.js';
import { mitRueckweg, nimmPlanZurueck, planeAusruestung, uebernimm } from './ausruestungsplan.js';
import { hilftWem, legeAlle, legeAlleText, legeAn, neue } from './schnellzugriff.js';
import { seiteTasche } from './taschenfenster.js';
import { heldbild, merkeBild, maleFigur, heldenzeilen, filterleiste, hilft } from './heldenzeilen.js';
import { Wischen } from './wischen.js';
import { seiteRelikte, tueRelikte } from './reliktfenster.js';
import { seiteSteine, tueSteine } from './steinfenster.js';
import { veteranenbereich, tueVeteran } from './veteranenfenster.js';
import { oeffneTalente, seiteTalente, talentwahl, talenteZurueck, tueTalente } from './talentfenster.js';
import { WERKBANK, seiten, sockelfeld, splitter, tue as werkTat } from './schmiedefenster.js';
const $ = (id) => document.getElementById(id);
const zahl = (n, k = 0) => n.toFixed(k).replace('.', ',');
const MAUS = matchMedia('(hover: hover) and (pointer: fine)').matches;
const TASTEN = ['Q', 'W', 'E', 'R', 'D'], FREMDTASTEN = ['J', 'K'], ALLE = TASTEN.map((_, i) => i);
export const TRINKT = ['aus', 'bei wenig Leben', 'bei wenig Leben oder Mana'];

export class Heldenfenster {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.seite = 'held'; this.wahl = null; this.offen = false; this.bank = 'rezepte'; this.paar = []; this.sicher = null; this.sockel = null; this.mehr = null; this.reliktplatz = null; this.lagerfilter = { stelle: null, seltenheit: '' }; // stelle: der angetippte Platz an der Figur
    this.reiter = 'alles'; this.werkzeug = this.voll = false; this.buch = new Rezeptbuch(); this.hilft = { laden: null }; this.auf = new Set(); this.rollstand = {}; // Filter, ausgeklappte Texte und Rollhöhe je Seite
    this.wischen = new Wischen(this); $('faehig').innerHTML = TASTEN.map((t, i) => `<button id="f${i}"><span></span><i></i><small></small></button>`).join('') + '<button id="trank" aria-label="Trank"></button>'; $('hbau').onclick = () => (this.app.spiel.auftrag ? this.ui.sage('Gehört nicht zu diesem Auftrag') : this.ui.auswahl.heldenbau());
    TASTEN.forEach((_, i) => { $(`f${i}`).onclick = () => this.taste(i); });
    $('trank').onclick = () => this.trinke(); $('hbild').onclick = () => this.zeige(this.held.wartetAufWahl ? 'held' : this.seite); $('slots').onclick = () => this.zeige('tasche'); $('sammeln').onclick = () => this.sammle();
    $('zweiter').onclick = () => this.ui.auswahl.zweiter(); $('fzu').onclick = () => this.schliesse(); $('freiter').onclick = (e) => { const s = e.target.closest('button')?.dataset.s; if (s) this.zeige(s); };
    $('finhalt').addEventListener('scroll', () => { if (this.offen && this.seite === 'tasche') this.ui.wechsel?.stelle(); }, { passive: true });
    this.stuecke = new Stuecke($('finhalt')); $('finhalt').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) this.tue(b.dataset.a, b.dataset.w, b.dataset.o, b.dataset.w2); };
    $('finhalt').oninput = (e) => { if (e.target.dataset.lagersuche !== undefined) { this.lagerfilter.suche = e.target.value; this.wahl = null; this.male(); } if (e.target.dataset.suche !== undefined) { this.buch.suche = e.target.value; this.male(); } };
    $('finhalt').onchange = (e) => { const k = e.target.dataset.filter, s = this.app.spiel; if (e.target.dataset.buch) { this.buch.wahl[e.target.dataset.buch] = e.target.value; this.male(); return; } if (e.target.dataset.sortiere && e.target.value) { this.held.sortiere(e.target.value); e.target.value = ''; this.wahl = this.mehr = null; this.male(); return; } if (e.target.dataset.fund) { s.filter = +e.target.value[0]; s.zerlegtFund = e.target.value[1] === 'z'; } if (k) { this.lagerfilter[k] = e.target.value; this.wahl = null; this.male(); } };
    $('kraefte').onclick = (e) => { const b = e.target.closest('button'); if (b?.dataset.f) this.taste(EIGENE_ZAHL + +b.dataset.f); else if (b) this.kraft(+b.dataset.k); };
    $('fenster').onclick = (e) => { if (e.target.id === 'fenster') this.schliesse(); };
  }

  get held() { return this.app.spiel.held; }
  get daten() { return this.app.daten.gegenstaende; }

  neuerHeld() { if (this.fuer === this.held) return; this.fuer = this.held; this.wahl = this.mehr = null; this.paar = []; this.gemeldet = this.held?.darfWaehlen; if (!this.held) return; const c = $('hbild').firstElementChild; c.getContext('2d').clearRect(0, 0, 128, 128); this.app.bild.symbol(c, `held-${this.held.id}`); this.app.passe?.(); merkeBild(this.held.id, c); for (const i of ALLE) { const f = this.held.faehigkeit(i); $(`f${i}`).firstElementChild.innerHTML = zeichen(f.zeichen, f.farbe); $(`f${i}`).ariaLabel = f.name; } }

  /** Taste oder Knopf einer Fähigkeit: lernen, wenn sie neu ist, sonst wirken. */
  taste(i) {
    const h = this.held, f = h.faehigkeit(i); if (!f) return; const dauernd = ['passiv', 'aura'].includes(f.art);
    if (h.kannLernen(i) && (!h.gelernt[i] || dauernd)) { h.lerne(i); this.ui.sage(`${f.name} Stufe ${h.gelernt[i]}`); return; }
    const r = h.wirke(i); if (!r.ok) this.ui.sage(!h.gelernt[i] && h.stufe < h.abStufe(i) ? `${f.name} gibt es ab Stufe ${h.abStufe(i)}` : `${f.name}: ${r.grund}`);
  }
  trinke() { const h = this.held; if (!h.trinke()) this.ui.sage(!h.lebt ? 'Dein Held ist gefallen' : h.traenke ? 'Leben und Mana sind schon voll' : 'Kein Trank mehr. Im Laden gibt es welche.'); }
  /** Lenkt den anderen Helden. Ist er nicht im Bild, rückt der Blick zu ihm. */
  wechsleHeld(wen = null) { const s = this.app.spiel, h = wen ?? s.helden[(s.lenkt + 1) % s.helden.length]; if (!h || h === s.held || !s.lenke(h)) return; const b = this.app.bild; if (h.lebt && b.vergroessert) b.blickeAuf(h.x - 0.5, h.y - 0.5); if (this.offen) { this.neuerHeld(); this.male(); } }
  /** Knopf oben links: das Angebot, einen zweiten Helden zu beschwören. */
  zeigeZweiten() {
    const s = this.app.spiel, r = s.heldenplatz, spaet = r !== this.app.daten.helden.zweiter, frei = !!s.haupt && !!r && s.welle + 1 >= (r.ankuendigen ?? r.abWelle) && s.letzte > s.welle && this.app.laeuft && (!spaet || s.zustand === 'bauen'); $('zweiter').hidden = !frei;
    if (frei) this.ui.setze('zweiter', `<span>${zeichen('krone', '#ffd24a')}<b>${r.name}<small>${spaet && s.zweitHindernis ? s.zweitHindernis : `${r.gold} Gold, ${r.holz} Holz${r.splitter ? `, ${r.splitter} Splitter` : ''}`}</small></b></span>`);
  }
  /** Je Gegenstand mit eigener Fähigkeit ein Knopf am rechten Feldrand. */
  zeigeKraefte(h) {
    this.zeigeFremde(h); const e = $('kraefte'), an = this.app.laeuft ? h.kraefte : [], art = an.map((k) => k.id).join('|'); if (this.kraftart !== art) { this.kraftart = art; e.innerHTML = an.map((k, i) => `<button data-k="${i}" class="${k.legende ? 'legende' : ''}" style="--s:${k.farbe}" aria-label="${k.id}">${zeichen(k.zeichen, k.farbe)}<i></i><small></small></button>`).join(''); }
    an.forEach((k, i) => { const b = e.children[i], u = h.kraftRest(k), voll = h.kraftDauer(k), w = u > 0 ? `${Math.min(50, Math.round(u / voll * 50)) * 2}%` : '0%', l = k.legende ? laufend(h, k.k) : null, t = l?.text || (u > 0 ? `${Math.ceil(u)}` : ''), z = this.ui.kraftziel.an?.k.id === k.id; if (b._z !== z || b._l !== !!l) { b._z = z; b._l = !!l; b.classList.toggle('zielt', z); b.classList.toggle('wirkt', !!l); } if (b._w !== w) { b._w = w; b.children[1].style.height = w; b.classList.toggle('laedt', u > 0); } if (b._t !== t) { b._t = t; b.lastElementChild.textContent = t; } });
  }
  /** Was der Held gerade gesammelt hat (Kohlen, Töne, Tropfen …), als Punkte oder Zahl in seinem Bild. */
  zeigeVorrat(h) {
    const v = this.app.laeuft && h.lebt ? vorrat8(h) ?? vorrat9(h) ?? vorrat10(h) : null, e = $('vorrat'), k = v ? `${v.name} ${v.n} ${v.max}` : ''; if (e._k === k) return; e._k = k; e.hidden = !v; if (!v) return;
    e.style.setProperty('--v', v.farbe); e.title = `${v.name}: ${v.n} von ${v.max}`; e.setAttribute('aria-label', e.title); e.innerHTML = `${v.zahl || v.max > 6 ? `<b>${v.n}</b>` : Array.from({ length: v.max }, (_, i) => `<i class="${i < v.n ? 'an' : ''}"></i>`).join('')}`;
  }
  /** Gelernte Fähigkeiten anderer Helden, rund und neben den Kräften der Gegenstände. Dauernde stehen nur im Heldenfenster. */
  zeigeFremde(h) {
    const e = $('fremde'), an = this.app.laeuft ? h.fremd.map((_, i) => ({ i, f: h.faehigkeit(EIGENE_ZAHL + i) })).filter(({ f }) => f.mana) : [], art = `${h.id} ${an.map(({ f }) => f.fremd).join('|')}`;
    if (this.fremdart !== art) { this.fremdart = art; e.innerHTML = an.map(({ i, f }) => `<button data-f="${i}" style="--s:${f.farbe}" aria-label="${f.name}">${zeichen(f.zeichen, f.farbe)}<i></i><small></small></button>`).join(''); }
    an.forEach(({ i, f }, n) => { const b = e.children[n], u = h.abkling[EIGENE_ZAHL + i], leer = h.mana < f.mana, w = u > 0 ? `${Math.min(50, Math.round(u / f.abkling * 50)) * 2}%` : '0%', t = u > 0 ? `${Math.ceil(u)}` : leer ? `${Math.ceil(f.mana - h.mana)}` : MAUS ? FREMDTASTEN[i] : '', k = `${u > 0 ? 'laedt' : ''} ${leer ? 'leer' : ''}`; if (b._w !== w) { b._w = w; b.children[1].style.height = w; } if (b._k !== k) { b._k = k; b.className = k; } if (b._t !== t) { b._t = t; b.lastElementChild.textContent = t; } });
  }
  kraft(i) { const h = this.held, k = h.kraefte[i]; if (!k) return; this.ui.kraftziel.waehle(h, k); }
  sammle() { this.app.spiel.sammle(); }

  /** Öffnet die Talente der Wacht ('wacht') oder eines Helden (0, 1). */
  zeigeTalente(baum = null) { oeffneTalente(this, baum ?? (this.held?.talent.wartet && !this.app.spiel.wacht.frei ? this.app.spiel.helden.indexOf(this.held) : null)); if (!this.offen) this.danach = this.seite; this.zeige('talente'); }
  freieTalente() { return this.app.spiel.helden.reduce((n, h) => n + Math.max(0, h.talent.baum ? h.talent.frei : 0), 0); }
  /** Jede Seite merkt sich, wie weit gescrollt war. */
  zeige(seite) {
    if (!this.held) seite = 'talente'; if (this.offen) this.rollstand[this.seite] = $('finhalt').scrollTop; if (this.offen && seite !== 'tasche') { this.angesehen(); this.plan = null; } if (seite === 'tasche' && !(this.offen && this.seite === seite) && this.held) this.oeffneTasche(); if (seite !== this.seite) this.sicher = this.sockel = this.mehr = null; this.seite = seite; this.offen = this.kennt = true; $('fenster').classList.add('an'); this.ui.wechsel.male(); this.male(null, this.rollstand[seite] ?? 0);
  }
  /** Ein Schritt zurück: erst das gewählte Teil, das Sammeln oder den Vergleich, dann das Fenster. */
  zurueck() {
    const t = this.seite === 'tasche'; if (t && this.plan) { this.plan = null; this.male(null, 0); return; } if (this.seite === 'talente' && talenteZurueck(this)) { this.male(); return; } if (t && this.sockel !== null) this.sockel = null; else if (t && this.mehr) this.mehr = null; else if (t && this.voll) this.voll = false; else if (t && this.lagerfilter.stelle !== null) this.lagerfilter.stelle = this.wahl = this.sicher = null; else if (t && this.wahl) this.wahl = this.sicher = null; else if (t && this.werkzeug) this.werkzeug = false; else if (this.seite === 'held' && this.beide) this.beide = false; else { this.schliesse(); return; } this.male();
  }
  /** Gibt es Neues, das hilft, beginnt die Tasche damit, sonst mit allem. */
  oeffneTasche() { const h = this.held; this.plan = null; this.lagerfilter = { stelle: null, seltenheit: '' }; this.werkzeug = this.voll = false; this.reiter = neue(h).some((c) => hilftWem(this.app.spiel, c)) ? 'neu' : 'alles'; this.rollstand.tasche = 0; }
  /** Wer den Reiter „Neu“ verlässt, hat das Neue gesehen. */
  angesehen() { if (this.seite === 'tasche' && this.reiter === 'neu') this.held?.neu.clear(); }
  schliesse() { if (this.offen) { this.rollstand[this.seite] = $('finhalt').scrollTop; this.angesehen(); } this.buch.filter = null; this.offen = false; this.wahl = this.sicher = this.sockel = this.mehr = null; $('fenster').classList.remove('an'); if (this.danach && this.seite === 'talente') this.seite = this.danach; this.danach = null; this.ui.wechsel?.male(); }
  /** Meldung im offenen Fenster, das Hinweisfeld im Spiel läge dahinter. */
  sage(text) { const e = $('fmeldung'); e.textContent = text; e.classList.add('an'); clearTimeout(this.uhr); this.uhr = setTimeout(() => e.classList.remove('an'), 2600); }

  tue(a, w, ort, w2) {
    if (this.seite === 'talente' && a[0] === 't' && a !== 'trank') { const text = tueTalente(this, a, w); if (text) this.sage(text); this.male(); $('finhalt').querySelector(`[data-a="${a}"][data-w="${w}"]:not(:disabled)`)?.focus({ preventScroll: true }); if (a === 'tknoten') this.rueckeVor('.tk.an'); return; }
    const h = this.held, s = this.app.spiel, p = this.wahl; let r; if (!['verfluchen', 'zerlegen', 'verkaufe', 'zerlegeeins', 'mehrlos', 'her', 'herfuer'].includes(a)) this.sicher = null;
    if (a === 'lenke') { if (s.helden[+w] !== s.held) this.wechsleHeld(s.helden[+w]); return; } if (a === 'lerne') h.lerne(+w); if (a === 'vollende') h.vollende(w); if (a === 'auto') h.auto = !h.auto; if (a === 'autotrank') this.app.stelleAutotrank((this.app.autotrank + 1) % 3);
    if (a === 'gegen') { this.gegen = ((this.gegen ?? 0) + 1) % (this.app.spiel.helden.length - 1); this.male(); return; } if (a === 'stil') h.stil = w; if (a === 'beide') { this.beide = !this.beide; this.male(); $('finhalt').scrollTop = 0; return; }
    if (a === 'hilfe') { const v = this.hilfen?.[+w]; if (v?.art === 'wahl') { s.lenke(v.held); this.beide = false; this.male(); return; } if (v) { r = erledige(s, v); if (r) this.sage(r); } }
    if (a === 'veteran' || a === 'vzurueck') this.sage(tueVeteran(h, a, +w, +w2));
    if (a === 'meister' && h.waehleMeister(+w)) this.sage(`Gewählt: ${h.daten.meister.wahlen[+w].name}`);
    // Mehrere zerlegen: Antippen sammelt, erst der grüne Knopf zerlegt.
    if (a === 'mehr') { this.mehr = this.mehr ? null : new Set(); this.wahl = this.lagerfilter.stelle = null; this.werkzeug = false; }
    if (a === 'reiter') { if (w !== 'neu') this.angesehen(); this.reiter = w; this.lagerfilter.stelle = this.wahl = null; } if (a === 'werkzeug') this.werkzeug = !this.werkzeug; if (a === 'voll') this.voll = !this.voll;
    if (a === 'nimm') { const [q, platz] = w2.split(':').map(Number), c = h[ort][+w]; r = c ? legeAn(s, s.helden[q], c, platz) : { grund: 'Das Teil liegt nicht mehr da' }; this.wahl = null; this.voll = false; this.sage(r.ok ? `${s.helden[q].daten.name} trägt jetzt: ${r.name}` : r.grund); }
    if (a === 'mehrbis') { const l = h.werk.bisRang(+w); this.mehr = new Set(l); if (!l.length) this.sage('Davon liegt nichts im Lager'); }
    if (a === 'mehrlos') { const l = [...this.mehr], selten = l.some((i) => this.daten.seltenheit[h.ding(h.lager[i]).seltenheit].rang > 1); if (selten && this.sicher !== a) { this.sicher = a; this.sage('Da sind seltene Teile dabei. Zum Zerlegen noch einmal drücken.'); } else { this.sicher = null; r = h.werk.zerlegeAlle(l); this.sage(r.ok ? `${r.zahl} ${r.zahl > 1 ? 'Teile' : 'Teil'} zerlegt: +${r.splitter} Splitter` : r.grund); this.mehr = null; } }
    if (a === 'zerlegeeins') { const c = h[p.ort][p.i], plan = p.ort === 'lager' && h.fuerGarnitur().has(p.i); if ((plan || this.daten.seltenheit[h.ding(c).seltenheit].rang > 1) && this.sicher !== a) { this.sicher = a; this.sage(`${plan ? `Das Teil gehört zu Garnitur ${2 - h.garnitur}` : 'Seltenes Teil'}. Zum Zerlegen noch einmal drücken.`); } else { this.sicher = null; r = h.werk.zerlege(p.ort, p.i); this.sage(r.ok ? `Zerlegt: +${r.splitter} Splitter` : r.grund); if (r.ok) this.wahl = null; } }
    if (a === 'zurueck') { r = h.werk.nimmZurueck(); this.sage(r.ok ? `${r.zahl} ${r.zahl > 1 ? 'Teile sind' : 'Teil ist'} wieder da` : r.grund); }
    if (a === 'sockel') this.sockel = this.sockel === +w ? null : +w; if (a === 'platz') this.sockel = null;
    if (a === 'rein') { r = h.werk.setzeRune(p.ort, p.i, w, this.sockel); this.sage(r.ok ? `${this.daten.runen[w].name} eingesetzt` : r.grund); if (r.ok) this.sockel = null; }
    if (a === 'sockelhoch') { r = h.werk.veredleRune(null, p.ort, p.i, this.sockel); this.sage(r.ok ? `Veredelt: ${this.daten.runen[r.rune].name}` : r.grund); }
    if (a === 'raus') { r = h.werk.loeseRune(p.ort, p.i, this.sockel); this.sage(r.ok ? `${this.daten.runen[r.rune].name} herausgenommen` : r.grund); this.sockel = null; }
    if (a === 'platz' && this.mehr) { if (ort === 'tasche') this.sage('Angelegte Teile bleiben. Tippe auf Teile im Lager.'); else if (ort === 'kiste') this.sage('Aus der Fundkiste zerlegst du einzeln.'); else if (this.mehr.has(+w)) this.mehr.delete(+w); else if (!h.werk.zerlegbar(h.lager[+w])) this.sage(lies(h.lager[+w]).schloss ? 'Das Teil ist geschützt' : 'Das lässt sich nicht zerlegen'); else if (h.fuerGarnitur().has(+w)) this.sage(`Das Teil gehört zu Garnitur ${2 - h.garnitur}`); else this.mehr.add(+w); this.male(); return; }
    // Doppeltipp: anlegen oder ablegen, ohne den Umweg über die Knöpfe.
    if (a === 'platz' && this.tipp?.ort === ort && this.tipp.i === +w && performance.now() - this.tipp.um < 380) { const c = h[ort][+w], ziel = ort !== 'tasche' && c ? this.besterPlatz(c) : -1; this.tipp = this.wahl = this.lagerfilter.stelle = null; if (ort === 'tasche') { if (c) this.sage(h.verschiebe('tasche', +w) ? 'Ins Lager gelegt' : 'Im Lager ist kein Platz'); } else if (ziel >= 0 && legeAn(s, h, c, ziel).ok) this.sage(`Angelegt: ${h.ding(h.tasche[ziel]).name}`); else this.sage('Das lässt sich nicht anlegen'); this.male(); return; }
    if (a === 'platz') { this.tipp = { ort, i: +w, um: performance.now() }; this.voll = false; this.sicher = null; const c = h[ort][+w]; if (c) h.neu.delete(c); if (ort === 'tasche' && this.seite === 'tasche') { const zu = this.lagerfilter.stelle === +w; this.lagerfilter = { stelle: zu ? null : +w, seltenheit: '' }; this.wahl = zu || !c ? null : { ort, i: +w }; } else this.wahl = p?.ort === ort && p.i === +w ? null : { ort, i: +w }; }
    if (a === 'verkaufe') { const c = h[p.ort][p.i]; if (this.daten.seltenheit[h.ding(c).seltenheit].rang > 1 && this.sicher !== 'verkaufe') { this.sicher = 'verkaufe'; this.sage('Seltenes Teil. Zum Verkaufen noch einmal drücken.'); } else { this.sicher = null; this.sage(`Verkauft: +${h.verkaufe(p.ort, p.i)} Gold`); this.wahl = null; } }
    if (a === 'lies') { const id = h[p.ort][p.i]; if (h.benutze(p.ort, p.i)) this.sage(`Gelesen: ${h.ding(id).name}`); this.wahl = null; }
    if (a === 'schiebe') { if (h.verschiebe(p.ort, p.i)) this.wahl = null; else this.sage('Im Lager ist kein Platz'); }
    if (a === 'schuetze') h.werk.schuetze(p.ort, p.i);
    if (a === 'raeume') { const l = h.werk.ueberzaehlig(); this.wahl = this.lagerfilter.stelle = null; if (l.length) { this.werkzeug = false; this.mehr = new Set(l); this.sage(`${l.length} ${l.length > 1 ? 'Teile bringen' : 'Teil bringt'} keinem Helden mehr etwas`); } else this.sage('Alles im Lager ist noch nützlich'); }
    if (a === 'klappe') { if (!this.auf.delete(w)) this.auf.add(w); this.male(); return; }
    if (a === 'hilft') { this.hilft[this.seite] = w; this.male(); $('finhalt').scrollTop = 0; return; }
    if (a === 'zumrezept') { this.buch.oeffne(w); this.auf.add(w); this.male(w); $('finhalt').querySelector(`[data-a="klappe"][data-w="${w}"]`)?.scrollIntoView({ block: 'center' }); return; }
    if (a === 'kombis') { this.schliesse(); this.ui.auswahl.buch(this.ui.kombi[0]); this.ui.auswahl.her = () => this.zeige(this.seite); return; }
    if (a === 'kaufefuer') { const q = s.helden[+ort]; r = kaufeFuer(s, w, q); this.sage(r.ok ? `${q.daten.name} trägt jetzt: ${h.dinge[w].name}` : r.grund); }
    if (a === 'bestes') { this.wahl = null; const q = mitRueckweg(s, () => legeAlle(s)); if (q.wert.length) this.rueck = q.zurueck; this.sage(legeAlleText(q.wert)); }
    if (a === 'plan' || a === 'planzu') { this.wahl = null; this.plan = a === 'plan' ? planeAusruestung(s) : null; this.male(null, 0); return; }
    if (a === 'planweg') { const ohne = new Set(this.plan.ohne); if (!ohne.delete(w)) ohne.add(w); this.plan = planeAusruestung(s, ohne); }
    if (a === 'plannimm') { r = uebernimm(s, this.plan); if (r.ok) { this.rueck = r.zurueck; this.plan = null; this.sage(`${r.zahl} ${r.zahl > 1 ? 'Teile' : 'Teil'} angelegt`); this.male(null, 0); return; } this.plan = planeAusruestung(s, this.plan.ohne); this.sage(`${r.grund}. Hier ist der neue Vorschlag.`); }
    if (a === 'planrueck') { r = nimmPlanZurueck(s, this.rueck); this.rueck = this.wahl = null; this.sage(r.ok ? 'Alles wieder wie vorher' : r.grund); }
    if (a === 'garnitur') { r = h.wechsleGarnitur(+w); this.wahl = null; this.sage(r.ok ? (r.neu ? `Garnitur ${+w + 1} ist noch eine Kopie. Stell sie jetzt um.` : `Garnitur ${+w + 1} angelegt`) : r.grund); }
    if (a === 'zumzerlegen') { const l = h.werk.ueberzaehlig(); this.zeige('tasche'); this.wahl = this.lagerfilter.stelle = null; this.werkzeug = false; this.mehr = new Set(l); this.sage(l.length ? `${l.length} ${l.length > 1 ? 'Teile bringen' : 'Teil bringt'} keinem Helden mehr etwas` : 'Wähle Teile, die du nicht mehr brauchst'); this.male(); return; }
    if (a === 'zurstube') { const c = p && h[p.ort][p.i], q = c && this.seite === 'schmiede' && this.bank === 'veredeln' ? h.werk.aufwertPreis(c) : null, seite = this.seite, wahl = p, ziel = q ? { name: `${h.ding(c).name} +${lies(c).plus + 1}`, kosten: q } : null; this.schliesse(); this.ui.stube.zeige(ziel, () => { this.wahl = wahl; this.zeige(seite); }); return; }
    if (a === 'zurschmiede') { this.bank = w; this.zeige('schmiede'); return; }
    if (a === 'bank') { this.bank = w; this.sicher = null; this.male(); $('finhalt').scrollTop = 0; return; }
    if (a === 'forsche' && s.erforsche(w)) { const q = s.daten.wellen.forschung[w]; this.sicher = null; this.sage(`${q.name}${s.lehre.hoechstens(w) > 1 ? `: Stufe ${s.forschung[w]}` : ' gelernt'}`); }
    if (a === 'erinnern') { this.ui.auswahl.fremde(); return; } if (a === 'kaufestein') { r = kaufeStein(h); this.sage(r.ok ? 'Gekauft: Erinnerungsstein. Du findest ihn unter „Held“.' : r.grund); }
    if (a === 'kaufe') { r = h.kaufe(w); this.sage(r.ok ? `Gekauft: ${h.dinge[w].name}` : r.grund); }
    if (this.seite === 'relikte') { const text = tueRelikte(this, a, w); if (text) this.sage(text); }
    if (this.seite === 'steine') { const text = tueSteine(this, a, w); if (text) this.sage(text); }
    if (a === 'sammle') this.sammle(); if (this.seite === 'schmiede') { const text = werkTat(this, a, w, ort); if (text) this.sage(text); }
    if (this.wahl?.ort === 'kiste' && !h.kiste[this.wahl.i]) this.wahl = null; if (!this.wahl || this.wahl.ort !== 'kiste') rueckeNach(s); else { const c = h.kiste[this.wahl.i]; if (rueckeNach(s) || !h.kiste[this.wahl.i]) this.wahl = h.lager.includes(c) ? { ort: 'lager', i: h.lager.indexOf(c) } : h.kiste.includes(c) ? { ort: 'kiste', i: h.kiste.indexOf(c) } : null; }
    if (this.wahl && !h[this.wahl.ort][this.wahl.i]) this.wahl = null; this.male(); if (a === 'platz' && this.seite === 'tasche') setTimeout(() => this.rueckeVor(), 420); // erst nach der Zeit für den Doppeltipp
  }

  /** Liegt das gewählte Teil unter dem Infofeld, rollt es darüber. */
  rueckeVor(was = '.faecher .an,.tzeile.an') { const e = $('finhalt'), t = e.querySelector(was)?.getBoundingClientRect(), i = e.querySelector('.info.fest')?.getBoundingClientRect(); if (this.offen && t && i && i.left < t.right && t.bottom > i.top - 4 && t.top < i.bottom) e.scrollTop += t.bottom - i.top + 8; }

  // ---------- Texte ----------
  text(f, n) { const q = { ...f, ...f.effekt, ...f.glut, ...f.begleiter, ...f.werte }, w = (k) => (Array.isArray(q[k]) ? q[k][n - 1] : q[k]); return f.text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => (p ? proz(w(k)) : String(w(k)).replace('.', ','))) + (f.zusatz ? ` <b class="gold">${f.zusatz}</b>` : ''); }
  /** Zu welcher Spielweise ein Gegenstand passt, abgeleitet aus seinen Werten und Wirkungen. */
  eignung(id) {
    const h = this.held, d = h.dinge[id]; if (!d || d.lesbar || id === 'trank') return ''; if (d.fuer && !(d.fremdkraft || d.fremdeile || d.fremdnach)) { const n = d.fuer.map((k) => this.app.daten.helden.helden[k].name), ja = d.fuer.includes(h.id); return `<br><small class="passt">${d.fuer.length > 9 ? '<b>Passt zu jedem Helden.</b>' : ja ? `<b>Passt zu ${h.daten.name}.</b>` : `Passt eher zu ${n.slice(0, -1).join(', ')} oder ${n.at(-1)}.`}</small>`; } const fern = !!h.daten.geschoss, gut = (zu, ja, weil) => `<br><small class="passt">${ja ? `<b>Passt zu ${h.daten.name}:</b>` : `Passt eher zu ${zu}:`} ${weil}</small>`;
    if (d.fremdkraft || d.fremdeile || d.fremdnach) return `<br><small class="passt">${h.fremd.length ? `<b>Passt zu ${h.daten.name}:</b> stärkt fremde Fähigkeiten.` : 'Wirkt ganz, sobald der Held eine fremde Fähigkeit gelernt hat.'}</small>`;
    if (d.zauberkraft || d.eile) return gut('Helden mit starken Fähigkeiten', h.daten.haupt === 'int' || h.gelernt.filter(Boolean).length > 2, 'stärkt alles, was der Held zaubert.');
    if (d.rudel) return gut('Helden mit Begleitern', h.daten.faehigkeiten.some((k) => { const f = this.app.daten.helden.faehigkeiten[k]; return ['ruf', 'geschuetz', 'stampede'].includes(f.art) || f.begleiter || f.effekt?.art === 'schatten'; }), 'stärkt nur Begleiter.');
    if (d.effekte?.length) return gut('schnellen Helden', h.intervall < 1.2, 'wirkt über Treffer, also öfter bei hohem Angriffstempo.');
    if (d.raub) return gut('Nahkämpfern', !fern || d.raub.nah === d.raub.fern, d.raub.nah === d.raub.fern ? 'heilt bei jedem Treffer.' : 'heilt im Nahkampf mehr als im Fernkampf.');
    if (d.luft && !fern) return gut('Nahkämpfern', true, `erst damit trifft ${h.daten.name} auch Flieger.`);
    if (d.sicht) return '<br><small class="passt">Lohnt sich, wenn kein Wachturm am Weg steht: Ohne ihn bleiben Meuchler verborgen.</small>';
    if (d.zinsen || d.holzAlle) return '<br><small class="passt">Lohnt sich früh: Je mehr Wellen noch kommen, desto mehr bringt es.</small>';
    if (d.tempo || d.grundzeit) return gut('Helden mit Treffereffekten', h.effekte?.length > 0 || h.schaden > 60, 'mehr Schläge lösen Kugeln und Treffereffekte öfter aus.');
    if (d.dornen || d.glut || d.spur) return gut('Nahkämpfern', !fern, 'wirkt nur dicht am Gegner.');
    if (d.wucht) return gut('Helden mit hohem Grundschaden', h.grundschaden > 80, 'die Prozente zählen auf Haupteigenschaft und Stufe.');
    if (d.ruestung || d.lp || d.lpReg || d.ausweichen || d.abwehr || d.wiederkehr) return gut('Nahkämpfern', !fern, 'hilft, wenn der Held selbst Schläge einsteckt.');
    if (d.lauf) return gut('Nahkämpfern', !fern, 'bringt den Helden schneller zum nächsten Ziel.'); return '';
  }
  /** Der Platz, auf dem ein Teil am meisten bringt: ein freier, sonst der mit dem schwächsten Teil. */
  besterPlatz(code) { return besterWechsel(this.held, code)?.platz ?? -1; }
  /** Grüner Pfeil: besser für diesen Helden. Blauer Pfeil: besser für den anderen. */
  pfeil(code) { if (!code) return ''; const h = this.held; if (h.verbessert(code)) return '<i class="besser" aria-label="besser als getragen"></i>'; return this.app.spiel.helden.some((q) => q !== h && q.verbessert(code)) ? '<i class="besser fremd" aria-label="besser für den anderen Helden"></i>' : ''; }
  // ---------- Fenster ----------
  get stand() { const s = this.app.spiel; if (!s.held) return ''; return `${s.gold} ${s.holz} ${s.held.splitter} ${s.held.traenke}`; }
  /** Setzt die Seite neu zusammen. `bis` nennt eine Ware oder ein Rezept, das sicher dastehen soll. */
  male(bis = null, ziel = null) {
    if (!this.offen) return; const e = $('finhalt'), kopf = this.heldenwahl(), oben = ziel ?? e.scrollTop; let b = e.querySelector('.blatt');
    document.querySelectorAll('#freiter [data-s]').forEach((q) => q.classList.toggle('an', q.dataset.s === this.seite)); const frei = Math.max(0, this.app.spiel.wacht.frei) + this.freieTalente(), marke = document.querySelector('#freiter em'); marke.hidden = !frei; marke.textContent = frei; document.body.classList.toggle('ohneheld', !this.held);
    this.gemalt = this.stand; this.zuletzt = performance.now();
    if (!b || e.dataset.s !== this.seite) { e.innerHTML = '<div class="blatt"></div>'; b = e.firstElementChild; this.kopf = ''; this.stuecke.beginne(b); e.dataset.s = this.seite; }
    if (this.kopf !== kopf) { this.kopf = kopf; e.querySelector('.heldenwahl')?.remove(); b.insertAdjacentHTML('beforebegin', kopf); }
    const teile = [this[`seite_${this.seite}`]()].flat(); this.stuecke.zeige(teile, bis === null ? 0 : teile.findIndex((t) => t.id === bis)); 
    // Eine frische Seite steht sofort da, was unter dem Rand liegt, folgt im nächsten Bild.
    if (oben) { this.stuecke.fuelle(oben); e.scrollTop = oben; } else { if (e.scrollTop) e.scrollTop = 0; requestAnimationFrame(() => this.offen && this.stuecke.fuelle()); }
    if (this.seite === 'tasche') this.ui.wechsel?.stelle(); const c = $('puppe'); if (c) maleFigur(this.app, this.held.id, c, $('hbild').firstElementChild); const such = e.querySelector('[data-suche]'); if (such && such.value !== this.buch.suche) such.value = this.buch.suche; const lager = e.querySelector('[data-lagersuche]'); if (lager && lager.value !== (this.lagerfilter.suche ?? '')) lager.value = this.lagerfilter.suche ?? ''; if (this.seite === 'tasche' && this.wahl) this.zeigeWahl(e);
  }

  /** Das Infofeld unten soll das gewählte Teil im Lager nicht verdecken. */
  zeigeWahl(e) { const an = e.querySelector('.faecher .an, .tzeile.an'), i = e.querySelector('.info.fest:not(.voll)'); if (!an || !i || matchMedia('(orientation:landscape)').matches) return; const zu = an.getBoundingClientRect().bottom + 6 - i.getBoundingClientRect().top; if (zu > 0) e.scrollTop += zu; }

  /** Bei zwei Helden steht über Held, Tasche, Schmiede und Laden, für wen die Seite gilt. */
  heldenwahl() { const s = this.app.spiel; if (this.seite === 'talente') return talentwahl(this, (id) => heldbild(this.app, id)); return s.helden.length < 2 || ['relikte', 'steine'].includes(this.seite) ? '' : `<div class="heldenwahl">${s.helden.map((h, i) => `<button data-a="lenke" data-w="${i}" class="${h === s.held ? 'an' : ''}">${heldbild(this.app, h.id)}<span>${h.daten.name}<small>Stufe ${h.stufe}${h.wartetAufWahl ? ', Wahl offen' : ''}</small></span></button>`).join('')}</div>`; }
  /** Ab der Höchststufe bringt jede Stufe einen Punkt für eine kleine Verbesserung. */
  gipfel() {
    const h = this.held, r = h.regeln; if (h.stufe < r.stufeMax && !h.gipfel) return h.stufe < r.stufeMax - 5 ? '' : `<p class="tipp">Ab Stufe ${r.stufeMax} gibt jede weitere Stufe einen Gipfelpunkt für kleine Verbesserungen.</p>`;
    return `<h2>Gipfelpunkte: ${h.gipfel} frei</h2>${Object.entries(this.app.daten.helden.vollendung).map(([k, v]) => `<div class="eintrag"><span class="ding" style="--s:${h.vollendet[k] ? '#ffd24a' : '#666'}">${zeichen(v.zeichen, v.farbe)}</span><p><b>${v.name}</b> ${h.vollendet[k] ?? 0}<br>${v.text.replace('{wert}', proz(v.wert))} je Punkt</p><button data-a="vollende" data-w="${k}" ${h.gipfel ? '' : 'disabled'} aria-label="${v.name} verbessern">+</button></div>`).join('')}`;
  }

  seite_talente() { return seiteTalente(this); }
  seite_held() {
    const h = this.held, a = h.attr, z = (n, v) => `<li>${n}<b>${v}</b></li>`, haupt = { str: 'Stärke', agi: 'Beweglichkeit', int: 'Intelligenz' }, v = h.daten.meister;
    const wahl = v && h.meister === null ? (h.darfWaehlen ? `<div class="meister"><h2>Wahl auf Stufe ${h.regeln.meisterAb}: ${h.faehigkeit(v.faehigkeit).name}</h2><p class="tipp">Nimm eins von beiden. Die Wahl gilt für das ganze Spiel.</p>${v.wahlen.map((w, i) => `<div class="eintrag zwei"><p><b class="gold">${w.name}</b><br>${w.text}</p><button data-a="meister" data-w="${i}" aria-label="${w.name} wählen">Wählen</button></div>`).join('')}</div>` : `<p class="tipp">Ab Stufe ${h.regeln.meisterAb} veränderst du ${h.faehigkeit(v.faehigkeit).name}: ${v.wahlen.map((w) => w.name).join(' oder ')}.</p>`) : '';
    const zwei = this.app.spiel.helden.length > 1, um = zwei ? `<p class="zeile"><button data-a="beide" aria-pressed="${!!this.beide}">${this.beide ? 'Zurück zum einzelnen Helden' : this.app.spiel.helden.length > 2 ? 'Helden vergleichen' : 'Beide vergleichen'}</button></p>` : ''; if (zwei && this.beide) return [um, vergleich(this)];
    return `${um}${stilwahl(h)}<h2>${h.daten.name}, ${h.daten.klasse}, Stufe ${h.stufe}</h2>${h.darfWaehlen ? wahl : ''}<ul class="werte">${Object.keys(haupt).map((k) => z(haupt[k] + (h.daten.haupt === k ? ' ★' : ''), a[k])).join('')}${z('Schaden', Math.round(h.schaden))}${z('Schaden in Prozent', `+${proz(h.wucht)}`)}${z('Angriffe je Sekunde', zahl(1 / h.intervall, 2))}${z('Angriffstempo', `+${proz(h.tempo)}`)}${z('Leben', `${Math.ceil(h.lp)}/${Math.round(h.maxLp)}`)}${z('Mana', `${Math.floor(h.mana)}/${Math.round(h.maxMana)}`)}${z('Rüstung', zahl(h.ruestung, 1))}${z('Reichweite', komma(h.reichweite, 2))}${z('Fähigkeiten', h.zauberkraft ? `+${proz(h.zauberkraft)}` : 'normal')}${this.app.spiel.endlos.heldenkraft > 1 ? z('Endlos: Schaden', `×${zahl(this.app.spiel.endlos.heldenkraft, 1)}`) + z('Endlos: Schutz', proz(this.app.spiel.endlos.heldenschutz)) : ''}${z('Trifft Flieger', h.luft ? 'ja' : 'nein')}</ul>
      <p class="zeile"><span>${h.punkte && ALLE.some((i) => h.gelernt[i] < h.maxStufe(i)) ? `<b class="gold">${h.punkte} ${h.punkte > 1 ? 'Punkte' : 'Punkt'} frei</b>` : `Nächste Stufe: ${Math.floor(h.ep)}/${h.epFuer(h.stufe)}`}</span><button data-a="auto">Zaubert selbst: <b>${h.auto ? 'an' : 'aus'}</b></button><button data-a="autotrank">Trinkt selbst: <b>${TRINKT[this.app.autotrank]}</b></button></p>
      ${h.veteran.wartet ? veteranenbereich(h) : ''}${this.gipfel()}${ALLE.map((i) => { const f = h.faehigkeit(i), n = h.gelernt[i], geht = h.kannLernen(i); return `<div class="eintrag"><span class="ding" style="--s:${n ? '#ffd24a' : '#666'}">${zeichen(f.zeichen, f.farbe)}</span><p><b>${f.name}</b> ${n}/${h.maxStufe(i)}${f.mana ? `, ${f.mana} Mana` : ''}${!n && h.stufe < h.abStufe(i) ? `, ab Stufe ${h.abStufe(i)}` : ''}<br>${this.text(f, Math.max(1, n))}${f.deckt && h.verhindert > 0 ? ` <b class="gold">Bisher ${Math.round(h.verhindert).toLocaleString('de-DE')} Schaden verhindert.</b>` : ''}</p><button data-a="lerne" data-w="${i}" ${geht ? '' : 'disabled'} aria-label="${f.name} lernen">+</button></div>`; }).join('')}${this.fremde()}${h.darfWaehlen ? '' : wahl}${h.veteran.wartet ? '' : veteranenbereich(h)}`;
  }
  /** Fähigkeiten von Helden, die nicht mitspielen: gelernte und der nächste Erinnerungsstein. */
  fremde() {
    const h = this.held, n = h.gedenk.n, naechste = REGEL.rangAb.find((a) => h.stufe < a), da = h.fremd.map((_, j) => { const i = EIGENE_ZAHL + j, f = h.faehigkeit(i), r = h.gelernt[i]; return `<div class="eintrag gelernt"><span class="ding" style="--s:#c8a8ff">${zeichen(f.zeichen, f.farbe)}</span><p><b>${f.name}</b> von ${f.von}, Rang ${['I', 'II', 'III'][r - 1]}${f.mana ? `, ${f.mana} Mana` : ''}<br>${this.text(f, r)}</p></div>`; }).join('');
    return `<h2>Fremde Fähigkeiten ${h.fremd.length}/${FREMD_MAX}</h2>${da}<p class="tipp">${n ? `Du hast ${n > 1 ? `${n} Erinnerungssteine` : 'einen Erinnerungsstein'}. ${h.daten.name} lernt damit eine Fähigkeit eines Helden, der nicht mitspielt${h.fremd.length >= FREMD_MAX ? '. Sie ersetzt eine der beiden' : ''}.` : `Mit einem Erinnerungsstein lernt ${h.daten.name} eine Fähigkeit eines Helden, der nicht mitspielt. Die ersten beiden großen Bosse lassen einen fallen, der Händler hat ihn ab Welle ${REGEL.laden.ab}.`}${da && naechste ? ` Der nächste Rang kommt von selbst auf Stufe ${naechste}.` : ''}</p>${n ? '<p class="zeile"><button class="gruen" data-a="erinnern">Erinnerungsstein nutzen</button></p>' : ''}`;
  }

  seite_tasche() { return seiteTasche(this); }

  /** Was beim Zerlegen der gewählten Teile herauskommt, dazu die schnelle Auswahl nach Güte. */
  mehrfeld() {
    const h = this.held, l = [...this.mehr], n = l.reduce((a, i) => a + h.werk.splitterVon(h.lager[i]), 0), runen = l.reduce((a, i) => a + lies(h.lager[i]).runen.length, 0);
    return `<div class="info fest"><p><b>${l.length ? `${l.length} ${l.length > 1 ? 'Teile' : 'Teil'}: ${splitter(`+${n}`)}` : 'Tippe auf Teile oder wähle nach Güte'}</b>${runen ? `<br>${runen} ${runen > 1 ? 'Runen kommen' : 'Rune kommt'} zurück.` : ''}<br><small>Geschützte, angelegte und Teile deiner anderen Garnitur bleiben immer liegen.</small></p><p class="zeile">${['Gewöhnliche', 'bis Ungewöhnlich', 'bis Selten'].map((t, i) => `<button data-a="mehrbis" data-w="${i}">${t}</button>`).join('')}</p><p class="zeile"><button data-a="mehr">Abbrechen</button><button class="gruen" data-a="mehrlos" ${l.length ? '' : 'disabled'}>${this.sicher === 'mehrlos' ? 'Wirklich zerlegen?' : 'Zerlegen'}</button></p></div>`;
  }

  seite_steine() { return seiteSteine(this); }
  seite_relikte() { return seiteRelikte(this); }

  seite_schmiede() { return [`<div class="baenke">${Object.entries(WERKBANK).map(([k, n]) => `<button data-a="bank" data-w="${k}" class="${this.bank === k ? 'an' : ''}">${n}</button>`).join('')}</div>`, seiten[this.bank](this)].flat(); }

  seite_laden() {
    const h = this.held, s = this.app.spiel, w = s.endlos.zug(s.welle + 1), ware = ['trank', ...Object.keys(h.dinge).filter((k) => h.dinge[k].laden && k !== 'trank')], ordnung = Object.keys(this.daten.platznamen), rang = (k) => { const d = h.dinge[k]; return k === 'trank' ? -1 : d.platz ? ordnung.indexOf(d.platz) : 99; }, zeigt = (k) => (id) => (k === 'jetzt' ? s.gold >= h.preis(id) && (!h.dinge[id].platz || s.helden.some((q) => hilft(q, id))) : k === 'alles' || (!!s.helden[+k] && !!h.dinge[id].platz && hilft(s.helden[+k], id))); this.hilft.laden ??= 'jetzt'; ware.sort((a, b) => rang(a) - rang(b) || h.dinge[a].preis - h.dinge[b].preis); const da = ware.filter(zeigt(this.hilft.laden));
    return [`${w ? `<h2>Als Nächstes: Welle ${s.welle + 1}</h2>${vorschau(this.app, w)}` : ''}${s.welle + 1 >= s.daten.wellen.anfuehrer.ab && w && !w.some((g) => s.daten.gegner[g.art].leben) ? '<p class="tipp">Vorneweg läuft ein Anführer: doppelt so zäh, dafür bessere Beute.</p>' : ''}
      ${imLaden(s) ? `<h2>Erinnerungsstein</h2><div class="eintrag"><span class="ding" style="--s:#c8a8ff">${zeichen('echo', '#c8a8ff')}</span><p><b>Erinnerungsstein</b>${h.gedenk.n ? `, du hast ${h.gedenk.n}` : ''}<br>Ein Held lernt eine von drei Fähigkeiten eines Helden, der nicht mitspielt.</p><button data-a="kaufestein" ${s.gold >= steinpreis(h) ? '' : 'disabled'} aria-label="Erinnerungsstein kaufen"><b class="gold">${steinpreis(h)}</b></button></div>` : ''}${this.angebot()}${this.schmiedeteile()}
      ${filterleiste(this, 'laden', (k) => ware.filter(zeigt(k)).length)}`, ...(da.length ? da.map((k, i) => Object.assign(() => `${i === 0 || rang(k) !== rang(da[i - 1]) ? `<h2>${k === 'trank' ? 'Tränke' : this.daten.platznamen[h.dinge[k].platz] ?? 'Folianten'}</h2>` : ''}${this.ware(k)}`, { id: k })) : ['<p class="nichts">Davon hat der Händler gerade nichts.</p>'])];
  }

  /** Vier wechselnde Stücke des Händlers, jede Welle andere. */
  angebot() { const l = this.held.angebot(); return l.length ? `<h2>Angebot bis zur nächsten Welle</h2>${l.map((k) => this.ware(k)).join('')}` : ''; }
  /** Grundteile der Meisterschmiede: jede Welle vier andere, nach drei Wellen sind alle dagewesen. */
  schmiedeteile() { const l = this.held.schmiedeteile(); return l.length ? `<h2>Schmiedeteile dieser Welle</h2><p class="tipp">${this.daten.meister.handel.text}</p>${l.map((k) => this.ware(k)).join('')}` : ''; }
  /** Eine Ware: Der Tipp auf den Namen klappt den Text aus, eine Heldenzeile kauft und legt gleich an, der Preis kauft fürs Lager. */
  ware(k) {
    const h = this.held, d = h.dinge[k], auf = this.auf.has(k) || !d.platz, arm = this.app.spiel.gold < h.preis(k), nutzt = d.platz && (auf || this.app.spiel.helden.some((q) => hilft(q, k)));
    return `<div class="werkteil"><div class="warenkopf"><button class="klappe" data-a="klappe" data-w="${k}" aria-expanded="${auf}">${bild(h, k)}<span>${nameVon(h, k)}${auf ? '' : `<small>${nutzt ? 'Tippen für alle Werte' : 'Bringt gerade keinem Helden mehr'}</small>`}</span></button><button data-a="kaufe" data-w="${k}" ${arm ? 'disabled' : ''} aria-label="${d.name} kaufen"><b class="gold">${h.preis(k)}</b></button></div>${auf ? `<p class="mehrtext">${werteText(h, k)}${satzText(h, k)}${this.eignung(k)}</p>` : ''}${nutzt ? heldenzeilen(this, k, { tat: 'kaufefuer', w: k, zu: arm, nur: auf ? null : (q) => hilft(q, k) }) : ''}</div>`;
  }

  // ---------- Leiste ----------
  aktualisiere(setze) {
    const h = this.held; $('leiste').classList.toggle('mitheld', !!h); this.zeigeZweiten(); if (!h) return; this.neuerHeld();
    if (h.veteran.wartet && this.vgemeldet !== `${h.id}${h.veteran.wahl.join()}`) { this.vgemeldet = `${h.id}${h.veteran.wahl.join()}`; this.ui.warne(`${h.daten.name} ist Veteran: Wahl im Heldenfenster`); }
    if (h.darfWaehlen && !this.gemeldet) { this.gemeldet = true; this.ui.warne(`Stufe ${h.regeln.meisterAb}: Wähle im Heldenfenster`); }
    const b = (id, v) => { const q = `${Math.round(v * 1000) / 10}%`; if ($(id)._b !== q) { $(id)._b = q; $(id).style.width = q; } };
    b('blp', h.lp / h.maxLp); b('bmana', h.mana / h.maxMana); setze('hmana', `${Math.floor(h.mana)}`); $('bmana').parentNode.classList.toggle('knapp', h.lebt && ALLE.some((i) => h.gelernt[i] && h.faehigkeit(i).mana > h.mana)); b('bep', h.ep / h.epFuer(h.stufe)); setze('hlp', h.lebt ? `${Math.ceil(h.lp)}` : `zurück in ${Math.ceil(h.tot)} s`); setze('hstufe', `${h.stufe}`); $('hbild').classList.toggle('punkt', h.wartetAufWahl); $('hbild').classList.toggle('tot', !h.lebt); $('balken').classList.toggle('not', h.lebt && h.lp < h.maxLp * h.regeln.notAb);
    TASTEN.forEach((t, i) => {
      const e = $(`f${i}`), f = h.faehigkeit(i), n = h.gelernt[i], q = n && f.abkling ? h.abkling[i] / f.abkling : 0, art = !n ? 'neu' : ['passiv', 'aura'].includes(f.art) ? 'dauer' : h.mana < f.mana ? 'leer' : '';
      const lern = h.kannLernen(i) && (!n || art === 'dauer'), kl = `${art || (q ? '' : 'bereit')} ${lern ? 'lern' : ''} ${q ? 'laedt' : ''}`; if (e._k !== kl) { e._k = kl; e.className = kl; } const w = `${Math.round(q * 50) * 2}%`; if (e._w !== w) { e._w = w; e.children[1].style.height = w; } const s = q ? `${Math.ceil(h.abkling[i])}` : lern ? '+' : !n ? (h.stufe < h.abStufe(i) ? `St. ${h.abStufe(i)}` : 'Punkt') : art === 'leer' ? `${Math.ceil(f.mana - h.mana)}` : MAUS ? t : ''; if (e._s !== s) { e._s = s; e.children[2].textContent = s; }
      const lage = !n ? (lern ? 'jetzt lernbar' : h.stufe < h.abStufe(i) ? `ab Stufe ${h.abStufe(i)}` : 'braucht einen Fähigkeitspunkt') : q ? 'klingt ab' : art === 'leer' ? 'zu wenig Mana' : art === 'dauer' ? 'wirkt von allein' : 'bereit', wort = `${f.name}, ${lage}`; if (e._l !== wort) { e._l = wort; e.ariaLabel = wort; }
    });
    this.zeigeKraefte(h); this.zeigeVorrat(h);
    setze('trank', `${zeichen('trank', '#ff5a6a')}<small>${h.traenke}</small>`); $('trank').classList.toggle('neu', !h.traenke);
    this.ui.wechsel?.maleTrank(h); const s = this.app.spiel, hb = s.heldenbau, bt = hb.turm, neu = hb.frei && !bt && s.zustand === 'bauen'; setze('hbau', bt ? `${zeichen(bt.daten.zeichen, bt.daten.farbe)}<b>Heldenbau</b><small>${RANG[bt.stufe]}</small>` : `${zeichen(hb.frei ? 'haus' : 'schloss', '#ffd24a')}<b>Heldenbau</b><small>${hb.frei ? '+' : `W${hb.abWelle}`}</small>`); const hk = `bau ${s.auftrag ? 'zu' : bt ? '' : neu ? 'lern' : 'neu'}`; if ($('hbau')._k !== hk) { $('hbau')._k = hk; $('hbau').className = hk; }
    setze('slots', h.tasche.map((k) => bild(h, k)).join('')); const n = this.app.spiel.beute.aktiv.length; $('sammeln').hidden = !n || !this.app.laeuft || this.app.selbstsammeln; setze('sammeln', `Beute holen (${n})`);
    if (this.offen && this.gemalt !== this.stand && performance.now() - this.zuletzt > 300) this.male();
  }
}
