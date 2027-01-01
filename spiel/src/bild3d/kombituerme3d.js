// Die zusammengesetzten Kombi-Türme. Jeder zeigt seine Teile: eines trägt den Turm, die anderen stehen verkleinert darum herum. So braucht keiner ein eigenes Modell.
import { wulst, teil, verbinde, verschatte, GOLD } from './baukasten.js';
import { ELEMENT } from '../farben.js';
import { vereinfache } from './buendel.js';

/** [tragender Turm, sein Meisterweg oder null, Türme darum herum]. Die Teile müssen zu `kombi` in tuerme.json passen, das prüft ein Test. */
export const KOMBIFORM = {
  sonnenspiegel: ['linse', null, ['spiegel']], sternenwerfer: ['himmel', null, ['pfeil']], kettentor: ['harpune', null, ['tor']], runenschrein: ['bann', null, ['banner']], schatzwache: ['posten', null, ['zoll']], stachelbeben: ['donner', 0, ['falle']], erdbrecher: ['kanone', 0, ['donner']],
  winterpest: ['frost', 0, ['gift']], drachenauge: ['baliste', null, ['wacht']], seelenlicht: ['seelenbrecher', null, ['linse']], natternnest: ['gift', 1, ['pfeil']], saeurebombarde: ['kanone', 1, ['saeure']], pfeilbastion: ['pfeil', 1, ['pfeil', 'pfeil', 'pfeil']], kanonenbatterie: ['kanone', 0, ['kanone', 'kanone']],
  elementarturm: ['frost', 1, ['blitz', 'gift']], kriegsmaschine: ['kanone', 1, ['harpune', 'falle']], sturmwarte: ['wacht', 0, ['pfeil', 'himmel']], lichtbogen: ['blitz', 0, ['linse', 'spiegel']], koenigsschrein: ['banner', 1, ['bann', 'zoll']], verderber: ['seelenbrecher', null, ['saeure', 'gift']], torfestung: ['tor', null, ['posten', 'harpune']],
  nordlicht: ['blitz', 1, ['frost', 'linse', 'spiegel']], weltenbrecher: ['baliste', null, ['kanone', 'himmel', 'donner']], koenigsfestung: ['pfeil', 0, ['wacht', 'baliste', 'banner']], seuchenherz: ['gift', 0, ['saeure', 'bann', 'seelenbrecher']], urgewalt: ['saeure', 1, ['frost', 'gift', 'blitz', 'donner']],
  weltenturm: ['banner', 0, ['pfeil', 'kanone', 'frost', 'blitz', 'linse']], kronenturm: ['himmel', null, ['pfeil', 'kanone', 'frost', 'gift', 'saeure', 'wacht', 'blitz', 'donner', 'banner']],
};

/** Ein Teil als kleines Standbild. Aus der groben Fassung, damit auch der größte Turm auf dem Handy leicht bleibt. */
function klein(modelle, art, gross) {
  const grob = modelle.grob; modelle.grob = true; try {
    const m = modelle.baueTurm(art, 2, null), l = [m.fest]; if (m.dreh) l.push(m.dreh.clone().translate(0, m.kopf, m.vorn ?? 0)); for (const w of m.werke) if (!w.amKopf) { const f = w.form.clone(); if (w.dreh) f.rotateX(w.dreh[0]).rotateY(w.dreh[1]).rotateZ(w.dreh[2]); l.push(f.translate(...w.ort)); }
    return vereinfache(verbinde(l.map((f) => Object.assign(f.index ? f.toNonIndexed() : f, { fertig: true })), 1).scale(gross, gross, gross), 0.022);
  } finally { modelle.grob = grob; }
}

/** Alle Formen eines Kombi-Turms, aufgebaut wie die aus `baueTurm`. */
export function kombiform(modelle, art, stufe, spez) {
  const [haupt, weg, neben] = KOMBIFORM[art], m = modelle.baueTurm(haupt, Math.max(5, stufe), weg, spez), n = neben.length, orte = n < 5 ? [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([x, z]) => [x * 0.33, z * 0.33]) : Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return [Math.sin(a) * 0.41, Math.cos(a) * 0.41]; });
  const gross = n < 5 ? 0.42 : n < 7 ? 0.34 : 0.28, wer = n === 1 ? [neben[0], neben[0]] : neben, teile = wer.map((k, i) => klein(modelle, k, gross).translate(orte[i][0], 0.16, orte[i][1]));
  const ring = (r, d, y, feld, farbe, hell) => teil(wulst(r, d, 6, 28), feld, farbe, [0, y, 0], { r: [Math.PI / 2, 0, 0], hell });
  const fuss = [ring(0.47, 0.022, 0.05, 'gold', GOLD, 1.1), ring(0.43, 0.018, 0.15, 'glatt', ELEMENT[art], 1.9)];
  const alle = [m.fest.index ? m.fest.toNonIndexed() : m.fest, ...teile.map((f) => (f.index ? f.toNonIndexed() : f)), verbinde(verschatte(fuss), 0.9)].map((f) => Object.assign(f, { fertig: true }));
  return { ...m, fest: verbinde(alle, 1) };
}
