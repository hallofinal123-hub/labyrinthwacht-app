// Ausrüstung: Plätze, Kennungen veredelter Teile und die daraus berechneten Werte. Ohne Grafik.
//
// Ein Teil in Tasche oder Lager ist eine Kennung. Unveredelt ist das die Kennung aus dem Katalog, danach folgen Zusätze:
//   +3     drei Aufwertungen        ~kraft  eingesetzte Rune      @glueck  umgeschmiedete Eigenschaft
//   ^      verflucht                !       vor Verkauf geschützt
// Zwei gemischte Kugeln stehen mit & zusammen. So bleiben Spielstände einfache Texte.

/** Zerlegt eine Kennung in ihre Bestandteile. */
export function lies(code) {
  const m = /^([^+~@^!]+)(?:\+(\d))?((?:~[a-z]+)*)(?:@([a-z]+))?(\^)?(!)?$/.exec(code); if (!m) return { basis: code, mix: null, plus: 0, runen: [], zusatz: null, fluch: false, schloss: false };
  return { basis: m[1], mix: m[1].includes('&') ? m[1].split('&') : null, plus: +(m[2] ?? 0), runen: m[3] ? m[3].slice(1).split('~') : [], zusatz: m[4] ?? null, fluch: !!m[5], schloss: !!m[6] };
}
export const schreibe = ({ basis, plus = 0, runen = [], zusatz = null, fluch = false, schloss = false }) => `${basis}${plus ? `+${plus}` : ''}${runen.map((r) => `~${r}`).join('')}${zusatz ? `@${zusatz}` : ''}${fluch ? '^' : ''}${schloss ? '!' : ''}`;
export const aendere = (code, neu) => schreibe({ ...lies(code), ...neu });

/** Werte, die beim Aufwerten, Mischen und Verfluchen mitwachsen. */
const WAECHST = ['schaden', 'wucht', 'tempo', 'lp', 'lpReg', 'ruestung', 'ausweichen', 'reichweite', 'nahweite', 'zauberkraft', 'eile', 'dornen', 'bauTempo', 'zinsen', 'rudel', 'standkraft', 'panzerkraft', 'lauf', 'mana', 'manaReg', 'lernen', 'standheilung', 'manaschild', 'turmKraft', 'turmKrit', 'laufkraft', 'lauftempo', 'manaTreffer', 'finder', 'geizkraft', 'trankkraft', 'blutTempo', 'wanderheilung', 'rudelzeit', 'ohneAbkling', 'einzeln', 'gemeinschaft', 'mauerkraft', 'steinkraft', 'splitterTod', 'steinTod'];
const EFFEKT = ['schaden', 'jeSekunde', 'wert', 'anteil', 'gold'];
const runde = (n) => (Math.abs(n) >= 10 ? Math.round(n) : Math.round(n * 1000) / 1000);
const mal = (v, f) => (typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, n]) => [k, runde(n * f)])) : runde(v * f));

function skaliere(d, f, alle) {
  if (f === 1) return d; const n = { ...d };
  for (const k of WAECHST) if (n[k]) n[k] = mal(n[k], f); if (n.raub) n.raub = mal(n.raub, f); if (n.glut) n.glut = { ...n.glut, schaden: runde(n.glut.schaden * f) }; if (n.spur) n.spur = { ...n.spur, schaden: runde(n.spur.schaden * f) };
  if (n.kraft?.schaden) n.kraft = { ...n.kraft, schaden: runde(n.kraft.schaden * f), jeStufe: runde((n.kraft.jeStufe ?? 0) * f) };
  n.effekte = (d.effekte ?? []).map((k) => {
    const e = typeof k === 'string' ? { ...alle[k], schluessel: k } : { ...k }; let stark = false; for (const w of EFFEKT) if (e[w]) { e[w] = runde(e[w] * f); stark = true; }
    if (!stark && e.chance) { e.chance = Math.min(0.9, runde(e.chance * f)); stark = true; } if (stark) { e.kraft = (e.kraft ?? 1) * f; } return e;
  }); return n;
}
const addiere = (d, werte) => { const n = { ...d }; for (const [k, v] of Object.entries(werte)) n[k] = k === 'effekte' ? [...(n.effekte ?? []), ...v] : (n[k] ?? 0) + v; return n; };

const lager = new WeakMap();
/** Die fertigen Werte eines Teils. `dinge` sind die Grundteile, `g` die Daten aus gegenstaende.json. */
export function werteVon(code, dinge, g) {
  if (!code) return null; if (dinge[code]) return dinge[code]; if (!lager.has(dinge)) lager.set(dinge, new Map()); const l = lager.get(dinge); if (l.has(code)) return l.get(code);
  const q = lies(code), s = g.schmiede; let d;
  if (q.mix) { const [a, b] = q.mix.map((k) => dinge[k]); if (!a || !b) return null; const [x, y] = [a, b].map((t) => skaliere(t, s.mischAnteil, g.effekte)); d = { ...x, name: `${a.name} und ${a.name.startsWith('Kugel') ? b.name.replace(/^Kugel /, '') : b.name}`, farbe: a.farbe, farbe2: b.farbe, platz: 'kugel', luft: a.luft || b.luft, kraft: x.kraft ?? y.kraft, rang: Math.max(a.rang ?? 0, b.rang ?? 0), gemischt: true, laden: false, preis: Math.round((a.preis + b.preis) * 0.8), effekte: [...x.effekte, ...y.effekte], satz: a.satz ?? b.satz, seltenheit: g.seltenheit[a.seltenheit].rang >= g.seltenheit[b.seltenheit].rang ? a.seltenheit : b.seltenheit }; for (const k of WAECHST) if (y[k]) d[k] = (x[k] ?? 0) + y[k]; }
  else d = dinge[q.basis]; if (!d) return null;
  const grund = d; d = skaliere(d, (1 + q.plus * s.jeStufe) * (q.fluch ? s.fluch.faktor : 1), g.effekte);
  for (const r of q.runen) if (g.runen[r]) d = addiere(d, g.runen[r].werte); if (q.zusatz && g.zusaetze[q.zusatz]) d = addiere(d, g.zusaetze[q.zusatz].werte);
  d = { ...d, name: `${grund.name}${q.plus ? ` +${q.plus}` : ''}`, fluch: q.fluch, preis: Math.round(grund.preis * (1 + q.plus * 0.12) + q.runen.length * 25), veredelt: q }; l.set(code, d); return d;
}

/** Passt ein Teil auf diesen Platz? Was keinen Platz nennt (Folianten), bleibt im Lager. */
export const passt = (d, platz) => !!d && !d.lesbar && d.platz === platz;
export const sockelZahl = (d, g) => (d?.lesbar || !d?.platz ? 0 : g.schmiede.sockel[d.seltenheit] ?? 0);

/** Zählt die angelegten Teile je Set und liefert die geltenden Boni. */
export function saetze(teile, g) {
  const zahl = {}; for (const id of new Set(teile.map((d) => d.satz && `${d.satz}|${d.name.replace(/ \+\d$/, '')}`).filter(Boolean))) { const k = id.split('|')[0]; zahl[k] = (zahl[k] ?? 0) + 1; }
  const boni = {}; for (const [k, n] of Object.entries(zahl)) for (const [ab, b] of Object.entries(g.saetze[k].boni)) if (n >= +ab) for (const [w, v] of Object.entries(b.werte)) boni[w] = (boni[w] ?? 0) + v;
  return { zahl, boni };
}
