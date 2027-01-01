// Anzeige für „Wechselnde Fronten“: angekündigte Gruppen, Schilder an Toren und Zielen, Abdeckung, Passwahl und Ausbau.
// Alles kommt aus demselben Plan, nach dem das Spiel die Gegner losschickt. Hinweise bewegen die Kamera nie von selbst.
import { MUSTER } from './fronten.js';
import { TORFARBE } from './uebersicht.js';
import { nenne } from './regeln.js';
import { portrait } from './gegnerbuch.js';
import { ABDECKARTEN, abdeckung, ankunft, ausbausatz, bauvorschau, passendeArt, passvergleich, vorschausatz } from './reichweite.js';
const $ = (id) => document.getElementById(id), felder = (n) => `${Math.round(n)}`, proz = (n) => `${Math.round(n * 100)} %`;
const HAUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3 2.500 11.500H5V20h14v-8.500h2.500z"/></svg>', PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 9.500h10V4l8.500 8L13 20v-5.500H3z"/></svg>';
const marke = (tor) => `<i class="tor" style="--t:${TORFARBE[tor]}">${tor}</i>`;

export class Frontanzeige {
  constructor(app, ui) {
    this.app = app; this.ui = ui; this.schilder = new Map(); this.leere();
    $('frontliste').onclick = (e) => { const k = e.target.closest('[data-g]')?.dataset.g; if (k) this.waehle(k); };
    $('frontinfo').onclick = (e) => { const b = e.target.closest('[data-tu]'); if (b) this.tu(b.dataset.tu, b.dataset.w); };
    $('fpass').onclick = () => this.oeffne('pass'); $('grenz').onclick = () => this.oeffne('grenz'); $('fausbau').onclick = () => this.fragAusbau(); $('fdeck').onclick = () => this.oeffne('deck'); $('frontneu').onclick = () => { const e = $('frontneu'); e.ariaExpanded = String(e.ariaExpanded !== 'true'); this.stelle(true); };
  }
  leere() { this.gruppe = null; this.offen = null; this.deckart = null; this.probe = null; this.gefragt = false; this.ui.route = null; this.ui.passprobe = null; this.ui.marken = null; this.deckschluessel = ''; this.vorschluessel = ''; this.aufbau = ''; }
  get front() { const s = this.app.spiel; return this.app.laeuft && !s.vorbei ? s.front : null; }
  sek(g) { return g.in; }

  // ---------- Auswahl ----------
  waehle(id, zu = true) { if (zu && this.offen === 'gruppe' && this.gruppe === id) { this.schliesse(); return; } const g = this.liste.find((q) => q.id === id); if (!g) return; this.gruppe = id; this.offen = 'gruppe'; this.ui.passprobe = null; this.ui.route = this.front.feld.routeNr(g.route).nr; this.deckart = null; this.inhalt = ''; this.aktualisiere(); }
  oeffne(was) { if (this.offen === was) { this.schliesse(); return; } this.offen = was; this.gruppe = null; this.ui.passprobe = null; this.ui.abwahl(); const f = this.front; if (was === 'deck') { const g = this.liste[0]; this.ui.route = g ? f.feld.routeNr(g.route).nr : f.feld.aktiv[0]; this.deckart = g ? passendeArt(this.app.spiel, g) : 'boden'; } else this.ui.route = null; this.inhalt = ''; this.aktualisiere(); }
  schliesse() { this.offen = null; this.gruppe = null; this.deckart = null; this.ui.route = null; this.ui.passprobe = null; this.inhalt = ''; this.aktualisiere(); }
  /** Zeigt eine Route auf dem Feld, zum Beispiel die eines Vorfalls. */
  zeigeRoute(id) { const r = this.front?.feld.routeNr(id); if (!r) return false; this.schliesse(); this.ui.route = r.nr; this.offen = 'route'; return true; }
  tu(was, w) {
    const f = this.front; if (!f) return; if (['seite', 'lore', 'kran'].includes(was)) { const G = this.app.spiel.grenzland, r = was === 'seite' ? G.waehle(w) : was === 'lore' ? G.fahre() : G.hebe(w); this.ui.sage(r.ok ? r.satz : r.grund, 3500); if (r.ok && was !== 'seite') this.schliesse(); }
    if (was === 'zu') this.schliesse(); else if (was === 'art') { const l = Object.keys(ABDECKARTEN); this.deckart = l[(l.indexOf(this.deckart) + 1) % l.length]; }
    else if (was === 'route') { const l = f.feld.routen, i = l.findIndex((r) => r.nr === this.ui.route); this.ui.route = l[(i + 1) % l.length].nr; } else if (was === 'ansehen') this.ui.passprobe = this.ui.passprobe?.id === w ? null : f.passvorschau(w);
    else if (was === 'wechseln') { const r = f.wechslePass(w); this.ui.sage(r.ok ? `${f.feld.paesse.find((p) => p.id === w).name} ist jetzt offen` : r.grund, 4000); if (r.ok) this.schliesse(); } else if (was === 'welle') this.ui.ausblick.zeige();
    this.inhalt = ''; this.aktualisiere();
  }

