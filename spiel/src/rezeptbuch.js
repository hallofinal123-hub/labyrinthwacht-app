// Das Rezeptbuch der Schmiede: suchen, filtern, Wege vergleichen und vor dem Schmieden sehen, welche Stücke verschwinden. Zeigt nur an.
import { zeichen } from './zeichen.js';
import { lies } from './ausruestung.js';
import { bild, nameVon, werteText, satzText, herkunft } from './teiltexte.js';
import { kaufbar, umkehrbar } from './herstellen.js';
import { heldenzeilen, hilft } from './heldenzeilen.js';
import { buch, gesamt, offen, verbrauch, stand, wirkt, volltext, WIRKUNGEN } from './rezeptplan.js';

const gold = (n) => `<b class="gold">${n}${zeichen('muenze', '#f0c04a')}</b>`, SPEICHER = 'labyrinth-rezept-favoriten';
const FILTER = { jetzt: 'Jetzt möglich', eine: 'Eine Zutat fehlt', favoriten: 'Favoriten', alles: 'Alle' };
const klein = (t) => t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
const preis = (p) => `${gold(p.gold)}${p.fund ? ` und ${p.fund} ${p.fund > 1 ? 'Fundstücke' : 'Fundstück'}` : ''}`;

export class Rezeptbuch {
  constructor() { this.suche = ''; this.filter = null; this.wahl = { platz: '', held: '', wirkung: '', selten: '' }; this.weg = {}; this.favoriten = new Set(); try { const l = JSON.parse(localStorage.getItem(SPEICHER) ?? '[]'); if (Array.isArray(l)) this.favoriten = new Set(l); } catch { /* ohne Speicher bleibt die Liste leer */ } }
  merke(id) { if (!this.favoriten.delete(id)) this.favoriten.add(id); try { localStorage.setItem(SPEICHER, JSON.stringify([...this.favoriten])); } catch { /* gilt dann bis zum Schließen */ } return this.favoriten.has(id); }
  passt(s, q) {
    const g = s.daten.gegenstaende, d = g.dinge[q.id], w = this.wahl, such = klein(this.suche.trim()); if (w.platz && d.platz !== w.platz) return false; if (w.selten && d.seltenheit !== w.selten) return false; if (w.wirkung && !wirkt(g, q.id, w.wirkung)) return false;
    if (w.held !== '' && !(s.helden[+w.held] && hilft(s.helden[+w.held], q.id))) return false; return !such || klein(`${volltext(g, q.id)} ${q.wege.flatMap((k) => k.r.aus).map((z) => g.dinge[z].name).join(' ')}`).includes(such);
  }
  zeigt(k, q) { return k === 'jetzt' ? q.geht : k === 'eine' ? q.eine && !q.geht : k === 'favoriten' ? this.favoriten.has(q.id) || q.ziel : true; }
  /** Zeigt ein Teil sicher an: Filter, die es verstecken, gehen aus. */
  oeffne(id) { this.suche = ''; this.filter = 'alles'; this.wahl = { platz: '', held: '', wirkung: '', selten: '' }; this.leer = true; return id; }

