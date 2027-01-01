// Schwebender Knopf am Handy: Ein Tipp springt von der Karte zur zuletzt offenen Seite (Tasche, Schmiede, Held …) und wieder zurück.
// Er lässt sich frei verschieben. Gemerkt wird die Lage als Anteil der Fläche, für hoch und quer und für Feld und Fenster getrennt.
import { zeichen } from './zeichen.js';
const $ = (id) => document.getElementById(id);
const ZUG = 10, ABLAGE = 'labyrinth-wechsel'; // Ab so vielen Bildpunkten ist es ein Verschieben und kein Tipp
const KARTE = '<svg class="z" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5l6.5-2v16L2 21z" fill="#d9c08a"/><path d="M8.5 3l7 2v16l-7-2z" fill="#b99a5e"/><path d="M15.5 5L22 3v16l-6.5 2z" fill="#d9c08a"/><path d="M4.5 16.5c3-5 6 0 8-4s3.5-3 6.5-6" fill="none" stroke="#7a2a16" stroke-width="1.7" stroke-dasharray="2.6 1.8"/></svg>';

const ARTEN = ['hoch', 'hochfenster', 'quer', 'querfenster'];
/** Liest die gemerkte Lage. Unbrauchbares fällt weg, dann gilt der Platz am rechten Rand. */
export function liesLage(text) { let o; try { o = JSON.parse(text ?? '{}'); } catch { o = null; } const gut = (l) => Array.isArray(l) && l.length === 2 && l.every((n) => Number.isFinite(n) && n >= 0 && n <= 1); return Object.fromEntries(ARTEN.filter((k) => gut(o?.[k])).map((k) => [k, o[k]])); }
/** Anteil 0 bis 1 aus Ort, Anfang und freier Strecke. */
export const anteil = (ort, von, frei) => (frei > 0 ? Math.round(Math.min(1, Math.max(0, (ort - von) / frei)) * 1000) / 1000 : 0);

/** Der Wunschort oder der nächste freie Ort daneben. `sperren`: [links, oben, rechts, unten]. Ist nirgends Platz, gilt der Ort mit der kleinsten Überdeckung. */
export function freierPlatz([x, y], [b, h], [w, hoch], sperren, luft = 6) {
  const in_ = (n, m) => Math.min(Math.max(0, m), Math.max(0, n)), xs = [in_(x, w - b), 0, w - b], ys = [in_(y, hoch - h), 0, hoch - h]; for (const [l, o, r, u] of sperren) { xs.push(l - b - luft, r + luft); ys.push(o - h - luft, u + luft); }
  let gut = null, not = null; for (const u of xs) for (const v of ys) {
    if (u < 0 || v < 0 || u > w - b || v > hoch - h) continue; const weit = Math.hypot(u - xs[0], v - ys[0]); if (gut && weit >= gut.weit) continue;
    if (!sperren.some(([l, o, r, t]) => u < r + luft - 0.5 && u + b > l - luft + 0.5 && v < t + luft - 0.5 && v + h > o - luft + 0.5)) gut = { weit, ort: [u, v] };
    if (gut) continue; let deckt = 0; for (const [l, o, r, t] of sperren) deckt += Math.max(0, Math.min(r, u + b) - Math.max(l, u)) * Math.max(0, Math.min(t, v + h) - Math.max(o, v)); if (!not || deckt < not.deckt - 1 || (deckt < not.deckt + 1 && weit < not.weit)) not = { deckt, weit, ort: [u, v] };
  }
  return (gut ?? not)?.ort ?? [xs[0], ys[0]];
}
/** Was auf dem Spielfeld liegt und frei bleiben muss. */
const FREI = '#oben>button,#lehre,#frontliste>*,#frontinfo,#frontneu,#vorschlag>*,#kraefte>*,#fremde>*,#ausbau,#trupp>button,#uebersicht,#leiste,#machtwahl,#machtziel,#machtfolge', KURZ = ',#funde>*,#hinweis.an,#warnung.an'; // Kurze Meldungen liegen auf flachen Bühnen obenauf, dort weicht ihnen nichts

