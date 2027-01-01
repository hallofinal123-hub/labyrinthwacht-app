// Pfeile über Türmen, die sich gerade verbessern lassen, dazu die Taste „Ausbau“ und die Liste. Was geht, sagt allein ausbau.js.
import { liedfeld, liedheld } from './veteranenfenster.js';
import { Ausbauliste, ROEM, angebote, fehltText, kaufe, turmname, warum, kostenWort } from './ausbau.js';
import { preisText, turmwerte } from './wahl.js';
import { zeichen } from './zeichen.js';
const $ = (id) => document.getElementById(id);
export const PFEILE = { bauen: 'Beim Bauen', immer: 'Immer', aus: 'Aus' };
const VOLL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500 22 13h-6v8.500H8V13H2z"/></svg>', HOHL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 20 13h-5v7H9v-7H4z"/></svg>';
/** Halbe Seite des Tippbereichs, den sich Pfeil und Turm teilen. */
const TIPP = 22;
/** Splitter hinter Gold und Holz. */
export const kostenText = (p) => `${preisText(p.gold, p.holz)}${p.splitter ? ` <span class="holz">${p.splitter}${zeichen('splitter', '#9ad8ff')}</span>` : ''}`;

export class Ausbaupfeile {
  constructor(app, ui) { this.app = app; this.ui = ui; this.rechner = new Ausbauliste(); this.alle = false; this.zeichen = []; this.sicht = ''; $('ausbau').onclick = () => this.liste(); }

  /** Sichtbar in der Bauphase, je nach Einstellung auch im Kampf. Während du einen neuen Turm setzt, stören sie nur. */
  get an() { const s = this.app.spiel, m = this.app.pfeilart; return this.app.laeuft && !s.vorbei && !this.ui.art && !this.ui.zuklein && (this.alle || m === 'immer' || (m === 'bauen' && s.zustand === 'bauen')); }

  aktualisiere() {
    const s = this.app.spiel, l = this.app.laeuft && !s.vorbei ? this.rechner.hole(s) : [], n = l.reduce((a, e) => a + (e.lage === 'jetzt'), 0), taste = $('ausbau'), zu = !l.length || !this.app.laeuft || !!this.ui.art || !!this.ui.wahl;
    if (taste.hidden !== zu) taste.hidden = zu; if (!zu) { this.ui.setze('ausbau', `<i class="apfeil">${VOLL}</i><span>Ausbau${n ? ` · ${n}` : ''}</span>`); taste.ariaLabel = n ? `Ausbau, ${n} ${n > 1 ? 'Türme' : 'Turm'} jetzt bezahlbar` : 'Ausbau, gerade nichts bezahlbar'; taste.classList.toggle('leer', !n); }
    const zeigt = this.an ? l.filter((e) => e.lage === 'jetzt' || (this.alle && e.lage === 'spaeter')) : [], marke = `${zeigt.length ? this.rechner.marke : ''} ${this.alle} ${this.app.grossepfeile} ${zeigt.length}`;
    if (marke !== this.marke) { this.marke = marke; this.zeigt = zeigt; this.sicht = ''; } this.faellig = true; // `stelle` läuft in jedem Bild vor den Anzeigen, dort ist das Messen billig
  }

