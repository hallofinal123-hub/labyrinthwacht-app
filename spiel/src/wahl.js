// Fenster für Entscheidungen: Meisterweg, Heldenbau und das Turmbuch. Zeigt nur an, gerechnet wird in der Spiellogik.
import { bundwerte, bundprobe, inhalt, vorhanden } from './bund.js';
import { salvenzahl } from './zielkunst.js';
import { kontrolle, verbindung } from './turmstatus.js';
import { spezdaten, spezschaden, spezwerte } from './spezial.js';
import { zeichen } from './zeichen.js';
import { ROEM, fehltText, kombifehlt, teilnamen, kostenWort } from './ausbau.js';
import { RANG } from './heldenbau.js';
import { gabentext } from './heldengaben.js';
import { FREMD_MAX, angebot, fremdeFaehigkeit, fremdRang, lehrer, lerneFremd } from './fremde.js';
const $ = (id) => document.getElementById(id), STUFE = ROEM;
const komma = (n) => `${Math.round(n * 10) / 10}`.replace('.', ','), proz = (n) => `${Math.round(n * 100)} %`;

/** Setzt die Werte eines Rangs in einen Text ein: {schaden} oder {schutz%}. */
export const bautext = (b, text, rang = 0) => text.replace(/\{(\w+)(%?)\}/g, (_, k, p) => { const v = b.werte[k] ?? b[k], n = Array.isArray(v) ? v[rang] : v; return p ? proz(n) : komma(n); });
/** Kosten als Text mit Holzzeichen. */
export const preisText = (gold, holz) => `<span class="preis">${gold}${zeichen('muenze', '#f0c04a')}</span>${holz ? ` <span class="holz">${holz}${zeichen('holz', '#d99a55')}</span>` : ''}`;

/** Ein Edelstein als Bild, die Güte als Punkte darunter. Ohne Code ein leerer Platz. */
export const steinbild = (d, code) => { if (!code) return '<i class="stein leer"></i>'; const art = code.slice(0, -1), n = +code.at(-1); return `<i class="stein g${n}">${zeichen(art, d.edelsteine.arten[art].farbe)}<u>${'•'.repeat(n)}</u></i>`; };

/** Grundwerte eines Turms ohne Forschung und Auren, wie sie das Spiel aus tuerme.json bildet. */
export function turmwerte(daten, art, stufe, weg = null, spez = null, turm = null) {
  const t = daten.tuerme, sw = spez === null ? null : spezwerte(daten, art, spez, stufe), eigen = spezdaten({ ...t[art], ...(weg === null || !t.wege[art] ? {} : t.wege[art][weg].werte) }, sw), d = turm?.bund ? bundwerte(daten, turm, eigen) : eigen, s = { ...t.stufen, schaden: t.stufen.schaden.map((n) => n * spezschaden(daten, art, stufe)) }, w = {};
  if (d.aura) { w['Schaden der Nachbarn'] = `+${proz(d.aura.schaden[stufe])}`; w['Tempo der Nachbarn'] = `+${proz(d.aura.tempo[stufe])}`; }
  if (d.bann) w['Mehr Schaden im Umkreis'] = `+${proz(d.bann[stufe])}`; if (d.spiegelt) w['Stärke der Wiederholung'] = proz(d.spiegelt[stufe] + (sw?.plus ?? 0)); if (d.zoll) w['Mehr Gold je Gegner'] = `+${proz(d.zoll[stufe])}`; if (d.tor) w['Schickt zurück alle'] = `${komma(d.tor[stufe] * (sw?.lade ?? 1))} s`;
  if (d.typ) { w.Schaden = `${Math.round(d.schaden * s.schaden[stufe])}`; w['Angriffe je Sekunde'] = komma(d.takt); if (d.gift) w['Nachwirkung je Sekunde'] = `${Math.round(d.gift * s.schaden[stufe])}`; if (d.bossfaktor) w['Gegen Bosse'] = `${Math.round(d.schaden * s.schaden[stufe] * d.bossfaktor)}`; if (d.flugboss) w['Gegen den Lindwurm'] = `${komma(d.flugboss)}-fach`; if (d.seele) w['Vom vollen Leben eines Bosses'] = `${komma(d.seele[stufe] * 100, 2)} %`; if (d.siegel) w['Boss wird verwundbarer'] = `bis ${proz(d.siegel.max)}`; if (d.bruch) w.Rüstungsbruch = `${d.bruch[stufe]}`; if (d.zieht) w['Zieht zurück'] = `${komma(d.zieht[stufe])} Felder`; if (d.wachen) w['Hält auf'] = `${komma(d.wachen.dauer[stufe])} s`; }
  if (d.strahl) w['Höchste Ladung'] = `${komma(d.strahl.max)}-fach`; if (d.krit) w['Kritisch'] = `${proz(d.krit)}, ${komma(d.kritFaktor)}-fach`; if (d.flugbonus && d.typ) w['Gegen Flieger'] = `${komma(d.flugbonus)}-fach`;
  w.Reichweite = komma(d.reichweite + (d.boden || d.spiegelt ? 0 : s.reichweite[stufe])); if (d.typ) w.Ziele = d.flaeche || d.umkreis ? 'Gruppe' : d.stampft ? 'alle ringsum' : `${d.ziele ?? salvenzahl(d, stufe)}`; if (d.raketen) { w['Raketen je Salve'] = w.Ziele; delete w.Ziele; } if (d.buendelt) w['Bei weniger Zielen'] = 'alle Schüsse auf dieselben'; if (d.typ) { w['Trifft Flieger'] = d.nurluft ? 'nur Flieger' : d.luft ? 'ja' : 'nein'; w['Hält auf'] ??= kontrolle(d, stufe); } if (d.erbe) w['Von den anderen'] = [['bremse', 'bremst'], ['gift', 'vergiftet'], ['bruch', 'bricht Rüstung'], ['starr', 'hält kurz fest']].filter(([k]) => d.erbe[k]).map(([, n]) => n).join(', '); return w;
}

