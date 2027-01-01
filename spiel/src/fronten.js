// Angriffsplan für „Wechselnde Fronten“: welche Gruppe wann durch welches Tor zu welchem Ziel läuft. Ohne Grafik.
// Der Plan hängt nur an Startwert, Karte und Wellennummer. Er zieht nie aus dem Zufall des Spiels und sieht nie auf die Verteidigung.
// Vorschau und Spiel lesen beide `gruppen(n)`. Die Gegner einer Welle werden auf Gruppen verteilt, nie vervielfacht.
import { feldFuer } from './frontfeld.js';
import { nenne } from './regeln.js';

import { PLANVERSION } from './stand.js';
export { PLANVERSION };
const wuerfel = (saat) => { let z = saat >>> 0; return () => { z = (z + 0x6d2b79f5) >>> 0; let t = Math.imul(z ^ (z >>> 15), z | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const neueFrontsaat = () => 1 + Math.floor(Math.random() * 999999);

export const MUSTER = {
  offen: { name: 'Offene Tore', satz: 'Ein Tor bleibt ab seiner Welle offen. Die Welle verteilt sich gleichmäßig auf alle offenen Tore.' },
  einzel: { name: 'Einzelfront', satz: 'Alle kommen durch ein Tor.' },
  staffel: { name: 'Staffel', satz: 'Die Langsamen gehen vor, die Schnellen holen sie am Treffpunkt ein.' },
  flankenwechsel: { name: 'Flankenwechsel', satz: 'Erst ein Tor, dann wechselt der Angriff auf ein anderes.' },
  geteilt: { name: 'Geteilter Ansturm', satz: 'Ein Tor, zwei verschiedene Wege.' },
  zange: { name: 'Zange', satz: 'Zwei Tore zugleich.' },
  dreifach: { name: 'Dreifacher Ansturm', satz: 'Drei Tore in einer Welle. Danach wird es ruhiger.' },
  belagerung: { name: 'Belagerung', satz: 'Der Boss bleibt auf seinem Weg, Begleiter kommen durchs Nebentor.' },
  atempause: { name: 'Atempause', satz: 'Nur ein Tor, Zeit zum Umbauen.' },
};
/** Grenzen, die jeder Plan einhalten muss, in Spielsekunden. */
export const FAIR = { ankunft: 12, reaktion: 4, zugleich: 8 };
const istBoss = (d, l) => l.some((e) => d.gegner[e.art].leben);

/** Alle Gegner einer Welle in der Reihenfolge ihres Erscheinens, Zeiten ab Wellenbeginn. Genau diese Liste baut auch das klassische Spiel. */
export function wellenliste(s, n, gewagt = s.endlos.gewagt) {
  const zug = s.endlos.zug(n, gewagt); if (!zug) return null; const boss = s.endlos.istBoss(zug), gesetz = s.endlos.gesetz(n, gewagt), ab = s.daten.wellen.anfuehrer.ab, l = [];
  zug.forEach((g, i) => { for (let k = 0; k < g.anzahl; k++) l.push({ art: g.art, um: (g.ab ?? 0) + k * g.abstand, quelle: g.beute, zaeh: g.zaeh ?? 1, elite: !boss && !i && k < (gesetz?.anfuehrer ?? 1) && n >= ab, route: g.route, eigen: g.route ? i : undefined }); }); return l;
}

export class Fronten {
  constructor(spiel, saat = 1) { this.spiel = spiel; this.karte = spiel.daten.karte; this.regeln = this.karte.front; this.saat = saat; this.uebung = null; this.laufend = []; this.stufe = 0; this.wechsel = -1; this.durch = []; this.vorfall = null; this.leere(); }
  leere() { this.plaene = []; this.fertig = new Map(); this.grund ??= feldFuer(this.karte); }
  get feld() { return this.spiel.feld; }
  /** Fester Übungsplan statt der regulären Wellen, siehe auftrag.js. */
  stelleUebung(wellen) { this.uebung = wellen; this.leere(); this.richteWege(); }
  /** „Neuer Plan“ und Laden setzen den Startwert, danach gilt eine andere Folge. */
  setzeSaat(saat) { this.saat = Math.max(1, Math.floor(saat) || 1); this.leere(); }

  // ---------- Der Plan ----------
  /** So viele Tore sind bis zur Welle n im Spiel. Neue Tore stehen damit zwei Wellen vorher in der Vorschau. */
  freieTore(n) { return this.regeln.tore.filter(([ab]) => n >= ab).at(-1)[1]; }
  /** Reihenfolge, in der die Tore dieser Partie aufgehen. */
  get torfolge() { if (this.regeln.fest) return this.feld.tore.map((t) => t.id); if (!this.plaene.folge) { const z = wuerfel(Math.imul(this.saat, 48271) ^ 0x51ab), l = this.feld.tore.map((t) => t.id), erst = l.filter((id) => (this.regeln.anfang ?? l).includes(id)), rest = l.filter((id) => !erst.includes(id)), a = []; for (const q of [erst, rest]) while (q.length) a.push(q.splice(Math.floor(z() * q.length), 1)[0]); const ziele = [...new Set(this.feld.routen.filter((r) => r.tor.id === a[0]).map((r) => r.ziel.id))]; this.plaene.erstziel = ziele[Math.floor(z() * ziele.length)]; this.plaene.folge = a; } return this.plaene.folge; }
  /** Ab `zielAb` ist auch das zweite Ziel bedroht. Vorher laufen alle zum selben. */
  freiesZiel(n, id) { return n >= (this.regeln.zielAb ?? 1) || (this.torfolge && this.plaene.erstziel === id); }
  /** Muster der Welle n: { muster, teile: [{ route, ab, was }] }. `was` sagt, welche Gegner dazugehören. */
  plan(n) { for (let i = this.plaene.length || 1; i <= n; i++) this.plaene[i] = this.entwirf(i); return this.plaene[n]; }
  entwirf(n) {
    if (this.regeln.fest && !this.uebung) return this.offen(n);
    const liste = wellenliste(this.spiel, n, false); if (!liste) return { muster: 'einzel', teile: [{ route: this.feld.routen[0].id, ab: 0, was: 'alle' }] };
    if (this.uebung) return { muster: this.uebung[n - 1].muster, teile: this.uebung[n - 1].gruppen.map((g, i) => ({ route: g.route, ab: g.ab ?? 0, was: i })) };
    for (let versuch = 0; versuch < 14; versuch++) { const p = this.wirf(n, liste, wuerfel(Math.imul(this.saat, 7919) ^ Math.imul(n, 104729) ^ Math.imul(versuch, 1299709) ^ PLANVERSION)); if (p && !this.unfair(n, p, liste)) return p; }
    return this.ersatz(n, liste);
  }
  /** Grenzlande: kein Würfeln. Alle offenen Tore teilen sich die Welle, die Zeiten bleiben die der ganzen Welle. Wer zuerst läuft, wechselt mit der Welle.
   *  Auf den Wolkenstegen kommen Flieger alle über dieselbe Seite und beginnen am Sonderfeld, siehe grenzland.js. */
  offen(n) {
    const da = this.torfolge.slice(0, this.freieTore(n)), k = da.length, wind = this.karte.sonder?.art === 'wind' ? (n % 2 ? 'A' : 'B') : null;
    return { muster: 'offen', teile: [...da.map((id, i) => ({ route: this.feld.routen.find((r) => r.tor.id === id).id, was: `rest${(i + n - 1) % k}/${k}${wind ? 'b' : ''}` })), ...(wind ? [{ route: this.feld.routen[wind === 'A' ? 0 : 1].id, was: 'luft', luft: wind }] : [])] };
  }
  /** Fester Ersatzplan: eine Front auf der Route, die am längsten Zeit lässt. */
  ersatz(n) { const da = this.torfolge.slice(0, this.freieTore(n)), r = this.feld.routen.filter((q) => da.includes(q.tor.id) && this.freiesZiel(n, q.ziel.id)).sort((a, b) => this.laenge(b) - this.laenge(a) || a.nr - b.nr)[0]; return { muster: 'einzel', ersatz: true, teile: [{ route: r.id, ab: 0, was: 'alle' }] }; }
  laenge(r) { return this.grund.routenlaenge(this.grund.routen[r.nr]); }
  wirf(n, liste, z) {
    const { regeln: R, spiel: s } = this, da = this.torfolge.slice(0, this.freieTore(n)), vor = this.plaene[n - 1], routen = this.feld.routen.filter((r) => da.includes(r.tor.id) && this.freiesZiel(n, r.ziel.id)), nimm = (l) => l[Math.floor(z() * l.length)], boss = istBoss(s.daten, liste), eins = (r, m = 'einzel') => ({ muster: m, teile: [{ route: r.id, ab: 0, was: 'alle' }] });
    const neu = this.freieTore(n) > this.freieTore(n - 1 || 1) && n > 1 ? da.at(-1) : null, letztes = vor?.teile[0].route, frisch = (l) => l.filter((r) => r.id !== letztes), a = neu ? nimm(routen.filter((r) => r.tor.id === neu)) : nimm(frisch(routen).length && z() < 0.75 ? frisch(routen) : routen);
    if (n < R.zweiAb || liste.length < 4) return eins(a); if (vor?.teile.length > 2 || (R.pause && n < R.pauseBis && vor?.teile.length > 1 && z() < R.pause)) return eins(a, 'atempause');
    const anderes = routen.filter((r) => r.tor.id !== a.tor.id), fremd = anderes.filter((r) => r.ziel.id !== a.ziel.id);
    if (boss) { const b = nimm(anderes); return { muster: 'belagerung', teile: [{ route: a.id, ab: 0, was: 'boss' }, { route: b.id, ab: 4 + Math.floor(z() * 5), was: 'begleiter' }] }; }
    if (R.dreiAb && n >= R.dreiAb && liste.length > 8 && da.length > 2 && z() < 0.45) { const b = nimm(fremd.length ? fremd : anderes), c = nimm(anderes.filter((r) => r.tor.id !== b.tor.id)); if (c) return { muster: 'dreifach', teile: [{ route: a.id, ab: 0, was: 'drittel0' }, { route: b.id, ab: 5, was: 'drittel1' }, { route: c.id, ab: 10, was: 'drittel2' }] }; }
    const m = nimm(R.muster), doppel = routen.filter((r) => r.tor.id === a.tor.id && r.id !== a.id), b = nimm(fremd.length && z() < 0.7 ? fremd : anderes); if (!b) return null;
    if (m === 'geteilt') return doppel.length ? { muster: m, teile: [{ route: a.id, ab: 0, was: 'langsam' }, { route: nimm(doppel).id, ab: 2, was: 'schnell' }] } : null;
    if (m === 'zange') return { muster: m, teile: [{ route: a.id, ab: 0, was: 'langsam' }, { route: b.id, ab: Math.floor(z() * 3) * 2, was: 'schnell' }] };
    if (m === 'flankenwechsel') return { muster: m, teile: [{ route: a.id, ab: 0, was: 'vorn' }, { route: b.id, ab: this.dauer(liste, 'vorn') + 5 + Math.floor(z() * 4), was: 'hinten' }] };
    if (m === 'staffel') { // Die Schnellen starten so, dass sie zugleich am Treffpunkt sind. Gerechnet wird mit den echten Wegen ohne Bauten. Nach einem Umbau darf sich das verschieben.
      const [la, lb] = this.treffpunkt(a, b), t = (was) => { const l = this.teile(liste, was); return l.length ? s.daten.gegner[l[0].art].tempo : 1; }, ab = Math.round(la / t('langsam') - lb / t('schnell')); return ab >= 4 && ab <= 30 ? { muster: m, teile: [{ route: a.id, ab: 0, was: 'langsam' }, { route: b.id, ab, was: 'schnell' }] } : null;
    }
    return null;
  }
  /** Weglängen zweier Routen bis zum ersten gemeinsamen Feld, sonst bis zum Ziel. */
  treffpunkt(a, b) {
    const f = this.grund, lauf = (r) => { const w = f.routenweg(f.routen[r.nr]); let l = 0; return w.map((p, i) => [String(p), l += i ? Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0]); }, A = lauf(a), B = new Map(lauf(b).reverse()), t = A.find(([k]) => B.has(k)); return t ? [t[1], B.get(t[0])] : [A.at(-1)[1], Math.max(...B.values())];
  }
  dauer(liste, was) { const l = this.teile(liste, was); return l.length ? Math.ceil(l.at(-1).um - l[0].um) : 0; }

  /** Welche Gegner der Liste zu `was` gehören. Zusammen ergeben die Teile eines Plans immer genau die ganze Welle. */
  teile(liste, was) {
    const d = this.spiel.daten.gegner, boss = (e) => !!d[e.art].leben; if (was === 'alle') return liste; if (typeof was === 'number') return liste.filter((e) => e.eigen === was);
    if (was === 'boss' || was === 'begleiter') { let n = 0; return liste.filter((e) => (boss(e) ? was === 'boss' : (n++ % 2 === 0) === (was === 'boss'))); }
    if (was === 'luft') return liste.filter((e) => d[e.art].flug); if (was.startsWith('rest')) { const [i, k] = was.slice(4).split('/').map((q) => parseInt(q, 10)), l = was.endsWith('b') ? liste.filter((e) => !d[e.art].flug) : liste; return l.filter((_, j) => j % k === i); }
    if (was.startsWith('drittel')) return liste.filter((_, i) => i % 3 === +was.at(-1));
    if (was === 'vorn' || was === 'hinten') { const h = Math.ceil(liste.length / 2), l = [...liste].sort((a, b) => a.um - b.um); return was === 'vorn' ? l.slice(0, h) : l.slice(h); }
    // Zwei Tempi: Wer schneller ist als die Mitte, gehört zu den Schnellen. Gibt es nur eine Art oder bleibt eine Seite fast leer, wird jeder Zweite geteilt.
    const tempi = liste.map((e) => d[e.art].tempo), grenze = (Math.min(...tempi) + Math.max(...tempi)) / 2, flink = liste.filter((e) => d[e.art].tempo > grenze), gut = flink.length >= 3 && liste.length - flink.length >= 3; return liste.filter((e, i) => (gut ? flink.includes(e) : i % 2 === 1) === (was === 'schnell'));
  }
  /** Die fertigen Gruppen der Welle n. `ab` und alle Zeiten zählen ab Wellenbeginn. */
  gruppen(n) {
    const name = `${n} ${this.spiel.endlos.gewagt ? 1 : 0} ${this.spiel.endlos.an ? 1 : 0}`; if (this.fertig.has(name)) return this.fertig.get(name); const liste = wellenliste(this.spiel, n); if (!liste) return null; const p = this.plan(n);
    const l = p.teile.map((t, i) => { const e = this.teile(liste, t.was), erst = Math.min(...e.map((q) => q.um)), r = this.feld.routeNr(t.route), ab = t.ab ?? erst; return { id: `w${n}-${i + 1}`, route: r.id, tor: t.luft ?? r.tor.id, ...(t.luft ? { luft: t.luft } : {}), ziel: r.ziel.id, ab, eintraege: e.map((q) => ({ ...q, um: ab + q.um - erst })), zahl: e.length }; }).filter((g) => g.zahl);
    if (this.fertig.size > 40) this.fertig.clear(); this.fertig.set(name, l); return l;
  }
  /** Warum ein Plan nicht fair ist, sonst null: zu frühe Ankunft, zu wenig Zeit zwischen neuen Fronten oder zu viele zugleich. */
  unfair(n, p, liste) {
    const G = this.spiel.daten.gegner, l = p.teile.map((t) => { const e = this.teile(liste, t.was); if (!e.length) return null; const r = this.feld.routeNr(t.route); let von = r.tor.ort, luft = 0; for (const q of [...r.punkte, r.ziel.ort]) { luft += Math.hypot(q[0] - von[0], q[1] - von[1]); von = q; } return { tor: r.tor.id, ab: t.ab, dauer: this.dauer(liste, t.was), an: t.ab + Math.min(...e.map((q) => (G[q.art].flug ? luft : this.laenge(r)) / G[q.art].tempo)) }; });
    if (l.some((q) => !q)) return 'leer'; if (l.some((q) => q.an < FAIR.ankunft)) return 'ankunft'; const tore = (t) => new Set(l.filter((q) => q.ab <= t + FAIR.zugleich && q.ab + q.dauer >= t).map((q) => q.tor)).size, grenze = this.regeln.dreiAb && n >= this.regeln.dreiAb ? 3 : 2; if (l.some((q) => tore(q.ab) > grenze)) return 'zugleich';
    const ab = l.map((q) => q.ab).sort((a, b) => a - b); return n < this.regeln.zugleichAb && ab.some((t, i) => i && t - ab[i - 1] < FAIR.reaktion) ? 'reaktion' : null;
  }

  // ---------- Im Spiel ----------
  /** Setzt Route und Zeit für die fertige Liste der gestarteten Welle. Gleiche Reihenfolge wie `wellenliste`, deshalb passt jeder Eintrag. */
  verteile(eintraege, n, jetzt) {
    const liste = wellenliste(this.spiel, n), p = this.plan(n), nr = new Map(liste.map((e, i) => [e, i])); this.gruppen(n).forEach((g, i) => { const e = this.teile(liste, p.teile.find((t, k) => `w${n}-${k + 1}` === g.id).was); e.forEach((q, k) => { const z = eintraege[nr.get(q)]; z.route = g.route; z.gruppe = g.id; if (g.luft) z.luft = g.luft; z.um = jetzt + g.eintraege[k].um; }); this.laufend.push({ id: g.id, welle: n, route: g.route, um: jetzt + g.ab, zahl: g.zahl, da: 0, i }); }); this.laufend = this.laufend.filter((g) => g.welle > n - 3); this.richteWege();
  }
  erschienen(id) { const g = this.laufend.find((q) => q.id === id); if (g) g.da++; }
  /** Wege, nach denen sich Hinweise, Helden und Pfeile richten: im Kampf die laufenden, sonst die der nächsten Welle. */
  richteWege() { const s = this.spiel, l = s.zustand === 'welle' ? [...s.plan.map((p) => p.route), ...s.gegner.aktiv.map((g) => this.feld.routeVon[g.etappe]?.id)] : (this.gruppen(s.welle + 1) ?? []).map((g) => g.route); this.feld.stelleAktiv(l.filter(Boolean).map((id) => this.feld.routeNr(id).nr)); }
  /** Gruppen für die Anzeige: die der laufenden Wellen mit Restzeit, in der Bauphase die der nächsten. `in` in Spielsekunden, null heißt schon da. */
  anzeige() {
    const s = this.spiel; if (s.zustand === 'welle') return this.laufend.filter((g) => g.da < g.zahl || s.gegner.aktiv.some((e) => e.gruppe === g.id && !e.weg)).map((g) => ({ ...this.gruppen(g.welle).find((q) => q.id === g.id), in: g.um > s.zeit ? g.um - s.zeit : null, kommt: g.zahl - g.da }));
    return s.vorbei ? [] : (this.gruppen(s.welle + 1) ?? []).map((g) => ({ ...g, in: g.ab, kommt: g.zahl }));
  }
  /** „8 Ritter, 1 Frostriese“, die größte Sorte zuerst. */
  arten(g) { const n = {}; for (const e of g.eintraege) n[e.art] = (n[e.art] ?? 0) + 1; return Object.entries(n).sort((a, b) => b[1] - a[1]); }
  wer(g) { return this.arten(g).map(([k, n]) => `${n} ${nenne(this.spiel.daten.gegner[k], n)}`).join(', '); }
  /** „A → Mühle · 8 Ritter sofort“ */
  satz(g, sek = g.ab) { return `${g.tor} → ${this.feld.ziele.find((z) => z.id === g.ziel).name} · ${this.wer(g)} ${sek === null ? 'unterwegs' : sek < 0.5 ? 'sofort' : `in ${Math.ceil(sek)} s`}`; }
  /** Tore, die in den nächsten `weit` Wellen zum ersten Mal aufgehen, und der nächste Boss mit seiner Route. */
  neues(weit = 2) {
    const n = this.spiel.welle + 1, tore = new Set(), ziele = new Set(), l = []; for (let i = 1; i <= n; i++) for (const t of this.plan(i).teile) { const r = this.feld.routeNr(t.route); tore.add(r.tor.id); ziele.add(r.ziel.id); }
    for (let i = n + 1; i <= n + weit; i++) for (const g of this.gruppen(i) ?? []) { if (g.luft) continue; const zielneu = !ziele.has(g.ziel); if (tore.has(g.tor) && !zielneu) continue; l.push({ welle: i, tor: g.tor, ziel: g.ziel, torneu: !tore.has(g.tor), zielneu }); tore.add(g.tor); ziele.add(g.ziel); } return l;
  }
  naechsterBoss(weit = 6) { const s = this.spiel; for (let n = s.welle + 1; n <= s.welle + weit; n++) { const g = this.gruppen(n)?.find((q) => istBoss(s.daten, q.eintraege)); if (g) return { welle: n, gruppe: g, art: g.eintraege.find((e) => s.daten.gegner[e.art].leben).art }; } return null; }

  // ---------- Durchbrüche ----------
  leck(g) { const r = this.feld.routeVon[Math.min(g.etappe, this.feld.etappen.length) - 1]; if (r) this.durch.push({ art: g.art, route: r.id, welle: g.welle, leben: g.daten.leben ?? 1 }); }
  /** Belegter Vorfall der Welle: „3 Läufer aus dem Stollen erreichten den Speicher“. Die schwerste Route zuerst. */
  schliesse(welle) {
    const l = this.durch; this.durch = []; this.vorfall = null; if (l.length) { const je = Object.values(Object.groupBy(l, (e) => e.route)).sort((a, b) => b.reduce((n, e) => n + e.leben, 0) - a.reduce((n, e) => n + e.leben, 0)), saetze = je.map((q) => { const r = this.feld.routeNr(q[0].route), arten = Object.entries(Object.groupBy(q, (e) => e.art)).map(([k, e]) => `${e.length} ${nenne(this.spiel.daten.gegner[k], e.length)}`); return `${arten.join(', ')} ${r.tor.aus} ${q.length > 1 ? 'erreichten' : 'erreichte'} ${r.ziel.den}.`; }); this.vorfall = { welle, route: je[0][0].route, saetze, zahl: l.length, je: Object.fromEntries(je.map((q) => [q[0].route, q.length])) }; } this.richteWege(); return this.vorfall;
  }

  // ---------- Pass und Ausbau ----------
  /** Warum der Durchlass gerade nicht wechseln darf, sonst null. Höchstens ein Wechsel je Bauphase. */
  passhindernis() { const s = this.spiel; return !this.feld.paesse.length ? 'Hier gibt es keinen Durchlass' : s.zustand !== 'bauen' ? 'Den Durchlass wechselst du in der Bauphase' : s.gegner.aktiv.length ? 'Es sind noch Gegner auf dem Feld' : this.wechsel === s.welle ? 'In dieser Bauphase hast du schon gewechselt' : null; }
  passvorschau(id) { const p = this.feld.pruefePass(id, this.spiel.gegner.aktiv); return p.ok ? { ...p, id } : p; }
  wechslePass(id) { if (id === this.feld.offen) return { ok: false, grund: 'Dieser Durchlass ist schon offen' }; const grund = this.passhindernis(); if (grund) return { ok: false, grund }; const p = this.passvorschau(id); if (!p.ok) return p; this.feld.wechslePass(id, p.fluss); this.wechsel = this.spiel.welle; this.spiel.melde('pass', { id }); return { ok: true }; }
  /** Nach der Bosswelle, die in den Regeln steht, wird ein Ausbau frei. Die Wahl gilt für die ganze Partie. */
  get ausbauAb() { return this.karte.ausbauten?.length ? this.regeln.ausbauNach : null; }
  get ausbauFrei() { const s = this.spiel; return this.ausbauAb !== null && !this.feld.ausbau && s.zustand === 'bauen' && s.welle >= this.ausbauAb; }
  waehleAusbau(id) { if (!this.ausbauFrei) return { ok: false, grund: this.feld.ausbau ? 'Der Ausbau steht schon fest' : `Erst nach Welle ${this.ausbauAb}` }; if (!this.feld.nimmAusbau(id)) return { ok: false, grund: 'Diesen Ausbau gibt es nicht' }; this.spiel.melde('ausbauwahl', { id }); return { ok: true }; }

  // ---------- Speichern ----------
  sichere() { return { front: { plan: PLANVERSION, saat: this.saat, ...(this.feld.offen ? { pass: this.feld.offen, wechsel: this.wechsel } : {}), ...(this.feld.ausbau ? { ausbau: this.feld.ausbau } : {}), ...(this.spiel.grenzland ? { sonder: this.spiel.grenzland.sichere() } : {}) } }; }
  /** Vor den Türmen laden: Pass und Ausbau bestimmen, wo gebaut werden darf. */
  lade(d) { if (!d) return; this.setzeSaat(d.saat); if (d.pass && this.feld.paesse.some((p) => p.id === d.pass)) this.feld.wechslePass(d.pass); this.wechsel = d.wechsel ?? -1; if (d.ausbau) this.feld.nimmAusbau(d.ausbau); this.spiel.grenzland?.lade(d.sonder); }
}

// ---------- Stand mitten in der Welle ----------
const EINFACH = new Set(['number', 'string', 'boolean']);
/** Laufende Welle: noch ausstehende Gegner mit Restzeit und alle, die unterwegs sind, mit Fortschritt und Ziel. Geschosse und Flächen verfallen. */
export function sichereLauf(s) {
  if (s.zustand !== 'welle') return null; const gegner = s.gegner.aktiv.filter((g) => !g.weg).map((g) => { const o = {}; for (const [k, v] of Object.entries(g)) if (EINFACH.has(typeof v) && Number.isFinite(typeof v === 'number' ? v : 0)) o[k] = v; o.k = JSON.parse(JSON.stringify(g.k ?? {}, (k, v) => (k && v && typeof v === 'object' && !Array.isArray(v) ? undefined : v))); o.spur = g.spur.map((p) => [...p]); if (g.gesetz) delete o.gesetz; return o; });
  const helden = s.helden.map((h) => ({ id: h.id, x: h.x, y: h.y, lp: h.lp, mana: h.mana, tot: h.tot, posten: { ...h.posten }, abkling: [...h.abkling] }));
  return { helden, zeit: s.zeit, nummer: s.nummer, plan: s.plan.map(({ gesetz, ...p }) => ({ ...p })), gegner, laufend: s.front.laufend.map((g) => ({ ...g })), durch: s.front.durch, ...(s.grenzland ? { sonder: s.grenzland.sichereLauf() } : {}) };
}
/** Setzt die Welle dort fort. Erst danach ist der Stand vollständig. */
export function ladeLauf(s, d) {
  if (!d) return; s.zeit = d.zeit; s.nummer = d.nummer; s.zustand = 'welle'; s.countdown = null; s.endlos.beginne(); s.heldenbau.beginne(true); for (const t of s.tuerme) { t.anfang = t.summe; t.neu = false; t.unter = null; }
  s.plan = d.plan.map((p) => ({ ...p, gesetz: s.endlos.gesetz(p.welle) })); for (const g of d.gegner) { const neu = s.erzeuge({ art: g.art, welle: g.welle, lp: 1 }); Object.assign(neu, g, { daten: s.daten.gegner[g.art], tor: s.feld.anfang(s.feld.routeVon[g.etappe].von) }); } s.nummer = d.nummer; for (const q of d.helden ?? []) { const h = s.helden.find((e) => e.id === q.id); if (h) { const { id, abkling, ...o } = q; Object.assign(h, o); abkling.forEach((n, i) => { if (i < h.abkling.length) h.abkling[i] = n; }); } } s.front.laufend = d.laufend; s.front.durch = d.durch ?? []; s.grenzland?.ladeLauf(d.sonder); s.front.richteWege();
}