  /** Setzt die Pfeile an ihre Türme. Bewegt sich nur die Kamera, wird nichts neu gerechnet außer den Stellen. */
  stelle(gruendlich = this.faellig) {
    if (!this.zeigt?.length) { if (this.zeichen.length) { this.zeichen = []; $('pfeile').replaceChildren(); } return; }
    if (gruendlich === false && !this.sicht) return; const b = this.app.bild, q = b.sicht, schilder = this.ui.fronten?.schilderlage ?? [], sicht = `${q ? `${q.zoom} ${q.x} ${q.z} ` : ''}${b.masse} ${schilder.map((k) => `${k.u | 0},${k.v | 0},${k.b | 0}`).join(';')}`; if (sicht === this.sicht && !(gruendlich && performance.now() - (this.zuletzt ?? 0) > 1000)) return; this.faellig = false; this.sicht = sicht; this.zuletzt = performance.now();
    b.missNeu?.(); const r = $('buehne').getBoundingClientRect(), g = this.app.grossepfeile ? 38 : 30, knoepfe = [...$('oben').children].filter((k) => !k.hidden && k.offsetHeight).map((k) => k.getBoundingClientRect()).map((k) => ({ l: k.left - r.left - g / 2, r: k.right - r.left + g / 2, u: k.bottom - r.top + g / 2 + 3 })), drueber = [...document.querySelectorAll('#vorschlag>*,#ausbau,#kraefte>*,#fremde>*,#trupp>button,#uebersicht,#wechsel,#wtrank')].map((k) => k.getBoundingClientRect()).filter((k) => k.width), kachel = b.punkt(1, 0)[0] - b.punkt(0, 0)[0], l = [];
    for (const e of [...this.zeigt].sort((a, c) => (a.lage === 'jetzt' ? 0 : 1) - (c.lage === 'jetzt' ? 0 : 1) || a.t.ky - c.t.ky || a.t.kx - c.t.kx)) {
      const [px, py] = b.kopf(e.t); let x = px - r.left, y = py - r.top - g * 0.35; if (x < -8 || y < -g || x > r.width + 8 || y > r.height + g) continue; // Turm nicht im Bild
      x = Math.min(r.width - g / 2 - 2, Math.max(g / 2 + 2, x)); y = Math.min(r.height - g / 2 - 2, Math.max(g / 2 + 2, y));
      for (const k of knoepfe) if (x > k.l && x < k.r && y < k.u) y = k.u; // nicht hinter den Knöpfen oben verschwinden
      if (drueber.some((k) => x > k.left - r.left - g * 0.3 && x < k.right - r.left + g * 0.3 && y > k.top - r.top - g * 0.3 && y < k.bottom - r.top + g * 0.3)) continue; // unter einem Knopf oder Ratschlag wäre er nur halb zu sehen
      const schild = (u, v) => schilder.find((k) => Math.abs(k.u - u) < k.b + g / 2 && Math.abs(k.v - v) < k.h + g / 2 + 2); for (let i = 0; i < 3; i++) { const k = schild(x, y); if (k) y = k.v + k.h + g / 2 + 3; } if (y > r.height - g / 2) continue;
      const nah = (u, v) => l.find((p) => Math.hypot(p.x - u, p.y - v) < g * 1.3), eng = (u, v) => nah(u, v) ?? schild(u, v); let da = nah(x, y);
      // Erst in eine freie Ecke am selben Turm ausweichen, solange die Kachel dafür groß genug ist, sonst bündeln.
      if (da && kachel > g * 0.8) for (const [u, v] of [[-0.3, -0.15], [0.3, -0.15], [-0.3, 0.35], [0.3, 0.35]]) if (da && !eng(x + u * kachel, y + v * kachel)) { x += u * kachel; y += v * kachel; da = null; }
      if (da) da.e.push(e); else l.push({ x, y, e: [e], jetzt: e.lage === 'jetzt' });
    }
    const feld = $('pfeile'); while (feld.children.length > l.length) feld.lastChild.remove(); while (feld.children.length < l.length) feld.append(document.createElement('i'));
    l.forEach((p, i) => { const k = feld.children[i], n = p.e.length, kl = `apfeil${p.jetzt ? '' : ' hohl'}${this.app.grossepfeile ? ' gross' : ''}`; if (k.className !== kl) k.className = kl; const h = `${p.jetzt ? VOLL : HOHL}${n > 1 ? `<b>${n}</b>` : ''}`; if (k._h !== h) { k._h = h; k.innerHTML = h; } k.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; });
    this.zeichen = l;
  }

  /** Trifft der Finger einen Pfeil? `kachel`: das Feld darunter. Steht dort ein anderer Turm, zählt nur ein genauer Treffer. */
  treffer(e, turm = null) {
    if (!this.an || !this.zeichen.length) return null; const r = $('buehne').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = null, nah = Math.max(TIPP, this.app.grossepfeile ? 24 : 0);
    for (const p of this.zeichen) { const d = Math.max(Math.abs(p.x - x), Math.abs(p.y - y)); if (d < nah) { nah = d; b = p; } } return b && turm && !b.e.some((q) => q.t === turm) && nah > 15 ? null : b;
  }
  tippe(p) { if (p.e.length > 1) this.liste(p.e.map((q) => q.t)); else this.waehle(p.e[0].t, false); }

  /** Wählt den Turm wie ein Tipp darauf. Aus der Liste rückt er ins Bild, „Zurück“ stellt den Blick wieder her. */
  waehle(t, blick = true) {
    const u = this.ui, b = this.app.bild; u.abwahl(); u.wahl = t; if (!blick) return; if (b.vergroessert) { this.vorher = { ...b.sicht }; b.blickeAuf(t.x - 0.5, t.y - 0.5); } b.effekt('ziel', { x: t.x, y: t.y });
  }
  /** Führt nach dem Ansehen aus der Liste an die alte Stelle der Karte zurück. */
  zurueck() { const v = this.vorher; this.vorher = null; if (v && this.app.bild.sicht) { Object.assign(this.app.bild.sicht, v); this.app.bild.stelleKamera?.(); } }

