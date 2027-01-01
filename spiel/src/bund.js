// Kombi-Türme noch einmal verbinden: Aus zweien wird einer mit Stern, aus zwei solchen einer mit zwei Sternen und so weiter. Ohne Grafik.
import { AB } from './spezial.js';

/** Alle Kombi-Türme, die in diesem stecken, er selbst zuerst. */
export const inhalt = (t) => [t.art, ...(t.bund ?? [])];
/** Wie viele davon schon stehen, auch in anderen verbunden. Dafür gilt die Obergrenze. */
export const vorhanden = (s, art) => s.tuerme.reduce((n, t) => n + inhalt(t).filter((k) => k === art).length, 0);
const kraft = (daten, liste) => liste.reduce((n, k) => n + (daten.tuerme.stufen.bund.staerke[k] ?? 0), 0);
export const bonus = (daten, sterne) => 1 + daten.tuerme.stufen.bund.bonus * sterne;
/** Nur gleich viele Sterne geben einen neuen. Sonst wächst der größere um die Kraft des kleineren. */
export const sterneNach = (daten, a, b) => { const [x, y] = [a.sterne ?? 0, b.sterne ?? 0]; return Math.min(daten.tuerme.stufen.bund.sterne, x === y ? x + 1 : Math.max(x, y)); };

/** Hilfen stapeln sich: die stärkste ganz, jede weitere zu einem Drittel, zusammen höchstens das Doppelte. */
const stapel = (l, hoechstens = Infinity) => l[0].map((_, i) => { const v = l.map((q) => q[i]).sort((a, b) => b - a); return Math.min(hoechstens, v[0] * 2, v[0] + v.slice(1).reduce((n, x) => n + x / 3, 0)); });

/** Werte eines Turms, in dem andere stecken. `d` sind seine eigenen samt Spezialisierung. Die Kraft der anderen zählt als Schaden, ihre Gaben gehen über. */
export function bundwerte(daten, t, d) {
  if (!t.bund?.length) return d; const alle = inhalt(t), andere = t.bund.map((k) => daten.tuerme[k]), eigen = kraft(daten, [t.art]), f = (eigen ? kraft(daten, alle) / eigen : 1) * bonus(daten, t.sterne), n = { ...d, name: `${d.name} ${'★'.repeat(t.sterne)}`, reichweite: d.reichweite + daten.tuerme.stufen.bund.weite * t.sterne };
  if (d.schaden) n.schaden = d.schaden * f; if (d.gift) n.gift = d.gift * f;
  const hilfe = (k) => [d, ...andere].map((q) => q[k]).filter(Boolean);
  if (hilfe('aura').length) n.aura = { schaden: stapel(hilfe('aura').map((a) => a.schaden)), tempo: stapel(hilfe('aura').map((a) => a.tempo)) };
  if (hilfe('bann').length) n.bann = stapel(hilfe('bann'), 1); if (hilfe('zoll').length) n.zoll = stapel(hilfe('zoll'));
  if (hilfe('tor').length) n.tor = hilfe('tor')[0].map((_, i) => Math.min(...hilfe('tor').map((q) => q[i])));
  if (hilfe('sicht').length) n.sicht = true;
  if (d.typ) {
    if (!d.wachen && hilfe('luft').length) n.luft = true;
    if (!d.wachen && hilfe('wachen').length) { n.wachen = hilfe('wachen').reduce((a, b) => (b.zahl > a.zahl ? b : a)); n.mitwachen = true; } // er schießt selbst, die Wachen halten nur auf
    if (!d.strahl && !d.stampft && hilfe('bossfaktor').length) n.bossfaktor = Math.max(...hilfe('bossfaktor'));
    const bruch = andere.filter((q) => q.bruch), e = { bremse: !d.bremse && andere.some((q) => q.bremse), gift: !d.gift && andere.some((q) => q.gift || q.wolke), starr: !d.starr && !d.strahl && andere.some((q) => q.starr || q.stampft), bruch: !d.bruch && bruch.length ? stapel(bruch.map((q) => q.bruch)) : null };
    if (Object.values(e).some(Boolean)) n.erbe = e;
  }
  return n;
}
/** Was übernommene Gaben bei jedem Treffer tun. Schwächer als beim Turm, von dem sie stammen: Sie kommen obendrauf. */
export function erbwirkung(s, g, t, konto, mal) {
  const e = t.daten.erbe; if (e.bruch) s.brich(g, e.bruch[t.stufe], 4); if (e.bremse && !g.daten.immun) s.bremse(g, 0.7, 1.5); if (e.gift) s.vergifte(g, s.turmSchaden(t) * 0.1 * mal, 3, konto); if (e.starr && !g.daten.immun && s.zufall() < 0.06) s.betaeube(g, 0.5);
}

