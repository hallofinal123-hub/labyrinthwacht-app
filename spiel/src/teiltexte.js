// Texte und kleine Bilder zu Gegenständen: was ein Teil kann, woher es kommt und was sich beim Anlegen ändert.
import { zeichen } from './zeichen.js';
import { kraftText } from './kraefte.js';
import { lies } from './ausruestung.js';
import { wechsel } from './bewertung.js';

export const komma = (n, k = 1) => `${Math.round(n * 10 ** k) / 10 ** k}`.replace('.', ','), proz = (n) => `${Math.round(n * 100)} %`;
/** Kennwert, Text dazu. Zahlen kommen fertig gerundet hinein. */
const WERTE = [
  ['wucht', (v) => `+${proz(v)} Schaden`], ['tempo', (v) => `+${proz(v)} Angriffstempo`], ['grundzeit', (v) => `Grundzeit −${komma(v, 2)} s`], ['lauf', (v) => `+${komma(v)} Lauftempo`], ['ruestung', (v) => `+${komma(v)} Rüstung`], ['lp', (v) => `+${komma(v, 0)} Leben`], ['lpReg', (v) => `+${komma(v)} Leben je Sekunde`], ['mana', (v) => `+${komma(v, 0)} Mana`], ['manaReg', (v) => `+${komma(v)} Mana je Sekunde`],
  ['ausweichen', (v) => `${proz(v)} Ausweichen`], ['zauberkraft', (v) => `Fähigkeiten ${proz(v)} stärker`], ['eile', (v) => `Fähigkeiten ${proz(v)} schneller bereit`], ['dornen', (v) => `Wer den Helden schlägt, bekommt das ${komma(v)}-Fache zurück`], ['bauTempo', (v) => `Türme bis 3 Felder um den Helden ${proz(v)} schneller`], ['zinsen', (v) => `${proz(v)} Zinsen auf dein Gold je Welle, höchstens 60`],
  ['rudel', (v) => `Begleiter ${proz(v)} stärker`], ['standkraft', (v) => `Nach 2 s im Stand ${proz(v)} mehr Schaden`], ['panzerkraft', (v) => `Jeder Punkt Rüstung gibt ${komma(v * 100)} % mehr Schaden`], ['holzAlle', (v) => `Alle ${v} Wellen 1 Holz zusätzlich`], ['echo', (v) => `${proz(v)} Chance, dass eine Fähigkeit gleich noch einmal wirkt`], ['rettet', (v) => `Rettet die Stadt einmal je Spiel: bei höchstens ${v} Leben kommen ${v} dazu`],
  ['lernen', (v) => `Sammelt ${proz(v)} mehr Erfahrung`], ['standheilung', (v) => `Heilt nach 2 s im Stand ${komma(v)} Leben je Sekunde`], ['manaschild', (v) => `${proz(v)} des Schadens gehen auf das Mana statt auf das Leben`], ['turmKraft', (v) => `Türme bis 3 Felder um den Helden machen ${proz(v)} mehr Schaden`], ['turmKrit', (v) => `Türme bis 3 Felder um den Helden treffen mit ${proz(v)} Chance doppelt`],
  ['laufkraft', (v) => `Jeder Punkt Lauftempo gibt ${komma(v * 100, 0)} % mehr Schaden`], ['lauftempo', (v) => `Nach jedem Lauf 4 s lang ${proz(v)} mehr Angriffstempo`], ['manaTreffer', (v) => `Jeder Treffer gibt ${komma(v)} Mana`], ['finder', (v) => `Gegner lassen ${proz(v)} öfter etwas fallen`], ['geizkraft', (v) => `Je 40 Gold im Beutel 1 % mehr Schaden, höchstens ${proz(v)}`], ['trankkraft', (v) => `Nach jedem Trank 10 s lang ${proz(v)} mehr Schaden`],
  ['blutTempo', (v) => `Je weniger Leben, desto schneller: bis zu ${proz(v)} mehr Angriffstempo`], ['wanderheilung', (v) => `Heilt beim Laufen ${proz(v)} Leben je Sekunde`], ['rudelzeit', (v) => `Begleiter bleiben ${proz(v)} länger`], ['ohneAbkling', (v) => `${proz(v)} Chance, dass eine Fähigkeit sofort wieder bereit ist. Gilt nicht für die stärkste.`], ['freizauber', (v) => `Jede ${v === 3 ? 'dritte' : `${v}.`} Fähigkeit kostet kein Mana`], ['goldTod', (v) => `Jeder Gegner, den der Held selbst besiegt, bringt ${komma(v)} Gold mehr`],
  ['todeszeit', (v) => `Kehrt nach dem Fallen ${proz(v)} schneller zurück`], ['notschutz', (v) => `Unter 35 % Leben nur noch ${proz(1 - v)} vom Schaden`], ['kugelglueck', () => 'Verdoppelt die Chancen aller Kugeln'],
  ['einzeln', (v) => `Ist kein anderer Held in 5 Feldern: ${proz(v)} mehr Schaden`], ['gemeinschaft', (v) => `Steht der andere Held bis 4 Felder entfernt: ${proz(v)} mehr Schaden`], ['mauerkraft', (v) => `Je Turm oder Mauer bis 3 Felder ringsum ${proz(v)} mehr Schaden, höchstens 45 %`], ['steinkraft', (v) => `Je Edelstein in deinen Türmen ${proz(v)} mehr Schaden, höchstens 50 %`], ['splitterTod', (v) => `Wen der Held besiegt, der lässt zu ${proz(v)} einen Splitter fallen`], ['steinTod', (v) => `Wen der Held besiegt, der lässt zu ${proz(v)} einen Edelstein fallen`], ['trankteilt', () => 'Trinkt der Held, wirkt der Trank auch auf den anderen'], ['letzter', () => 'Übersteht einmal je Welle einen tödlichen Schlag und ist danach 2 s unverwundbar'], ['trankWelle', () => 'Jede geschaffte Welle füllt einen Trank nach'], ['kraftEile', (v) => `Fähigkeiten von Gegenständen ${proz(v)} schneller bereit`], ['kraftEcho', (v) => `${proz(v)} Chance, dass eine Fähigkeit eines Gegenstands doppelt wirkt`],
  ['fremdkraft', (v) => `Fremde Fähigkeiten ${proz(v)} stärker`], ['fremdeile', (v) => `Fremde Fähigkeiten ${proz(v)} schneller bereit`], ['fremdrang', () => 'Fremde Fähigkeiten einen Rang höher, höchstens III'], ['fremdnach', (v) => `Jede fremde Fähigkeit verkürzt die Wartezeit der eigenen um ${komma(v)} s`],
  ['sicht', () => 'Enttarnt Unsichtbare in der Nähe'], ['abwehr', (v) => `Wehrt alle ${v} s einen Schlag ab`], ['wiederkehr', (v) => `Belebt den Helden einmal nach ${komma(v.nach)} s wieder und zerfällt dann`], ['glut', (v) => `Verbrennt alle neben dem Helden: ${komma(v.schaden, 0)} Schaden je Sekunde`], ['spur', (v) => `Hinterlässt beim Laufen ${v.bremse ? `Eis: bremst um ${proz(1 - v.bremse)} und macht` : 'Feuer:'} ${komma(v.schaden, 0)} Schaden je Sekunde`],
];