/** Was nach dem Verschmelzen bleibt, fehlt und zurückkommt. */
const bilanz = (v) => `<p>${v.bleibt.length ? `<b>Bleibt:</b> ${v.bleibt.join(', ')}. ` : ''}${v.neu.length ? `<b>Neu:</b> ${v.neu.join(', ')}. ` : ''}${v.weg.length ? `<b>Fällt weg:</b> ${v.weg.join(', ')}. ` : ''}${v.steine ? `${v.steine > 1 ? `Alle ${v.steine} Edelsteine kommen` : 'Der Edelstein kommt'} in den Vorrat, du kannst sie neu einsetzen. ` : 'Zwei Plätze für Edelsteine sind frei. '}${v.plus ? '<b>Verstärkungen mit + gehen verloren.</b> ' : ''}${v.hoch ? `<b>Stufe ${ROEM[v.hoch]} bleibt.</b> Die Spezialisierung wählst du neu, ohne Aufpreis. ` : ''}${v.zurueck ? `Für höhere Stufen der anderen Teile bekommst du ${v.zurueck} zurück.` : ''}</p>`;

/** Was auf dem Feld schon für diesen Kombi-Turm bereitsteht, höchstens ein Vorschlag. Wo die Teile stehen, ist egal. */
export function kombipaare(s, art) {
  const t = s.daten.tuerme, voll = t.stufen.vollAb, l = s.tuerme.filter((q) => q.stufe >= voll && t[art].kombi.includes(q.art)).map((a) => ({ a, k: s.kombis(a).find((q) => q.art === art) })).filter((q) => q.k).sort((x, y) => x.k.fehlt.length - y.k.fehlt.length);
  return l.slice(0, 1).map(({ a, k }) => ({ a, bereit: k.bereit, text: k.bereit ? `Alles da: ${[a, ...k.teile].map((q) => `${t[q.art].name} ${STUFE[q.stufe]}`).join(', ')}.` : k.sperre ?? `${t[a.art].name} ${STUFE[a.stufe]} steht bereit. ${kombifehlt(s.daten, k)}.` }));
}

/** Fertige Modellbilder, damit Blättern im Turmbuch nichts neu baut. */
const bilder = new Map();

export class Wahl {
  constructor(app, ui) { this.app = app; this.ui = ui; $('wzu').onclick = () => this.zurueck(); $('wahl').onclick = (e) => { if (e.target.id === 'wahl') this.zurueck(); }; }
  get offen() { return $('wahl').classList.contains('an'); }
  /** Schließt ohne Wahl und führt dorthin, woher man kam. `her` setzt, wer das Fenster geöffnet hat. */
  zurueck() { const h = this.her; this.schliesse(); h?.(); }
  schliesse() { $('wahl').classList.remove('an'); this.her = null; const d = this.danach; this.danach = null; d?.(); }
  oeffne(titel, text, art) { $('wt').textContent = titel; $('wp').textContent = text; $('wkarten').className = art; $('wahl').classList.add('an'); $('wahl').firstElementChild.scrollTop = 0; }
  /** Kleines Modellbild. Beide Seiten einer Wahl werden aus demselben Winkel gezeigt. */
  bild(canvas, art, stufe = 0, weg = null) {
    const k = `${art} ${stufe} ${weg} ${canvas.width} ${!!this.app.bild.r}`, da = bilder.get(k), lege = (q) => canvas.getContext('2d').drawImage(q, 0, 0); if (da) { lege(da); return; }
    const male = () => { if (!canvas.isConnected) return; this.app.bild.symbol(canvas, art, stufe, weg); if (bilder.size > 160) bilder.delete(bilder.keys().next().value); const q = document.createElement('canvas'); q.width = canvas.width; q.height = canvas.height; q.getContext('2d').drawImage(canvas, 0, 0); bilder.set(k, q); };
    if (this.app.maleNach) this.app.maleNach([male]); else male();
  }
  karte({ id, zeichen: z, farbe, name, rolle = '', html, knopf, zu, tue, modell }) {
    const k = document.createElement('div'); k.className = 'wkarte'; k.innerHTML = `<canvas width="220" height="220"></canvas><h2>${zeichen(z, farbe)}<span>${name}<small>${rolle}</small></span></h2><div>${html}</div><button id="${id}">${knopf}</button>`;
    const b = k.lastElementChild; b.disabled = !!zu; b.onclick = tue; $('wkarten').append(k); this.bild(k.firstElementChild, ...modell); return k;
  }

