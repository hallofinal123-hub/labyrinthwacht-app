// Wischen im Heldenfenster: quer wechselt die Seite, über der Heldenzeile den Helden. Hoch und runter bleibt Scrollen.
const $ = (id) => document.getElementById(id);
const RAND = 26, FEST = 12, WEIT = 56, FLOTT = 0.45; // Bildschirmrand für die Zurück-Geste, ab wann es ein Wischen ist, Weg und Tempo zum Umblättern

/** Entscheidet nach den ersten Bildpunkten: quer, hoch oder noch offen. Schräges zählt als Scrollen. */
export const richtung = (dx, dy) => (Math.hypot(dx, dy) < FEST ? null : Math.abs(dx) > Math.abs(dy) * 1.4 ? 'quer' : 'hoch');
/** Blättert der Zug um? 1 heißt nächste Seite, -1 vorige, 0 bleibt. */
export const ausgang = (dx, dauer) => (Math.abs(dx) > WEIT || (Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, dauer) > FLOTT) ? (dx < 0 ? 1 : -1) : 0);

export class Wischen {
  constructor(fenster) {
    this.f = fenster; this.von = null; const e = $('finhalt');
    e.addEventListener('pointerdown', (q) => this.beginne(q)); e.addEventListener('pointermove', (q) => this.ziehe(q)); e.addEventListener('pointerup', (q) => this.ende(q)); e.addEventListener('pointercancel', () => this.lasse());
    // Nach einem Wisch darf das Loslassen keinen Knopf auslösen.
    e.addEventListener('click', (q) => { if (performance.now() < (this.stumm ?? 0)) { q.stopPropagation(); q.preventDefault(); } }, true);
  }
  get seiten() { return [...document.querySelectorAll('#freiter [data-s]')].map((b) => b.dataset.s); }
  beginne(e) {
    this.von = null; if (e.pointerType === 'mouse' || !e.isPrimary || e.clientX < RAND || e.clientX > innerWidth - RAND || e.target.closest('select,input,textarea')) return;
    this.von = { id: e.pointerId, x: e.clientX, y: e.clientY, um: performance.now(), art: null, heldzeile: !!e.target.closest('.heldenwahl') };
  }
  ziehe(e) {
    const v = this.von; if (!v || v.id !== e.pointerId) return; const dx = e.clientX - v.x; if (!v.art) { v.art = richtung(dx, e.clientY - v.y); if (v.art === 'hoch') { this.von = null; return; } if (v.art) try { $('finhalt').setPointerCapture(e.pointerId); } catch { /* nicht nötig */ } }
    if (v.art !== 'quer') return; const b = $('finhalt').querySelector(v.heldzeile ? '.heldenwahl' : '.blatt'); if (b) { b.style.transform = `translateX(${v.heldzeile ? dx * 0.4 : dx}px)`; b.style.opacity = 1 - Math.min(0.5, Math.abs(dx) / 500); }
    if (!v.heldzeile) this.zeigeZiel(ausgang(dx, 1e9));
  }
  ende(e) {
    const v = this.von; if (!v || v.id !== e.pointerId) return; const dx = e.clientX - v.x, n = v.art === 'quer' ? ausgang(dx, performance.now() - v.um) : 0; if (v.art === 'quer') this.stumm = performance.now() + 80; this.lasse(); if (!n) return;
    if (v.heldzeile) { this.f.wechsleHeld(); return; } this.blaettere(n);
  }
  /** Nach der letzten Seite geht es vorn weiter. */
  blaettere(n) { const l = this.seiten, i = l.indexOf(this.f.seite); this.f.zeige(l[(i + n + l.length) % l.length]); const b = $('finhalt').querySelector('.blatt'); b?.classList.add(n > 0 ? 'vonrechts' : 'vonlinks'); }
  zeigeZiel(n) { const l = this.seiten, i = l.indexOf(this.f.seite), ziel = n ? l[(i + n + l.length) % l.length] : null; for (const b of document.querySelectorAll('#freiter [data-s]')) b.classList.toggle('ziel', b.dataset.s === ziel); }
  lasse() { this.von = null; this.zeigeZiel(0); for (const b of $('finhalt').querySelectorAll('.blatt,.heldenwahl')) b.style.transform = b.style.opacity = ''; }
}