  /** Alle Türme mit ihrem nächsten Schritt. `nur`: ein Bündel aus dem Feld. */
  liste(nur = null) {
    const s = this.app.spiel, w = this.ui.auswahl, da = this.rechner.hole(s).filter((e) => !nur || nur.includes(e.t)), rang = { jetzt: 0, spaeter: 1, fertig: 2 }, l = [...da].sort((a, b) => rang[a.lage] - rang[b.lage] || b.t.bezahlt - a.t.bezahlt), n = l.filter((e) => e.lage === 'jetzt').length;
    w.oeffne(nur ? 'Welcher Turm?' : 'Ausbau', n ? `${n} ${n > 1 ? 'Türme lassen' : 'Turm lässt'} sich jetzt verbessern. Gekauft wird erst auf der nächsten Seite.` : 'Gerade reicht es für keinen Turm. Hier steht, was fehlt.', 'aliste');
    $('wkarten').innerHTML = `${nur ? '' : `<div class="menge"><button data-n="naechster" ${n ? '' : 'disabled'}>Nächster bezahlbarer Turm</button><button data-n="alle" class="${this.alle ? 'an' : ''}" aria-pressed="${this.alle}">Alle Türme zeigen</button></div>`}${l.map((e, i) => `<button data-t="${i}" class="azeile ${e.lage}"><i class="apfeil${e.lage === 'jetzt' ? '' : ' hohl'}">${e.lage === 'fertig' ? '✓' : e.lage === 'jetzt' ? VOLL : HOHL}</i><span><b>${turmname(e.t)}</b><small>${this.satz(e)}</small></span></button>`).join('')}`;
    for (const b of $('wkarten').querySelectorAll('button')) b.onclick = () => {
      if (b.dataset.n === 'alle') { this.alle = !this.alle; this.liste(); return; } const e = b.dataset.n ? this.naechster(l) : l[+b.dataset.t]; w.schliesse(); this.waehle(e.t); if (e.angebote.length) this.vorschau(e.t, () => this.liste(nur));
    };
  }
  naechster(l) { const j = l.filter((e) => e.lage === 'jetzt'), i = j.findIndex((e) => e.t === this.zuletztGezeigt), e = j[(i + 1) % j.length]; this.zuletztGezeigt = e.t; return e; }
  satz(e) { const j = e.angebote.filter((a) => a.geht); return j.length ? j.map((a) => `${a.name}: ${kostenWort(a.preis)}`).join(' oder ') : warum(e.angebote); }