  /** Meisterweg wählen: zwei Modelle, Werte vorher und nachher, ein Satz, wann welcher Weg hilft. */
  meisterweg(t) {
    const { spiel: s, daten: d } = this.app, wege = s.wegwahl(t); if (!wege) return; const preis = s.ausbauPreis(t), holz = s.ausbauHolz(t), arm = s.gold < preis || s.holz < holz;
    this.oeffne(`${t.daten.name}: Meisterweg`, 'Die Wahl gilt für diesen Turm und lässt sich nicht mehr ändern.', 'zwei'); $('wkarten').replaceChildren();
    const alt = turmwerte(d, t.art, t.stufe); wege.forEach((w, i) => {
      const neu = turmwerte(d, t.art, t.stufe + 1, i), zeilen = [...new Set([...Object.keys(alt), ...Object.keys(neu)])].map((k) => `<li class="${alt[k] === neu[k] ? '' : 'neu'}">${k}<b>${alt[k] ?? '0'}${alt[k] === neu[k] ? '' : ` › ${neu[k]}`}</b></li>`).join('');
      this.karte({ id: `weg${i}`, zeichen: w.zeichen, farbe: w.farbe, name: w.name, modell: [t.art, 3, i], html: `<p>${w.text}</p><p class="rat">${w.rat}</p><ul>${zeilen}</ul>`, knopf: `${arm ? this.ui.fehlt(preis, holz) : 'Wählen'}<br>${preisText(preis, holz)}`, zu: arm, tue: () => { this.schliesse(); if (s.steht(t) && s.wegwahl(t)) this.ui.ausbauen(i); } });
    });
  }

  /** Die beiden Gebäude des Helden. Auswählen heißt nur, dass man sie danach aufs Feld setzen kann. */
  heldenbau() {
    const { spiel: s } = this.app, h = s.heldenbau, held = s.haupt; if (!held) return; const steht = h.turm;
    this.oeffne('Heldenbau', steht ? `${steht.daten.name}, Rang ${RANG[steht.stufe]}, steht auf dem Feld.` : held.daten.baufrage, 'zwei'); $('wkarten').replaceChildren(); for (const id of h.auswahl) this.baukarte(id);
    const b = document.createElement('button'); b.id = 'ahnenhalle'; b.className = 'breit'; b.innerHTML = `Ahnenhalle: Bauten anderer Helden<br><small>${this.ahnenstand()}</small>`; b.onclick = () => this.ahnen(); $('wkarten').append(b);
  }
  /** Wie viele Ahnenplätze es gibt und wann der nächste kommt. */
  ahnenstand() { const h = this.app.spiel.heldenbau, ab = h.regeln.ahnen.ab, n = h.ahnenplaetze; return `${n ? `${h.ahnen.length} von ${n} ${n > 1 ? 'Plätzen' : 'Platz'} belegt` : `Öffnet mit Rang ${RANG[ab[0]]} deines Heldenbaus`}${n && ab[n] ? `, der nächste kommt mit Rang ${RANG[ab[n]]}` : ''}`; }
  /** Ein Heldenbau mit Wirkung, eigener Kraft und allen Rängen. */
  baukarte(id) {
    const { spiel: s, daten: d } = this.app, h = s.heldenbau, b = h.alle[id], eigen = h.eigen(id), steht = h.mitArt(id)?.turm, rang = steht?.stufe ?? 0, p = h.preis(id, 0), grund = h.hindernis(id), arm = !grund && (s.gold < p.gold || s.holz < p.holz), r = h.regeln, ab = (i) => `Rang ${RANG[i]} (ab Welle ${h.stufen[i].welle})`;
    const wirkung = [0, 1].map((i) => `${gabentext(r, b, i, Math.max(rang, 4 + i * 2))}${rang < 4 + i * 2 ? ` <small>(ab Rang ${RANG[4 + i * 2]})</small>` : ''}`).join(' ');
    this.karte({ id: `hb-${id}`, zeichen: b.zeichen, farbe: b.farbe, name: b.name, rolle: b.rolle, modell: [id, rang], html: `<p>${bautext(b, b.text, rang)}</p><p class="gabe"><b>${b.gabe.name}:</b> ${wirkung}</p>${eigen ? `<p class="bund"><b>Mit ${d.helden.helden[b.held].name}:</b> ${bautext(b, b.bund, rang)}</p>` : ''}<p class="schwach"><b>Schwäche:</b> ${b.schwaeche}</p><details><summary>Alle neun Ränge</summary>${b.raenge.map((t, i) => `<p><b>${ab(i + 1)}:</b> ${t}</p>`).join('')}</details>`,
      knopf: `${steht ? 'Zeigen' : grund ?? (arm ? this.ui.fehlt(p.gold, p.holz) : 'Platz aussuchen')}${grund ? '' : `<br>${preisText(p.gold, p.holz)}`}`, zu: !steht && (grund || arm), tue: () => { this.schliesse(); this.ui.fenster.schliesse(); if (steht) { this.ui.abwahl(); this.ui.wahl = steht; } else this.ui.nimm(id); } });
  }
  /** Die Bauten der anderen Helden. Zeigt immer nur einen Helden, damit nicht alle Modelle auf einmal entstehen. */
  ahnen(wer = null) {
    const { spiel: s, daten: d } = this.app, h = s.heldenbau, alle = Object.entries(d.helden.helden).filter(([id]) => id !== s.haupt?.id), id = wer ?? h.ahnen[0]?.turm.daten.held ?? alle[0][0], da = new Set(h.ahnen.map((b) => b.turm.daten.held));
    this.oeffne('Ahnenhalle', `${this.ahnenstand()}. Von jedem Helden darf ein Bau stehen. Er bleibt einen Rang unter deinem eigenen und reagiert nicht auf die Fähigkeiten deines Helden.`, 'zwei');
    $('wkarten').innerHTML = `<label class="breit ahnenwahl">Held <select id="ahne">${alle.map(([k, v]) => `<option value="${k}"${k === id ? ' selected' : ''}>${da.has(k) ? '✓ ' : ''}${v.name}, ${v.klasse}</option>`).join('')}</select></label>`; $('ahne').onchange = (e) => this.ahnen(e.target.value);
    for (const k of Object.keys(h.alle)) if (h.alle[k].held === id) this.baukarte(k); const z = document.createElement('button'); z.className = 'breit'; z.textContent = 'Zu deinem eigenen Heldenbau'; z.onclick = () => this.heldenbau(); $('wkarten').append(z);
  }