  /** Die Stücke der Seite. Das Suchfeld steht in einem eigenen, damit es beim Tippen erhalten bleibt. */
  seite(f) {
    const h = f.held, s = f.app.spiel, g = f.daten, alle = stand(s); this.filter ??= alle.some((q) => q.geht) ? 'jetzt' : 'alles'; const rest = alle.filter((q) => this.passt(s, q)), da = rest.filter((q) => this.zeigt(this.filter, q)).sort((a, b) => b.ziel - a.ziel || b.geht - a.geht || (b.geht && b.wege[0].p.bereit) - (a.geht && a.wege[0].p.bereit) || b.nah - a.nah || g.seltenheit[g.dinge[a.id].seltenheit].rang - g.seltenheit[g.dinge[b.id].seltenheit].rang);
    const wahl = (k, name, l) => `<select data-buch="${k}" aria-label="${name}" class="${this.wahl[k] !== '' ? 'an' : ''}"><option value="">${name}</option>${l.map(([v, n]) => `<option value="${v}" ${this.wahl[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`, seltene = [...new Set(alle.map((q) => g.dinge[q.id].seltenheit))].sort((a, b) => g.seltenheit[a].rang - g.seltenheit[b].rang);
    return ['<input type="search" class="buchsuche" data-suche placeholder="Suchen: Name, Wirkung oder Zutat" aria-label="Rezepte durchsuchen" autocomplete="off">',
      `${umkehrbar(s) ? `<p class="zeile"><button data-a="herzurueck">${h.dinge[s.letztesWerk.id].name} zurücknehmen</button></p>` : ''}<div class="hilft buchfilter" role="group" aria-label="Filtern">${Object.entries(FILTER).map(([k, n]) => `<button data-a="buchfilter" data-w="${k}" class="${this.filter === k ? 'an' : ''}" aria-pressed="${this.filter === k}">${n}<small>${rest.filter((q) => this.zeigt(k, q)).length}</small></button>`).join('')}</div>
      <div class="buchwahl">${wahl('platz', 'Jeder Platz', Object.entries(g.platznamen))}${wahl('held', 'Jeder Held', s.helden.map((q, i) => [`${i}`, `Hilft ${q.daten.name}`]))}${wahl('wirkung', 'Jede Wirkung', Object.entries(WIRKUNGEN))}${wahl('selten', 'Jede Seltenheit', seltene.map((k) => [k, g.seltenheit[k].name]))}</div>
      ${h.rollen ? `<p class="tipp">${h.rollen} Rezeptrolle${h.rollen > 1 ? 'n' : ''}: Die nächste Schmiedegebühr entfällt.</p>` : ''}${s.ziele.length ? `<p class="tipp">Für ${s.ziele.length > 1 ? `deine ${s.ziele.length} Wunschstücke` : 'dein Wunschstück'} fallen die Zutaten öfter.</p>` : ''}`,
      ...(da.length ? da.map((q) => Object.assign(() => this.karte(f, q), { id: q.id })) : [`<p class="nichts">${this.suche || Object.values(this.wahl).some(Boolean) ? 'Dazu gibt es kein Rezept. <button data-a="buchleer">Filter leeren</button>' : { jetzt: 'Gerade reicht es für kein Rezept. „Eine Zutat fehlt“ zeigt, was am nächsten dran ist.', favoriten: 'Noch keine Favoriten. Der Stern auf einer Karte merkt ein Rezept vor.', eine: 'Gerade fehlt überall mehr als eine Zutat.' }[this.filter] ?? 'Keine Rezepte.'}</p>`]),
      '<p class="zeile"><button data-a="kombis">Kombi-Türme ansehen</button></p>'];
  }

  karte(f, q) {
    const h = f.held, s = f.app.spiel, g = f.daten, auf = f.auf.has(q.id), w = q.wege.find((k) => k.i === this.weg[q.id]) ?? q.wege[0], { r, p, i, geht } = w, fav = this.favoriten.has(q.id), marke = q.geht ? '<em class="ja">geht</em>' : p.fehlt.length ? `<em>${p.fehlt.length} ${p.fehlt.length > 1 ? 'fehlen' : 'fehlt'}</em>` : `<em>${p.gold - s.gold} Gold fehlen</em>`;
    const kopf = `<div class="warenkopf"><button class="klappe" data-a="klappe" data-w="${q.id}" aria-expanded="${auf}">${bild(h, q.id)}<span>${nameVon(h, q.id)}<small>aus ${r.aus.map((z, k) => (p.hat[k] ? h.dinge[z].name : `<u>${h.dinge[z].name}</u>`)).join(' und ')}</small></span><span class="zut">${r.aus.map((z, k) => bild(h, z, p.hat[k] ? '' : 'data-fehlt')).join('')}${marke}</span></button><button data-a="favorit" data-w="${q.id}" class="stern${fav ? ' an' : ''}" aria-pressed="${fav}" aria-label="${h.dinge[q.id].name} als Favorit">${zeichen('stern', fav ? '#ffd24a' : '#8a8578')}</button></div>`;
    if (!auf) return `<div class="werkteil${q.ziel ? ' ziel' : ''}">${kopf}</div>`;
    const ganz = gesamt(g, q.id, i), noch = offen(s, i), frage = f.sicher?.startsWith?.(`her${i}-`) ? +f.sicher.slice(`her${i}-`.length) : null, weiter = buch(g).aus.get(q.id) ?? [], v = verbrauch(s, p);
    const link = (z, dazu, hat) => `<button class="verweis" data-a="${buch(g).wird.has(z) ? 'zumrezept' : 'zumteil'}" data-w="${z}">${bild(h, z, hat === false ? 'data-fehlt' : '')}<span>${h.dinge[z].name}<small>${dazu}</small></span></button>`;
    const zutat = (z, k) => { const da = p.hat[k]; return link(z, da ? (da.ort === 'lager' ? 'liegt im Lager' : `trägt ${da.held.daten.name}`) : kaufbar(h, z) ? `beim Händler für ${h.preis(z)} Gold` : herkunft(h, z), !!da); };
    const vorschau = v.teile.length ? `<div class="vorschau"><b>Das wird verbraucht</b><ul>${v.teile.map((t) => `<li>${nameVon(h, t.id)}, ${t.wo}${t.plan ? ', gehört zu einer Garnitur' : ''}${t.plus ? `, Aufwertung +${t.plus} geht verloren` : ''}${t.zusatz ? `, „${g.zusaetze[t.zusatz].text}“ geht verloren` : ''}</li>`).join('')}${v.saetzeWeg.map((t) => `<li class="warnt">${t}</li>`).join('')}${v.runen.length ? `<li class="gut">Zurück bekommst du: ${v.runen.map((k) => g.runen[k].name).join(', ')}</li>` : ''}</ul></div>` : '';
    return `<div class="werkteil${q.ziel ? ' ziel' : ''}">${kopf}<p class="mehrtext">${werteText(h, q.id)}${satzText(h, q.id)}${f.eignung(q.id)}</p>
      ${q.wege.length > 1 ? `<div class="wege" role="group" aria-label="Weg wählen">${[...q.wege].sort((a, b) => a.i - b.i).map((k, n) => `<button data-a="buchweg" data-w="${q.id}" data-o="${k.i}" class="${k === w ? 'an' : ''}" aria-pressed="${k === w}"><b>Weg ${n + 1}</b> ${k.r.aus.map((z) => h.dinge[z].name).join(' + ')}<small>noch ${preis(offen(s, k.i))}</small></button>`).join('')}</div>` : ''}
      <h3>Dafür brauchst du</h3><div class="verweise">${r.aus.map(zutat).join('')}</div>${r.aus.filter((z) => f.auf.has(`:${z}`)).map((z) => `<p class="mehrtext"><b>${h.dinge[z].name}:</b> ${werteText(h, z)}</p>`).join('')}
      <p class="kosten">Von Grund auf ${preis(ganz)} · noch offen ${noch.gold || noch.fund ? preis(noch) : 'nichts'}<br><small>davon Schmiedegebühr ${h.schmiedepreis(r)} Gold</small></p>${p.ab ? `<p class="kosten warnt">Die Esse ist erst ab Welle ${p.ab} heiß genug. Sammle bis dahin die Zutaten.</p>` : ''}${vorschau}
      ${p.machbar ? `<div class="werkpreis"><span>${p.fehlt.length ? `Kauft ${[...new Set(p.fehlt)].map((z) => h.dinge[z].name).join(' und ')} mit. ` : ''}${geht ? 'Kostet jetzt' : `Es fehlen ${p.gold - s.gold} Gold, kostet`} ${p.gold ? gold(p.gold) : 'nichts'}</span><button data-a="her" data-w="${i}" ${geht ? '' : 'disabled'}>${frage === 9 ? 'Wirklich?' : 'Nur ins Lager'}</button></div>${heldenzeilen(f, q.id, { tat: 'herfuer', w: i, zu: !geht, frage })}` : `<p class="hilftwem">${s.helden.map((k) => `${k.daten.name}: ${hilft(k, q.id) ? '<b class="ja">hilft</b>' : 'kein Gewinn'}`).join(', ')}</p>`}
      <p class="zeile klein"><button data-a="ziel" data-w="${q.id}" class="${q.ziel ? 'an' : ''}" aria-pressed="${q.ziel}">${q.ziel ? 'Wunschstück' : 'Als Wunschstück merken'}</button>${p.machbar ? '' : [...new Set(p.fehlt)].filter((z) => kaufbar(h, z)).map((z) => `<button data-a="kaufe" data-w="${z}" ${s.gold >= h.preis(z) ? '' : 'disabled'}>${h.dinge[z].name} kaufen</button>`).join('')}</p>
      ${weiter.length ? `<h3>Daraus wird</h3><div class="verweise">${weiter.map((z) => link(z, g.seltenheit[h.dinge[z].seltenheit].name)).join('')}</div>` : ''}</div>`;
  }

  /** Taten des Buchs. Liefert einen Satz, '' für still erledigt oder null, wenn es nicht zuständig ist. */
  tue(f, a, w, ort) {
    if (a === 'buchfilter') { this.filter = w; return ''; } if (a === 'buchleer') { this.oeffne(); return ''; } if (a === 'buchweg') { this.weg[w] = +ort; f.sicher = null; return ''; }
    if (a === 'zumteil') { if (!f.auf.delete(`:${w}`)) f.auf.add(`:${w}`); return ''; } if (a === 'favorit') return this.merke(w) ? 'Zu den Favoriten' : 'Kein Favorit mehr'; return null;
  }
}
/** Steht ein Teil aus dem Lager in einem Rezept? Für den Weg von der Tasche ins Buch. */
export const wirdZu = (g, code) => buch(g).aus.get(lies(code).basis) ?? [];