/** Alle Werte und Wirkungen eines Teils als Zeilen. */
export function werteText(h, code) {
  const g = h.spiel.daten.gegenstaende, d = h.ding(code), q = lies(code), fern = !!h.daten.geschoss, t = WERTE.filter(([k]) => d[k]).map(([k, f]) => f(d[k])), weite = d[fern ? 'reichweite' : 'nahweite'];
  if (weite) t.push(`+${komma(weite, 2)} Felder Reichweite`); if (d.raub) t.push(`${proz(d.raub[fern ? 'fern' : 'nah'] ?? d.raub)} Lebensraub`); if (d.luft && !fern) t.push('Trifft auch Flieger'); const kurz = t.filter((x) => /^\+|^Grundzeit|^\d+ % (Ausw|Zins|Lebensr)/.test(x)), satz = t.filter((x) => !kurz.includes(x));
  const effekte = (d.effekte ?? []).map((k) => (typeof k === 'string' ? g.effekte[k] : k)).map((e) => (e.kraft > 1.01 ? `${e.text} <i>Davon ${proz(e.kraft - 1)} mehr.</i>` : e.kraft < 0.99 ? `${e.text} <i>Davon ${proz(e.kraft)}.</i>` : e.text));
  if (d.kraft) satz.unshift(`<span class="kraftzeile"><b>${d.kraft.name}</b> (alle ${d.kraft.abkling} s): ${kraftText(h, d.kraft)}</span>`);
  return [kurz.join(', '), ...satz, ...effekte, d.text, q.zusatz && `<span class="umg">Umgeschmiedet: ${g.zusaetze[q.zusatz].text}</span>`, q.runen.length && `<span class="umg">${q.runen.map((r) => g.runen[r].name).join(', ')}</span>`, q.fluch && '<span class="fluch">Verflucht: doppelte Werte, dafür nur halbes Leben.</span>'].filter(Boolean).join('<br>');
}