  /** Weiterer Held: einer der übrigen. Ab dem dritten steht dabei, was noch fehlt, und der Weg zur Wechselstube. */
  zweiter() {
    const { spiel: s, daten: d } = this.app, r = s.heldenplatz, a = s.haupt; if (!a || !r) return; const grund = s.zweitHindernis, spaet = r !== d.helden.zweiter, stufe = Math.max(1, Math.min(a.regeln.stufeMax, r.hoechstStufe ?? 99, a.stufe - r.stufenWeniger)), kosten = { gold: r.gold, holz: r.holz, splitter: r.splitter ?? 0 };
    this.oeffne(r.name, `Er kämpft und zaubert von selbst, beginnt auf Stufe ${stufe} und hat eigene Ausrüstung. Lager, Runen und Splitter gehören allen zusammen. Tippe später auf sein Bild, um ihn zu lenken. ${spaet ? `Die Gegner werden dadurch nicht stärker.${s.welle + 1 < r.abWelle ? ` Frei ist der Platz in der Bauphase vor Welle ${r.abWelle}.` : ''}` : s.endlos.an ? 'Die Gegner werden dadurch im Endlosspiel nicht stärker.' : `Bis Welle ${s.letzte} haben alle Gegner dann ${Math.round(r.zaeher * 100)} % mehr Leben.`}`, 'zwei'); $('wkarten').replaceChildren();
    const fehlt = s.stube.fehlt(kosten); if (spaet && Object.keys(fehlt).length) { const p = document.createElement('div'); p.className = 'kurs breit'; p.innerHTML = `<b>${fehltText(fehlt)}</b><button>In der Wechselstube ergänzen</button>`; p.lastChild.onclick = () => this.ui.stube.zeige({ name: r.name, kosten }, () => this.zweiter()); $('wkarten').append(p); }
    for (const [id, h] of Object.entries(d.helden.helden)) if (!s.helden.some((q) => q.id === id)) this.karte({ id: `zh-${id}`, zeichen: d.helden.faehigkeiten[h.faehigkeiten[0]].zeichen, farbe: d.helden.faehigkeiten[h.faehigkeiten[0]].farbe, name: h.name, rolle: `${h.klasse}, ${h.geschoss ? 'Fernkampf' : 'Nahkampf'}`, modell: [`held-${id}`], html: `<p>${h.text}</p>`, knopf: `${grund ?? 'Beschwören'}<br>${preisText(r.gold, r.holz)}${r.splitter ? ` <span class="holz">${r.splitter}${zeichen('splitter', '#9ad8ff')}</span>` : ''}`, zu: grund, tue: () => { this.schliesse(); const e = s.rufe(id); if (!e.ok) this.ui.sage(e.grund); } });
  }

