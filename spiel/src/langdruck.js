// Langes Drücken auf einen Knopf erklärt ihn, ohne ihn auszulösen. Ein kurzer Tipp wirkt wie immer.
import { WAGNISPREIS } from './endlos.js';
import { vorschau } from './gegnerbuch.js';
import { kraftText } from './kraefte.js';
import { BEFEHLE } from './befehl.js';
import { nameVon, werteText, satzText } from './teiltexte.js';
import { preisText } from './wahl.js';
const HALTE = 420, WACKELN = 12;
const FEST = {
  pause: ['Pause', 'Hält das Spiel an. Bauen und Ausbauen geht trotzdem.'], tempo: ['Tempo', 'Schaltet zwischen ein-, zwei- und dreifachem Tempo um.'], menue: ['Menü', 'Grafik und Ton, Turmbuch, neues Spiel.'],
  ganz: ['Blick', 'Wechselt zwischen dem ganzen Feld und der nahen Ansicht. Zwei Finger vergrößern stufenlos.'], zurueck: ['Zurück', 'Nimmt den letzten Bau zurück. Du bekommst alles wieder.'], sammeln: ['Beute holen', 'Legt alles, was auf dem Feld liegt, in Tasche und Lager. Unter Einstellungen, Spiel, kommt Beute auch von allein.'],
  hbild: ['Held', 'Öffnet Werte, Tasche, Schmiede und Laden. Ein + heißt: Du hast einen freien Punkt. Gedrückt halten öffnet die Schnelltasche.'], bkombi: ['Kombi-Türme', 'Aus mehreren Türmen auf Stufe VI wird einer, egal wo sie stehen. Das Buch zeigt alle und verkauft sie auch fertig.'], bmehr: ['Blättern', 'Zeigt die andere Seite der Türme.'],
  wechsel: ['Schnell wechseln', 'Springt zwischen der Karte und der zuletzt offenen Seite hin und her. Gedrückt halten öffnet auf dem Spielfeld die Schnelltasche mit den besten Teilen. Zieh den Knopf dorthin, wo du ihn haben willst.'],
  wtrank: ['Tränke nachkaufen', 'Ein Tipp schaltet es an oder aus. Ist es an, füllt sich der Gürtel von allein auf, sobald ein Platz frei ist und das Gold für einen Trank reicht. Es gilt der Ladenpreis. Die Zahl zeigt deine Tränke.'],
  beide: ['Zusammen', 'Laufen, Angriff und Befehle gelten für alle deine Helden zugleich.'],
  ausbau: ['Ausbau', 'Zeigt alle Türme und was du an ihnen verbessern kannst. Die Zahl sagt, für wie viele es jetzt reicht.'], stube: ['Wechselstube', 'Tauscht Gold, Holz und Splitter, solange keine Welle läuft.'], ausblick: ['Ausblick', 'Zeigt die nächsten drei Wellen, was dir dagegen fehlt und was zuletzt durchkam. Antippen führt zu Gegnern und Türmen im Buch. Im Endlosspiel stellst du dort ein, ob die Wellen auf dich warten.'],
  tstein: ['Edelsteine', 'Ab Stufe II passt ein Stein in den Turm, ab Stufe V ein zweiter. Einsetzen und Herausnehmen ist frei.'],
  tgleich: ['Gleiche ausbauen', 'Baut alle Türme derselben Art und Stufe eine Stufe aus. Der Preis steht darauf. Reicht das Gold nicht für alle, sind es so viele wie möglich.'],
  tziel: ['Ziel', 'Welchen Gegner der Turm zuerst nimmt.'], tverkauf: ['Verkauf', 'Gibt einen Teil der Kosten zurück. Frisch gebaut bekommst du alles wieder.'], tumzug: ['Umziehen', 'Setzt den Turm samt Ausbau auf einen anderen Platz, einmal je Bauphase. Mit einer Barrikade tauscht er.'],
  wbaum: ['Wacht', 'Deine Wachtenergie. Je geschaffter Welle kommen 15 dazu, höchstens 100 passen hinein. Tippen öffnet die Talente.'],
  los: ['Welle', 'Startet die nächste Welle. Rufst du sie früher, gibt es Gold dazu.'],
};

