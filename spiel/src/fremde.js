// Erinnerungssteine: Ein Held lernt Fähigkeiten von Helden, die gerade nicht mitspielen. Ohne Grafik.
export const EIGENE_ZAHL = 5, FREMD_MAX = 2;
export const REGEL = { sicher: 2, chance: 0.35, laden: { ab: 12, preis: 380, teurer: 1.6 }, rangAb: [12, 20] };
export const neueSteine = () => ({ n: 0, funde: 0, gekauft: 0, angebot: {} });

/** Wem eine Fähigkeit eigentlich gehört. */
export const lehrer = (daten, id) => Object.keys(daten.helden.helden).find((k) => daten.helden.helden[k].faehigkeiten.includes(id));
const genitiv = (n) => (/[sxz]$/.test(n) ? `${n}’` : `${n}s`);
/** Die Fähigkeit, wie der neue Träger sie wirkt. Im Text steht sein Name. */
export function fremdeFaehigkeit(held, id) {
  const d = held.spiel.daten, von = d.helden.helden[lehrer(d, id)].name, f = d.helden.faehigkeiten[id], n = held.daten.name;
  return { ...f, fremd: id, von, text: f.text.replaceAll(genitiv(von), genitiv(n)).replaceAll(von, n) };
}
/** Was in Frage kommt: nichts von Helden im Spiel, nie die stärkste, keine Verwandlung, nichts mit eigenem Vorrat (Kohlen, Töne, Tropfen, Marken), nichts fürs Reiten und nichts, was bei diesem Helden nicht wirkt. */
export function topf(held) {
  const s = held.spiel, d = s.daten.helden, da = new Set(s.helden.flatMap((h) => h.fremd));
  return Object.keys(d.helden).filter((k) => k !== held.id && !s.helden.some((h) => h.id === k)).flatMap((k) => d.helden[k].faehigkeiten.filter((id, i) => { const f = d.faehigkeiten[id]; return i !== 3 && f.art !== 'rausch' && !f.eigen && !f.hufe && f.effekt?.art !== 'anlauf' && !da.has(id) && !(f.effekt?.art === 'mehrschuss' && !held.daten.geschoss); }));
}
/** Drei Fähigkeiten von drei verschiedenen Helden. Sie bleiben, bis eine gewählt ist. */
export function angebot(held) {
  const s = held.spiel, a = held.gedenk.angebot, t = topf(held), alt = a[held.id]; if (alt?.length === 3 && alt.every((id) => t.includes(id))) return alt;
  const l = [], von = new Set(); for (let i = 0; i < 400 && l.length < 3; i++) { const id = t[Math.floor(s.zufall() * t.length) % t.length], k = lehrer(s.daten, id); if (!von.has(k)) { von.add(k); l.push(id); } } return a[held.id] = l;
}
/** @param statt Stelle der Fähigkeit, die weicht, wenn schon zwei da sind */
export function lerneFremd(held, id, statt = null) {
  const g = held.gedenk; if (!g.n) return { ok: false, grund: 'Dafür brauchst du einen Erinnerungsstein' }; if (!angebot(held).includes(id)) return { ok: false, grund: 'Diese Fähigkeit steht nicht zur Wahl' };
  if (held.fremd.length >= FREMD_MAX && !held.fremd[statt]) return { ok: false, grund: 'Wähle zuerst, welche Fähigkeit weicht' };
  const i = held.fremd.length < FREMD_MAX ? held.fremd.length : statt; held.fremd = held.fremd.map((k, q) => (q === i ? id : k)); if (i === held.fremd.length) held.fremd.push(id);
  held.abkling[EIGENE_ZAHL + i] = 0; g.n--; g.angebot = {}; held.rechne(); held.spiel.melde('buch', held); return { ok: true };
}
/** Der Rang steigt von selbst mit dem Helden. */
export const fremdRang = (held) => Math.min(3, 1 + REGEL.rangAb.filter((n) => held.stufe >= n).length + (held.fremdrang ?? 0));
export const steinpreis = (held) => Math.round(REGEL.laden.preis * REGEL.laden.teurer ** held.gedenk.gekauft);
export const imLaden = (spiel) => !!spiel.held && spiel.welle + 1 >= REGEL.laden.ab;
export function kaufeStein(held) {
  const s = held.spiel, p = steinpreis(held); if (!imLaden(s)) return { ok: false, grund: `Erst ab Welle ${REGEL.laden.ab}` }; if (s.gold < p) return { ok: false, grund: 'Dafür fehlt noch Gold' };
  s.gold -= p; held.gedenk.gekauft++; held.gedenk.n++; s.melde('kauf', { id: 'erinnerungsstein' }); return { ok: true };
}
/** Die ersten beiden großen Bosse lassen sicher einen Stein fallen, spätere manchmal. */
export function steinfund(spiel, g) {
  const h = spiel.held; if (!h || g.quelle !== 'boss') return; const k = h.gedenk; if (k.funde >= REGEL.sicher && spiel.zufall() >= REGEL.chance) return;
  k.funde++; k.n++; spiel.melde('erinnerung', { x: g.x, y: g.y });
}