export class Wechsel {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.knopf = $('wechsel'); this.paar = $('griff'); this.trank = $('wtrank'); this.zug = null; this.taub = 0; this.lage = liesLage(this.lies()); const k = this.knopf, paar = this.paar;
    k.onclick = (e) => { if (!e.detail) this.tippe(); }; // Finger wirken beim Loslassen: Nach einem Zug verschluckt Chrome sonst den nächsten Tipp
    this.trank.onclick = (e) => { if (!e.detail) this.schalte(); };
    addEventListener('click', (e) => { if (performance.now() < this.taub && e.target !== k) { e.stopPropagation(); e.preventDefault(); } }, true); // Der Knopf kann nach dem Tipp woanders stehen
    paar.addEventListener('pointerdown', (e) => { if (!e.isPrimary) return; const r = paar.getBoundingClientRect(); this.auf = e.target.closest('#wtrank') ? 'trank' : 'wechsel'; this.gezogen = false; this.zug = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top }; try { paar.setPointerCapture(e.pointerId); } catch { /* geht auch ohne */ } });
    paar.addEventListener('pointermove', (e) => this.ziehe(e)); paar.addEventListener('pointerup', () => { const tipp = this.zug && !this.gezogen && !ui.langdruck.schluckt; this.lasse(); if (tipp) { this.taub = performance.now() + 350; if (this.auf === 'trank') this.schalte(); else this.tippe(); } }); paar.addEventListener('pointercancel', () => this.lasse());
    const dreh = matchMedia('(orientation:landscape)'); this.flach = matchMedia('(orientation:portrait) and (max-height:860px),(orientation:landscape) and (max-height:520px)'); this.quer = dreh.matches; dreh.addEventListener('change', () => { this.quer = dreh.matches; this.lasse(); this.stelle(); }); this.stelle(); this.male(); const seh = new ResizeObserver(() => this.baldNeu()); for (const id of ['buehne', 'oben', 'front', 'vorschlag', 'kraefte', 'fremde', 'ausbau', 'trupp', 'uebersicht', 'funde']) seh.observe($(id));
    const merk = new MutationObserver(() => this.baldNeu()); for (const id of ['hinweis', 'warnung']) merk.observe($(id), { attributes: true, attributeFilter: ['class'], childList: true });
    const miss = new ResizeObserver((l) => { for (const { target: e } of l) { const [n, v, luft] = { vorschlag: ['--rat', e.offsetHeight, 6], ausbau: ['--ab', e.offsetWidth, 5], kraefte: ['--kb', e.offsetWidth, 5] }[e.id]; $('buehne').style.setProperty(n, `${v ? v + luft : 0}px`); } }); for (const id of ['vorschlag', 'ausbau', 'kraefte']) miss.observe($(id));
  }
  /** Zwei Bilder später stehen alle anderen an ihrem Platz, dann reicht einmal Messen. */
  baldNeu() { if (this.bald || this.zug) return; this.bald = true; requestAnimationFrame(() => requestAnimationFrame(() => { this.bald = false; if (!this.zug) this.stelle(); })); }
  /** Der kleine Knopf darunter: Tränke von allein nachkaufen, an oder aus. */
  schalte() {
    const a = this.app, h = a.spiel.held; if (!h) return; a.schalte('selbstkauf'); const n = a.selbstkauf ? h.fuelleGurt() : 0, preis = h.preis('trank'); this.maleTrank(h);
    this.ui.sage(!a.selbstkauf ? 'Tränke nachkaufen ist aus' : `Tränke nachkaufen ist an, je ${preis} Gold${n ? `. ${n} gekauft` : h.traenke < a.daten.gegenstaende.trankMax ? '. Gerade fehlt das Gold' : ''}`);
  }
  maleTrank(h) {
    const t = this.trank, an = this.app.selbstkauf, s = `${h.traenke} ${an}`; if (t.hidden) t.hidden = false; if (this.trankbild === s) return; this.trankbild = s;
    t.innerHTML = `${zeichen('trank', '#ff5a6a')}<b>${h.traenke}</b><small>Auto ${an ? 'an' : 'aus'}</small>`; t.setAttribute('aria-pressed', String(an)); t.ariaLabel = `Tränke nachkaufen ${an ? 'an' : 'aus'}, ${h.traenke} im Gürtel`;
  }
  lies() { try { return localStorage.getItem(ABLAGE); } catch { return null; } }
  /** Bei offenem Fenster rückt der Knopf an einen Platz, an dem er nichts verdeckt: hoch in die Zurück-Leiste oder in der Tasche neben „Mehr“, quer neben das Fenster. Wer ihn dort verschiebt, behält diese Lage nur für Fenster. */
  get art() { return (this.quer ? 'quer' : 'hoch') + (this.ui.fenster.offen ? 'fenster' : ''); }
  /** Karte oder zuletzt offene Seite. Rollhöhe und Seite merkt sich das Heldenfenster. */
  tippe() { const f = this.ui.fenster; if (f.offen) f.schliesse(); else if (this.app.spiel.held) f.zeige(f.kennt ? f.seite : 'tasche'); }
  /** Das Bild zeigt, wohin der nächste Tipp führt. */
  male() {
    const f = this.ui.fenster, b = document.querySelector(`#freiter [data-s="${f.kennt ? f.seite : 'tasche'}"]`), z = b.querySelector('[data-z]'), name = f.offen ? 'Karte' : [...b.childNodes].filter((e) => e.nodeName !== 'EM').map((e) => e.textContent).join('').trim();
    this.knopf.innerHTML = `${f.offen ? KARTE : zeichen(z.dataset.z, z.dataset.f)}<span>${name}</span>`; this.knopf.ariaLabel = `Zu: ${name}`; this.stelle();
  }
  /** Solange niemand den Knopf verschoben hat, steht er in der Tasche neben „Werkzeuge“ statt darauf. */
  neben() { const r = this.art === 'hochfenster' && !this.lage.hochfenster && this.ui.fenster.seite === 'tasche' && this.knopf.offsetParent && document.querySelector('.tat3')?.getBoundingClientRect(), f = this.paar.parentElement.getBoundingClientRect(); return r?.height ? [1, anteil(r.top + r.height / 2 - this.knopf.offsetHeight / 2, f.top, f.height - this.knopf.offsetHeight)] : null; }
  stelle() {
    const l = this.lage[this.art] ?? this.neben(); document.body.classList.toggle('knopffrei', this.art === 'hochfenster' && !this.lage.hochfenster); this.setze(l); if (!this.zug && !this.ui.fenster.offen) this.weiche();
  }
  setze(l) { for (const [n, v] of [['--wx', l?.[0]], ['--wy', l?.[1]]]) if (v === undefined) this.paar.style.removeProperty(n); else this.paar.style.setProperty(n, v); }
  /** Liegt das Paar auf einem Knopf oder einer Meldung, rückt es an den nächsten freien Ort, bis der Platz wieder frei ist. Die gemerkte Lage bleibt. */
  weiche() {
    const k = this.paar.getBoundingClientRect(), f = this.paar.parentElement.getBoundingClientRect(); if (!k.height || !f.height) return;
    const sperren = [...document.querySelectorAll(this.flach.matches ? FREI : FREI + KURZ)].map((e) => e.getBoundingClientRect()).filter((q) => q.width && q.height).map((q) => [q.left - f.left, q.top - f.top, q.right - f.left, q.bottom - f.top]), x = k.left - f.left, y = k.top - f.top, [u, v] = freierPlatz([x, y], [k.width, k.height], [f.width, f.height], sperren);
    if (Math.hypot(u - x, v - y) > 0.5) this.setze([anteil(u, 0, f.width - k.width), anteil(v, 0, f.height - k.height)]);
  }
  ziehe(e) {
    const z = this.zug; if (!z || z.id !== e.pointerId) return; if (!this.gezogen && Math.hypot(e.clientX - z.x, e.clientY - z.y) < ZUG) return; this.gezogen = true; this.paar.classList.add('zieht');
    const f = this.paar.parentElement.getBoundingClientRect(), k = this.paar; this.lage[this.art] = [anteil(e.clientX - z.dx, f.left, f.width - k.offsetWidth), anteil(e.clientY - z.dy, f.top, f.height - k.offsetHeight)]; this.stelle();
  }
  lasse() { if (this.zug && this.gezogen) try { localStorage.setItem(ABLAGE, JSON.stringify(this.lage)); } catch { /* dann gilt es bis zum Schließen */ } const zog = this.zug && this.gezogen; this.zug = null; this.paar.classList.remove('zieht'); if (zog) this.stelle(); }
}