  // ---------- Anzeige ----------
  aktualisiere() {
    const f = this.front, an = !!f, s = this.app.spiel; if (this.fuer !== s) { this.fuer = s; this.leere(); } if ($('front').hidden === an) $('front').hidden = !an; if ($('tore').hidden === an) $('tore').hidden = !an; if ($('fdeck').hidden === an) $('fdeck').hidden = !an; const land = an ? s.grenzland : null; if ($('grenz').hidden === !!land) $('grenz').hidden = !land; if (land) { this.ui.setze('grenz', land.stand); $('grenz').ariaExpanded = String(this.offen === 'grenz'); $('grenz').classList.toggle('waehlt', land.waehlbar && s.zustand === 'bauen'); } if (!f) { this.liste = []; return; }
    this.liste = f.anzeige(); const bauen = s.zustand === 'bauen', box = $('frontliste'), auf = this.liste.map((g) => g.id).join(' ');
    if (this.gruppe && !this.liste.some((g) => g.id === this.gruppe)) this.schliesse();
    if (this.aufbau !== auf || box.childElementCount !== this.liste.length) { this.aufbau = auf; box.innerHTML = this.liste.map((g) => `<button data-g="${g.id}">${marke(g.tor)}<span></span></button>`).join(''); }
    this.liste.forEach((g, i) => { const b = box.children[i], t = f.satz(g, this.sek(g)).replace(/^\S+ /, ''); if (b._t !== t) { b._t = t; b.lastChild.textContent = t; b.ariaLabel = `Tor ${g.tor}: ${t.replace('→', 'nach')}`; } const w = this.gruppe === g.id; if (b.ariaExpanded !== String(w)) b.ariaExpanded = String(w); b.classList.toggle('da', g.in === null); });
    const n = bauen && !this.offen && !this.ui.art && !this.ui.wahl ? this.kommt() : ''; this.ui.setze('frontneu', n); if ($('frontneu').hidden === !!n) $('frontneu').hidden = !n;
    const pass = f.feld.paesse.length > 0; if ($('fpass').hidden === pass) $('fpass').hidden = !pass; if (pass) { const offen = f.feld.paesse.find((p) => p.id === f.feld.offen).name; this.ui.setze('fpass', offen); $('fpass').ariaLabel = `Durchlass wählen, offen ist der ${offen}`; $('fpass').classList.toggle('leise', !!f.passhindernis()); }
    const frei = f.ausbauFrei; if ($('fausbau').hidden === frei) $('fausbau').hidden = !frei; if (frei && !this.gefragt && !this.ui.haelt && !s.endlos.auswahl) { this.gefragt = true; this.fragAusbau(); }
    $('fdeck').ariaPressed = String(this.offen === 'deck'); this.zeigeInhalt(); this.markiere(); this.faellig = true; // `stelle` läuft in jedem Bild vor den Anzeigen, dort ist das Messen billig
  }
  /** Was in den nächsten zwei Wellen neu ist: ein Tor, ein Boss. Dazu der Satz der Übung. */
  kommt() {
    const f = this.front, s = this.app.spiel, l = f.neues(2).map((q) => `Ab Welle ${q.welle}: ${q.torneu ? 'neues ' : ''}Tor ${q.tor} ${f.feld.ziele.find((z) => z.id === q.ziel).zum}${q.zielneu ? ', neues Ziel' : ''}`), b = f.naechsterBoss(2); if (b && b.welle > s.welle + 1) l.push(`Welle ${b.welle}: ${s.daten.gegner[b.art].name} durch Tor ${b.gruppe.tor}`);
    const lehre = s.auftrag?.front?.[s.welle]?.lehre; return [lehre && `<span class="lehrsatz">${lehre}</span>`, l.length && l.join(' · ')].filter(Boolean).join(' ');
  }
  zeigeInhalt() {
    const f = this.front, s = this.app.spiel, e = $('frontinfo'); let h = '';
    if (this.offen === 'gruppe') {
      const g = this.liste.find((q) => q.id === this.gruppe), r = f.feld.routeNr(g.route), n = +g.id.slice(1).split('-')[0], m = MUSTER[f.plan(n).muster];
      h = `<ul>${f.arten(g).map(([k, z]) => `<li>${portrait(this.app, k)}<span><b>${z} ${nenne(s.daten.gegner[k], z)}</b><small>${s.daten.gegner[k].eigenschaft}</small></span></li>`).join('')}</ul><p>${r.tor.name ?? `Tor ${r.tor.id}`} ${r.ziel.zum}: ${felder(f.feld.routenlaenge(r))} Felder. Ohne Gegenwehr sind die Ersten ${felder(ankunft(s, f.gruppen(n).find((q) => q.id === g.id)))} s nach Wellenbeginn da.</p><p><b>${m.name}:</b> ${m.satz}</p>`;
    } else if (this.offen === 'deck') {
      const r = f.feld.routen[this.ui.route], a = this.deckung(); h = `<p><b>Abdeckung ${r.tor.id} → ${r.ziel.name}:</b> ${proz(a.eins)} der Strecke in Reichweite, ${proz(a.drei)} von drei Türmen. Geometrie mit Sicht und Zielart, kein Schaden.</p><div><button data-tu="route">Andere Route</button><button data-tu="art">${ABDECKARTEN[this.deckart]}</button></div>`;
    } else if (this.offen === 'pass' && this.ui.passprobe) {
      const p = this.vergleich().find((q) => q.id === this.ui.passprobe.id); h = `<p><b>${p.name}:</b> ${p.wege.map((w) => `${w.tor} ${felder(w.lang)} Felder`).join(', ')}. Die gelben Pfeile zeigen den Weg.</p><div><button data-tu="wechseln" data-w="${p.id}" ${f.passhindernis() ? 'disabled' : ''}>Öffnen</button><button data-tu="ansehen" data-w="${p.id}">Zurück zum Vergleich</button></div>`;
    } else if (this.offen === 'pass') {
      const v = this.vergleich(), zu = f.passhindernis(), anders = (nr) => new Set(v.filter((p) => p.ok).map((p) => Math.round((p.wege.find((w) => w.nr === nr)?.lang ?? 0) * 10))).size > 1, tore = new Set(v.flatMap((p) => p.wege ?? []).filter((w) => anders(w.nr)).map((w) => w.tor)), zeig = (l) => l.filter((q) => !tore.size || tore.has(q.tor)); h = `<div class="paesse">${v.map((p) => `<section class="${p.offen ? 'offen' : ''}"><b>${p.name}${p.offen ? ' (offen)' : ''}</b>${p.ok ? `<small>${zeig(p.wege).map((w) => `${w.tor}: ${felder(w.lang)} Felder`).join(', ')}<br>${zeig(p.an).map((q) => `${q.tor} am Ziel nach ${felder(q.sek)} s`).join(', ')}<br>In Reichweite: ${p.frei} von ${p.felder} Feldern</small>` : `<small>${p.grund}</small>`}${p.offen ? '' : `<button data-tu="ansehen" data-w="${p.id}" ${p.ok ? '' : 'disabled'} aria-pressed="${this.ui.passprobe?.id === p.id}">Weg ansehen</button><button data-tu="wechseln" data-w="${p.id}" ${p.ok && !zu ? '' : 'disabled'}>Öffnen</button>`}</section>`).join('')}</div>${zu ? `<p>${zu}.</p>` : '<p>Ein Wechsel je Bauphase, er ist freiwillig.</p>'}`;
    } else if (this.offen === 'grenz' && s.grenzland) { h = this.grenzinhalt(s.grenzland);
    } else if (this.offen === 'route') { const r = f.feld.routen[this.ui.route]; h = `<p>Weg ${r.tor.id} → ${r.ziel.name}, ${felder(f.feld.routenlaenge(r))} Felder.</p>`; }
    if (h) h = `<button data-tu="zu" class="fzu" aria-label="Schließen">✕</button>${h}`; if (this.inhalt !== h) { this.inhalt = h; e.innerHTML = h; } if (e.hidden === !!h) e.hidden = !h;
  }
  /** Fenster der Sonderregel: Satz, Stand und das, was der Spieler jetzt tun kann. */
  grenzinhalt(G) {
    const s = this.app.spiel, bauen = s.zustand === 'bauen', seiten = ['A', 'B'].map((q) => [q, G.name(q)]); let tun = '';
    if (G.waehlbar) tun = seiten.map(([q, n]) => `<button data-tu="seite" data-w="${q}" aria-pressed="${G.seite === q}" ${bauen ? '' : 'disabled'}>${marke(q)}${n}</button>`).join('');
    if (G.art === 'lore') { const zu = G.lorenhindernis(); tun = `<button data-tu="lore" ${zu ? 'disabled' : ''}>${s.held ? `${s.held.daten.name} fahren lassen` : 'Fahren'}</button>${zu ? `<small>${zu}.</small>` : ''}`; }
    if (G.art === 'kran') { const l = seiten.map(([q, n]) => [q, n, G.kranhindernis(q)]), da = l.filter((q) => !q[2]); tun = da.length ? da.map(([q, n]) => `<button data-tu="kran" data-w="${q}">Auf ${n} heben</button>`).join('') : `<small>${l.find(([q]) => G.turmBei(q === 'A' ? 'B' : 'A'))?.[2] ?? 'Baue zuerst einen Turm auf eines der beiden Fundamente'}.</small>`; }
    return `<p><b>${G.titel}:</b> ${G.satz}</p>${G.zusatz ? `<p>${G.zusatz}</p>` : ''}${tun ? `<div>${tun}</div>` : ''}${G.waehlbar && !bauen ? '<p>Umstellen kannst du nach der Welle.</p>' : ''}`;
  }
  /** Tipp auf ein Sonderfeld: wählen, wo es etwas zu wählen gibt, sonst die Regel zeigen. */
  tippSonder(q) { const G = this.app.spiel.grenzland; if (G.waehlbar && this.app.spiel.zustand === 'bauen' && G.wahl !== q) this.tu('seite', q); else this.oeffne('grenz'); }
  /** Rechnet erst neu, wenn sich am Aufbau etwas geändert hat. */
  stand() { const s = this.app.spiel; return `${s.welle} ${s.zustand} ${s.tuerme.length} ${s.tuerme.reduce((n, t) => n + t.stufe * 7 + (t.plus ?? 0) + t.kx * 3 + t.ky, 0)}`; }
  merke(k, schluessel, f) { const m = (this.kiste ??= {}); if (m[k]?.s !== schluessel || m[k].fuer !== this.fuer) m[k] = { s: schluessel, fuer: this.fuer, w: f() }; return m[k].w; }
  deckung() { const s = this.app.spiel; return this.merke('deck', `${this.stand()} ${this.ui.route} ${this.deckart} ${this.deckart === 'tarn' ? s.helden.map((h) => `${Math.round(h.x)},${Math.round(h.y)}`) : ''} ${s.feld.offen}`, () => { const a = abdeckung(s, s.feld.routen[this.ui.route], this.deckart); return { ...a, marken: a.punkte.map((p) => ({ x: p.x, y: p.y, art: p.n ? `n${Math.min(3, p.n)}` : 'leer' })) }; }); }
  vergleich() { return this.merke('pass', `${this.stand()} ${this.front.feld.offen}`, () => passvergleich(this.app.spiel)); }