  /** Alle Wege eines Turms mit Wirkung vorher und nachher, Preis und Rest. Erst die grüne Taste kauft. */
  vorschau(t, her = null) {
    const { spiel: s, daten: d } = this.app, w = this.ui.auswahl, l = angebote(s, t).sort((a, b) => b.geht - a.geht), k = s.stube.konto; if (!l.length && !t.sw && !liedheld(s, t)) { this.ui.sage('Mehr geht hier nicht'); return; }
    w.oeffne(turmname(t, d), `Du hast ${k.gold} Gold, ${k.holz} Holz und ${k.splitter} Splitter.`, 'schritte'); w.her = () => { this.zurueck(); her?.(); };
    $('wkarten').innerHTML = l.map((a, i) => { const nurRohstoff = !a.grund && !a.geht, stube = nurRohstoff && s.endlos.an && s.stube.ergaenze(a.preis).reicht; return `<section class="schritt${a.geht ? ' geht' : ''}"><h2>${a.name}</h2>${this.wirkung(d, t, a)}<p class="kosten">${kostenText(a.preis)} <small>${a.geht ? `Danach bleiben ${k.gold - a.preis.gold} Gold, ${k.holz - a.preis.holz} Holz${a.preis.splitter ? `, ${k.splitter - a.preis.splitter} Splitter` : ''}` : a.grund ?? fehltText(a.fehlt)}</small></p><div class="menge">${a.kombi || a.bund ? `<button data-k="${i}">${a.geht ? a.bund ? 'Ansehen und verbinden' : 'Ansehen und verschmelzen' : 'Kombi ansehen'}</button>` : `<button class="gruen" data-i="${i}" ${a.geht ? '' : 'disabled'}>${a.geht ? (kostenWort(a.preis) ? `Kaufen für ${kostenWort(a.preis)}` : 'Wählen, ohne Aufpreis') : a.grund ?? fehltText(a.fehlt)}</button>`}${stube ? `<button data-s="${i}">Fehlendes tauschen</button>` : ''}</div></section>`; }).join('') + this.spezialisierung(s, d, t) + liedfeld(s, t);
    const lied = $('wkarten').querySelector('[data-lied]'); if (lied) lied.onclick = () => { liedheld(s, t).veteran.waehleLied(t); this.vorschau(t, her); };
    const um = $('wkarten').querySelector('[data-um]'); if (um) um.onclick = () => { const r = s.lerneUm(t); this.ui.sage(r.ok ? `Jetzt ${d.tuerme.spezial.bauwerke[t.art].wege[t.spez].name}` : r.grund); this.vorschau(t, her); };
    for (const b of $('wkarten').querySelectorAll('button:not([data-um]):not([data-lied])')) b.onclick = () => {
      const a = l[+(b.dataset.i ?? b.dataset.k ?? b.dataset.s)]; if (b.dataset.k) { this.ui.auswahl.kombi(t); return; } if (b.dataset.s) { this.ui.stube.zeige({ name: `${turmname(t)}, ${a.name}`, kosten: a.preis }, () => this.vorschau(t, her)); return; }
      const r = kaufe(s, t, a.id); this.ui.sage(r.ok ? `${turmname(t)} steht` : r.grund); if (r.ok && !angebote(s, t).some((q) => q.geht)) { w.her = null; w.schliesse(); this.ui.wahl = s.steht(t) ? t : null; } else this.vorschau(t, her);
    };
  }
  /** Was dieser Turm auf VII bis IX schon kann, und der Wechsel zur anderen Aufgabe. */
  spezialisierung(s, d, t) {
    if (!t.sw) return ''; const [a, b] = [t.spez, 1 - t.spez].map((i) => d.tuerme.spezial.bauwerke[t.art].wege[i]), p = s.umlernpreis(t), geht = s.zustand === 'bauen' && s.gold >= p;
    return `<section class="schritt"><h2>${a.name}</h2><ul class="sstufen">${a.stufen.slice(0, t.stufe - 5).map((q, i) => `<li><b>${ROEM[6 + i]}</b> ${q.text}</li>`).join('')}</ul><p class="schwach">${a.nachteil}</p>${t.spezZahl ? `<p>In diesem Spiel ${t.spezZahl}-mal ausgelöst${t.spezSumme > 1 ? `, ${Math.round(t.spezSumme).toLocaleString('de-DE')} Schaden zusätzlich` : ''}.</p>` : ''}<h2>Wechseln zu ${b.name}</h2><p>${b.stufen[0].text} ${b.nachteil}</p><div class="menge"><button data-um ${geht ? '' : 'disabled'}>${s.zustand !== 'bauen' ? 'Nur zwischen den Wellen' : p ? (geht ? `Wechseln für ${p} Gold` : `Noch ${p - s.gold} Gold`) : 'Wechseln, beim ersten Mal kostenlos'}</button></div></section>`;
  }
  wirkung(d, t, a) {
    if (a.spez !== undefined) {
      const q = d.tuerme.spezial.bauwerke[t.art].wege[a.spez], n = a.stufe - 6, alt = turmwerte(d, t.art, t.stufe, t.weg, t.spez, t), neu = turmwerte(d, t.art, a.stufe, t.weg, a.spez, t), z = Object.keys(neu).filter((k) => alt[k] !== neu[k]);
      return `<p>${q.stufen[n].text}</p>${n && t.spez !== null ? '' : `<p class="schwach">${q.nachteil}</p><p class="rat">${q.rat}</p>`}${z.length ? `<ul>${z.map((k) => `<li>${k}<b>${alt[k] ?? '0'} › ${neu[k]}</b></li>`).join('')}</ul>` : ''}`;
    }
    if (a.bund) return '<p>Zwei Kombi-Türme werden ein stärkerer. Du kannst auch einen anderen Partner wählen.</p>'; if (a.kombi) return `<p>${d.tuerme[a.kombi].text}</p>`; if (a.id === 'plus') { const v = d.edelsteine.verstaerkung; return `<p>${t.daten.typ ? `${Math.round((v.schaden - 1) * 100)} % mehr Schaden` : `${Math.round(v.helfer * 100)} % stärkere Hilfe`}. Die Stufe bleibt gleich.</p>`; }
    if (t.daten.held) return `<p>${t.daten.raenge[t.stufe]}</p>`; const weg = a.weg ?? t.weg, alt = turmwerte(d, t.art, t.stufe, t.weg), neu = turmwerte(d, t.art, t.stufe + 1, weg), q = a.weg === undefined ? null : d.tuerme.wege[t.art][a.weg];
    return `${q ? `<p>${q.text} <b>${q.rat}</b></p>` : ''}<ul>${[...new Set([...Object.keys(alt), ...Object.keys(neu)])].filter((k) => alt[k] !== neu[k]).map((k) => `<li>${k}<b>${alt[k] ?? '0'} › ${neu[k] ?? '0'}</b></li>`).join('')}</ul>`;
  }
}
