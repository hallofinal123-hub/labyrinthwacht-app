// Das Fenster „Ausblick“: die nächsten Wellen, was der eigenen Aufstellung dagegen fehlt und was zuletzt durchkam.
// Gerechnet wird in wellenblick.js, hier steht nur die Anzeige.
import { ausblick } from './wellenblick.js';
import { gedeckt } from './wellenhilfe.js';
import { nenne } from './regeln.js';
import { portrait } from './gegnerbuch.js';
import { zeichen } from './zeichen.js';
import { TORFARBE } from './uebersicht.js';
const $ = (id) => document.getElementById(id), zeit = (n) => (n >= 1 ? `nach ${Math.round(n)} s` : 'sofort');

export class Ausblickfenster {
  constructor(app, ui) { this.app = app; this.ui = ui; this.weit = false; }

  /** Eine Gruppe: Bild, Anzahl, Einsatz und was sie kann. Antippen öffnet das Gegnerbuch. */
  gruppe(g) { const d = this.app.daten.gegner[g.art]; return `<li><button data-g="${g.art}">${portrait(this.app, g.art)}<span><b>${g.anzahl > 1 ? `${g.anzahl} × ` : ''}${nenne(d, g.anzahl)}</b><small>${zeit(g.ab)} · ${d.eigenschaft}</small></span></button></li>`; }
  /** Eine Gruppe mit Tor und Ziel, darunter ihre Gegner. Alles aus dem Plan, nach dem auch das Spiel startet. */
  front(g) { const F = this.app.spiel.front, z = F.feld.ziele.find((q) => q.id === g.ziel); return `<h3 class="afront"><i class="tor" style="--t:${TORFARBE[g.tor]}">${g.tor}</i>→ ${z.name} · ${g.ab < 0.5 ? 'sofort' : `in ${Math.round(g.ab)} s`}</h3><ul>${F.arten(g).map(([art, anzahl]) => this.gruppe({ art, anzahl, ab: Math.min(...g.eintraege.filter((e) => e.art === art).map((e) => e.um)) })).join('')}</ul>`; }
  /** Eine Lücke mit der Stelle auf der Karte und den Türmen, die helfen. */
  luecke(l, i, k) { const t = this.app.daten.tuerme; return `<p class="luecke"><span>${l.text}</span><button data-w="${i}" data-l="${k}">Zeigen</button>${l.hilft.length ? `<small>Hilft: ${l.hilft.map((q) => `<button data-t="${q}">${t[q].name}</button>`).join('')}</small>` : ''}</p>`; }
  welle(b, i) {
    const t = b.thema, boss = b.boss && this.app.daten.gegner[b.boss], name = t?.name ?? (boss ? `Boss: ${boss.name}` : ''), satz = t?.satz ?? boss?.tipp ?? '';
    return `<section class="awelle${b.boss ? ' boss' : ''}"><h2>${t?.zeichen ? zeichen(t.zeichen, t.farbe) : b.boss ? zeichen('schaedel', '#ff8a6a') : ''}<span>Welle ${b.n}${name ? `<small>${name}</small>` : ''}</span></h2>
      ${b.front ? b.front.map((g) => this.front(g)).join('') : `<ul>${b.gruppen.map((g) => this.gruppe(g)).join('')}</ul>`}${satz ? `<p>${satz}</p>` : ''}${b.gesetz ? `<p class="gesetz">${zeichen(b.gesetz.zeichen, b.gesetz.farbe)}<span><b>${b.gesetz.name}:</b> ${b.gesetz.text}</span></p>` : ''}
      ${b.luecken.map((l, k) => this.luecke(l, i, k)).join('')}${gedeckt(this.app.spiel, b.gruppen, b.luecken).map((q) => `<p class="passt">${q}</p>`).join('')}${t?.rat ? `<p class="rat">${t.rat}</p>` : ''}</section>`;
  }
  /** Eine Zeile im Verlauf: wer durchkam, was es kostete und was die Welle einbrachte. */
  zeile(q) {
    const G = this.app.daten.gegner, weg = q.durch.reduce((n, e) => n + e[2], 0), lohn = [q.gold && `+${q.gold} Gold`, q.holz && `+${q.holz} Holz`, q.splitter && `+${q.splitter} Splitter`].filter(Boolean).join(', ');
    return `<li class="${weg ? 'durch' : ''}"><b>Welle ${q.n}</b><span>${weg ? `${q.durch.map(([k, n]) => `${n} × ${nenne(G[k], n)}`).join(', ')} kam${q.durch.length > 1 || q.durch[0][1] > 1 ? 'en' : ''} durch, ${weg} Leben verloren` : 'Niemand kam durch'}<small>${[`Stadt danach: ${q.leben} Leben`, lohn && `Lohn der Welle: ${lohn}`].filter(Boolean).join(' · ')}</small></span></li>`;
  }