/** Wer von beiden führt: nie der mit Wachen, solange der andere schießt, denn Wachen erreichen keine Flieger. Sonst der stärkere. */
function fuehrung(s, t, q) { const w = (x) => kraft(s.daten, inhalt(x)) * bonus(s.daten, x.sterne ?? 0), schiesst = (x) => x.daten.typ && (!x.daten.wachen || x.daten.mitwachen); return schiesst(q) !== schiesst(t) && t.daten.typ && q.daten.typ ? (schiesst(q) ? q : t) : w(q) > w(t) ? q : t; }

/** Mit welchen Kombi-Türmen sich dieser verbinden lässt: gleich viele Sterne zuerst, dann der nächste. `fuehrt` bleibt in Art und Aussehen erhalten, siehe `fuehrung`. */
export function buende(s, t) {
  const r = s.daten.tuerme.stufen.bund; if (!t.daten.kombi || !s.steht(t)) return [];
  return s.tuerme.filter((q) => q !== t && q.daten.kombi).map((q) => { const sterne = sterneNach(s.daten, t, q), p = Math.max(1, sterne) - 1, fuehrt = fuehrung(s, t, q); return { turm: q, fuehrt, sterne, neu: sterne > Math.max(t.sterne ?? 0, q.sterne ?? 0), daten: { kosten: r.gold[p], holz: r.holz[p] }, bereit: true }; })
    .sort((a, b) => b.neu - a.neu || Math.hypot(a.turm.x - t.x, a.turm.y - t.y) - Math.hypot(b.turm.x - t.x, b.turm.y - t.y));
}
/** So sähe der neue Turm aus, ohne ihn zu bauen. */
export function bundprobe(s, t, b) {
  const a = b.fuehrt, c = a === t ? b.turm : t, n = { ...a, bund: [...(a.bund ?? []), ...inhalt(c)], sterne: b.sterne, stufe: Math.max(t.stufe, b.turm.stufe), plus: Math.max(t.plus, b.turm.plus) }; s.setzeSpez(n, n.stufe >= AB ? a.spez : null); return n;
}
/** Verbindet beide. Der neue Turm steht, wo `t` stand, auf dem anderen Feld bleibt eine Barrikade: Der Weg ändert sich nicht. */
export function binde(s, t, partner) {
  if (s.vorbei || !s.steht(t) || !s.steht(partner)) return { ok: false, grund: 'Der Turm steht nicht mehr' }; const b = buende(s, t).find((q) => q.turm === partner); if (!b) return { ok: false, grund: 'Dafür brauchst du zwei Kombi-Türme' };
  const { kosten, holz } = b.daten; if (s.gold < kosten) return { ok: false, grund: 'Dafür fehlt noch Gold' }; if (s.holz < holz) return { ok: false, grund: `Dafür brauchst du ${holz} Holz` };
  const p = bundprobe(s, t, b), hoch = partner.stufe > t.stufe ? partner : t.stufe > partner.stufe ? t : b.fuehrt, rest = hoch === t ? partner : t; s.gold -= kosten; s.holz -= holz;
  if (rest.extra) { const e = rest.extra; s.gold += e.gold; s.holz += e.holz; if (s.haupt) s.haupt.splitter += e.splitter; rest.bezahlt -= e.gold; rest.holz -= e.holz; }
  for (const q of [t, partner]) { s.steine.leere(q); s.tuerme.splice(s.tuerme.indexOf(q), 1); }
  const neu = s.stelleHin(p.art, t.kx, t.ky, { bund: p.bund, sterne: p.sterne, stufe: p.stufe, plus: p.plus, bezahlt: t.bezahlt + partner.bezahlt + kosten - 4, holz: t.holz + partner.holz + holz, ...(hoch.extra ? { extra: hoch.extra } : {}), ...(b.fuehrt.umgelernt ? { umgelernt: b.fuehrt.umgelernt } : {}), ziel: t.ziel, neu: false, summe: t.summe + partner.summe, wellen: Math.max(t.wellen ?? 0, partner.wellen ?? 0) });
  s.setzeSpez(neu, p.spez); s.stelleHin('barrikade', partner.kx, partner.ky, { bezahlt: 4, neu: false }); s.melde('verschmolzen', neu); return { ok: true, turm: neu };
}
/** Was ein gespeicherter Turm enthielt. Unbekanntes fällt weg. */
export const ladeBund = (daten, t) => { const l = (Array.isArray(t.bund) ? t.bund : []).filter((k) => daten.tuerme[k]?.kombi).slice(0, 200); return l.length && daten.tuerme[t.art]?.kombi ? { bund: l, sterne: Math.max(1, Math.min(daten.tuerme.stufen.bund.sterne, Math.floor(t.sterne) || 1)) } : {}; };