export class Langdruck {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.feld = document.createElement('div'); this.feld.id = 'erklaerung'; this.feld.setAttribute('role', 'tooltip'); document.body.append(this.feld);
    addEventListener('pointerdown', (e) => this.beginne(e), true); addEventListener('pointermove', (e) => { if (this.von && Math.hypot(e.clientX - this.von[0], e.clientY - this.von[1]) > WACKELN) this.ende(); }, true);
    for (const art of ['pointerup', 'pointercancel', 'blur']) addEventListener(art, () => this.ende(), true);
    addEventListener('click', (e) => { if (!this.schluckt) return; this.schluckt = false; e.stopPropagation(); e.preventDefault(); }, true);
    addEventListener('contextmenu', (e) => { if (e.target.closest?.('button')) e.preventDefault(); });
  }
  beginne(e) {
    this.ende(); this.schluckt = false; if (e.button || !e.isPrimary) return; const b = e.target.closest?.('button'); if (!b) return;
    this.von = [e.clientX, e.clientY]; this.uhr = setTimeout(() => { if (['wechsel', 'hbild'].includes(b.id) && this.app.spiel?.held && this.app.laeuft && !this.ui.haelt) { this.schluckt = true; this.ui.schnell.zeige(); return; } const t = this.text(b); if (!t) return; this.schluckt = true; this.zeige(b, t); }, HALTE);
  }
  /** Los- oder Weglassen. Wurde etwas erklärt, löst das Loslassen nichts aus; ein Zug aufs Feld geht weiter. */
  ende() { clearTimeout(this.uhr); this.von = null; this.feld.classList.remove('an'); if (this.schluckt) setTimeout(() => { this.schluckt = false; }, 60); }
  zeige(b, html) {
    const f = this.feld; f.innerHTML = html; f.classList.add('an'); const r = b.getBoundingClientRect(), q = f.getBoundingClientRect(), oben = r.top - q.height - 14;
    f.style.left = `${Math.max(8, Math.min(innerWidth - q.width - 8, r.left + r.width / 2 - q.width / 2))}px`; f.style.top = `${oben > 8 ? oben : Math.min(innerHeight - q.height - 8, r.bottom + 14)}px`;
  }

  text(b) {
    const s = this.app.spiel, d = this.app.daten, f = this.ui.fenster, h = s?.held, id = b.id; if (!s) return '';
    if (b.id === 'horn') return this.ui.horn.erklaere();
    if (b.classList.contains('wbef')) return this.ui.wacht.erklaere(+b.dataset.i);
    if (id.startsWith('bau-')) { const k = id.slice(4), t = d.tuerme[k], fehlt = s.gold < s.grundpreis(k) || s.holz < s.bauHolz(k); return `<b>${t.name} ${preisText(s.grundpreis(k), t.holz)}</b>${t.text}${fehlt ? `<small class="fehlt">${this.ui.fehlt(s.grundpreis(k), t.holz ?? 0)}</small>` : ''}`; }
    if (h && (/^f\d$/.test(id) || (b.dataset.f && b.closest('#fremde')))) {
      const i = b.dataset.f ? 5 + +b.dataset.f : +id[1], q = h.faehigkeit(i), n = h.gelernt[i], lage = !n ? (h.stufe < h.abStufe(i) ? `Gesperrt bis Stufe ${h.abStufe(i)}` : h.kannLernen(i) ? 'Jetzt lernbar: kurz antippen' : 'Noch kein freier Punkt') : h.abkling[i] > 0 ? `Bereit in ${Math.ceil(h.abkling[i])} s` : q.mana && h.mana < q.mana ? `Es fehlen noch ${Math.ceil(q.mana - h.mana)} Mana` : ['passiv', 'aura'].includes(q.art) ? 'Wirkt von allein' : 'Bereit';
      return `<b>${q.name}${q.fremd ? ` von ${q.von}` : ''}${n ? `, Stufe ${n}` : ''}</b>${f.text(q, Math.max(1, n))}<small>${[lage, q.mana && `${q.mana} Mana`, q.abkling && `alle ${q.abkling} s`].filter(Boolean).join(' · ')}</small>`;
    }
    if (id === 'zweiter') { const r = s.heldenplatz ?? d.helden.zweiter; return `<b>${r.name} ${preisText(r.gold, r.holz)}</b>Ab Welle ${r.abWelle} kommt ein weiterer Held dazu, ${r.stufenWeniger} Stufen tiefer, mit eigener Ausrüstung.`; }
    if (/^trupp\d$/.test(id)) { const z = s.helden[+id[5]]; return z ? `<b>${z.daten.name}, Stufe ${z.stufe}</b>${z === h ? 'Du lenkst diesen Helden. Tippen rückt ihn ins Bild.' : `Kämpft und zaubert von selbst. Tippen, um ${z.daten.name} zu lenken.`}<small>${BEFEHLE[z.befehl.art].name}</small>` : ''; }
    if (h && id === 'befehl') { const q = BEFEHLE[h.befehl.art]; return `<b>${q.name}</b>${q.text}<small>Tippen für einen anderen Befehl</small>`; }
    if (h && b.dataset.k !== undefined && b.closest('#kraefte')) { const k = h.kraefte[+b.dataset.k], u = h.kraftRest(k); return `<b>${k.id}</b>${kraftText(h, k.k)}<small>${u > 0 ? `Bereit in ${Math.ceil(u)} s` : 'Bereit'} · aus: ${k.ding}</small>`; }
    if (h && id === 'trank') return `<b>Trank × ${h.traenke}</b>${werteText(h, 'trank')}`;
    if (h && id === 'hbau') { const t = s.heldenbau.turm; return `<b>${t?.daten.name ?? 'Heldenbau'}</b>${t?.daten.text ?? 'Ein eigener Bau deines Helden. Du wählst einen von zweien.'}${s.heldenbau.frei ? '' : `<small>Gesperrt bis Welle ${s.heldenbau.abWelle}</small>`}`; }
    const ort = b.dataset.o, c = h && ort && h[ort]?.[+b.dataset.w]; if (c && h.ding(c)) return `<b>${nameVon(h, c)}</b><small>${d.gegenstaende.seltenheit[h.ding(c).seltenheit].name}</small>${werteText(h, c)}${satzText(h, c)}`;
    const q = s.endlos, g = id === 'los' ? q.gesetz(s.welle + 1) : null; if (id === 'los' && q.plan(s.welle + 1)) return `<b>Welle ${s.welle + 1}${g ? `: ${g.name}` : ''}</b>${g ? `${g.text}<br>` : ''}${vorschau(this.app, q.zug(s.welle + 1))}`;
    if (id === 'wagnis' && q.angebot) return `<b>Wagnis: ${q.angebot.gesetz.name}</b>${q.angebot.gesetz.text}<small>Freiwillig. Schaffst du die Welle, gibt es ${q.angebot.gold} Gold und ${q.angebot.splitter} Splitter extra${q.angebot.preis ? `, dazu: ${WAGNISPREIS[q.angebot.preis]}` : ''}.</small>`;
    return FEST[id] ? `<b>${FEST[id][0]}</b>${FEST[id][1]}` : '';
  }
}
