// Was die großen Bosse im Endlosspiel können. Jede Fähigkeit kündigt sich sichtbar an und hat eine Antwort des Spielers.
// Die Werte stehen in gegner.json unter `koennen`.
import { bossTakt, NEUE_BOSSE } from './gegnerkoennen.js';
import { heilanteil } from './kuenste8.js';

const weit = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export const KOENNEN = {
  ...NEUE_BOSSE,
  /** Brutmutter: setzt unterwegs kleine Spinnlinge ab, höchstens `hoechstens` im Ganzen. */
  brut(s, g, k) {
    if ((g.brut ?? 0) >= k.hoechstens) return false; g.brut = (g.brut ?? 0) + k.zahl;
    for (let i = 0; i < k.zahl; i++) { const n = s.erzeuge({ art: k.gegner, welle: g.welle, lp: g.maxLp * k.anteil }), a = i * 2.1; Object.assign(n, { x: g.x + Math.cos(a) * 0.15, y: g.y + Math.sin(a) * 0.15, kachel: g.kachel, zielKachel: g.zielKachel, etappe: g.etappe, spur: g.spur.map((p) => [...p]), rest: g.rest, gold: 0, eile: 1 + i * 0.12 }); }
    return { form: 'brut', ziele: [] };
  },
  /** Sturmherr: lähmt die stärksten Türme in seiner Nähe. */
  laehmung(s, g, k) {
    const z = s.tuerme.filter((t) => t.daten.typ && weit(t, g) <= k.radius && !(t.lahmBis > s.zeit)).sort((a, b) => b.stufe - a.stufe || b.summe - a.summe).slice(0, k.zahl); if (!z.length) return false;
    for (const t of z) { t.lahmBis = s.zeit + k.dauer; t.lahmDauer = k.dauer; } return { form: 'laehmung', ziele: z.map(({ x, y }) => ({ x, y })) };
  },
  /** Eisenkoloss: Bei zwei Dritteln und einem Drittel Leben schüttelt er alles ab und stürmt los. */
  raserei(s, g, k) {
    const stufe = g.lp <= g.maxLp / 3 ? 2 : g.lp <= g.maxLp * 2 / 3 ? 1 : 0; if (stufe <= (g.rasend ?? 0)) return false; g.rasend = stufe;
    for (const art of ['bremse', 'bruch', 'gift']) { g.nach[art] = null; s.klingeAb(g, art); } g.betaeubt = 0; g.bannRest = 0; g.haltBis = 0; g.traege = 0; g.sturmBis = s.zeit + k.dauer; g.sturm = k.tempo; return { form: 'raserei', ziele: [] };
  },
  /** Nebelkönigin: hüllt sich und ihre Begleiter ein und heilt sie etwas. Verhüllte sieht nur, wer enttarnt. */
  nebel(s, g, k) {
    const z = s.umkreis(g.x, g.y, k.radius), teil = heilanteil(s, z); for (const q of z) { q.nebelBis = s.zeit + k.dauer; s.heile(q, q.maxLp * (q === g ? k.heiltSich : k.heilt) * teil); }
    return { form: 'nebel', ziele: z.map(({ x, y }) => ({ x, y })) };
  },
};

/** Zählt die Uhr eines Bosses weiter und löst seine Fähigkeit aus. */
export function bossSchritt(s, g, dt) {
  const k = g.daten.koennen; if (!k || g.weg) return; bossTakt(s, g, dt); g.kraftUhr = (g.kraftUhr ?? k.alle * 0.6) - dt; if (g.kraftUhr > 0) return;
  if (g.stummBis > s.zeit || g.betaeubt > 0) { g.kraftUhr = 0.4; return; } // ein betäubter Boss kommt nicht dazu
  const r = KOENNEN[k.art](s, g, k); if (!r) { g.kraftUhr = 0.4; return; } g.kraftUhr = k.alle; s.melde('bosskraft', { ...r, g, x: g.x, y: g.y, r: k.radius ?? 1.6, name: k.name, farbe: k.farbe });
}