  /** Marken auf dem Weg: Vorschau eines Baus, sonst die Abdeckung. */
  markiere() {
    const { ui } = this, s = this.app.spiel, v = this.vorschau(); ui.marken = v ? v.punkte : this.offen === 'deck' ? this.deckung().marken : ui.art && s.feld.karte ? this.hoehen(s.feld) : null;
  }
  /** Höhenzahlen aller Felder, die nicht eben liegen. */
  hoehen(f) { return this.merke('hoehe', f.karte.name, () => [...f.hoehe].flatMap((h, i) => (h && !f.wasser[i] && !f.furt[i] ? [{ x: i % f.b + 0.5, y: Math.floor(i / f.b) + 0.5, art: h > 0 ? 'hoch' : 'tief', gross: 0.7 }] : []))); }
  /** Routen aller Tore, die bis zur übernächsten Welle im Spiel sind. Gebaut wird auch für später. */
  get baurouten() { const f = this.front, s = this.app.spiel, da = f.uebung ? null : f.torfolge.slice(0, f.freieTore(s.welle + 3)); return f.feld.routen.filter((r) => !da || da.includes(r.tor.id)).map((r) => r.nr); }
  /** Was der Bau in der Hand oder der gewählte Turm erreicht. */
  vorschau() {
    const { ui } = this, s = this.app.spiel, w = ui.wahl, g = ui.geist; let d, von, r; if (ui.art && g && s.feld.innen(g.x, g.y)) { d = s.bauDaten(ui.art); von = { x: g.x + 0.5, y: g.y + 0.5 }; r = d.held ? [d.reichweite].flat()[0] : d.reichweite; } else if (w && !ui.art) { d = w.daten; von = w; r = s.reichweite(w); } else return null;
    if (!d.typ || !r) return null; const fluss = ui.probe?.ok ? ui.probe.fluss : undefined; return this.merke('bau', `${ui.art ?? w.art} ${von.x} ${von.y} ${r} ${s.feld.aktiv} ${ui.route} ${this.stand()} ${!!fluss} ${s.feld.offen}`, () => { const v = bauvorschau(s, d, von, r, ui.route !== null && ui.route !== undefined ? [ui.route] : this.baurouten, fluss); return { ...v, punkte: ui.art ? [...this.hoehen(s.feld), ...v.punkte] : v.punkte, satz: vorschausatz(v, d) }; });
  }
  /** Der Grund auf Tipp, dazu die Höhe des Bauplatzes. */
  bausatz() { const v = this.front && this.vorschau(); return v ? `${v.satz}${v.hoehe ? ` · Höhe ${v.hoehe > 0 ? '+1' : '−1'}` : ''}` : ''; }
  /** „A 4,2 Felder länger, B 1,1 kürzer“ für alle Routen, die gerade zählen. */
  wegsatz(neu, alt) { const f = this.front?.feld; if (!f) return ''; const l = f.aktiv.map((nr) => { const r = f.routen[nr], d = f.routenlaenge(r, neu) - f.routenlaenge(r, alt); return Math.abs(d) > 0.3 ? `Weg ${r.id} ${Math.abs(d).toFixed(1).replace('.', ',')} Felder ${d > 0 ? 'länger' : 'kürzer'}` : ''; }).filter(Boolean); return l.length ? `${l.join(', ')}. ` : ''; }