  /** Erinnerungsstein: eine von drei Fähigkeiten von Helden, die nicht mitspielen. Sind schon zwei da, weicht eine. */
  fremde(id = null) {
    const { spiel: s, daten: d } = this.app, h = s.held, f = this.ui.fenster; if (!h?.gedenk.n) return; const n = fremdRang(h);
    const ART = (q) => (q.art === 'aura' ? 'Aura, wirkt immer' : q.art === 'passiv' ? 'wirkt immer' : `${q.mana} Mana, alle ${q.abkling} s`), zeig = (q, rest) => { const von = lehrer(d, q); const w = fremdeFaehigkeit(h, q); this.karte({ zeichen: w.zeichen, farbe: w.farbe, name: w.name, rolle: `von ${w.von}, ${d.helden.helden[von].klasse}<br>${ART(w)}`, modell: [`held-${von}`], html: `<p>${f.text(w, n)}</p>`, ...rest }); }, fertig = () => { this.schliesse(); if (f.offen) f.male(); };
    const lerne = (q, statt) => { const r = lerneFremd(h, q, statt); fertig(); this.ui.sage(r.ok ? `${h.daten.name} kann jetzt: ${d.helden.faehigkeiten[q].name}` : r.grund); };
    if (id === null) { this.oeffne('Erinnerungsstein', `${h.daten.name} lernt eine davon. Die Auswahl bleibt, bis du dich entscheidest.`, 'drei'); $('wkarten').replaceChildren(); for (const q of angebot(h)) zeig(q, { id: `fr-${q}`, knopf: 'Lernen', tue: () => (h.fremd.length >= FREMD_MAX ? this.fremde(q) : lerne(q)) }); return; }
    this.oeffne('Welche weicht?', `${h.daten.name} behält höchstens zwei fremde Fähigkeiten. ${d.helden.faehigkeiten[id].name} ersetzt eine davon.`, 'zwei'); $('wkarten').replaceChildren(); h.fremd.forEach((q, i) => zeig(q, { id: `weg-${q}`, knopf: 'Diese ersetzen', tue: () => lerne(id, i) }));
  }

  /** Kombi-Turm: Mehrere voll ausgebaute Türme werden einer, egal wo sie stehen. Zeigt alle fertigen und die nächsten, den Rest hat das Buch. */
  kombi(t) {
    if (t.daten.kombi) { this.bund(t); return; }
    const { spiel: s, daten: d } = this.app, alle = s.kombis(t), fertig = alle.filter((k) => k.bereit).length, liste = alle.slice(0, Math.max(4, fertig)); if (!liste.length) return;
    this.oeffne(`${t.daten.name}: Kombi-Turm`, 'Die Teile dürfen überall stehen, jedes braucht Stufe VI. Der neue Turm steht hier, auf den anderen Feldern bleibt je eine Barrikade. Dein Weg bleibt also gleich.', liste.length > 1 ? 'zwei' : 'eins'); $('wkarten').replaceChildren();
    for (const k of liste) {
      const arm = s.gold < k.daten.kosten || s.holz < k.daten.holz, w = turmwerte(d, k.art, t.stufe), ort = (q) => { const weit = Math.max(Math.abs(q.kx - t.kx), Math.abs(q.ky - t.ky)); return `${d.tuerme[q.art].name} ${STUFE[q.stufe]}${weit > 1 ? `, ${weit} Felder weg` : ', daneben'}`; };
      this.karte({ id: `kombi-${k.art}`, zeichen: k.daten.zeichen ?? 'stern', farbe: '#ffd24a', name: k.daten.name, rolle: teilnamen(d, k.art), modell: [k.art, Math.max(5, t.stufe)], html: `<p>${k.daten.text}</p>${k.bereit ? `<p class="rat"><b>Wird verbraucht:</b> dieser Turm und ${k.teile.map(ort).join('; ')}.</p>${bilanz(verbindung([t, ...k.teile], k.daten))}` : `<p class="schwach">${k.sperre ?? `${kombifehlt(d, k)}.`}</p>`}<ul>${Object.entries(w).map(([n, v]) => `<li>${n}<b>${v}</b></li>`).join('')}</ul>`, knopf: `${k.bereit ? (arm ? this.ui.fehlt(k.daten.kosten, k.daten.holz) : 'Verschmelzen') : 'Noch nicht möglich'}<br>${preisText(k.daten.kosten, k.daten.holz)}`, zu: !k.bereit || arm, tue: () => { this.schliesse(); const r = s.verschmelze(t, k.art); this.ui.abwahl(); if (r.ok) { this.ui.wahl = r.turm; this.ui.sage(`${k.daten.name} steht`); } else this.ui.sage(r.grund); } });
    }
    const b = document.createElement('button'); b.id = 'kalle'; b.className = 'breit'; b.textContent = alle.length > liste.length ? `Alle ${alle.length} Verbindungen und Direktkauf im Kombi-Buch` : 'Direkt kaufen im Kombi-Buch'; b.onclick = () => this.buch(alle[0].art); $('wkarten').append(b);
  }

