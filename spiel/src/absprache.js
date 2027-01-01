// Absprache in einer Wacht mit drei oder vier Helden: Wer von selbst zaubert, heilt oder hält nicht dasselbe gleichzeitig. Ein eigener Befehl geht immer vor.
const HEILT = new Set(['chi', 'licht', 'wunder', 'flut']), HAELT = new Set(['wurzeln', 'schlaf', 'netz', 'zurueck', 'riss', 'landwind']);
/** So lange wartet der Nächste, in Sekunden. */
const PAUSE = { heilt: 0.8, haelt: 0.7 };
const sorte = (f) => (HEILT.has(f.art) || f.heilt ? 'heilt' : HAELT.has(f.art) ? 'haelt' : null);

/** Ist ein Boss auf dem Feld oder noch unterwegs? Dafür lässt sich die stärkste Fähigkeit aufsparen. */
export const bossDa = (s) => s.gegner.aktiv.some((g) => !g.weg && g.daten.leben) || s.plan.some((p) => s.daten.gegner[p.art].leben);
/** Hat ein anderer Held gerade dasselbe getan? Wer selbst in Not ist, heilt trotzdem. */
export function reserviert(h, i) {
  const s = h.spiel; if (s.helden.length < 3) return false; const k = sorte(h.faehigkeit(i)), r = k && s.absprache?.[k]; return !!r && r.bis > s.zeit && r.von !== h && !(k === 'heilt' && h.lp < h.maxLp * 0.35);
}
export function reserviere(h, i) { const s = h.spiel, k = sorte(h.faehigkeit(i)); if (k && s.helden.length > 2) (s.absprache ??= {})[k] = { von: h, bis: s.zeit + PAUSE[k] }; }