  fragAusbau() {
    const f = this.front; if (!f?.ausbauFrei) return; const s = this.app.spiel; this.ui.karte('Ein Ausbau für die Mark', 'Der Boss ist gefallen, die Wacht darf bauen. Die Wahl gilt für den Rest der Partie und kostet nichts.', [...f.karte.ausbauten.map((a) => [a.name, () => { const r = f.waehleAusbau(a.id); this.ui.sage(r.ok ? `${a.name} ist fertig` : r.grund, 4000); }, `<span>${a.name}<small>${ausbausatz(s, a)}</small></span>`]), ['Später entscheiden', () => {}]], () => {});
  }

  // ---------- Schilder auf dem Feld ----------
  /** Was gerade über dem Feld steht und Schilder verdecken würde, von oben nach unten. */
  meldungen() { return [this.offen && $('frontinfo'), $('warnung').classList.contains('an') && $('warnung'), $('hinweis').classList.contains('an') && $('hinweis'), ...$('funde').children, ...$('vorschlag').children, $('ausbau'), ...$('trupp').children, ...$('kraefte').children, ...$('fremde').children, $('griff')].filter(Boolean); }
  /** Setzt die Schilder an ihre Stellen. Liegt ein aktives Tor außerhalb des Bilds, wandert sein Schild an den Rand. */
  stelle(gruendlich = this.faellig) {
    const f = this.front; if (!f || $('tore').hidden || gruendlich === false && !this.sicht) return; const b = this.app.bild, q = b.sicht, meldungen = this.meldungen(), sicht = `${q ? `${q.zoom.toFixed(3)} ${q.x.toFixed(2)} ${q.z.toFixed(2)} ` : ''}${b.masse} ${meldungen.length}${meldungen[0]?.id}${$('griff')?.style.cssText ?? ''}`; if (sicht === this.sicht && !gruendlich) return; this.sicht = sicht; this.faellig = false; b.missNeu?.();
    this.schilderlage = []; const da = new Set(), belegt = [], G = $('buehne').getBoundingClientRect(), oben = $('front').getBoundingClientRect(), leiste = (this.offen ? $('frontkopf') : $('front')).getBoundingClientRect().bottom - G.top, seite = $('griff')?.getBoundingClientRect(), klein = $('uebersicht').getBoundingClientRect(), sperren = meldungen.map((e) => e.getBoundingClientRect()).filter((k) => k.width).map((k) => [k.left - G.left, k.top - G.top, k.right - G.left, k.bottom - G.top]), auftraege = [], setze = (k, ort, html, klasse, tue, fest) => {
      da.add(k); let e = this.schilder.get(k); if (!e) { e = document.createElement('button'); this.schilder.set(k, e); } const [px, py] = b.punkt(ort[0], ort[1], 1.5); auftraege.push({ e, html, klasse, tue, fest, x: px - G.left, y: py - G.top });
    }, lege = ({ e, klasse, tue, fest, x, y }) => {
      e.onclick = tue; const weg = x < 0 || y < 0 || x > G.width || y > G.height; if (weg && !fest) { e.hidden = true; return; } e.hidden = false; const h = 17, halb = (e._b || 60) / 2 + 4; let u = Math.min(G.width - halb, Math.max(halb, x)), v = Math.min(G.height - h - 4, Math.max(h + 4, y)); if (v < leiste + h + 2 && u - halb < oben.right - G.left && u + halb > oben.left - G.left) v = leiste + h + 4;
      if (klein.width && u - halb < klein.right - G.left && v + h > klein.top - G.top && v - h < klein.bottom - G.top) u = klein.right - G.left + halb;
const r = klasse === 'tschild' ? 12 : halb; for (let i = 0; i < 3; i++) { const z = belegt.find((q) => Math.abs(q.u - u) < q.r + r && Math.abs(q.v - v) < 32); if (z) v = z.v + 34; }
      if (seite?.width && u + halb > seite.left - G.left && v + h > seite.top - G.top && v - h < seite.bottom - G.top) u = seite.left - G.left - halb;
      const liegt = ([a, o, c, un]) => u + halb > a && u - halb < c && v + h > o && v - h < un; // unter eine Meldung oder einen Knopf darf kein Schild rutschen
      for (let i = 0; i < 4; i++) { const k = sperren.find(liegt); if (k) v = k[3] + 2 * h + 4 <= G.height ? k[3] + h + 4 : k[1] - h - 4; const z = belegt.find((q) => Math.abs(q.u - u) < q.r + r && Math.abs(q.v - v) < 32); if (z) v = z.v + 34; else if (!k) break; }
      if (v + h > G.height || v < h || sperren.some(liegt) || belegt.some((q) => Math.abs(q.u - u) < q.r + r && Math.abs(q.v - v) < 32)) { e.hidden = true; return; } // kein Platz: Die Ankündigung oben sagt dasselbe
      this.schilderlage.push({ u, v, b: halb, h }); belegt.push({ u, v, r }); // Schilder verdecken sich nicht
      e.className = `${klasse}${weg ? ' draussen' : ''}`; e.style.transform = `translate(${u.toFixed(1)}px,${v.toFixed(1)}px) translate(-50%,-50%)`; e._weg = weg;
    };
    const aktiv = new Set(this.liste.map((g) => g.tor)); for (const t of [...f.feld.tore].sort((a, c) => aktiv.has(c.id) - aktiv.has(a.id))) {
      const l = this.liste.filter((g) => g.tor === t.id), g = l[0], zeit = g && (g.in === null ? 'jetzt' : g.in < 0.5 ? 'sofort' : `${Math.ceil(g.in)} s`), ziele = [...new Set(l.map((q) => f.feld.ziele.find((z) => z.id === q.ziel).name))].join(', ');
      let dreh = 0; if (g) { const w = f.feld.routenweg(f.feld.routeNr(g.route)), [a, c] = [b.punkt(...w[0]), b.punkt(...w[Math.min(3, w.length - 1)])]; dreh = Math.round(Math.atan2(c[1] - a[1], c[0] - a[0]) * 18 / Math.PI) * 10; }
      setze(`t${t.id}`, t.ort, g ? `${marke(t.id)}<i class="richtung" style="rotate:${dreh}deg">${PFEIL}</i><span>${zeit}</span>${f.feld.ziele.length > 1 ? `<small>${HAUS}${ziele}</small>` : ''}` : marke(t.id), g ? 'tschild an' : 'tschild', () => this.tippTor(t, l), !!g);
      this.schilder.get(`t${t.id}`).ariaLabel = g ? `Tor ${t.id}, ${zeit}, nach ${ziele}` : `Tor ${t.id}, ruht`;
    }
    for (const z of f.feld.ziele) setze(`z${z.id}`, z.ort, `${HAUS}<span>${z.name}</span>`, 'zschild', () => this.ui.sage(`${z.name}: Alle Ziele teilen sich dieselben ${Math.ceil(this.app.spiel.leben)} Leben`), false);
    const land = this.app.spiel.grenzland; if (land) for (const q of ['A', 'B']) { const { an, text } = land.schild(q), p = land.k.felder?.[q] ?? land.k[q]; setze(`s${q}`, p, `${marke(q)}${text ? `<span>${text}</span>` : ''}`, `tschild sonder${an ? ' an' : ''}`, () => this.tippSonder(q), false); this.schilder.get(`s${q}`).ariaLabel = `Sonderfeld ${q}, ${land.name(q)}${text ? `, ${text}` : ''}`; }
    // Erst alles schreiben, dann einmal messen, dann hinstellen. Abwechselnd müsste der Browser für jedes Schild neu rechnen.
    const neu = auftraege.filter((a) => a.e._h !== a.html); for (const { e, html, klasse } of neu) { if (!e.parentNode) $('tore').append(e); e._h = html; e.innerHTML = html; e.hidden = false; e.className = klasse; } this.breiten ??= new Map(); const mass = ({ html, klasse }) => `${klasse} ${html.replace(/\d+( s|\/5|<)/, '0$1').replace(/rotate:-?\d+/, '')}`; // zählt nur die Zeit weiter, bleibt die Breite
    for (const a of neu) { const m = mass(a); if (!this.breiten.get(m)) this.breiten.set(m, a.e.offsetWidth); a.e._b = this.breiten.get(m); } auftraege.forEach(lege);
    for (const [k, e] of this.schilder) if (!da.has(k)) { e.remove(); this.schilder.delete(k); }
  }
  tippTor(t, l) {
    const e = this.schilder.get(`t${t.id}`); if (e?._weg) this.app.bild.blickeAuf?.(...t.ort); if (l.length) { const i = l.findIndex((g) => g.id === this.gruppe); if (i >= 0 && i === l.length - 1) this.schliesse(); else this.waehle(l[i + 1].id, false); return; }
    const f = this.front, n = this.app.spiel.welle; for (let w = n + 1; w <= n + 2; w++) { const g = f.gruppen(w)?.find((q) => q.tor === t.id); if (g) { this.ui.sage(`Tor ${t.id} ruht noch. Welle ${w}: ${f.wer(g)} ${f.feld.ziele.find((z) => z.id === g.ziel).zum}`, 4000); return; } } this.ui.sage(`Tor ${t.id} ruht in den nächsten zwei Wellen`);
  }
}