  /** Zwei Kombi-Türme werden ein stärkerer. Zeigt jeden möglichen Partner mit den Werten vorher und nachher. */
  bund(t) {
    const { spiel: s, daten: d } = this.app, liste = s.buende(t), stern = (n) => (n ? '★'.repeat(n) : 'ohne Stern'), werte = (q) => turmwerte(d, q.art, q.stufe, null, q.spez, q);
    this.oeffne(`${t.daten.name}: stärker machen`, liste.length ? `Zwei Kombi-Türme werden einer. Bei gleich vielen Sternen gibt es einen neuen Stern und ${Math.round(d.tuerme.stufen.bund.bonus * 100)} % mehr Schaden obendrauf. Der stärkere behält seine Art und übernimmt Gaben des anderen.` : 'Dafür brauchst du einen zweiten Kombi-Turm. Verbinde Türme auf Stufe VI oder kaufe einen fertigen.', liste.length > 1 ? 'zwei' : 'eins'); $('wkarten').replaceChildren();
    for (const [i, b] of liste.entries()) {
      const q = b.turm, p = bundprobe(s, t, b), alt = werte(b.fuehrt), neu = werte(p), arm = s.gold < b.daten.kosten || s.holz < b.daten.holz, weit = Math.max(Math.abs(q.kx - t.kx), Math.abs(q.ky - t.ky)), fort = [t, q].filter((x) => x !== b.fuehrt), steine = [t, q].reduce((n, x) => n + x.steine.filter(Boolean).length, 0), weg = verbindung([t, q], { ...p.daten, ...Object.fromEntries(Object.entries(p.daten.erbe ?? {}).filter(([, v]) => v)) }).weg, extra = (q.stufe > t.stufe ? t : t.stufe > q.stufe ? q : fort[0]).extra;
      this.karte({ id: `bund-${i}`, zeichen: 'stern', farbe: '#ffd24a', name: p.daten.name, rolle: b.neu ? `Neuer Stern: ${t.sterne ? `${stern(t.sterne)} und ${stern(q.sterne)}` : 'beide hatten noch keinen'}` : 'Mehr Kraft, kein neuer Stern', modell: [p.art, p.stufe], html: `<p class="rat"><b>Wird verbraucht:</b> dieser Turm und ${q.daten.name} ${STUFE[q.stufe]}${weit > 1 ? `, ${weit} Felder weg` : ', daneben'}.</p><p>Darin stecken: ${inhalt(p).map((k) => d.tuerme[k].name).join(', ')}.</p><ul>${Object.entries(neu).map(([n, v]) => `<li>${n}<b>${alt[n] === v ? v : `${alt[n] ?? 'neu'} › ${v}`}</b></li>`).join('')}</ul>${weg.length ? `<p><b>Fällt weg:</b> ${weg.join(', ')}.</p>` : ''}<p class="schwach">Der neue Turm steht hier, auf dem anderen Feld bleibt eine Barrikade.${steine ? ' Alle Edelsteine kommen in den Vorrat.' : ''}${extra ? ` Zurück bekommst du ${kostenWort(extra)}.` : ''}</p>`, knopf: `${arm ? this.ui.fehlt(b.daten.kosten, b.daten.holz) : 'Verbinden'}<br>${preisText(b.daten.kosten, b.daten.holz)}`, zu: arm, tue: () => { this.schliesse(); const r = s.binde(t, q); this.ui.abwahl(); if (r.ok) { this.ui.wahl = r.turm; this.ui.sage(`${r.turm.daten.name} steht`); } else this.ui.sage(r.grund); } });
    }
    const b = document.createElement('button'); b.id = 'kalle'; b.className = 'breit'; b.textContent = 'Kombi-Turm kaufen im Kombi-Buch'; b.onclick = () => this.buch(t.art); $('wkarten').append(b);
  }