  zeige() {
    const s = this.app.spiel, w = this.ui.auswahl; if (s.uebung) { this.ui.sage('In der Übung kommt nur dieser Boss'); return; }
    const l = ausblick(s, 3, this.weit), r = s.endlos.rueckblick.letzter, alt = this.app.verlauf.liste(this.app.lauf, s.welle), oben = $('wahl').firstElementChild.scrollTop, offen = w.offen, auf = offen && $('wkarten').querySelector('details')?.open;
    w.oeffne('Ausblick', s.endlos.an ? 'So kommen die nächsten Wellen. Das Gesetz ist in den Zahlen schon enthalten.' : 'So kommen die nächsten Wellen, und das fehlt deinem Aufbau dagegen.', 'ausblick');
    $('wkarten').innerHTML = `${s.endlos.an ? `<button data-tu="warte" class="schalter${this.app.warten ? ' an' : ''}" aria-pressed="${this.app.warten}">${zeichen('sanduhr', '#ffd24a')}<span><b>Auf mich warten</b><small>${this.app.warten ? 'Die nächste Welle kommt erst, wenn du sie startest.' : 'Aus: Nach der Bauzeit startet die Welle von allein.'}</small></span></button>` : ''}
      ${r ? `<p class="zuletzt"><b>Welle ${r.welle}:</b> ${s.front?.vorfall ? `${s.front.vorfall.saetze.join(' ')} ` : ''}${r.text}</p>${s.front?.vorfall ? '<button data-tu="vorfall">Weg des Durchbruchs zeigen</button>' : ''}` : ''}${l.map((b, i) => this.welle(b, i)).join('')}${this.weit || !l.length || l.some((b) => b.boss) ? '' : '<button data-tu="weit">Bis zum nächsten Boss zeigen</button>'}${alt.length ? `<details class="verlauf"><summary>Die letzten Wellen (${alt.length})</summary><ul></ul></details>` : ''}`;
    // Den Verlauf schreibt erst das Aufklappen.
    const d = $('wkarten').querySelector('details'); if (d) { d.ontoggle = () => { const u = d.querySelector('ul'); if (d.open && !u.childElementCount) u.innerHTML = alt.map((q) => this.zeile(q)).join(''); }; d.open = !!auf; }
    if (offen) $('wahl').firstElementChild.scrollTop = oben; const wieder = () => this.zeige();
    for (const b of $('wkarten').querySelectorAll('button')) b.onclick = () => { const { tu, g, t, w: i, l: k } = b.dataset; if (tu === 'warte') { this.app.schalteWarten(); this.zeige(); } else if (tu === 'vorfall') { w.schliesse(); this.ui.fronten.zeigeRoute(s.front.vorfall.route); } else if (tu === 'weit') { this.weit = true; this.zeige(); } else if (g) this.ui.gegnerbuch.zeige(g, wieder); else if (t) { w.buch(t); w.her = wieder; } else { w.schliesse(); this.ui.zeigeLuecke(l[+i].luecken[+k]); } };
  }
}