/** Set eines Teils: Name, wie viele getragen werden, welche Boni gelten. */
export function satzText(h, code) {
  const d = h.ding(code), s = d.satz && h.spiel.daten.gegenstaende.saetze[d.satz]; if (!s) return ''; const n = h.satz.zahl[d.satz] ?? 0;
  return `<br><small class="satz" style="--s:${s.farbe}"><b>Set ${s.name} ${n}/3</b>${Object.entries(s.boni).map(([ab, b]) => `<span class="${n >= +ab ? 'gilt' : ''}">${ab} Teile: ${b.text}</span>`).join('')}</small>`;
}

/** Woher man ein Teil bekommt. */
export function herkunft(h, id) {
  const g = h.spiel.daten.gegenstaende, d = h.dinge[id]; if (d.laden) return `im Laden für ${h.preis(id)} Gold`;
  if (d.meister === 'grund') { const n = [0, 1, 2, 3].find((k) => h.schmiedeteile(h.spiel.welle + k).includes(id)); return n ? `beim Händler ${n > 1 ? `in ${n} Wellen` : 'nächste Welle'} für ${h.preis(id)} Gold, sonst als Fund` : `beim Händler für ${h.preis(id)} Gold`; }
  if (d.meister) return d.meister === 'selten' ? 'aus der Schmiede, ab Welle 6 selten auch von Anführern und Bossen' : 'nur aus der Schmiede'; if (g.rezepte.some((r) => r.wird === id)) return Object.values(g.funde.poolsByRarity).some((l) => l.some((e) => e.itemId === id)) ? 'als Fund oder aus der Schmiede' : 'aus der Schmiede, Rezept in dieser Liste';
  return Object.entries(g.funde.poolsByRarity).some(([, l]) => l.some((e) => e.itemId === id)) ? `als Fund, Seltenheit ${g.seltenheit[d.seltenheit].name}` : 'nur aus der Schmiede';
}

/** Die geänderten Werte als Liste: Name, Unterschied als Text, gut oder schlecht. Das Wichtigste steht vorn. */
export function aenderungen({ vor, nach }) {
  const t = [], z = (name, d, text, ab = 0.004) => { if (Math.abs(d) > ab) t.push({ name, wert: `${d > 0 ? '+' : '−'}${text(Math.abs(d))}`, gut: d > 0 }); };
  z('Angriffskraft', nach.kraft / vor.kraft - 1, proz, 0.005); z('Leben', Math.round(nach.leben - vor.leben), String, 0.5); z('Rüstung', nach.ruestung - vor.ruestung, komma, 0.05); z('Fähigkeiten', nach.zauber - vor.zauber, proz); z('Abklingzeit', nach.eile - vor.eile, (n) => `${proz(n)} schneller`); z('Reichweite', nach.weite - vor.weite, (n) => komma(n, 2)); z('Lauftempo', nach.lauf - vor.lauf, komma, 0.04); z('Leben je Sekunde', nach.reg - vor.reg, komma, 0.05); z('Mana', Math.round(nach.mana - vor.mana), String, 0.5); z('Mana je Sekunde', nach.mreg - vor.mreg, komma, 0.05); z('Ausweichen', nach.aus - vor.aus, proz); z('Set-Boni', nach.saetze - vor.saetze, String);
  return t;
}
/** Dasselbe als Zeilen für ein Fenster. */
export const unterschied = (h, code, platz) => aenderungen(wechsel(h, code, platz)).map((q) => `<li class="${q.gut ? 'gut' : 'schlecht'}">${q.name}<b>${q.wert}</b></li>`).join('');

/** Bild eines Teils mit Rahmen in der Farbe der Seltenheit, Aufwertung, Runen, Fluch und Schloss. */
export function bild(h, code, extra = '') {
  const d = code && h.ding(code); if (!d) return `<span class="ding leer" ${extra}></span>`; const g = h.spiel.daten.gegenstaende, q = lies(code), frei = h.werk.freieSockel(code);
  return `<span class="ding${q.fluch ? ' verflucht' : ''}" style="--s:${g.seltenheit[d.seltenheit].farbe}" ${extra}>${zeichen(d.zeichen, d.farbe)}${d.farbe2 ? `<i class="zwei" style="--z:${d.farbe2}"></i>` : ''}${q.plus ? `<em>+${q.plus}</em>` : ''}${q.runen.length || frei > 0 ? `<u>${q.runen.map((r) => `<i style="background:${g.runen[r].farbe}"></i>`).join('')}${'<i></i>'.repeat(Math.max(0, frei))}</u>` : ''}${q.schloss ? `<s>${zeichen('schloss', '#fff')}</s>` : ''}</span>`;
}
export const nameVon = (h, code) => { const d = h.ding(code); return `<b style="color:${h.spiel.daten.gegenstaende.seltenheit[d.seltenheit].farbe}">${d.name}</b>`; };