  /** Edelsteine eines Turms: oben die Plätze, darunter der Vorrat. Ein Tipp setzt ein, ein Tipp auf den Platz nimmt heraus. */
  steine(t, platz = null) {
    const { spiel: s, daten: d } = this.app, e = s.steine, n = e.plaetze(t), ziel = platz ?? Math.max(0, Array.from({ length: n }, (_, i) => i).findIndex((i) => !t.steine[i])); const oben = $('wahl').classList.contains('an') ? $('wahl').firstElementChild.scrollTop : 0;
    this.oeffne(`${t.daten.name}: Edelsteine`, n < 2 ? 'Tippe auf einen Stein, um ihn einzusetzen. Den zweiten Platz gibt es ab Stufe V.' : 'Tippe auf einen Platz und dann auf einen Stein. Beides kostet nichts.', 'steine');
    const zeile = (c, knopf) => `<div class="eintrag">${steinbild(d, c)}<p><b style="color:${d.edelsteine.arten[c.slice(0, -1)].farbe}">${e.name(c)}</b>${knopf ? ` × ${e.vorrat[c]}` : ''}<br>${e.text(c)}</p>${knopf ?? ''}</div>`;
    $('wkarten').innerHTML = `<div class="faecher">${Array.from({ length: n }, (_, i) => `<button data-p="${i}" class="${i === ziel ? 'an' : ''}">${steinbild(d, t.steine[i])}<small>${t.steine[i] ? e.name(t.steine[i]) : `Platz ${i + 1} ist leer`}</small></button>`).join('')}</div>${t.steine[ziel] ? `<p>${e.text(t.steine[ziel])}</p><button data-raus="${ziel}">Herausnehmen</button>${e.veredelPreis(t.steine[ziel]) ? ` <button data-hoch="${ziel}" ${(this.app.spiel.held?.splitter ?? 0) >= e.veredelPreis(t.steine[ziel]) ? '' : 'disabled'}>Veredeln <span class="spl">${e.veredelPreis(t.steine[ziel])}${zeichen('splitter', '#9ad8ff')}</span></button>` : ''}` : ''}
      <h2>Vorrat</h2>${e.liste.map((c) => zeile(c, `<span class="taten">${e.passt(t, c.slice(0, -1)) ? `<button class="gruen" data-rein="${c}">Einsetzen</button>` : '<small>passt nicht</small>'}${e.vorrat[c] >= 3 && +c.at(-1) < 3 ? `<button data-eins="${c}">3 werden 1</button>` : ''}</span>`)).join('') || '<p>Noch kein Stein da. Jede geschaffte Welle bringt einen. Kaufen und herstellen kannst du sie im Heldenfenster unter „Steine“.</p>'}`;
    const tue = (r, text) => { if (r.ok) this.ui.sage(text(r)); else this.ui.sage(r.grund); this.steine(t); };
    for (const b of $('wkarten').querySelectorAll('button')) b.onclick = () => { const q = b.dataset; if (q.p) this.steine(t, +q.p); else if (q.raus) tue(e.nimm(t, +q.raus), (r) => `${e.name(r.code)} liegt im Vorrat`); else if (q.hoch) tue(e.veredle(null, t, +q.hoch), (r) => `Veredelt: ${e.name(r.code)}`); else if (q.rein) tue(e.setze(t, ziel, q.rein), () => `${e.name(q.rein)} eingesetzt`); else tue(e.verschmelze(q.eins), (r) => `Neu: ${e.name(r.code)}`); };
    $('wahl').firstElementChild.scrollTop = oben;
  }

  /** Die beiden Wege zum Kombi-Turm: aus Türmen auf dem Feld oder fertig gekauft. */
  paare(art) {
    const { spiel: s, daten: d } = this.app, t = d.tuerme; this.gezeigt = kombipaare(s, art); if (!s.held && !s.tuerme.length) return '';
    const preis = s.grundpreis(art), holz = s.bauHolz(art), voll = t[art].hoechstens && vorhanden(s, art) >= t[art].hoechstens, grund = !s.darfBauen(art) ? 'In diesem Auftrag nicht erlaubt' : voll ? `Mehr als ${t[art].hoechstens} davon geht nicht` : s.gold < preis || s.holz < holz ? this.ui.fehlt(preis, holz) : null;
    return `<div class="paar"><h2>Aus deinen Türmen</h2>${this.gezeigt.map((q, i) => `<div><p>${q.text}</p><button data-paar="${i}" class="${q.bereit ? 'gruen' : ''}">${q.bereit ? 'Verschmelzen' : 'Zeigen'}</button></div>`).join('') || `<p>Auf dem Feld: ${[...new Set(t[art].kombi)].map((k) => `${t[k].name} ${s.tuerme.filter((q) => q.art === k).length}`).join(', ')}. Jedes Teil braucht Stufe VI, wo es steht, ist egal.</p>`}<h2>Direkt kaufen</h2><div><p>Steht sofort fertig auf Stufe VI, ${Math.round((t.stufen.direkt - 1) * 100)} % teurer als selbst bauen.<br>${preisText(preis, holz)}</p><button id="kdirekt" class="${grund ? '' : 'gruen'}" ${grund ? 'disabled' : ''}>${grund ?? 'Platz aussuchen'}</button></div></div>`;
  }

  /** Turmbuch: eine Familie mit allen Formen. Kombi-Türme gibt es nur in einer. */
  buch(art = 'pfeil') {
    const { daten: d } = this.app, t = d.tuerme, wege = t.wege[art], kombi = t[art].kombi; this.oeffne('Turmbuch', 'Grundwerte ohne Forschung und Nachbarn. Das Spiel wartet.', 'buch');
    const reihe = (weg, von = weg === null ? 0 : 3) => [0, 1, 2].map((i) => i + von).map((st) => `<button data-st="${st}" data-weg="${weg ?? ''}"><canvas width="150" height="150"></canvas><b>${STUFE[st]}</b></button>`).join(''), reiter = (l) => `<nav>${l.map((k) => `<button data-art="${k}" class="${k === art ? 'an' : ''}">${t[k].name}</button>`).join('')}</nav>`;
    $('wkarten').innerHTML = `${reiter(this.ui.arten.filter((k) => k !== 'barrikade'))}<h2>${zeichen('stern', '#ffd24a')}Kombi-Türme</h2>${kombi ? [[2, 2], [3, 3], [4, 4], [5, 99]].map(([a, b]) => `<h3>Aus ${b > 9 ? `${a} und mehr` : a} Türmen</h3>${reiter(this.ui.kombi.filter((k) => t[k].kombi.length >= a && t[k].kombi.length <= b))}`).join('') : `<button id="kzeig">${this.ui.kombi.length} Kombi-Türme ansehen</button>`}${kombi ? `<h2 class="kombikopf">${zeichen(t[art].zeichen ?? 'stern', '#ffd24a')}${t[art].name}</h2><p class="kombitext">Besteht aus: ${teilnamen(d, art)}, alle auf Stufe VI. Verschmelzen kostet ${preisText(t[art].kosten, t[art].holz)}</p>${this.paare(art)}<section class="eins"><button data-st="5" data-weg=""><canvas width="220" height="220"></canvas><b>VI</b></button></section>` : `<section>${reihe(null)}</section>${wege ? [0, 1].map((w) => `<h2>${zeichen(wege[w].zeichen, wege[w].farbe)}${wege[w].name}</h2><section>${reihe(w)}</section>`).join('') : `<section class="mehr">${reihe(null, 3)}</section>`}`}<div id="wwerte"></div>${d.tuerme.spezial.bauwerke[art] ? `<h2>${zeichen('stern', '#8ff0ff')}Ab Stufe VII: eine von zwei Aufgaben</h2><p>${t.spezial.stufen.map((q, i) => `${ROEM[6 + i]} ab Welle ${q.ab}`).join(', ')}.</p>${t.spezial.bauwerke[art].wege.map((q) => `<div class="spezialbuch"><b>${zeichen(q.zeichen, '#8ff0ff')} ${q.name}</b><p>${q.rat} ${q.nachteil}</p><ul class="sstufen">${q.stufen.map((x, i) => `<li><b>${ROEM[6 + i]}</b> ${x.text}</li>`).join('')}</ul></div>`).join('')}` : ''}`;
    const zeige = (b) => { const st = +b.dataset.st, weg = b.dataset.weg === '' ? null : +b.dataset.weg, w = weg === null ? null : wege[weg]; for (const q of $('wkarten').querySelectorAll('section button')) q.classList.toggle('an', q === b); $('wwerte').innerHTML = `<b>${w?.name ?? t[art].name} ${STUFE[st]}</b><p>${w?.text ?? t[art].text}${w ? ` ${w.rat}` : ''}</p><ul>${Object.entries(turmwerte(d, art, st, weg)).map(([k, v]) => `<li>${k}<b>${v}</b></li>`).join('')}</ul>${st === 5 ? `<p class="rat"><b>Meisterkraft: ${d.edelsteine.meisterkraft[art].name}</b><br>${d.edelsteine.meisterkraft[art].text} Alle ${d.edelsteine.meisterkraft[art].alle} s.</p>` : ''}`; };
    if ($('kzeig')) $('kzeig').onclick = () => this.buch(this.ui.kombi[0]); if ($('kdirekt')) $('kdirekt').onclick = () => { this.schliesse(); this.ui.fenster.schliesse(); this.ui.abwahl(); this.ui.nimm(art); this.ui.sage(`${t[art].name}: Tippe auf das Feld, auf dem er stehen soll`, 4000); };
    for (const b of $('wkarten').querySelectorAll('[data-paar]')) b.onclick = () => { const q = this.gezeigt[+b.dataset.paar]; this.schliesse(); this.ui.fenster.schliesse(); this.ui.abwahl(); this.ui.wahl = q.a; this.app.bild.blickeAuf?.(q.a.x - 0.5, q.a.y - 0.5); if (q.bereit) this.kombi(q.a); else this.ui.sage(q.text); };
    for (const b of $('wkarten').querySelectorAll('nav button')) b.onclick = () => { this.buch(b.dataset.art); $('wkarten').querySelector('.kombikopf')?.scrollIntoView(); };
    for (const b of $('wkarten').querySelectorAll('section button')) { this.bild(b.firstElementChild, art, +b.dataset.st, b.dataset.weg === '' ? null : +b.dataset.weg); b.onclick = () => zeige(b); }
    zeige($('wkarten').querySelector('section button'));
  }

  /** Was bei den letzten drei Durchbrüchen beobachtet wurde. */
  durchbrueche() { const s = this.app.spiel; this.oeffne('Warum durchgebrochen?', 'Die letzten Durchbrüche, jüngster zuerst.', 'liste'); $('wkarten').innerHTML = s.lecks.map((l) => `<p><b>Welle ${l.welle}: ${l.name}</b><br>${l.saetze.join(' ')}</p>`).join(''); }
}
